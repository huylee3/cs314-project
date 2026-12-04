-- ==============================================================================
-- Date:     12/04/2026
-- Course:   CS314
-- Program:  ChocAn Simulator
-- File:     scripts/01_setup_tables.sql
--
-- Purpose:  Create the core ChocAn tables, constraints, relationships, and indexes.
-- ==============================================================================

-- =========================================================
-- ChocAn Database Setup
-- PostgreSQL
--
-- Creates the five core tables, their relationships, and
-- indexes used by reporting queries.
--
-- Assumes you have already created and connected to the
-- ChocAn database. This script does not create the database.
-- =========================================================


-- =========================================================
-- 1. MEMBERS
-- =========================================================

CREATE TABLE members (
    member_code VARCHAR(9) PRIMARY KEY
        CHECK (member_code ~ '^[0-9]{9}$'),
    member_name VARCHAR(25) NOT NULL,
    address VARCHAR(25) NOT NULL,
    city VARCHAR(14) NOT NULL,
    state CHAR(2) NOT NULL,
    zipcode VARCHAR(5) NOT NULL
        CHECK (zipcode ~ '^[0-9]{5}$'),
    status VARCHAR(10) NOT NULL DEFAULT 'VALID'
        CHECK (status IN ('VALID', 'SUSPENDED')),
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);


-- =========================================================
-- 2. PROVIDERS
-- =========================================================

CREATE TABLE providers (
    provider_code VARCHAR(9) PRIMARY KEY
        CHECK (provider_code ~ '^[0-9]{9}$'),
    provider_name VARCHAR(25) NOT NULL,
    address VARCHAR(25) NOT NULL,
    city VARCHAR(14) NOT NULL,
    state CHAR(2) NOT NULL,
    zipcode VARCHAR(5) NOT NULL
        CHECK (zipcode ~ '^[0-9]{5}$'),
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

-- =========================================================
-- 3. USERS
-- =========================================================

CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL
        CHECK (role IN ('MANAGER', 'PROVIDER')),
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

-- =========================================================
-- 4. SERVICES
-- =========================================================

CREATE TABLE services (
    service_code VARCHAR(6) PRIMARY KEY
        CHECK (service_code ~ '^[0-9]{6}$'),
    service_name VARCHAR(20) NOT NULL,
    fee NUMERIC(5,2) NOT NULL
        CHECK (fee >= 0),
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);


-- =========================================================
-- 5. SERVICE RECORDS
-- Each record references one member, provider, and service.
-- fee_paid preserves the fee associated with this consultation.
-- =========================================================

CREATE TABLE service_records (
    record_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    date_received TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    date_of_service DATE NOT NULL,
    provider_code VARCHAR(9) NOT NULL
        REFERENCES providers(provider_code) ON DELETE RESTRICT,
    member_code VARCHAR(9) NOT NULL
        REFERENCES members(member_code) ON DELETE RESTRICT,
    service_code VARCHAR(6) NOT NULL
        REFERENCES services(service_code) ON DELETE RESTRICT,
    comments VARCHAR(100),
    fee_paid NUMERIC(5,2) NOT NULL
        CHECK (fee_paid >= 0)
);


-- =========================================================
-- 6. INDEXES
-- Primary keys are indexed automatically by PostgreSQL.
-- These indexes support report filtering and sorting.
-- =========================================================

-- Member report: locate a member's services by service date.
CREATE INDEX idx_records_member_date
ON service_records(member_code, date_of_service);

-- Provider report: locate a provider's services by received date.
CREATE INDEX idx_records_provider_received
ON service_records(provider_code, date_received);

-- Weekly accounting reports: filter records by service date.
CREATE INDEX idx_records_service_date
ON service_records(date_of_service);

-- Provider Directory: list services alphabetically.
CREATE INDEX idx_services_name
ON services(service_name);


-- =========================================================
-- END OF DATABASE SETUP
-- =========================================================
