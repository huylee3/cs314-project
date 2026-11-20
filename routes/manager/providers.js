import { Router } from "express";
import { demoProviders } from "../../data/demo-providers.js";

const router = Router();

router.get("/", (req, res) => {
  res.render("manager/providers/index");
});

router.get("/new", (req, res) => {
  res.render("manager/providers/add", {
    values: {},
    message: ""
  });
});

router.post("/", (req, res) => {
  const fields = ["name", "street", "city", "state", "zip"];
  const values = {};

  for (const field of fields) {
    values[field] =
      typeof req.body?.[field] === "string"
        ? req.body[field].trim()
        : "";
  }

  const missingFields = fields.some((field) => !values[field]);

  res.status(missingFields ? 400 : 200).render("manager/providers/add", {
    values,
    message: missingFields
      ? "Please complete every field. Nothing has been saved."
      : "Form received for preview. No provider record has been saved."
  });
});

router.get("/search", (req, res) => {
  const query =
    typeof req.query.q === "string" ? req.query.q.trim() : "";

  const searchTerm = query.toLowerCase();

  const providers = query
    ? demoProviders.filter((provider) => {
        return (
          provider.name.toLowerCase().includes(searchTerm) ||
          provider.id.includes(searchTerm)
        );
      })
    : [];

  res.render("manager/providers/search", {
    query,
    providers
  });
});

router.get("/edit", (req, res) => {
  const selectedId =
    typeof req.query.id === "string" ? req.query.id.trim() : "";

  const provider = demoProviders.find((item) => item.id === selectedId);

  res.status(selectedId && !provider ? 404 : 200).render(
    "manager/providers/edit",
    {
      providers: demoProviders,
      selectedId,
      values: provider ?? null,
      message: selectedId && !provider ? "Provider not found." : ""
    }
  );
});

router.post("/:id/edit", (req, res) => {
  const provider = demoProviders.find((item) => item.id === req.params.id);

  if (!provider) {
    return res.status(404).render("manager/providers/edit", {
      providers: demoProviders,
      selectedId: "",
      values: null,
      message: "Provider not found."
    });
  }

  const fields = ["name", "street", "city", "state", "zip"];
  const values = { id: provider.id };

  for (const field of fields) {
    values[field] =
      typeof req.body?.[field] === "string"
        ? req.body[field].trim()
        : "";
  }

  const missingFields = fields.some((field) => !values[field]);

  res.status(missingFields ? 400 : 200).render("manager/providers/edit", {
    providers: demoProviders,
    selectedId: provider.id,
    values,
    message: missingFields
      ? "Please complete every field. Nothing has been saved."
      : "Changes received for preview. No provider record has been updated."
  });
});

router.get("/delete", (req, res) => {
  const selectedId =
    typeof req.query.id === "string" ? req.query.id.trim() : "";

  const provider = demoProviders.find((item) => item.id === selectedId);

  res.status(selectedId && !provider ? 404 : 200).render(
    "manager/providers/delete",
    {
      providers: demoProviders,
      selectedId,
      provider: provider ?? null,
      message: selectedId && !provider ? "Provider not found." : ""
    }
  );
});

router.post("/:id/delete", (req, res) => {
  const provider = demoProviders.find((item) => item.id === req.params.id);

  if (!provider) {
    return res.status(404).render("manager/providers/delete", {
      providers: demoProviders,
      selectedId: "",
      provider: null,
      message: "Provider not found."
    });
  }

  const confirmed = req.body?.confirm === "yes";

  res.status(confirmed ? 200 : 400).render("manager/providers/delete", {
    providers: demoProviders,
    selectedId: provider.id,
    provider,
    message: confirmed
      ? `Deletion preview received for ${provider.name}. No record was deleted.`
      : "Please confirm the selected provider before continuing."
  });
});

export default router;
