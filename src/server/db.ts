import { mkdirSync } from "node:fs";
import { SCHEMA_SQL, SEED_DOCUMENT, SEED_USERS } from "./schema";

type Row = Record<string, unknown>;

/** The small part of a Postgres client the app needs, so either driver fits. */
export interface Db {
  query<T = Row>(sql: string, params?: unknown[]): Promise<T[]>;
}

/** Creates tables and demo data. Safe to run on every start. */
export async function initialize(db: Db, runScript: (sql: string) => Promise<unknown>) {
  await runScript(SCHEMA_SQL);
  const inserted = await db.query(
    `INSERT INTO users (id, name, email)
     SELECT * FROM unnest($1::text[], $2::text[], $3::text[])
     ON CONFLICT DO NOTHING RETURNING id`,
    [
      SEED_USERS.map((u) => u.id),
      SEED_USERS.map((u) => u.name),
      SEED_USERS.map((u) => u.email),
    ],
  );
  // Only a brand-new database gets the sample, so deleting it is permanent.
  if (inserted.length === 0) return;
  await db.query(
    `INSERT INTO documents (id, owner_id, title, content) VALUES ($1, $2, $3, $4::jsonb)`,
    [
      SEED_DOCUMENT.id,
      SEED_DOCUMENT.ownerId,
      SEED_DOCUMENT.title,
      JSON.stringify(SEED_DOCUMENT.content),
    ],
  );
  for (const share of SEED_DOCUMENT.shares) {
    await db.query(
      `INSERT INTO document_shares (document_id, user_id, role) VALUES ($1, $2, $3)`,
      [SEED_DOCUMENT.id, share.userId, share.role],
    );
  }
}

async function connectHosted(connectionString: string): Promise<Db> {
  const { Pool } = await import("pg");
  const pool = new Pool({ connectionString, max: 5 });
  // Without a listener, an idle connection dropped by the server crashes Node.
  pool.on("error", (error) => console.error("Idle database connection failed", error));

  const client = await pool.connect();
  try {
    // Several server instances can start at once; the lock lets one set up.
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(726401)");
    await initialize(
      { query: async <T>(sql: string, params?: unknown[]) => (await client.query(sql, params)).rows as T[] },
      (sql) => client.query(sql),
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
  return {
    query: async <T>(sql: string, params?: unknown[]) => (await pool.query(sql, params)).rows as T[],
  };
}

/** Embedded Postgres: on disk for local development, in memory for tests. */
export async function connectEmbedded(dataDir?: string): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  if (dataDir) mkdirSync(dataDir, { recursive: true });
  const pg = await PGlite.create(dataDir);
  const db: Db = {
    query: async <T>(sql: string, params?: unknown[]) => (await pg.query(sql, params)).rows as T[],
  };
  await initialize(db, (sql) => pg.exec(sql));
  return db;
}

// Kept on globalThis so hot reloads don't open the data directory twice.
const cache = globalThis as unknown as { __db?: Promise<Db> };

export function getDb(): Promise<Db> {
  cache.__db ??= connect().catch((error) => {
    cache.__db = undefined; // Let the next request retry.
    throw error;
  });
  return cache.__db;
}

async function connect(): Promise<Db> {
  if (process.env.DATABASE_URL) return connectHosted(process.env.DATABASE_URL);
  if (process.env.VERCEL) {
    // The serverless filesystem is temporary, so the embedded database would lose data.
    throw new Error("DATABASE_URL must be set when hosted.");
  }
  return connectEmbedded(".data/postgres");
}
