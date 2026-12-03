// The inline page icon of each built page (R8.3, R29.3). It is a data: SVG, so it loads nothing.
import { expect } from "vitest";

const SVG_NAMESPACE = "xmlns='http://www.w3.org/2000/svg'";

/** The page without its inline icon. The icon must be a data: SVG whose only address is the SVG namespace. */
export function withoutIcon(html: string): string {
  return html.replace(/<link rel="icon" href="data:image\/svg\+xml,([^"]*)">\n?/g, (_, svg: string) => {
    const decoded = decodeURIComponent(svg);
    expect(decoded.startsWith(`<svg ${SVG_NAMESPACE} `), decoded).toBe(true);
    expect(decoded.replace(SVG_NAMESPACE, "")).not.toMatch(/https?:|\/\/|href|url\(|<image|<use|<script|<style/i);
    return "";
  });
}
