export interface BuildOptions {
  readonly outdir?: string;
  /** Repo-relative entry file, for tests. */
  readonly entry?: string;
}
export interface BuildResult {
  readonly files: readonly string[];
  /** Repo-relative paths of every file in the bundle. */
  readonly inputs: string[];
}
export function buildApp(app: string, options?: BuildOptions): Promise<BuildResult>;
/** The esbuild options of every browser bundle of the site. */
export function browserBuild(entry: string, outfile: string): Record<string, unknown>;
/** Bundles skeleton/browser/theme-boot.ts to outfile and returns its inputs (spec 03 revision 5, R47.3). */
export function buildTheme(outfile: string): Promise<string[]>;
/** The shared styles as every built page loads them: white space and comments removed (spec 03 revision 5). */
export function shellCss(app?: string): Promise<string>;
