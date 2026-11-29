import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DIST = path.join(ROOT, 'dist');
const SCSS_DIR = path.join(ROOT, 'scss');
const IMGS_DIR = path.join(ROOT, 'imgs');

export function compileSass() {
  const outCssDir = path.join(DIST, 'css');
  fs.mkdirSync(outCssDir, { recursive: true });
  const files = fs.readdirSync(SCSS_DIR).filter(
    (name) => name.endsWith('.scss') && !name.startsWith('_'),
  );
  for (const file of files) {
    const src = path.join(SCSS_DIR, file);
    const out = path.join(outCssDir, file.replace(/\.scss$/, '.css'));
    const result = sass.compile(src, { style: 'compressed' });
    fs.writeFileSync(out, result.css);
  }
  return files.length;
}

export function copyHtml() {
  fs.mkdirSync(DIST, { recursive: true });
  const htmlFiles = fs.readdirSync(ROOT).filter((name) => name.endsWith('.html'));
  for (const file of htmlFiles) {
    fs.copyFileSync(path.join(ROOT, file), path.join(DIST, file));
  }
  return htmlFiles.length;
}

function copyDirClean(srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  let count = 0;
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      count += copyDirClean(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
      count += 1;
    }
  }
  return count;
}

export function copyImgs() {
  return copyDirClean(IMGS_DIR, path.join(DIST, 'imgs'));
}

export function build({ clean = true } = {}) {
  if (clean) {
    fs.rmSync(DIST, { recursive: true, force: true });
  }
  fs.mkdirSync(DIST, { recursive: true });
  const htmlCount = copyHtml();
  const cssCount = compileSass();
  const imgCount = copyImgs();
  return { htmlCount, cssCount, imgCount };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { htmlCount, cssCount, imgCount } = build({ clean: true });
  console.log(`Built dist/: ${htmlCount} HTML pages, ${cssCount} stylesheets, ${imgCount} images.`);
}
