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

const esc = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const FONT = 'Tahoma';
const MONO = 'Consolas';

function rPrXml(o = {}) {
  const out = [];
  if (o.font) out.push(`<w:rFonts w:ascii="${o.font}" w:hAnsi="${o.font}" w:cs="${o.font}"/>`);
  if (o.bold) out.push('<w:b/><w:bCs/>');
  if (o.italic) out.push('<w:i/><w:iCs/>');
  if (o.sz) out.push(`<w:sz w:val="${o.sz}"/><w:szCs w:val="${o.sz}"/>`);
  if (o.rtl) out.push('<w:rtl/>');
  return out.length ? `<w:rPr>${out.join('')}</w:rPr>` : '';
}

function pPrXml(o = {}) {
  const out = [];
  if (o.style) out.push(`<w:pStyle w:val="${o.style}"/>`);
  if (o.keepNext) out.push('<w:keepNext/>');
  if (o.shd) out.push(`<w:shd w:val="clear" w:color="auto" w:fill="${o.shd}"/>`);
  if (o.bidi === 'ltr') out.push('<w:bidi w:val="0"/>');
  else if (o.bidi !== 'none') out.push('<w:bidi/>');
  if (o.spacing) out.push(o.spacing);
  if (o.ind) out.push(o.ind);
  if (o.jc) out.push(`<w:jc w:val="${o.jc}"/>`);
  if (o.outlineLvl !== undefined) out.push(`<w:outlineLvl w:val="${o.outlineLvl}"/>`);
  return out.length ? `<w:pPr>${out.join('')}</w:pPr>` : '';
}

function run(text, { bold = false, code = false, size } = {}) {
  const props = rPrXml({
    font: code ? MONO : undefined,
    bold,
    sz: size,
    rtl: !code,
  });
  return `<w:r>${props}<w:t xml:space="preserve">${esc(text)}</w:t></w:r>`;
}

function para(runs, pPr) {
  return `<w:p>${pPrXml(pPr)}${runs.join('')}</w:p>`;
}

function inlineRuns(text) {
  const runs = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let m;
  while ((m = pattern.exec(text)) !== null) {
    if (m.index > last) runs.push(run(text.slice(last, m.index)));
    const token = m[0];
    if (token.startsWith('**')) runs.push(run(token.slice(2, -2), { bold: true }));
    else runs.push(run(token.slice(1, -1), { code: true }));
    last = m.index + token.length;
  }
  if (last < text.length) runs.push(run(text.slice(last)));
  return runs;
}

const H1 = { style: 'Heading1', jc: 'center', spacing: '<w:spacing w:before="0" w:after="240"/>' };
const H2 = { style: 'Heading2', jc: 'right', spacing: '<w:spacing w:before="280" w:after="120"/>' };
const H3 = { style: 'Heading3', jc: 'right', spacing: '<w:spacing w:before="200" w:after="80"/>' };
const BODY = {
  jc: 'both',
  spacing: '<w:spacing w:line="300" w:lineRule="auto" w:after="100"/>',
};
const QUOTE = {
  style: 'Quote',
  jc: 'both',
  spacing: '<w:spacing w:before="120" w:after="140"/>',
  ind: '<w:ind w:right="340" w:left="340"/>',
};
const CODE = { style: 'CodeBlock', bidi: 'ltr', jc: 'left', shd: 'F5F5F5' };
const BULLET = {
  jc: 'both',
  spacing: '<w:spacing w:line="300" w:lineRule="auto" w:after="60"/>',
  ind: '<w:ind w:right="420" w:hanging="220"/>',
};
const NUMBERED = {
  jc: 'both',
  spacing: '<w:spacing w:line="300" w:lineRule="auto" w:after="60"/>',
  ind: '<w:ind w:right="360"/>',
};

