/**
 * What the build knows about where it runs. Vite fills `import.meta.env`: BASE_URL
 * is the path the game is served under ('/' in development, '/brasas/' on the
 * studio's pages, set with BASE_PATH at build time), DEV is true only in
 * `pnpm dev`. Outside Vite (the node tests) neither exists.
 */
interface BuildEnv {
  readonly BASE_URL?: string;
  readonly DEV?: boolean;
}

declare global {
  interface ImportMeta {
    readonly env?: BuildEnv;
  }
}

/** The served path, ending in '/': prefix every file the game fetches with it. */
export const BASE_URL: string = import.meta.env?.BASE_URL ?? '/';

/**
 * The testing tools (window.__brasas, the measuring panel on H, the contract keys):
 * in development, or in a release build opened with ?debug=1.
 */
export const DEV_TOOLS: boolean =
  (import.meta.env?.DEV ?? false) || (typeof location !== 'undefined' && new URLSearchParams(location.search).get('debug') === '1');

/**
 * The game's version, as the title screen shows it (owner, 13/12). It must match the
 * root package.json's "version": test/version.test.ts holds them together.
 */
export const VERSION = '0.2.0-alpha';
