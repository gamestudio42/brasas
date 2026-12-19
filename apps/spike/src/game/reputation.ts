/**
 * The name in town (docs/jogo/campanha-longa.md, 3): a simple reputation, 0 to
 * 5 stars in the account book. It rises with clean work and the side jobs, and
 * falls with an order left half done when the farm stops asking for it. It
 * does not fall for a little: it is cozy, so a poor job only keeps it where it
 * is, and a star once earned holds unless the fall is real. The better farms
 * open with it: Seu Takeda's colônia at 3 stars, the Mouras' Santa Clara at 4.
 *
 * Pure: no Three, no DOM. The tests read it.
 */

/** Points per star; 5 stars at 100. */
export const STAR_POINTS = 20;
export const MAX_POINTS = 100;

/** The stars for `points`, 0 to 5. */
export function starsOf(points: number): number {
  return Math.max(0, Math.min(5, Math.floor(points / STAR_POINTS)));
}

/** A row of five, earned first: "★★★☆☆". */
export function starRow(points: number): string {
  const stars = starsOf(points);
  return '★'.repeat(stars) + '☆'.repeat(5 - stars);
}

const clampPoints = (points: number): number => Math.max(0, Math.min(MAX_POINTS, points));

/** A contract paid at `quality` (0..1). Under 70% it holds: no gain, no loss. */
export function afterContract(points: number, quality: number): number {
  const gain = quality >= 0.95 ? 8 : quality >= 0.85 ? 5 : quality >= 0.7 ? 2 : 0;
  return clampPoints(points + gain);
}

/** A side job done (game/missions.ts). A late or a lost one costs nothing: he tried. */
export function afterMission(points: number, done: boolean): number {
  return clampPoints(points + (done ? 4 : 0));
}

/** An order left half done (10% to 90%) when its farm stopped asking for it. */
export function afterAbandoned(points: number): number {
  return clampPoints(points - 6);
}

/** Whether an order started is left half done. */
export function halfDone(coverage: number): boolean {
  return coverage >= 0.1 && coverage < 0.9;
}

/** The stars each farm waits for before it phones. */
export const FARM_STARS: Readonly<Record<string, number>> = { takeda: 3, santaclara: 4 };

/** The farms that phone today, with `points` in season `season`: Santa Clara waits for act 3 too. */
export function farmsCalling(points: number, season: number, called: readonly string[]): string[] {
  const out: string[] = [];
  for (const [farm, stars] of Object.entries(FARM_STARS)) {
    if (called.includes(farm) || starsOf(points) < stars) continue;
    if (farm === 'santaclara' && season < 3) continue;
    if (farm === 'takeda' && season < 2) continue;
    out.push(farm);
  }
  return out;
}

/** A save from before the name: about what a pilot with that many screens seen has earned. */
export function readPoints(value: unknown, seen: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) return clampPoints(value);
  return clampPoints(Math.max(0, seen - 4) * 5);
}
