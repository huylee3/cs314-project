// ==============================================================================
// Date:     12/04/2026
// Course:   CS314
// Program:  ChocAn Simulator
// File:     utils/validations.test.js
//
// Purpose:  Test required fields, field lengths, normalization, fees, and deletion confirmation.
// ==============================================================================

import { describe, expect, it } from "vitest";
import {
  confirmDeleteSchema,
  memberSchema,
  providerSchema,
  serviceCreateSchema,
  serviceUpdateSchema,
  validate
} from "./validations.js";

const validPerson = {
  name: "Jane Doe",
  street: "123 Main St",
  city: "Portland",
  state: "or",
  zip: "97201"
};

describe("validate", () => {
  it("returns success with parsed data when input is valid", () => {
    const result = validate(memberSchema, validPerson);

    expect(result).toEqual({
      success: true,
      data: {
        name: "Jane Doe",
        street: "123 Main St",
        city: "Portland",
        state: "OR",
        zip: "97201"
      },
      error: null
    });
  });

  it("returns the first issue message when input is invalid", () => {
    const result = validate(memberSchema, {
      ...validPerson,
      zip: "abc"
    });

    expect(result).toEqual({
      success: false,
      data: null,
      error: "ZIP code must be exactly 5 digits."
    });
  });
});

describe("memberSchema", () => {
  it("accepts a valid member and uppercases state", () => {
    const result = memberSchema.safeParse(validPerson);

    expect(result.success).toBe(true);
    expect(result.data.state).toBe("OR");
  });

  it("trims whitespace from fields", () => {
    const result = memberSchema.safeParse({
      name: "  Jane Doe  ",
      street: " 123 Main St ",
      city: " Portland ",
      state: " or ",
      zip: " 97201 "
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({
      name: "Jane Doe",
      street: "123 Main St",
      city: "Portland",
      state: "OR",
      zip: "97201"
    });
  });

  it("rejects an empty name", () => {
    const result = memberSchema.safeParse({ ...validPerson, name: "" });

    expect(result.success).toBe(false);
  });

  it("rejects a name longer than 25 characters", () => {
    const result = memberSchema.safeParse({
      ...validPerson,
      name: "A".repeat(26)
    });

    expect(result.success).toBe(false);
    expect(result.error.issues[0].message).toBe(
      "Full name must be at most 25 characters."
    );
  });

  it("rejects a street longer than 25 characters", () => {
    const result = memberSchema.safeParse({
      ...validPerson,
      street: "A".repeat(26)
    });

    expect(result.success).toBe(false);
    expect(result.error.issues[0].message).toBe(
      "Street address must be at most 25 characters."
    );
  });

  it("rejects a city longer than 14 characters", () => {
    const result = memberSchema.safeParse({
      ...validPerson,
      city: "A".repeat(15)
    });

    expect(result.success).toBe(false);
    expect(result.error.issues[0].message).toBe(
      "City must be at most 14 characters."
    );
  });

  it("rejects a state that is not a 2-letter code", () => {
    const result = memberSchema.safeParse({ ...validPerson, state: "Oregon" });

    expect(result.success).toBe(false);
    expect(result.error.issues[0].message).toBe(
      "State must be a 2-letter code."
    );
  });

  it("rejects a zip that is not exactly 5 digits", () => {
    const result = memberSchema.safeParse({ ...validPerson, zip: "9720" });

    expect(result.success).toBe(false);
    expect(result.error.issues[0].message).toBe(
      "ZIP code must be exactly 5 digits."
    );
  });
});

describe("providerSchema", () => {
  it("accepts a valid provider and uppercases state", () => {
    const result = providerSchema.safeParse(validPerson);

    expect(result.success).toBe(true);
    expect(result.data.state).toBe("OR");
  });

  it("rejects a provider name longer than 25 characters", () => {
    const result = providerSchema.safeParse({
      ...validPerson,
      name: "A".repeat(26)
    });

    expect(result.success).toBe(false);
    expect(result.error.issues[0].message).toBe(
      "Provider name must be at most 25 characters."
    );
  });
});

describe("serviceCreateSchema", () => {
  const validService = {
    name: "Therapy",
    fee: "99.99"
  };

  it("accepts a valid service create payload", () => {
    const result = serviceCreateSchema.safeParse(validService);

    expect(result.success).toBe(true);
    expect(result.data).toEqual(validService);
  });

 

  it("rejects a fee with more than two decimal places", () => {
    const result = serviceCreateSchema.safeParse({
      ...validService,
      fee: "10.999"
    });

    expect(result.success).toBe(false);
    expect(result.error.issues[0].message).toBe(
      "Fee must be a nonnegative amount with up to two decimal places (max 999.99)."
    );
  });

  it("rejects a fee greater than 999.99", () => {
    const result = serviceCreateSchema.safeParse({
      ...validService,
      fee: "1000.00"
    });

    expect(result.success).toBe(false);
    expect(result.error.issues[0].message).toBe(
      "Fee must be a nonnegative amount with up to two decimal places (max 999.99)."
    );
  });
});

describe("serviceUpdateSchema", () => {
  it("accepts name and fee without a code", () => {
    const result = serviceUpdateSchema.safeParse({
      name: "Therapy",
      fee: "50"
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({
      name: "Therapy",
      fee: "50"
    });
  });

  it("rejects a service name longer than 20 characters", () => {
    const result = serviceUpdateSchema.safeParse({
      name: "A".repeat(21),
      fee: "50"
    });

    expect(result.success).toBe(false);
    expect(result.error.issues[0].message).toBe(
      "Service name must be at most 20 characters."
    );
  });
});

describe("confirmDeleteSchema", () => {
  it("accepts confirm set to yes", () => {
    const result = confirmDeleteSchema.safeParse({ confirm: "yes" });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ confirm: "yes" });
  });

  it("rejects any value other than yes", () => {
    const result = confirmDeleteSchema.safeParse({ confirm: "no" });

    expect(result.success).toBe(false);
    expect(result.error.issues[0].message).toBe(
      "Please confirm that you have reviewed the details before deleting."
    );
  });
});
