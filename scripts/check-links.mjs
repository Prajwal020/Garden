import fs from 'node:fs';
import path from 'node:path';

function markdownFiles(dir, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) markdownFiles(full, out);
    else if (entry.name.endsWith('.md')) out.push(full);
  }
}

const docs = ['README.md'];
if (fs.existsSync('docs')) markdownFiles('docs', docs);
docs.sort();

const scheme = /^[a-z][a-z0-9+.-]*:/i;
const broken = [];
let checked = 0;

function stripCode(text) {
  return text
    .replace(/```[\s\S]*?```/g, block => block.replace(/[^\n]/g, ' '))
    .replace(/`[^`\n]*`/g, code => ' '.repeat(code.length));
}

function lineAt(source, index) {
  let line = 1;
  for (let i = 0; i < index; i++) if (source.charCodeAt(i) === 10) line++;
  return line;
}

for (const file of docs) {
  const raw = fs.readFileSync(file, 'utf8');
  const cleaned = stripCode(raw);
  const base = path.dirname(file);

  const checkTarget = (target, index) => {
    const clean = target.trim().replace(/^<|>$/g, '').split(/\s+/)[0];
    if (!clean || clean.startsWith('#') || scheme.test(clean)) return;
    const withoutFrag = clean.split('#')[0].split('?')[0];
    if (!withoutFrag) return;
    checked++;
    const resolved = path.resolve(base, decodeURIComponent(withoutFrag));
    if (!fs.existsSync(resolved)) {
      broken.push(`${file}:${lineAt(raw, index)} -> ${clean} (${path.relative('.', resolved) || '.'})`);
    }
  };

  for (const m of cleaned.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g)) {
    checkTarget(m[1], m.index);
  }
  for (const m of cleaned.matchAll(/<(?:img|a)\b[^>]*\b(?:src|href)=["']([^"']+)["']/gi)) {
    checkTarget(m[1], m.index);
  }
}

if (broken.length) {
  console.error('Broken relative links:\n' + broken.map(b => '- ' + b).join('\n'));
  process.exit(1);
}

console.log(`Checked ${checked} relative links across ${docs.length} markdown files.`);
