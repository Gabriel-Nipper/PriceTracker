import fs from "node:fs";
import path from "node:path";
import db from "../db.js";

const migrationsDir = path.join(process.cwd(), "migrations");
const migrationsTable = db
  .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='migrations'")
  .get();

if (!migrationsTable) {
  db.prepare("CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY)").run();
}

const migrationFiles = fs
  .readdirSync(migrationsDir)
  .filter((file) => file.endsWith(".sql"))
  .sort();

const appliedRows = db.prepare("SELECT name FROM migrations").all();
const appliedNames = new Set(appliedRows.map((row) => row.name));

for (const file of migrationFiles) {
  if (appliedNames.has(file)) {
    continue;
  }
  const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
  db.exec(sql);
  db.prepare("INSERT INTO migrations (name) VALUES (?)").run(file);
  console.log(`Applied migration: ${file}`);
}
