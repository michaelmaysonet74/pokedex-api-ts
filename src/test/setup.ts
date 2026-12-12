import { mock } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { pushSchema } from "drizzle-kit/api";

import * as schema from "../db/schema";
import { seed } from "./seeds";

// In-memory Postgres for the whole test run. Tables are created from the
// Drizzle schema itself, so the test database can't drift from it.
const client = new PGlite();
const db = drizzle({ client, schema });

const { apply } = await pushSchema(schema, db as any);
await apply();
await seed(db);

// Replace the real pg Pool (src/db) with the PGlite database.
mock.module("../db", () => ({ default: db }));
