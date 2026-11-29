import { DIST, build } from './build.mjs';
import { createStaticServer } from './serve.mjs';

const port = Number(process.env.PORT || 4173);

const stats = build({ clean: true });
console.log(`Built dist/: ${stats.htmlCount} HTML, ${stats.cssCount} CSS, ${stats.imgCount} images.`);

const { server } = createStaticServer(DIST, { liveReload: false });
server.listen(port, '127.0.0.1', () => {
  console.log(`Previewing dist/ at http://localhost:${port}`);
});
