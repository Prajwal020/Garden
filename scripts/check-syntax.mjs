import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const roots = ['playwright.config.js', 'playwright.compat.config.js', 'sw.js'];
const dirs = ['src', 'scripts', 'tests'];

function walk(dir, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'goldens') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(?:js|mjs)$/.test(entry.name)) out.push(full);
  }
}

const files = roots.filter(f => fs.existsSync(f));
for (const dir of dirs) walk(dir, files);
files.sort();

for (const file of files) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}

console.log(`Syntax checked ${files.length} JavaScript files.`);
