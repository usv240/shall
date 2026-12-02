// The page entry (spec 03 design, "App configurations").
import { mountShell } from "../../../skeleton/browser/dom.ts";
import { config } from "./config.ts";

const root = document.getElementById("shell");
if (root !== null) mountShell(config, root);