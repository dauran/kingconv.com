/**
 * Serves dist/ like GitHub Pages: in the BASE_PATH folder, compressed, with the 404 page.
 * Usage: bun scripts/serve.ts [port]
 */
import { join, normalize } from 'node:path';

const root = 'dist';
const base = `${(process.env.BASE_PATH ?? '/').replace(/\/*$/, '')}/`;
const port = Number(process.argv[2] ?? 4400);

Bun.serve({
  port,
  async fetch(request) {
    const path = decodeURIComponent(new URL(request.url).pathname);
    const inside = path.startsWith(base) ? normalize(path.slice(base.length)) : undefined;
    let status = 200;
    let file = Bun.file(
      join(root, inside === undefined || inside.startsWith('..') ? '404.html' : inside),
    );
    if (inside === '.' || inside?.endsWith('/')) file = Bun.file(join(root, inside, 'index.html'));
    if (inside === undefined || !(await file.exists())) {
      status = 404;
      file = Bun.file(join(root, '404.html'));
    }
    return new Response(Bun.gzipSync(await file.bytes()), {
      status,
      headers: {
        'Content-Type': file.type,
        'Content-Encoding': 'gzip',
        'Cache-Control': 'max-age=600',
      },
    });
  },
});
console.log(`http://localhost:${port}${base}`);
