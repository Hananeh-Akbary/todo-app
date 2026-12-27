import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceFile = path.join(root, process.argv[2] || 'docs/project-guide.md');
const outputName = process.argv[3] || 'راهنمای کامل پروژه - وظیفه‌یار.pdf';
const title = process.argv[4] || 'راهنمای کامل پروژه وظیفه‌یار';
const outputFile = path.join(root, outputName);

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

const chromePath = CHROME_CANDIDATES.find((candidate) => fs.existsSync(candidate));
if (!chromePath) {
  console.error('❌ مرورگر Chrome یا Edge پیدا نشد. مسیر را در متغیر CHROME_PATH بدهید.');
  process.exit(1);
}

const escapeHtml = (text) =>
  String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function inlineHtml(text) {
  return text
    .split(/(`[^`]+`)/g)
    .map((part) => {
      if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
        return `<code dir="ltr">${escapeHtml(part.slice(1, -1))}</code>`;
      }
      return escapeHtml(part).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    })
    .join('');
}

function readProjectFile(relativePath) {
  const full = path.join(root, relativePath);
  if (!fs.existsSync(full)) {
    console.warn(`⚠️  پیدا نشد: ${relativePath}`);
    return `فایل ${relativePath} پیدا نشد.`;
  }
  return fs.readFileSync(full, 'utf8').replace(/\s+$/, '');
}

function markdownToHtml(markdown) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  const toc = [];
  let index = 0;
  let headingId = 0;
  let currentSection = null;

  const renderList = (start, ordered) => {
    const pattern = ordered ? /^([۰-۹0-9]+[.)])\s+(.*)$/ : /^[-*]\s+(.*)$/;
    const items = [];
    let i = start;
    while (i < lines.length) {
      const match = pattern.exec(lines[i].trim());
      if (!match) break;
      items.push(ordered ? inlineHtml(match[2]) : inlineHtml(match[1]));
      i++;
    }
    const tag = ordered ? 'ol' : 'ul';
    blocks.push(`<${tag}>${items.map((item) => `<li>${item}</li>`).join('')}</${tag}>`);
    return i;
  };

  while (index < lines.length) {
    const line = lines[index];
    const trimmed = line.trim();

    if (/^```/.test(trimmed)) {
      const code = [];
      index++;
      while (index < lines.length && !/^```/.test(lines[index].trim())) {
        code.push(lines[index]);
        index++;
      }
      index++;
      blocks.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`);
      continue;
    }

    const fileMatch = /^\{\{file:(.+)\}\}$/.exec(trimmed);
    if (fileMatch) {
      const relativePath = fileMatch[1].trim();
      blocks.push(
        `<figure class="file"><figcaption>${escapeHtml(relativePath)}</figcaption>` +
          `<pre><code>${escapeHtml(readProjectFile(relativePath))}</code></pre></figure>`,
      );
      index++;
      continue;
    }

    if (!trimmed) {
      index++;
      continue;
    }

    if (trimmed === '<!--TOC-->') {
      blocks.push('<!--TOC-->');
      index++;
      continue;
    }

    if (/^<(div|\/div|hr)/.test(trimmed)) {
      blocks.push(trimmed);
      index++;
      continue;
    }

    if (/^---+$/.test(trimmed)) {
      blocks.push('<hr />');
      index++;
      continue;
    }

    const heading = /^(#{1,4})\s+(.*)$/.exec(trimmed);
    if (heading) {
      const level = heading[1].length;
      const text = inlineHtml(heading[2].trim());
      if (level === 2 || level === 3) {
        const id = `sec-${++headingId}`;
        const plain = heading[2].trim().replace(/\*\*/g, '');
        const item = { id, text: plain, children: [] };
        if (level === 2) {
          toc.push(item);
          currentSection = item;
          blocks.push(`<h2 id="${id}">${text}</h2>`);
        } else {
          if (currentSection) currentSection.children.push(item);
          else toc.push(item);
          blocks.push(`<h3 id="${id}">${text}</h3>`);
        }
      } else {
        const tag = level === 1 ? 'h1' : 'h4';
        blocks.push(`<${tag}>${text}</${tag}>`);
      }
      index++;
      continue;
    }

    if (/^>\s?/.test(trimmed)) {
      blocks.push(`<blockquote>${inlineHtml(trimmed.replace(/^>\s?/, ''))}</blockquote>`);
      index++;
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      index = renderList(index, false);
      continue;
    }

    if (/^([۰-۹0-9]+[.)])\s+/.test(trimmed)) {
      index = renderList(index, true);
      continue;
    }

    const paragraph = [];
    while (index < lines.length) {
      const current = lines[index].trim();
      if (
        !current ||
        /^(```|#|\{|>|<div|<\/div|---$|[-*]\s|[۰-۹0-9]+[.)]\s)/.test(current) ||
        current === '<!--TOC-->'
      ) {
        break;
      }
      paragraph.push(inlineHtml(current));
      index++;
    }
    blocks.push(`<p>${paragraph.join('<br />')}</p>`);
    if (paragraph.length === 0) {
      // محافظ: هیچ خطی نباید بدون پیشرفت حلقه را متوقف کند
      index++;
    }
  }

  const renderTocItem = (item) =>
    `<li><a href="#${item.id}">${escapeHtml(item.text)}</a>${
      item.children.length
        ? `<ol>${item.children.map(renderTocItem).join('')}</ol>`
        : ''
    }</li>`;
  const tocHtml = toc.length
    ? `<nav class="toc"><h2>فهرست مطالب</h2><ol>${toc.map(renderTocItem).join('')}</ol></nav>`
    : '';

  return blocks.join('\n').replace('<!--TOC-->', tocHtml);
}

const CSS = `
@page { size: A4; margin: 17mm 15mm 18mm; }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body {
  margin: 0;
  font-family: Tahoma, 'Segoe UI', 'Vazirmatn', sans-serif;
  font-size: 10.5pt;
  line-height: 1.95;
  color: #1c2233;
  direction: rtl;
  text-align: right;
}
h1 {
  margin: 0 0 6pt;
  font-size: 21pt;
  line-height: 1.5;
  text-align: center;
  color: #3a2ea8;
}
h1 + p { text-align: center; color: #4b5570; font-size: 10pt; margin-top: 0; }
h2 {
  margin: 22pt 0 8pt;
  padding-bottom: 3pt;
  font-size: 15pt;
  line-height: 1.6;
  color: #2a2380;
  border-bottom: 1.6pt solid #8b7cff;
  break-after: avoid;
  page-break-after: avoid;
}
h3 {
  margin: 14pt 0 5pt;
  font-size: 12.2pt;
  line-height: 1.6;
  color: #3a2ea8;
  break-after: avoid;
  page-break-after: avoid;
}
h4 { margin: 10pt 0 4pt; font-size: 11pt; color: #3a2ea8; }
p { margin: 4pt 0; text-align: justify; }
ul, ol { margin: 4pt 0; padding-right: 18pt; }
li { margin: 2pt 0; text-align: justify; }
strong { color: #14192b; }
hr { border: none; border-top: 1pt solid #d7dbf0; margin: 12pt 0; }
blockquote {
  margin: 6pt 0;
  padding: 4pt 10pt;
  border-right: 2.5pt solid #8b7cff;
  background: #f6f7fd;
  color: #39415a;
}
code {
  font-family: Consolas, 'Cascadia Mono', 'Courier New', monospace;
  font-size: 9pt;
  direction: ltr;
  unicode-bidi: embed;
  background: #eef0f8;
  color: #23305c;
  padding: 0 2pt;
  border-radius: 2.5pt;
}
pre {
  margin: 5pt 0 9pt;
  padding: 6pt 9pt;
  background: #f6f7fb;
  border: 0.6pt solid #dde1ef;
  border-right: 3pt solid #8b7cff;
  border-radius: 3pt;
  direction: ltr;
  unicode-bidi: embed;
  text-align: left;
  white-space: pre-wrap;
  word-break: break-word;
  overflow-wrap: anywhere;
  line-height: 1.5;
}
pre code {
  background: transparent;
  padding: 0;
  font-size: 8.2pt;
  color: #1f2740;
  white-space: pre-wrap;
}
figure.file { margin: 10pt 0 14pt; }
figure.file figcaption {
  direction: ltr;
  text-align: left;
  font-family: Consolas, monospace;
  font-size: 9pt;
  font-weight: bold;
  color: #2a2380;
  background: #eceefe;
  border: 0.6pt solid #d7dbf0;
  border-bottom: none;
  border-radius: 3pt 3pt 0 0;
  padding: 3pt 8pt;
}
figure.file pre { margin-top: 0; border-radius: 0 0 3pt 3pt; }
.toc {
  margin: 14pt 0 6pt;
  padding: 9pt 16pt;
  background: #f7f8fd;
  border: 0.8pt solid #d7dbf0;
  border-radius: 5pt;
}
.toc h2 {
  margin: 0 0 4pt;
  padding: 0;
  border: none;
  font-size: 12pt;
}
.toc ol { margin: 0; padding-right: 17pt; }
.toc ol ol { margin: 1pt 0 2pt; padding-right: 14pt; }
.toc li { margin: 1.5pt 0; font-size: 9.6pt; }
.toc ol ol li { margin: 0.5pt 0; font-size: 8.8pt; }
.toc a { color: #2a2380; text-decoration: none; }
.pagebreak { break-before: page; page-break-before: always; }
`;

const markdown = fs.readFileSync(sourceFile, 'utf8');
const body = markdownToHtml(markdown);
const html = `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8" />
<title>${title}</title>
<style>${CSS}</style>
</head>
<body>
${body}
</body>
</html>`;

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-guide-'));
const tmpHtml = path.join(tmpDir, 'guide.html');
const tmpPdf = path.join(tmpDir, 'guide.pdf');
const otherPdf = path.join(tmpDir, 'output.pdf');
fs.writeFileSync(tmpHtml, html, 'utf8');

const toUrl = (file) => `file:///${file.replace(/\\/g, '/')}`;

function runChrome(pdfPath) {
  return spawnSync(
    chromePath,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--no-pdf-header-footer',
      '--print-to-pdf-no-header',
      `--print-to-pdf=${pdfPath}`,
      '--virtual-time-budget=3000',
      toUrl(tmpHtml),
    ],
    { encoding: 'utf8', timeout: 120_000, windowsHide: true },
  );
}

let result = runChrome(tmpPdf);
if (!fs.existsSync(tmpPdf) || fs.statSync(tmpPdf).size < 1000) {
  // بعضی نسخه‌های Chrome در مسیر غیرASCII خطا می‌دهند؛ مسیر دیگر را امتحان می‌کنیم
  result = runChrome(otherPdf);
}

const produced = fs.existsSync(tmpPdf) && fs.statSync(tmpPdf).size > 1000 ? tmpPdf : otherPdf;
if (!fs.existsSync(produced) || fs.statSync(produced).size < 1000) {
  console.error('❌ ساخت PDF ناموفق بود.');
  console.error(result.stderr || result.stdout || '');
  fs.rmSync(tmpDir, { recursive: true, force: true });
  process.exit(1);
}

fs.copyFileSync(produced, outputFile);
const sizeKb = (fs.statSync(outputFile).size / 1024).toFixed(1);
const pageCount = (fs.readFileSync(outputFile).toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length;
fs.rmSync(tmpDir, { recursive: true, force: true });

console.log(`✅ ${outputName}`);
console.log(`   حجم: ${sizeKb} کیلوبایت، تعداد صفحه: ${pageCount}`);
