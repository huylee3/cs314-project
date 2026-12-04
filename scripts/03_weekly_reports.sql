-- ==============================================================================
-- Date:     12/04/2026
-- Course:   CS314
-- Program:  ChocAn Simulator
-- File:     scripts/03_weekly_reports.sql
--
-- Purpose:  Create weekly batch, file-storage, and scheduling tables without resetting data.
-- ==============================================================================

-- =========================================================
-- ChocAn Weekly Reports Setup
-- PostgreSQL
--
-- Creates tables for weekly batches, downloadable files,
-- and the saved scheduling position.
-- Safe to run against an existing ChocAn database.
-- =========================================================


-- =========================================================
-- 1. WEEKLY REPORT RUNS
-- Tracks one batch per reporting week and its generation status.
-- =========================================================

CREATE TABLE IF NOT EXISTS weekly_report_runs (
  run_id SERIAL PRIMARY KEY,
  period_start DATE NOT NULL UNIQUE,
  period_end DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('running', 'complete', 'failed')),
  source TEXT NOT NULL CHECK (source IN ('manual', 'scheduled')),
  generated_at TIMESTAMPTZ,
  error_message TEXT,
  CHECK (period_end = period_start + 6)
);


-- =========================================================
-- 2. WEEKLY REPORT FILES
-- Stores individual PDF and EFT files belonging to each batch.
-- =========================================================

CREATE TABLE IF NOT EXISTS weekly_report_files (
  file_id SERIAL PRIMARY KEY,
  run_id INTEGER NOT NULL REFERENCES weekly_report_runs(run_id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  content_type TEXT NOT NULL,
  content BYTEA NOT NULL
);


-- =========================================================
-- 3. WEEKLY REPORT SCHEDULE
-- Stores the last completed cutoff so missed weeks can be generated.
-- =========================================================

CREATE TABLE IF NOT EXISTS weekly_report_schedule (
  schedule_id INTEGER PRIMARY KEY CHECK (schedule_id = 1),
  last_cutoff DATE NOT NULL
);


-- =========================================================
-- END OF WEEKLY REPORTS SETUP
-- =========================================================
