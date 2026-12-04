// ==============================================================================
// Date:     12/04/2026
// Course:   CS314
// Program:  ChocAn Simulator
// File:     index.js
//
// Purpose:  Configure Express, sessions, page routes, and the weekly report scheduler.
// ==============================================================================

import express from "express";
import session from "express-session";
import { fileURLToPath } from "node:url";
import managerRouter from "./routes/manager/index.js";
import providerRouter from "./routes/provider/index.js";

import { startWeeklyScheduler } from "./services/weekly-reports.js";

const app = express();
const port = 3000;

// Resolve paths relative to this file.
const projectPath = (path) =>
  fileURLToPath(new URL(path, import.meta.url));

app.set("view engine", "ejs");
app.set("views", projectPath("./views/"));

// Static files and form parsing.
app.use(express.static(projectPath("./public/")));
app.use("/pages", express.static(projectPath("./pages/")));
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: process.env.SESSION_SECRET || "chocan-dev-secret-key",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 2 // 2 hours
    }
  })
);

// Shared landing page.
app.get("/", (req, res) => {
  res.sendFile(projectPath("./pages/index.html"));
});

// All Manager routes start with /manager.
app.use("/manager", managerRouter);

// All Provider routes start with /provider.
app.use("/provider", providerRouter);

startWeeklyScheduler();

app.listen(port, () => {
  console.log(`App: http://localhost:${port}`);
});