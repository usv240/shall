import { describe, expect, it } from "vitest";
import { checkManifest, parseManifest } from "../../repo-check/manifest.ts";
import { memoryRepoReader } from "../../repo-check/repo-reader.ts";
import { sha256Hex, utf8 } from "../arbitraries.ts";

const H1 = "a".repeat(64);
const H2 = "b".repeat(64);
const lf = ["# Sources", "", "```sha256", `${H1}  docs/sources/one.txt`, `${H2}  docs/sources/two.pdf`, "```", ""].join("\n");

describe("parseManifest (revision 2, item 6)", () => {
  it("reads the sha256 block", () => {
    const m = parseManifest(lf);
    expect(m.failures).toEqual([]);
    expect(m.entries).toEqual([
      { sha256: H1, path: "docs/sources/one.txt" },
      { sha256: H2, path: "docs/sources/two.pdf" },
    ]);
  });

  it("gives the same result for LF and CRLF line endings", () => {
    expect(parseManifest(lf.replace(/\n/g, "\r\n"))).toEqual(parseManifest(lf));
  });

  it("reports a missing block", () => {
    expect(parseManifest("# Sources\n\nno block\n").failures.map((f) => f.code)).toEqual(["manifest_block_missing"]);
  });

  it("reports a second block", () => {
    const two = `${lf}\n\`\`\`sha256\n${H1}  docs/sources/x.txt\n\`\`\`\n`;
    expect(parseManifest(two).failures.map((f) => f.code)).toContain("manifest_block_duplicate");
  });

  it("reports malformed lines", () => {
    for (const bad of [
      `${"a".repeat(63)}  docs/sources/x.txt`,
      `${"A".repeat(64)}  docs/sources/x.txt`,
      `${H1} docs/sources/x.txt`,
      `${H1}  `,
    ]) {
      const text = ["```sha256", bad, "```"].join("\n");
      expect(parseManifest(text).failures.map((f) => f.code)).toEqual(["bad_manifest_line"]);
    }
  });

  it("reports a path listed twice", () => {
    const text = ["```sha256", `${H1}  docs/sources/x.txt`, `${H2}  docs/sources/x.txt`, "```"].join("\n");
    expect(parseManifest(text).failures.map((f) => f.code)).toEqual(["duplicate_manifest_path"]);
  });
});

describe("checkManifest", () => {
  it("R2.6: passes when every listed file exists with its hash", async () => {
    const a = utf8("alpha");
    const md = ["```sha256", `${sha256Hex(a)}  docs/sources/a.txt`, "```"].join("\r\n");
    const reader = memoryRepoReader(new Map([["docs/sources/a.txt", a], ["docs/sources.md", utf8(md)]]));
    expect(await checkManifest(reader)).toEqual([]);
  });

  it("R2.6: reports a missing docs/sources.md", async () => {
    const reader = memoryRepoReader(new Map([["docs/sources/a.txt", utf8("alpha")]]));
    expect((await checkManifest(reader)).map((f) => f.code)).toContain("manifest_missing");
  });
});
