import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from './migrations.js';

export const DEFAULT_DB_PATH = path.join(process.cwd(), 'data', 'tasks.db');

export function openDatabase(filePath = process.env.DB_PATH || DEFAULT_DB_PATH) {
  if (filePath !== ':memory:') {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
  }

  const db = new DatabaseSync(filePath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  migrate(db);

  return db;
}
