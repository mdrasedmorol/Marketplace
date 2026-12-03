import { PGlite } from '@electric-sql/pglite';
import { drizzle as drizzlePglite, type PgliteDatabase } from 'drizzle-orm/pglite';
import { drizzle as drizzlePg, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import fs from 'node:fs';
import path from 'node:path';
import * as schema from './schema';

export type AppDb = PgliteDatabase<typeof schema> | NodePgDatabase<typeof schema>;

type GlobalDbState = typeof globalThis & {
  __haatbazarDb?: AppDb;
  __haatbazarPglite?: PGlite;
  __haatbazarPool?: Pool;
  __haatbazarInitPromise?: Promise<void>;
};

const g = globalThis as GlobalDbState;

export function getDb(): AppDb {
  if (g.__haatbazarDb) return g.__haatbazarDb;

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (databaseUrl) {
    const pool = g.__haatbazarPool ?? new Pool({ connectionString: databaseUrl });
    g.__haatbazarPool = pool;
    const db = drizzlePg(pool, { schema });
    g.__haatbazarDb = db;
    return db;
  }

  const dataDir = path.join(process.cwd(), '.data', 'pgdata');
  fs.mkdirSync(dataDir, { recursive: true });
  const client = g.__haatbazarPglite ?? new PGlite(dataDir);
  g.__haatbazarPglite = client;
  const db = drizzlePglite(client, { schema });
  g.__haatbazarDb = db;
  return db;
}

export async function executeRawSql(sqlText: string): Promise<void> {
  getDb();
  if (g.__haatbazarPool) {
    await g.__haatbazarPool.query(sqlText);
  } else if (g.__haatbazarPglite) {
    await g.__haatbazarPglite.exec(sqlText);
  }
}

export const db = new Proxy({} as AppDb, {
  get(_target, prop) {
    const instance = getDb();
    const value = Reflect.get(instance, prop, instance);
    return typeof value === 'function' ? value.bind(instance) : value;
  },
});
