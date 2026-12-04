// ==============================================================================
// Date:     12/04/2026
// Course:   CS314
// Program:  ChocAn Simulator
// File:     routes/manager/providers.js
//
// Purpose:  Handle provider searches, creation, edits, and soft deletion.
//
// Routes:
//   GET  /manager/providers
//        Display management actions.
//   GET  /manager/providers/new
//        Display the creation form.
//   POST /manager/providers
//        Validate and create a record.
//   GET  /manager/providers/search
//        Search records.
//   GET  /manager/providers/edit
//        Select a record to edit.
//   POST /manager/providers/:code/edit
//        Validate and save edits.
//   GET  /manager/providers/delete
//        Display deletion confirmation.
//   POST /manager/providers/:code/delete
//        Confirm and soft-delete a record.
//
// Access: MANAGER role checked by routes/manager/index.js.
// Data: providers; deletion sets is_deleted rather than removing rows.
// Input: q searches; code selects a record; new provider numbers are generated.
// ==============================================================================

import { Router } from "express";
import { pool } from "../../utils/db-connection.js";
import {
  validate,
  providerSchema,
  confirmDeleteSchema
} from "../../utils/validations.js";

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

router.post("/", async (req, res) => {
  const values = {
    name: req.body.name,
    street: req.body.street,
    city: req.body.city,
    state: req.body.state,
    zip: req.body.zip
  };

  const parsed = validate(providerSchema, values);

  if (!parsed.success) {
    return res.status(400).render("manager/providers/add", {
      values,
      message: parsed.error
    });
  }

  const { name, street, city, state, zip } = parsed.data;

  const nextCodeResult = await pool.query({
    text: `SELECT COALESCE(MAX(provider_code::bigint), 900000000) + 1 AS next_code FROM providers`
  });
  const providerCode = String(nextCodeResult.rows[0].next_code).padStart(9, "0");

  try {
    await pool.query({
      text: `INSERT INTO providers (provider_code, provider_name, address, city, state, zipcode) VALUES ($1, $2, $3, $4, $5, $6)`,
      values: [providerCode, name, street, city, state, zip]
    });
  } catch (err) {
    return res.status(400).render("manager/providers/add", {
      values,
      message: "Error occured when adding provider. Please retry."
    });
  }

  res.render("manager/providers/add", {
    values: {},
    message: `Provider added successfully. Provider number: ${providerCode}.`
  });
});

router.get("/search", async (req, res) => {
  const query = req.query.q ?? "";

  if (!query) {
    return res.render("manager/providers/search", {
      query,
      providers: []
    });
  }

  const sqlQuery = {
    text: `SELECT provider_code, provider_name, address, city, state, zipcode FROM providers WHERE (provider_code ILIKE '%${query}%' OR provider_name ILIKE '%${query}%') AND is_deleted = FALSE`
  };

  const result = await pool.query(sqlQuery);
  const providers = result.rows;

  res.render("manager/providers/search", {
    query,
    providers
  });
});

router.get("/edit", async (req, res) => {
  const selectedCode = req.query.code;

  const sqlQuery = {
    text: `SELECT * FROM providers WHERE is_deleted = FALSE`
  };

  const result = await pool.query(sqlQuery);
  const providers = result.rows;
  const provider = providers.find(item => item.provider_code === selectedCode);

  res.status(selectedCode && !provider ? 404 : 200).render(
    "manager/providers/edit",
    {
      providers,
      selectedCode,
      values: provider ?? null,
      message: selectedCode && !provider ? "Provider not found." : ""
    }
  );
});

router.post("/:code/edit", async (req, res) => {
  const code = req.params.code;
  const values = {
    name: req.body.name,
    street: req.body.street,
    city: req.body.city,
    state: req.body.state,
    zip: req.body.zip
  };

  let sqlQuery = {
    text: `SELECT * FROM providers WHERE is_deleted = FALSE`
  };

  let result = await pool.query(sqlQuery);
  const providers = result.rows;

  if (!code) {
    return res.status(404).render("manager/providers/edit", {
      providers,
      selectedCode: "",
      values: null,
      message: "Provider not found."
    });
  }

  const provider = providers.find(item => code === item.provider_code);

  if (!provider) {
    return res.status(404).render("manager/providers/edit", {
      providers,
      selectedCode: "",
      values: null,
      message: "Provider not found."
    });
  }

  const parsed = validate(providerSchema, values);

  if (!parsed.success) {
    return res.status(400).render("manager/providers/edit", {
      providers,
      selectedCode: provider.provider_code,
      values: {
        provider_code: code,
        provider_name: values.name,
        address: values.street,
        city: values.city,
        state: values.state,
        zipcode: values.zip
      },
      message: parsed.error
    });
  }

  const { name, street, city, state, zip } = parsed.data;

  sqlQuery = {
    text: `UPDATE providers SET provider_name = $1, address = $2, city = $3, state = $4, zipcode = $5 WHERE provider_code = $6 AND is_deleted = FALSE`,
    values: [name, street, city, state, zip, code]
  };

  result = await pool.query(sqlQuery);

  if (result.rowCount !== 1) {
    return res.status(400).render("manager/providers/edit", {
      providers,
      selectedCode: provider.provider_code,
      values: {
        provider_code: code,
        provider_name: name,
        address: street,
        city,
        state,
        zipcode: zip
      },
      message: "Error occured during updating. Please retry"
    });
  }

  res.render("manager/providers/edit", {
    providers,
    selectedCode: provider.provider_code,
    values: {
      provider_code: code,
      provider_name: name,
      address: street,
      city,
      state,
      zipcode: zip
    },
    message: "Provider updated successfully."
  });
});

router.get("/delete", async (req, res) => {
  const selectedCode = req.query.code;

  const sqlQuery = {
    text: `SELECT * FROM providers WHERE is_deleted = FALSE`
  };

  const result = await pool.query(sqlQuery);
  const providers = result.rows;

  const provider = providers.find(item => item.provider_code === selectedCode);

  res.status(200).render(
    "manager/providers/delete",
    {
      providers,
      selectedCode: selectedCode ?? null,
      provider: provider ?? null,
      message: selectedCode && !provider ? "Provider not found." : ""
    }
  );
});

router.post("/:code/delete", async (req, res) => {
  const code = req.params.code;

  let sqlQuery = {
    text: `SELECT * FROM providers WHERE is_deleted = FALSE`
  };

  let result = await pool.query(sqlQuery);
  let providers = result.rows;

  const provider = providers.find(item => code === item.provider_code);

  if (!provider) {
    return res.status(404).render("manager/providers/delete", {
      providers,
      selectedCode: "",
      provider: null,
      message: "Provider not found."
    });
  }

  const parsed = validate(confirmDeleteSchema, { confirm: req.body.confirm });

  if (!parsed.success) {
    return res.status(400).render("manager/providers/delete", {
      providers,
      selectedCode: provider.provider_code,
      provider,
      message: parsed.error
    });
  }

  sqlQuery = {
    text: `UPDATE providers SET is_deleted = $1 WHERE provider_code = $2 AND is_deleted = FALSE`,
    values: [true, code]
  };

  result = await pool.query(sqlQuery);

  if (result.rowCount !== 1) {
    return res.status(400).render("manager/providers/delete", {
      providers,
      selectedCode: provider.provider_code,
      provider,
      message: "Error occured when deleting provider"
    });
  }

  providers = providers.filter(item => item.provider_code !== provider.provider_code);

  res.render("manager/providers/delete", {
    providers,
    selectedCode: "",
    provider: null,
    message: "Provider deleted successfully."
  });
});

export default router;
