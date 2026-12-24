import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(rootDir, 'dist');

const STATIC_ENTRIES = ['index.html', 'robots.txt', 'css', 'js'];

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

let fileCount = 0;

function copyRecursive(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
    return;
  }
  fs.copyFileSync(src, dest);
  fileCount += 1;
}

for (const entry of STATIC_ENTRIES) {
  const srcPath = path.join(rootDir, entry);
  if (!fs.existsSync(srcPath)) {
    throw new Error(`Missing required static entry: ${entry}`);
  }
  copyRecursive(srcPath, path.join(outDir, entry));
}

console.log(`Static production build complete: ${fileCount} files copied to dist/`);
