// ==============================================================================
// Date:     12/04/2026
// Course:   CS314
// Program:  ChocAn Simulator
// File:     routes/manager/services.js
//
// Purpose:  Handle service searches, creation, fee updates, and soft deletion.
//
// Routes:
//   GET  /manager/services
//        Display management actions.
//   GET  /manager/services/new
//        Display the creation form.
//   POST /manager/services
//        Validate and create a record.
//   GET  /manager/services/search
//        Search records.
//   GET  /manager/services/edit
//        Select a record to edit.
//   POST /manager/services/:code/edit
//        Validate and save edits.
//   GET  /manager/services/delete
//        Display deletion confirmation.
//   POST /manager/services/:code/delete
//        Confirm and soft-delete a record.
//
// Access: MANAGER role checked by routes/manager/index.js.
// Data: services; fees are stored in dollars; deletion is a soft delete.
// Input: q searches; code selects a record; creation generates a service code.
// ==============================================================================

import { Router } from "express";
import { pool } from "../../utils/db-connection.js";
import {
  validate,
  serviceCreateSchema,
  serviceUpdateSchema,
  confirmDeleteSchema
} from "../../utils/validations.js";

const router = Router();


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
  const query = req.query.q;

  const sqlQuery = {
    text: `SELECT service_code, service_name, fee FROM services WHERE (service_code ILIKE '%${query}%' OR service_name ILIKE '%${query}%') AND is_deleted = FALSE`
  }

  const result = await pool.query(sqlQuery);


  const services = result.rows;

  res.render("manager/services/search", {
    query,
    services
  });
});

router.get("/edit", async (req, res) => {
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
