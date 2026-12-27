import { once } from 'node:events';
import { createApp } from '../src/app.js';
import { openDatabase } from '../src/db.js';
import { createTaskStore } from '../src/taskStore.js';

const db = openDatabase(':memory:');
const app = createApp(createTaskStore(db));
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = `http://127.0.0.1:${server.address().port}`;

const call = async (method, url, body, headers = {}) => {
  const res = await fetch(base + url, {
    method,
    headers: body === undefined ? headers : { 'Content-Type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, type: res.headers.get('content-type'), text };
};

const show = (label, r) => console.log(label, '→', r.status, r.type, String(r.text).slice(0, 120).replace(/\s+/g, ' '));

show('P1 big body 20k', await call('POST', '/api/tasks', { title: 'x'.repeat(20000) }));
show('P1b big body 40k', await call('POST', '/api/tasks', { title: 'x'.repeat(40000) }));
show('P2 text/plain body', await call('POST', '/api/tasks', undefined, { 'Content-Type': 'text/plain' }));
show('P3 title ZWSP only', await call('POST', '/api/tasks', { title: '\u200b\u200b' }));
show('P3b title NBSP only', await call('POST', '/api/tasks', { title: '\u00a0\u00a0' }));
show('P3c title BOM+space', await call('POST', '/api/tasks', { title: '\ufeff  ' }));
show('P4 desc 1000', await call('POST', '/api/tasks', { title: 'ok', description: 'd'.repeat(1000) }));
show('P4b desc 1001', await call('POST', '/api/tasks', { title: 'ok', description: 'd'.repeat(1001) }));
show('P5 title 120', await call('POST', '/api/tasks', { title: 't'.repeat(120) }));
show('P5b title 121', await call('POST', '/api/tasks', { title: 't'.repeat(121) }));
for (const id of ['0', '-1', '1e3', '0x10', '1.5', ' 1 ', '99999999999999999999', 'abc']) {
  show(`P6 id "${id}"`, await call('GET', `/api/tasks/${encodeURIComponent(id)}`));
}
show('P7 bad json', await call('POST', '/api/tasks', undefined, { 'Content-Type': 'application/json' }).then(async () => {
  const res = await fetch(base + '/api/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad' });
  const text = await res.text();
  return { status: res.status, type: res.headers.get('content-type'), text };
}));
show('P8 /api/nope', await call('GET', '/api/nope'));
show('P9 /nope', await call('GET', '/nope'));
show('P10 DELETE /api/tasks', await call('DELETE', '/api/tasks'));

const page = await fetch(base + '/');
console.log('P11 headers:', [...page.headers].map(([k, v]) => `${k}: ${v}`).join(' | '));

const N = 300;
const t0 = performance.now();
for (let i = 0; i < N; i++) await fetch(base + '/api/tasks');
const t1 = performance.now();
console.log(`P12 latency GET list: ${N} req, avg ${((t1 - t0) / N).toFixed(2)} ms`);

for (let i = 0; i < 500; i++) await call('POST', '/api/tasks', { title: `task ${i}`, description: 'x'.repeat(200) });
const t2 = performance.now();
for (let i = 0; i < 50; i++) await fetch(base + '/api/tasks');
const t3 = performance.now();
const big = await (await fetch(base + '/api/tasks')).text();
console.log(`P13 latency with 500+ tasks: avg ${((t3 - t2) / 50).toFixed(2)} ms, payload ${(big.length / 1024).toFixed(0)} KB`);

server.close();
db.close();
