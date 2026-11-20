import { demoProviders } from "../data/demo-providers.js";
import { demoServiceRecords } from "../data/demo-service-records.js";

export function buildProviderReport(providerId) {
  const provider = demoProviders.find((item) => item.id === providerId);

  if (!provider) return null;

  const periodStart = "2026-11-09";
  const periodEnd = "2026-11-15";

  const formatDate = (date) => {
    const [year, month, day] = date.split("-");
    return `${month}-${day}-${year}`;
  };

  const services = demoServiceRecords
    .filter((record) => {
      return (
        record.providerId === provider.id &&
        record.serviceDate >= periodStart &&
        record.serviceDate <= periodEnd
      );
    })
    .sort((a, b) => a.serviceDate.localeCompare(b.serviceDate))
    .map((record) => {
      const [receivedDate, receivedTime] = record.receivedAt.split("T");

      return {
        ...record,
        displayDate: formatDate(record.serviceDate),
        displayReceivedAt: `${formatDate(receivedDate)} ${receivedTime}`
      };
    });

  return {
    provider,
    services,
    periodEnd,
    periodLabel: `${formatDate(periodStart)} to ${formatDate(periodEnd)}`,
    totalConsultations: services.length,
    totalFeeCents: services.reduce(
      (total, service) => total + service.feeCents,
      0
    )
  };
}

export function buildAccountsPayableReport() {
  const providers = demoProviders
    .map((provider) => {
      const report = buildProviderReport(provider.id);

      return {
        id: provider.id,
        name: provider.name,
        consultations: report.totalConsultations,
        totalFeeCents: report.totalFeeCents
      };
    })
    .filter((provider) => provider.consultations > 0)
    .sort((a, b) => a.name.localeCompare(b.name));

  return {
    periodLabel: "11-09-2026 to 11-15-2026",
    periodEnd: "2026-11-15",
    providers,
    totalProviders: providers.length,
    totalConsultations: providers.reduce(
      (total, provider) => total + provider.consultations,
      0
    ),
    totalFeeCents: providers.reduce(
      (total, provider) => total + provider.totalFeeCents,
      0
    )
  };
}

