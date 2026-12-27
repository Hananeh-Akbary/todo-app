import assert from 'node:assert/strict';
import { test } from 'node:test';
import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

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

  try {
    await run({ api, baseUrl });
  } finally {
    server.close();
    await once(server, 'close');
    db.close();
  }
}

test('TC-01 ایجاد وظیفه معتبر، وظیفه‌ای با وضعیت انجام‌نشده و کد یکتا برمی‌گرداند', async () => {
  await withApp(async ({ api }) => {
    const { status, body } = await api('POST', '/api/tasks', {
      title: 'ثبت گزارش فاز دوم',
      description: 'ارزیابی کیفیت و آزمون',
    });

    assert.equal(status, 201);
    assert.equal(body.task.title, 'ثبت گزارش فاز دوم');
    assert.equal(body.task.description, 'ارزیابی کیفیت و آزمون');
    assert.equal(body.task.status, 'todo');
    assert.match(body.task.code, /^TSK-\d{4}$/);
    assert.ok(!Number.isNaN(Date.parse(body.task.createdAt)));
    assert.equal(body.task.createdAt, body.task.updatedAt);
  });
});

test('TC-02 عنوان فقط شامل فاصله رد می‌شود (Equivalence Partitioning - نامعتبر)', async () => {
  await withApp(async ({ api }) => {
    for (const title of ['', '   ', '\n\t ', ' \r\n ']) {
      const { status, body } = await api('POST', '/api/tasks', { title });
      assert.equal(status, 400);
      assert.equal(body.error.code, 'VALIDATION_ERROR');
      assert.ok(body.error.fields.title);
    }

    const { body } = await api('GET', '/api/tasks');
    assert.equal(body.count, 0, 'هیچ وظیفه‌ای نباید ذخیره شده باشد');
  });
});

test('TC-03 عنوان ۱۲۰ کاراکتری پذیرفته می‌شود (BVA - مرز بالا)', async () => {
  await withApp(async ({ api }) => {
    const title = 'ا'.repeat(120);
    const { status, body } = await api('POST', '/api/tasks', { title });
    assert.equal(status, 201);
    assert.equal(body.task.title.length, 120);
  });
});

test('TC-04 عنوان ۱۲۱ کاراکتری رد می‌شود (BVA - مرز بالا به‌علاوه یک)', async () => {
  await withApp(async ({ api }) => {
    const { status, body } = await api('POST', '/api/tasks', { title: 'ا'.repeat(121) });
    assert.equal(status, 400);
    assert.ok(body.error.fields.title);
  });
});

test('TC-05 توضیحات اختیاری است و در نبود آن رشته خالی ذخیره می‌شود', async () => {
  await withApp(async ({ api }) => {
    const { status, body } = await api('POST', '/api/tasks', { title: 'خرید نان' });
    assert.equal(status, 201);
    assert.equal(body.task.description, '');
  });
});

test('TC-06 توضیحات ۱۰۰۰ کاراکتری پذیرفته می‌شود (BVA - مرز بالا)', async () => {
  await withApp(async ({ api }) => {
    const { status, body } = await api('POST', '/api/tasks', {
      title: 'توضیح بلند',
      description: 'د'.repeat(1000),
    });
    assert.equal(status, 201);
    assert.equal(body.task.description.length, 1000);
  });
});

test('TC-07 توضیحات ۱۰۰۱ کاراکتری رد می‌شود (BVA - مرز بالا به‌علاوه یک)', async () => {
  await withApp(async ({ api }) => {
    const { status, body } = await api('POST', '/api/tasks', {
      title: 'توضیح بلند',
      description: 'د'.repeat(1001),
    });
    assert.equal(status, 400);
    assert.ok(body.error.fields.description);
  });
});

test('TC-08 عنوان غیرمتنی رد می‌شود (Equivalence Partitioning - نوع نامعتبر)', async () => {
  await withApp(async ({ api }) => {
    for (const title of [42, true, ['عنوان'], { text: 'عنوان' }]) {
      const { status, body } = await api('POST', '/api/tasks', { title });
      assert.equal(status, 400);
      assert.ok(body.error.fields.title);
    }
  });
});

test('TC-09 عنوان فقط شامل کاراکتر نامرئی رد می‌شود (خطای DEF-02)', async () => {
  await withApp(async ({ api }) => {
    for (const title of ['\u200B\u200B', '\uFEFF', '\u200B \u2060', '\u200F\u200E']) {
      const { status, body } = await api('POST', '/api/tasks', { title });
      assert.equal(status, 400, `عنوان نامرئی نباید پذیرفته شود: ${JSON.stringify(title)}`);
      assert.ok(body.error.fields.title);
    }

    const { body } = await api('GET', '/api/tasks');
    assert.equal(body.count, 0);
  });
});

test('TC-10 نیم‌فاصله فارسی در عنوان حفظ می‌شود و عنوان را نامعتبر نمی‌کند', async () => {
  await withApp(async ({ api }) => {
    const title = 'می‌خواهم';
    const { status, body } = await api('POST', '/api/tasks', { title });
    assert.equal(status, 201);
    assert.equal(body.task.title, title);
  });
});

