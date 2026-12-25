import { mkdirSync } from 'node:fs';
import { createClient, type Client } from '@libsql/client';

const g = globalThis as unknown as { __endWordsDb?: Promise<Client> };

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
     id TEXT PRIMARY KEY,
     email TEXT NOT NULL UNIQUE,
     pass TEXT NOT NULL,
     created_at INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS sessions (
     token_hash TEXT PRIMARY KEY,
     user_id TEXT NOT NULL,
     expires_at INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS docs (
     user_id TEXT PRIMARY KEY,
     data TEXT NOT NULL,
     updated_at INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS limits (
     key TEXT PRIMARY KEY,
     n INTEGER NOT NULL,
     reset INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS shares (
     id TEXT PRIMARY KEY,
     user_id TEXT NOT NULL,
     set_id TEXT NOT NULL,
     data TEXT NOT NULL,
     updated_at INTEGER NOT NULL,
     UNIQUE (user_id, set_id)
   )`,
];

async function open(): Promise<Client> {
  const url = process.env.TURSO_DATABASE_URL;
  let client: Client;
  if (url) {
    client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  } else {
    if (process.env.VERCEL) {
      throw new Error('Не задана TURSO_DATABASE_URL: на Vercel нужна облачная база.');
    }
    // Локальная разработка: обычный файл SQLite рядом с проектом.
    mkdirSync(/* turbopackIgnore: true */ 'data', { recursive: true });
    client = createClient({ url: 'file:data/endwords.db' });
  }
  await client.batch(SCHEMA, 'write');
  return client;
}

/** Одно подключение на процесс. В облаке — Turso, локально — файл data/endwords.db. */
export function db(): Promise<Client> {
  g.__endWordsDb ??= open().catch((e) => {
    g.__endWordsDb = undefined;
    throw e;
  });
  return g.__endWordsDb;
}
