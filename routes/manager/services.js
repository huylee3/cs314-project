import { Router } from "express";

const router = Router();

// Backend handoff: fill in the variables described in each route.
// GET / and GET /new work; other routes need the backend code below.
// Backend: check Manager access before processing these requests.

router.get("/", (req, res) => {
  res.render("manager/services/index");
});

router.get("/new", (req, res) => {
  res.render("manager/services/add", {
    values: {},
    message: ""
  });
});

router.post("/", (req, res) => {
  // Backend: read code, name, fee from req.body into values.
  // Check the code/name/fee and any duplicate code. Set errorMessage to an error message, or "" if valid.

  if (errorMessage) {
    return res.status(400).render("manager/services/add", {
      values,
      message: errorMessage
    });
  }

  // Backend: save the service successfully before continuing.
  // If saving fails, show the form with values and an error message instead.

  res.render("manager/services/add", {
    values,
    message: "Service added successfully."
  });
});

router.get("/search", (req, res) => {
  // Backend: read req.query.q into query (use "" before a search).
  // Find matching services by name or code and put them in services.
  // Show all services before searching; use [] if no services match.
  // Each result needs: code, name, feeCents.

  res.render("manager/services/search", {
    query,
    services
  });
});

router.get("/edit", (req, res) => {
  // Backend: load services for the selector (each needs code and name).
  // Read req.query.code into selectedCode (use "" if none was selected).
  // Find the selected service; use null if none was selected or found.
  // service needs: code, name, fee (a dollar string, such as "75.00").

  res.status(selectedCode && !service ? 404 : 200).render(
    "manager/services/edit",
    {
      services,
      selectedCode,
      values: service ?? null,
      message: selectedCode && !service ? "Service not found." : ""
    }
  );
});

router.post("/:code/edit", (req, res) => {
  // Backend: load services for the selector and find service using req.params.code.
  // Use null if the service was not found.

  if (!service) {
    return res.status(404).render("manager/services/edit", {
      services,
      selectedCode: "",
      values: null,
      message: "Service not found."
    });
  }

  // Backend: read name and fee from req.body into values.
  // Include the service's code in values so the form can submit again.
  // Check the details. Set errorMessage to an error message, or "" if valid.

  if (errorMessage) {
    return res.status(400).render("manager/services/edit", {
      services,
      selectedCode: service.code,
      values,
      message: errorMessage
    });
  }

  // Backend: save the changes and refresh the selector's services list.
  // If saving fails, show the form with values and an error message instead.

  res.render("manager/services/edit", {
    services,
    selectedCode: service.code,
    values,
    message: "Service updated successfully."
  });
});

router.get("/delete", (req, res) => {
  // Backend: load services for the selector (each needs code and name).
  // Read req.query.code into selectedCode (use "" if none was selected).
  // Find the selected service; use null if none was selected or found.
  // service needs: code, name, feeCents.

  res.status(selectedCode && !service ? 404 : 200).render(
    "manager/services/delete",
    {
      services,
      selectedCode,
      service: service ?? null,
      message: selectedCode && !service ? "Service not found." : ""
    }
  );
});

router.post("/:code/delete", (req, res) => {
  // Backend: load services for the selector and find service using req.params.code.
  // Use null if the service was not found.

  if (!service) {
    return res.status(404).render("manager/services/delete", {
      services,
      selectedCode: "",
      service: null,
      message: "Service not found."
    });
  }

  // Backend: check req.body.confirm and whether deletion is allowed.
  // Set errorMessage to an error message, or "" if valid.

  if (errorMessage) {
    return res.status(400).render("manager/services/delete", {
      services,
      selectedCode: service.code,
      service,
      message: errorMessage
    });
  }

  // Backend: delete the service and refresh services to exclude that record.
  // If deletion fails, show the selected service and an error message instead.

  res.render("manager/services/delete", {
    services,
    selectedCode: "",
    service: null,
    message: "Service deleted successfully."
  });
});

export default router;
