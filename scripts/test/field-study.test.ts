// Spec 08: the Field_Study helpers (R1, R2, R3) and properties P4 and P5. No network: the helpers are pure.
//
// | Requirement or property | Test |
// |---|---|
// | R1.2, P5 | "P5 (spec 08)", "R1.2: robots.txt" |
// | R1.3 | "R1.3: Washington locations", "R1.3: the sample" |
// | R1.4 | "R1.4: posting text" |
// | R1.5, R2.4, P4 | "P4 (spec 08)", "R1.5: the runner refuses" |
// | R3.4 | skeleton/test/repo/field-study.test.ts |
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { drawSample, frameLines, greenhouseText, htmlToText, isWashington, leaks, leverText, parseRobots, seeded, share, tally, unsureKind } from "../field-study-lib.mjs";

describe("Field_Study helpers", () => {
  it("R1.2: robots.txt: the group for our token wins over *, the longest rule wins, Allow wins a tie", () => {
    const r = parseRobots(["User-agent: *", "Disallow: /", "", "User-agent: ShallFieldStudy", "Disallow: /private/", "Allow: /private/ok", "Crawl-delay: 2"].join("\n"));
    expect(r.allowed("/v1/boards/x/jobs")).toBe(true);
    expect(r.allowed("/private/a")).toBe(false);
    expect(r.allowed("/private/ok/1")).toBe(true);
    expect(r.delay).toBe(2);
    const star = parseRobots("User-agent: *\nDisallow: /embed/\n");
    expect(star.allowed("/embed/job")).toBe(false);
    expect(star.allowed("/v1/boards/a")).toBe(true);
    expect(parseRobots("").allowed("/anything")).toBe(true);
    expect(parseRobots("User-agent: *\nDisallow:\n").allowed("/a")).toBe(true);
    expect(parseRobots("User-agent: *\nDisallow: /*.pdf$\n").allowed("/a/list.pdf")).toBe(false);
    expect(parseRobots("User-agent: *\nDisallow: /*.pdf$\n").allowed("/a/list.pdf.html")).toBe(true);
  });

  it("P5 (spec 08): a path is allowed exactly when no Disallow rule matches it more specifically than every matching Allow rule", () => {
    const seg = fc.constantFrom("a", "b", "jobs", "v1");
    const path = fc.array(seg, { minLength: 1, maxLength: 4 }).map((s) => `/${s.join("/")}`);
    const rule = fc.record({ allow: fc.boolean(), path });
    fc.assert(
      fc.property(fc.array(rule, { maxLength: 6 }), path, (rules, p) => {
        const text = ["User-agent: *", ...rules.map((r) => `${r.allow ? "Allow" : "Disallow"}: ${r.path}`)].join("\n");
        const matching = rules.filter((r) => p.startsWith(r.path));
        const longest = Math.max(-1, ...matching.map((r) => r.path.length));
        const expected = matching.length === 0 || matching.some((r) => r.allow && r.path.length === longest);
        expect(parseRobots(text).allowed(p)).toBe(expected);
      }),
    );
  });

  it("R1.3: Washington locations, and not Washington, D.C. or Vancouver, BC", () => {
    for (const l of ["Seattle, WA", "Bellevue, Washington", "Remote - Washington", "Spokane", "New York, NY; Seattle, WA"]) expect(isWashington(l), l).toBe(true);
    for (const l of ["Washington, DC", "Washington D.C.", "Remote (US)", "Vancouver, BC", "Portland, OR", ""]) expect(isWashington(l), l).toBe(false);
  });

  it("R1.3: the sample keeps at most perGroup per group and total in all, the same for the same seed", () => {
    const items = Array.from({ length: 50 }, (_, i) => ({ g: `b${i % 4}`, i }));
    const a = drawSample(items, (x) => x.g, 5, 12, seeded(7));
    const b = drawSample(items, (x) => x.g, 5, 12, seeded(7));
    expect(a).toEqual(b);
    expect(a.length).toBe(12);
    for (const g of ["b0", "b1", "b2", "b3"]) expect(a.filter((x) => x.g === g).length).toBeLessThanOrEqual(5);
  });

  it("R1.4: posting text has the title, a Location line, the description as text and the board's pay range", () => {
    const gh = greenhouseText({ title: "Analyst", location: { name: "Seattle, WA" }, content: "&lt;p&gt;Hello &amp;amp; welcome&lt;/p&gt;&lt;ul&gt;&lt;li&gt;SQL&lt;/li&gt;&lt;/ul&gt;", pay_input_ranges: [{ title: "Pay", min_cents: 7800000, max_cents: 9600000, currency_type: "USD" }] });
    expect(gh).toContain("Location: Seattle, WA");
    expect(gh).toContain("Hello & welcome");
    expect(gh).toContain("$78,000 - $96,000 USD");
    const lv = leverText({ text: "Nurse", categories: { location: "Tacoma, WA" }, descriptionPlain: "Care.", lists: [{ text: "You bring", content: "<li>RN license</li>" }], salaryRange: { min: 40, max: 55, currency: "USD", interval: "per-hour-wage" } });
    expect(lv).toContain("Location: Tacoma, WA");
    expect(lv).toContain("RN license");
    expect(lv).toContain("Pay range: $40 - $55 per hour");
    expect(htmlToText("<script>x()</script><p>A</p><p>B&nbsp;C</p>")).toBe("A\n\nB C");
  });

  it("P4 (spec 08): leaks finds every Frame identifier of 4 or more characters in the output, in any case", () => {
    const id = fc.stringMatching(/^[a-z0-9]{4,12}$/);
    fc.assert(
      fc.property(fc.array(id, { minLength: 1, maxLength: 5 }), fc.array(fc.nat(), { maxLength: 5 }), fc.string(), (ids, picks, filler) => {
        const used = [...new Set(picks.map((p) => ids[p % ids.length]!))];
        const out = `${filler}${used.map((u) => u.toUpperCase()).join(" ")}`;
        const found = leaks(out, ids);
        for (const u of used) expect(found).toContain(u);
        for (const f of found) expect(out.toLowerCase()).toContain(f.toLowerCase());
      }),
    );
  });

  it("R1.5: the runner refuses an output that names a Frame identifier, and counts tally to their total", () => {
    expect(leaks('{"sample":300}', ["exampleboard"])).toEqual([]);
    expect(leaks('{"note":"ExampleBoard"}', ["exampleboard"])).toEqual(["exampleboard"]);
    expect(tally(["found", "absent", "found"], ["found", "absent", "unsure"])).toEqual({ found: 2, absent: 1, unsure: 0, total: 3 });
    expect(share(206, 300)).toBe("206 of 300 (69%)");
    expect(frameLines("# header\n\ngreenhouse a\n lever b \n")).toEqual(["greenhouse a", "lever b"]);
    expect(unsureKind("Zone A $1 - $2, Zone B $3 - $4")).toBe("more_than_one_range");
    expect(unsureKind("Up to $85k")).toBe("shorthand_amount");
  });
});
