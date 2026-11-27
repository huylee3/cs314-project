import { Router } from "express";
import { fileURLToPath } from "node:url";
import membersRouter from "./members.js";
import providersRouter from "./providers.js";
import servicesRouter from "./services.js";
import reportsRouter from "./reports.js";
import eftRouter from "./eft.js";

const router = Router();

router.get("/login", (req, res) => {
  res.sendFile(
    fileURLToPath(new URL("../../pages/manager/login.html", import.meta.url))
  );
});

router.post("/login", (req, res) => {
  // Backend: read username/password, verify credentials and Manager role,
  // then create a session and redirect to /manager.
  // Show login errors if verification fails. Replace this placeholder response.
  res.status(501).send("Login is not connected yet.");
});

// Backend: protect the dashboard and feature routes with Manager access checks.
router.get("/", (req, res) => {
  res.render("manager/dashboard");
});

router.use("/members", membersRouter);
router.use("/providers", providersRouter);
router.use("/services", servicesRouter);
router.use("/reports", reportsRouter);
router.use("/eft", eftRouter);

export default router;
