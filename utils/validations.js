// ==============================================================================
// Date:     12/04/2026
// Course:   CS314
// Program:  ChocAn Simulator
// File:     utils/validations.js
//
// Purpose:  Define input schemas and return readable validation results for manager forms.
// ==============================================================================

import { z } from "zod";

export function validate(schema, data) {
  const result = schema.safeParse(data);

  if (result.success) {
    return { success: true, data: result.data, error: null };
  }

  return {
    success: false,
    data: null,
    error: result.error.issues[0]?.message ?? "Invalid input."
  };
}

const requiredString = (message = "All fields are required.") =>
  z.string({ error: message }).trim().min(1, message);

function personSchema(nameMaxMessage) {
  return z.object({
    name: requiredString().max(25, nameMaxMessage),
    street: requiredString().max(25, "Street address must be at most 25 characters."),
    city: requiredString().max(14, "City must be at most 14 characters."),
    state: requiredString()
      .regex(/^[A-Za-z]{2}$/, "State must be a 2-letter code.")
      .transform((value) => value.toUpperCase()),
    zip: requiredString().regex(/^[0-9]{5}$/, "ZIP code must be exactly 5 digits.")
  });
}

export const memberSchema = personSchema(
  "Full name must be at most 25 characters."
);

export const memberUpdateSchema = memberSchema.extend({
  status: z.enum(["VALID", "SUSPENDED"], {
    error: "Membership status must be VALID or SUSPENDED."
  })
});

export const providerSchema = personSchema(
  "Provider name must be at most 25 characters."
);

const feeSchema = requiredString()
  .regex(
    /^[0-9]+([.][0-9]{1,2})?$/,
    "Fee must be a nonnegative amount with up to two decimal places (max 999.99)."
  )
  .refine(
    (value) => Number(value) <= 999.99,
    "Fee must be a nonnegative amount with up to two decimal places (max 999.99)."
  );

export const serviceCreateSchema = z.object({
  
  name: requiredString().max(20, "Service name must be at most 20 characters."),
  fee: feeSchema
});

export const serviceUpdateSchema = z.object({
  name: requiredString().max(20, "Service name must be at most 20 characters."),
  fee: feeSchema
});

export const confirmDeleteSchema = z.object({
  confirm: z.literal("yes", {
    error: "Please confirm that you have reviewed the details before deleting."
  })
});
