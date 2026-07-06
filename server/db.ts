import "dotenv/config";
import path from "path";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";
import dotenv from "dotenv";

// Ensure .env is loaded from the root directory when running from subdirectories.
// Uses process.cwd() instead of import.meta.url so this also works when bundled
// to CommonJS for production (import.meta is unavailable in CJS output).
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle(pool, { schema });
