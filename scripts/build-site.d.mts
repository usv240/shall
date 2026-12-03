export function buildSite(options?: { readonly outdir?: string }): Promise<{ readonly outdir: string; readonly apps: Record<string, { inputs: string[] }>; readonly help: { inputs: string[] }; readonly theme: { inputs: string[] } }>;
export function lineCount(rel: string): number;
export function skeletonParts(inputsByApp: Record<string, readonly string[]>): {
  shared: { extractor: number; engine: number; shell: number };
  apps: Record<string, { packs: number; settings: number }>;
};
