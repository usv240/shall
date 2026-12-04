// Workspace layout (spec 02, task 5): the server package, the skeleton subpaths and the pinned
// dependencies. See design.md, "Overview" (the code layout) and "Server package". Task 5.2 makes
// these tests pass.
//
// Requirement to test map:
//   R14.1      network and AWS code sits in the server package only: the import rules for
//              skeleton/src, skeleton/html and skeleton/browser, no skeleton code imports
//              @shall/server, the server package and its pins, and server/src/index.ts starts with
//              import "server-only" (D17, D27).
//   Workspace  the root workspaces, the @shall/skeleton subpath exports, the parse5 pin (D3, D27)
//              and the import scanner these rules rely on.
//   R14.2      the 2 SDK cases live in network-guard.test.ts.
//
// Import rules. A specifier is "relative" when it starts with "./" or "../". Every other specifier
// names a package, and a Node builtin ("node:fs", or "fs" alone) counts as a package. So:
// - skeleton/src imports only files inside skeleton/src. Spec 01's design says src has no runtime
//   dependencies and no I/O, and only repo-check imports Node modules, so node: imports are refused;
// - skeleton/html imports files inside skeleton/html or skeleton/src, and the package parse5;
// - skeleton/browser imports files inside skeleton/browser or skeleton/src, and @shall/skeleton
//   itself (its root export is skeleton/src/index.ts). No other package and no Node builtin;
// - no file under skeleton/, outside skeleton/test and node_modules, imports @shall/server or a file
//   under server/.
// The scan reads import and export-from statements, side-effect imports, dynamic import() and
// require() calls, with comments removed. A dynamic import with a computed specifier cannot be
// checked, so it is refused in skeleton/src, skeleton/html and skeleton/browser. The no-server rule
// lets it pass, because repo-check loads the app pack registries that way. Type-only imports count
// like any other import. Test files under skeleton/test are outside these rules.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { isBuiltin } from "node:module";
import { dirname, extname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const SKELETON = join(ROOT, "skeleton");
const SERVER = join(ROOT, "server");
const SRC = join(SKELETON, "src");
const HTML = join(SKELETON, "html");
const BROWSER = join(SKELETON, "browser");
const EMPTY = join(SKELETON, "test", "setup", "empty.ts");

const SOURCE_EXTS = new Set([".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs", ".cjs"]);
const SKIP_DIRS = new Set(["node_modules", ".git", ".next", ".amplify"]);

/** The server-only packages and their exact versions (design.md, "Server package" and "PDF reading"). */
const SERVER_PINS: Readonly<Record<string, string>> = {
  "pdfjs-dist": "6.5.438",
  "pdf-lib": "1.17.1",
  "@aws-sdk/client-textract": "3.1172.0",
  "@aws-sdk/client-bedrock-runtime": "3.1172.0",
  "server-only": "0.0.1",
};

const PARSE5_VERSION = "8.1.1";
const EXACT_VERSION = /^\d+\.\d+\.\d+$/;
const DEPENDENCY_FIELDS = ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"] as const;

interface PackageJson {
  readonly name?: string;
  readonly private?: boolean;
  readonly license?: string;
  readonly workspaces?: unknown;
  readonly exports?: Record<string, string>;
  readonly dependencies?: Record<string, string>;
  readonly devDependencies?: Record<string, string>;
  readonly peerDependencies?: Record<string, string>;
  readonly optionalDependencies?: Record<string, string>;
}

function readJson(path: string): PackageJson | undefined {
  if (!existsSync(path)) return undefined;
  return JSON.parse(readFileSync(path, "utf8")) as PackageJson;
}

/** Every file under `dir` with a source extension, skipping node_modules and the names in `skip`. */
function sourceFiles(dir: string, skip: ReadonlySet<string> = new Set()): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const name of readdirSync(dir).sort()) {
    if (SKIP_DIRS.has(name) || skip.has(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...sourceFiles(path));
    else if (SOURCE_EXTS.has(extname(name))) out.push(path);
  }
  return out;
}

