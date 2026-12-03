// The Theme_Script (spec 03 revision 5, R47.3, D35). Each page loads it in its head, without defer, so the
// Night_Set is in place before the first paint. It imports only prefs.ts.
import { readTheme } from "./prefs.ts";

if (readTheme()) document.documentElement.dataset.theme = "night";
