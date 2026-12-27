# راهنمای کامل پروژه «وظیفه‌یار»

راهنمای صفر تا صد پروژه درس مهندسی نرم‌افزار — توضیح ساختار، همه فایل‌ها، خط‌به‌خط کدها، آزمون‌ها و مستندات

پروژه: برنامه مدیریت وظایف (Todo App) — توسعه‌دهنده: حنانه اکبری

<!--TOC-->

## ۰. مرور کلی

«وظیفه‌یار» یک برنامه وب فارسی و راست‌به‌چپ برای مدیریت وظایف روزمره است. کاربر می‌تواند وظیفه ثبت کند، فهرست را ببیند، عنوان و توضیحات را ویرایش کند، وضعیت انجام‌شدن را عوض کند و وظیفه را حذف کند. همه اطلاعات در پایگاه داده SQLite ذخیره می‌شود و پس از بستن و اجرای دوباره برنامه باقی می‌ماند.

پشته فنی:

- **سرور:** Node.js و Express 5
- **پایگاه داده:** SQLite با ماژول داخلی `node:sqlite` (بدون سرور جدا و بدون کامپایل افزونه)
- **رابط کاربری:** HTML، CSS و JavaScript خالص، بدون مرحله build
- **آزمون:** `node:test` و `node:assert`

پروژه سه فاز دارد:

- **فاز اول (اسکرام، اسپرینت ۱ و ۲):** ساخت خود برنامه؛ ثبت، نمایش، ویرایش، تغییر وضعیت و حذف وظیفه.
- **فاز دوم (ارزیابی کیفیت و آزمون):** بازبینی کد، پیدا کردن خطاها، نوشتن آزمون خودکار و گزارش‌ها.
- **فاز سوم (مدیریت پیکربندی، تغییر و انتشار):** ثبت خط مبنا `v1.0.0`، درخواست تغییر CR-1، افزودن اولویت وظیفه، آزمون و انتشار نسخه `v1.1.0` با Git و GitHub.

در فاز دوم پنج خطای واقعی پیدا و اصلاح شد:

- **DEF-01:** بدنه بزرگ‌تر از ۱۶ کیلوبایت خطای ۵۰۰ می‌داد؛ باید ۴۱۳ بدهد.
- **DEF-02:** عنوان فقط شامل کاراکتر نامرئی (مثل U+200B) پذیرفته می‌شد.
- **DEF-03:** مسیر ناموجود صفحه ۴۰۴ انگلیسی پیش‌فرض اکسپرس را نشان می‌داد؛ حالا صفحه ۴۰۴ فارسی است.
- **DEF-04:** هدرهای امنیتی پایه وجود نداشت.
- **DEF-05:** شناسه‌هایی مثل `1e3` یا `0x10` به جای عدد پذیرفته می‌شدند.

جریان یک درخواست در کد:

```text
مرورگر (public/index.html + public/app.js)
   │  fetch به /api/tasks
   ▼
src/server.js  →  src/app.js  →  src/routes/tasks.js
                                      │
                                      ▼
                              src/validation.js  (بررسی ورودی)
                                      │
                                      ▼
                              src/taskStore.js   (کوئری پارامتری)
                                      │
                                      ▼
                              src/db.js          (SQLite)
```

ترتیب پیشنهادی ارایه: `src/db.js` → `src/taskStore.js` → `src/routes/tasks.js` → `src/validation.js` → `src/app.js` → `tests/api.test.js` → `tests/phase2.test.js` و در صورت نیاز `public/404.html`.

## فناوری‌ها و زبان‌های استفاده‌شده

بخش‌های اصلی پروژه با JavaScript نوشته شده‌اند. زبان‌ها و فناوری‌های دیگر فقط در بخش‌های جانبی به کار رفته‌اند. این بخش هر قسمت را کوتاه معرفی می‌کند.

### فرانت‌اند (سمت کاربر)

- **زبان:** JavaScript خالص در `public/app.js`، بدون React یا Vue و بدون مرحله build.
- **ساختار صفحه:** HTML در `public/index.html` و `public/404.html`.
- **استایل:** CSS در `public/styles.css`؛ چیدمان راست‌به‌چپ و حالت تاریک.
- **قلم:** Vazirmatn از Google Fonts.
- **ارتباط با سرور:** درخواست‌های `fetch` به نشانی `/api/tasks` و داده‌های JSON.
- **ابزار اجرا:** فقط مرورگر کاربر.

### بک‌اند (سمت سرور)

- **زبان:** JavaScript روی Node.js نسخه ۲۲٫۵ یا بالاتر، با ماژول‌های ES (`import` و `export`).
- **فریم‌ورک وب:** Express 5؛ تنها کتابخانه بیرونی پروژه.
- **ماژول‌های داخلی Node.js:** مانند `node:sqlite`، `node:fs`، `node:path` و `node:url`.
- **قالب داده:** JSON برای بدنه درخواست و پاسخ.
- **فایل‌ها:** `src/server.js`، `src/app.js`، `src/routes/tasks.js`، `src/validation.js`، `src/taskStore.js` و `src/db.js`.

### پایگاه داده

- **نوع:** SQLite؛ داده‌ها در یک فایل به نام `data/tasks.db` ذخیره می‌شود.
- **زبان:** SQL برای ساخت جدول `tasks` و کوئری‌های پارامتری.
- **دسترسی:** کلاس `DatabaseSync` از ماژول داخلی `node:sqlite`؛ بدون کتابخانه بیرونی و بدون کامپایل افزونه.
- **فایل‌ها:** اتصال و ساخت جدول در `src/db.js`؛ کوئری‌ها در `src/taskStore.js`.

### آزمون‌ها

- **زبان:** JavaScript.
- **ابزار:** اجراکننده آزمون داخلی Node.js (`node --test`) و ماژول `node:assert`.
- **فایل‌ها:** `tests/api.test.js` با ۱۴ آزمون و `tests/phase2.test.js` با ۲۷ آزمون.

### ابزارها و مستندات

- **اسکریپت‌های ساخت:** JavaScript (فایل‌های `.mjs`) در پوشه `tools/`.
- **ساخت Word:** `tools/md-to-docx.mjs`؛ فقط با ماژول‌های داخلی Node.js (`node:fs`، `node:path`، `node:zlib`) فایل `.docx` می‌سازد.
- **ساخت PDF:** `tools/md-to-pdf.mjs`؛ مارک‌داون را به HTML و CSS راست‌به‌چپ تبدیل می‌کند و با Chrome بدون رابط گرافیکی چاپ می‌گیرد.
- **ساخت زیپ:** `tools/make-submission-zip.mjs` با ماژول‌های داخلی Node.js.
- **اندازه‌گیری زمان پاسخ:** `tools/performance-probe.mjs`.
- **مستندات:** فایل‌های Markdown (`.md`) در `docs/`.

## ۱. ساختار پوشه‌ها

```text
.
├── src/
│   ├── server.js        # نقطه ورود: ساخت پایگاه داده و اجرای سرور
│   ├── app.js           # ساخت اپ Express، هدرها، فایل‌های استاتیک و هندلر خطا
│   ├── db.js            # اتصال SQLite و ایجاد جدول tasks
│   ├── taskStore.js     # لایه دسترسی به داده (کوئری‌های پارامتری)
│   ├── validation.js    # اعتبارسنجی عنوان، توضیحات، وضعیت و شناسه
│   └── routes/
│       └── tasks.js     # شش مسیر REST وظایف
├── public/
│   ├── index.html       # صفحه اصلی
│   ├── 404.html         # صفحه ۴۰۴ فارسی مسیرهای ناموجود
│   ├── styles.css       # استایل راست‌به‌چپ (۱۰۹۶ خط)
│   └── app.js           # منطق سمت کاربر (۵۲۹ خط)
├── tests/
│   ├── api.test.js      # ۱۴ آزمون دوره اول و ماندگاری داده
│   └── phase2.test.js   # ۲۷ مورد آزمون فاز دوم (TC-01 تا TC-27)
├── tools/
│   ├── md-to-docx.mjs           # تبدیل مستندات مارک‌داون به Word
│   ├── md-to-pdf.mjs            # تبدیل همین راهنما به PDF
│   ├── make-submission-zip.mjs  # ساخت زیپ تحویل
│   └── performance-probe.mjs    # اندازه‌گیری ساده زمان پاسخ
├── docs/
│   ├── product-backlog.md و فایل‌های اسکرام فاز اول
│   └── phase2/          # شش گزارش فاز دوم
├── word/                # ۱۸ فایل Word ساخته‌شده از مستندات
├── data/                # فایل پایگاه داده (خودکار ساخته می‌شود)
├── package.json
└── README.md
```

