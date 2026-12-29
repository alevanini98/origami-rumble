// Prepara _site/ con i soli file da pubblicare e scrive nel service worker l'elenco e la versione.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(ROOT, '_site');
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT);
for (const f of ['index.html', 'manifest.webmanifest', 'css', 'js', 'lib', 'icons']) fs.cpSync(path.join(ROOT, f), path.join(OUT, f), { recursive: true });
const files = fs.readdirSync(OUT, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => path.relative(OUT, path.join(e.parentPath, e.name)).split(path.sep).join('/')).filter(f => !f.endsWith('.txt')).sort();
const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), h = crypto.createHash('sha256').update(sw); for (const f of files) h.update(f).update(fs.readFileSync(path.join(OUT, f)));
const version = h.digest('hex').slice(0, 12), line = "const VERSION = 'dev', FILES = [];";
if (!sw.includes(line)) throw new Error('sw.js: riga di VERSION non trovata');
fs.writeFileSync(path.join(OUT, 'sw.js'), sw.replace(line, `const VERSION = '${version}', FILES = ${JSON.stringify(['./', ...files.filter(f => f !== 'index.html')])};`));
const kb = files.reduce((a, f) => a + fs.statSync(path.join(OUT, f)).size, 0) / 1024 | 0;
console.log(`_site pronta: ${files.length} file, ${kb} KB, versione ${version}`);
