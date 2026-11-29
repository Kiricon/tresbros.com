import fs from 'node:fs';
import path from 'node:path';
import { DIST, build } from './build.mjs';
import { createStaticServer } from './serve.mjs';

// Pre-existing broken links/images already 404 on live tresbros.com (from the legacy Yahoo/Geocities import).
// Listed here as warnings so `npm run check` catches any *new* regressions without blocking build cleanup.
const KNOWN_LEGACY_BROKEN = new Set([
  '/imgs/LIH_kauai-marriott-resort-beach_5.jpg',
  '/imgs/Napali2.jpg',
  '/imgs/arkansaspair.jpg',
  '/imgs/balitour.jpg',
  '/imgs/barbfamily.jpg',
  '/imgs/boatpeople.jpg',
  '/imgs/brailefriends.jpg',
  '/imgs/bruck.jpg',
  '/imgs/chickfamily.jpg',
  '/imgs/fishing.jpg',
  '/imgs/floridafamily.jpg',
  '/imgs/goodfriends.jpg',
  '/imgs/goodfriends02.jpg',
  '/imgs/hispanicvisitor.jpg',
  '/imgs/hula_dancer.jpg',
  '/imgs/scuba.jpg',
  '/letter02',
  '/newart',
  '/newart01',
  '/newart02',
]);

const FORBIDDEN_IN_DIST = [
  'package.json',
  'package-lock.json',
  'firebase.json',
  'README.md',
  'scss',
  'scripts',
  'gulpfile.js',
  '.DS_Store',
  '.sass-cache',
];

function extractHtmlRefs(html) {
  const refs = [];
  const re = /\b(?:href|src|background)\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s"'=<>`]+))/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    refs.push((m[1] || m[2] || m[3]).trim());
  }
  return refs;
}

function extractCssUrls(css) {
  const refs = [];
  const re = /url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi;
  let m;
  while ((m = re.exec(css)) !== null) {
    refs.push(m[2].trim());
  }
  return refs;
}

function isLocalRef(ref) {
  if (!ref) return false;
  if (/^(?:https?:|\/\/|mailto:|tel:|javascript:|data:|#)/i.test(ref)) return false;
  return true;
}

const stats = build({ clean: true });
console.log(`Built dist/: ${stats.htmlCount} HTML, ${stats.cssCount} CSS, ${stats.imgCount} images.`);

const errors = [];
const legacyWarnings = new Set();

for (const name of FORBIDDEN_IN_DIST) {
  if (fs.existsSync(path.join(DIST, name))) {
    errors.push(`Forbidden file/dir leaked into dist/: ${name}`);
  }
}

const { server } = createStaticServer(DIST, { liveReload: false });
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;

try {
  const htmlFiles = fs.readdirSync(DIST).filter((f) => f.endsWith('.html')).sort();
  if (htmlFiles.length === 0) {
    errors.push('No HTML files found in dist/');
  }

  const refsToCheck = new Map(); // resolvedPath -> Set(sourceFile)

  for (const file of htmlFiles) {
    const pageUrl = `${baseUrl}/${file}`;
    const res = await fetch(pageUrl);
    if (res.status !== 200) {
      errors.push(`Page ${file} returned HTTP ${res.status}`);
      continue;
    }
    const html = await res.text();
    for (const ref of extractHtmlRefs(html)) {
      if (!isLocalRef(ref)) continue;
      const resolved = new URL(ref, pageUrl).pathname;
      if (!refsToCheck.has(resolved)) refsToCheck.set(resolved, new Set());
      refsToCheck.get(resolved).add(file);
    }
  }

  const cssDir = path.join(DIST, 'css');
  if (fs.existsSync(cssDir)) {
    for (const file of fs.readdirSync(cssDir).filter((f) => f.endsWith('.css')).sort()) {
      const cssUrl = `${baseUrl}/css/${file}`;
      const res = await fetch(cssUrl);
      if (res.status !== 200) {
        errors.push(`Stylesheet css/${file} returned HTTP ${res.status}`);
        continue;
      }
      const css = await res.text();
      for (const ref of extractCssUrls(css)) {
        if (!isLocalRef(ref)) continue;
        const resolved = new URL(ref, cssUrl).pathname;
        if (!refsToCheck.has(resolved)) refsToCheck.set(resolved, new Set());
        refsToCheck.get(resolved).add(`css/${file}`);
      }
    }
  }

  let checkedOk = 0;
  for (const [pathname, sources] of [...refsToCheck.entries()].sort()) {
    const res = await fetch(`${baseUrl}${pathname}`);
    if (res.status === 200) {
      checkedOk += 1;
    } else if (KNOWN_LEGACY_BROKEN.has(pathname)) {
      legacyWarnings.add(`${pathname} (referenced in ${[...sources].join(', ')})`);
    } else {
      errors.push(`HTTP ${res.status} for ${pathname} (referenced in ${[...sources].join(', ')})`);
    }
  }

  console.log(`Checked ${htmlFiles.length} pages and ${refsToCheck.size} local asset/link targets (${checkedOk} OK).`);
  if (legacyWarnings.size > 0) {
    console.log(`Note: ${legacyWarnings.size} pre-existing legacy broken link/image refs (also 404 on live):`);
    for (const w of legacyWarnings) {
      console.log(`  [legacy-404] ${w}`);
    }
  }
} finally {
  server.close();
}

if (errors.length > 0) {
  console.error('\nCheck FAILED:');
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log('Check PASSED.');
