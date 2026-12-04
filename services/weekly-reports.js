// ==============================================================================
// Date:     12/04/2026
// Course:   CS314
// Program:  ChocAn Simulator
// File:     services/weekly-reports.js
//
// Purpose:  Generate and store weekly reports and EFT files; catch up scheduled weeks.
// ==============================================================================

import { readFile } from "node:fs/promises";
import PDFDocument from "pdfkit";
import { pool } from "../utils/db-connection.js";

export const REPORT_TIMEZONE = process.env.REPORT_TIMEZONE || "America/Los_Angeles";
const day = 86400000;
const iso = date => date.toISOString().slice(0, 10);

export function shiftDate(value, days) {
  return iso(new Date(new Date(`${value}T00:00:00Z`).getTime() + days * day));
}

// Find the most recent Friday cutoff in the reporting timezone.
export function latestFriday(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: REPORT_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(now);
  const part = type => parts.find(p => p.type === type).value;
  const today = `${part("year")}-${part("month")}-${part("day")}`;
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  return shiftDate(today, -((weekday + 2) % 7));
}

// Validate a completed Friday-through-Thursday reporting period.
export function weeklyPeriod(start, now = new Date()) {
  if (
    typeof start !== "string"
    || !/^\d{4}-\d{2}-\d{2}$/.test(start)
    || !Number.isFinite(Date.parse(`${start}T00:00:00Z`))
    || iso(new Date(`${start}T00:00:00Z`)) !== start
    || new Date(`${start}T00:00:00Z`).getUTCDay() !== 5
  ) {
    throw new RangeError("Select a valid Friday as the start date.");
  }
  const cutoff = shiftDate(start, 7);
  if (cutoff > latestFriday(now)) {
    throw new RangeError("Select a completed week ending before this Friday.");
  }

  return { start, end: shiftDate(start, 6), cutoff };
}

// Create weekly-report tables without resetting existing data.
export async function initializeWeeklyReports() {
  await pool.query(
    await readFile(
      new URL("../scripts/03_weekly_reports.sql", import.meta.url),
      "utf8"
    )
  );
}

const money = cents => (cents / 100).toFixed(2);
const safeName = value => value.replace(/[^a-zA-Z0-9_-]/g, "_");
const displayDate = value => `${value.slice(5, 7)}-${value.slice(8, 10)}-${value.slice(0, 4)}`;

// Build an individual PDF for the weekly batch.
function pdf(title, period, lines) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks = [];
    doc.on("data", chunk => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    doc.fontSize(18).text(title);
    doc.fontSize(11).text(`Reporting period: ${displayDate(period.start)} to ${displayDate(period.end)}`);
    doc.moveDown();
    for (const line of lines) {
      doc.text(line);
    }
    doc.end();
  });
}


