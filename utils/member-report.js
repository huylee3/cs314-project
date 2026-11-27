import PDFDocument from "pdfkit";
import dayjs from "dayjs"

function formatDisplayDate(date) {
  return dayjs(date).format('MM-DD-YYYY');
}

function formatDisplayDateTime(date) {
  
  return dayjs(date).format("MM-DD-YYYY HH:MM:ss");
}

function truncate(value, maxLength) {
  return String(value ?? "").slice(0, maxLength);
}

function formatFee(amount) {
  return Number(amount || 0).toLocaleString("en-US", {
    style: "currency",
    currency: "USD"
  });
}

function getReportingPeriod(reference = new Date()) {
  const startPeriod = dayjs(reference).startOf('week');
  const endPeriod = dayjs(reference).endOf('week');

  return {
    startIso: startPeriod.format("YYYY-MM-DD"),
    endIso: endPeriod.format("YYYY-MM-DD"),
    periodLabel: `${startPeriod.format("MM-DD-YYYY")} to ${endPeriod.format("MM-DD-YYYY")}`,
    periodEnd: endPeriod.format("YYYY-MM-DD")
  };
}

function buildMemberReportPdf(member, services, periodLabel) {
  const doc = new PDFDocument({ margin: 50 });

  doc.fontSize(18).text("ChocAn Member Report", { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(11).text(`Reporting period: ${periodLabel}`);
  doc.moveDown();

  doc.fontSize(14).text("Member information");
  doc.moveDown(0.5);
  doc.fontSize(11);
  doc.text(`Member name: ${truncate(member.member_name, 25)}`);
  doc.text(`Member number: ${truncate(member.member_code, 9)}`);
  doc.text(`Member street address: ${truncate(member.address, 25)}`);
  doc.text(`Member city: ${truncate(member.city, 14)}`);
  doc.text(`Member state: ${truncate(member.state, 2)}`);
  doc.text(`Member zip code: ${truncate(member.zipcode, 5)}`);
  doc.moveDown();

  doc.fontSize(14).text("Services provided");
  doc.moveDown(0.5);
  doc.fontSize(11);

  if (services.length === 0) {
    doc.text("No services were recorded for this member during this period.");
  } else {
    for (const service of services) {
      doc.text(`Date of service: ${service.displayDate}`);
      doc.text(`Provider name: ${truncate(service.providerName, 25)}`);
      doc.text(`Service name: ${truncate(service.serviceName, 20)}`);
      doc.moveDown(0.5);
    }
  }

  doc.end();
  return doc;
}

function buildProviderReportPdf(report) {
  const doc = new PDFDocument({ margin: 50 });
  const { provider, services, periodLabel, totalConsultations, totalFee } =
    report;

  doc.fontSize(18).text("ChocAn Provider Report", { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(11).text(`Reporting period: ${periodLabel}`);
  doc.moveDown();

  doc.fontSize(14).text("Provider information");
  doc.moveDown(0.5);
  doc.fontSize(11);
  doc.text(`Provider name: ${truncate(provider.provider_name, 25)}`);
  doc.text(`Provider number: ${truncate(provider.provider_code, 9)}`);
  doc.text(`Provider street address: ${truncate(provider.address, 25)}`);
  doc.text(`Provider city: ${truncate(provider.city, 14)}`);
  doc.text(`Provider state: ${truncate(provider.state, 2)}`);
  doc.text(`Provider zip code: ${truncate(provider.zipcode, 5)}`);
  doc.moveDown();

  doc.fontSize(14).text("Services provided");
  doc.moveDown(0.5);
  doc.fontSize(11);

  if (services.length === 0) {
    doc.text("No services were recorded for this provider during this period.");
  } else {
    for (const service of services) {
      doc.text(`Date of service: ${service.displayDate}`);
      doc.text(
        `Date and time data were received by the computer: ${service.displayReceivedAt}`
      );
      doc.text(`Member name: ${truncate(service.memberName, 25)}`);
      doc.text(`Member number: ${truncate(service.memberCode, 9)}`);
      doc.text(`Service code: ${truncate(service.serviceCode, 6)}`);
      doc.text(`Fee to be paid: ${formatFee(service.fee)}`);
      doc.moveDown(0.5);
    }
  }

  doc.moveDown(0.5);
  doc.fontSize(14).text("Weekly totals");
  doc.moveDown(0.5);
  doc.fontSize(11);
  doc.text(
    `Total number of consultations with members: ${String(totalConsultations).padStart(3, "0").slice(-3)}`
  );
  doc.text(`Total fee for the week: ${formatFee(totalFee)}`);

  doc.end();
  return doc;
}

function buildAccountsPayablePdf(report) {
  const doc = new PDFDocument({ margin: 50 });
  const {
    providers,
    members,
    periodLabel,
    totalProviders,
    totalMembers,
    totalConsultations,
    totalFeeCents
  } = report;

  doc.fontSize(18).text("ChocAn Accounts Payable Report", { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(11).text(`Reporting period: ${periodLabel}`);
  doc.moveDown();

  doc.fontSize(14).text("Provider totals");
  doc.moveDown(0.5);
  doc.fontSize(11);

  if (providers.length === 0) {
    doc.text("No provider activity was recorded during this period.");
  } else {
    for (const provider of providers) {
      doc.text(`Provider number: ${truncate(provider.id, 9)}`);
      doc.text(`Provider name: ${truncate(provider.name, 25)}`);
      doc.text(`Consultations: ${provider.consultations}`);
      doc.text(
        `Total fee for the week: ${formatFee(provider.totalFeeCents / 100)}`
      );
      doc.moveDown(0.5);
    }
  }

  doc.moveDown(0.5);
  doc.fontSize(14).text("Member totals");
  doc.moveDown(0.5);
  doc.fontSize(11);

  if (members.length === 0) {
    doc.text("No member activity was recorded during this period.");
  } else {
    for (const member of members) {
      doc.text(`Member number: ${truncate(member.id, 9)}`);
      doc.text(`Member name: ${truncate(member.name, 25)}`);
      doc.text(`Consultations: ${member.consultations}`);
      doc.text(
        `Total fee for the week: ${formatFee(member.totalFeeCents / 100)}`
      );
      doc.moveDown(0.5);
    }
  }

  doc.moveDown(0.5);
  doc.fontSize(14).text("Overall totals");
  doc.moveDown(0.5);
  doc.fontSize(11);
  doc.text(`Total number of providers: ${totalProviders}`);
  doc.text(`Total number of members: ${totalMembers}`);
  doc.text(`Total number of consultations: ${totalConsultations}`);
  doc.text(`Overall fee total: ${formatFee(totalFeeCents / 100)}`);

  doc.end();
  return doc;
}

export {
  formatDisplayDate,
  formatDisplayDateTime,
  getReportingPeriod,
  buildMemberReportPdf,
  buildProviderReportPdf,
  buildAccountsPayablePdf
};
