/**
 * The game's two languages (owner, 15/12: "quero que o jogo seja em ingles tbm"):
 * Portuguese, the game's own, and American English. Every word the player reads is
 * written in place as `L('português', 'English')`, the two side by side, so a line
 * is read and fixed where it is used. Names stay as they are (Juvenal "Brasa", Dona
 * Dulce, the Carcará Seriema, Santa Brasa do Chapadão) and money stays in R$.
 *
 * The choice is kept in localStorage (`brasas.idioma`). With nothing kept, the
 * browser's language decides: Portuguese for pt-*, English for the rest. The title's
 * flags change it; the page then opens again in the new language, straight on the
 * title (the opening and the notice already seen), because a good part of the words
 * are made once, when their module loads.
 *
 * Pure enough for the tests: with no window it is Portuguese.
 */
export type Lang = 'pt' | 'en';

export const LANG_KEY = 'brasas.idioma';
/** Set for the one page load after a flag is clicked: skip straight to the title. */
const SWITCHED_KEY = 'brasas.trocouIdioma';

function storage(name: 'localStorage' | 'sessionStorage'): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window[name];
  } catch {
    return null;
  }
}

/** The language kept, else the browser's. */
export function detectLang(kept: string | null, browser: readonly string[]): Lang {
  if (kept === 'pt' || kept === 'en') return kept;
  const first = browser.find((tag) => tag) ?? 'pt';
  return first.toLowerCase().startsWith('pt') ? 'pt' : 'en';
}

let current: Lang = (() => {
  if (typeof window === 'undefined') return 'pt';
  const nav = typeof navigator === 'undefined' ? [] : navigator.languages?.length ? navigator.languages : [navigator.language];
  return detectLang(storage('localStorage')?.getItem(LANG_KEY) ?? null, nav);
})();
if (typeof document !== 'undefined') document.documentElement.lang = current === 'pt' ? 'pt-BR' : 'en';

/** The language the game is in. */
export function lang(): Lang {
  return current;
}

/** The words for the language the game is in. */
export function L(pt: string, en: string): string {
  return current === 'en' ? en : pt;
}

/** Either of two things by language (arrays of lines, tables, functions). */
export function pick<T>(pt: T, en: T): T {
  return current === 'en' ? en : pt;
}

/** For the tests: the language without a page. */
export function setLangForTests(next: Lang): void {
  current = next;
}

/** A flag clicked: keep `next` and open the page again on the title. */
export function switchLang(next: Lang): void {
  if (next === current) return;
  storage('localStorage')?.setItem(LANG_KEY, next);
  storage('sessionStorage')?.setItem(SWITCHED_KEY, '1');
  window.location.reload();
}

/** True once, on the page load right after a flag was clicked (no opening, no notice). */
export function justSwitched(): boolean {
  const session = storage('sessionStorage');
  if (session?.getItem(SWITCHED_KEY) !== '1') return false;
  session.removeItem(SWITCHED_KEY);
  return true;
}
