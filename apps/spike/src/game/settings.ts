/**
 * The player's settings, kept in the browser: the quality and the look.
 * The quality picks the size of a game pixel, how far the vegetation goes and
 * whether the aircraft has its blob shadow; the look is pixelated or clean.
 * The URL (`?pixel=`, `?look=`) still wins, for the tests.
 *
 * Pure: no Three, no DOM beyond the Storage handed in.
 */
import type { Difficulty } from './drift.ts';
import { L } from './lang.ts';
export type Quality = 'baixa' | 'media' | 'alta';
export type Look = 'pixel' | 'limpo';

export interface Settings {
  quality: Quality;
  look: Look;
  /** The engine's voice: the boxer made pulse by pulse, the first one, or the boxer over a recording (game/audio.ts). */
  engine: 'boxer' | 'antigo' | 'gravado';
  /** The old guides in the middle of the screen (the boom's rule beside the aim): off, the panel has the radio altimeter and the light bar. */
  guides: boolean;
  /** The miniature's lens (tilt-shift): blurred above and below a sharp band. Only on the high quality. */
  diorama: boolean;
  /** The soundtrack on or off: the radio on the hangar's shelf (and at home) turns it (owner, 13/12). */
  music: boolean;
  /** The mouse's axes flipped: up and down (pitch), right and left (roll). The MENU and the keys I and O. */
  invertPitch: boolean;
  invertRoll: boolean;
  /**
   * ASSISTÊNCIA (owner, 15/12): the way to fly drawn in the air (world/assist-trail.ts), to the swath,
   * down it and round the turn, and onto the final. On by default, so a new game's test flight is
   * guided all the way; the MENU turns it off, for every mission.
   */
  assist: boolean;
  /**
   * DIFICULDADE (owner, 16/12): PIÁ, the arches on and a hand on the aim after two of them, the green band 5-10 m;
   * PILOTO, the band 3-7 m, the arches off (on, they only show the way: the hand never takes it).
   */
  difficulty: Difficulty;
}

export const QUALITIES: readonly Quality[] = ['baixa', 'media', 'alta'];
export const QUALITY_NAMES: Record<Quality, string> = { baixa: L('BAIXA', 'LOW'), media: L('MÉDIA', 'MEDIUM'), alta: L('ALTA', 'HIGH') };

/** What a quality sets: one game pixel in screen pixels, the vegetation's reach (×), the blob shadow. */
export const QUALITY: Record<Quality, { pixel: number; reach: number; shadow: boolean }> = {
  baixa: { pixel: 4, reach: 0.7, shadow: false },
  media: { pixel: 3, reach: 1, shadow: true },
  alta: { pixel: 2, reach: 1.3, shadow: true },
};

const KEY = 'brasas.config';
export const DEFAULT_SETTINGS: Settings = { quality: 'media', look: 'pixel', engine: 'boxer', guides: false, diorama: true, music: true, invertPitch: false, invertRoll: false, assist: true, difficulty: 'pia' };

export function readSettings(storage: Pick<Storage, 'getItem'> | null): Settings {
  try {
    const raw = JSON.parse(storage?.getItem(KEY) ?? 'null') as Partial<Settings> | null;
    return {
      quality: raw && QUALITIES.includes(raw.quality as Quality) ? (raw.quality as Quality) : DEFAULT_SETTINGS.quality,
      look: raw?.look === 'limpo' ? 'limpo' : 'pixel',
      engine: raw?.engine === 'antigo' || raw?.engine === 'gravado' ? raw.engine : 'boxer',
      guides: raw?.guides === true,
      diorama: raw?.diorama !== false,
      music: raw?.music !== false,
      invertPitch: raw?.invertPitch === true,
      invertRoll: raw?.invertRoll === true,
      assist: raw?.assist !== false,
      // Saved before the difficulty: the assistance off was a pilot's choice.
      difficulty: raw?.difficulty === 'piloto' || raw?.difficulty === 'pia' ? raw.difficulty : raw?.assist === false ? 'piloto' : 'pia',
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function writeSettings(storage: Pick<Storage, 'setItem'> | null, settings: Settings): void {
  try {
    storage?.setItem(KEY, JSON.stringify(settings));
  } catch {
    // No storage: the settings last this visit.
  }
}

export function nextQuality(quality: Quality): Quality {
  return QUALITIES[(QUALITIES.indexOf(quality) + 1) % QUALITIES.length]!;
}
