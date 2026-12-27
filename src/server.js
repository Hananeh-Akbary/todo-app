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
    } catch {}
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
