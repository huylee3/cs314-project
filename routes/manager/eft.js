import { Router } from "express";
import { buildAccountsPayableReport } from "../../services/reports.js";
import { rowsToCsv } from "../../utils/csv.js";

const router = Router();

router.get("/", (req, res) => {
  const report = buildAccountsPayableReport();

  const payments = report.providers.filter(
    (provider) => provider.totalFeeCents > 0
  );

  res.render("manager/eft/index", {
    payments,
    periodLabel: report.periodLabel,
    totalAmountCents: payments.reduce(
      (total, provider) => total + provider.totalFeeCents,
      0
    )
  });
});

router.get("/:providerId/download", (req, res) => {
  const report = buildAccountsPayableReport();

  const provider = report.providers.find(
    (item) =>
      item.id === req.params.providerId &&
      item.totalFeeCents > 0
  );

  if (!provider) {
    return res.status(404).send(
      "No EFT file is available for this provider during this period."
    );
  }

  const rows = [
    ["Provider name", "Provider number", "Transfer amount (USD)"],
    [
      provider.name,
      provider.id,
      (provider.totalFeeCents / 100).toFixed(2)
    ]
  ];

  const csv = rowsToCsv(rows);

  res.attachment(
    `eft-preview-${provider.id}-${report.periodEnd}.csv`
  );
  res.set("Content-Type", "text/csv; charset=utf-8");
  res.set("Cache-Control", "no-store");
  res.send("\uFEFF" + csv);
});

export default router;
