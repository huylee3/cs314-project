// ==============================================================================
// Date:     12/04/2026
// Course:   CS314
// Program:  ChocAn Simulator
// File:     routes/manager/index.js
//
// Purpose:  Authenticate managers and protect the dashboard and manager feature routes.
//
// Routes:
//   GET  /manager/login
//        Display login form.
//   POST /manager/login
//        Check credentials and role.
//   GET  /manager
//        Display dashboard.
//
// Access: login is public; dashboard and mounted features require MANAGER.
// Data: users; authenticated identity is saved in req.session.user.
// Mounts: /manager/members, /manager/providers, /manager/services,
//         /manager/reports, /manager/eft, /manager/weekly-reports.
// ==============================================================================

import { Router } from "express";
import { pool } from "../../utils/db-connection.js";
import membersRouter from "./members.js";
import providersRouter from "./providers.js";
import servicesRouter from "./services.js";
import reportsRouter from "./reports.js";
import eftRouter from "./eft.js";

import weeklyReportsRouter from "./weekly-reports.js";

const router = Router();

function requireManagerAuth(req, res, next) {
  if (req.session && req.session.user && req.session.user.role === "MANAGER") {
    return next()
  }
  return res.redirect("/manager/login");
}

// manager login
router.get("/login", (req, res) => {
  if (req.session && req.session.user && req.session.user.role === "MANAGER") {
    return res.redirect("/manager");
  }
  res.render("manager/login", { errorMessage: null, username: "" });
});

router.post("/login", async (req, res, next) => {
  const username = (req.body.username || "").trim();
  const password = req.body.password || "";

  if (!username || !password) {
    return res.status(400).render("manager/login", {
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
      return res.status(401).render("manager/login", {
        errorMessage: "Invalid username or password.",
        username
      });
    }

    if (user.role !== "MANAGER") {
      return res.status(403).render("manager/login", {
        errorMessage: "Access denied. Manager priviledges required.",
        username
      });
    }

    if (req.session) {
      req.session.user = {
        id: user.id,
        username: user.username,
        role: user.role
      };
    }

    return res.redirect("/manager");
  } catch (err) {
    next(err);
  }
 });

router.get("/", requireManagerAuth, (req, res) => {
  res.render("manager/dashboard");
});

router.use("/members", requireManagerAuth, membersRouter);
router.use("/providers", requireManagerAuth, providersRouter);
router.use("/services", requireManagerAuth, servicesRouter);
router.use("/reports", requireManagerAuth, reportsRouter);
router.use("/eft", requireManagerAuth, eftRouter);
router.use("/weekly-reports", requireManagerAuth, weeklyReportsRouter);

export default router;
