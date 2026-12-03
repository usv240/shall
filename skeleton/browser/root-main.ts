// The Help_Script of the Root_Page (spec 03 revision 4, D28). It imports only help-dom.ts, and through it
// toggletip.ts and prefs.ts, so the bundle holds no engine code and makes no request.
import { bindGuide, bindInfo, bindTheme, guideClosed } from "./help-dom.ts";

// R42.3: this script runs in the head, before the body is drawn, so a closed Guide is never painted.
if (guideClosed()) document.documentElement.classList.add("guide-closed");
bindInfo(document);
bindGuide(document);
// R47.2: the Theme_Toggle in the header.
bindTheme(document);
