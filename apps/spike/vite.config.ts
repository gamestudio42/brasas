import { defineConfig } from 'vite';

/**
 * The world spike: a static page, a module worker for the vegetation, no
 * framework. Same Vite/TS/worker shape as the Prestes app, without the shell.
 *
 * `base` is the path the build is served under: '/' by default, BASE_PATH when
 * set (GitHub Pages: /brasas/; the GameStudio42 game server: /games/brasas/).
 * Every file the game fetches goes through it (src/env.ts).
 */
export default defineConfig({
  base: (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.BASE_PATH || '/',
  server: { port: 5199, strictPort: false },
  worker: { format: 'es' },
  build: { target: 'es2022' },
});
