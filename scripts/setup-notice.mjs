// Shown on Render until a disk is attached. Render accepts a disk only on a paid plan, and a failing
// deploy can get in the way of upgrading, so this keeps the deploy alive. It saves nothing.
import { createServer } from "node:http";

const page = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>PEVG</title>
<body style="margin:0;padding:3rem 1.5rem;background:#0B1F3A;color:#fff;font:1.125rem/1.6 system-ui,sans-serif">
<h1>PEVG</h1><p>This site is being set up. Please check back soon.</p><p>Site owner: the next step is in the deploy log.</p>`;

createServer((_, response) => {
  response.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" });
  response.end(page);
}).listen(Number(process.env.PORT) || 3000, "0.0.0.0", () => {
  console.log("Until then, visitors see a short notice instead of the site.");
});
for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => process.exit(0));
