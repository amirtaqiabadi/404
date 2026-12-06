import fs from 'node:fs';
import path from 'node:path';
import initSqlJs, { type Database, type SqlValue } from 'sql.js';
import { seed } from './seed';

const globalForDb = globalThis as unknown as { labDb?: Database };

export type SqlParam = SqlValue;
export type Row = Record<string, SqlValue>;

async function createDb(): Promise<Database> {
  const wasmPath = path.join(process.cwd(), 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm');
  const bytes = fs.readFileSync(wasmPath);
  const wasmBinary = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const SQL = await initSqlJs({ wasmBinary });
  const db = new SQL.Database();
  db.run('PRAGMA foreign_keys = ON;');
  seed(db);
  return db;
}

export async function getDb(): Promise<Database> {
  if (!globalForDb.labDb) globalForDb.labDb = await createDb();
  return globalForDb.labDb;
}

export async function resetDb(): Promise<void> {
  globalForDb.labDb?.close();
  globalForDb.labDb = await createDb();
}

export function all(db: Database, sql: string, params: SqlParam[] = []): Row[] {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows: Row[] = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

export function get(db: Database, sql: string, params: SqlParam[] = []): Row | null {
  return all(db, sql, params)[0] ?? null;
}

export function run(db: Database, sql: string, params: SqlParam[] = []): number {
  db.run(sql, params);
  return db.getRowsModified();
}

export function lastId(db: Database): number {
  const row = get(db, 'SELECT last_insert_rowid() AS id');
  return Number(row?.id ?? 0);
}

export function num(value: SqlValue | undefined): number {
  return typeof value === 'number' ? value : Number(value ?? 0);
}

export function str(value: SqlValue | undefined): string {
  return value === null || value === undefined ? '' : String(value);
}

export const TABLE_WHITELIST = [
  'provinces',
  'cities',
  'users',
  'products',
  'carts',
  'cart_items',
  'orders',
  'order_items',
  'favorites',
  'idempotency_keys',
] as const;

export type TableName = (typeof TABLE_WHITELIST)[number];

export function isTableName(name: string): name is TableName {
  return (TABLE_WHITELIST as readonly string[]).includes(name);
}

export function tableSnapshot(db: Database, name: TableName) {
  const info = db.exec(`PRAGMA table_info(${name})`);
  const columns = (info[0]?.values ?? []).map((row) => String(row[1]));
  const result = db.exec(`SELECT * FROM ${name} ORDER BY 1 LIMIT 80`);
  const rows = (result[0]?.values ?? []) as SqlValue[][];
  return { name, columns, rows };
}
