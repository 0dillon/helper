import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { schema } from "./schema";

export function dataDir() {
  return path.resolve(/* turbopackIgnore: true */ process.env.HELPER_DATA_DIR ?? "data");
}

function open(file: string) {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
  const connection = new Database(file, { timeout: 5000 });
  connection.pragma("journal_mode = WAL");
  connection.pragma("foreign_keys = ON");
  connection.exec(schema);
  return connection;
}

// Kept on globalThis so dev reloads and separate route bundles share one connection.
const store = globalThis as unknown as { helperDb?: Database.Database };

export function db() {
  store.helperDb ??= open(process.env.HELPER_DB ?? path.join(dataDir(), "helper.db"));
  return store.helperDb;
}

export function resetToMemoryDb() {
  store.helperDb?.close();
  store.helperDb = open(":memory:");
}
