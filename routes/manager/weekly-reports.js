// ==============================================================================
// Date:     12/04/2026
// Course:   CS314
// Program:  ChocAn Simulator
// File:     routes/manager/weekly-reports.js
//
// Purpose:  Display saved batches, handle weekly generation requests, and serve stored files.
//
// Routes:
//   GET  /manager/weekly-reports
//        Display saved batches.
//   POST /manager/weekly-reports
//        Generate or retry a weekly batch.
//   GET  /manager/weekly-reports/files/:fileId
//        Download saved file.
//
// Access: MANAGER role checked by routes/manager/index.js.
// Data: weekly_report_runs, weekly_report_files, and providers.
// Input: start is a completed Friday; fileId identifies a saved download.
// Generation: services/weekly-reports.js builds and stores the batch.
// Output: saved-batch page and stored PDF/CSV downloads.
// ==============================================================================

import { Router } from "express";
import { pool } from "../../utils/db-connection.js";
import {
  generateWeeklyReports,
  latestFriday,
  shiftDate,
  REPORT_TIMEZONE
} from "../../services/weekly-reports.js";

const router = Router();

// Load saved batches and their available downloads.
async function renderPage(res, {
  status = 200,
  message = "",
  start = shiftDate(latestFriday(), 0)
} = {}) {
  const { rows: runs } = await pool.query(`SELECT run_id, period_start::text AS period_start,
    period_end::text AS period_end, status, source, generated_at, error_message
    FROM weekly_report_runs ORDER BY period_start DESC`);
  const { rows: files } = await pool.query(`SELECT f.file_id, f.run_id, f.filename, p.provider_name
    FROM weekly_report_files f
    LEFT JOIN providers p ON p.provider_code = substring(f.filename from '^eft-([0-9]{9})-')
    JOIN weekly_report_runs r USING (run_id) WHERE r.status = 'complete' ORDER BY f.filename`);

  for (const file of files) {
    const match = file.filename.match(/^(member|provider)-(.+)-([0-9]{9})-/);
    if (match) {
      file.reportType = match[1] === "member" ? "Member report" : "Provider report";
      file.recipient = match[2].replaceAll("_", " ") + ` (${match[3]})`;
      file.format = "PDF";
    } else if (file.filename.startsWith("eft-")) {
      file.reportType = "EFT payment file";
      file.recipient = `Payment processor — ${file.provider_name || file.filename.split("-")[1]}`;
      file.format = "CSV";
    } else {
      file.reportType = "Accounts payable";
      file.recipient = "ChocAn manager";
      file.format = "PDF";
    }
  }

  res.status(status).render("manager/weekly-reports", {
    runs,
    files,
    message,
    start,
    timezone: REPORT_TIMEZONE
  });
}

router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// Display the Weekly Reports page.
router.get("/", async (req, res) => renderPage(res));

// Generate a completed week or retry a failed batch.
router.post("/", async (req, res, next) => {
  try {
    const result = await generateWeeklyReports(req.body.start);
    return renderPage(res, {
      start: req.body.start,
      status: result.busy ? 409 : 200,
      message: result.busy ? "Another batch is being generated. Please try again shortly."
        : result.existing ? "This week has already been generated. Its saved files are available below."
        : "Weekly reports and EFT files generated successfully."
    });
  } catch (error) {
    if (error instanceof RangeError) {
      return renderPage(res, {
        status: 400,
        message: error.message,
        start: typeof req.body.start === "string" ? req.body.start : ""
      });
    }

    console.error("Weekly report generation:", error.message);
    try {
      return await renderPage(res, {
        status: 500,
        message: "Generation failed. Check the database connection and try again."
      });
    } catch (renderError) {
      next(renderError);
    }
  }
});

// Download a saved file from a completed batch.
router.get("/files/:fileId", async (req, res) => {
  if (!/^[0-9]+$/.test(req.params.fileId)) {
    return res.sendStatus(404);
  }

  const { rows } = await pool.query(`SELECT f.filename, f.content_type, f.content
    FROM weekly_report_files f JOIN weekly_report_runs r USING (run_id)
    WHERE f.file_id::text = $1 AND r.status = 'complete'`, [req.params.fileId]);

  if (!rows[0]) {
    return res.status(404).send("Report file not found.");
  }

  res.attachment(rows[0].filename).type(rows[0].content_type).send(rows[0].content);
});

export default router;
