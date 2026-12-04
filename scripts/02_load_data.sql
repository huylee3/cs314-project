-- ==============================================================================
-- Date:     12/04/2026
-- Course:   CS314
-- Program:  ChocAn Simulator
-- File:     scripts/02_load_data.sql
--
-- Purpose:  Populate the core tables with sample records and demo login accounts.
-- ==============================================================================

-- =========================================================
-- ChocAn Demo Data
-- PostgreSQL
--
-- Assumes the five core tables already exist.
-- Creates:
--   20 members (18 valid, 2 suspended)
--   10 providers
--   5 services
--   35 service records
--
-- All service dates fall between September 1 and
-- October 31, 2026.
-- =========================================================

BEGIN;


-- =========================================================
-- 1. MEMBERS
-- =========================================================

INSERT INTO members
(member_code, member_name, address, city, state, zipcode, status)
VALUES
-- Portland, Oregon
('100000001', 'Oliver Chocolate', '125 Oak Street', 'Portland', 'OR', '97201', 'VALID'),
('100000002', 'Emma Truffle', '240 Pine Avenue', 'Portland', 'OR', '97205', 'VALID'),
('100000003', 'Lucas Cocoa', '315 Maple Street', 'Portland', 'OR', '97209', 'VALID'),
('100000004', 'Sophia Ganache', '420 Birch Avenue', 'Portland', 'OR', '97201', 'VALID'),
('100000005', 'Henry Brownie', '515 Cedar Street', 'Portland', 'OR', '97205', 'VALID'),

-- Los Angeles, California
('100000006', 'Amelia Fudge', '120 Sunset Boulevard', 'Los Angeles', 'CA', '90012', 'VALID'),
('100000007', 'James Hershey', '235 Spring Street', 'Los Angeles', 'CA', '90017', 'VALID'),
('100000008', 'Charlotte Mocha', '340 Olive Street', 'Los Angeles', 'CA', '90026', 'VALID'),
('100000009', 'Benjamin Chip', '455 Grand Avenue', 'Los Angeles', 'CA', '90012', 'VALID'),
('100000010', 'Harper Velvet', '560 Hope Street', 'Los Angeles', 'CA', '90017', 'VALID'),

-- Denver, Colorado
('100000011', 'Ethan Bonbon', '110 Market Street', 'Denver', 'CO', '80202', 'VALID'),
('100000012', 'Mia Praline', '225 Larimer Street', 'Denver', 'CO', '80203', 'VALID'),
('100000013', 'Alexander Cocoa', '330 Blake Street', 'Denver', 'CO', '80204', 'VALID'),
('100000014', 'Evelyn Caramel', '445 Walnut Street', 'Denver', 'CO', '80202', 'VALID'),
('100000015', 'Daniel Cacao', '550 Broadway', 'Denver', 'CO', '80203', 'VALID'),

-- Chicago, Illinois
('100000016', 'Abigail Truffle', '115 State Street', 'Chicago', 'IL', '60601', 'VALID'),
('100000017', 'Michael Brownie', '220 Wacker Drive', 'Chicago', 'IL', '60602', 'VALID'),
('100000018', 'Ella Chocolate', '335 Adams Street', 'Chicago', 'IL', '60607', 'VALID'),
('100000019', 'William Fudge', '440 Madison Street', 'Chicago', 'IL', '60601', 'SUSPENDED'),
('100000020', 'Ava Ganache', '555 Monroe Street', 'Chicago', 'IL', '60602', 'SUSPENDED');


-- =========================================================
-- 2. PROVIDERS
-- =========================================================

INSERT INTO providers
(provider_code, provider_name, address, city, state, zipcode)
VALUES
-- Portland, Oregon
('900000001', 'Sweet Recovery Center', '100 Wellness Way', 'Portland', 'OR', '97201'),
('900000002', 'Cocoa Care Clinic', '200 Health Avenue', 'Portland', 'OR', '97205'),
('900000003', 'Truffle Medical Group', '300 Recovery Road', 'Portland', 'OR', '97209'),

-- Los Angeles, California
('900000004', 'Golden Chocolate Health', '100 Sunset Boulevard', 'Los Angeles', 'CA', '90012'),
('900000005', 'Pacific Wellness Group', '200 Spring Street', 'Los Angeles', 'CA', '90017'),

-- Denver, Colorado
('900000006', 'Rocky Mountain Recovery', '100 Market Street', 'Denver', 'CO', '80202'),
('900000007', 'Mile High Health Services', '200 Larimer Street', 'Denver', 'CO', '80203'),

-- Chicago, Illinois
('900000008', 'Midwest Cocoa Clinic', '100 State Street', 'Chicago', 'IL', '60601'),
('900000009', 'Lakefront Wellness Center', '200 Wacker Drive', 'Chicago', 'IL', '60602'),
('900000010', 'Chocolate Health Partners', '300 Adams Street', 'Chicago', 'IL', '60607');


