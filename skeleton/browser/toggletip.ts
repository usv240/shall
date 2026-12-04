// The toggletip state (spec 03 revision 4, R41.3, R41.4, P19). Pure, with no imports, so the Help_Script
// of the Root_Page bundles only this file and help-dom.ts.

/** An event on Info_Button number `tip` of the page, or on the page as a whole. */
export type TipEvent =
  | { readonly kind: "hover" | "leave" | "focus" | "blur" | "press"; readonly tip: number }
  | { readonly kind: "escape" | "outside" };

/** At most one tip is open. `pressed` is true when a press opened it, so a leave does not close it. */
export interface TipState {
  readonly open: number | null;
  readonly pressed: boolean;
}

export const CLOSED_TIP: TipState = { open: null, pressed: false };

export function nextTip(s: TipState, e: TipEvent): TipState {
  switch (e.kind) {
    case "hover":
    case "focus":
      return { open: e.tip, pressed: s.open === e.tip && s.pressed };
    case "press":
      return { open: e.tip, pressed: true };
    case "blur":
      return s.open === e.tip ? CLOSED_TIP : s;
    case "leave":
      return s.open === e.tip && !s.pressed ? CLOSED_TIP : s;
    case "escape":
    case "outside":
      return CLOSED_TIP;
  }
}

/** R56.3: a tip that opens within 300ms of another closing opens at once, with no growth. */
export function instantOpen(lastClose: number | null, now: number): boolean {
  return lastClose !== null && now - lastClose < 300;
}

/** Spec 08 R8.2: how long a resting pointer waits before the first tip opens. */
export const HOVER_DELAY_MS = 300;
