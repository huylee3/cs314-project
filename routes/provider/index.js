// ==============================================================================
// Date:     12/04/2026
// Course:   CS314
// Program:  ChocAn Simulator
// File:     routes/provider/index.js
//
// Purpose:  Authenticate providers, validate members, record services, and serve the directory.
//
// Routes:
//   GET  /provider/login
//        Display login form.
//   POST /provider/login
//        Check credentials and role.
//   GET  /provider
//        Display dashboard.
//   GET  /provider/validate
//        Display member validation form.
//   POST /provider/validate
//        Check membership status.
//   GET  /provider/services
//        Display service entry form.
//   POST /provider/services
//        Validate and preview a service.
//   POST /provider/services/confirm
//        Save a confirmed service record.
//   GET  /provider/directory
//        Search the service directory.
//   GET  /provider/directory/download
//        Download the service directory CSV.
//
// Access: login is public; remaining routes require PROVIDER.
// Data: users, members, providers, services, and service_records.
// Billing: checks eligibility and saves the current service fee as fee_paid.
// Attribution: provider selection is not linked to the logged-in user.
// ==============================================================================

import { Router } from "express";
import { pool } from "../../utils/db-connection.js";

const router = Router();

function requireProviderAuth(req, res, next) {
    if (req.session && req.session.user && req.session.user.role === "PROVIDER") {
        return next();
    }
    return res.redirect("provider/login");
}

// Display the Provider login page
router.get("/login", (req, res) => {
    if (req.session && req.session.user && req.session.user.role === "PROVIDER") {
        return res.redirect("/provider");
    }
    res.render("provider/login", { errorMessage: null, username: "" });
});

// Verify credentials and role
router.post("/login", async (req, res, next) => {
    const username = (req.body.username || "").trim();
    const password = req.body.password || "";

    if (!username || !password) {
        return res.status(400).render("provider/login", {
            errorMessage: "Username and password are required.",
            username
        });
    }

    try {
        const result = await pool.query({
            text: `SELECT user_id AS id,
                   username,
                   password,
                   role
                   FROM users
                   WHERE username = $1 AND is_deleted = FALSE`,
            values: [username]
        });

        const user = result.rows[0] || null;

        if (!user || user.password !== password) {
            return res.status(401).render("provider/login", {
                errorMessage: "Invalid username or password.",  
                username
            });
        }

        if (user.role !== "PROVIDER") {
            return res.status(403).render("provider/login", {
                errorMessage: "Access denied. Provider privileges required.",
                username
            });
        }

        req.session.user = {
            id: user.id,
            username: user.username,
            role: user.role
        };

        return res.redirect("/provider");
    } catch (err) {
        next(err);
    }
});

// Protect routes defined below
router.use(requireProviderAuth);

// Display the Provider dashboard
router.get("/", (req, res) => {
    res.render("provider/dashboard");
});

// Display the member validation page
router.get("/validate", (req, res) => {
    res.render("provider/validate", { validationStatus: null, member: null });
});

// Process member validation
router.post("/validate", async (req, res, next) => {
    const memberNumber = (req.body.memberNumber || "").trim();

    try {
        const result = await pool.query({
            text: `SELECT member_code AS id, 
                   member_name AS name, 
                   address, 
                   city, 
                   state, 
                   zipcode, 
                   status 
                   FROM members 
                   WHERE member_code = $1 AND is_deleted = FALSE`,
            values: [memberNumber]
        });

        const member = result.rows[0] || null;
        const validationStatus = member ? member.status : "Not Found";

        return res.render("provider/validate", { validationStatus, member });
    } catch (err) {
        next(err);
    }
});

// Display the Record Services page
router.get("/services", async (req, res, next) => {
    try {
        const result = await pool.query({
            text: `SELECT provider_code AS id, 
                   provider_name AS name 
                   FROM providers 
                   WHERE is_deleted = FALSE 
                   ORDER BY provider_name ASC`
        });

        return res.render("provider/services", {
            providers: result.rows
        });
    } catch (err) {
        next(err);
    }
});

// Process Record Services form submission
router.post("/services", async (req, res, next) => {
    const providerId = (req.body.providerId || "").trim();
    const memberNumber = (req.body.memberNumber || "").trim();
    const serviceCode = (req.body.serviceCode || "").trim();
    const serviceDate = (req.body.serviceDate || "").trim();
    const comments = (req.body.comments || "").trim();

    try {
        const [providersRes, providerRes, memberRes, serviceRes] = await Promise.all([
            pool.query({
                text: `SELECT provider_code AS id,
                       provider_name AS name
                       FROM providers
                       WHERE is_deleted = FALSE
                       ORDER BY provider_name ASC`
            }),
            pool.query({
                text: `SELECT provider_code AS id,
                       provider_name AS name
                       FROM providers
                       WHERE provider_code = $1 AND is_deleted = FALSE`,
                values: [providerId]
            }),
            pool.query({
                text: `SELECT member_code AS id,
                       member_name AS name,
                       status
                       FROM members
                       WHERE member_code = $1 AND is_deleted = FALSE`,
                values: [memberNumber]
            }),
            pool.query({
                text: `SELECT service_code AS code,
                       service_name AS name,
                       fee
                       FROM services
                       WHERE service_code = $1`,
                values: [serviceCode]
            })
        ]);

        const providers = providersRes.rows;
        const provider = providerRes.rows[0] || null;
        const member = memberRes.rows[0] || null;
        const service = serviceRes.rows[0] || null;

        let errorMessage = null;

        if (!provider) {
            errorMessage = "Invalid provider.";
        } else if (!member) {
            errorMessage = "Member not found.";
        } else if (member.status !== "VALID") {
            errorMessage = `Member is ${member.status.toLowerCase()}.`;
        } else if (!service) {
            errorMessage = "Invalid service code.";
        } else if (!serviceDate) {
            errorMessage = "Service date is required.";
        } else if (comments.length > 100) {
            errorMessage = "Comments must be 100 characters or less.";
        }

        if (errorMessage) {
            return res.status(400).render("provider/services", {
                errorMessage,
                providers
            });
        }

        return res.render("provider/services", {
            errorMessage: null,
            providers,
            provider,
            providerId,
            member,
            service,
            serviceDate,
            comments
        });
    } catch (err) {
        next(err);
    }
});

