import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { createApp } from '../src/app.js';
import { openDatabase } from '../src/db.js';
import { createTaskStore } from '../src/taskStore.js';

let server;
let baseUrl;
let db;

before(async () => {
  db = openDatabase(':memory:');
  const app = createApp(createTaskStore(db));
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.close();
  await once(server, 'close');
  db.close();
});

async function api(method, url, body) {
  const response = await fetch(`${baseUrl}${url}`, {
    method,
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return {
    status: response.status,
    body: text ? JSON.parse(text) : null,
  };
}

test('افزودن وظیفه با داده معتبر، آن را با وضعیت «انجام‌نشده» ذخیره می‌کند', async () => {
  const { status, body } = await api('POST', '/api/tasks', {
    title: 'نوشتن گزارش اسپرینت',
    description: 'شامل بازبینی و بازنگری',
  });

  assert.equal(status, 201);
  assert.equal(body.task.title, 'نوشتن گزارش اسپرینت');
  assert.equal(body.task.description, 'شامل بازبینی و بازنگری');
  assert.equal(body.task.status, 'todo');
  assert.ok(body.task.id > 0);
  assert.ok(!Number.isNaN(Date.parse(body.task.createdAt)));
});

test('هر وظیفه شناسه یکتا و کد خوانای مخصوص خود را دارد', async () => {
  const first = await api('POST', '/api/tasks', { title: 'وظیفه اول شناسه' });
  const second = await api('POST', '/api/tasks', { title: 'وظیفه دوم شناسه' });

  assert.notEqual(first.body.task.id, second.body.task.id);
  assert.match(first.body.task.code, /^TSK-\d{4}$/);
  assert.notEqual(first.body.task.code, second.body.task.code);

  const { body } = await api('GET', '/api/tasks');
  const codes = body.tasks.map((task) => task.code);
  assert.equal(new Set(codes).size, codes.length);
});

test('توضیحات اختیاری است و در صورت نبود، رشته خالی ذخیره می‌شود', async () => {
  const { status, body } = await api('POST', '/api/tasks', { title: 'خرید نان' });
  assert.equal(status, 201);
  assert.equal(body.task.description, '');
});

test('عنوان خالی یا فقط فاصله پذیرفته نمی‌شود', async () => {
  for (const title of ['', '   ', '\n\t ']) {
    const { status, body } = await api('POST', '/api/tasks', { title });
    assert.equal(status, 400);
    assert.equal(body.error.code, 'VALIDATION_ERROR');
    assert.ok(body.error.fields.title);
  }
});

test('عنوان غیرمتنی و عنوان بیش از حد طولانی رد می‌شود', async () => {
  const notString = await api('POST', '/api/tasks', { title: 42 });
  assert.equal(notString.status, 400);
  assert.ok(notString.body.error.fields.title);

  const tooLong = await api('POST', '/api/tasks', { title: 'ا'.repeat(121) });
  assert.equal(tooLong.status, 400);
  assert.ok(tooLong.body.error.fields.title);
});

test('فهرست وظایف همه وظایف ثبت‌شده را برمی‌گرداند', async () => {
  const created = await api('POST', '/api/tasks', { title: 'وظیفه فهرست' });
  const { status, body } = await api('GET', '/api/tasks');

  assert.equal(status, 200);
  assert.ok(Array.isArray(body.tasks));
  assert.equal(body.count, body.tasks.length);
  assert.ok(body.tasks.some((task) => task.id === created.body.task.id));
});

test('ویرایش عنوان و توضیحات وظیفه در پایگاه داده ذخیره می‌شود', async () => {
  const created = await api('POST', '/api/tasks', { title: 'عنوان قدیمی' });
  const id = created.body.task.id;

  const updated = await api('PUT', `/api/tasks/${id}`, {
    title: 'عنوان جدید',
    description: 'توضیح جدید',
  });

  assert.equal(updated.status, 200);
  assert.equal(updated.body.task.title, 'عنوان جدید');
  assert.equal(updated.body.task.description, 'توضیح جدید');
  assert.equal(updated.body.task.status, 'todo');

  const fetched = await api('GET', `/api/tasks/${id}`);
  assert.equal(fetched.body.task.title, 'عنوان جدید');
});

test('ویرایش با عنوان خالی رد می‌شود و داده قبلی دست‌نخورده می‌ماند', async () => {
  const created = await api('POST', '/api/tasks', { title: 'عنوان پایدار' });
  const id = created.body.task.id;

  const rejected = await api('PUT', `/api/tasks/${id}`, { title: '  ' });
  assert.equal(rejected.status, 400);
  assert.equal(rejected.body.error.code, 'VALIDATION_ERROR');

  const fetched = await api('GET', `/api/tasks/${id}`);
  assert.equal(fetched.body.task.title, 'عنوان پایدار');
});

test('تغییر وضعیت بین انجام‌نشده و انجام‌شده کار می‌کند', async () => {
  const created = await api('POST', '/api/tasks', { title: 'وضعیت‌پذیر' });
  const id = created.body.task.id;

  const done = await api('PATCH', `/api/tasks/${id}/status`, { status: 'done' });
  assert.equal(done.status, 200);
  assert.equal(done.body.task.status, 'done');

  const todo = await api('PATCH', `/api/tasks/${id}/status`, { status: 'todo' });
  assert.equal(todo.status, 200);
  assert.equal(todo.body.task.status, 'todo');
});

test('وضعیت نامعتبر رد می‌شود', async () => {
  const created = await api('POST', '/api/tasks', { title: 'وضعیت نامعتبر' });
  const id = created.body.task.id;

  const { status, body } = await api('PATCH', `/api/tasks/${id}/status`, {
    status: 'in-progress',
  });
  assert.equal(status, 400);
  assert.equal(body.error.code, 'VALIDATION_ERROR');
  assert.ok(body.error.fields.status);
});

test('حذف وظیفه آن را از پایگاه داده پاک می‌کند', async () => {
  const created = await api('POST', '/api/tasks', { title: 'قابل حذف' });
  const id = created.body.task.id;

  const deleted = await api('DELETE', `/api/tasks/${id}`);
  assert.equal(deleted.status, 204);

  const fetched = await api('GET', `/api/tasks/${id}`);
  assert.equal(fetched.status, 404);

  const again = await api('DELETE', `/api/tasks/${id}`);
  assert.equal(again.status, 404);
});

test('عملیات روی وظیفه ناموجود خطای ۴۰۴ برمی‌گرداند', async () => {
  const missing = 999_999;

  const update = await api('PUT', `/api/tasks/${missing}`, { title: 'هرچیز' });
  assert.equal(update.status, 404);
  assert.equal(update.body.error.code, 'TASK_NOT_FOUND');

  const status = await api('PATCH', `/api/tasks/${missing}/status`, { status: 'done' });
  assert.equal(status.status, 404);

  const remove = await api('DELETE', `/api/tasks/${missing}`);
  assert.equal(remove.status, 404);
});

test('شناسه نامعتبر در مسیر، خطای ۴۰۴ می‌دهد', async () => {
  const { status } = await api('GET', '/api/tasks/abc');
  assert.equal(status, 404);
});

test('داده‌ها پس از بستن و باز کردن دوباره پایگاه داده باقی می‌مانند', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-test-'));
  const file = path.join(directory, 'tasks.db');

  const firstDb = openDatabase(file);
  const firstStore = createTaskStore(firstDb);
  const created = firstStore.create({ title: 'وظیفه ماندگار', description: '' });
  firstStore.setStatus(created.id, 'done');
  firstDb.close();

  const secondDb = openDatabase(file);
  const secondStore = createTaskStore(secondDb);
  const restored = secondStore.list();

  assert.equal(restored.length, 1);
  assert.equal(restored[0].title, 'وظیفه ماندگار');
  assert.equal(restored[0].status, 'done');
  secondDb.close();

  fs.rmSync(directory, { recursive: true, force: true });
});
