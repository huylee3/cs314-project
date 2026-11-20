import { Router } from "express";
import { demoServices } from "../../data/demo-services.js";

const router = Router();

router.get("/", (req, res) => {
  res.render("manager/services/index");
});

router.get("/search", (req, res) => {
  const query =
    typeof req.query.q === "string" ? req.query.q.trim() : "";

  const searchTerm = query.toLowerCase();

  const services = demoServices.filter((service) => {
    return (
      service.name.toLowerCase().includes(searchTerm) ||
      service.code.includes(searchTerm)
    );
  });

  res.render("manager/services/search", {
    query,
    services
  });
});

router.get("/new", (req, res) => {
  res.render("manager/services/add", {
    values: {},
    message: ""
  });
});

router.post("/", (req, res) => {
  const values = {};

  for (const field of ["code", "name", "fee"]) {
    values[field] =
      typeof req.body?.[field] === "string"
        ? req.body[field].trim()
        : "";
  }

  // Accept nonnegative amounts with up to two decimal places.
  const validFee = /^\d+(?:\.\d{1,2})?$/.test(values.fee);
  const missingFields = !values.code || !values.name || !values.fee;
  const duplicateCode = demoServices.some(
    (service) => service.code === values.code
  );

  let message = "";
  let status = 200;

  if (missingFields) {
    status = 400;
    message = "Please complete every field. Nothing has been saved.";
  } else if (!validFee) {
    status = 400;
    message = "Enter a nonnegative fee with up to two decimal places.";
  } else if (duplicateCode) {
    status = 409;
    message = "That service code already exists in the sample directory.";
  } else {
    message = "Form received for preview. No service has been saved.";
  }

  res.status(status).render("manager/services/add", {
    values,
    message
  });
});

router.get("/edit", (req, res) => {
  const selectedCode =
    typeof req.query.code === "string" ? req.query.code.trim() : "";

  const service = demoServices.find((item) => item.code === selectedCode);

  res.status(selectedCode && !service ? 404 : 200).render(
    "manager/services/edit",
    {
      services: demoServices,
      selectedCode,
      values: service
        ? {
            code: service.code,
            name: service.name,
            fee: (service.feeCents / 100).toFixed(2)
          }
        : null,
      message: selectedCode && !service ? "Service not found." : ""
    }
  );
});

router.post("/:code/edit", (req, res) => {
  const service = demoServices.find(
    (item) => item.code === req.params.code
  );

  if (!service) {
    return res.status(404).render("manager/services/edit", {
      services: demoServices,
      selectedCode: "",
      values: null,
      message: "Service not found."
    });
  }

  const values = {
    code: service.code,
    name:
      typeof req.body?.name === "string" ? req.body.name.trim() : "",
    fee:
      typeof req.body?.fee === "string" ? req.body.fee.trim() : ""
  };

  const missingFields = !values.name || !values.fee;
  const validFee = /^\d+(?:\.\d{1,2})?$/.test(values.fee);

  let message = "";
  let status = 200;

  if (missingFields) {
    status = 400;
    message = "Please complete every field. Nothing has been saved.";
  } else if (!validFee) {
    status = 400;
    message = "Enter a nonnegative fee with up to two decimal places.";
  } else {
    message = "Changes received for preview. No service has been updated.";
  }

  res.status(status).render("manager/services/edit", {
    services: demoServices,
    selectedCode: service.code,
    values,
    message
  });
});

router.get("/delete", (req, res) => {
  const selectedCode =
    typeof req.query.code === "string" ? req.query.code.trim() : "";

  const service = demoServices.find((item) => item.code === selectedCode);

  res.status(selectedCode && !service ? 404 : 200).render(
    "manager/services/delete",
    {
      services: demoServices,
      selectedCode,
      service: service ?? null,
      message: selectedCode && !service ? "Service not found." : ""
    }
  );
});

router.post("/:code/delete", (req, res) => {
  const service = demoServices.find(
    (item) => item.code === req.params.code
  );

  if (!service) {
    return res.status(404).render("manager/services/delete", {
      services: demoServices,
      selectedCode: "",
      service: null,
      message: "Service not found."
    });
  }

  const confirmed = req.body?.confirm === "yes";

  res.status(confirmed ? 200 : 400).render("manager/services/delete", {
    services: demoServices,
    selectedCode: service.code,
    service,
    message: confirmed
      ? `Deletion preview received for ${service.name}. No service was deleted.`
      : "Please confirm the selected service before continuing."
  });
});

export default router;
