// آزمون دستی مهاجرت: یک کپی از پایگاه داده واقعی می‌سازد و مهاجرت را روی کپی بررسی می‌کند.
// فایل اصلی data/tasks.db دست‌نخورده می‌ماند.
import fs from 'node:fs';
import path from 'node:path';
import { openDatabase } from '../src/db.js';
import { createTaskStore } from '../src/taskStore.js';

const source = path.join(process.cwd(), 'data', 'tasks.db');
const targetDir = fs.mkdtempSync(path.join(process.cwd(), 'data', 'migration-check-'));
const target = path.join(targetDir, 'tasks.db');

if (!fs.existsSync(source)) {
  console.log('فایل پایگاه داده واقعی وجود ندارد؛ آزمون مهاجرت انجام نشد.');
  process.exit(0);
}

fs.copyFileSync(source, target);
for (const suffix of ['-wal', '-shm']) {
  if (fs.existsSync(source + suffix)) fs.copyFileSync(source + suffix, target + suffix);
}

const db = openDatabase(target);
const version = Number(db.prepare('PRAGMA user_version').get().user_version);
const rows = db.prepare('SELECT id, title, status, priority FROM tasks ORDER BY id').all();
const store = createTaskStore(db);
const apiShape = store.list()[0];

console.log('نسخه ساختار پایگاه داده:', version);
console.log('تعداد وظایف:', rows.length);
console.log('اولویت‌ها:', JSON.stringify(rows.map((row) => row.priority)));
console.log('همه medium:', rows.every((row) => row.priority === 'medium'));
console.log('نمونه خروجی store:', JSON.stringify(apiShape));
db.close();

fs.rmSync(targetDir, { recursive: true, force: true });
