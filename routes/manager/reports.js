import { Router } from "express";

const router = Router();

// Backend handoff: supply the variables below before these routes can run.
// Check Manager access. Downloads should match the displayed reporting period.

router.get("/", (req, res) => {
  res.render("manager/reports/index");
});

router.get("/member", (req, res) => {
  // Backend: load members (id, name) for the selector.
  // Read req.query.id into selectedId, or "" if none was selected.
  // Load member: id, name, street, city, state, zip; use null if not found.
  // Load services: displayDate (MM-DD-YYYY), providerName, serviceName.
  // Sort services by date ascending; use [] when empty.
  // Provide periodLabel for the reporting period.

  res.status(selectedId && !member ? 404 : 200).render(
    "manager/reports/member",
    {
      members,
      selectedId,
      member: member ?? null,
      services,
      periodLabel,
      message: selectedId && !member ? "Member not found." : ""
    }
  );
});

router.get("/member/download", (req, res) => {
  // Backend: find member using req.query.id; use null if not found.
  if (!member) return res.status(404).send("Member not found.");

  // Backend: prepare csv with the same member details, period, and services
  // as the page. Sort services by date ascending and escape CSV values.
  // Provide periodEnd as YYYY-MM-DD for the filename.
  res.attachment(`member-report-${member.id}-${periodEnd}.csv`);
  res.set("Content-Type", "text/csv; charset=utf-8");
  res.set("Cache-Control", "no-store");
  res.send("\uFEFF" + csv);
});

router.get("/provider", (req, res) => {
  // Backend: load providers (id, name), and selectedId from req.query.id or "".
  // Provide report, or null if none selected/found. report needs:
  // provider: id, name, street, city, state, zip.
  // services: displayDate, memberName, memberId, serviceCode, feeCents,
  // displayReceivedAt (MM-DD-YYYY HH:MM:SS); use [] when empty.
  // periodLabel, totalConsultations, totalFeeCents.
  // Display service dates as MM-DD-YYYY; calculate totals for the same period.

  res.status(selectedId && !report ? 404 : 200).render(
    "manager/reports/provider",
    {
      providers,
      selectedId,
      report,
      message: selectedId && !report ? "Provider not found." : ""
    }
  );
});

router.get("/provider/download", (req, res) => {
  // Backend: load report using req.query.id; use null if not found.
  if (!report) return res.status(404).send("Provider not found.");

  // Backend: prepare escaped csv with all fields and totals from the page.
  // Include report.provider.id and report.periodEnd (YYYY-MM-DD).
  res.attachment(`provider-report-${report.provider.id}-${report.periodEnd}.csv`);
  res.set("Content-Type", "text/csv; charset=utf-8");
  res.set("Cache-Control", "no-store");
  res.send("\uFEFF" + csv);
});

router.get("/accounts-payable", (req, res) => {
  // Backend: provide report with periodLabel and providers (use [] if empty).
  // Each provider needs id, name, consultations, totalFeeCents.
  // Also provide totalProviders, totalConsultations, totalFeeCents.
  // Calculate all rows and totals for the same reporting period.
  res.render("manager/reports/accounts-payable", { report });
});

router.get("/accounts-payable/download", (req, res) => {
  // Backend: prepare report and escaped csv matching the displayed report.
  // Include all provider rows and overall totals.
  // Provide report.periodEnd as YYYY-MM-DD for the filename.
  res.attachment(`accounts-payable-${report.periodEnd}.csv`);
  res.set("Content-Type", "text/csv; charset=utf-8");
  res.set("Cache-Control", "no-store");
  res.send("\uFEFF" + csv);
});

export default router;
