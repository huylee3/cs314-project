import { Router } from "express";
import { demoMembers } from "../../data/demo-members.js";
import { demoProviders } from "../../data/demo-providers.js";
import { demoServiceRecords } from "../../data/demo-service-records.js";
import { buildProviderReport, buildAccountsPayableReport } from "../../services/reports.js";
import { rowsToCsv } from "../../utils/csv.js";

const router = Router();

router.get("/", (req, res) => {
  res.render("manager/reports/index");
});

router.get("/member", (req, res) => {
  const selectedId =
    typeof req.query.id === "string" ? req.query.id.trim() : "";

  const member = demoMembers.find((item) => item.id === selectedId);

  // Fixed sample reporting period for this preview.
  const periodStart = "2026-11-09";
  const periodEnd = "2026-11-15";

  const formatDate = (date) => {
    const [year, month, day] = date.split("-");
    return `${month}-${day}-${year}`;
  };

  const services = member
    ? demoServiceRecords
        .filter((record) => {
          return (
            record.memberId === member.id &&
            record.serviceDate >= periodStart &&
            record.serviceDate <= periodEnd
          );
        })
        .sort((a, b) => a.serviceDate.localeCompare(b.serviceDate))
        .map((record) => ({
          ...record,
          displayDate: formatDate(record.serviceDate)
        }))
    : [];

  res.status(selectedId && !member ? 404 : 200).render(
    "manager/reports/member",
    {
      members: demoMembers,
      selectedId,
      member: member ?? null,
      services,
      periodLabel: `${formatDate(periodStart)} to ${formatDate(periodEnd)}`,
      message: selectedId && !member ? "Member not found." : ""
    }
  );
});

router.get("/member/download", (req, res) => {
  const selectedId =
    typeof req.query.id === "string" ? req.query.id.trim() : "";

  const member = demoMembers.find((item) => item.id === selectedId);

  if (!member) {
    return res.status(404).send("Member not found.");
  }

  // Match the period used by the on-screen report.
  const periodStart = "2026-11-09";
  const periodEnd = "2026-11-15";

  const formatDate = (date) => {
    const [year, month, day] = date.split("-");
    return `${month}-${day}-${year}`;
  };

  const services = demoServiceRecords
    .filter((record) => {
      return (
        record.memberId === member.id &&
        record.serviceDate >= periodStart &&
        record.serviceDate <= periodEnd
      );
    })
    .sort((a, b) => a.serviceDate.localeCompare(b.serviceDate));

  const rows = [
    ["ChocAn Member Report — fictional sample data"],
    ["Period start", formatDate(periodStart)],
    ["Period end", formatDate(periodEnd)],
    [],
    ["Member name", member.name],
    ["Member number", member.id],
    ["Street address", member.street],
    ["City", member.city],
    ["State", member.state],
    ["ZIP", member.zip],
    [],
    ["Service date (MM-DD-YYYY)", "Provider name", "Service name"]
  ];

  for (const service of services) {
    rows.push([
      formatDate(service.serviceDate),
      service.providerName,
      service.serviceName
    ]);
  }

  if (services.length === 0) {
    rows.push(["No services recorded during this period."]);
  }

  // Quote cells and prevent spreadsheet formula interpretation.
  const csv = rowsToCsv(rows);

  res.attachment(`member-report-${member.id}-${periodEnd}.csv`);
  res.set("Content-Type", "text/csv; charset=utf-8");
  res.set("Cache-Control", "no-store");
  res.send("\uFEFF" + csv);
});

router.get("/provider", (req, res) => {
  const selectedId =
    typeof req.query.id === "string" ? req.query.id.trim() : "";

  const report = buildProviderReport(selectedId);

  res.status(selectedId && !report ? 404 : 200).render(
    "manager/reports/provider",
    {
      providers: demoProviders,
      selectedId,
      report,
      message: selectedId && !report ? "Provider not found." : ""
    }
  );
});

router.get("/provider/download", (req, res) => {
  const selectedId =
    typeof req.query.id === "string" ? req.query.id.trim() : "";

  const report = buildProviderReport(selectedId);

  if (!report) {
    return res.status(404).send("Provider not found.");
  }

  const { provider, services } = report;

  const rows = [
    ["ChocAn Provider Report — fictional sample data"],
    ["Reporting period", report.periodLabel],
    [],
    ["Provider name", provider.name],
    ["Provider number", provider.id],
    ["Street address", provider.street],
    ["City", provider.city],
    ["State", provider.state],
    ["ZIP", provider.zip],
    [],
    [
      "Service date (MM-DD-YYYY)",
      "Member name",
      "Member number",
      "Service code",
      "Fee (USD)",
      "Received (MM-DD-YYYY HH:MM:SS)"
    ]
  ];

  for (const service of services) {
    rows.push([
      service.displayDate,
      service.memberName,
      service.memberId,
      service.serviceCode,
      (service.feeCents / 100).toFixed(2),
      service.displayReceivedAt
    ]);
  }

  if (services.length === 0) {
    rows.push(["No services recorded during this period."]);
  }

  rows.push(
    [],
    ["Total consultations", report.totalConsultations],
    ["Total fee (USD)", (report.totalFeeCents / 100).toFixed(2)]
  );

  const csv = rowsToCsv(rows);

  res.attachment(
    `provider-report-${provider.id}-${report.periodEnd}.csv`
  );
  res.set("Content-Type", "text/csv; charset=utf-8");
  res.set("Cache-Control", "no-store");
  res.send("\uFEFF" + csv);
});

router.get("/accounts-payable", (req, res) => {
  res.render("manager/reports/accounts-payable", {
    report: buildAccountsPayableReport()
  });
});

router.get("/accounts-payable/download", (req, res) => {
  const report = buildAccountsPayableReport();

  const rows = [
    ["ChocAn Accounts Payable Report — fictional sample data"],
    ["Reporting period", report.periodLabel],
    [],
    ["Provider number", "Provider name", "Consultations", "Total fee (USD)"]
  ];

  for (const provider of report.providers) {
    rows.push([
      provider.id,
      provider.name,
      provider.consultations,
      (provider.totalFeeCents / 100).toFixed(2)
    ]);
  }

  if (report.providers.length === 0) {
    rows.push(["No provider activity during this period."]);
  }

  rows.push(
    [],
    ["Total providers", report.totalProviders],
    ["Total consultations", report.totalConsultations],
    ["Total fees (USD)", (report.totalFeeCents / 100).toFixed(2)]
  );

  const csv = rowsToCsv(rows);

  res.attachment(`accounts-payable-${report.periodEnd}.csv`);
  res.set("Content-Type", "text/csv; charset=utf-8");
  res.set("Cache-Control", "no-store");
  res.send("\uFEFF" + csv);
});

export default router;
