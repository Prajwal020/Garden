import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { posix } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
mkdirSync('dist', { recursive: true });
const read = file => readFileSync(file, 'utf8');

// Keep each module's native scope. Data URLs have no directory, so map
// the project's static relative imports to names in an inline import map.
function inlineModules(entry) {
  const imports = {};
  function visit(file) {
    if (file in imports) return file;
    imports[file] = null;
    const source = read(file).replace(
      /^(import\s+(?:[^'"]+?\s+from\s+)?)(['"])(\.\.?\/[^'"]+)\2/gm,
      (_, prefix, quote, specifier) => prefix + JSON.stringify(visit(posix.join(posix.dirname(file), specifier)))
    );
    imports[file] = 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
    return file;
  }
  visit(entry);
  return '<script type="importmap">' + JSON.stringify({ imports }) + '</script>\n' +
    '<script type="module">import ' + JSON.stringify(entry) + ';</script>';
}

const licenses = Object.fromEntries(readdirSync('fonts').filter(f => f.endsWith('-OFL.txt')).map(f => [f,read('fonts/' + f)]));
for (const file of readdirSync('.').filter(name => name.endsWith('.html'))) {
  const html = read(file)
    .replace('</head>', '<script id="font-licenses" type="application/json">' + JSON.stringify(licenses) + '</script>\n</head>')
    .replace('./favicon.svg', 'data:image/svg+xml;base64,' + readFileSync('favicon.svg').toString('base64'))
    .replace(/<link rel="stylesheet" href="\.\/(styles\/[^"]+)">/g, (_, css) => '<style>' + read(css).replace(
      /\.\.\/fonts\/([\w-]+\.woff2)/g, (_, name) => 'data:font/woff2;base64,' + readFileSync('fonts/' + name).toString('base64')
    ) + '</style>')
    .replace(/<script type="module" src="\.\/(src\/[^"]+)"><\/script>/, (_, entry) => inlineModules(entry));
  writeFileSync('dist/' + file, html);
}