test('TC-11 فهرست وظایف همه وظایف ثبت‌شده را با تعداد درست برمی‌گرداند', async () => {
  await withApp(async ({ api }) => {
    const first = await api('POST', '/api/tasks', { title: 'اول' });
    const second = await api('POST', '/api/tasks', { title: 'دوم' });

    const { status, body } = await api('GET', '/api/tasks');
    assert.equal(status, 200);
    assert.equal(body.count, 2);
    assert.equal(body.tasks.length, 2);
    assert.deepEqual(
      new Set(body.tasks.map((task) => task.id)),
      new Set([first.body.task.id, second.body.task.id]),
    );
    assert.equal(new Set(body.tasks.map((task) => task.code)).size, 2);
  });
});

test('TC-12 فهرست خالی، آرایه خالی و شمارنده صفر برمی‌گرداند (BVA - مرز پایین)', async () => {
  await withApp(async ({ api }) => {
    const { status, body } = await api('GET', '/api/tasks');
    assert.equal(status, 200);
    assert.deepEqual(body.tasks, []);
    assert.equal(body.count, 0);
  });
});

test('TC-13 ویرایش عنوان و توضیحات در پایگاه داده ذخیره می‌شود', async () => {
  await withApp(async ({ api }) => {
    const created = await api('POST', '/api/tasks', { title: 'عنوان قدیمی' });
    const id = created.body.task.id;

    const updated = await api('PUT', `/api/tasks/${id}`, {
      title: 'عنوان جدید',
      description: 'توضیح جدید',
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.task.title, 'عنوان جدید');
    assert.equal(updated.body.task.status, 'todo');

    const fetched = await api('GET', `/api/tasks/${id}`);
    assert.equal(fetched.body.task.description, 'توضیح جدید');
  });
});

test('TC-14 ویرایش با عنوان خالی رد می‌شود و داده قبلی دست‌نخورده می‌ماند', async () => {
  await withApp(async ({ api }) => {
    const created = await api('POST', '/api/tasks', {
      title: 'عنوان پایدار',
      description: 'توضیح پایدار',
    });
    const id = created.body.task.id;

    const rejected = await api('PUT', `/api/tasks/${id}`, { title: '   ', description: 'تغییر' });
    assert.equal(rejected.status, 400);

    const fetched = await api('GET', `/api/tasks/${id}`);
    assert.equal(fetched.body.task.title, 'عنوان پایدار');
    assert.equal(fetched.body.task.description, 'توضیح پایدار');
  });
});

test('TC-15 ویرایش وظیفه ناموجود خطای ۴۰۴ برمی‌گرداند', async () => {
  await withApp(async ({ api }) => {
    const { status, body } = await api('PUT', '/api/tasks/999999', { title: 'هرچیز' });
    assert.equal(status, 404);
    assert.equal(body.error.code, 'TASK_NOT_FOUND');
  });
});

test('TC-16 تغییر وضعیت از انجام‌نشده به انجام‌شده و برگشت کار می‌کند', async () => {
  await withApp(async ({ api }) => {
    const created = await api('POST', '/api/tasks', { title: 'وضعیت‌پذیر' });
    const id = created.body.task.id;

    const done = await api('PATCH', `/api/tasks/${id}/status`, { status: 'done' });
    assert.equal(done.status, 200);
    assert.equal(done.body.task.status, 'done');

    const todo = await api('PATCH', `/api/tasks/${id}/status`, { status: 'todo' });
    assert.equal(todo.status, 200);
    assert.equal(todo.body.task.status, 'todo');
  });
});

test('TC-17 وضعیت خارج از دو مقدار مجاز رد می‌شود (Equivalence Partitioning)', async () => {
  await withApp(async ({ api }) => {
    const created = await api('POST', '/api/tasks', { title: 'وضعیت نامعتبر' });
    const id = created.body.task.id;

    for (const status of ['in-progress', 'DONE', 'done ', '', null, 1, undefined]) {
      const { status: httpStatus, body } = await api('PATCH', `/api/tasks/${id}/status`, {
        status,
      });
      assert.equal(httpStatus, 400, `وضعیت ${JSON.stringify(status)} نباید پذیرفته شود`);
      assert.ok(body.error.fields.status);
    }

    const fetched = await api('GET', `/api/tasks/${id}`);
    assert.equal(fetched.body.task.status, 'todo');
  });
});

test('TC-18 تغییر وضعیت وظیفه ناموجود خطای ۴۰۴ برمی‌گرداند', async () => {
  await withApp(async ({ api }) => {
    const { status } = await api('PATCH', '/api/tasks/999999/status', { status: 'done' });
    assert.equal(status, 404);
  });
});

test('TC-19 حذف وظیفه آن را از فهرست و پایگاه داده پاک می‌کند', async () => {
  await withApp(async ({ api }) => {
    const created = await api('POST', '/api/tasks', { title: 'قابل حذف' });
    const id = created.body.task.id;

    const deleted = await api('DELETE', `/api/tasks/${id}`);
    assert.equal(deleted.status, 204);
    assert.equal(deleted.body, null);

    const fetched = await api('GET', `/api/tasks/${id}`);
    assert.equal(fetched.status, 404);

    const list = await api('GET', '/api/tasks');
    assert.equal(list.body.count, 0);
  });
});

test('TC-20 حذف دوباره وظیفه خطای ۴۰۴ می‌دهد', async () => {
  await withApp(async ({ api }) => {
    const created = await api('POST', '/api/tasks', { title: 'یک‌بار حذف' });
    const id = created.body.task.id;

    assert.equal((await api('DELETE', `/api/tasks/${id}`)).status, 204);
    assert.equal((await api('DELETE', `/api/tasks/${id}`)).status, 404);
  });
});

test('TC-21 شناسه نامعتبر در مسیر خطای ۴۰۴ می‌دهد (Equivalence Partitioning)', async () => {
  await withApp(async ({ api }) => {
    const created = await api('POST', '/api/tasks', { title: 'شناسه' });
    const id = created.body.task.id;

    for (const rawId of ['abc', '0', '-1', '1.5', '1e3', '0x10', '%201%20', '+1', '0001']) {
      const { status } = await api('GET', `/api/tasks/${rawId}`);
      assert.equal(status, 404, `شناسه ${rawId} نباید معتبر باشد`);
    }

    // شناسه درست با فاصله فرستاده نشود، ولی شناسه معتبر باید کار کند
    assert.equal((await api('GET', `/api/tasks/${id}`)).status, 200);
  });
});

test('TC-22 بدنه JSON نامعتبر خطای ۴۰۰ با کد INVALID_JSON می‌دهد', async () => {
  await withApp(async ({ baseUrl }) => {
    const response = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"title": "ناقص"',
    });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error.code, 'INVALID_JSON');
  });
});

