// ==============================================================================
// Date:     12/04/2026
// Course:   CS314
// Program:  ChocAn Simulator
// File:     utils/db-connection.js
//
// Purpose:  Configure the shared PostgreSQL connection pool from environment variables.
// ==============================================================================

import { Pool } from "pg"
import "dotenv/config";



const pool = new Pool({
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD,
    host: process.env.PGHOST,
    port: process.env.PGPORT,
    database: process.env.PGDATABASE
})

export { pool }