// Generate and save all reports and EFT files for one week.
export async function generateWeeklyReports(start, source = "manual") {
  const period = weeklyPeriod(start);
  const client = await pool.connect();
  let locked = false;
  let runId;

  try {
    const lock = await client.query("SELECT pg_try_advisory_lock(3142026) AS locked");
    locked = lock.rows[0].locked;
    if (!locked) {
      return { busy: true };
    }

    const previous = await client.query(
      "SELECT run_id, status FROM weekly_report_runs WHERE period_start = $1",
      [start]
    );
    if (previous.rows[0]?.status === "complete") {
      return { runId: previous.rows[0].run_id, existing: true };
    }

    const run = await client.query(
      `INSERT INTO weekly_report_runs (period_start, period_end, status, source)
      VALUES ($1, $2, 'running', $3) ON CONFLICT (period_start) DO UPDATE
      SET status = 'running', error_message = NULL, source = EXCLUDED.source RETURNING run_id`,
      [start, period.end, source]
    );

    runId = run.rows[0].run_id;
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ");

    const { rows } = await client.query(
      `SELECT sr.*, sr.date_of_service::text AS service_date,
      to_char(sr.date_received, 'MM-DD-YYYY HH24:MI:SS') AS received,
      (sr.fee_paid * 100)::bigint AS cents,
      row_to_json(m) AS member, row_to_json(p) AS provider, s.service_name
      FROM service_records sr JOIN members m USING (member_code)
      JOIN providers p USING (provider_code) JOIN services s USING (service_code)
      WHERE sr.date_of_service >= $1 AND sr.date_of_service < $2
      ORDER BY sr.date_of_service, sr.date_received, sr.record_id`,
      [start, period.cutoff]
    );
    await client.query(
      "DELETE FROM weekly_report_files WHERE run_id = $1",
      [runId]
    );

    const save = async (filename, type, content) => client.query(
      "INSERT INTO weekly_report_files (run_id, filename, content_type, content) VALUES ($1, $2, $3, $4)",
      [runId, filename, type, content]
    );

    const generated = new Date().toISOString().replaceAll(":", "-");
    const members = Map.groupBy(rows, row => row.member_code);
    const providers = Map.groupBy(rows, row => row.provider_code);
    const details = (person, prefix) => [
      `Name: ${person[`${prefix}_name`]}`,
      `Number: ${person[`${prefix}_code`]}`,
      `Address: ${person.address}`,
      `City: ${person.city}`,
      `State: ${person.state}`,
      `ZIP: ${person.zipcode}`,
      " "
    ];

    // Generate one report for each member who received services.
    for (const [code, records] of members) {
      const member = records[0].member;
      const lines = details(member, "member");

      for (const row of records) {
        lines.push(
          `Service date: ${displayDate(row.service_date)}`,
          `Provider: ${row.provider.provider_name}`,
          `Service: ${row.service_name}`,
          " "
        );
      }

      await save(
        `member-${safeName(member.member_name)}-${code}-${generated.slice(0, 10)}.pdf`,
        "application/pdf",
        await pdf("ChocAn Member Report", period, lines)
      );
    }

    let totalCents = 0;
    let paidProviders = 0;
    const summary = [];

    // Generate provider reports and payment files.
    for (const [code, records] of providers) {
      const provider = records[0].provider;
      const cents = records.reduce((sum, row) => sum + Number(row.cents), 0);
      const lines = details(provider, "provider");

      for (const row of records) {
        lines.push(
          `Service date: ${displayDate(row.service_date)}`,
          `Received: ${row.received}`,
          `Member: ${row.member.member_name} (${row.member_code})`,
          `Service code: ${row.service_code}`,
          `Fee: $${money(Number(row.cents))}`,
          " "
        );
      }

      lines.push(`Consultations: ${records.length}`, `Total fees: $${money(cents)}`);
      await save(
        `provider-${safeName(provider.provider_name)}-${code}-${generated}.pdf`,
        "application/pdf",
        await pdf("ChocAn Provider Report", period, lines)
      );

      if (cents > 0) {
        paidProviders++;
        totalCents += cents;
        summary.push(
          `${provider.provider_name} (${code})`,
          `Consultations: ${records.length}`,
          `Total fees: $${money(cents)}`,
          " "
        );
        const name = `"${provider.provider_name.replaceAll('"', '""')}"`;
        const csv = `\uFEFFProvider Name,Provider Number,Transfer Amount (USD)\r\n${name},${code},${money(cents)}\r\n`;
        await save(
          `eft-${code}-${period.end}.csv`,
          "text/csv; charset=utf-8",
          Buffer.from(csv)
        );
      }
    }
    summary.push(
      `Providers owed money: ${paidProviders}`,
      `Total consultations: ${rows.length}`,
      `Total fees: $${money(totalCents)}`
    );
    await save(
      `accounts-payable-${period.end}.pdf`,
      "application/pdf",
      await pdf("ChocAn Accounts Payable Report", period, summary)
    );
    await client.query(
      "UPDATE weekly_report_runs SET status = 'complete', generated_at = NOW(), error_message = NULL WHERE run_id = $1",
      [runId]
    );

    await client.query("COMMIT");

    return { runId };
  } catch (error) {
    await client.query("ROLLBACK");
    if (runId) {
      await client.query(
        "UPDATE weekly_report_runs SET status = 'failed', error_message = $2 WHERE run_id = $1",
        [runId, "Generation failed. Try again after checking the server and database."]
      );
    }

    throw error;
  } finally {
    try {
      if (locked) {
        await client.query("SELECT pg_advisory_unlock(3142026)");
      }
    } finally {
      client.release();
    }
  }
}


// Generate missed weeks using the saved scheduling position.
export async function runScheduledReports(now = new Date()) {
  const due = latestFriday(now);
  // First installation starts with the latest completed week, not all historical data.
  await pool.query(
    `INSERT INTO weekly_report_schedule (schedule_id, last_cutoff) VALUES (1, $1)
    ON CONFLICT DO NOTHING`,
    [shiftDate(due, -7)]
  );
  const { rows } = await pool.query(
    "SELECT last_cutoff::text AS last_cutoff FROM weekly_report_schedule WHERE schedule_id = 1"
  );

  for (
    let cutoff = shiftDate(rows[0].last_cutoff, 7);
    cutoff <= due;
    cutoff = shiftDate(cutoff, 7)
  ) {
    const result = await generateWeeklyReports(shiftDate(cutoff, -7), "scheduled");
    if (result.busy) {
      return;
    }

    await pool.query(
      "UPDATE weekly_report_schedule SET last_cutoff = GREATEST(last_cutoff, $1::date) WHERE schedule_id = 1",
      [cutoff]
    );
  }
}

// Check for due reports on startup and once every minute.
export function startWeeklyScheduler() {
  let running = false;
  let initialized = false;
  const tick = async () => {
    if (running) {
      return;
    }

    running = true;
    try {
      if (!initialized) {
        await initializeWeeklyReports();
        initialized = true;
      }

      await runScheduledReports();
    } catch (error) {
      console.error("Weekly report scheduler:", error.message);
    } finally {
      running = false;
    }
  };

  void tick();
  const timer = setInterval(tick, 60000);
  timer.unref();
  return () => clearInterval(timer);
}
