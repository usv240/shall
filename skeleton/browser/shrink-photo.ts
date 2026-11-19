// App-side photo shrink step for spec 02-intake-and-extraction. See .kiro/specs/02-intake-and-extraction/design.md,
// "Photo shrink step". Scaffold only: the functions are stubs until a later task builds them.

import type { IntakeError } from "../src/intake/ports.ts";

export interface DecodedImage {
  readonly width: number;
  readonly height: number;
  close(): void;
}

export interface ImageCodec {
  /**
   * createImageBitmap(file, { imageOrientation: "from-image" }) in the real codec, so the
   * decoded image is upright and width and height are after the EXIF orientation (R7.13).
   * null if it cannot decode.
   */
  decode(file: Blob): Promise<DecodedImage | null>;
  /** Draws the upright image at width x height on a white background and encodes JPEG with no EXIF. null on failure. */
  encodeJpeg(image: DecodedImage, width: number, height: number, quality: number): Promise<Blob | null>;
}

export async function shrinkPhoto(
  _file: Blob,
  _codec: ImageCodec,
): Promise<{ readonly ok: true; readonly file: Blob } | { readonly ok: false }> {
  throw new Error("not implemented");
}

/**
 * The shared order of R7.15 through firstPhotoError: count (R7.15), then type (R7.14),
 * then the App's size step, the shrink step (R7.7, R7.9 to R7.13).
 */
export async function preparePhotos(
  _files: readonly Blob[],
  _codec: ImageCodec,
): Promise<{ readonly ok: true; readonly photos: readonly Blob[] } | { readonly ok: false; readonly error: IntakeError }> {
  throw new Error("not implemented");
}