/** Every package.json in the repository, outside node_modules and .git. */
function packageJsonFiles(dir: string = ROOT): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir).sort()) {
    if (SKIP_DIRS.has(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...packageJsonFiles(path));
    else if (name === "package.json") out.push(path);
  }
  return out;
}

/**
 * Removes comments and keeps strings. A quote or apostrophe string ends at its closing quote or at
 * the end of the line, so a quote inside a regular expression literal can hide at most one line.
 */
function stripComments(src: string): string {
  let out = "";
  let i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i]!;
    const d = src[i + 1];
    if (c === "/" && d === "/") {
      while (i < n && src[i] !== "\n") i++;
      continue;
    }
    if (c === "/" && d === "*") {
      const end = src.indexOf("*/", i + 2);
      const stop = end === -1 ? n : end + 2;
      out += src.slice(i, stop).replace(/[^\n]/g, " ");
      i = stop;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") {
      let j = i + 1;
      while (j < n && src[j] !== c && (c === "`" || src[j] !== "\n")) {
        if (src[j] === "\\") j++;
        j++;
      }
      out += src.slice(i, Math.min(j + 1, n));
      i = j + 1;
      continue;
    }
    out += c;
    i++;
  }
  return out;
}

interface ScannedImports {
  /** Each literal specifier, in the order found. */
  readonly specifiers: readonly string[];
  /** The number of dynamic import() calls whose specifier is not a plain string literal. */
  readonly computed: number;
}

