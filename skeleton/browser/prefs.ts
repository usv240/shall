// The only browser storage the Shell uses (spec 03 revision 4, D29, and revision 5, D35): 2 flags in the
// session store of the tab, the Guide flag and the Theme_Flag. They hold no pasted text, Field or Report, and the browser
// drops them when the tab closes. Every call sits in a try block, so a refused storage changes nothing else.
const GUIDE_KEY = "shall.guide";
const GUIDE_CLOSED = "closed";
const THEME_KEY = "shall.theme";
const NIGHT = "night";

/** True once the Guide was closed in this tab. False when the browser refuses the storage. */
export function readGuideClosed(): boolean {
  try { return window.sessionStorage.getItem(GUIDE_KEY) === GUIDE_CLOSED; } catch { return false; }
}

/** R42.3. A refused storage still lets the Guide close on this page (R42.4). */
export function writeGuideClosed(): void {
  try { window.sessionStorage.setItem(GUIDE_KEY, GUIDE_CLOSED); } catch { /* R42.4 */ }
}

/** True when Night reading was chosen in this tab (R47.3). */
export function readTheme(): boolean {
  try { return window.sessionStorage.getItem(THEME_KEY) === NIGHT; } catch { return false; }
}

/** R47.3. A refused storage still lets the set switch on this page (R47.4). */
export function writeTheme(night: boolean): void {
  try { if (night) window.sessionStorage.setItem(THEME_KEY, NIGHT); else window.sessionStorage.removeItem(THEME_KEY); } catch { /* R47.4 */ }
}
