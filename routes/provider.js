// ==============================================================================
// Date:     12/04/2026
// Course:   CS314
// Program:  ChocAn Simulator
// File:     routes/provider.js
//
// Purpose:  Re-export the provider router for compatibility with the older entry point.
//
// Routing: compatibility re-export only; no handlers are defined here.
// See: routes/provider/index.js for authentication and route mounting.
// ==============================================================================

// Compatibility entry point; feature routes live in provider/.
export { default } from "./provider/index.js";