// Byte rules for uploaded files (design.md, "Request classification").
// Both rules read the bytes only. A file name or a declared type never changes the result.

const PDF_HEADER: readonly number[] = [0x25, 0x50, 0x44, 0x46, 0x2d];
const JPEG_START: readonly number[] = [0xff, 0xd8, 0xff];
const PNG_SIGNATURE: readonly number[] = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function startsWith(b: Uint8Array, prefix: readonly number[]): boolean {
  if (b.length < prefix.length) return false;
  for (let i = 0; i < prefix.length; i++) {
    if (b[i] !== prefix[i]) return false;
  }
  return true;
}

/** R6.1: true when the first 5 bytes are "%PDF-". */
export function isPdf(b: Uint8Array): boolean {
  return startsWith(b, PDF_HEADER);
}

/** R7.2: "jpeg" on FF D8 FF, "png" on the 8-byte PNG signature, otherwise null. */
export function sniffImage(b: Uint8Array): "jpeg" | "png" | null {
  if (startsWith(b, JPEG_START)) return "jpeg";
  if (startsWith(b, PNG_SIGNATURE)) return "png";
  return null;
}
