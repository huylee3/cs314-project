import { Router } from "express";
import { pool } from "../../utils/db-connection.js";
import {
  reportFilename,
  formatDisplayDate,
  formatDisplayDateTime,
  getReportingPeriod,
  buildMemberReportPdf,
  buildProviderReportPdf,
  buildAccountsPayablePdf
} from "../../utils/member-report.js";

const router = Router();

// Validate the same range for both HTML reports and PDF downloads.
router.use(async (req, res, next) => {
  res.locals.dateError = "";
  try {
    res.locals.period = getReportingPeriod(new Date(), req.query);
  } catch (error) {
    if (!(error instanceof RangeError)) return next(error);
    const page = req.path.split("/")[1];
    if (!["member", "provider", "accounts-payable"].includes(page)) return next();
    const selectedCode = typeof req.query.code === "string" ? req.query.code : "";
    const locals = {
      dateError: error.message,
      period: {
        startIso: typeof req.query.start === "string" ? req.query.start : "",
        endIso: typeof req.query.end === "string" ? req.query.end : ""
      },
      selectedCode, message: "", periodLabel: "",
      members: [], providers: [], member: null, services: [], report: null
    };
    // Keep the selector available so managers can correct and resubmit the form.
    if (page === "member") {
      const result = await pool.query({ text: "SELECT member_code, member_name FROM members WHERE is_deleted = FALSE ORDER BY member_name" });
      locals.members = result.rows;
    } else if (page === "provider") {
      const result = await pool.query({ text: "SELECT provider_code, provider_name FROM providers WHERE is_deleted = FALSE ORDER BY provider_name" });
      locals.providers = result.rows;
    }
    return res.status(400).render(`manager/reports/${page}`, locals);
  }
  next();
});

async function loadMemberReport(memberCode, period) {
  const { periodLabel, periodEnd, startIso, endIso } = period;

  const membersResult = await pool.query({
    text: `SELECT member_code, member_name FROM members WHERE is_deleted = FALSE ORDER BY member_name`
  });
  const members = membersResult.rows;

  if (!memberCode) {
    return {
      members,
      selectedCode: "",
      member: null,
      services: [],
      periodLabel,
      periodEnd
    };
  }

  const memberResult = await pool.query({
    text: `SELECT member_code, member_name, address, city, state, zipcode
           FROM members
           WHERE member_code = $1 AND is_deleted = FALSE`,
    values: [memberCode]
  });
  const member = memberResult.rows[0] ?? null;

  if (!member) {
    return {
      members,
      selectedCode: memberCode,
      member: null,
      services: [],
      periodLabel,
      periodEnd
    };
  }

  const servicesResult = await pool.query({
    text: `SELECT sr.date_of_service, p.provider_name, s.service_name
           FROM service_records sr
           JOIN providers p ON p.provider_code = sr.provider_code
           JOIN services s ON s.service_code = sr.service_code
           WHERE sr.member_code = $1 AND sr.date_of_service BETWEEN $2 AND $3
           ORDER BY sr.date_of_service ASC`,
    values: [memberCode, startIso, endIso]
  });

  const services = servicesResult.rows.map((row) => ({
    displayDate: formatDisplayDate(row.date_of_service),
    providerName: row.provider_name,
    serviceName: row.service_name
  }));

  return {
    members,
    selectedCode: memberCode,
    member,
    services,
    periodLabel,
    periodEnd
  };
}

router.get("/", (req, res) => {
  res.render("manager/reports/index");
});

router.get("/member", async (req, res) => {
  // Backend: load members (member_code, member_name) for the selector.
  // Read req.query.code into selectedCode, or "" if none was selected.
  // Load member: member_code, member_name, address, city, state, zipcode; use null if not found.
  // Load services: displayDate (MM-DD-YYYY), providerName, serviceName.
  // Sort services by date ascending; use [] when empty.
  // Provide periodLabel for the reporting period.
  const selectedCode = req.query.code ?? "";
  const {
    members,
    member,
    services,
    periodLabel
  } = await loadMemberReport(selectedCode, res.locals.period);

  res.status(selectedCode && !member ? 404 : 200).render(
    "manager/reports/member",
    {
      members,
      selectedCode,
      member: member ?? null,
      services,
      periodLabel,
      message: selectedCode && !member ? "Member not found." : ""
    }
  );
});

router.get("/member/download", async (req, res) => {
  // Backend: find member using req.query.code; use null if not found.
  const selectedCode = req.query.code ?? "";
  const { member, services, periodLabel, periodEnd } =
    await loadMemberReport(selectedCode, res.locals.period);

  if (!member) return res.status(404).send("Member not found.");

  // Backend: prepare PDF with the same member details, period, and services
  // as the page. Sort services by date ascending.
  // Include the member name and generation date in the filename.
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${reportFilename("member", member.member_name)}"`
  );
  res.setHeader("Cache-Control", "no-store");

  const doc = buildMemberReportPdf(member, services, periodLabel);
  doc.pipe(res);
});

