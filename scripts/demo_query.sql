
-- =========================================================
-- ChocAn Demo Queries
-- PostgreSQL
--
-- Assumes the five core tables and demo data already exist.
-- Generates 3 different reports:
--   One weekly report with at least 10 records.
--   
--	 One provider report servicing at least 5 members with
--   20 records total.
--   
--	 One member report visiting 3 different providers with
--	 12 total records.
--
-- =========================================================


-- =========================================================
-- 1. WEEKLY REPORT
-- =========================================================

SELECT
    sr.record_id,
    sr.date_of_service,
    sr.date_received,

    m.member_code,
    m.member_name,

    p.provider_code,
    p.provider_name,

    s.service_code,
    s.service_name,

    sr.fee_paid,
    sr.comments

FROM service_records sr

JOIN members m
    ON sr.member_code = m.member_code

JOIN providers p
    ON sr.provider_code = p.provider_code

JOIN services s
    ON sr.service_code = s.service_code

WHERE sr.date_of_service BETWEEN
    DATE '2026-09-14' AND DATE '2026-09-20'
    AND m.is_deleted = FALSE
    AND p.is_deleted = FALSE
    AND s.is_deleted = FALSE

ORDER BY
    sr.date_of_service,
    p.provider_name,
    m.member_name;



-- =========================================================
-- 2. PROVIDER REPORT
-- =========================================================

SELECT
    p.provider_code,
    p.provider_name,
    p.address AS provider_address,
    p.city AS provider_city,
    p.state AS provider_state,
    p.zipcode AS provider_zipcode,

    sr.record_id,
    sr.date_of_service,

    m.member_code,
    m.member_name,

    s.service_code,
    s.service_name,

    sr.fee_paid,
    sr.comments

FROM service_records sr

JOIN providers p
    ON sr.provider_code = p.provider_code

JOIN members m
    ON sr.member_code = m.member_code

JOIN services s
    ON sr.service_code = s.service_code

WHERE p.provider_code = '900000001'
    AND p.is_deleted = FALSE
    AND m.is_deleted = FALSE
    AND s.is_deleted = FALSE

ORDER BY
    sr.date_of_service,
    m.member_name;



-- =========================================================
-- 3. MEMBER REPORT
-- =========================================================

SELECT
    m.member_code,
    m.member_name,
    m.status,
    m.address AS member_address,
    m.city AS member_city,
    m.state AS member_state,
    m.zipcode AS member_zipcode,

    sr.record_id,
    sr.date_of_service,

    p.provider_code,
    p.provider_name,
    p.address AS provider_address,
    p.city AS provider_city,
    p.state AS provider_state,

    s.service_code,
    s.service_name,

    sr.fee_paid,
    sr.comments

FROM service_records sr

JOIN members m
    ON sr.member_code = m.member_code

JOIN providers p
    ON sr.provider_code = p.provider_code

JOIN services s
    ON sr.service_code = s.service_code

WHERE m.member_code = '100000001'
    AND m.is_deleted = FALSE
    AND p.is_deleted = FALSE
    AND s.is_deleted = FALSE

ORDER BY
    sr.date_of_service,
    p.provider_name;


-- =========================================================
-- END OF DEMO QUERIES
-- =========================================================
