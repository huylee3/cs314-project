import { Router } from "express";

const router = Router();

// Backend handoff: fill in the variables described in each route.
// Only GET /new works until that code is added.
// Backend: check Manager access before processing these requests.

router.get("/new", (req, res) => {
  res.render("manager/members/add", {
    values: {},
    message: ""
  });
});

router.post("/", (req, res) => {
  // Backend: read name, street, city, state, zip from req.body into values.
  // Check the details. Set errorMessage to an error message, or "" if valid.

  if (errorMessage) {
    return res.status(400).render("manager/members/add", {
      values,
      message: errorMessage
    });
  }

  // Backend: save the member successfully before continuing.
  // If saving fails, show the form with values and an error message instead.

  res.render("manager/members/add", {
    values,
    message: "Member added successfully."
  });
});

router.get("/search", (req, res) => {
  // Backend: read req.query.q into query (use "" before a search).
  // Find matching members by name or number and put them in members.
  // Use [] when there are no results or no search yet.
  // Each result needs: id, name, city, state, status.

  res.render("manager/members/search", {
    query,
    members
  });
});

router.get("/edit", (req, res) => {
  // Backend: load members for the selector (each needs id and name).
  // Read req.query.id into selectedId (use "" if none was selected).
  // Find the selected member; use null if none was selected or found.
  // member needs: id, name, street, city, state, zip.

  res.status(selectedId && !member ? 404 : 200).render(
    "manager/members/edit",
    {
      members,
      selectedId,
      values: member ?? null,
      message: selectedId && !member ? "Member not found." : ""
    }
  );
});

router.post("/:id/edit", (req, res) => {
  // Backend: load members for the selector and find member using req.params.id.
  // Use null if the member was not found.

  if (!member) {
    return res.status(404).render("manager/members/edit", {
      members,
      selectedId: "",
      values: null,
      message: "Member not found."
    });
  }

  // Backend: read name, street, city, state, zip from req.body into values.
  // Include the member's id in values so the form can submit again.
  // Check the details. Set errorMessage to an error message, or "" if valid.

  if (errorMessage) {
    return res.status(400).render("manager/members/edit", {
      members,
      selectedId: member.id,
      values,
      message: errorMessage
    });
  }

  // Backend: save the changes and refresh the selector's members list.
  // If saving fails, show the form with values and an error message instead.

  res.render("manager/members/edit", {
    members,
    selectedId: member.id,
    values,
    message: "Member updated successfully."
  });
});

router.get("/delete", (req, res) => {
  // Backend: load members for the selector (each needs id and name).
  // Read req.query.id into selectedId (use "" if none was selected).
  // Find the selected member; use null if none was selected or found.
  // member needs: id, name, city, state, status.

  res.status(selectedId && !member ? 404 : 200).render(
    "manager/members/delete",
    {
      members,
      selectedId,
      member: member ?? null,
      message: selectedId && !member ? "Member not found." : ""
    }
  );
});

router.post("/:id/delete", (req, res) => {
  // Backend: load members for the selector and find member using req.params.id.
  // Use null if the member was not found.

  if (!member) {
    return res.status(404).render("manager/members/delete", {
      members,
      selectedId: "",
      member: null,
      message: "Member not found."
    });
  }

  // Backend: check req.body.confirm and whether deletion is allowed.
  // Set errorMessage to an error message, or "" if valid.

  if (errorMessage) {
    return res.status(400).render("manager/members/delete", {
      members,
      selectedId: member.id,
      member,
      message: errorMessage
    });
  }

  // Backend: delete the member and refresh members to exclude that record.
  // If deletion fails, show the selected member and an error message instead.

  res.render("manager/members/delete", {
    members,
    selectedId: "",
    member: null,
    message: "Member deleted successfully."
  });
});

export default router;
