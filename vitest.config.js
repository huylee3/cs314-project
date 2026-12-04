// ==============================================================================
// Date:     12/04/2026
// Course:   CS314
// Program:  ChocAn Simulator
// File:     vitest.config.js
//
// Purpose:  Configure Vitest to discover test files and run them in Node.js.
// ==============================================================================

import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["**/*.test.js"],
  },
});
