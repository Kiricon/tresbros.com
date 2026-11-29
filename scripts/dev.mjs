import fs from 'node:fs';
import path from 'node:path';
import { ROOT, DIST, build, compileSass, copyHtml, copyImgs } from './build.mjs';
import { createStaticServer } from './serve.mjs';

const port = Number(process.env.PORT || 3000);

const stats = build({ clean: true });
console.log(`Initial build: ${stats.htmlCount} HTML, ${stats.cssCount} CSS, ${stats.imgCount} images.`);

const { server, notifyReload } = createStaticServer(DIST, { liveReload: true });

server.listen(port, '127.0.0.1', () => {
  console.log(`tresbros.com dev server running at http://localhost:${port}`);
});

let timer = null;
function schedule(label, fn) {
  clearTimeout(timer);
  timer = setTimeout(() => {
    try {
      fn();
      console.log(`[rebuild] ${label}`);
      notifyReload();
    } catch (err) {
      console.error(`[rebuild error] ${label}:`, err.message);
    }
  }, 50);
}

fs.watch(ROOT, (_event, filename) => {
  if (filename && filename.endsWith('.html')) {
    schedule(filename, copyHtml);
  }
});

fs.watch(path.join(ROOT, 'scss'), { recursive: true }, (_event, filename) => {
  if (filename && filename.endsWith('.scss')) {
    schedule(`scss/${filename}`, compileSass);
  }
});

fs.watch(path.join(ROOT, 'imgs'), { recursive: true }, (_event, filename) => {
  if (filename && !path.basename(filename).startsWith('.')) {
    schedule(`imgs/${filename}`, copyImgs);
  }
});