// Save a confirmed healthcare service
router.post("/services/confirm", async (req, res, next) => {
    const providerId = (req.body.providerId || "").trim();
    const memberNumber = (req.body.memberNumber || "").trim();
    const serviceCode = (req.body.serviceCode || "").trim();
    const serviceDate = (req.body.serviceDate || "").trim();
    const comments = (req.body.comments || "").trim();

    try {
        const [providersRes, providerRes, memberRes, serviceRes] = await Promise.all([
            pool.query({
                text: `SELECT provider_code AS id,
                       provider_name AS name
                       FROM providers
                       WHERE is_deleted = FALSE
                       ORDER BY provider_name ASC`
            }),
            pool.query({
                text: `SELECT provider_code AS id,
                       provider_name AS name
                       FROM providers
                       WHERE provider_code = $1 AND is_deleted = FALSE`,
                values: [providerId]
            }),
            pool.query({
                text: `SELECT member_code AS id,
                       member_name AS name,
                       status
                       FROM members
                       WHERE member_code = $1 AND is_deleted = FALSE`,
                values: [memberNumber]
            }),
            pool.query({
                text: `SELECT service_code AS code,
                       service_name AS name,
                       fee
                       FROM services
                       WHERE service_code = $1`,
                values: [serviceCode]
            })
        ]);

        const providers = providersRes.rows;
        const provider = providerRes.rows[0] || null;
        const member = memberRes.rows[0] || null;
        const service = serviceRes.rows[0] || null;

        let errorMessage = null;

        if (!provider) {
            errorMessage = "Invalid provider.";
        } else if (!member) {
            errorMessage = "Member not found.";
        } else if (member.status !== "VALID") {
            errorMessage = `Member is ${member.status.toLowerCase()}.`;
        } else if (!service) {
            errorMessage = "Invalid service code.";
        } else if (!serviceDate) {
            errorMessage = "Service date is required.";
        } else if (comments.length > 100) {
            errorMessage = "Comments must be 100 characters or less.";
        }

        if (errorMessage) {
            return res.status(400).render("provider/services", {
                errorMessage,
                providers
            });
        }

        const insertRes = await pool.query({
            text: `INSERT INTO service_records (provider_code, member_code, service_code, date_of_service, comments, fee_paid)
                   VALUES ($1, $2, $3, $4, $5, $6)
                   RETURNING *`,
            values: [provider.id, member.id, service.code, serviceDate, comments || "", service.fee]
        });

        const dbrow = insertRes.rows[0];
        const savedRecord = {
            id: dbrow.record_id ?? dbrow.id,
            memberId: member.id,
            providerId: provider.id,
            providerName: provider.name,
            memberName: member.name,
            serviceCode: service.code,
            serviceName: service.name,
            serviceDate,
            receivedAt: dbrow.date_received || new Date().toISOString(),
            fee: dbrow.fee_paid ?? service.fee,
            comments: comments || ""
        };

        return res.render("provider/services", {
            providers,
            successMessage: "Service recorded successfully.",
            savedRecord
        });
    } catch (err) {
        next(err);
    }  
});

// Display and search the Provider Directory
router.get("/directory", async (req, res, next) => {
    const search = (req.query.search || "").trim();

    try {
        const result = await pool.query({
            text: `SELECT service_code AS code,
                   service_name AS name,
                   fee
                   FROM services
                   WHERE (service_name ILIKE $1 OR service_code ILIKE $1) AND is_deleted = FALSE
                   ORDER BY service_name ASC`,
            values: [`%${search}%`]
        });
        
        return res.render("provider/directory", { 
            services: result.rows, 
            search 
        });
    } catch (err) {
        next(err);
    }    
});

// Download the Provider Directory
router.get("/directory/download", async (req, res, next) => {
    try {
        const result = await pool.query({
            text: `SELECT service_code AS code,
                   service_name AS name,
                   fee
                   FROM services
                   ORDER BY service_name ASC`
        });

        const rows = result.rows.map(
            (service) =>
                `"${service.name.replace(/"/g, '""')}",${service.code},${service.fee}`
        );

        const csv = ["Service Name,Service Code,Fee", ...rows].join("\n");

        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", 'attachment; filename="provider-directory.csv"');

        return res.send(csv);
    } catch (err) {
        next(err);
    }
});

export default router;