// ==============================================================================
// Date:     12/04/2026
// Course:   CS314
// Program:  ChocAn Simulator
// File:     routes/manager/eft.test.js
//
// Purpose:  Test EFT date validation, payment totals, CSV escaping, and unavailable downloads.
// ==============================================================================

import { beforeEach, describe, expect, it, vi } from "vitest";
import { pool } from "../../utils/db-connection.js";
import { request } from "../../tests/route-request.js";
import router from "./eft.js";

vi.mock("../../utils/db-connection.js", () => ({
  pool: { query: vi.fn() }
}));

beforeEach(() => {
  vi.resetAllMocks();
  pool.query.mockResolvedValue({ rows: [], rowCount: 0 });
});

const range = "start=2026-09-04&end=2026-09-10";

describe("Manager EFT files", () => {
  it("keeps invalid date ranges on the form without querying payments", async () => {
    const result = await request(router, "GET", "/?start=2026-09-10&end=2026-09-04");

    expect(result.status).toBe(400);
    expect(result.view).toBe("manager/eft/index");
    expect(result.data.period.startIso).toBe("2026-09-10");
    expect(pool.query).not.toHaveBeenCalled();
  });

  it("adds payment amounts as numbers, not database strings", async () => {
    pool.query.mockResolvedValueOnce({ rows: [
      { id: "900000001", name: "Clinic A", total_fee_cents: "8500" },
      { id: "900000002", name: "Clinic B", total_fee_cents: "6500" }
    ] });

    const result = await request(router, "GET", `/?${range}`);

    expect(result.data.totalAmountCents).toBe(15000);
    expect(pool.query.mock.calls[0][0].values).toEqual(["2026-09-04", "2026-09-10", null]);
  });

  it("escapes provider names and exports dollars with two decimal places", async () => {
    pool.query.mockResolvedValueOnce({ rows: [
      { id: "900000001", name: 'Care, "West"', total_fee_cents: "8505" }
    ] });

    const result = await request(router, "GET", `/900000001/download?${range}`);

    expect(result.filename).toBe("eft-900000001-2026-09-10.csv");
    expect(result.body).toContain('"Care, ""West""",900000001,85.05');
    expect(result.headers["content-type"]).toBe("text/csv; charset=utf-8");
  });

  it("rejects malformed provider numbers", async () => {
    const result = await request(router, "GET", `/abc/download?${range}`);

    expect(result.status).toBe(400);
    expect(pool.query).not.toHaveBeenCalled();
  });

  it("returns 404 when the provider has no payment in the period", async () => {
    const result = await request(router, "GET", `/900000001/download?${range}`);

    expect(result.status).toBe(404);
  });
});
