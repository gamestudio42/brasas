/**
 * The keys the player can change (owner, 13/12: "um keybind?"). The game reads
 * its keys by their default names ('w', 'p', ' '...); a key pressed goes through
 * `remap` first, which turns the player's key into the default one it stands for.
 * A default key given to another action does nothing of its own any more.
 *
 * Kept in the browser (brasas.teclas). Pure: no DOM beyond the Storage handed in.
 */
import { L } from './lang.ts';

export interface KeyAction {
  /** The key the game's code reads (the default). */
  id: string;
  label: string;
}

/** What can be changed, in the order the TECLAS page lists them. */
export const KEY_ACTIONS: readonly KeyAction[] = [
  { id: 'w', label: L('NARIZ PARA BAIXO', 'NOSE DOWN') },
  { id: 's', label: L('NARIZ PARA CIMA', 'NOSE UP') },
  { id: 'a', label: L('ROLAR À ESQUERDA', 'ROLL LEFT') },
  { id: 'd', label: L('ROLAR À DIREITA', 'ROLL RIGHT') },
  { id: 'q', label: L('LEME À ESQUERDA', 'RUDDER LEFT') },
  { id: 'e', label: L('LEME À DIREITA', 'RUDDER RIGHT') },
  { id: 'z', label: L('NIVELAR', 'LEVEL OFF') },
  { id: '+', label: L('MAIS POTÊNCIA', 'MORE THROTTLE') },
  { id: '-', label: L('MENOS POTÊNCIA', 'LESS THROTTLE') },
  { id: ' ', label: L('PULVERIZAR', 'SPRAY') },
  { id: 'p', label: L('ELÁSTICO', 'BUNGEE') },
  { id: 'f', label: L('ENCHER', 'REFILL') },
  { id: 'm', label: L('MAPA', 'MAP') },
  { id: 'c', label: L('OLHAR EM VOLTA', 'LOOK AROUND') },
  { id: 'v', label: L('CÂMERA', 'CAMERA') },
  { id: 'n', label: L('RÁDIO', 'RADIO') },
  { id: 'b', label: L('RADINHO (MÚSICA)', 'WALKMAN (MUSIC)') },
  { id: 'l', label: L('LUZES', 'LIGHTS') },
  { id: 'g', label: L('CHAVE DO MOTOR', 'IGNITION KEY') },
  { id: 't', label: L('DICA', 'HINT') },
];

const KEY = 'brasas.teclas';

/** The player's choices: action id → the key that does it now (only those changed). */
export type KeyBindings = Record<string, string>;

export function readBindings(storage: Pick<Storage, 'getItem'> | null): KeyBindings {
  try {
    const raw = JSON.parse(storage?.getItem(KEY) ?? 'null') as unknown;
    if (!raw || typeof raw !== 'object') return {};
    const out: KeyBindings = {};
    for (const action of KEY_ACTIONS) {
      const key = (raw as Record<string, unknown>)[action.id];
      if (typeof key === 'string' && key.length > 0) out[action.id] = key;
    }
    return out;
  } catch {
    return {};
  }
}

export function writeBindings(storage: Pick<Storage, 'setItem' | 'removeItem'> | null, bindings: KeyBindings): void {
  try {
    if (Object.keys(bindings).length === 0) storage?.removeItem(KEY);
    else storage?.setItem(KEY, JSON.stringify(bindings));
  } catch {
    // No storage: this visit only.
  }
}

/** The key that does `action` now. */
export function keyFor(bindings: KeyBindings, action: string): string {
  return bindings[action] ?? action;
}

/** A key the player may give: one character or a named key, but not the ones the game keeps (Esc, Enter, the pause...). */
export function bindable(key: string): boolean {
  const k = key.toLowerCase();
  if (['escape', 'enter', 'tab', 'pause', 'f1', 'f2', 'f5', 'f11', 'f12', 'meta', 'os', 'contextmenu'].includes(k)) return false;
  return k.length === 1 || /^(arrow(up|down|left|right)|shift|control|alt|backspace|insert|delete|home|end|pageup|pagedown|f\d{1,2}|numpad\d)$/.test(k);
}

/**
 * `action` done by `key` now. The action that had `key` before takes `action`'s old
 * key (a swap), so no two actions share a key and none is left without one.
 */
export function bind(bindings: KeyBindings, action: string, key: string): KeyBindings {
  const k = key.toLowerCase();
  const out: KeyBindings = { ...bindings };
  const old = keyFor(bindings, action);
  for (const other of KEY_ACTIONS) {
    if (other.id !== action && keyFor(bindings, other.id) === k) out[other.id] = old;
  }
  out[action] = k;
  for (const id of Object.keys(out)) if (out[id] === id) delete out[id];
  return out;
}

/**
 * The pressed key (lower case) as the game's code knows it: a key given to an
 * action becomes that action's default; a default key now given away to
 * another key does nothing (''); any other key is itself.
 */
export function remap(bindings: KeyBindings, key: string): string {
  for (const action of KEY_ACTIONS) if (keyFor(bindings, action.id) === key) return action.id;
  if (KEY_ACTIONS.some((action) => action.id === key)) return '';
  if (key === '=' && keyFor(bindings, '+') === '+') return '+';
  if (key === '_' && keyFor(bindings, '-') === '-') return '-';
  return key;
}

/** A key as the page writes it. */
export function keyName(key: string): string {
  const names: Record<string, string> = {
    ' ': L('ESPAÇO', 'SPACE'), arrowup: '↑', arrowdown: '↓', arrowleft: '←', arrowright: '→', shift: 'SHIFT', control: 'CTRL', alt: 'ALT',
    backspace: L('APAGAR', 'BACKSPACE'), insert: 'INSERT', delete: 'DELETE', home: 'HOME', end: 'END', pageup: 'PG UP', pagedown: 'PG DOWN',
  };
  return names[key] ?? key.toUpperCase();
}
