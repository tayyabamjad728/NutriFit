// Copies the built website (frontend) into backend/public so ONE server serves website + API.
// Run after `npm run build` in the frontend folder.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const frontend = path.join(here, '..', '..', 'frontend');
const target = path.join(here, '..', 'public');

// find a folder that contains the website's HTML page
function findShell(dir, depth = 0) {
  if (depth > 4 || !fs.existsSync(dir)) return null;
  const names = fs.readdirSync(dir);
  for (const wanted of ['_shell.html', 'index.html']) {
    if (names.includes(wanted)) return { dir, file: wanted };
  }
  for (const n of names) {
    const p = path.join(dir, n);
    if (n !== 'node_modules' && fs.statSync(p).isDirectory()) {
      const found = findShell(p, depth + 1);
      if (found) return found;
    }
  }
  return null;
}

const found = findShell(path.join(frontend, 'dist')) || findShell(path.join(frontend, '.output'));
if (!found) {
  console.error('Could not find the built website. Run "npm run build" inside the frontend folder first and check that it succeeds.');
  process.exit(1);
}
fs.rmSync(target, { recursive: true, force: true });
fs.cpSync(found.dir, target, { recursive: true });
if (found.file !== 'index.html') fs.copyFileSync(path.join(target, found.file), path.join(target, 'index.html'));
console.log(`Website copied from ${path.relative(path.join(here, '..', '..'), found.dir)} to backend/public (${found.file}).`);
