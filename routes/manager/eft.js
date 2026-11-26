import { Router } from "express";

const router = Router();

// Backend handoff: supply the variables below before these routes can run.
// Check Manager access. EFT files do not trigger actual money transfers.

router.get("/", (req, res) => {
  // Backend: load payments for providers owed money during the reporting period.
  // Each payment needs id (provider number), name, totalFeeCents.
  // Only include positive amounts; use [] if nobody is owed money.
  // Provide periodLabel and totalAmountCents (sum of the displayed amounts).
  res.render("manager/eft/index", {
    payments,
    periodLabel,
    totalAmountCents
  });
});

router.get("/:providerId/download", (req, res) => {
  // Backend: find the provider owed money using req.params.providerId.
  // Use null if no payment is due or the provider is not found.
  if (!provider) {
    return res.status(404).send(
      "No EFT file is available for this provider during this period."
    );
  }

  // Backend: prepare escaped csv for this provider only:
  // provider name, nine-digit provider number, transfer amount in dollars.
  // Provide provider.id and periodEnd (YYYY-MM-DD). No actual money transfer.
  res.attachment(`eft-${provider.id}-${periodEnd}.csv`);
  res.set("Content-Type", "text/csv; charset=utf-8");
  res.set("Cache-Control", "no-store");
  res.send("\uFEFF" + csv);
});

export default router;
