// ==============================================================================
// Date:     12/04/2026
// Course:   CS314
// Program:  ChocAn Simulator
// File:     routes/manager/weekly-reports.test.js
//
// Purpose:  Test batch labels, generation responses, validation errors, and stored downloads.
// ==============================================================================

import { beforeEach, describe, expect, it, vi } from "vitest";
import { pool } from "../../utils/db-connection.js";
import { request } from "../../tests/route-request.js";
import router from "./weekly-reports.js";

vi.mock("../../utils/db-connection.js", () => ({
  pool: { query: vi.fn() }
}));

beforeEach(() => {
  vi.resetAllMocks();
  pool.query.mockResolvedValue({ rows: [], rowCount: 0 });
});

import { generateWeeklyReports } from "../../services/weekly-reports.js";

vi.mock("../../services/weekly-reports.js", () => ({
  generateWeeklyReports: vi.fn(),
  latestFriday: () => "2026-12-04",
  shiftDate: value => value,
  REPORT_TIMEZONE: "America/Los_Angeles"
}));

describe("Manager weekly reports", () => {
  it("labels saved files with their report type and recipient", async () => {
    pool.query.mockResolvedValueOnce({ rows: [{ run_id: 1 }] });
    pool.query.mockResolvedValueOnce({ rows: [
      { filename: "member-Jane_Doe-100000001-2026-12-04.pdf" },
      { filename: "eft-900000001-2026-12-03.csv", provider_name: "Clinic" },
      { filename: "accounts-payable-2026-12-03.pdf" }
    ] });

    const result = await request(router, "GET", "/");

    expect(result.data.files.map(file => file.reportType)).toEqual([
      "Member report", "EFT payment file", "Accounts payable"
    ]);
    expect(result.data.files[0].recipient).toBe("Jane Doe (100000001)");
  });

  it("preserves invalid input with an inline error", async () => {
    generateWeeklyReports.mockRejectedValueOnce(new RangeError("Select a valid Friday."));

    const result = await request(router, "POST", "/", { body: { start: "bad" } });

    expect(result.status).toBe(400);
    expect(result.data.start).toBe("bad");
    expect(result.data.message).toBe("Select a valid Friday.");
  });

  it("reports a busy generator without claiming success", async () => {
    generateWeeklyReports.mockResolvedValueOnce({ busy: true });

    const result = await request(router, "POST", "/", { body: { start: "2026-09-04" } });

    expect(result.status).toBe(409);
    expect(result.data.message).toContain("Another batch");
  });

  it("explains when a completed batch already exists", async () => {
    generateWeeklyReports.mockResolvedValueOnce({ existing: true });

    const result = await request(router, "POST", "/", { body: { start: "2026-09-04" } });

    expect(result.data.message).toContain("already been generated");
  });

  it("downloads the exact stored bytes and filename", async () => {
    const content = Buffer.from("saved report");
    pool.query.mockResolvedValueOnce({ rows: [{ filename: "report.pdf", content_type: "application/pdf", content }] });

    const result = await request(router, "GET", "/files/12");

    expect(result.body).toEqual(content);
    expect(result.filename).toBe("report.pdf");
    expect(pool.query.mock.calls[0][1]).toEqual(["12"]);
  });

  it("rejects malformed file IDs without a database lookup", async () => {
    const result = await request(router, "GET", "/files/invalid");

    expect(result.status).toBe(404);
    expect(pool.query).not.toHaveBeenCalled();
  });

  it("returns 404 for an unavailable file", async () => {
    const result = await request(router, "GET", "/files/12");

    expect(result.status).toBe(404);
  });
});
