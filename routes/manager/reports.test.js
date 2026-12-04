// ==============================================================================
// Date:     12/04/2026
// Course:   CS314
// Program:  ChocAn Simulator
// File:     routes/manager/reports.test.js
//
// Purpose:  Test report date errors, missing records, selected periods, and fee totals.
// ==============================================================================

import { beforeEach, describe, expect, it, vi } from "vitest";
import { pool } from "../../utils/db-connection.js";
import { request } from "../../tests/route-request.js";
import router from "./reports.js";

vi.mock("../../utils/db-connection.js", () => ({
  pool: { query: vi.fn() }
}));

beforeEach(() => {
  vi.resetAllMocks();
  pool.query.mockResolvedValue({ rows: [], rowCount: 0 });
});

const range = "start=2026-09-04&end=2026-09-10";

describe("Manager reports", () => {
  it.each(["member", "provider", "accounts-payable"])(
    "renders date errors inside the %s page", async page => {
      const result = await request(router, "GET", `/${page}/download?start=2026-09-10&end=2026-09-04&code=100000001`);

      expect(result.status).toBe(400);
      expect(result.view).toBe(`manager/reports/${page}`);
      expect(result.data.dateError).toBeTruthy();
      expect(result.data.selectedCode).toBe("100000001");
    }
  );

  it("returns 404 for a missing member download", async () => {
    const result = await request(router, "GET", `/member/download?${range}&code=100000001`);

    expect(result.status).toBe(404);
  });

  it("loads member consultations using the selected date range", async () => {
    pool.query.mockResolvedValueOnce({ rows: [{ member_code: "100000001" }] });
    pool.query.mockResolvedValueOnce({ rows: [{ member_code: "100000001", member_name: "Jane" }] });
    pool.query.mockResolvedValueOnce({ rows: [{ date_of_service: "2026-09-05", provider_name: "Clinic", service_name: "Therapy" }] });

    const result = await request(router, "GET", `/member?${range}&code=100000001`);

    expect(result.data.services).toEqual([{ displayDate: "09-05-2026", providerName: "Clinic", serviceName: "Therapy" }]);
    expect(pool.query.mock.calls[2][0].values).toEqual(["100000001", "2026-09-04", "2026-09-10"]);
  });

  it("calculates provider consultations and historical fee totals", async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });
    pool.query.mockResolvedValueOnce({ rows: [{ provider_code: "900000001" }] });
    pool.query.mockResolvedValueOnce({ rows: [
      { date_of_service: "2026-09-05", date_received: "2026-09-05T12:15:30", fee_paid: "85.50" },
      { date_of_service: "2026-09-06", date_received: "2026-09-06T12:15:30", fee_paid: "65.25" }
    ] });

    const result = await request(router, "GET", `/provider?${range}&code=900000001`);

    expect(result.data.report.totalConsultations).toBe(2);
    expect(result.data.report.totalFee).toBe(150.75);
  });

  it("does not count member and provider totals twice in accounts payable", async () => {
    pool.query.mockResolvedValueOnce({ rows: [
      { provider_code: "900000001", provider_name: "Clinic", consultations: 2, total_fee: "150.75" }
    ] });
    pool.query.mockResolvedValueOnce({ rows: [
      { member_code: "100000001", member_name: "Jane", consultations: 2, total_fee: "150.75" }
    ] });

    const result = await request(router, "GET", `/accounts-payable?${range}`);

    expect(result.data.report).toEqual(expect.objectContaining({
      totalProviders: 1, totalMembers: 1, totalConsultations: 2, totalFeeCents: 15075
    }));
  });
});
