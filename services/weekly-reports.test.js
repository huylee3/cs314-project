// ==============================================================================
// Date:     12/04/2026
// Course:   CS314
// Program:  ChocAn Simulator
// File:     services/weekly-reports.test.js
//
// Purpose:  Test weekly cutoffs, batch generation, duplicate prevention, rollback, and catch-up.
// ==============================================================================

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pool } from "../utils/db-connection.js";
import {
  generateWeeklyReports,
  latestFriday,
  runScheduledReports,
  shiftDate,
  startWeeklyScheduler,
  weeklyPeriod
} from "./weekly-reports.js";

// Fix the timezone before the scheduler module reads its configuration.
vi.hoisted(() => {
  process.env.REPORT_TIMEZONE = "America/Los_Angeles";
});

vi.mock("../utils/db-connection.js", () => ({
  pool: { query: vi.fn(), connect: vi.fn() }
}));
vi.mock("node:fs/promises", () => ({
  readFile: vi.fn().mockResolvedValue("CREATE TABLE IF NOT EXISTS weekly_report_runs ()")
}));

let client;
let consultations;

beforeEach(() => {
  vi.resetAllMocks();
  // Fake Date only: PDFKit still needs real stream callbacks to finish its files.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-04T20:00:00Z"));
  consultations = [];
  client = { query: vi.fn(), release: vi.fn() };
  pool.connect.mockResolvedValue(client);
  pool.query.mockResolvedValue({ rows: [] });
  client.query.mockImplementation(async sql => {
    if (sql.includes("pg_try_advisory_lock")) return { rows: [{ locked: true }] };
    if (sql.startsWith("INSERT INTO weekly_report_runs")) return { rows: [{ run_id: 1 }] };
    if (sql.startsWith("SELECT sr.*")) return { rows: consultations };
    return { rows: [] };
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function savedFiles() {
  return client.query.mock.calls
    .filter(([sql]) => sql.startsWith("INSERT INTO weekly_report_files"))
    .map(([, values]) => ({ filename: values[1], type: values[2], content: values[3] }));
}

describe("Weekly reporting periods", () => {
  it("uses Los Angeles midnight for the Friday cutoff", () => {
    expect(latestFriday(new Date("2026-12-04T07:59:59Z"))).toBe("2026-11-27");
    expect(latestFriday(new Date("2026-12-04T08:00:00Z"))).toBe("2026-12-04");
  });

  it("handles date shifts across a year boundary", () => {
    expect(shiftDate("2026-12-25", 7)).toBe("2027-01-01");
  });

  it("includes Friday through Thursday and excludes the next Friday", () => {
    expect(weeklyPeriod("2026-11-27")).toEqual({
      start: "2026-11-27", end: "2026-12-03", cutoff: "2026-12-04"
    });
  });

  it.each(["", "bad", "2026-02-30", "2026-12-03", "2026-12-04"])(
    "rejects invalid or incomplete week %s", start => {
      expect(() => weeklyPeriod(start)).toThrow(RangeError);
    }
  );
});

describe("Weekly batch generation", () => {
  it("rejects invalid weeks before opening a database connection", async () => {
    await expect(generateWeeklyReports("bad")).rejects.toThrow(RangeError);
    expect(pool.connect).not.toHaveBeenCalled();
  });

  it("does not generate files while another batch owns the lock", async () => {
    client.query.mockResolvedValueOnce({ rows: [{ locked: false }] });

    expect(await generateWeeklyReports("2026-11-27")).toEqual({ busy: true });
    expect(savedFiles()).toEqual([]);
    expect(client.release).toHaveBeenCalledOnce();
  });

  it("preserves a completed batch and releases its connection", async () => {
    client.query.mockResolvedValueOnce({ rows: [{ locked: true }] });
    client.query.mockResolvedValueOnce({ rows: [{ run_id: 4, status: "complete" }] });

    expect(await generateWeeklyReports("2026-11-27")).toEqual({ runId: 4, existing: true });
    expect(savedFiles()).toEqual([]);
    expect(client.query).toHaveBeenCalledWith("SELECT pg_advisory_unlock(3142026)");
    expect(client.release).toHaveBeenCalledOnce();
  });

  it("saves an accounts-payable PDF for a week with no consultations", async () => {
    await generateWeeklyReports("2026-11-27");

    const files = savedFiles();
    expect(files).toHaveLength(1);
    expect(files[0].filename).toBe("accounts-payable-2026-12-03.pdf");
    expect(files[0].content.subarray(0, 5).toString()).toBe("%PDF-");
    expect(client.query).toHaveBeenCalledWith("COMMIT");
  });

  it("groups consultations into one member report, provider report, and EFT payment", async () => {
    const row = {
      member_code: "100000001", provider_code: "900000001",
      service_code: "200001", service_name: "Therapy",
      service_date: "2026-11-28", received: "11-28-2026 12:30:00",
      member: { member_name: "Jane Doe", member_code: "100000001" },
      provider: { provider_name: 'Care, "West"', provider_code: "900000001" }
    };
    consultations = [{ ...row, cents: "8505" }, { ...row, cents: "6500" }];

    await generateWeeklyReports("2026-11-27");

    const files = savedFiles();
    expect(files).toHaveLength(4);
    expect(files.filter(file => file.type === "application/pdf")).toHaveLength(3);
    expect(files.find(file => file.filename.startsWith("eft-")).content.toString())
      .toContain('"Care, ""West""",900000001,150.05');
    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining("sr.date_of_service < $2"),
      ["2026-11-27", "2026-12-04"]
    );
  });

  it("rolls back failed file storage and marks the batch failed", async () => {
    const normalQuery = client.query.getMockImplementation();
    client.query.mockImplementation(async (sql, values) => {
      if (sql.startsWith("INSERT INTO weekly_report_files")) throw new Error("Storage failed");
      return normalQuery(sql, values);
    });

    await expect(generateWeeklyReports("2026-11-27")).rejects.toThrow("Storage failed");

    expect(client.query).toHaveBeenCalledWith("ROLLBACK");
    expect(client.query).not.toHaveBeenCalledWith("COMMIT");
    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining("SET status = 'failed'"),
      [1, expect.any(String)]
    );
    expect(client.release).toHaveBeenCalledOnce();
  });
});

describe("Weekly scheduler", () => {
  it("catches up each missed completed week in order", async () => {
    pool.query.mockImplementation(async sql => ({
      rows: sql.startsWith("SELECT last_cutoff") ? [{ last_cutoff: "2026-11-20" }] : []
    }));

    await runScheduledReports();

    const updates = pool.query.mock.calls.filter(([sql]) => sql.startsWith("UPDATE weekly_report_schedule"));
    expect(updates.map(([, values]) => values[0])).toEqual(["2026-11-27", "2026-12-04"]);
    const batches = client.query.mock.calls.filter(([sql]) => sql.startsWith("INSERT INTO weekly_report_runs"));
    expect(batches.map(([, values]) => values)).toEqual([
      ["2026-11-20", "2026-11-26", "scheduled"],
      ["2026-11-27", "2026-12-03", "scheduled"]
    ]);
  });

  it("does not advance the cutoff when a batch is busy", async () => {
    pool.query.mockImplementation(async sql => ({
      rows: sql.startsWith("SELECT last_cutoff") ? [{ last_cutoff: "2026-11-27" }] : []
    }));
    client.query.mockResolvedValueOnce({ rows: [{ locked: false }] });

    await runScheduledReports();

    expect(pool.query.mock.calls.some(([sql]) => sql.startsWith("UPDATE weekly_report_schedule"))).toBe(false);
  });

  it("does nothing when the saved cutoff is already current", async () => {
    pool.query.mockImplementation(async sql => ({
      rows: sql.startsWith("SELECT last_cutoff") ? [{ last_cutoff: "2026-12-04" }] : []
    }));

    await runScheduledReports();

    expect(pool.connect).not.toHaveBeenCalled();
  });

  it("checks on startup and every minute, and stops when requested", async () => {
    vi.useFakeTimers();
    pool.query.mockImplementation(async sql => ({
      rows: sql.startsWith("SELECT last_cutoff") ? [{ last_cutoff: "2026-12-04" }] : []
    }));
    const stop = startWeeklyScheduler();
    try {
      await vi.advanceTimersByTimeAsync(0);
      const initialCalls = pool.query.mock.calls.length;
      expect(initialCalls).toBeGreaterThan(0);

      await vi.advanceTimersByTimeAsync(60000);
      expect(pool.query.mock.calls.length).toBeGreaterThan(initialCalls);

      stop();
      const stoppedCalls = pool.query.mock.calls.length;
      await vi.advanceTimersByTimeAsync(60000);
      expect(pool.query).toHaveBeenCalledTimes(stoppedCalls);
    } finally {
      stop();
    }
  });
});
