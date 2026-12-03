// The Help_Script of the Root_Page (spec 03 revision 4, D28). It imports only help-dom.ts, and through it
// toggletip.ts, so the bundle holds no engine code and makes no request.
import { bindInfo } from "./help-dom.ts";

bindInfo(document);
