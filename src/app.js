import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createTasksRouter } from './routes/tasks.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

export function createApp(store) {
  const app = express();

  app.disable('x-powered-by');

  // هدرهای امنیتی پایه برای همه پاسخ‌ها
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  app.use(express.json({ limit: '16kb' }));

  // پاسخ‌های API نباید در مرورگر یا پراکسی ذخیره شوند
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

  // مسیر ناموجود غیر API: صفحه ۴۰۴ فارسی، نه صفحه پیش‌فرض انگلیسی اکسپرس
  app.use((req, res) => {
    res.status(404).sendFile(path.join(PUBLIC_DIR, '404.html'));
  });

  // هندلر مرکزی خطاها: پیام‌های اعتبارسنجی و بدنه JSON نامعتبر
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);

    if (error instanceof SyntaxError && 'body' in error) {
      return res.status(400).json({
        error: { code: 'INVALID_JSON', message: 'بدنه درخواست JSON معتبر نیست.' },
      });
    }

    // بدنه بزرگ‌تر از حد مجاز مجاز نیست و باید ۴۱۳ برگردد، نه ۵۰۰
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
        error: {
          code: error.code,
          message: error.message,
          fields: error.fields,
        },
      });
    }

    // خطاهای دیگر بدنه درخواست (مثلاً نوع محتوای ناسازگار) خطای کاربر است، نه سرور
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

  return app;
}
