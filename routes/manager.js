// ==============================================================================
// Date:     12/04/2026
// Course:   CS314
// Program:  ChocAn Simulator
// File:     routes/manager.js
//
// Purpose:  Re-export the manager router for compatibility with the older entry point.
//
// Routing: compatibility re-export only; no handlers are defined here.
// See: routes/manager/index.js for authentication and route mounting.
// ==============================================================================

// Compatibility entry point; feature routes live in manager/.
export { default } from "./manager/index.js";
