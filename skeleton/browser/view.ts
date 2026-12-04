// A small view tree (spec 03 design, "View and rendering"). The page is built as ViewNodes, so tests
// read it in Node and dom.ts turns it into DOM nodes. Text is always a text node, never HTML.
export type ViewTag =
  | "header" | "main" | "section" | "article" | "div" | "h1" | "h2" | "h3" | "h4" | "p"
  | "ul" | "li" | "blockquote" | "details" | "summary" | "label" | "textarea" | "button" | "span" | "a" | "footer" | "ol" | "mark" | "pre" | "code" | "input";

export interface ViewNode {
  readonly tag: ViewTag;
  readonly attrs: Readonly<Record<string, string>>;
  readonly children: readonly ViewChild[];
}
export type ViewChild = ViewNode | string;

export function el(tag: ViewTag, attrs: Record<string, string>, ...children: ViewChild[]): ViewNode {
  return { tag, attrs, children };
}

const ESCAPES: Readonly<Record<string, string>> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ESCAPES[c]!);

/** HTML for tests. Nothing in the page uses it. */
export function toHtml(node: ViewChild): string {
  if (typeof node === "string") return escape(node);
  const attrs = Object.entries(node.attrs).map(([k, v]) => ` ${k}="${escape(v)}"`).join("");
  return `<${node.tag}${attrs}>${node.children.map(toHtml).join("")}</${node.tag}>`;
}