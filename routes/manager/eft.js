// ==============================================================================
// Date:     12/04/2026
// Course:   CS314
// Program:  ChocAn Simulator
// File:     routes/manager/eft.js
//
// Purpose:  Calculate provider payments for a date range and serve EFT CSV downloads.
//
// Routes:
//   GET  /manager/eft
//        Display payment summary.
//   GET  /manager/eft/:providerId/download
//        Download provider EFT CSV.
//
// Access: MANAGER role checked by routes/manager/index.js.
// Data: providers and service_records; payments use historical fee_paid.
// Input: start/end dates (YYYY-MM-DD); providerId is a nine-digit number.
// Output: payment summary and per-provider CSV amounts in dollars.
// Exports only: this router does not transfer money.
// ==============================================================================

import { Router } from "express";
import { pool } from "../../utils/db-connection.js";
import { getReportingPeriod } from "../../utils/member-report.js";

const router = Router();

router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  res.locals.errorMessage = "";
  try {
    res.locals.period = getReportingPeriod(new Date(), req.query);
  } catch (error) {
    if (!(error instanceof RangeError)) return next(error);
    return res.status(400).render("manager/eft/index", {
      errorMessage: error.message,
      period: {
        startIso: typeof req.query.start === "string" ? req.query.start : "",
        endIso: typeof req.query.end === "string" ? req.query.end : ""
      },
      payments: [],
      periodLabel: "",
      totalAmountCents: 0
    });
  }
  res.set("Cache-Control", "no-store");
  next();
});

async function loadPayments(period, providerId) {
  // Historical fees remain payable even if a provider is later soft-deleted.
  const result = await pool.query({
    text: `SELECT p.provider_code AS id, p.provider_name AS name,
                  (SUM(sr.fee_paid) * 100)::bigint AS total_fee_cents
           FROM service_records sr
           JOIN providers p ON p.provider_code = sr.provider_code
           WHERE sr.date_of_service BETWEEN $1 AND $2
             AND ($3::varchar IS NULL OR p.provider_code = $3)
           GROUP BY p.provider_code, p.provider_name
           HAVING SUM(sr.fee_paid) > 0
           ORDER BY p.provider_name, p.provider_code`,
    values: [period.startIso, period.endIso, providerId ?? null]
  });
  return result.rows.map(row => ({
    id: row.id,
    name: row.name,
    totalFeeCents: Number(row.total_fee_cents)
  }));
}

router.get("/", async (req, res) => {
  const payments = await loadPayments(res.locals.period);
  res.render("manager/eft/index", {
    payments,
    periodLabel: res.locals.period.periodLabel,
    totalAmountCents: payments.reduce((sum, payment) => sum + payment.totalFeeCents, 0)
  });
});

router.get("/:providerId/download", async (req, res) => {
  const { providerId } = req.params;
  if (!/^[0-9]{9}$/.test(providerId)) {
    return res.status(400).type("text/plain").send("Provider number must be exactly nine digits.");
  }
  const [provider] = await loadPayments(res.locals.period, providerId);
  if (!provider) {
    return res.status(404).send(
      "No EFT file is available for this provider during this period."
    );
  }

  const csvField = value => `"${String(value).replaceAll('"', '""')}"`;
  const csv = [
    "Provider Name,Provider Number,Transfer Amount (USD)",
    [csvField(provider.name), provider.id, (provider.totalFeeCents / 100).toFixed(2)].join(",")
  ].join("\r\n") + "\r\n";

  res.attachment(`eft-${provider.id}-${res.locals.period.periodEnd}.csv`);
  res.set("Content-Type", "text/csv; charset=utf-8");
  res.send("\uFEFF" + csv);
});

export default router;