## ۲. فایل package.json

این فایل نوع پروژه، وابستگی‌ها و دستورهای اجرا را تعیین می‌کند.

```json
{
  "name": "todo-app",
  "version": "1.0.0",
  "type": "module",
  "main": "src/server.js",
  "scripts": {
    "start": "node src/server.js",
    "dev": "node --watch src/server.js",
    "test": "node --test tests/",
    "test:api": "node --test tests/api.test.js",
    "test:phase2": "node --test tests/phase2.test.js",
    "test:regression": "node --test tests/api.test.js tests/phase2.test.js",
    "docs:word": "node tools/md-to-docx.mjs",
    "docs:pdf": "node tools/md-to-pdf.mjs",
    "zip": "node tools/make-submission-zip.mjs",
    "probe": "node tools/performance-probe.mjs"
  },
  "engines": { "node": ">=22.5" },
  "dependencies": { "express": "^5.3.0" }
}
```

توضیح خط‌به‌خط:

- `"type": "module"` — پروژه از `import` و `export` استفاده می‌کند، نه `require`.
- `"main": "src/server.js"` — نقطه ورود برنامه.
- `"start"` — اجرای عادی سرور.
- `"dev"` — اجرای سرور با `--watch`؛ با هر تغییر فایل سرور خودش دوباره راه می‌افتد.
- `"test"` — اجرای هر دو فایل آزمون.
- `"test:api"` و `"test:phase2"` — هر مجموعه به تنهایی.
- `"test:regression"` — هر دو مجموعه با هم، برای آزمون رگرسیون.
- `"docs:word"` — ساخت فایل‌های Word از مستندات.
- `"docs:pdf"` — ساخت PDF از همین راهنما.
- `"zip"` — ساخت زیپ تحویل (پیش‌فرض فاز دوم؛ با `PHASE=اول` زیپ فاز اول).
- `"probe"` — اجرای ابزار اندازه‌گیری زمان پاسخ.
- `"engines"` — Node.js باید ۲۲.۵ یا بالاتر باشد، چون `node:sqlite` از این نسخه در دسترس است.
- `"dependencies"` — تنها وابستگی بیرونی `express` است.

## ۳. فایل src/db.js — اتصال پایگاه داده

این فایل پایگاه داده SQLite را باز می‌کند و جدول `tasks` را می‌سازد.

```js
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export const DEFAULT_DB_PATH = path.join(process.cwd(), 'data', 'tasks.db');

export function openDatabase(filePath = process.env.DB_PATH || DEFAULT_DB_PATH) {
  if (filePath !== ':memory:') {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
  }

  const db = new DatabaseSync(filePath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      title       TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      status      TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'done')),
      created_at  TEXT NOT NULL,
      updated_at  TEXT NOT NULL
    );
  `);

  return db;
}
```

توضیح خط‌به‌خط:

- `import fs` و `import path` — کار با فایل و مسیر.
- `import { DatabaseSync } from 'node:sqlite'` — پایگاه داده داخلی Node؛ نیازی به نصب بسته بیرونی نیست.
- `DEFAULT_DB_PATH` — مسیر پیش‌فرض `data/tasks.db` داخل پوشه جاری.
- `openDatabase(filePath = ...)` — اگر `DB_PATH` تنظیم شده باشد از آن استفاده می‌کند، وگرنه مسیر پیش‌فرض. مقدار `:memory:` برای آزمون‌ها است تا پایگاه داده موقت و در حافظه باشد.
- `if (filePath !== ':memory:') fs.mkdirSync(...)` — پوشه `data/` را در صورت نبود می‌سازد. برای حافظه موقت پوشه لازم نیست.
- `new DatabaseSync(filePath)` — باز کردن پایگاه داده.
- `PRAGMA journal_mode = WAL` — حالت نوشتن هم‌زمان و مقاوم‌تر در برابر قطع برق.
- `PRAGMA foreign_keys = ON` — فعال کردن کلید خارجی (برای آینده).
- `CREATE TABLE IF NOT EXISTS tasks` — جدول وظایف:
  - `id INTEGER PRIMARY KEY AUTOINCREMENT` — شناسه یکتا و افزایشی.
  - `title TEXT NOT NULL` — عنوان، اجباری.
  - `description TEXT NOT NULL DEFAULT ''` — توضیحات، پیش‌فرض رشته خالی.
  - `status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'done'))` — فقط دو وضعیت مجاز؛ خود پایگاه داده هم جلوی مقدار دیگر را می‌گیرد.
  - `created_at` و `updated_at` — زمان ایجاد و آخرین ویرایش به شکل متن ISO.
- `return db` — اتصال باز را برمی‌گرداند.

## ۴. فایل src/taskStore.js — لایه دسترسی به داده

این فایل تنها جایی است که با جدول `tasks` کار می‌کند. همه کوئری‌ها پارامتری هستند تا تزریق SQL ممکن نباشد.

```js
export function formatTaskCode(id) {
  return `TSK-${String(id).padStart(4, '0')}`;
}

