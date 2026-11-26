import { Router } from "express";

const router = Router();

// Backend handoff: fill in the variables described in each route.
// GET / and GET /new work; other routes need the backend code below.
// Backend: check Manager access before processing these requests.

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
  // Backend: read name, street, city, state, zip from req.body into values.
  // Check the details. Set errorMessage to an error message, or "" if valid.

  if (errorMessage) {
    return res.status(400).render("manager/providers/add", {
      values,
      message: errorMessage
    });
  }

  // Backend: save the provider successfully before continuing.
  // If saving fails, show the form with values and an error message instead.

  res.render("manager/providers/add", {
    values,
    message: "Provider added successfully."
  });
});

router.get("/search", (req, res) => {
  // Backend: read req.query.q into query (use "" before a search).
  // Find matching providers by name or number and put them in providers.
  // Use [] when there are no results or no search yet.
  // Each result needs: id, name, city, state.

  res.render("manager/providers/search", {
    query,
    providers
  });
});

router.get("/edit", (req, res) => {
  // Backend: load providers for the selector (each needs id and name).
  // Read req.query.id into selectedId (use "" if none was selected).
  // Find the selected provider; use null if none was selected or found.
  // provider needs: id, name, street, city, state, zip.

  res.status(selectedId && !provider ? 404 : 200).render(
    "manager/providers/edit",
    {
      providers,
      selectedId,
      values: provider ?? null,
      message: selectedId && !provider ? "Provider not found." : ""
    }
  );
});

router.post("/:id/edit", (req, res) => {
  // Backend: load providers for the selector and find provider using req.params.id.
  // Use null if the provider was not found.

  if (!provider) {
    return res.status(404).render("manager/providers/edit", {
      providers,
      selectedId: "",
      values: null,
      message: "Provider not found."
    });
  }

  // Backend: read name, street, city, state, zip from req.body into values.
  // Include the provider's id in values so the form can submit again.
  // Check the details. Set errorMessage to an error message, or "" if valid.

  if (errorMessage) {
    return res.status(400).render("manager/providers/edit", {
      providers,
      selectedId: provider.id,
      values,
      message: errorMessage
    });
  }

  // Backend: save the changes and refresh the selector's providers list.
  // If saving fails, show the form with values and an error message instead.

  res.render("manager/providers/edit", {
    providers,
    selectedId: provider.id,
    values,
    message: "Provider updated successfully."
  });
});

router.get("/delete", (req, res) => {
  // Backend: load providers for the selector (each needs id and name).
  // Read req.query.id into selectedId (use "" if none was selected).
  // Find the selected provider; use null if none was selected or found.
  // provider needs: id, name, street, city, state, zip.

  res.status(selectedId && !provider ? 404 : 200).render(
    "manager/providers/delete",
    {
      providers,
      selectedId,
      provider: provider ?? null,
      message: selectedId && !provider ? "Provider not found." : ""
    }
  );
});

router.post("/:id/delete", (req, res) => {
  // Backend: load providers for the selector and find provider using req.params.id.
  // Use null if the provider was not found.

  if (!provider) {
    return res.status(404).render("manager/providers/delete", {
      providers,
      selectedId: "",
      provider: null,
      message: "Provider not found."
    });
  }

  // Backend: check req.body.confirm and whether deletion is allowed.
  // Set errorMessage to an error message, or "" if valid.

  if (errorMessage) {
    return res.status(400).render("manager/providers/delete", {
      providers,
      selectedId: provider.id,
      provider,
      message: errorMessage
    });
  }

  // Backend: delete the provider and refresh providers to exclude that record.
  // If deletion fails, show the selected provider and an error message instead.

  res.render("manager/providers/delete", {
    providers,
    selectedId: "",
    provider: null,
    message: "Provider deleted successfully."
  });
});

export default router;
