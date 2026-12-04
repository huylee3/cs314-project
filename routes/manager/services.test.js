// ==============================================================================
// Date:     12/04/2026
// Course:   CS314
// Program:  ChocAn Simulator
// File:     routes/manager/services.test.js
//
// Purpose:  Test service fees, duplicate names, generated codes, edits, and deletion checks.
// ==============================================================================

import { beforeEach, describe, expect, it, vi } from "vitest";
import { pool } from "../../utils/db-connection.js";
import { request } from "../../tests/route-request.js";
import router from "./services.js";

vi.mock("../../utils/db-connection.js", () => ({
  pool: { query: vi.fn() }
}));

beforeEach(() => {
  vi.resetAllMocks();
  pool.query.mockResolvedValue({ rows: [], rowCount: 0 });
});

describe("Manager services", () => {
  it("rejects invalid fees without querying the database", async () => {
    const result = await request(router, "POST", "/", { body: { name: "Therapy", fee: "-1" } });

    expect(result.status).toBe(400);
    expect(pool.query).not.toHaveBeenCalled();
  });

  it("rejects a duplicate service name", async () => {
    pool.query.mockResolvedValueOnce({ rows: [{ service_code: "200001" }], rowCount: 1 });

    const result = await request(router, "POST", "/", { body: { name: "Therapy", fee: "85" } });

    expect(result.status).toBe(400);
    expect(result.data.message).toContain("already exists");
    expect(pool.query).toHaveBeenCalledTimes(1);
  });

  it("creates a service using dollars and a generated code", async () => {
    pool.query.mockResolvedValueOnce({ rows: [], rowCount: 0 });
    pool.query.mockResolvedValueOnce({ rows: [{ next_code: 200002 }] });
    pool.query.mockResolvedValueOnce({ rowCount: 1 });

    const result = await request(router, "POST", "/", { body: { name: "Therapy", fee: "85.50" } });

    expect(result.data.message).toContain("successfully");
    expect(pool.query.mock.calls[2][0].values).toEqual([200002, "Therapy", "85.50"]);
  });

  it("updates the fee without changing the service code", async () => {
    pool.query.mockResolvedValueOnce({ rows: [{ service_code: "200001" }] });
    pool.query.mockResolvedValueOnce({ rowCount: 1 });

    const result = await request(router, "POST", "/200001/edit", { body: { name: "Therapy", fee: "65" } });

    expect(result.data.values.service_code).toBe("200001");
    expect(pool.query.mock.calls[1][0].values).toEqual(["Therapy", "65", "200001"]);
  });

  it("does not delete a service without confirmation", async () => {
    pool.query.mockResolvedValueOnce({ rows: [{ service_code: "200001" }] });

    const result = await request(router, "POST", "/200001/delete");

    expect(result.status).toBe(400);
    expect(pool.query).toHaveBeenCalledTimes(1);
  });
});
