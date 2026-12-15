import { readdirSync, writeFileSync } from 'node:fs';

// Regenerate only when adding, renaming or removing an application asset.
export function offlineFiles() {
  const files = readdirSync('.').filter(name => name.endsWith('.html'));
  for (const dir of ['src','fonts','styles']) {
    for (const path of readdirSync(dir,{recursive:true})) {
      if (/\.(js|css|woff2|txt)$/.test(path)) files.push(dir + '/' + path.replaceAll('\\','/'));
    }
  }
  return [...files,'favicon.svg'].sort();
}

if (process.argv.includes('--write')) {
  writeFileSync('offline.json',JSON.stringify(offlineFiles(),null,2) + '\n');
}
