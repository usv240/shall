// FakeImageCodec (spec 02 design, "Fakes"). Stands in for the canvas codec in Node tests.
import type { DecodedImage, ImageCodec } from "../../browser/shrink-photo.ts";

/** One encode attempt: a Blob of `size` bytes that starts with `head`. */
export interface AttemptScript {
  readonly size: number;
  readonly head: "jpeg" | "png" | Uint8Array;
  /** Put an APP1 Exif segment right after the JPEG start marker. */
  readonly exif?: boolean;
}

export interface CodecScript {
  /** The decoded size, or null for a file the codec cannot decode. */
  readonly decode: { readonly width: number; readonly height: number } | null;
  /** One entry per encode attempt, in call order. null means that attempt fails. */
  readonly attempts: readonly (AttemptScript | null)[];
}

const JPEG_HEAD = [0xff, 0xd8, 0xff, 0xe0];
const PNG_HEAD = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
// Start marker, then an APP1 marker, a segment length and the identifier "Exif\0\0".
const JPEG_EXIF_HEAD = [0xff, 0xd8, 0xff, 0xe1, 0x00, 0x08, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00];

function headBytes(a: AttemptScript): readonly number[] {
  if (a.head === "png") return PNG_HEAD;
  if (a.head === "jpeg") return a.exif === true ? JPEG_EXIF_HEAD : JPEG_HEAD;
  return [...a.head];
}

/** Exactly `size` bytes: the head, cut to fit, then zeros. Zeros hold no marker. */
function buildBlob(a: AttemptScript): Blob {
  const bytes = new Uint8Array(a.size);
  bytes.set(headBytes(a).slice(0, a.size));
  return new Blob([bytes]);
}

export class FakeImageCodec implements ImageCodec {
  readonly #script: CodecScript;
  readonly decodeCalls: Blob[] = [];
  readonly encodeCalls: { readonly width: number; readonly height: number; readonly quality: number }[] = [];
  closeCalls = 0;

  constructor(script: CodecScript) {
    this.#script = script;
  }

  async decode(file: Blob): Promise<DecodedImage | null> {
    this.decodeCalls.push(file);
    const d = this.#script.decode;
    if (d === null) return null;
    return {
      width: d.width,
      height: d.height,
      close: () => {
        this.closeCalls += 1;
      },
    };
  }

  async encodeJpeg(_image: DecodedImage, width: number, height: number, quality: number): Promise<Blob | null> {
    const attempt = this.#script.attempts[this.encodeCalls.length];
    this.encodeCalls.push({ width, height, quality });
    // An attempt past the end of the script, or a null entry, fails.
    return attempt === undefined || attempt === null ? null : buildBlob(attempt);
  }
}
