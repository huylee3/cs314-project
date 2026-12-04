// ==============================================================================
// Date:     12/04/2026
// Course:   CS314
// Program:  ChocAn Simulator
// File:     routes/manager/members.js
//
// Purpose:  Handle member searches, creation, edits, membership status, and soft deletion.
//
// Routes:
//   GET  /manager/members/new
//        Display the creation form.
//   POST /manager/members
//        Validate and create a record.
//   GET  /manager/members/search
//        Search records.
//   GET  /manager/members/edit
//        Select a record to edit.
//   POST /manager/members/:code/edit
//        Validate and save edits.
//   GET  /manager/members/delete
//        Display deletion confirmation.
//   POST /manager/members/:code/delete
//        Confirm and soft-delete a record.
//
// Access: MANAGER role checked by routes/manager/index.js.
// Data: members; deletion sets is_deleted rather than removing rows.
// Input: q searches; code selects a record; edits include membership status.
// ==============================================================================

import { Router } from "express";
import { pool } from "../../utils/db-connection.js";
import {
  validate,
  memberSchema,
  memberUpdateSchema,
  confirmDeleteSchema
} from "../../utils/validations.js";

const router = Router();


router.get("/new", (req, res) => {
  res.render("manager/members/add", {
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

  const parsed = validate(memberSchema, values);

  if (!parsed.success) {
    return res.status(400).render("manager/members/add", {
      values,
      message: parsed.error
    });
  }

  const { name, street, city, state, zip } = parsed.data;

  const nextCodeResult = await pool.query({
    text: `SELECT COALESCE(MAX(member_code::bigint), 100000000) + 1 AS next_code FROM members`
  });
  const memberCode = String(nextCodeResult.rows[0].next_code).padStart(9, "0");

  try {
    await pool.query({
      text: `INSERT INTO members (member_code, member_name, address, city, state, zipcode, status) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      values: [memberCode, name, street, city, state, zip, "VALID"]
    });
  } catch (err) {
    return res.status(400).render("manager/members/add", {
      values,
      message: "Error occured when adding member. Please retry."
    });
  }

  res.render("manager/members/add", {
    values: {},
    message: `Member added successfully. Member number: ${memberCode}.`
  });
});

router.get("/search", async (req, res) => {
  const query = req.query.q ?? "";

  if (!query) {
    return res.render("manager/members/search", {
      query,
      members: []
    });
  }

  const sqlQuery = {
    text: `SELECT member_code, member_name, address, city, state, zipcode, status FROM members WHERE (member_code ILIKE '%${query}%' OR member_name ILIKE '%${query}%') AND is_deleted = FALSE`
  };

  const result = await pool.query(sqlQuery);
  const members = result.rows;

  res.render("manager/members/search", {
    query,
    members
  });
});

router.get("/edit", async (req, res) => {
  const selectedCode = req.query.code;

  const sqlQuery = {
    text: `SELECT * FROM members WHERE is_deleted = FALSE`
  };

  const result = await pool.query(sqlQuery);
  const members = result.rows;
  const member = members.find(item => item.member_code === selectedCode);

  res.status(selectedCode && !member ? 404 : 200).render(
    "manager/members/edit",
    {
      members,
      selectedCode,
      values: member ?? null,
      message: selectedCode && !member ? "Member not found." : ""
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
    zip: req.body.zip,
    status: req.body.status
  };

  let sqlQuery = {
    text: `SELECT * FROM members WHERE is_deleted = FALSE`
  };

  let result = await pool.query(sqlQuery);
  const members = result.rows;

  if (!code) {
    return res.status(404).render("manager/members/edit", {
      members,
      selectedCode: "",
      values: null,
      message: "Member not found."
    });
  }

  const member = members.find(item => code === item.member_code);

  if (!member) {
    return res.status(404).render("manager/members/edit", {
      members,
      selectedCode: "",
      values: null,
      message: "Member not found."
    });
  }

  const parsed = validate(memberUpdateSchema, values);

  if (!parsed.success) {
    return res.status(400).render("manager/members/edit", {
      members,
      selectedCode: member.member_code,
      values: {
        member_code: code,
        member_name: values.name,
        address: values.street,
        city: values.city,
        state: values.state,
        zipcode: values.zip,
        status: values.status
      },
      message: parsed.error
    });
  }

  const { name, street, city, state, zip, status } = parsed.data;

  sqlQuery = {
    text: `UPDATE members SET member_name = $1, address = $2, city = $3, state = $4, zipcode = $5, status = $6 WHERE member_code = $7 AND is_deleted = FALSE`,
    values: [name, street, city, state, zip, status, code]
  };

  result = await pool.query(sqlQuery);

  if (result.rowCount !== 1) {
    return res.status(400).render("manager/members/edit", {
      members,
      selectedCode: member.member_code,
      values: {
        member_code: code,
        member_name: name,
        address: street,
        city,
        state,
        zipcode: zip,
        status
      },
      message: "Error occured during updating. Please retry"
    });
  }

  res.render("manager/members/edit", {
    members,
    selectedCode: member.member_code,
    values: {
      member_code: code,
      member_name: name,
      address: street,
      city,
      state,
      zipcode: zip,
      status
    },
    message: "Member updated successfully."
  });
});

router.get("/delete", async (req, res) => {
  const selectedCode = req.query.code;

  const sqlQuery = {
    text: `SELECT * FROM members WHERE is_deleted = FALSE`
  };

  const result = await pool.query(sqlQuery);
  const members = result.rows;

  const member = members.find(item => item.member_code === selectedCode);

  res.status(200).render(
    "manager/members/delete",
    {
      members,
      selectedCode: selectedCode ?? null,
      member: member ?? null,
      message: selectedCode && !member ? "Member not found." : ""
    }
  );
});

router.post("/:code/delete", async (req, res) => {
  const code = req.params.code;

  let sqlQuery = {
    text: `SELECT * FROM members WHERE is_deleted = FALSE`
  };

  let result = await pool.query(sqlQuery);
  let members = result.rows;

  const member = members.find(item => code === item.member_code);

  if (!member) {
    return res.status(404).render("manager/members/delete", {
      members,
      selectedCode: "",
      member: null,
      message: "Member not found."
    });
  }

  const parsed = validate(confirmDeleteSchema, { confirm: req.body.confirm });

  if (!parsed.success) {
    return res.status(400).render("manager/members/delete", {
      members,
      selectedCode: member.member_code,
      member,
      message: parsed.error
    });
  }

  sqlQuery = {
    text: `UPDATE members SET is_deleted = $1 WHERE member_code = $2 AND is_deleted = FALSE`,
    values: [true, code]
  };

  result = await pool.query(sqlQuery);

  if (result.rowCount !== 1) {
    return res.status(400).render("manager/members/delete", {
      members,
      selectedCode: member.member_code,
      member,
      message: "Error occured when deleting member"
    });
  }

  members = members.filter(item => item.member_code !== member.member_code);

  res.render("manager/members/delete", {
    members,
    selectedCode: "",
    member: null,
    message: "Member deleted successfully."
  });
});

export default router;
