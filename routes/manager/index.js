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
  // Backend team will implement authentication and sessions.
  res.status(501).send("Login is not connected yet.");
});

router.get("/", (req, res) => {
  res.render("manager/dashboard");
});

router.use("/members", membersRouter);
router.use("/providers", providersRouter);
router.use("/services", servicesRouter);
router.use("/reports", reportsRouter);
router.use("/eft", eftRouter);

export default router;