function markdownToBody(markdown) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let inCode = false;

  for (const raw of lines) {
    const line = raw.replace(/\s+$/, '');

    if (/^\s*```/.test(line)) {
      inCode = !inCode;
      continue;
    }

    if (inCode) {
      out.push(para([run(line || ' ', { code: true })], CODE));
      continue;
    }

    if (!line.trim()) continue;

    let m;
    if ((m = /^(#{1,4})\s+(.*)$/.exec(line))) {
      const level = m[1].length;
      const style = level === 1 ? H1 : level === 2 ? H2 : H3;
      out.push(para(inlineRuns(m[2].trim()), style));
      continue;
    }

    if ((m = /^>\s?(.*)$/.exec(line))) {
      out.push(para(inlineRuns(m[1].trim()), QUOTE));
      continue;
    }

    if ((m = /^[-*]\s+(.*)$/.exec(line))) {
      out.push(para([run('•  '), ...inlineRuns(m[1].trim())], BULLET));
      continue;
    }

    if ((m = /^([۰-۹0-9]+[.)])\s+(.*)$/.exec(line))) {
      out.push(para(inlineRuns(`${m[1]} ${m[2]}`), NUMBERED));
      continue;
    }

    // جدول: هر ردیف به یک خط چپ‌به‌راست با جداکننده تبدیل می‌شود
    if (/^\|/.test(line)) {
      if (/^\|[\s:|-]+\|$/.test(line)) continue;
      const cells = line.split('|').slice(1, -1).map((cell) => cell.trim());
      out.push(para([run(cells.join('  |  '), { code: true })], CODE));
      continue;
    }

    out.push(para(inlineRuns(line.trim()), BODY));
  }

  return out;
}

const STYLES = `${XML_HEAD}<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:docDefaults>
  <w:rPrDefault><w:rPr>
    <w:rFonts w:ascii="${FONT}" w:hAnsi="${FONT}" w:cs="${FONT}" w:eastAsia="${FONT}"/>
    <w:sz w:val="24"/><w:szCs w:val="24"/>
    <w:lang w:val="en-US" w:bidi="fa-IR"/>
  </w:rPr></w:rPrDefault>
  <w:pPrDefault><w:pPr><w:bidi/><w:jc w:val="both"/><w:spacing w:line="300" w:lineRule="auto"/></w:pPr></w:pPrDefault>
</w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal">
  <w:name w:val="Normal"/><w:pPr><w:bidi/><w:jc w:val="both"/></w:pPr>
</w:style>
<w:style w:type="paragraph" w:styleId="Heading1">
  <w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>
  <w:pPr><w:keepNext/><w:spacing w:after="240"/><w:jc w:val="center"/><w:outlineLvl w:val="0"/></w:pPr>
  <w:rPr><w:b/><w:bCs/><w:sz w:val="36"/><w:szCs w:val="36"/></w:rPr>
</w:style>
<w:style w:type="paragraph" w:styleId="Heading2">
  <w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>
  <w:pPr><w:keepNext/><w:spacing w:before="280" w:after="120"/><w:jc w:val="right"/><w:outlineLvl w:val="1"/></w:pPr>
  <w:rPr><w:b/><w:bCs/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr>
</w:style>
<w:style w:type="paragraph" w:styleId="Heading3">
  <w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>
  <w:pPr><w:keepNext/><w:spacing w:before="200" w:after="80"/><w:jc w:val="right"/><w:outlineLvl w:val="2"/></w:pPr>
  <w:rPr><w:b/><w:bCs/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr>
</w:style>
<w:style w:type="paragraph" w:styleId="Quote">
  <w:name w:val="Quote"/><w:basedOn w:val="Normal"/>
  <w:pPr><w:spacing w:before="120" w:after="140"/><w:ind w:right="340" w:left="340"/></w:pPr>
  <w:rPr><w:i/><w:iCs/></w:rPr>
</w:style>
<w:style w:type="paragraph" w:styleId="CodeBlock">
  <w:name w:val="Code Block"/><w:basedOn w:val="Normal"/>
  <w:pPr><w:shd w:val="clear" w:color="auto" w:fill="F5F5F5"/><w:bidi w:val="0"/>
    <w:spacing w:line="240" w:lineRule="auto" w:before="0" w:after="0"/><w:ind w:left="120" w:right="120"/><w:jc w:val="left"/></w:pPr>
  <w:rPr><w:rFonts w:ascii="${MONO}" w:hAnsi="${MONO}" w:cs="${MONO}"/><w:sz w:val="19"/><w:szCs w:val="20"/></w:rPr>
</w:style>
</w:styles>`;

const FOOTER = `${XML_HEAD}<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:p><w:pPr><w:bidi/><w:jc w:val="center"/></w:pPr>
<w:r><w:rPr><w:sz w:val="20"/><w:rtl/></w:rPr><w:t xml:space="preserve">صفحه </w:t></w:r>
<w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r>
<w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r>
<w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:fldChar w:fldCharType="separate"/></w:r>
<w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:t>1</w:t></w:r>
<w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r>
</w:p></w:ftr>`;

const SECT_PR = `<w:sectPr>
<w:footerReference w:type="default" r:id="rId1"/>
<w:pgSz w:w="11906" w:h="16838"/>
<w:pgMar w:top="1418" w:right="1418" w:bottom="1418" w:left="1134" w:header="709" w:footer="709" w:gutter="0"/>
<w:bidi/>
</w:sectPr>`;

function buildDocx(bodyParts) {
  const document = `${XML_HEAD}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<w:body>${bodyParts.join('')}${SECT_PR}</w:body></w:document>`;

  const contentTypes = `${XML_HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>
</Types>`;

  const rootRels = `${XML_HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const docRels = `${XML_HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  return zipSync([
    { name: '[Content_Types].xml', data: contentTypes },
    { name: '_rels/.rels', data: rootRels },
    { name: 'word/document.xml', data: document },
    { name: 'word/_rels/document.xml.rels', data: docRels },
    { name: 'word/styles.xml', data: STYLES },
    { name: 'word/footer1.xml', data: FOOTER },
  ]);
}

const PAGE_BREAK = '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';

const root = process.cwd();
const outDir = path.join(root, 'word');
fs.mkdirSync(outDir, { recursive: true });

const phase1Sources = [
  ['README.md', 'راهنمای اجرا (README)'],
  ['docs/product-backlog.md', 'فهرست محصول'],
  ['docs/sprint-1-backlog.md', 'فهرست اسپرینت اول'],
  ['docs/sprint-1-meetings.md', 'جلسات هماهنگی اسپرینت اول'],
  ['docs/sprint-1-review.md', 'بازبینی اسپرینت اول'],
  ['docs/sprint-1-retrospective.md', 'بازنگری عملکرد اسپرینت اول'],
  ['docs/sprint-2-backlog.md', 'فهرست اسپرینت دوم'],
  ['docs/sprint-2-meetings.md', 'جلسات هماهنگی اسپرینت دوم'],
  ['docs/sprint-2-review.md', 'بازبینی اسپرینت دوم'],
  ['docs/sprint-2-retrospective.md', 'بازنگری عملکرد اسپرینت دوم'],
];

const phase2Sources = [
  ['README.md', 'راهنمای اجرا (README)'],
  ['docs/phase2/quality-evaluation.md', 'ارزیابی کیفیت نرم‌افزار (ISO 25010)'],
  ['docs/phase2/code-review.md', 'گزارش بازبینی نرم‌افزار'],
  ['docs/phase2/test-plan.md', 'برنامه آزمون'],
  ['docs/phase2/test-cases.md', 'موارد آزمون'],
  ['docs/phase2/defect-report.md', 'گزارش خطاها'],
  ['docs/phase2/test-results.md', 'گزارش نهایی آزمون'],
];

function buildDocs(sources, combinedName) {
  const combined = [];

  for (const [file, label] of sources) {
    const full = path.join(root, file);
    if (!fs.existsSync(full)) {
      console.warn(`⚠️  پیدا نشد: ${file}`);
      continue;
    }
    const body = markdownToBody(fs.readFileSync(full, 'utf8'));

    const docx = buildDocx(body);
    const outName = `${label}.docx`;
    fs.writeFileSync(path.join(outDir, outName), docx);
    console.log(`✅ ${outName}  (${(docx.length / 1024).toFixed(1)} KB)`);

    if (combined.length) combined.push(PAGE_BREAK);
    combined.push(...body);
  }

  if (combined.length && combinedName) {
    const docx = buildDocx(combined);
    fs.writeFileSync(path.join(outDir, combinedName), docx);
    console.log(`✅ ${combinedName}  (${(docx.length / 1024).toFixed(1)} KB)`);
  }
}

buildDocs(phase1Sources, 'مستندات کامل پروژه - فاز اول.docx');
buildDocs(phase2Sources, 'مستندات کامل پروژه - فاز دوم.docx');
buildDocs([['docs/presentation-summary.md', 'خلاصه ارائه']], null);

console.log(`\n📁 خروجی: ${path.relative(root, outDir)}`);
