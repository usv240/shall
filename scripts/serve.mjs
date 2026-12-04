// A small static server for local use and the browser checks (spec 03 revision 2, R31.1).
// It listens on 127.0.0.1 only, serves files from one folder, lists no folder and refuses any
// path outside it. Usage: node scripts/serve.mjs <folder> <port>
import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

// Spec 09 R7.2: .mjs for the pdf.js files, as GitHub Pages serves them.
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".txt": "text/plain; charset=utf-8" };

/** The file for a request path, or null when the path leaves the folder or names no file. */
export function resolveRequest(root, urlPath) {
  let path;
  try {
    path = decodeURIComponent(urlPath.split("?")[0].split("#")[0]);
  } catch {
    return null;
  }
  if (path.includes("\0") || path.includes("\\") || path.split("/").includes("..")) return null;
  const base = resolve(root);
  let file = resolve(join(base, path));
  if (file !== base && !file.startsWith(base + sep)) return null;
  if (path.endsWith("/")) file = join(file, "index.html");
  return file;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = resolve(process.argv[2] ?? "dist");
  const port = Number(process.argv[3] ?? 4173);
  createServer((req, res) => {
    const file = resolveRequest(root, req.url ?? "/");
    let ok = false;
    try {
      ok = file !== null && statSync(file).isFile();
    } catch {
      ok = false;
    }
    if (!ok) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("Not found");
      return;
    }
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream", "cache-control": "no-store" });
    createReadStream(file).pipe(res);
  }).listen(port, "127.0.0.1", () => process.stdout.write(`Serving ${root} at http://127.0.0.1:${port}/\n`));
}