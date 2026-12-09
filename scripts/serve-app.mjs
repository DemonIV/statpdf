// Serves the app's static export (out/) the way the iOS app does, for a
// preview in a desktop browser: npm run preview:app [-- <dir> <port>].
//
// Paths are resolved as ios/App/App/CapacitorView.swift (StaticExportRouter)
// resolves them: /a/b -> a/b.html, then a/b/index.html, then 404.html; a path
// with an extension is served as it is. MIME types follow the extension, as
// in Capacitor's asset handler. Build with `npm run build:app -- --mock` to
// try purchases (the "App Store" is a confirm dialog).
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const root = process.argv[2] ?? "out";
const port = Number(process.argv[3] ?? 4321);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".txt": "text/plain",
  ".json": "application/json",
  ".wasm": "application/wasm",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
  ".gz": "application/gzip",
  ".bcmap": "application/octet-stream",
};

async function isFile(path) {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}

async function resolve(pathname) {
  const rel = normalize(decodeURIComponent(pathname)).replace(/^\/+/, "").replace(/\/+$/, "");
  if (rel === "") return "index.html";
  if (extname(rel)) return rel;
  for (const candidate of [`${rel}.html`, `${rel}/index.html`]) {
    if (await isFile(join(root, candidate))) return candidate;
  }
  return "404.html";
}

createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const rel = await resolve(url.pathname);
  try {
    const body = await readFile(join(root, rel));
    res.writeHead(200, { "Content-Type": types[extname(rel)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
}).listen(port, () => console.log(`App preview: http://localhost:${port} (serving ${root})`));
