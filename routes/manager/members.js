import { Router } from "express";
import { demoMembers } from "../../data/demo-members.js";

const router = Router();

router.get("/new", (req, res) => {
  res.render("manager/members/add", {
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

  if (missingFields) {
    return res.status(400).render("manager/members/add", {
      values,
      message: "Please complete every field. Nothing has been saved."
    });
  }

  res.render("manager/members/add", {
    values,
    message: "Form received for preview. No member record has been saved."
  });
});

router.get("/search", (req, res) => {
  const query =
    typeof req.query.q === "string" ? req.query.q.trim() : "";

  const searchTerm = query.toLowerCase();

  const members = query
    ? demoMembers.filter((member) => {
        return (
          member.name.toLowerCase().includes(searchTerm) ||
          member.id.includes(searchTerm)
        );
      })
    : [];

  res.render("manager/members/search", {
    query,
    members
  });
});

router.get("/edit", (req, res) => {
  const selectedId =
    typeof req.query.id === "string" ? req.query.id.trim() : "";

  const member = demoMembers.find((item) => item.id === selectedId);

  res.status(selectedId && !member ? 404 : 200).render(
    "manager/members/edit",
    {
      members: demoMembers,
      selectedId,
      values: member ?? null,
      message: selectedId && !member ? "Member not found." : ""
    }
  );
});

router.post("/:id/edit", (req, res) => {
  const member = demoMembers.find((item) => item.id === req.params.id);

  if (!member) {
    return res.status(404).render("manager/members/edit", {
      members: demoMembers,
      selectedId: "",
      values: null,
      message: "Member not found."
    });
  }

  const fields = ["name", "street", "city", "state", "zip"];
  const values = { id: member.id };

  for (const field of fields) {
    values[field] =
      typeof req.body?.[field] === "string"
        ? req.body[field].trim()
        : "";
  }

  const missingFields = fields.some((field) => !values[field]);

  res.status(missingFields ? 400 : 200).render("manager/members/edit", {
    members: demoMembers,
    selectedId: member.id,
    values,
    message: missingFields
      ? "Please complete every field. Nothing has been saved."
      : "Changes received for preview. No member record has been updated."
  });
});

router.get("/delete", (req, res) => {
  const selectedId =
    typeof req.query.id === "string" ? req.query.id.trim() : "";

  const member = demoMembers.find((item) => item.id === selectedId);

  res.status(selectedId && !member ? 404 : 200).render(
    "manager/members/delete",
    {
      members: demoMembers,
      selectedId,
      member: member ?? null,
      message: selectedId && !member ? "Member not found." : ""
    }
  );
});

router.post("/:id/delete", (req, res) => {
  const member = demoMembers.find((item) => item.id === req.params.id);

  if (!member) {
    return res.status(404).render("manager/members/delete", {
      members: demoMembers,
      selectedId: "",
      member: null,
      message: "Member not found."
    });
  }

  const confirmed = req.body?.confirm === "yes";

  res.status(confirmed ? 200 : 400).render("manager/members/delete", {
    members: demoMembers,
    selectedId: member.id,
    member,
    message: confirmed
      ? `Deletion preview received for ${member.name}. No record was deleted.`
      : "Please confirm the selected member before continuing."
  });
});

export default router;
