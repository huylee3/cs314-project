import { Router } from "express";
import { pool } from "../../utils/db-connection.js";
import {
  validate,
  serviceCreateSchema,
  serviceUpdateSchema,
  confirmDeleteSchema
} from "../../utils/validations.js";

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

router.post("/", async (req, res) => {
  const values = {
    
    name: req.body.name,
    fee: req.body.fee
  };

  const parsed = validate(serviceCreateSchema, values);

  if (!parsed.success) {
    return res.status(400).render("manager/services/add", {
      values,
      message: parsed.error
    });
  }

  const { name, fee } = parsed.data;

  const existing = await pool.query({
    text: `SELECT service_code FROM services WHERE service_name = $1`,
    values: [name]
  });

  if (existing.rowCount > 0) {
    return res.status(400).render("manager/services/add", {
      values,
      message: "A service with this name already exists."
    });
  }

  const nextCodeResult = await pool.query({
    text: `SELECT COALESCE(MAX(service_code::bigint), 900000) + 1 AS next_code FROM services`
  });


  try {
    await pool.query({
      text: `INSERT INTO services (service_code, service_name, fee) VALUES ($1, $2, $3)`,
      values: [nextCodeResult.rows[0].next_code, name, fee]
    });
  } catch (err) {
    return res.status(400).render("manager/services/add", {
      values,
      message: "Error occured when adding service. Please retry."
    });
  }

  res.render("manager/services/add", {
    values: {},
    message: "Service added successfully."
  });
});

router.get("/search", async (req, res) => {
  // Backend: read req.query.q into query (use "" before a search).
  // Find matching services by name or code and put them in services.
  // Show all services before searching; use [] if no services match.
  // Each result needs: code, name, feeCents.
  const query = req.query.q;

  const sqlQuery = {
    text: `SELECT service_code, service_name, fee FROM services WHERE (service_code ILIKE '%${query}%' OR service_name ILIKE '%${query}%') AND is_deleted = FALSE`
  }

  const result = await pool.query(sqlQuery);

  // if (query == undefined || query == "") {
  //   return res.render("mamanger/services/")
  // }

  const services = result.rows;

  res.render("manager/services/search", {
    query,
    services
  });
});

router.get("/edit", async (req, res) => {
  // Backend: load services for the selector (each needs code and name).
  // Read req.query.code into selectedCode (use "" if none was selected).
  // Find the selected service; use null if none was selected or found.
  // service needs: code, name, fee (a dollar string, such as "75.00").
  const selectedCode = req.query.code;

  const sqlQuery = {
    text: `SELECT * FROM services WHERE is_deleted = FALSE`
  }

  const result = await pool.query(sqlQuery);
  const services = result.rows;
  const service = services.find(item => item.service_code === selectedCode);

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

router.post("/:code/edit", async (req, res) => {
  const code = req.params.code;
  const values = {
    name: req.body.name,
    fee: req.body.fee
  };

  let sqlQuery = {
    text: `SELECT * FROM services WHERE is_deleted = FALSE`
  };

  let result = await pool.query(sqlQuery);
  const services = result.rows;

  if (!code) {
    return res.status(404).render("manager/services/edit", {
      services,
      selectedCode: "",
      values: null,
      message: "Service not found."
    });
  }

  const service = services.find(item => code === item.service_code);

  if (!service) {
    return res.status(404).render("manager/services/edit", {
      services,
      selectedCode: "",
      values: null,
      message: "Service not found."
    });
  }

  const parsed = validate(serviceUpdateSchema, values);

  if (!parsed.success) {
    return res.status(400).render("manager/services/edit", {
      services,
      selectedCode: service.service_code,
      values: {
        service_name: values.name,
        service_code: code,
        fee: values.fee
      },
      message: parsed.error
    });
  }

  const { name, fee } = parsed.data;

  sqlQuery = {
    text: `UPDATE services SET service_name = $1, fee = $2 WHERE service_code = $3 AND is_deleted = FALSE`,
    values: [name, fee, code]
  };

  result = await pool.query(sqlQuery);

  if (result.rowCount !== 1) {
    return res.status(400).render("manager/services/edit", {
      services,
      selectedCode: service.service_code,
      values: {
        service_name: name,
        service_code: code,
        fee
      },
      message: "Error occured during updating. Please retry"
    });
  }

  res.render("manager/services/edit", {
    services,
    selectedCode: service.service_code,
    values: {
      service_name: name,
      service_code: code,
      fee
    },
    message: "Service updated successfully."
  });
});

router.get("/delete", async (req, res) => {
  // Backend: load services for the selector (each needs code and name).
  // Read req.query.code into selectedCode (use "" if none was selected).
  // Find the selected service; use null if none was selected or found.
  // service needs: code, name, feeCents.
  const selectedCode = req.query.code;

  const sqlQuery = {
    text: `SELECT * FROM services WHERE is_deleted = FALSE`
  }

  const result = await pool.query(sqlQuery);
  const services = result.rows;

  const service = services.find(item => item.service_code === selectedCode);


  res.status(200).render(
    "manager/services/delete",
    {
      services: services,
      selectedCode: null,
      service: service ?? null,
      message: selectedCode && !service ? "Service not found." : ""
    }
  );
});

router.post("/:code/delete", async (req, res) => {
  const code = req.params.code;

  let sqlQuery = {
    text: `SELECT * FROM services WHERE is_deleted = FALSE`
  };

  let result = await pool.query(sqlQuery);
  let services = result.rows;

  const service = services.find(item => code === item.service_code);

  if (!service) {
    return res.status(404).render("manager/services/delete", {
      services,
      selectedCode: "",
      service: null,
      message: "Service not found."
    });
  }

  const parsed = validate(confirmDeleteSchema, { confirm: req.body.confirm });

  if (!parsed.success) {
    return res.status(400).render("manager/services/delete", {
      services,
      selectedCode: service.service_code,
      service,
      message: parsed.error
    });
  }

  sqlQuery = {
    text: `UPDATE services SET is_deleted = $1 WHERE service_code = $2 AND is_deleted = FALSE`,
    values: [true, code]
  };

  result = await pool.query(sqlQuery);

  if (result.rowCount !== 1) {
    return res.status(400).render("manager/services/delete", {
      services,
      selectedCode: service.service_code,
      service,
      message: "Error occured when deleting services"
    });
  }

  services = services.filter(item => item.service_code !== service.service_code);

  res.render("manager/services/delete", {
    services,
    selectedCode: "",
    service: null,
    message: "Service deleted successfully."
  });
});

export default router;
