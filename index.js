import express from "express";
import { fileURLToPath } from "node:url";
import managerRouter from "./routes/manager/index.js";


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
app.use(express.urlencoded({ extended: false }));

// Shared landing page.
app.get("/", (req, res) => {
  res.sendFile(projectPath("./pages/index.html"));
});

// Provider team can move this into its own router later.
app.get("/provider/login", (req, res) => {
  res.sendFile(projectPath("./pages/provider/login.html"));
});

// All Manager routes start with /manager.
app.use("/manager", managerRouter);

app.listen(port, () => {
  console.log(`App: http://localhost:${port}`);
});