-- =========================================================
-- 3. SERVICES
-- =========================================================

INSERT INTO services
(service_code, service_name, fee)
VALUES
('200001', 'Individual Therapy', 85.00),
('200002', 'Group Counseling', 45.00),
('200003', 'Nutrition Planning', 60.00),
('200004', 'Recovery Workshop', 75.00),
('200005', 'Wellness Evaluation', 50.00);


-- =========================================================
-- 4. SERVICE RECORDS
--
-- date_received is generated at 5 PM on the service date.
-- All records are within the September-October reporting
-- period.
--
-- First 20 records:
-- Provider 900000001 services five different members.
--
-- Next 8 records:
-- Member 100000001 visits providers 900000002 and
-- 900000003, giving that member 12 total records across
-- three different providers.
--
-- Remaining 15 records:
-- Give every other member at least one service record.
-- =========================================================

INSERT INTO service_records
(date_received, date_of_service, provider_code,
 member_code, service_code, comments, fee_paid)

SELECT
    service_date + TIME '17:00',
    service_date,
    provider_code,
    member_code,
    service_code,
    comments,
    fee_paid
FROM
(
    VALUES

    -- -----------------------------------------------------
    -- PROVIDER 900000001
    -- 20 records involving exactly 5 members.
    -- 10 of these records fall within September 14-20.
    -- -----------------------------------------------------

    -- Member 1
    (DATE '2026-09-14', '900000001', '100000001', '200001', 'Individual counseling session', 85.00::NUMERIC(5,2)),
    (DATE '2026-09-19', '900000001', '100000001', '200002', 'Weekly group session', 45.00::NUMERIC(5,2)),
    (DATE '2026-09-25', '900000001', '100000001', '200003', 'Nutrition consultation', 60.00::NUMERIC(5,2)),
    (DATE '2026-10-04', '900000001', '100000001', '200004', 'Recovery workshop', 75.00::NUMERIC(5,2)),

    -- Member 2
    (DATE '2026-09-14', '900000001', '100000002', '200002', 'Group counseling', 45.00::NUMERIC(5,2)),
    (DATE '2026-09-19', '900000001', '100000002', '200001', 'Individual counseling session', 85.00::NUMERIC(5,2)),
    (DATE '2026-09-27', '900000001', '100000002', '200005', 'Wellness evaluation', 50.00::NUMERIC(5,2)),
    (DATE '2026-10-06', '900000001', '100000002', '200003', 'Nutrition consultation', 60.00::NUMERIC(5,2)),

    -- Member 3
    (DATE '2026-09-15', '900000001', '100000003', '200001', 'Individual counseling session', 85.00::NUMERIC(5,2)),
    (DATE '2026-09-19', '900000001', '100000003', '200004', 'Recovery workshop', 75.00::NUMERIC(5,2)),
    (DATE '2026-09-28', '900000001', '100000003', '200002', 'Group counseling', 45.00::NUMERIC(5,2)),
    (DATE '2026-10-08', '900000001', '100000003', '200005', 'Wellness evaluation', 50.00::NUMERIC(5,2)),

    -- Member 4
    (DATE '2026-09-16', '900000001', '100000004', '200003', 'Nutrition consultation', 60.00::NUMERIC(5,2)),
    (DATE '2026-09-20', '900000001', '100000004', '200002', 'Group counseling', 45.00::NUMERIC(5,2)),
    (DATE '2026-09-29', '900000001', '100000004', '200001', 'Individual counseling session', 85.00::NUMERIC(5,2)),
    (DATE '2026-10-10', '900000001', '100000004', '200004', 'Recovery workshop', 75.00::NUMERIC(5,2)),

    -- Member 5
    (DATE '2026-09-17', '900000001', '100000005', '200005', 'Wellness evaluation', 50.00::NUMERIC(5,2)),
    (DATE '2026-09-20', '900000001', '100000005', '200001', 'Individual counseling session', 85.00::NUMERIC(5,2)),
    (DATE '2026-09-30', '900000001', '100000005', '200003', 'Nutrition consultation', 60.00::NUMERIC(5,2)),
    (DATE '2026-10-12', '900000001', '100000005', '200002', 'Group counseling', 45.00::NUMERIC(5,2)),

    -- -----------------------------------------------------
    -- MEMBER 100000001
    -- Additional 8 records across two other providers.
    -- Combined with the 4 records above, this member has
    -- exactly 12 records across 3 providers.
    -- -----------------------------------------------------

    -- Provider 900000002
    (DATE '2026-09-03', '900000002', '100000001', '200001', 'Individual counseling session', 85.00::NUMERIC(5,2)),
    (DATE '2026-09-09', '900000002', '100000001', '200002', 'Group counseling', 45.00::NUMERIC(5,2)),
    (DATE '2026-10-01', '900000002', '100000001', '200003', 'Nutrition consultation', 60.00::NUMERIC(5,2)),
    (DATE '2026-10-15', '900000002', '100000001', '200005', 'Wellness evaluation', 50.00::NUMERIC(5,2)),

    -- Provider 900000003
    (DATE '2026-09-05', '900000003', '100000001', '200004', 'Recovery workshop', 75.00::NUMERIC(5,2)),
    (DATE '2026-09-11', '900000003', '100000001', '200001', 'Individual counseling session', 85.00::NUMERIC(5,2)),
    (DATE '2026-10-07', '900000003', '100000001', '200002', 'Group counseling', 45.00::NUMERIC(5,2)),
    (DATE '2026-10-21', '900000003', '100000001', '200003', 'Nutrition consultation', 60.00::NUMERIC(5,2)),

    -- -----------------------------------------------------
    -- LOS ANGELES MEMBERS
    -- Providers 900000004 and 900000005
    -- -----------------------------------------------------

    (DATE '2026-09-02', '900000004', '100000006', '200001', 'Individual counseling session', 85.00::NUMERIC(5,2)),
    (DATE '2026-09-07', '900000005', '100000007', '200002', 'Group counseling', 45.00::NUMERIC(5,2)),
    (DATE '2026-09-23', '900000004', '100000008', '200003', 'Nutrition consultation', 60.00::NUMERIC(5,2)),
    (DATE '2026-10-02', '900000005', '100000009', '200004', 'Recovery workshop', 75.00::NUMERIC(5,2)),
    (DATE '2026-10-16', '900000004', '100000010', '200005', 'Wellness evaluation', 50.00::NUMERIC(5,2)),

    -- -----------------------------------------------------
    -- DENVER MEMBERS
    -- Providers 900000006 and 900000007
    -- -----------------------------------------------------

    (DATE '2026-09-04', '900000006', '100000011', '200001', 'Individual counseling session', 85.00::NUMERIC(5,2)),
    (DATE '2026-09-12', '900000007', '100000012', '200002', 'Group counseling', 45.00::NUMERIC(5,2)),
    (DATE '2026-09-26', '900000006', '100000013', '200003', 'Nutrition consultation', 60.00::NUMERIC(5,2)),
    (DATE '2026-10-09', '900000007', '100000014', '200004', 'Recovery workshop', 75.00::NUMERIC(5,2)),
    (DATE '2026-10-23', '900000006', '100000015', '200005', 'Wellness evaluation', 50.00::NUMERIC(5,2)),

    -- -----------------------------------------------------
    -- CHICAGO MEMBERS
    -- Providers 900000008, 900000009, and 900000010
    -- -----------------------------------------------------

    (DATE '2026-09-06', '900000008', '100000016', '200001', 'Individual counseling session', 85.00::NUMERIC(5,2)),
    (DATE '2026-09-13', '900000009', '100000017', '200002', 'Group counseling', 45.00::NUMERIC(5,2)),
    (DATE '2026-09-24', '900000010', '100000018', '200003', 'Nutrition consultation', 60.00::NUMERIC(5,2)),
    (DATE '2026-10-14', '900000008', '100000019', '200004', 'Recovery workshop', 75.00::NUMERIC(5,2)),
    (DATE '2026-10-26', '900000009', '100000020', '200005', 'Wellness evaluation', 50.00::NUMERIC(5,2))

) AS demo_data
(service_date, provider_code, member_code, service_code, comments, fee_paid);

INSERT INTO users (username, password, role)
VALUES 
('kaffeeeeeen', 'manager', 'MANAGER'),
('huylee3', 'manager', 'MANAGER'),
('brandonsneed023', 'manager', 'MANAGER'),
('moon-prj', 'manager', 'MANAGER'),
('Nathan0722', 'manager', 'MANAGER'),
('Sweet Recovery Center', 'password', 'PROVIDER'),
('Cocoa Care Clinic', 'password', 'PROVIDER'),
('s', 'password', 'PROVIDER'),
('Golden Chocolate Health', 'password', 'PROVIDER'),
('Pacific Wellness Group', 'password', 'PROVIDER'),
('Rocky Mountain Recovery', 'password', 'PROVIDER'),
('Mile High Health Services', 'password', 'PROVIDER'),
('Midwest Cocoa Clinic', 'password', 'PROVIDER'),
('Lakefront Wellness Center', 'password', 'PROVIDER'),
('Chocolate Health Partners', 'password', 'PROVIDER');

COMMIT;


-- =========================================================
-- END OF DEMO DATA
-- =========================================================
