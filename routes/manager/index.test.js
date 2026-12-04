// ==============================================================================
// Date:     12/04/2026
// Course:   CS314
// Program:  ChocAn Simulator
// File:     routes/manager/index.test.js
//
// Purpose:  Test manager login, session identity, and access restrictions on manager routes.
// ==============================================================================

import { beforeEach, describe, expect, it, vi } from "vitest";
import { pool } from "../../utils/db-connection.js";
import { request } from "../../tests/route-request.js";
import router from "./index.js";

vi.mock("../../utils/db-connection.js", () => ({
  pool: { query: vi.fn() }
}));

beforeEach(() => {
  vi.resetAllMocks();
  pool.query.mockResolvedValue({ rows: [], rowCount: 0 });
});

describe("Manager login and access", () => {
  it("rejects missing credentials without querying the database", async () => {
    const result = await request(router, "POST", "/login");

    expect(result.status).toBe(400);
    expect(pool.query).not.toHaveBeenCalled();
  });

  it("rejects an incorrect password", async () => {
    pool.query.mockResolvedValueOnce({ rows: [{ password: "correct", role: "MANAGER" }] });

    const result = await request(router, "POST", "/login", { body: { username: "demo", password: "wrong" } });

    expect(result.status).toBe(401);
    expect(result.session.user).toBeUndefined();
  });

  it("rejects a provider account at manager login", async () => {
    pool.query.mockResolvedValueOnce({ rows: [{ password: "demo", role: "PROVIDER" }] });

    const result = await request(router, "POST", "/login", { body: { username: "clinic", password: "demo" } });

    expect(result.status).toBe(403);
    expect(result.session.user).toBeUndefined();
  });

  it("stores manager identity without putting the password in the session", async () => {
    pool.query.mockResolvedValueOnce({ rows: [{ id: 1, username: "demo", password: "demo", role: "MANAGER" }] });

    const result = await request(router, "POST", "/login", { body: { username: " demo ", password: "demo" } });

    expect(result.location).toBe("/manager");
    expect(result.session.user).toEqual({ id: 1, username: "demo", role: "MANAGER" });
    expect(pool.query.mock.calls[0][0].values).toEqual(["demo"]);
  });

  it.each(["/", "/members/new", "/providers/new", "/services/new", "/reports", "/eft", "/weekly-reports"])(
    "protects %s from provider access", async path => {
      const result = await request(router, "GET", path, { session: { user: { role: "PROVIDER" } } });

      expect(result.location).toBe("/manager/login");
      expect(pool.query).not.toHaveBeenCalled();
    }
  );

  it("allows a manager to view the dashboard", async () => {
    const result = await request(router, "GET", "/", { session: { user: { role: "MANAGER" } } });

    expect(result.view).toBe("manager/dashboard");
  });
});
