// ==============================================================================
// Date:     12/04/2026
// Course:   CS314
// Program:  ChocAn Simulator
// File:     utils/member-report.test.js
//
// Purpose:  Test date formatting and the default reporting-period calculation.
// ==============================================================================

import { describe, expect, it } from "vitest";
import {
  formatDisplayDate,
  formatDisplayDateTime,
  getReportingPeriod
} from "./member-report.js";

describe("formatDisplayDate", () => {
  it("formats a date as MM-DD-YYYY", () => {
    expect(formatDisplayDate("2026-11-25T14:30:45")).toBe("11-25-2026");
  });
});

describe("formatDisplayDateTime", () => {
  it("formats using MM-DD-YYYY HH:mm:ss", () => {
    expect(formatDisplayDateTime("2026-11-25T14:30:45")).toBe(
      "11-25-2026 14:30:45"
    );
  });
});

describe("getReportingPeriod", () => {
  it("returns a stable week window for a known weekday", () => {
    // Thursday 2026-11-26; dayjs default week is Sunday–Saturday
    const result = getReportingPeriod(new Date("2026-11-26T12:00:00"));

    expect(result).toEqual({
      startIso: "2026-11-22",
      endIso: "2026-11-28",
      periodLabel: "11-22-2026 to 11-28-2026",
      periodEnd: "2026-11-28"
    });
  });
});
