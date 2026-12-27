// مهاجرت‌های پایگاه داده؛ هر نسخه ساختار را یک قدم جلو می‌برد و داده‌های موجود را حفظ می‌کند.

const INITIAL_SCHEMA = `
  CREATE TABLE IF NOT EXISTS tasks (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    status      TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'done')),
    created_at  TEXT NOT NULL,
    updated_at  TEXT NOT NULL
  );
`;

const ADD_PRIORITY_COLUMN = `
  ALTER TABLE tasks
  ADD COLUMN priority TEXT NOT NULL DEFAULT 'medium'
  CHECK (priority IN ('low', 'medium', 'high'));
`;

export const SCHEMA_VERSION = 2;

function getUserVersion(db) {
  return Number(db.prepare('PRAGMA user_version').get().user_version) || 0;
}

function hasColumn(db, table, column) {
  return db
    .prepare(`PRAGMA table_info(${table})`)
    .all()
    .some((row) => row.name === column);
}

// نسخه ۱: جدول اولیه tasks (فاز اول و دوم)
// نسخه ۲: افزودن ستون priority با پیش‌فرض medium؛ وظایف قدیمی مقدار medium می‌گیرند.
export function migrate(db) {
  if (getUserVersion(db) >= SCHEMA_VERSION) return;

  db.exec('BEGIN');
  try {
    db.exec(INITIAL_SCHEMA);

    if (!hasColumn(db, 'tasks', 'priority')) {
      db.exec(ADD_PRIORITY_COLUMN);
    }

    db.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