async function loadProviderReport(providerCode, period) {
  const { periodEnd, periodLabel, startIso, endIso } = period;

  const providersResult = await pool.query({
    text: `SELECT provider_code, provider_name FROM providers WHERE is_deleted = FALSE ORDER BY provider_name`
  });
  const providers = providersResult.rows;

  if (!providerCode) {
    return {
      providers,
      selectedCode: "",
      report: null,
      periodEnd
    };
  }

  const providerResult = await pool.query({
    text: `SELECT provider_code, provider_name, address, city, state, zipcode
           FROM providers
           WHERE provider_code = $1 AND is_deleted = FALSE`,
    values: [providerCode]
  });
  const provider = providerResult.rows[0] ?? null;

  if (!provider) {
    return {
      providers,
      selectedCode: providerCode,
      report: null,
      periodEnd
    };
  }

  const servicesResult = await pool.query({
    text: `SELECT sr.date_of_service, sr.date_received, sr.service_code, sr.fee_paid,
                  m.member_code, m.member_name
           FROM service_records sr
           JOIN members m ON m.member_code = sr.member_code
           WHERE sr.provider_code = $1 AND sr.date_of_service BETWEEN $2 AND $3
           ORDER BY sr.date_of_service ASC, sr.date_received ASC`,
    values: [providerCode, startIso, endIso]
  });

  const services = servicesResult.rows.map((row) => ({
    displayDate: formatDisplayDate(row.date_of_service),
    displayReceivedAt: formatDisplayDateTime(row.date_received),
    memberName: row.member_name,
    memberCode: row.member_code,
    serviceCode: row.service_code,
    fee: Number(row.fee_paid)
  }));

  const totalConsultations = services.length;
  const totalFee = services.reduce((sum, service) => sum + service.fee, 0);

  return {
    providers,
    selectedCode: providerCode,
    report: {
      provider,
      services,
      periodLabel,
      periodEnd,
      totalConsultations,
      totalFee
    },
    periodEnd
  };
}

router.get("/provider", async (req, res) => {
  // Backend: load providers (provider_code, provider_name), and selectedCode from req.query.code or "".
  // Provide report, or null if none selected/found. report needs:
  // provider: provider_code, provider_name, address, city, state, zipcode.
  // services: displayDate, memberName, memberCode, serviceCode, fee,
  // displayReceivedAt (MM-DD-YYYY HH:MM:SS); use [] when empty.
  // periodLabel, totalConsultations, totalFee.
  // Display service dates as MM-DD-YYYY; calculate totals for the same period.
  const selectedCode = req.query.code ?? "";
  const { providers, report } = await loadProviderReport(selectedCode, res.locals.period);

  res.status(selectedCode && !report ? 404 : 200).render(
    "manager/reports/provider",
    {
      providers,
      selectedCode,
      report,
      message: selectedCode && !report ? "Provider not found." : ""
    }
  );
});

router.get("/provider/download", async (req, res) => {
  // Backend: load report using req.query.code; use null if not found.
  const selectedCode = req.query.code ?? "";
  const { report } = await loadProviderReport(selectedCode, res.locals.period);

  if (!report) return res.status(404).send("Provider not found.");

  // Backend: prepare PDF with all fields and totals from the page.
  // Include the provider name and generation date and time in the filename.
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${reportFilename("provider", report.provider.provider_name)}"`
  );
  res.setHeader("Cache-Control", "no-store");

  const doc = buildProviderReportPdf(report);
  doc.pipe(res);
});

async function loadAccountsPayableReport(period) {
  const { periodLabel, periodEnd, startIso, endIso } = period;

  const providersResult = await pool.query({
    text: `SELECT p.provider_code, p.provider_name,
                  COUNT(*)::int AS consultations,
                  COALESCE(SUM(sr.fee_paid), 0) AS total_fee
           FROM service_records sr
           JOIN providers p ON p.provider_code = sr.provider_code
           WHERE sr.date_of_service BETWEEN $1 AND $2
           GROUP BY p.provider_code, p.provider_name
           ORDER BY p.provider_name`,
    values: [startIso, endIso]
  });

  const membersResult = await pool.query({
    text: `SELECT m.member_code, m.member_name,
                  COUNT(*)::int AS consultations,
                  COALESCE(SUM(sr.fee_paid), 0) AS total_fee
           FROM service_records sr
           JOIN members m ON m.member_code = sr.member_code
           WHERE sr.date_of_service BETWEEN $1 AND $2
           GROUP BY m.member_code, m.member_name
           ORDER BY m.member_name`,
    values: [startIso, endIso]
  });

  // fee_paid is stored in dollars; the view expects cents.
  const providers = providersResult.rows.map((row) => ({
    id: row.provider_code,
    name: row.provider_name,
    consultations: Number(row.consultations),
    totalFeeCents: Math.round(Number(row.total_fee) * 100)
  }));

  const members = membersResult.rows.map((row) => ({
    id: row.member_code,
    name: row.member_name,
    consultations: Number(row.consultations),
    totalFeeCents: Math.round(Number(row.total_fee) * 100)
  }));

  const totalProviders = providers.length;
  const totalMembers = members.length;
  const totalConsultations = providers.reduce(
    (sum, provider) => sum + provider.consultations,
    0
  );
  const totalFeeCents = providers.reduce(
    (sum, provider) => sum + provider.totalFeeCents,
    0
  );

  return {
    periodLabel,
    periodEnd,
    providers,
    members,
    totalProviders,
    totalMembers,
    totalConsultations,
    totalFeeCents
  };
}

router.get("/accounts-payable", async (req, res) => {
  // Backend: provide report with periodLabel, providers, and members
  // (use [] if empty). Each provider/member needs id, name, consultations,
  // totalFeeCents. Also provide totalProviders, totalMembers,
  // totalConsultations, totalFeeCents for the same reporting period.
  const report = await loadAccountsPayableReport(res.locals.period);
  res.render("manager/reports/accounts-payable", { report });
});

router.get("/accounts-payable/download", async (req, res) => {
  // Backend: prepare PDF with provider and member rows plus overall totals
  // matching the displayed report. periodEnd is YYYY-MM-DD for the filename.
  const report = await loadAccountsPayableReport(res.locals.period);

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="accounts-payable-${report.periodEnd}.pdf"`
  );
  res.setHeader("Cache-Control", "no-store");

  const doc = buildAccountsPayablePdf(report);
  doc.pipe(res);
});

export default router;