export function createTaskStore(db) {
  const selectColumns = 'id, title, description, status, created_at, updated_at';

  const statements = {
    list: db.prepare(
      `SELECT ${selectColumns} FROM tasks ORDER BY created_at DESC, id DESC`,
    ),
    getById: db.prepare(`SELECT ${selectColumns} FROM tasks WHERE id = ?`),
    insert: db.prepare(
      `INSERT INTO tasks (title, description, status, created_at, updated_at)
       VALUES (?, ?, 'todo', ?, ?)`,
    ),
    update: db.prepare(
      `UPDATE tasks SET title = ?, description = ?, updated_at = ? WHERE id = ?`,
    ),
    updateStatus: db.prepare(
      `UPDATE tasks SET status = ?, updated_at = ? WHERE id = ?`,
    ),
    remove: db.prepare('DELETE FROM tasks WHERE id = ?'),
  };
  // ...
}
```

توضیح خط‌به‌خط:

- `formatTaskCode(id)` — از شناسه عددی، کد خوانا می‌سازد: `1` به `TSK-0001`. چون `id` کلید اصلی یکتاست، کد هم یکتاست.
- `createTaskStore(db)` — یک شیء store روی اتصال مشخص می‌سازد.
- `selectColumns` — فهرست ستون‌ها یک بار نوشته می‌شود تا در همه کوئری‌ها یکسان باشد.
- `statements` — کوئری‌ها یک بار `prepare` می‌شوند و در هر فراخوانی دوباره اجرا می‌شوند؛ سریع‌تر و امن‌تر.
- `list` — همه وظایف، جدیدترین اول (`created_at DESC, id DESC`).
- `getById` — یک وظیفه با شناسه.
- `insert` — درج وظیفه جدید؛ وضعیت همیشه `'todo'` است.
- `update` — تغییر عنوان، توضیحات و زمان ویرایش. وضعیت دست نمی‌خورد.
- `updateStatus` — تغییر وضعیت و زمان ویرایش.
- `remove` — حذف با شناسه.

ادامه فایل:

```js
  const now = () => new Date().toISOString();
  const toTask = (row) =>
    row
      ? {
          id: Number(row.id),
          code: formatTaskCode(Number(row.id)),
          title: row.title,
          description: row.description,
          status: row.status,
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
    create({ title, description }) {
      const timestamp = now();
      const result = statements.insert.run(title, description, timestamp, timestamp);
      return this.get(Number(result.lastInsertRowid));
    },
    update(id, { title, description }) {
      statements.update.run(title, description, now(), id);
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
```

توضیح:

- `now()` — زمان فعلی به شکل ISO، مثلاً `2026-11-27T20:27:55.200Z`.
- `toTask(row)` — نام ستون‌های پایگاه داده (`created_at`) را به نام‌های API (`createdAt`) تبدیل می‌کند و `code` را اضافه می‌کند. اگر ردیف نباشد `null` برمی‌گرداند.
- `list()` — همه ردیف‌ها را با `toTask` تبدیل می‌کند.
- `get(id)` — یک وظیفه یا `null`.
- `create(...)` — زمان را یک بار می‌گیرد (پس `createdAt` و `updatedAt` اولیه برابرند)، درج می‌کند و ردیف ساخته‌شده را برمی‌گرداند.
- `update(id, ...)` — ویرایش می‌کند و نسخه تازه را برمی‌گرداند.
- `setStatus(id, status)` — وضعیت را عوض می‌کند و نسخه تازه را برمی‌گرداند.
- `remove(id)` — اگر ردیفی حذف شده باشد `true`، وگرنه `false`؛ مسیر حذف با همین مقدار ۴۰۴ را تشخیص می‌دهد.

## ۵. فایل src/validation.js — اعتبارسنجی ورودی

این فایل ورودی‌های کاربر را پیش از رسیدن به پایگاه داده بررسی می‌کند.

```js
export const TITLE_MAX_LENGTH = 120;
export const DESCRIPTION_MAX_LENGTH = 1000;
export const TASK_STATUSES = ['todo', 'done'];

export class ValidationError extends Error {
  constructor(fields) {
    super('داده‌های ورودی معتبر نیستند.');
    this.name = 'ValidationError';
    this.statusCode = 400;
    this.code = 'VALIDATION_ERROR';
    this.fields = fields;
  }
}

const INVISIBLE_CHARS = /[\u200B\u200E\u200F\u2060\uFEFF]/g;

function normalizeText(value) {
  if (typeof value !== 'string') return value;
  return value
    .replace(/\r\n/g, '\n')
    .replace(INVISIBLE_CHARS, '')
    .replace(/\u00A0/g, ' ')
    .trim();
}
```

توضیح خط‌به‌خط:

- سه ثابت طول عنوان (۱۲۰)، طول توضیحات (۱۰۰۰) و وضعیت‌های مجاز.
- `ValidationError` — کلاس خطای اختصاصی. `statusCode = 400` و `code = 'VALIDATION_ERROR'` و `fields` جزئیات هر فیلد را دارد. هندلر خطا در `app.js` همین ویژگی‌ها را می‌خواند.
- `INVISIBLE_CHARS` — کاراکترهای نامرئی که متن را خالی‌نما می‌کنند: فاصله بدون‌عرض (U+200B)، نشانه‌های جهت (U+200E، U+200F)، اتصال‌دهنده واژه (U+2060) و BOM (U+FEFF). نیم‌فاصله فارسی (U+200C) عمداً در این فهرست نیست، چون در فارسی معنا دارد. این همان اصلاح DEF-02 است.
- `normalizeText` — اگر رشته نباشد دست‌نخورده برمی‌گرداند (تا بعداً «باید متن باشد» تشخیص داده شود). اگر رشته باشد: `\r\n` را به `\n` تبدیل می‌کند، کاراکترهای نامرئی را حذف می‌کند، فاصله نشکن (U+00A0) را به فاصله معمولی تبدیل می‌کند و دو سر متن را `trim` می‌کند.

اعتبارسنجی عنوان و توضیحات:

```js
export function validateTaskInput(payload) {
  const fields = {};
  const body = payload && typeof payload === 'object' ? payload : {};

  const title = normalizeText(body.title);
  if (title === undefined || title === null || title === '') {
    fields.title = 'عنوان وظیفه الزامی است و نمی‌تواند خالی باشد.';
  } else if (typeof title !== 'string') {
    fields.title = 'عنوان وظیفه باید متن باشد.';
  } else if (title.length > TITLE_MAX_LENGTH) {
    fields.title = `عنوان وظیفه نمی‌تواند بیش از ${TITLE_MAX_LENGTH} کاراکتر باشد.`;
  }

  let description = normalizeText(body.description);
  if (description === undefined || description === null) {
    description = '';
  } else if (typeof description !== 'string') {
    fields.description = 'توضیحات وظیفه باید متن باشد.';
  } else if (description.length > DESCRIPTION_MAX_LENGTH) {
    fields.description = `توضیحات وظیفه نمی‌تواند بیش از ${DESCRIPTION_MAX_LENGTH} کاراکتر باشد.`;
  }

  if (Object.keys(fields).length > 0) {
    throw new ValidationError(fields);
  }

  return { title, description };
}
```

توضیح:

- `fields` — خطای هر فیلد جدا نگه داشته می‌شود تا کاربر همه خطاها را با هم ببیند.
- `body` — اگر بدنه شیء نباشد، شیء خالی در نظر گرفته می‌شود تا کد خطا ندهد.
- عنوان: خالی یا فقط فاصله (چون `trim` شده) رد می‌شود؛ غیرمتنی رد می‌شود؛ بیش از ۱۲۰ کاراکتر رد می‌شود.
- توضیحات: اگر نبود یا `null` بود رشته خالی می‌شود؛ غیرمتنی یا بیش از ۱۰۰۰ کاراکتر رد می‌شود.
- اگر خطایی باشد `ValidationError` با `fields` پرتاب می‌شود؛ وگرنه متن‌های پاک‌شده برمی‌گردند.

اعتبارسنجی وضعیت و شناسه:

```js
export function validateStatus(value) {
  if (!TASK_STATUSES.includes(value)) {
    throw new ValidationError({
      status: `وضعیت وظیفه باید یکی از مقادیر ${TASK_STATUSES.join(' یا ')} باشد.`,
    });
  }
  return value;
}

export function parseTaskId(rawId) {
  if (typeof rawId !== 'string' || !/^[1-9]\d{0,15}$/.test(rawId)) {
    return null;
  }
  const id = Number(rawId);
  return Number.isSafeInteger(id) ? id : null;
}
```

توضیح:

- `validateStatus` — فقط `todo` یا `done` را می‌پذیرد؛ هر چیز دیگر (حروف بزرگ، فاصله اضافه، خالی، `null`) خطای ۴۰۰ با پیام فارسی می‌دهد.
- `parseTaskId` — شناسه فقط باید رشته‌ای از رقم‌ها باشد که با ۱ تا ۹ شروع شود و حداکثر ۱۶ رقم داشته باشد. پس `0`، `-1`، `1.5`، `1e3`، `0x10`، `+1`، `0001` و ` 1 ` رد می‌شوند (اصلاح DEF-05). در پایان `Number.isSafeInteger` جلوی عدد خیلی بزرگ را می‌گیرد. خروجی `null` یعنی نامعتبر.

## ۶. فایل src/routes/tasks.js — مسیرهای REST

این فایل شش مسیر وظایف را روی یک `Router` اکسپرس تعریف می‌کند.

```js
function notFound(res) {
  return res.status(404).json({
    error: {
      code: 'TASK_NOT_FOUND',
      message: 'وظیفه‌ای با این شناسه یافت نشد.',
    },
  });
}

export function createTasksRouter(store) {
  const router = Router();

  router.get('/', (req, res) => {
    const tasks = store.list();
    res.json({ tasks, count: tasks.length });
  });

  router.post('/', (req, res, next) => {
    try {
      const input = validateTaskInput(req.body);
      const task = store.create(input);
      res.status(201).json({ task });
    } catch (error) {
      next(error);
    }
  });
  // ...
}
```

توضیح خط‌به‌خط:

- `notFound(res)` — پاسخ ۴۰۴ با کد `TASK_NOT_FOUND` و پیام فارسی؛ در چهار مسیر استفاده می‌شود تا شکل پاسخ یکی باشد.
- `createTasksRouter(store)` — یک Router می‌سازد و store را از بیرون می‌گیرد (تزریق وابستگی) تا در آزمون‌ها بتوان store حافظه‌ای داد.
- `GET /` — فهرست وظایف با `count`.
- `POST /` — ورودی را با `validateTaskInput` بررسی می‌کند، می‌سازد و کد ۲۰۱ با `{ task }` برمی‌گرداند. خطا با `next(error)` به هندلر مرکزی می‌رود.

چهار مسیر دیگر:

```js
  router.get('/:id', (req, res) => {
    const id = parseTaskId(req.params.id);
    if (id === null) return notFound(res);

    const task = store.get(id);
    if (!task) return notFound(res);
    res.json({ task });
  });

  router.put('/:id', (req, res, next) => {
    try {
      const id = parseTaskId(req.params.id);
      if (id === null || !store.get(id)) return notFound(res);

      const input = validateTaskInput(req.body);
      const task = store.update(id, input);
      res.json({ task });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/:id/status', (req, res, next) => {
    try {
      const id = parseTaskId(req.params.id);
      if (id === null || !store.get(id)) return notFound(res);

      const status = validateStatus(req.body?.status);
      const task = store.setStatus(id, status);
      res.json({ task });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/:id', (req, res) => {
    const id = parseTaskId(req.params.id);
    if (id === null || !store.remove(id)) return notFound(res);
    res.status(204).end();
  });
```

توضیح:

- `GET /:id` — اول شناسه را بررسی می‌کند؛ اگر نامعتبر یا ناموجود بود ۴۰۴.
- `PUT /:id` — اول وجود وظیفه را بررسی می‌کند، بعد ورودی را اعتبارسنجی می‌کند. ترتیب مهم است: اگر وظیفه نباشد ۴۰۴، نه ۴۰۰؛ و اگر ورودی بد باشد داده قبلی دست‌نخورده می‌ماند.
- `PATCH /:id/status` — وجود وظیفه، سپس `validateStatus` روی `req.body?.status` (اگر بدنه نبود هم خطای ۴۰۰ می‌دهد).
- `DELETE /:id` — اگر شناسه نامعتبر باشد یا `remove` چیزی حذف نکند ۴۰۴؛ وگرنه ۲۰۴ بدون بدنه.
- `next(error)` — خطاها را به هندلر مرکزی در `app.js` می‌سپارد.
- خط آخر فایل `ValidationError` را دوباره export می‌کند.

## ۷. فایل src/app.js — ساخت اپلیکیشن و میان‌افزارها

این فایل اپلیکیشن Express را می‌سازد: هدرهای امنیتی، محدودیت حجم، مسیرها، فایل‌های استاتیک و هندلر خطا.

```js
export function createApp(store) {
  const app = express();

  app.disable('x-powered-by');

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  app.use(express.json({ limit: '16kb' }));

  app.use('/api', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.use('/api/tasks', createTasksRouter(store));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api', (req, res) => {
    res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'این مسیر API وجود ندارد.' },
    });
  });

  app.use(express.static(PUBLIC_DIR));

  app.use((req, res) => {
    res.status(404).sendFile(path.join(PUBLIC_DIR, '404.html'));
  });
  // ... هندلر خطا
```

توضیح خط‌به‌خط:

- `__dirname` — مسیر پوشه `src` (در پروژه ماژولار `__dirname` آماده نیست، پس از `fileURLToPath` استفاده شده).
- `PUBLIC_DIR` — مسیر پوشه `public`.
- `createApp(store)` — به جای اجرای سرور، فقط اپ را می‌سازد؛ برای همین آزمون‌ها می‌توانند آن را روی پورت موقت اجرا کنند.
- `app.disable('x-powered-by')` — حذف هدر نسخه Express (بخشی از DEF-04).
- میان‌افزار هدرها — روی همه پاسخ‌ها: `nosniff` (حدس نوع فایل توسط مرورگر ممنوع)، `DENY` (نمایش صفحه در قاب دیگران ممنوع)، `no-referrer` (فرستادن نشانی صفحه به سایت دیگر ممنوع).
- `express.json({ limit: '16kb' })` — بدنه JSON را تا ۱۶ کیلوبایت می‌خواند؛ بیشتر از آن خطای ۴۱۳ می‌دهد.
- میان‌افزار `/api` — `Cache-Control: no-store` تا پاسخ‌های API در مرورگر یا پراکسی ذخیره نشوند.
- `app.use('/api/tasks', ...)` — مسیرهای وظایف.
- `GET /api/health` — پاسخ سلامت `{ status: 'ok' }`.
- `app.use('/api', ...)` — هر مسیر API ناموجود پاسخ JSON ۴۰۴ با کد `NOT_FOUND` می‌گیرد.
- `express.static(PUBLIC_DIR)` — سرو کردن `index.html`، `app.js`، `styles.css` و `404.html`.
- آخرین میان‌افزار — هر مسیر ناموجود غیر API صفحه `public/404.html` را با کد ۴۰۴ می‌فرستد (اصلاح DEF-03).

هندلر خطا:

```js
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);

    if (error instanceof SyntaxError && 'body' in error) {
      return res.status(400).json({
        error: { code: 'INVALID_JSON', message: 'بدنه درخواست JSON معتبر نیست.' },
      });
    }

    if (error.type === 'entity.too.large') {
      return res.status(413).json({
        error: { code: 'PAYLOAD_TOO_LARGE', message: 'حجم بدنه درخواست بیش از حد مجاز است.' },
      });
    }

    if (error.type === 'charset.unsupported' || error.type === 'encoding.unsupported') {
      return res.status(415).json({
        error: {
          code: 'UNSUPPORTED_MEDIA_TYPE',
          message: 'نوع محتوا یا کدگذاری درخواست پشتیبانی نمی‌شود.',
        },
      });
    }

    if (error.statusCode === 400 && error.fields) {
      return res.status(400).json({
        error: { code: error.code, message: error.message, fields: error.fields },
      });
    }

    if (error.status >= 400 && error.status < 500) {
      return res.status(error.status).json({
        error: { code: 'BAD_REQUEST', message: 'درخواست ارسال‌شده معتبر نیست.' },
      });
    }

    console.error('[server] خطای پیش‌بینی‌نشده:', error);
    return res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: 'خطای داخلی سرور رخ داد.' },
    });
  });
