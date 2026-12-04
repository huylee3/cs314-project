// ==============================================================================
// Date:     12/04/2026
// Course:   CS314
// Program:  ChocAn Simulator
// File:     routes/provider/index.test.js
//
// Purpose:  Test member validation, service confirmation, historical fees, and rejected billing.
// ==============================================================================

import { beforeEach, describe, expect, it, vi } from "vitest";
import { pool } from "../../utils/db-connection.js";
import { request } from "../../tests/route-request.js";
import router from "./index.js";

vi.mock("../../utils/db-connection.js", () => ({
  pool: { query: vi.fn() }
}));

const session = { user: { role: "PROVIDER" } };
const body = {
  providerId: "900000001",
  memberNumber: "100000001",
  serviceCode: "200001",
  serviceDate: "2026-09-05",
  comments: "Consultation"
};

// The form loads the provider list, provider, member, and service in that order.
function loadRecords(status = "VALID") {
  pool.query.mockResolvedValueOnce({ rows: [{ id: "900000001", name: "Clinic" }] });
  pool.query.mockResolvedValueOnce({ rows: [{ id: "900000001", name: "Clinic" }] });
  pool.query.mockResolvedValueOnce({ rows: [{ id: "100000001", name: "Jane", status }] });
  pool.query.mockResolvedValueOnce({ rows: [{ code: "200001", name: "Therapy", fee: "85.00" }] });
}

beforeEach(() => {
  vi.resetAllMocks();
  pool.query.mockResolvedValue({ rows: [] });
});

describe("Provider service recording", () => {
  it("reports a missing member during validation", async () => {
    const result = await request(router, "POST", "/validate", {
      session, body: { memberNumber: "100000001" }
    });

    expect(result.data.validationStatus).toBe("Not Found");
    expect(result.data.member).toBeNull();
  });

  it.each(["/services", "/services/confirm"])(
    "rejects a suspended member at %s", async path => {
      loadRecords("SUSPENDED");

      const result = await request(router, "POST", path, { session, body });

      expect(result.status).toBe(400);
      expect(result.data.errorMessage).toContain("suspended");
      expect(pool.query).toHaveBeenCalledTimes(4);
    }
  );

  it("shows confirmation without saving the service yet", async () => {
    loadRecords();

    const result = await request(router, "POST", "/services", { session, body });

    expect(result.data.service.fee).toBe("85.00");
    expect(result.data.member.id).toBe("100000001");
    expect(pool.query).toHaveBeenCalledTimes(4);
  });

  it("saves the database fee instead of a submitted fee", async () => {
    loadRecords();
    pool.query.mockResolvedValueOnce({ rows: [{ record_id: "saved-id", fee_paid: "85.00" }] });

    const result = await request(router, "POST", "/services/confirm", {
      session, body: { ...body, fee: "0.01" }
    });

    expect(pool.query.mock.calls[4][0].values).toEqual([
      "900000001", "100000001", "200001", "2026-09-05", "Consultation", "85.00"
    ]);
    expect(result.data.savedRecord.id).toBe("saved-id");
  });

  it("rejects comments longer than 100 characters before saving", async () => {
    loadRecords();

    const result = await request(router, "POST", "/services/confirm", {
      session, body: { ...body, comments: "A".repeat(101) }
    });

    expect(result.status).toBe(400);
    expect(pool.query).toHaveBeenCalledTimes(4);
  });
});
