import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "../lib/db/schema";
import { runSeed } from "./seed-lib";

async function main() {
  const connectionString = process.env.POSTGRES_URL || process.env.DATABASE_URL || "postgresql://localhost:5432/workout_tracker";

  console.log(`🔗 Connecting to: ${connectionString.replace(/:[^:@]+@/, ':***@')}`);

  const pool = new Pool({
    connectionString,
    ssl: connectionString.includes("localhost") || connectionString.includes("127.0.0.1")
      ? false
      : { rejectUnauthorized: false },
  });

  const db = drizzle(pool, { schema });

  await runSeed(db);
  await pool.end();
}

main().catch(console.error);