const FROM_RE = /\b(?:import|export)\b[^;"'`]*?\bfrom\s*(["'])([^"'\n]+)\1/g;
const SIDE_EFFECT_RE = /\bimport\s*(["'])([^"'\n]+)\1/g;
const DYNAMIC_RE = /\bimport\s*\(\s*(["'])([^"'\n]+)\1\s*[,)]/g;
const ANY_DYNAMIC_RE = /\bimport\s*\(/g;
const REQUIRE_RE = /\brequire\s*\(\s*(["'])([^"'\n]+)\1\s*\)/g;

function scanImports(source: string): ScannedImports {
  const code = stripComments(source);
  const found: { readonly at: number; readonly spec: string }[] = [];
  for (const re of [FROM_RE, SIDE_EFFECT_RE, DYNAMIC_RE, REQUIRE_RE]) {
    for (const m of code.matchAll(re)) found.push({ at: m.index, spec: m[2]! });
  }
  found.sort((a, b) => a.at - b.at);
  const dynamicTotal = [...code.matchAll(ANY_DYNAMIC_RE)].length;
  const dynamicLiteral = [...code.matchAll(DYNAMIC_RE)].length;
  return { specifiers: found.map((f) => f.spec), computed: dynamicTotal - dynamicLiteral };
}

function isRelative(spec: string): boolean {
  return spec.startsWith("./") || spec.startsWith("../");
}

/** The package a bare specifier names. A Node builtin is written with the node: prefix. */
function packageName(spec: string): string {
  if (spec.startsWith("node:")) return spec;
  if (isBuiltin(spec)) return `node:${spec}`;
  const parts = spec.split("/");
  return spec.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0]!;
}

function isInside(dir: string, path: string): boolean {
  const rel = relative(dir, path);
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
}

function repoPath(path: string): string {
  return relative(ROOT, path).split("\\").join("/");
}

/** Returns a reason when `spec`, imported by `file`, breaks the rule, or null when it is allowed. */
type ImportRule = (spec: string, file: string) => string | null;

function relativeWithin(dirs: readonly string[]): ImportRule {
  return (spec, file) => {
    const target = resolve(dirname(file), spec);
    return dirs.some((d) => isInside(d, target)) ? null : `relative import outside ${dirs.map(repoPath).join(" and ")}`;
  };
}

/** Every rule break in the files under `dirs`, as "file: specifier (reason)". */
function breaks(files: readonly string[], rule: ImportRule, refuseComputed: boolean): string[] {
  const out: string[] = [];
  for (const file of files) {
    const { specifiers, computed } = scanImports(readFileSync(file, "utf8"));
    for (const spec of specifiers) {
      const reason = rule(spec, file);
      if (reason !== null) out.push(`${repoPath(file)}: "${spec}" (${reason})`);
    }
    // Spec 09 R7.2: dom.ts may load pdf.js, from the App's own pdf/ folder, with one computed import.
    const allowed = repoPath(file) === "skeleton/browser/dom.ts" && /import\(new URL\(PDF_MODULE, APP_SCRIPT\)\.href\)/u.test(readFileSync(file, "utf8")) ? 1 : 0;
    if (refuseComputed && computed > allowed) out.push(`${repoPath(file)}: ${computed} dynamic import(s) with a computed specifier`);
  }
  return out;
}

const srcRule: ImportRule = (spec, file) =>
  isRelative(spec) ? relativeWithin([SRC])(spec, file) : `imports the package ${packageName(spec)}`;

const htmlRule: ImportRule = (spec, file) => {
  if (isRelative(spec)) return relativeWithin([HTML, SRC])(spec, file);
  return packageName(spec) === "parse5" ? null : `imports the package ${packageName(spec)}`;
};

const browserRule: ImportRule = (spec, file) => {
  if (isRelative(spec)) return relativeWithin([BROWSER, SRC])(spec, file);
  return spec === "@shall/skeleton" ? null : `imports ${spec}, not @shall/skeleton`;
};

const noServerRule: ImportRule = (spec, file) => {
  if (isRelative(spec)) return isInside(SERVER, resolve(dirname(file), spec)) ? "relative import into server/" : null;
  return packageName(spec) === "@shall/server" ? "imports @shall/server" : null;
};

describe("Workspace: the import scanner", () => {
  it("Workspace: the import scanner finds static, export-from, side-effect, dynamic and require specifiers, and skips comments", () => {
    const sample = [
      '// import { gone } from "in-a-line-comment";',
      '/* import "in-a-block-comment"; */',
      'import a, { b } from "pkg-a";',
      'import type { T } from "@scope/pkg-b/sub";',
      "import {",
      "  c,",
      '} from "./local.ts";',
      'export * from "../up.ts";',
      'export { d } from "node:fs";',
      'import "side-effect";',
      'const e = await import("dyn");',
      'const f = require("req");',
      "const g = await import(name);",
    ].join("\n");
    const scanned = scanImports(sample);
    expect(scanned.specifiers).toEqual([
      "pkg-a",
      "@scope/pkg-b/sub",
      "./local.ts",
      "../up.ts",
      "node:fs",
      "side-effect",
      "dyn",
      "req",
    ]);
    expect(scanned.computed).toBe(1);
  });

  it("Workspace: packageName treats node: and bare Node builtins as packages and keeps the scope", () => {
    expect(packageName("node:fs/promises")).toBe("node:fs/promises");
    expect(packageName("fs")).toBe("node:fs");
    expect(packageName("@aws-sdk/client-textract/dist")).toBe("@aws-sdk/client-textract");
    expect(packageName("parse5/dist/index.js")).toBe("parse5");
  });
});

describe("Workspace: root workspaces and @shall/skeleton subpaths", () => {
  it('Workspace: the root package.json workspaces are exactly "skeleton" and "server"', () => {
    const root = readJson(join(ROOT, "package.json"));
    expect(root?.workspaces).toEqual(["skeleton", "server"]);
  });

  it("Workspace: @shall/skeleton exports ./html and ./browser, and spec 01's . and ./repo-check stay", () => {
    const pkg = readJson(join(SKELETON, "package.json"));
    expect(pkg?.name).toBe("@shall/skeleton");
    expect(pkg?.exports).toMatchObject({
      ".": "./src/index.ts",
      "./repo-check": "./repo-check/index.ts",
      "./html": "./html/index.ts",
      "./browser": "./browser/index.ts",
    });
    for (const target of Object.values(pkg?.exports ?? {})) {
      expect(existsSync(join(SKELETON, target)), `${target} exists`).toBe(true);
    }
  });

  it.each([
    ["@shall/skeleton", "containsVerbatim"],
    ["@shall/skeleton/repo-check", "checkRepository"],
  ])("Workspace: spec 01's export %s still resolves and loads", async (specifier, name) => {
    const mod = (await import(/* @vite-ignore */ specifier)) as Record<string, unknown>;
    expect(typeof mod[name]).toBe("function");
  });

  it.each(["@shall/skeleton/html", "@shall/skeleton/browser"])(
    "Workspace: the new export %s resolves and loads",
    async (specifier) => {
      const mod = (await import(/* @vite-ignore */ specifier)) as Record<string, unknown>;
      expect(typeof mod).toBe("object");
    },
  );

  it(`Workspace: skeleton/package.json pins parse5 at exactly ${PARSE5_VERSION}`, () => {
    const pkg = readJson(join(SKELETON, "package.json"));
    expect(pkg?.dependencies?.["parse5"]).toBe(PARSE5_VERSION);
  });
});

describe("R14.1: import rules for the skeleton", () => {
  it("R14.1: skeleton/src imports no package, Node builtins included", () => {
    const files = sourceFiles(SRC);
    expect(files.length).toBeGreaterThan(0);
    expect(breaks(files, srcRule, true)).toEqual([]);
  });

  it("R14.1: skeleton/html imports only parse5", () => {
    const files = sourceFiles(HTML);
    expect(files.length, "skeleton/html holds source files").toBeGreaterThan(0);
    expect(breaks(files, htmlRule, true)).toEqual([]);
  });

  it("R14.1: skeleton/browser imports only from skeleton/src, by relative path or through @shall/skeleton, and no other package", () => {
    const files = sourceFiles(BROWSER);
    expect(files.length).toBeGreaterThan(0);
    expect(breaks(files, browserRule, true)).toEqual([]);
  });

  it("R14.1: nothing under skeleton/, outside skeleton/test, imports @shall/server", () => {
    const files = sourceFiles(SKELETON, new Set(["test"]));
    expect(files.length).toBeGreaterThan(0);
    expect(breaks(files, noServerRule, false)).toEqual([]);
  });

  it("R14.1: the root export @shall/skeleton points at skeleton/src, so browser imports through it stay inside skeleton/src", () => {
    const pkg = readJson(join(SKELETON, "package.json"));
    const target = pkg?.exports?.["."];
    expect(target).toBeDefined();
    expect(isInside(SRC, join(SKELETON, target ?? ""))).toBe(true);
  });
});

describe("R14.1: the server package", () => {
  it("R14.1: server/package.json has name @shall/server, private true and licence Apache-2.0", () => {
    const pkg = readJson(join(SERVER, "package.json"));
    expect(pkg, "server/package.json exists").toBeDefined();
    expect(pkg?.name).toBe("@shall/server");
    expect(pkg?.private).toBe(true);
    expect(pkg?.license).toBe("Apache-2.0");
  });

  it.each(Object.entries(SERVER_PINS))(
    "R14.1: server/package.json pins %s at exactly %s, with no ^ or ~",
    (name, version) => {
      const pkg = readJson(join(SERVER, "package.json"));
      const found = pkg?.dependencies?.[name];
      expect(found).toBe(version);
      expect(found).toMatch(EXACT_VERSION);
    },
  );

  it("R14.1: no package.json other than server/package.json names a server-only package", () => {
    const serverPkg = join(SERVER, "package.json");
    const found: string[] = [];
    for (const file of packageJsonFiles()) {
      if (resolve(file) === resolve(serverPkg)) continue;
      const pkg = readJson(file)!;
      for (const field of DEPENDENCY_FIELDS) {
        for (const name of Object.keys(pkg[field] ?? {})) {
          if (name in SERVER_PINS) found.push(`${repoPath(file)}: ${field}.${name}`);
        }
      }
    }
    expect(found).toEqual([]);
  });

  it('R14.1: server/src/index.ts starts with import "server-only", after any header comment', () => {
    const index = join(SERVER, "src", "index.ts");
    expect(existsSync(index), "server/src/index.ts exists").toBe(true);
    const code = stripComments(readFileSync(index, "utf8").replace(/^\uFEFF/, "")).trimStart();
    expect(code).toMatch(/^import\s*["']server-only["']\s*;?/);
  });

  it("R14.1: vitest.config.ts aliases server-only to skeleton/test/setup/empty.ts", async () => {
    expect(existsSync(EMPTY), "skeleton/test/setup/empty.ts exists").toBe(true);
    const config = (await import("../../../vitest.config.ts")).default as {
      resolve?: { alias?: unknown };
      test?: { alias?: unknown };
    };
    const targets: string[] = [];
    for (const alias of [config.resolve?.alias, config.test?.alias]) {
      if (Array.isArray(alias)) {
        for (const entry of alias as { find: unknown; replacement: string }[]) {
          if (entry.find === "server-only") targets.push(entry.replacement);
        }
      } else if (alias !== null && typeof alias === "object") {
        const replacement = (alias as Record<string, string>)["server-only"];
        if (replacement !== undefined) targets.push(replacement);
      }
    }
    expect(targets.length, "one alias for server-only").toBe(1);
    expect(resolve(ROOT, targets[0]!)).toBe(resolve(EMPTY));
  });

  it("R14.1: under Vitest, importing server-only loads the empty file, which has no exports", async () => {
    const specifier = "server-only";
    const mod = (await import(/* @vite-ignore */ specifier)) as Record<string, unknown>;
    expect(Object.keys(mod)).toEqual([]);
  });
});

// Spec 03, task 1: the configuration for the Apps and the browser-only files.
import { describe as describe03, expect as expect03, it as it03 } from "vitest";
import { existsSync as existsSync03, readFileSync as readFileSync03 } from "node:fs";
import { fileURLToPath as fileURLToPath03 } from "node:url";
const ROOT03 = fileURLToPath03(new URL("../../../", import.meta.url));
const read03 = (rel: string) => readFileSync03(ROOT03 + rel, "utf8");
describe03("Workspace: spec 03 configuration", () => {
  it03("Workspace: vitest.config.ts includes apps/*/test/**/*.test.ts", () => {
    expect03(read03("vitest.config.ts")).toContain('"apps/*/test/**/*.test.ts"');
  });
  it03("Workspace: tsconfig.json includes apps and excludes the 2 DOM paths", () => {
    const t = JSON.parse(read03("tsconfig.json")) as { include: string[]; exclude?: string[] };
    expect03(t.include).toContain("apps");
    expect03(t.exclude ?? []).toEqual(expect03.arrayContaining(["skeleton/browser/dom.ts", "apps/*/src/main.ts", "skeleton/test/unit/shell-dom.test.ts"]));
  });
  it03("Workspace: tsconfig.browser.json extends the base, adds DOM and includes the 2 DOM paths", () => {
    expect03(existsSync03(ROOT03 + "tsconfig.browser.json")).toBe(true);
    const t = JSON.parse(read03("tsconfig.browser.json")) as { extends: string; compilerOptions: { lib: string[] }; include: string[] };
    expect03(t.extends).toBe("./tsconfig.base.json");
    expect03(t.compilerOptions.lib).toContain("DOM");
    // Revision 4 (design, "Help_Script and build"): help-dom.ts and root-main.ts are browser-only too.
    // Revision 5 (design, "Files"): so are prefs.ts and theme-boot.ts.
    expect03([...t.include].sort()).toEqual(["api/page/api-main.ts", "apps/*/src/main.ts", "e2e", "e2e-live", "playwright.config.ts", "playwright.live.config.ts", "skeleton/browser/dom.ts", "skeleton/browser/help-dom.ts", "skeleton/browser/prefs.ts", "skeleton/browser/root-main.ts", "skeleton/browser/theme-boot.ts", "skeleton/test/unit/shell-dom.test.ts"]);
  });
  it03("Workspace: the typecheck script checks both configurations", () => {
    const pkg = JSON.parse(read03("package.json")) as { scripts: Record<string, string> };
    expect03(pkg.scripts.typecheck).toBe("tsc -p tsconfig.json && tsc -p tsconfig.browser.json");
  });
});
