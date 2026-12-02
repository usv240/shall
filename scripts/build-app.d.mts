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