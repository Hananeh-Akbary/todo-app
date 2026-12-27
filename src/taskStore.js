import { DEFAULT_PRIORITY } from './validation.js';

export function formatTaskCode(id) {
  return `TSK-${String(id).padStart(4, '0')}`;
}

export function createTaskStore(db) {
  const selectColumns = 'id, title, description, status, priority, created_at, updated_at';

  const statements = {
    list: db.prepare(
      `SELECT ${selectColumns} FROM tasks ORDER BY created_at DESC, id DESC`,
    ),
    getById: db.prepare(`SELECT ${selectColumns} FROM tasks WHERE id = ?`),
    insert: db.prepare(
      `INSERT INTO tasks (title, description, status, priority, created_at, updated_at)
       VALUES (?, ?, 'todo', ?, ?, ?)`,
    ),
    update: db.prepare(
      `UPDATE tasks SET title = ?, description = ?, priority = ?, updated_at = ? WHERE id = ?`,
    ),
    updateStatus: db.prepare(
      `UPDATE tasks SET status = ?, updated_at = ? WHERE id = ?`,
    ),
    remove: db.prepare('DELETE FROM tasks WHERE id = ?'),
  };

  const now = () => new Date().toISOString();
  const toTask = (row) =>
    row
      ? {
          id: Number(row.id),
          code: formatTaskCode(Number(row.id)),
          title: row.title,
          description: row.description,
          status: row.status,
          priority: row.priority,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        }
      : null;

  return {
    list() {
      return statements.list.all().map(toTask);
    },
    get(id) {
      return toTask(statements.getById.get(id));
    },
    create({ title, description, priority = DEFAULT_PRIORITY }) {
      const timestamp = now();
      const result = statements.insert.run(title, description, priority, timestamp, timestamp);
      return this.get(Number(result.lastInsertRowid));
    },
    update(id, { title, description, priority = DEFAULT_PRIORITY }) {
      statements.update.run(title, description, priority, now(), id);
      return this.get(id);
    },
    setStatus(id, status) {
      statements.updateStatus.run(status, now(), id);
      return this.get(id);
    },
    remove(id) {
      const result = statements.remove.run(id);
      return Number(result.changes) > 0;
    },
  };
}
