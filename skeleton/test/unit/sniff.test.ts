// Tests for the byte rules in skeleton/src/intake/sniff.ts (tasks.md sub-task 7.1).
// Both functions take bytes only, so a file name or a declared type cannot affect them.
//
// Mapping:
// | Test | Covers |
// |---|---|
// | "R6.1: isPdf is true when the first 5 bytes are %PDF-" | R6.1 |
// | "R6.1: isPdf takes the bytes only, so a name or declared type is ignored" | R6.1 |
// | "R6.1: a file shorter than 5 bytes is not a PDF" | R6.1 |
// | "R6.1: %PDF- at offset 1 is not a PDF" | R6.1 |
// | "R6.1: other headers are not PDFs" | R6.1 |
// | "R7.2: sniffImage gives jpeg on FF D8 FF" | R7.2 |
// | "R7.2: sniffImage gives png on the 8-byte signature" | R7.2 |
// | "R7.2: sniffImage gives null for everything else" | R7.2 |
import { describe, expect, it } from "vitest";
import { isPdf, sniffImage } from "../../src/intake/sniff.ts";

const bytes = (...b: number[]): Uint8Array => Uint8Array.from(b);
const ascii = (s: string): number[] => Array.from(s, (c) => c.charCodeAt(0));

const PDF_HEADER = ascii("%PDF-");
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_START = [0xff, 0xd8, 0xff];

describe("isPdf", () => {
  it("R6.1: isPdf is true when the first 5 bytes are %PDF-", () => {
    expect(isPdf(bytes(...PDF_HEADER))).toBe(true);
    expect(isPdf(bytes(...PDF_HEADER, ...ascii("1.7\n%garbage")))).toBe(true);
  });

  it("R6.1: isPdf takes the bytes only, so a name or declared type is ignored", () => {
    expect(isPdf.length).toBe(1);
    // A JPEG whose name would end in ".pdf" is still not a PDF, and a PDF named ".jpg" is still a PDF.
    expect(isPdf(bytes(...JPEG_START, 0xe0))).toBe(false);
    expect(isPdf(bytes(...PDF_HEADER, 0x31))).toBe(true);
  });

  it("R6.1: a file shorter than 5 bytes is not a PDF", () => {
    expect(isPdf(bytes())).toBe(false);
    expect(isPdf(bytes(...ascii("%")))).toBe(false);
    expect(isPdf(bytes(...ascii("%PDF")))).toBe(false);
  });

  it("R6.1: %PDF- at offset 1 is not a PDF", () => {
    expect(isPdf(bytes(0x20, ...PDF_HEADER))).toBe(false);
    expect(isPdf(bytes(0x0a, ...PDF_HEADER, ...ascii("1.4")))).toBe(false);
  });

  it("R6.1: other headers are not PDFs", () => {
    expect(isPdf(bytes(...ascii("%PDF+")))).toBe(false);
    expect(isPdf(bytes(...ascii("%pdf-")))).toBe(false);
    expect(isPdf(bytes(...PNG_SIGNATURE))).toBe(false);
  });
});

describe("sniffImage", () => {
  it("R7.2: sniffImage gives jpeg on FF D8 FF", () => {
    expect(sniffImage(bytes(...JPEG_START))).toBe("jpeg");
    expect(sniffImage(bytes(...JPEG_START, 0xe0, 0x00, 0x10))).toBe("jpeg");
    expect(sniffImage(bytes(...JPEG_START, 0xe1))).toBe("jpeg");
  });

  it("R7.2: sniffImage gives png on the 8-byte signature", () => {
    expect(sniffImage(bytes(...PNG_SIGNATURE))).toBe("png");
    expect(sniffImage(bytes(...PNG_SIGNATURE, 0x00, 0x00, 0x00, 0x0d))).toBe("png");
  });

  it("R7.2: sniffImage gives null for everything else", () => {
    expect(sniffImage.length).toBe(1);
    // A 7-byte PNG prefix.
    expect(sniffImage(bytes(...PNG_SIGNATURE.slice(0, 7)))).toBeNull();
    // HEIC: a box size, then "ftyp" and the "heic" brand.
    expect(sniffImage(bytes(0x00, 0x00, 0x00, 0x18, ...ascii("ftypheic"), 0x00, 0x00, 0x00, 0x00))).toBeNull();
    // An empty file.
    expect(sniffImage(bytes())).toBeNull();
    // A PDF.
    expect(sniffImage(bytes(...PDF_HEADER, ...ascii("1.7")))).toBeNull();
    // A JPEG start cut short, and a JPEG start at offset 1.
    expect(sniffImage(bytes(0xff, 0xd8))).toBeNull();
    expect(sniffImage(bytes(0x00, ...JPEG_START))).toBeNull();
    // A GIF.
    expect(sniffImage(bytes(...ascii("GIF89a")))).toBeNull();
  });
});
