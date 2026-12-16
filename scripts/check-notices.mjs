import fs from 'node:fs';
import path from 'node:path';

const notice = fs.readFileSync('NOTICE', 'utf8');
const fontsCss = fs.readFileSync('styles/fonts.css', 'utf8');
const fixtureManifest = JSON.parse(fs.readFileSync('tests/fixtures/fonts/manifest.json', 'utf8'));

const issues = [];

// 1. Parse @font-face entries in styles/fonts.css: font/<file>.woff2 -> font-family + weight
const cssEntries = new Map();
for (const block of fontsCss.matchAll(/@font-face\s*\{([^}]+)\}/g)) {
  const body = block[1];
  const fam = body.match(/font-family:\s*['"]([^'"]+)['"]/)?.[1];
  const weight = body.match(/font-weight:\s*(\d+)/)?.[1];
  const file = body.match(/url\(([^)]+\.woff2)\)/)?.[1];
  if (fam && file) cssEntries.set(path.posix.basename(file), { fam, weight });
}

// 2. Map fixture URLs -> filename and family name
const fixtureEntries = new Map();
const cssBlob = Object.values(fixtureManifest.css || {}).join('\n');
for (const block of cssBlob.matchAll(/@font-face\s*\{([^}]+)\}/g)) {
  const body = block[1];
  const fam = body.match(/font-family:\s*['"]([^'"]+)['"]/)?.[1];
  const weight = body.match(/font-weight:\s*(\d+)/)?.[1];
  const url = body.match(/url\((https:\/\/[^)]+\.woff2)\)/)?.[1];
  const fname = url && fixtureManifest.files?.[url];
  if (fam && fname) fixtureEntries.set(fname, { fam, weight });
}

function checkFontDir(dir, sourceMap, label) {
  if (!fs.existsSync(dir)) {
    issues.push(`Missing font directory: ${dir}`);
    return;
  }
  const entries = fs.readdirSync(dir).filter(f => f.endsWith('.woff2')).sort();
  if (!entries.length) issues.push(`No .woff2 files found in ${dir}`);
  for (const file of entries) {
    const meta = sourceMap.get(file);
    if (!meta) {
      issues.push(`${dir}/${file} has no font-family mapping in ${label}.`);
      continue;
    }
    const escaped = meta.fam.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`^\\d+\\s+${escaped}(?:\\s+(?:Regular|Medium))?\\s+fonts/([a-z0-9-]+-OFL\\.txt)$`, 'mi');
    const match = notice.match(regex);
    if (!match) {
      issues.push(`${dir}/${file} (${meta.fam} ${meta.weight ?? ''}) has no matching family/OFL entry in NOTICE.`);
    }
  }
}

checkFontDir('fonts', cssEntries, 'styles/fonts.css');
checkFontDir('tests/fixtures/fonts', fixtureEntries, 'tests/fixtures/fonts/manifest.json');

// 3. Verify every OFL text referenced in NOTICE exists and no orphan OFL file exists
const referencedOfl = new Set();
for (const m of notice.matchAll(/\bfonts\/([a-z0-9-]+-OFL\.txt)\b/gi)) {
  const rel = 'fonts/' + m[1];
  referencedOfl.add(rel);
  if (!fs.existsSync(rel)) issues.push(`NOTICE references missing license text: ${rel}`);
  else if (!/OPEN FONT LICENSE/i.test(fs.readFileSync(rel, 'utf8'))) {
    issues.push(`${rel} does not appear to contain SIL Open Font License text.`);
  }
}

for (const file of fs.readdirSync('fonts').filter(f => f.endsWith('.txt')).sort()) {
  const rel = 'fonts/' + file;
  if (!referencedOfl.has(rel)) issues.push(`License file ${rel} is not referenced in NOTICE.`);
}

if (issues.length) {
  console.error('Font notice verification failed:\n' + issues.map(i => '- ' + i).join('\n'));
  process.exit(1);
}

console.log(`Verified notices and OFL texts for ${cssEntries.size} fonts and ${fixtureEntries.size} fixture fonts.`);
