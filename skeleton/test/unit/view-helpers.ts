// Helpers for reading a ViewNode tree in the spec 03 tests.
import type { ViewChild, ViewNode } from "../../browser/view.ts";

export function walk(node: ViewChild, visit: (n: ViewNode, ancestors: readonly ViewNode[]) => void, ancestors: readonly ViewNode[] = []): void {
  if (typeof node === "string") return;
  visit(node, ancestors);
  for (const c of node.children) walk(c, visit, [...ancestors, node]);
}
export function all(node: ViewChild, pred: (n: ViewNode) => boolean): ViewNode[] {
  const out: ViewNode[] = [];
  walk(node, (n) => {
    if (pred(n)) out.push(n);
  });
  return out;
}
export const byTag = (node: ViewChild, tag: string) => all(node, (n) => n.tag === tag);
export const byId = (node: ViewChild, id: string) => all(node, (n) => n.attrs.id === id)[0];
export function textOf(node: ViewChild): string {
  return typeof node === "string" ? node : node.children.map(textOf).join("");
}
/** Every text node with the nodes above it. */
export function texts(node: ViewChild, ancestors: readonly ViewNode[] = []): { text: string; ancestors: readonly ViewNode[] }[] {
  if (typeof node === "string") return [{ text: node, ancestors }];
  return node.children.flatMap((c) => texts(c, [...ancestors, node]));
}
// Revision 4: Info_Buttons.
export const isInfo = (c: ViewChild | undefined): c is ViewNode => typeof c !== "string" && c !== undefined && c.tag === "span" && c.attrs.class === "info";
/** An Info_Button inside the node, or right after it among its parent's children. */
export function hasInfoAt(root: ViewNode, target: ViewNode): boolean {
  if (all(target, isInfo).length > 0) return true;
  let found = false;
  walk(root, (n) => {
    const i = n.children.indexOf(target);
    if (i >= 0 && isInfo(n.children[i + 1])) found = true;
  });
  return found;
}
export const infoButtons = (root: ViewNode) => all(root, (n) => n.tag === "button" && (n.attrs.class ?? "").split(" ").includes("info-button"));
/** The tree without its Info_Buttons and Info_Tips. */
export function withoutInfo(node: ViewChild): ViewChild {
  if (typeof node === "string") return node;
  return { ...node, children: node.children.filter((c) => !isInfo(c)).map(withoutInfo) };
}