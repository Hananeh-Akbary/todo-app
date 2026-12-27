import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function zipSync(entries) {
  const now = new Date();
  const dosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xffff;
  const dosDate = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xffff;

  const parts = [];
  const central = [];
  let offset = 0;

  for (const entry of entries) {
    const name = Buffer.from(entry.name, 'utf8');
    const data = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data, 'utf8');
    const comp = zlib.deflateRawSync(data, { level: 9 });
    const crc = crc32(data);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(dosTime, 10);
    local.writeUInt16LE(dosDate, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(comp.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    parts.push(local, name, comp);

    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0);
    cen.writeUInt16LE(20, 4);
    cen.writeUInt16LE(20, 6);
    cen.writeUInt16LE(0x0800, 8);
    cen.writeUInt16LE(8, 10);
    cen.writeUInt16LE(dosTime, 12);
    cen.writeUInt16LE(dosDate, 14);
    cen.writeUInt32LE(crc, 16);
    cen.writeUInt32LE(comp.length, 20);
    cen.writeUInt32LE(data.length, 24);
    cen.writeUInt16LE(name.length, 28);
    cen.writeUInt32LE(0, 38);
    cen.writeUInt32LE(offset, 42);
    central.push(cen, name);

    offset += local.length + name.length + comp.length;
  }

  const centralBuf = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralBuf.length, 12);
  end.writeUInt32LE(offset, 16);

  return Buffer.concat([...parts, centralBuf, end]);
}

const root = process.cwd();
const PHASE = process.env.PHASE || 'دوم';
const ROOT_IN_ZIP = `To Do App - فاز ${PHASE}`;

const singleFiles = ['README.md', 'package.json', 'package-lock.json', '.gitignore'];

const dirs = ['src', 'public', 'tests', 'docs', 'word'];

const entries = [];

function addFile(relative) {
  const full = path.join(root, relative);
  if (!fs.existsSync(full)) {
    console.warn(`⚠️  نبود، رد شد: ${relative}`);
    return;
  }
  const zipName = `${ROOT_IN_ZIP}/${relative.split(path.sep).join('/')}`;
  entries.push({ name: zipName, data: fs.readFileSync(full) });
  console.log(`  + ${relative}`);
}

function walk(dir) {
  for (const item of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    if (item.name.startsWith('.') || item.name.startsWith('~$') || item.name === 'node_modules') continue;
    const relative = path.join(dir, item.name);
    if (item.isDirectory()) walk(relative);
    else if (item.isFile()) addFile(relative);
  }
}

console.log('فایل‌های داخل زیپ:');
for (const file of singleFiles) addFile(file);
for (const dir of dirs) {
  if (fs.existsSync(path.join(root, dir))) walk(dir);
}

const out = path.join(root, `تحویل-پروژه-فاز-${PHASE}.zip`);
fs.writeFileSync(out, zipSync(entries));
const size = fs.statSync(out).size;
console.log(`\n✅ ${path.basename(out)}  —  ${entries.length} فایل، ${(size / 1024).toFixed(0)} KB`);