```

توضیح خط‌به‌خط:

- امضای چهارآرگومانی `(error, req, res, next)` — Express این میان‌افزار را فقط به عنوان هندلر خطا می‌شناسد.
- `headersSent` — اگر پاسخ شروع شده باشد، کار به هندلر پیش‌فرض سپرده می‌شود.
- `SyntaxError && 'body' in error` — بدنه JSON ناقص؛ پاسخ ۴۰۰ با کد `INVALID_JSON`.
- `entity.too.large` — بدنه بزرگ‌تر از ۱۶ کیلوبایت؛ پاسخ ۴۱۳ با کد `PAYLOAD_TOO_LARGE`. این اصلاح DEF-01 است (قبلاً به ۵۰۰ تبدیل می‌شد).
- `charset.unsupported` و `encoding.unsupported` — پاسخ ۴۱۵.
- `statusCode === 400 && fields` — خطای اعتبارسنجی؛ همان `code`، `message` و `fields` برگردانده می‌شود.
- هر خطای ۴xx دیگر بدنه درخواست — همان کد وضعیت با کد `BAD_REQUEST` نگه داشته می‌شود، نه ۵۰۰.
- هر چیز دیگر — لاگ در کنسول و پاسخ ۵۰۰ با کد `INTERNAL_ERROR`.

## ۸. فایل src/server.js — نقطه ورود

این فایل قطعه‌ها را به هم وصل می‌کند و سرور را اجرا می‌کند.

```js
import { openDatabase } from './db.js';
import { createTaskStore } from './taskStore.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';

const db = openDatabase();
const store = createTaskStore(db);
const app = createApp(store);

const server = app.listen(PORT, HOST, () => {
  console.log('✅ سرور آماده است و در حال اجراست');
  console.log(`   پایگاه داده: ${process.env.DB_PATH || 'data/tasks.db'}`);
});

