// Spec 03, the styles (R2.7, R2.9, R2.10; revision 2: R25.1, R25.2, R28.1 to R28.3).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrastRatio } from "../../browser/app-config.ts";

const CSS = readFileSync(new URL("../../browser/shell.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

interface Rule { readonly media: string | null; readonly sel: string; readonly decls: readonly string[] }
/** Rules at the top level and one level inside @media blocks. */
function parse(css: string): Rule[] {
  const out: Rule[] = [];
  let i = 0;
  const block = (media: string | null, end: number) => {
    while (i < end) {
      const open = css.indexOf("{", i);
      if (open < 0 || open >= end) break;
      const head = css.slice(i, open).trim();
      if (head.startsWith("@media")) {
        let depth = 1;
        let j = open + 1;
        while (depth > 0) {
          if (css[j] === "{") depth++;
          if (css[j] === "}") depth--;
          j++;
        }
        i = open + 1;
        block(head, j - 1);
        i = j;
        continue;
      }
      const close = css.indexOf("}", open);
      out.push({ media, sel: head, decls: css.slice(open + 1, close).split(";").map((d) => d.trim()).filter(Boolean) });
      i = close + 1;
    }
  };
  block(null, css.length);
  return out;
}
const RULES = parse(CSS);
/** Changed in revision 5 (R47.5): the night set is the rule html[data-theme="night"], not a media query. */
const NIGHT = 'html[data-theme="night"]';
/** Revision 3: the type scale and font stacks are custom properties too; colour tests read only the colours. */
const colours = (set: string | null) => Object.fromEntries(Object.entries(vars(set)).filter(([, v]) => /^#[0-9A-Fa-f]{6}$/.test(v)));
/** The custom properties of :root (null) or of the rule with the given selector, at the top level. */
const vars = (set: string | null) =>
  Object.fromEntries(RULES.filter((r) => r.media === null && r.sel === (set ?? ":root")).flatMap((r) => r.decls).filter((d) => d.startsWith("--")).map((d) => d.split(/:\s*/) as [string, string]));
/** Revision 5: backgrounds and the band colours, which are checked as pairs instead of against --bg. */
const NOT_TEXT = new Set(["--bg", "--accent", "--mark-bg", "--surface", "--pv-tint", "--band-fg", "--band-focus"]);

describe("Styles", () => {
  it("R2.7: body text is 16px or more with line height 1.5 or more", () => {
    const body = RULES.find((r) => r.sel === "body" && r.media === null)!;
    expect(body.decls).toContain("font-size: var(--size-body)");
    expect(vars(null)["--size-body"]).toBe("1rem");
    expect(body.decls).toContain("line-height: 1.5");
    for (const r of RULES) {
      for (const d of r.decls) {
        // Revision 3 (R37.4): a font-size is a custom property of the type scale, resolved here.
        if (d.startsWith("font-size")) expect(remOf(d.slice(d.indexOf(":") + 1)), `${r.sel} ${d}`).toBeGreaterThanOrEqual(1);
        const lh = /^line-height:\s*([0-9.]+)$/.exec(d);
        if (lh) expect(Number(lh[1]), `${r.sel} ${d}`).toBeGreaterThanOrEqual(1.5);
        else if (d.startsWith("line-height")) throw new Error(`line-height not unitless: ${d}`);
      }
    }
  });
  it("R2.9: every colour of the light set meets 4.5 to 1 with its background", () => {
    const light = colours(null);
    expect(light["--bg"]).toBe("#FFFFFF");
    for (const [k, v] of Object.entries(light)) if (!NOT_TEXT.has(k)) expect(contrastRatio(v, light["--bg"]!), k).toBeGreaterThanOrEqual(4.5);
    // Revision 3: --mark-bg is a background; the text on it must reach 4.5 to 1.
    expect(contrastRatio(light["--fg"]!, light["--mark-bg"]!)).toBeGreaterThanOrEqual(4.5);
  });
  it("R2.10: the styles hold no animation or transition", () => {
    expect(CSS).not.toMatch(/transition|animation|@keyframes/i);
  });
  it("R25.1: at 1024 px and wider the layout has 2 columns", () => {
    const wide = RULES.filter((r) => r.media !== null && /min-width:\s*1024px/.test(r.media));
    const layout = wide.find((r) => r.sel === ".layout")!;
    expect(layout.decls).toContain("display: grid");
    expect(layout.decls).toContain("grid-template-columns: minmax(0, 1fr) minmax(0, 1fr)");
    expect(wide.find((r) => r.sel === ".scope")!.decls).toContain("grid-column: 1 / -1");
  });
  it("R25.2: below 1024 px the layout has 1 column", () => {
    const narrow = RULES.filter((r) => r.media === null && r.sel === ".layout").flatMap((r) => r.decls);
    expect(narrow.some((d) => d.startsWith("grid-template-columns"))).toBe(false);
    // Revision 3: the Root_Page has its own 768 px query; no query but 1024 px may touch the App layout.
    const LAYOUT = /(^|,\s*)\.(layout|input-column|results-column|document-column|scope)\s*(,|$)/;
    expect(RULES.filter((r) => r.media !== null && !/^@media print/.test(r.media) && !/min-width:\s*1024px/.test(r.media)).every((r) => !LAYOUT.test(r.sel))).toBe(true);
  });
  it("R28.1: the dark set sets every colour of the light set", () => {
    // Changed in revision 5: the band colours sit on the accent, which is the same in both sets.
    const light = Object.keys(colours(null)).filter((k) => !["--accent", "--band-fg", "--band-focus"].includes(k)).sort();
    expect(Object.keys(colours(NIGHT)).sort()).toEqual(light);
  });
  it("R28.2: every colour of the dark set meets 4.5 to 1 with its background", () => {
    const dark = colours(NIGHT);
    expect(contrastRatio(dark["--bg"]!, "#000000")).toBeLessThan(2);
    for (const [k, v] of Object.entries(dark)) if (!NOT_TEXT.has(k)) expect(contrastRatio(v, dark["--bg"]!), k).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(dark["--fg"]!, dark["--mark-bg"]!)).toBeGreaterThanOrEqual(4.5);
  });
  it("R28.3: no colour is written outside the 2 colour sets, except white text on the accent", () => {
    for (const r of RULES) {
      // Changed in revision 5: the night set is a colour set too.
      // Revision 5 (R54.4): the Skeleton_Plate keeps its own set, the same in both themes.
      if (r.sel === ":root" || r.sel === NIGHT || r.sel === ".diagram") continue;
      const onAccent = r.decls.includes("background: var(--accent)");
      for (const d of r.decls) for (const hex of d.match(/#[0-9A-Fa-f]{3,8}\b/g) ?? []) expect(onAccent && d === "color: #FFFFFF", `${r.sel} ${d}`).toBe(true);
      // Revision 3: only the value is read, so a property name such as white-space is not taken for a colour.
      for (const d of r.decls) expect(/\b(rgb|hsl)a?\(|\b(white|black|red|gray|grey)\b(?!-)/.test(d.slice(d.indexOf(":") + 1)), `${r.sel} ${d}`).toBe(false);
    }
  });
});

// Revision 3.
/** A font-size value in rem, with a custom property of :root resolved. */
export function remOf(value: string): number {
  const v = /^var\((--[a-z0-9-]+)\)$/.exec(value.trim());
  const raw0 = v ? vars(null)[v[1]!] ?? "" : value.trim();
  // Revision 5: a clamp() step is read at its smallest size.
  const raw = /^clamp\(/.test(raw0) ? raw0.slice(6, raw0.indexOf(",")).trim() : raw0;
  const m = /^([0-9.]+)(rem|px)$/.exec(raw);
  if (!m) throw new Error(`font-size not in rem or px: ${value}`);
  return m[2] === "px" ? Number(m[1]) / 16 : Number(m[1]);
}
const declOf = (sel: string, prop: string) => RULES.filter((r) => r.media === null && r.sel.split(",").map((s) => s.trim()).includes(sel)).flatMap((r) => r.decls).filter((d) => d.startsWith(`${prop}:`)).map((d) => d.slice(prop.length + 1).trim()).at(-1);

describe("Styles, revision 3", () => {
  it("R35.1: the count is at display size in the possible violation colour, and the pass Headline is in the pass colour", () => {
    expect(declOf('.headline[data-tone="possible_violation"]', "color")).toBe("var(--pv)");
    expect(declOf('.headline[data-tone="pass"]', "color")).toBe("var(--pass)");
    const count = remOf(declOf(".headline-count", "font-size") ?? "");
    const body = remOf(declOf("body", "font-size") ?? "");
    expect(count / body).toBeGreaterThanOrEqual(2.5);
  });
});
const LAW_SERIF = /^var\(--font-law\)$/;
describe("Styles, revision 3: type", () => {
  it("R37.1: Law_Words use the serif stack, everything else the sans stack", () => {
    const root = vars(null);
    expect(root["--font-ui"]).toBe('system-ui, -apple-system, "Segoe UI", Roboto, sans-serif');
    expect(root["--font-law"]).toMatch(/^ui-serif, Georgia, .*serif$/);
    expect(declOf("body", "font-family")).toBe("var(--font-ui)");
    for (const sel of ['blockquote[data-quote="law"]', 'blockquote[data-quote="guidance"]', ".law-words", ".hero-clause"]) expect(declOf(sel, "font-family") ?? "", sel).toMatch(LAW_SERIF);
    expect(declOf('blockquote[data-quote="document"]', "font-family")).toBe("var(--font-ui)");
    const families = RULES.flatMap((r) => r.decls.filter((d) => d.startsWith("font-family:")).map((d) => d.slice(12).trim()));
    for (const f of families) expect(["var(--font-ui)", "var(--font-law)"], f).toContain(f);
  });
  it("R37.2: the styles load no font", () => {
    expect(CSS).not.toMatch(/@font-face|url\(/i);
  });
  it("R37.3: quotes from the document keep their left rule", () => {
    expect(declOf('blockquote[data-quote="document"]', "border-left")).toBe("4px solid var(--border)");
  });
  it("R37.4: every font-size is one step of one type scale defined once in :root", () => {
    const root = RULES.filter((r) => r.sel === ":root");
    const scale = root.flatMap((r) => r.decls).filter((d) => d.startsWith("--size-"));
    // Changed in revision 5 (R48.1): 2 fluid steps for the Header_Band, each at least 1.25rem.
    expect(scale.map((d) => d.split(":")[0]).sort()).toEqual(["--size-band-h1", "--size-body", "--size-display", "--size-h1", "--size-h2", "--size-h3", "--size-h4", "--size-moment"]);
    expect(root.filter((r) => r.media !== null).flatMap((r) => r.decls).some((d) => d.startsWith("--size-"))).toBe(false);
    for (const r of RULES) for (const d of r.decls) if (d.startsWith("font-size")) expect(d, r.sel).toMatch(/^font-size: var\(--size-(body|h4|h3|h2|h1|display|band-h1|moment)\)$/);
  });
});
describe("Styles, revision 4", () => {
  const decl = (sel: string, prop: string) => RULES.filter((r) => r.media === null && r.sel.split(",").map((s) => s.trim()).includes(sel)).flatMap((r) => r.decls).filter((d) => d.startsWith(`${prop}:`)).map((d) => d.slice(prop.length + 1).trim()).at(-1);
  it("R41.2: the Info_Button is at least 24 by 24 px, draws its i with CSS, and its tip is hidden until open, below the button", () => {
    for (const p of ["width", "height", "min-width", "min-height"]) expect(parseFloat(decl(".info-button", p) ?? "0"), p).toBeGreaterThanOrEqual(24);
    expect(decl(".info-button::before", "content")).toBe('"i"');
    expect(decl(".info-tip", "display")).toBe("none");
    expect(decl(".info-tip[data-open]", "display")).toBe("block");
    expect(decl(".info-tip[data-open]", "position")).toBe("absolute");
    expect(decl(".info-tip[data-open]", "top")).toMatch(/^calc\(100% \+ /);
    expect(decl(".info", "position")).toBe("relative");
  });
});describe("Styles, revision 5: Night reading", () => {
  const decls = (sel: string) => RULES.filter((r) => r.media === null && r.sel === sel).flatMap((r) => r.decls);
  it('R47.5: the night set sits under [data-theme="night"], with no prefers-color-scheme query', () => {
    expect(CSS).not.toMatch(/prefers-color-scheme/);
    expect(decls(":root")).toContain("color-scheme: light");
    expect(decls(NIGHT)).toContain("color-scheme: dark");
    // The revision 2 dark values, unchanged.
    expect(colours(NIGHT)).toMatchObject({
      "--bg": "#121212", "--fg": "#E6E6E6", "--muted": "#B3B3B3", "--border": "#9E9E9E", "--pv": "#F2B35B",
      "--nhr": "#A9B8CC", "--pass": "#8FD19E", "--na": "#B3B3B3", "--focus": "#8AB4F8", "--mark-bg": "#4D3B00",
      "--surface": "#1C1F23", "--pv-tint": "#2A2112",
    });
    expect(colours(null)).toMatchObject({ "--surface": "#F3F4F6", "--pv-tint": "#FDF3E1", "--band-fg": "#FFFFFF", "--band-focus": "#FFFFFF" });
    expect(vars(null)["--ease-out"]).toBe("cubic-bezier(0.23, 1, 0.32, 1)");
  });
  it("R47.5: the surface, tint and band pairs keep their measured contrast", () => {
    const l = colours(null);
    const n = colours(NIGHT);
    const r = (a: string, b: string) => Math.round(contrastRatio(a, b) * 100) / 100;
    expect(r(l["--pv"]!, l["--pv-tint"]!)).toBeCloseTo(5.75, 1);
    expect(r(n["--pv"]!, n["--pv-tint"]!)).toBeCloseTo(8.59, 1);
    expect(r(l["--muted"]!, l["--surface"]!)).toBeCloseTo(6.36, 1);
    expect(r(l["--focus"]!, l["--surface"]!)).toBeCloseTo(5.44, 1);
    expect(r(n["--muted"]!, n["--surface"]!)).toBeCloseTo(7.89, 1);
    expect(r(n["--focus"]!, n["--surface"]!)).toBeCloseTo(7.85, 1);
    expect(r(l["--band-fg"]!, "#3B5B7A")).toBeCloseTo(7.09, 1);
    expect(r(l["--band-fg"]!, "#2F5D50")).toBeCloseTo(7.49, 1);
    for (const set of [l, n]) {
      for (const k of ["--fg", "--muted", "--focus", "--pv", "--nhr", "--pass", "--na"]) {
        expect(contrastRatio(set[k]!, set["--surface"]!), `${k} on --surface`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(set[k]!, set["--pv-tint"]!), `${k} on --pv-tint`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
  it("R47.2: no colour has a transition, so the set switches at once", () => {
    for (const r of RULES) for (const d of r.decls) if (/^transition(-property)?:/.test(d)) expect(d, r.sel).not.toMatch(/color|background|border|all/);
  });
});

describe("Styles, revision 5: one clear primary action", () => {
  const d = (sel: string, prop: string) => RULES.filter((r) => r.media === null && r.sel.split(",").map((s) => s.trim()).includes(sel)).flatMap((r) => r.decls).filter((x) => x.startsWith(`${prop}:`)).map((x) => x.slice(prop.length + 1).trim()).at(-1);
  it("R53.1: the Check_Button is the one filled control, 48 px tall, at 1.125rem and weight 600", () => {
    expect(d("#check", "background")).toBe("var(--accent)");
    expect(parseFloat(d("#check", "min-height") ?? "0")).toBeGreaterThanOrEqual(48);
    expect(d("#check", "font-size")).toBe("var(--size-h4)");
    expect(vars(null)["--size-h4"]).toBe("1.125rem");
    expect(d("#check", "font-weight")).toBe("600");
  });
  it("R53.2: the sample button is an underlined text button at least 44 px tall", () => {
    expect(d("#sample", "border")).toBe("0");
    expect(d("#sample", "text-decoration")).toBe("underline");
    expect(parseFloat(d("#sample", "min-height") ?? "0")).toBeGreaterThanOrEqual(44);
    expect(d(".sample-prompt", "gap")).toBe("0.75rem");
  });
  it("R53.3: the paste box has 10 rows and a clamped height", () => {
    expect(d("textarea", "height")).toBe("clamp(12rem, 40vh, 22rem)");
    expect(d("textarea", "resize")).toBe("vertical");
  });
  it("R53.4: the live region hides only Checking and Results are ready", () => {
    expect(d("#status[data-quiet]", "position")).toBe("absolute");
    expect(d("#status[data-quiet]", "clip-path")).toBe("inset(50%)");
    expect(d("#status[data-quiet]", "width")).toBe("1px");
    expect(d("#status", "display") ?? "block").not.toBe("none");
  });
});

describe("Styles, revision 5: surfaces and the plate", () => {
  const d = (sel: string, prop: string) => RULES.filter((r) => r.media === null && r.sel.split(",").map((s) => s.trim()).includes(sel)).flatMap((r) => r.decls).filter((x) => x.startsWith(`${prop}:`)).map((x) => x.slice(prop.length + 1).trim()).at(-1);
  it("R55.1: no 1 px border outside the paste box and the highlight numbers", () => {
    const ones = RULES.filter((r) => r.decls.some((x) => /^border[a-z-]*:.*\b1px\b/.test(x))).map((r) => r.sel);
    expect(ones.sort()).toEqual([".doc-ref", "textarea"]);
    expect(d(".site-footer", "background")).toBe("var(--surface)");
    expect(d(".site-footer", "border-top")).toBeUndefined();
    expect(d(".doc-text", "background")).toBe("var(--surface)");
    expect(d(".guide", "background")).toBe("var(--surface)");
    expect(CSS).not.toMatch(/\.app-card/);
  });
  it("R55.2: cards have a 4 px verdict rule and the possible violation tint", () => {
    expect(d(".card", "border")).toBe("0");
    expect(d(".card", "border-left")).toBe("4px solid var(--border)");
    expect(d(".card", "padding")).toBe("1rem 1.25rem");
    for (const [v, c] of [["possible_violation", "--pv"], ["needs_human_review", "--nhr"], ["pass", "--pass"], ["not_applicable", "--na"]] as const) {
      expect(d(`.card[data-verdict="${v}"]`, "border-left-color"), v).toBe(`var(${c})`);
      expect(d(`.card[data-verdict="${v}"] .verdict`, "color"), v).toBe(`var(${c})`);
    }
    expect(d('.card[data-verdict="possible_violation"]', "background")).toBe("var(--pv-tint)");
  });
  it("R54.4: the plate colours meet 4.5 to 1 against the plate and the vertebrae", () => {
    const plate = Object.fromEntries(RULES.filter((r) => r.media === null && r.sel === ".diagram").flatMap((r) => r.decls).filter((x) => x.startsWith("--")).map((x) => x.split(/:\s*/) as [string, string]));
    expect(plate).toMatchObject({ "--plate": "#13202B", "--vertebra": "#233645", "--bone": "#E9E4D8", "--bone-muted": "#A9B4BF" });
    const r = (a: string, b: string) => Math.round(contrastRatio(a, b) * 100) / 100;
    expect(r(plate["--bone"]!, plate["--plate"]!)).toBeCloseTo(13.04, 1);
    expect(r(plate["--bone"]!, plate["--vertebra"]!)).toBeCloseTo(9.82, 1);
    expect(r(plate["--bone-muted"]!, plate["--plate"]!)).toBeCloseTo(7.85, 1);
    expect(r(plate["--bone-muted"]!, plate["--vertebra"]!)).toBeCloseTo(5.92, 1);
    expect(d(".diagram", "background")).toBe("var(--plate)");
    expect(d(".diagram", "color")).toBe("var(--bone)");
    expect(d(".vertebra", "background")).toBe("var(--vertebra)");
    // The plate's own set is the same in both themes: the night set does not touch it.
    expect(Object.keys(vars(NIGHT)).filter((k) => k in plate)).toEqual([]);
  });
});