test('TC-23 بدنه بزرگ‌تر از ۱۶ کیلوبایت خطای ۴۱۳ می‌دهد (خطای DEF-01)', async () => {
  await withApp(async ({ baseUrl }) => {
    const response = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'x'.repeat(40000) }),
    });
    const body = await response.json();

    assert.equal(response.status, 413);
    assert.equal(body.error.code, 'PAYLOAD_TOO_LARGE');
  });
});

test('TC-24 مسیر API ناموجود خطای ۴۰۴ با قالب JSON یکسان می‌دهد', async () => {
  await withApp(async ({ api }) => {
    for (const url of ['/api/nope', '/api/tasks/1/comments']) {
      const { status, body } = await api('GET', url);
      assert.equal(status, 404);
      assert.equal(body.error.code, 'NOT_FOUND');
    }
  });
});

test('TC-25 پاسخ‌ها هدرهای امنیتی پایه و نبود هدر نسخه سرور را دارند', async () => {
  await withApp(async ({ api, baseUrl }) => {
    const page = await fetch(`${baseUrl}/`);
    assert.equal(page.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(page.headers.get('x-frame-options'), 'DENY');
    assert.equal(page.headers.get('referrer-policy'), 'no-referrer');
    assert.equal(page.headers.get('x-powered-by'), null);

    const health = await api('GET', '/api/health');
    assert.equal(health.headers.get('cache-control'), 'no-store');
  });
});

test('TC-26 داده‌ها پس از بستن و باز کردن دوباره پایگاه داده باقی می‌مانند', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-phase2-'));

  try {
    const file = path.join(directory, 'tasks.db');

    const firstDb = openDatabase(file);
    const firstStore = createTaskStore(firstDb);
    const created = firstStore.create({ title: 'وظیفه ماندگار', description: 'توضیح ماندگار' });
    firstStore.setStatus(created.id, 'done');
    firstDb.close();

    const secondDb = openDatabase(file);
    const secondStore = createTaskStore(secondDb);
    const restored = secondStore.list();

    assert.equal(restored.length, 1);
    assert.equal(restored[0].id, created.id);
    assert.equal(restored[0].title, 'وظیفه ماندگار');
    assert.equal(restored[0].description, 'توضیح ماندگار');
    assert.equal(restored[0].status, 'done');
    secondDb.close();
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('TC-27 مسیر ناموجود غیر API صفحه ۴۰۴ فارسی برمی‌گرداند (خطای DEF-03)', async () => {
  await withApp(async ({ baseUrl }) => {
    for (const url of ['/nope', '/tasks/123/edit']) {
      const response = await fetch(`${baseUrl}${url}`);
      const html = await response.text();

      assert.equal(response.status, 404, `مسیر ${url} باید ۴۰۴ بدهد`);
      assert.match(response.headers.get('content-type'), /text\/html/);
      assert.match(html, /<html lang="fa" dir="rtl">/);
      assert.match(html, /صفحه پیدا نشد/);
      assert.match(html, /بازگشت به وظیفه‌یار/);
      assert.match(html, /href="\/"/);
      assert.doesNotMatch(html, /Cannot GET/);
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    }
  });
});