function shutdown(signal) {
  console.log(`\n[server] دریافت ${signal} - در حال بستن سرور...`);
  server.close(() => {
    try {
      db.close();
    } catch {
      /* پایگاه داده از قبل بسته شده است */
    }
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
```

توضیح:

- `PORT` و `HOST` — از متغیرهای محیطی خوانده می‌شوند؛ پیش‌فرض `3000` و `127.0.0.1`.
- سه خط ساخت — پایگاه داده باز، store ساخته و اپ ساخته می‌شود.
- `app.listen` — سرور روی پورت و آدرس مشخص اجرا می‌شود و پیام آماده‌بودن چاپ می‌شود.
- `shutdown` — با Ctrl+C (سیگنال SIGINT) یا SIGTERM، اول سرور بسته می‌شود، بعد پایگاه داده، و برنامه با کد ۰ خارج می‌شود. بستن تمیز پایگاه داده از خرابی فایل جلوگیری می‌کند.

## ۹. فایل public/index.html — صفحه اصلی

صفحه اصلی رابط کاربری، راست‌به‌چپ و فارسی است. بخش‌های آن:

- **`<head>`** — `lang="fa" dir="rtl"`، فونت Vazirmatn از Google Fonts، و `styles.css`.
- **پس‌زمینه (`.backdrop`)** — دو هاله رنگی بنفش و سبز و شبکه ظریف؛ فقط تزئینی است.
- **سربرگ (`.masthead`)** — نشان، نام «وظیفه‌یار» و ساعت زنده با شناسه‌های `clock-date` و `clock-time`.
- **بخش معرفی (`.hero`)** — عنوان بزرگ و توضیح کوتاه برنامه.
- **پنل «وظیفه تازه»** — فرم `add-form` با ورودی عنوان (`title`، حداکثر ۱۲۰)، توضیحات (`description`، حداکثر ۱۰۰۰) با شمارنده `desc-counter`، خطای هر فیلد (`title-error`، `description-error`)، دکمه ثبت `submit-btn` و راهنمای Ctrl+Enter. فرم `novalidate` است تا اعتبارسنجی با کد خودمان انجام شود.
- **پنل «پیشرفت»** — حلقه SVG درصد انجام‌شده (`progress-ring`، `progress-percent`) و فهرست آمار `stats`.
- **تخته وظایف (`.board`)** — شمارنده `task-count`، دکمه بازخوانی `refresh-btn`، حالت خالی `empty-state` و فهرست `task-list` که با JavaScript پر می‌شود.
- **اعلان (`toast`)** — پیام کوتاه موفقیت یا خطا.
- **اسکریپت** — `<script type="module" src="/app.js"></script>`.

نکته: فیلدهای `maxlength` در HTML فقط کمک به کاربر است؛ مرجع نهایی اعتبارسنجی سرور است.

## ۱۰. فایل public/app.js — منطق سمت کاربر

این فایل ۵۲۹ خط دارد و همه کارهای صفحه را انجام می‌دهد: گرفتن داده از API، نمایش فهرست، افزودن، ویرایش درجا، تغییر وضعیت، حذف، ساعت و اعلان.

بخش اول: شناسه عناصر صفحه و ثابت‌ها:

```js
const els = {
  addForm: document.getElementById('add-form'),
  title: document.getElementById('title'),
  description: document.getElementById('description'),
  submitBtn: document.getElementById('submit-btn'),
  taskList: document.getElementById('task-list'),
  emptyState: document.getElementById('empty-state'),
  stats: document.getElementById('stats'),
  refreshBtn: document.getElementById('refresh-btn'),
  toast: document.getElementById('toast'),
  titleError: document.getElementById('title-error'),
  descriptionError: document.getElementById('description-error'),
  descCounter: document.getElementById('desc-counter'),
  taskCount: document.getElementById('task-count'),
  clockDate: document.getElementById('clock-date'),
  clockTime: document.getElementById('clock-time'),
  progressRing: document.getElementById('progress-ring'),
  progressPercent: document.getElementById('progress-percent'),
};

const STATUS_LABELS = { todo: 'انجام‌نشده', done: 'انجام‌شده' };
const DESCRIPTION_MAX = 1000;
const RING_RADIUS = 54;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

let tasks = [];
let editingId = null;
let toastTimer;
```

توضیح:

- `els` — همه عناصر صفحه یک بار پیدا و ذخیره می‌شوند تا در هر بار استفاده دوباره جست‌وجو نشوند.
- `STATUS_LABELS` — متن فارسی دو وضعیت.
- `DESCRIPTION_MAX` — سقف توضیحات برای شمارنده.
- `RING_RADIUS` و `RING_CIRCUMFERENCE` — شعاع حلقه پیشرفت و محیط آن (`2πr`) برای محاسبه طول کمان.
- `tasks` — فهرست وظایف در حافظه صفحه.
- `editingId` — شناسه وظیفه‌ای که در حال ویرایش است، یا `null`.
- `toastTimer` — زمان‌سنج مخفی‌کردن اعلان.

توابع کمکی:

```js
async function request(url, options = {}) {
  const init = { ...options, headers: {} };
  if (options.body) {
    init.headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(url, init);
  if (response.status === 204) return null;

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data?.error?.message || 'خطا در ارتباط با سرور');
    error.code = data?.error?.code;
    error.fields = data?.error?.fields || {};
    throw error;
  }
  return data;
}

function showToast(message, type = 'success') {
  clearTimeout(toastTimer);
  els.toast.textContent = message;
  els.toast.className = `toast toast--${type}`;
  els.toast.hidden = false;
  toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, 3200);
}
```

توضیح:

- `request(url, options)` — پوشش `fetch`. اگر بدنه باشد هدر `Content-Type: application/json` می‌گذارد. پاسخ ۲۰۴ (حذف) بدنه ندارد و `null` برمی‌گردد. پاسخ ناموفق به `Error` با `message`، `code` و `fields` از پاسخ سرور تبدیل و پرتاب می‌شود.
- `showToast` — پیام را نشان می‌دهد، کلاس نوع (`success` یا `error`) را می‌گذارد و بعد از ۳٫۲ ثانیه پنهان می‌کند. اگر پیام جدید بیاید زمان‌سنج قبلی لغو می‌شود.

تاریخ، ساعت و کد وظیفه:

```js
function formatDate(isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

function taskCode(task) {
  return task.code || `TSK-${String(task.id).padStart(4, '0')}`;
}
```

توضیح:

- `formatDate` — تاریخ ISO را به تاریخ و ساعت فارسی شمسی تبدیل می‌کند؛ اگر تاریخ نامعتبر باشد رشته خالی.
- `formatClock` و `startClock` — روز هفته و تاریخ را با `Intl.DateTimeFormat('fa-IR')` می‌سازند و هر ثانیه ساعت را به‌روز می‌کنند.
- `taskCode` — کد وظیفه را از پاسخ سرور می‌گیرد و اگر نبود از روی شناسه می‌سازد (پشتیبان).

ارتباط با سرور و رندر:

```js
async function loadTasks({ silent = false, animate = false } = {}) {
  try {
    const data = await request('/api/tasks');
    tasks = data.tasks;
    render({ animate });
  } catch (error) {
    if (!silent) showToast(error.message, 'error');
  }
}

function render({ animate = false } = {}) {
  renderStats();
  els.taskList.replaceChildren();
  els.emptyState.hidden = tasks.length > 0;

  tasks.forEach((task, index) => {
    const item =
      editingId === task.id ? renderEditItem(task) : renderTaskItem(task, index, animate);
    els.taskList.append(item);
  });
}
```

توضیح:

- `loadTasks` — فهرست را از `GET /api/tasks` می‌گیرد و ذخیره و رندر می‌کند. حالت `silent` برای بار اول یا هم‌ترازی، اعلان خطا نشان نمی‌دهد.
- `render` — آمار را به‌روز می‌کند، فهرست را پاک می‌کند (`replaceChildren`)، حالت خالی را نشان یا پنهان می‌کند و برای هر وظیفه کارت معمولی یا کارت ویرایش می‌سازد. اگر `animate` باشد کارت‌ها با تأخیر پشت سر هم ظاهر می‌شوند.

سایر توابع:

- `updateDescriptionCounter` — شمارنده «۰ از ۱۰۰۰» را با ارقام فارسی به‌روز می‌کند.
- `clearFieldErrors` و `showFieldErrors` — خطای هر فیلد را از `fields` سرور یا بررسی سمت کاربر زیر همان فیلد نشان می‌دهند و `aria-invalid` را تنظیم می‌کنند.
- `renderStats` و `createMetric` — تعداد کل، انجام‌شده، انجام‌نشده و درصد پیشرفت را می‌سازند و حلقه SVG را با `strokeDashoffset` پر می‌کنند.
- `createIconButton` — دکمه آیکونی با `aria-label` و `title` می‌سازد. توجه: `button.innerHTML = ICONS[icon]` فقط برای آیکون‌های ثابت خود برنامه است؛ داده کاربر هیچ‌وقت با `innerHTML` درج نمی‌شود.
- `createCodeChip` و `createBadge` — نشان کد وظیفه (`TSK-0001`) و نشان وضعیت را می‌سازند.
- `renderTaskItem` — کارت هر وظیفه را کامل با DOM API می‌سازد: چک‌باکس وضعیت، کد، نشان وضعیت، عنوان (`textContent`)، دکمه‌های ویرایش و حذف، توضیحات (اگر باشد) و زمان ایجاد و آخرین ویرایش. عنوان و توضیحات با `textContent` درج می‌شوند تا از تزریق HTML جلوگیری شود.
- `startEditing` — وظیفه را در حالت ویرایش می‌گذارد و فوکوس را روی ورودی عنوان می‌برد.
- `renderEditItem` — فرم ویرایش درجا را می‌سازد: عنوان، توضیحات، دکمه ذخیره و انصراف. هنگام ذخیره دکمه غیرفعال و متن آن «در حال ذخیره...» می‌شود؛ در `finally` به حالت اول برمی‌گردد. خطای `TASK_NOT_FOUND` باعث بازخوانی فهرست می‌شود.

عملیات اصلی:

```js
async function toggleStatus(task, checkbox) {
  const nextStatus = task.status === 'done' ? 'todo' : 'done';
  checkbox.disabled = true;
  try {
    const data = await request(`/api/tasks/${task.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    tasks = tasks.map((item) => (item.id === task.id ? data.task : item));
    render();
    showToast(nextStatus === 'done' ? 'وظیفه انجام شد.' : 'وظیفه به حالت انجام‌نشده برگشت.');
  } catch (error) {
    checkbox.checked = task.status === 'done';
    checkbox.disabled = false;
    if (error.code === 'TASK_NOT_FOUND') await loadTasks({ silent: true });
    showToast(error.message, 'error');
  }
}

async function deleteTask(task) {
  const confirmed = window.confirm(
    `وظیفه ${taskCode(task)} — «${task.title}» حذف شود؟ این عمل قابل بازگشت نیست.`,
  );
  if (!confirmed) return;

  try {
    await request(`/api/tasks/${task.id}`, { method: 'DELETE' });
    tasks = tasks.filter((item) => item.id !== task.id);
    if (editingId === task.id) editingId = null;
    render();
    showToast('وظیفه حذف شد.');
  } catch (error) {
    if (error.code === 'TASK_NOT_FOUND') await loadTasks({ silent: true });
    showToast(error.message, 'error');
  }
}
```

توضیح:

- `toggleStatus` — وضعیت را برعکس می‌کند (`todo` ↔ `done`)، در طول درخواست چک‌باکس را غیرفعال می‌کند، پاسخ را جایگزین وظیفه در حافظه می‌کند و دوباره رندر می‌کند. در خطا، چک‌باکس به حالت قبلی برمی‌گردد. اگر وظیفه حذف شده باشد فهرست بازخوانی می‌شود.
- `deleteTask` — اول تأیید می‌گیرد (با کد و عنوان وظیفه). بعد `DELETE` می‌فرستد، وظیفه را از حافظه حذف می‌کند، اگر در حال ویرایش بود حالت ویرایش را می‌بندد، رندر می‌کند و اعلان می‌دهد.

رویدادها و شروع:

```js
els.addForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearFieldErrors();

  const title = els.title.value.trim();
  if (!title) {
    showFieldErrors({ title: 'عنوان وظیفه الزامی است و نمی‌تواند خالی باشد.' });
    return;
  }

  els.submitBtn.disabled = true;
  els.submitBtn.textContent = 'در حال ذخیره...';
  try {
    const data = await request('/api/tasks', {
      method: 'POST',
      body: JSON.stringify({ title, description: els.description.value }),
    });
    tasks = [data.task, ...tasks];
    els.addForm.reset();
    updateDescriptionCounter();
    render({ animate: true });
    showToast('وظیفه جدید اضافه شد.');
    els.title.focus();
  } catch (error) {
    showFieldErrors(error.fields);
    showToast(error.message, 'error');
  } finally {
    els.submitBtn.disabled = false;
    els.submitBtn.innerHTML = `${ICONS.plus} افزودن وظیفه`;
  }
});
```

توضیح:

- ارسال فرم افزودن — جلوگیری از رفتار پیش‌فرض فرم، پاک کردن خطاها، بررسی سریع عنوان خالی در مرورگر، غیرفعال کردن دکمه، ارسال `POST`، افزودن وظیفه جدید به ابتدای فهرست (سرور هم جدیدترین را اول می‌دهد)، پاک کردن فرم، رندر با انیمیشن و اعلان. در `catch` خطاهای فیلد از سرور نشان داده می‌شوند. در `finally` دکمه به حالت اول برمی‌گردد.
- میان‌بر Ctrl+Enter — فرم را ارسال می‌کند.
- دکمه بازخوانی — `loadTasks({ animate: true })`.
- ورودی عنوان — با تایپ دوباره خطا پاک می‌شود.
- ورودی توضیحات — شمارنده را به‌روز می‌کند.
- شروع برنامه — ساعت راه می‌افتد، طول کمان حلقه تنظیم می‌شود، شمارنده به‌روز می‌شود و فهرست اولیه بارگذاری می‌شود.

## ۱۱. فایل public/styles.css — استایل

این فایل ۱۰۹۶ خط دارد و طراحی «شب بنفش» (تیره با رنگ‌های بنفش و سبز مینتی) را می‌سازد. بخش‌های اصلی آن به ترتیب چنین‌اند:

- **متغیرها (`:root`)** — رنگ‌ها، شعاع گوشه‌ها، سایه و فونت‌ها؛ تغییر طراحی در یک جا ممکن است. فونت اصلی Vazirmatn و فونت کد `--mono`.
- **پایه** — `box-sizing`، مخفی‌کردن عناصر `[hidden]`، تنظیمات `body`، رنگ انتخاب متن و حلقه فوکوس برای دسترسی‌پذیری.
- **پس‌زمینه** — گرادیان‌های شعاعی و هاله‌های رنگی و شبکه.
- **چیدمان** — `.page`، `.dashboard` (دو ستون فرم و پیشرفت) و `.board`.
- **هیرو** — عنوان بزرگ با کلمه رنگی.
- **پنل‌ها** — کارت‌های شیشه‌ای با حاشیه ظریف و سایه.
- **فرم** — فیلدها، آیکون داخل ورودی، حالت خطا، شمارنده، دکمه‌ها و راهنمای کیبورد.
- **دکمه‌ها** — انواع اصلی، ملایم، شبحی (ghost)، کوچک و آیکونی.
- **حلقه پیشرفت** — حلقه SVG با گرادیان و انیمیشن، و فهرست آمار.
- **تخته وظایف** — کارت وظیفه، چک‌باکس سفارشی، نشان کد و وضعیت، حالت انجام‌شده (متن خط‌خورده)، دکمه‌های ویرایش و حذف، حالت ورود با انیمیشن، ویرایش درجا.
- **حالت خالی** — تصویر SVG و پیام «تخته هنوز خالی است».
- **توست** — اعلان پایین صفحه با دو رنگ موفقیت و خطا.
- **واکنش‌گرا** — با `@media` در عرض‌های کوچک‌تر، پنل‌ها تک‌ستونه می‌شوند و اندازه‌ها کم می‌شوند.

## ۱۲. فایل public/404.html — صفحه ۴۰۴ فارسی

این فایل صفحه‌ای مستقل و ساده است که برای هر مسیر ناموجود غیر API فرستاده می‌شود (اصلاح DEF-03).

- `lang="fa" dir="rtl"` و عنوان «صفحه پیدا نشد | وظیفه‌یار».
- استایل داخلی (بدون فایل جدا) با متغیرهای رنگ هم‌خانواده برنامه.
- کارت وسط صفحه با عدد بزرگ «404» (رنگ گرادیانی)، پیام «صفحه پیدا نشد»، توضیح کوتاه، دکمه «بازگشت به وظیفه‌یار» با پیوند به `/` و نام برنامه.
- آزمون TC-27 بررسی می‌کند پاسخ کد ۴۰۴، از نوع HTML، با `lang="fa" dir="rtl"` و متن‌های فارسی باشد و عبارت انگلیسی `Cannot GET` در آن نباشد.

## ۱۳. پوشه tests — آزمون‌ها

همه آزمون‌ها با ماژول داخلی `node:test` اجرا می‌شوند و وابستگی بیرونی ندارند. مجموعاً ۴۱ آزمون است.

### tests/api.test.js — ۱۴ آزمون دوره اول

در ابتدا یک سرور روی پورت موقت با پایگاه داده حافظه‌ای (`:memory:`) ساخته می‌شود:

```js
before(async () => {
  db = openDatabase(':memory:');
  const app = createApp(createTaskStore(db));
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});
```

تابع کمکی `api(method, url, body)` درخواست JSON می‌فرستد و `{ status, body }` برمی‌گرداند. `after` سرور و پایگاه داده را می‌بندد.

آزمون‌ها: افزودن وظیفه معتبر با وضعیت «انجام‌نشده»؛ یکتایی شناسه و کد `TSK-xxxx`؛ اختیاری‌بودن توضیحات؛ رد عنوان خالی یا فقط فاصله؛ رد عنوان غیرمتنی و بیش از ۱۲۰ کاراکتر؛ فهرست وظایف؛ ذخیره ویرایش؛ رد ویرایش با عنوان خالی و دست‌نخورده ماندن داده قبلی؛ تغییر وضعیت رفت و برگشت؛ رد وضعیت نامعتبر؛ حذف و ۴۰۴ بعد از آن؛ ۴۰۴ برای وظیفه ناموجود؛ ۴۰۴ برای شناسه نامعتبر `abc`؛ و ماندگاری داده پس از بستن و باز کردن دوباره فایل پایگاه داده در پوشه موقت.

### tests/phase2.test.js — ۲۷ مورد آزمون فاز دوم

نام هر آزمون با شناسه `TC-xx` شروع می‌شود و همان شناسه در `docs/phase2/test-cases.md` توضیح داده شده است. تابع `withApp(run)` برای هر آزمون یک اپ و پایگاه داده مستقل می‌سازد و در `finally` می‌بندد، تا نتیجه آزمون‌ها به هم وابسته نباشد:

```js
async function withApp(run) {
  const db = openDatabase(':memory:');
  const server = createApp(createTaskStore(db)).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  // api(...) ...
  try {
    await run({ api, baseUrl });
  } finally {
    server.close();
    await once(server, 'close');
    db.close();
  }
}
```

فهرست موارد آزمون:

- **TC-01 تا TC-10 (ایجاد وظیفه):** ایجاد معتبر (۲۰۱، وضعیت `todo`، کد `TSK-xxxx`، زمان ایجاد برابر زمان ویرایش)؛ عنوان فقط فاصله رد می‌شود؛ عنوان ۱۲۰ کاراکتری پذیرفته و ۱۲۱ کاراکتری رد می‌شود (مرز)؛ توضیحات اختیاری؛ توضیحات ۱۰۰۰ پذیرفته و ۱۰۰۱ رد می‌شود؛ عنوان غیرمتنی رد می‌شود؛ عنوان فقط نامرئی رد می‌شود (DEF-02)؛ نیم‌فاصله فارسی حفظ می‌شود.
- **TC-11 و TC-12 (فهرست):** فهرست همه وظایف با تعداد درست و کدهای یکتا؛ فهرست خالی با `count` صفر.
- **TC-13 تا TC-15 (ویرایش):** ذخیره ویرایش؛ رد عنوان خالی و دست‌نخورده ماندن داده؛ ۴۰۴ برای وظیفه ناموجود.
- **TC-16 تا TC-18 (وضعیت):** رفت و برگشت `done` و `todo`؛ رد وضعیت‌های خارج از دو مقدار (`in-progress`، `DONE`، `done `، خالی، `null`، `1`، `undefined`)؛ ۴۰۴ برای وظیفه ناموجود.
- **TC-19 و TC-20 (حذف):** حذف با ۲۰۴ و نبودن در فهرست؛ حذف دوباره ۴۰۴.
- **TC-21 (شناسه نامعتبر):** `abc`، `0`، `-1`، `1.5`، `1e3`، `0x10`، ` 1 `، `+1`، `0001` همه ۴۰۴ می‌دهند (DEF-05) و شناسه معتبر ۲۰۰ می‌دهد.
- **TC-22 و TC-23 (بدنه):** JSON ناقص ۴۰۰ با کد `INVALID_JSON`؛ بدنه بزرگ‌تر از ۱۶ کیلوبایت ۴۱۳ با کد `PAYLOAD_TOO_LARGE` (DEF-01).
- **TC-24 (مسیر API ناموجود):** `/api/nope` و `/api/tasks/1/comments` پاسخ ۴۰۴ با کد `NOT_FOUND` می‌دهند.
- **TC-25 (هدرها):** `x-content-type-options: nosniff`، `x-frame-options: DENY`، `referrer-policy: no-referrer`، نبودن `x-powered-by`، و `cache-control: no-store` روی `/api/health` (DEF-04).
- **TC-26 (ماندگاری):** پس از بستن و باز کردن دوباره پایگاه داده، وظیفه با همه فیلدها باقی می‌ماند.
- **TC-27 (صفحه ۴۰۴):** مسیرهای غیر API مثل `/nope` و `/tasks/123/edit` پاسخ ۴۰۴ HTML فارسی با `lang="fa" dir="rtl"`، متن «صفحه پیدا نشد»، پیوند بازگشت به `/` و بدون `Cannot GET` می‌دهند (DEF-03).

## ۱۴. پوشه tools — ابزارها

**tools/md-to-docx.mjs (۴۰۰ خط)**

مستندات مارک‌داون را بدون وابستگی بیرونی به فایل Word تبدیل می‌کند. داخل آن یک پیاده‌سازی ساده ZIP (با CRC32 و `zlib`)، سازنده XML های docx، تبدیل مارک‌داون به بدنه سند (تیتر، پاراگراف، نقل‌قول، فهرست، جدول، بلوک کد، متن پررنگ و کد درون‌خطی) و استایل‌های راست‌به‌چپ با فونت Tahoma و Consolas وجود دارد. ترتیب عناصر XML مطابق استاندارد OOXML است تا Word پرچم راست‌به‌چپ را نادیده نگیرد. خروجی: ۱۸ فایل در پوشه `word/` — ده سند فاز اول و هفت سند فاز دوم و دو سند کامل ترکیبی.

**tools/make-submission-zip.mjs (۱۲۸ خط)**

زیپ تحویل را بدون وابستگی بیرونی می‌سازد: فقط فایل‌های لازم برای اجرا و مستندات را جمع می‌کند و دو فایل `تحویل-پروژه-فاز-اول.zip` و `تحویل-پروژه-فاز-دوم.zip` را می‌سازد. فاز پیش‌فرض «دوم» است؛ با `PHASE=اول` زیپ فاز اول ساخته می‌شود.

**tools/performance-probe.mjs (۶۴ خط)**

ابزار ساده اندازه‌گیری زمان پاسخ: سرور را روی پورت موقت بالا می‌آورد، چند درخواست پشت سر هم می‌فرستد و میانگین و بیشترین زمان پاسخ را چاپ می‌کند.

**tools/md-to-pdf.mjs**

همین راهنما را از مارک‌داون به HTML راست‌به‌چپ تبدیل می‌کند و با Chrome بدون رابط گرافیکی (headless) به PDF می‌رساند. کد فایل‌های پیوست را در زمان ساخت از خود فایل‌ها می‌خواند تا متن و کد همیشه یکی باشند.

## ۱۵. پوشه docs و word — مستندات

**فاز اول (۱۰ فایل در `docs/`):**

- `product-backlog.md` — فهرست محصول، نسخه نهایی.
- `sprint-1-backlog.md` — فهرست اسپرینت اول (۱۶ Story Point).
- `sprint-1-meetings.md` — جلسات هماهنگی اسپرینت اول.
- `sprint-1-review.md` — بازبینی اسپرینت اول.
- `sprint-1-retrospective.md` — بازنگری عملکرد اسپرینت اول.
- `sprint-2-backlog.md` — فهرست اسپرینت دوم (۱۴ Story Point).
- `sprint-2-meetings.md` — جلسات هماهنگی اسپرینت دوم.
- `sprint-2-review.md` — بازبینی اسپرینت دوم.
- `sprint-2-retrospective.md` — بازنگری عملکرد اسپرینت دوم.
- `README.md` — راهنمای اجرا.

**فاز دوم (۶ فایل در `docs/phase2/`):**

- `quality-evaluation.md` — ارزیابی کیفیت بر اساس ISO/IEC 25010.
- `code-review.md` — گزارش بازبینی نرم‌افزار.
- `test-plan.md` — برنامه آزمون.
- `test-cases.md` — ۲۷ مورد آزمون TC-01 تا TC-27.
- `defect-report.md` — گزارش پنج خطای DEF-01 تا DEF-05 با وضعیت اصلاح.
- `test-results.md` — گزارش نهایی آزمون: ۴۱ موفق از ۴۱.

**پوشه word/:** نسخه ورد همه مستندات (۱۸ فایل) که با `npm run docs:word` ساخته می‌شود.

## ۱۶. اجرا، آزمون و وضعیت

پیش‌نیاز: Node.js نسخه ۲۲.۵ یا بالاتر.

```bash
# نصب وابستگی‌ها
npm install

# اجرای برنامه
npm start

# اجرای حالت توسعه (اجرای مجدد خودکار با هر تغییر)
npm run dev

# اجرای همه آزمون‌ها
npm test

# آزمون‌های جدا
npm run test:api
npm run test:phase2
npm run test:regression

# مستندات و زیپ و PDF
npm run docs:word
npm run docs:pdf
npm run zip
```

نشانی برنامه پس از اجرا: `http://127.0.0.1:3000/`

متغیرهای محیطی اختیاری:

- `PORT` — شماره پورت، پیش‌فرض `3000`.
- `HOST` — آدرس شنود، پیش‌فرض `127.0.0.1`.
- `DB_PATH` — مسیر فایل پایگاه داده، پیش‌فرض `data/tasks.db` (یا `:memory:` برای اجرای آزمایشی).

نمونه اجرا روی پورت دیگر در PowerShell:

```powershell
$env:PORT=4000; npm start
```

نتیجه اجرای نهایی آزمون‌ها: **۴۱ آزمون موفق از ۴۱ آزمون**، در حدود یک ثانیه.

تقسیم خطاها و پاسخ‌ها:

- `VALIDATION_ERROR` (۴۰۰) — ورودی نامعتبر، با `fields`.
- `INVALID_JSON` (۴۰۰) — بدنه JSON ناقص.
- `TASK_NOT_FOUND` (۴۰۴) — وظیفه با این شناسه نیست.
- `NOT_FOUND` (۴۰۴) — مسیر API نیست.
- `PAYLOAD_TOO_LARGE` (۴۱۳) — بدنه بیش از ۱۶ کیلوبایت.
- `UNSUPPORTED_MEDIA_TYPE` (۴۱۵) — نوع محتوا یا کدگذاری پشتیبانی نمی‌شود.
- `BAD_REQUEST` (۴۰۰) — خطای عمومی بدنه درخواست.
- `INTERNAL_ERROR` (۵۰۰) — خطای داخلی سرور.

محدودیت‌های شناخته‌شده: برنامه تک‌کاربره است و احراز هویت ندارد؛ حذف بازگشت‌پذیر نیست؛ جست‌وجو، فیلتر، برچسب و تاریخ سررسید ندارد؛ فهرست بر اساس اولویت مرتب یا فیلتر نمی‌شود؛ رابط کاربری آزمون خودکار مرورگری ندارد؛ محدودسازی نرخ درخواست و توکن CSRF ندارد.

<div class="pagebreak"></div>

## فاز سوم: مدیریت پیکربندی، تغییر و انتشار

در فاز سوم، خط مبنای پایان فاز دوم با برچسب `v1.0.0` ثبت شد و تغییر «افزودن اولویت وظیفه» با درخواست تغییر CR-1 روی شاخه `feature/task-priority` انجام شد. مستندات کامل این فاز در پوشه `docs/phase3/` است: مدیریت پیکربندی، درخواست تغییر، تحلیل تأثیر، برنامه و نتیجه آزمون، بازبینی کد، یادداشت انتشار `v1.1.0` و راهنمای مراحل GitHub.

خلاصه تغییر در کد:

- **پایگاه داده:** ستون `priority` با مقادیر `low`، `medium` و `high` و پیش‌فرض `medium` به جدول `tasks` اضافه شد. فایل جدید `src/migrations.js` مهاجرت نسخه ۱ به ۲ را انجام می‌دهد و `src/db.js` هنگام باز کردن پایگاه داده آن را صدا می‌زند. وظایف نسخه قبل حفظ می‌شوند و اولویت آن‌ها `medium` می‌شود.
- **اعتبارسنجی:** `src/validation.js` مقادیر مجاز اولویت و مقدار پیش‌فرض را تعریف می‌کند و مقدار نامعتبر را رد می‌کند.
- **لایه داده:** `src/taskStore.js` ستون `priority` را در خواندن، درج و ویرایش دارد.
- **API:** `POST /api/tasks` اولویت را می‌پذیرد و در نبود آن `medium` می‌گذارد؛ `PUT /api/tasks/:id` اولویت را تغییر می‌دهد و در نبود آن مقدار فعلی را حفظ می‌کند.
- **رابط کاربری:** فرم ثبت و فرم ویرایش فیلد انتخاب اولویت دارند و هر کارت وظیفه نشان اولویت را نمایش می‌دهد.
- **آزمون:** فایل جدید `tests/phase3.test.js` هشت آزمون (TC-28 تا TC-35) دارد؛ دو آزمون الزامی قابلیت جدید، آزمون‌های اعتبارسنجی، سازگاری و مهاجرت داده. مجموع آزمون‌ها ۴۹ است و همه موفق هستند.

<div class="pagebreak"></div>

## پیوست: کد کامل فایل‌ها

در این پیوست، کد کامل و بدون تغییر فایل‌های پروژه آمده است. این متن‌ها هنگام ساخت PDF مستقیماً از خود فایل‌ها خوانده می‌شوند.

### src/migrations.js

{{file:src/migrations.js}}

### src/db.js

{{file:src/db.js}}

### src/taskStore.js

{{file:src/taskStore.js}}

### src/validation.js

{{file:src/validation.js}}

### src/routes/tasks.js

{{file:src/routes/tasks.js}}

### src/app.js

{{file:src/app.js}}

### src/server.js

{{file:src/server.js}}

### public/index.html

{{file:public/index.html}}

### public/app.js

{{file:public/app.js}}

### public/styles.css

{{file:public/styles.css}}

### public/404.html

{{file:public/404.html}}

### tests/api.test.js

{{file:tests/api.test.js}}

### tests/phase2.test.js

{{file:tests/phase2.test.js}}

### tests/phase3.test.js

{{file:tests/phase3.test.js}}

### tools/md-to-docx.mjs

{{file:tools/md-to-docx.mjs}}

### tools/make-submission-zip.mjs

{{file:tools/make-submission-zip.mjs}}

### tools/performance-probe.mjs

{{file:tools/performance-probe.mjs}}

### package.json

{{file:package.json}}
