// ==============================================================================
// Date:     12/04/2026
// Course:   CS314
// Program:  ChocAn Simulator
// File:     routes/manager/providers.test.js
//
// Purpose:  Test provider creation, validation, edits, and confirmed soft deletion.
// ==============================================================================

import { beforeEach, describe, expect, it, vi } from "vitest";
import { pool } from "../../utils/db-connection.js";
import { request } from "../../tests/route-request.js";
import router from "./providers.js";

vi.mock("../../utils/db-connection.js", () => ({
  pool: { query: vi.fn() }
}));

beforeEach(() => {
  vi.resetAllMocks();
  pool.query.mockResolvedValue({ rows: [], rowCount: 0 });
});

const person = {
  name: "Jane Doe",
  street: "123 Main St",
  city: "Portland",
  state: "or",
  zip: "97201"
};
const record = { provider_code: "900000001", provider_name: "Jane Doe" };

describe("Manager providers", () => {
  it("rejects invalid input before writing to the database", async () => {
    const result = await request(router, "POST", "/", { body: { ...person, zip: "bad" } });

    expect(result.status).toBe(400);
    expect(result.data.values.zip).toBe("bad");
    expect(pool.query).not.toHaveBeenCalled();
  });

  it("creates a record with a generated number and normalized state", async () => {
    pool.query.mockResolvedValueOnce({ rows: [{ next_code: "900000001" }] });
    pool.query.mockResolvedValueOnce({ rowCount: 1 });

    const result = await request(router, "POST", "/", { body: person });

    expect(result.data.message).toContain("900000001");
    expect(pool.query.mock.calls[1][0].values).toEqual(
      ["900000001", "Jane Doe", "123 Main St", "Portland", "OR", "97201"]
    );
  });

  it("returns 404 when editing an unknown record", async () => {
    const result = await request(router, "POST", "/900000001/edit", { body: person });

    expect(result.status).toBe(404);
    expect(pool.query).toHaveBeenCalledTimes(1);
  });

  it("requires confirmation before deleting", async () => {
    pool.query.mockResolvedValueOnce({ rows: [record] });

    const result = await request(router, "POST", "/900000001/delete", { body: { confirm: "no" } });

    expect(result.status).toBe(400);
    expect(pool.query).toHaveBeenCalledTimes(1);
  });

  it("soft-deletes a confirmed record and removes it from the selector", async () => {
    pool.query.mockResolvedValueOnce({ rows: [record] });
    pool.query.mockResolvedValueOnce({ rowCount: 1 });

    const result = await request(router, "POST", "/900000001/delete", { body: { confirm: "yes" } });

    expect(pool.query.mock.calls[1][0]).toEqual(expect.objectContaining({
      text: expect.stringContaining("SET is_deleted"),
      values: [true, "900000001"]
    }));
    expect(result.data.providers).toEqual([]);
  });

  it("saves validated edits", async () => {
    pool.query.mockResolvedValueOnce({ rows: [record] });
    pool.query.mockResolvedValueOnce({ rowCount: 1 });

    const result = await request(router, "POST", "/900000001/edit", {
      body: { ...person }
    });

    expect(result.status).toBe(200);
    expect(pool.query.mock.calls[1][0].values).toEqual(
      ["Jane Doe", "123 Main St", "Portland", "OR", "97201", "900000001"]
    );
  });
});
