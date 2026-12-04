// Bundles the 2 Lambda functions of the Shall API (spec 09) into api/dist/<name>/index.mjs.
// Usage: node api/build.mjs. The AWS SDK v3 clients are bundled, as the Lambda guide recommends, so a runtime update cannot change them.
import { rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "api", "dist");

export async function buildApi() {
  rmSync(OUT, { recursive: true, force: true });
  for (const name of ["check", "keys"]) {
    await build({
      entryPoints: [join(ROOT, "api", "src", `lambda-${name}.ts`)],
      outfile: join(OUT, name, "index.mjs"),
      bundle: true,
      platform: "node",
      target: "node24",
      format: "esm",
      // Some bundled SDK files call require(); an ES module has none, so the banner makes one.
      banner: { js: 'import { createRequire as __shallRequire } from "node:module"; const require = __shallRequire(import.meta.url);' },
      logLevel: "warning",
    });
  }
  return OUT;
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildApi().then((out) => process.stdout.write(`Built ${out}\n`));
}
