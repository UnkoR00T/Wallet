import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";

const path = (process.env.DATABASE_URL ?? "/data/local.db").replace(/^file:/, "");
const sqlite = new Database(path);
sqlite.pragma("journal_mode = WAL");
migrate(drizzle(sqlite), { migrationsFolder: "./drizzle" });
sqlite.close();
