// The Guide (spec 03 revision 4, Requirement 42): "New here?" and 3 steps above the main action.
// help-dom.ts closes it. Each step's name, up to its colon, is set apart.
import { GUIDE_CLOSE, GUIDE_CLOSED, GUIDE_HEADING, THEME_TOGGLE, THEME_TOGGLE_DAY } from "./shell-text.ts";
import { el, type ViewNode } from "./view.ts";

function step(s: string): ViewNode {
  const at = s.indexOf(": ");
  return at < 0 ? el("li", {}, s) : el("li", {}, el("span", { class: "step-name" }, s.slice(0, at + 1)), s.slice(at + 1));
}

export function renderGuide(steps: readonly string[]): ViewNode {
  return el(
    "section",
    { id: "guide", class: "guide", "aria-labelledby": "guide-heading", "data-closed-text": GUIDE_CLOSED },
    el("h2", { id: "guide-heading" }, GUIDE_HEADING),
    el("ol", { class: "guide-steps" }, ...steps.map(step)),
    el("div", { class: "buttons" }, el("button", { id: "guide-close", type: "button" }, GUIDE_CLOSE)),
  );
}

/** R47.2, spec 08 R8.3: the Theme_Toggle. help-dom.ts sets its words from html[data-theme] once bound. */
export function themeToggle(): ViewNode {
  return el("button", { id: "theme-toggle", class: "theme-toggle", type: "button", "data-night": "false", "data-label-night": THEME_TOGGLE, "data-label-day": THEME_TOGGLE_DAY }, THEME_TOGGLE);
}
