// The Guide (spec 03 revision 4, Requirement 42): "New here?" and 3 steps above the main action.
// help-dom.ts closes it. Each step's name, up to its colon, is set apart.
import { infoFor } from "./info.ts";
import { GUIDE_CLOSE, GUIDE_CLOSED, GUIDE_HEADING } from "./shell-text.ts";
import { el, type ViewNode } from "./view.ts";

function step(s: string): ViewNode {
  const at = s.indexOf(": ");
  return at < 0 ? el("li", {}, s) : el("li", {}, el("span", { class: "step-name" }, s.slice(0, at + 1)), s.slice(at + 1));
}

export function renderGuide(steps: readonly string[]): ViewNode {
  return el(
    "section",
    { id: "guide", class: "guide", "aria-labelledby": "guide-heading", "data-closed-text": GUIDE_CLOSED },
    el("h2", { id: "guide-heading" }, GUIDE_HEADING, infoFor("guide")),
    el("ol", { class: "guide-steps" }, ...steps.map(step)),
    el("div", { class: "buttons" }, el("button", { id: "guide-close", type: "button" }, GUIDE_CLOSE)),
  );
}