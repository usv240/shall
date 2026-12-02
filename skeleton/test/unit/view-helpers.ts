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