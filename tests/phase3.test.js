import assert from 'node:assert/strict';
import { test } from 'node:test';
import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { createApp } from '../src/app.js';
import { openDatabase } from '../src/db.js';
import { createTaskStore } from '../src/taskStore.js';

async function withApp(run) {
  const db = openDatabase(':memory:');
  const server = createApp(createTaskStore(db)).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const api = async (method, url, body) => {
    const response = await fetch(`${baseUrl}${url}`, {
      method,
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return {
      status: response.status,
      headers: response.headers,
      body: text ? JSON.parse(text) : null,
    };
  };

  // خواندن مستقیم مقدار اولویت از پایگاه داده برای اطمینان از ذخیره شدن
  const rowPriority = (id) =>
    db.prepare('SELECT priority FROM tasks WHERE id = ?').get(id)?.priority;

  try {
    await run({ api, baseUrl, rowPriority });
  } finally {
    server.close();
    await once(server, 'close');
    db.close();
  }
}

test('TC-28 ثبت وظیفه جدید بدون تعیین اولویت، اولویت Medium را در پایگاه داده ذخیره می‌کند', async () => {
  await withApp(async ({ api, rowPriority }) => {
    const { status, body } = await api('POST', '/api/tasks', {
      title: 'وظیفه بدون اولویت',
      description: 'مقدار پیش‌فرض باید متوسط باشد',
    });

    assert.equal(status, 201);
    assert.equal(body.task.priority, 'medium');
    assert.equal(rowPriority(body.task.id), 'medium');

    const fetched = await api('GET', `/api/tasks/${body.task.id}`);
    assert.equal(fetched.status, 200);
    assert.equal(fetched.body.task.priority, 'medium');
  });
});

test('TC-29 ویرایش اولویت از Medium به High در پایگاه داده ذخیره می‌شود و در فهرست نمایش داده می‌شود', async () => {
  await withApp(async ({ api, rowPriority }) => {
    const created = await api('POST', '/api/tasks', {
      title: 'وظیفه دارای اولویت',
      description: 'توضیح اولیه',
    });
    const id = created.body.task.id;
    assert.equal(created.body.task.priority, 'medium');

    const updated = await api('PUT', `/api/tasks/${id}`, {
      title: 'وظیفه دارای اولویت',
      description: 'توضیح اولیه',
      priority: 'high',
    });

    assert.equal(updated.status, 200);
    assert.equal(updated.body.task.priority, 'high');
    assert.equal(rowPriority(id), 'high');

    const list = await api('GET', '/api/tasks');
    const task = list.body.tasks.find((item) => item.id === id);
    assert.equal(task.priority, 'high');
    assert.equal(task.title, 'وظیفه دارای اولویت');
    assert.equal(task.description, 'توضیح اولیه');
    assert.equal(task.status, 'todo');
  });
});

test('TC-30 ثبت وظیفه با اولویت صریح Low، Medium و High پذیرفته و ذخیره می‌شود', async () => {
  await withApp(async ({ api, rowPriority }) => {
    for (const priority of ['low', 'medium', 'high']) {
      const { status, body } = await api('POST', '/api/tasks', {
        title: `وظیفه با اولویت ${priority}`,
        priority,
      });
      assert.equal(status, 201);
      assert.equal(body.task.priority, priority);
      assert.equal(rowPriority(body.task.id), priority);

      const fetched = await api('GET', `/api/tasks/${body.task.id}`);
      assert.equal(fetched.body.task.priority, priority);
    }
  });
});

test('TC-31 اولویت نامعتبر هنگام ثبت وظیفه رد می‌شود', async () => {
  await withApp(async ({ api }) => {
    for (const priority of ['urgent', 'High', 'MEDIUM', 'medium ', '', null, 1, true, ['high'], {}]) {
      const { status, body } = await api('POST', '/api/tasks', {
        title: 'اولویت نامعتبر',
        priority,
      });
      assert.equal(status, 400, `اولویت ${JSON.stringify(priority)} نباید پذیرفته شود`);
      assert.equal(body.error.code, 'VALIDATION_ERROR');
      assert.ok(body.error.fields.priority);
    }

    const { body } = await api('GET', '/api/tasks');
    assert.equal(body.count, 0, 'هیچ وظیفه‌ای نباید ذخیره شده باشد');
  });
});

test('TC-32 اولویت نامعتبر هنگام ویرایش رد می‌شود و مقدار قبلی دست‌نخورده می‌ماند', async () => {
  await withApp(async ({ api, rowPriority }) => {
    const created = await api('POST', '/api/tasks', {
      title: 'عنوان پایدار',
      description: 'توضیح پایدار',
      priority: 'high',
    });
    const id = created.body.task.id;

    for (const priority of ['urgent', 'HIGH', '', null, 2]) {
      const rejected = await api('PUT', `/api/tasks/${id}`, {
        title: 'عنوان تغییرکرده',
        description: 'توضیح تغییرکرده',
        priority,
      });
      assert.equal(rejected.status, 400, `اولویت ${JSON.stringify(priority)} نباید پذیرفته شود`);
      assert.ok(rejected.body.error.fields.priority);
    }

    assert.equal(rowPriority(id), 'high');
    const fetched = await api('GET', `/api/tasks/${id}`);
    assert.equal(fetched.body.task.title, 'عنوان پایدار');
    assert.equal(fetched.body.task.description, 'توضیح پایدار');
    assert.equal(fetched.body.task.priority, 'high');
  });
});

test('TC-33 ویرایش بدون فیلد اولویت، اولویت فعلی وظیفه را حفظ می‌کند', async () => {
  await withApp(async ({ api, rowPriority }) => {
    const created = await api('POST', '/api/tasks', {
      title: 'وظیفه مهم',
      priority: 'high',
    });
    const id = created.body.task.id;

    const updated = await api('PUT', `/api/tasks/${id}`, {
      title: 'وظیفه مهم (بازنگری)',
      description: 'توضیح تازه',
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.task.title, 'وظیفه مهم (بازنگری)');
    assert.equal(updated.body.task.priority, 'high');
    assert.equal(rowPriority(id), 'high');

    const done = await api('PATCH', `/api/tasks/${id}/status`, { status: 'done' });
    assert.equal(done.status, 200);
    assert.equal(done.body.task.status, 'done');
    assert.equal(done.body.task.priority, 'high');
    assert.equal(rowPriority(id), 'high');
  });
});

test('TC-34 مهاجرت پایگاه داده نسخه قبل، وظایف قدیمی را با اولویت Medium حفظ می‌کند', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-phase3-'));

  try {
    const file = path.join(directory, 'tasks.db');

    // ساخت پایگاه داده با ساختار نسخه ۱ (نسخه مبنا v1.0.0، بدون ستون priority)
    const legacy = new DatabaseSync(file);
    legacy.exec(`
      CREATE TABLE tasks (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        title       TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        status      TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'done')),
        created_at  TEXT NOT NULL,
        updated_at  TEXT NOT NULL
      );
    `);
    const insert = legacy.prepare(
      `INSERT INTO tasks (title, description, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?)`,
    );
    insert.run('وظیفه قدیمی اول', 'توضیح قدیمی اول', 'done', '2026-12-01T10:00:00.000Z', '2026-12-02T10:00:00.000Z');
    insert.run('وظیفه قدیمی دوم', '', 'todo', '2026-12-03T10:00:00.000Z', '2026-12-03T10:00:00.000Z');
    legacy.close();

    // باز کردن با نسخه جدید: مهاجرت خودکار اجرا می‌شود
    const db = openDatabase(file);
    const version = Number(db.prepare('PRAGMA user_version').get().user_version);
    assert.equal(version, 2);

    const rows = db.prepare('SELECT * FROM tasks ORDER BY id').all();
    assert.equal(rows.length, 2, 'هیچ وظیفه‌ای نباید حذف شود');
    assert.equal(rows[0].title, 'وظیفه قدیمی اول');
    assert.equal(rows[0].description, 'توضیح قدیمی اول');
    assert.equal(rows[0].status, 'done');
    assert.equal(rows[0].created_at, '2026-12-01T10:00:00.000Z');
    assert.equal(rows[0].updated_at, '2026-12-02T10:00:00.000Z');
    assert.equal(rows[0].priority, 'medium');
    assert.equal(rows[1].title, 'وظیفه قدیمی دوم');
    assert.equal(rows[1].status, 'todo');
    assert.equal(rows[1].priority, 'medium');

    const store = createTaskStore(db);
    const tasks = store.list();
    assert.equal(tasks.length, 2);
    assert.ok(tasks.every((task) => task.priority === 'medium'));
    assert.ok(tasks.every((task) => /^TSK-\d{4}$/.test(task.code)));

    // وظیفه مهاجرت‌شده را می‌توان به اولویت جدید تغییر داد
    const target = tasks.find((task) => task.title === 'وظیفه قدیمی اول');
    const changed = store.update(target.id, {
      title: target.title,
      description: target.description,
      priority: 'high',
    });
    assert.equal(changed.priority, 'high');
    db.close();

    // باز کردن دوباره: مهاجرت تکرار نمی‌شود و داده‌ها باقی می‌مانند
    const reopened = openDatabase(file);
    const again = createTaskStore(reopened).list();
    assert.equal(again.length, 2);
    assert.equal(again.find((task) => task.id === target.id).priority, 'high');
    assert.equal(again.find((task) => task.id !== target.id).priority, 'medium');
    reopened.close();
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('TC-35 قید CHECK پایگاه داده اولویت نامعتبر را رد می‌کند و پیش‌فرض ستون Medium است', () => {
  const db = openDatabase(':memory:');

  try {
    assert.throws(
      () =>
        db
          .prepare(
            `INSERT INTO tasks (title, description, status, priority, created_at, updated_at)
             VALUES ('نامعتبر', '', 'todo', 'urgent', '2026-12-27T10:00:00.000Z', '2026-12-27T10:00:00.000Z')`,
          )
          .run(),
      /CHECK constraint failed/,
    );

    const result = db
      .prepare(
        `INSERT INTO tasks (title, description, status, created_at, updated_at)
         VALUES ('بدون اولویت', '', 'todo', '2026-12-27T10:00:00.000Z', '2026-12-27T10:00:00.000Z')`,
      )
      .run();
    const row = db
      .prepare('SELECT priority FROM tasks WHERE id = ?')
      .get(Number(result.lastInsertRowid));
    assert.equal(row.priority, 'medium');
  } finally {
    db.close();
  }
});
