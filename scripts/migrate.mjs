import fs from 'node:fs/promises';
import postgres from 'postgres';

if (!process.env.DATABASE_URL) {
  console.error('Set DATABASE_URL before running migrations.');
  process.exit(1);
}
const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false });
try {
  const migration = await fs.readFile(new URL('../db/migrations/001_initial.sql', import.meta.url), 'utf8');
  await sql.unsafe(migration);
  console.log('Database migration 001 applied.');
} finally {
  await sql.end();
}
