/**
 * Which video chip the game draws on, as the browser names it, and whether it
 * looks like the weak one of a notebook with two (owner, 12/12): the MENU's
 * AJUDA shows it, and how to send the browser to the strong one.
 *
 * Pure: the name comes in as the browser gives it (main.ts reads it from
 * WebGL), and goes out short and readable.
 */
import { L } from './lang.ts';
export interface GpuInfo {
  /** Short, capitals, at most 44 letters. */
  name: string;
  /** Built into the processor: on a notebook with two, likely the wrong one. */
  integrated: boolean;
  /** Drawn by the processor in software: no video chip at all. */
  software: boolean;
}

const SOFTWARE = /swiftshader|llvmpipe|softpipe|basic render|software/i;
const INTEGRATED = /intel|uhd|iris|hd graphics|radeon\(tm\) graphics|radeon graphics|vega \d+ graphics|mali|adreno|powervr/i;

/** The name the browser gives (e.g. "ANGLE (Vendor, Chip (0x1234) Direct3D11 vs_5_0 ps_5_0, D3D11)"), made readable. */
export function gpuInfo(raw: string): GpuInfo {
  let name = raw.trim();
  // ANGLE wraps it: "ANGLE (vendor, the chip ... Direct3D11 ..., D3D11)".
  const angle = /^ANGLE \((.*)\)$/.exec(name);
  if (angle) {
    const parts = angle[1]!.split(',').map((part) => part.trim());
    name = parts.length >= 2 ? parts[1]! : parts[0]!;
  }
  name = name
    .replace(/\(0x[0-9a-f]+\)/gi, '')
    .replace(/\b(Direct3D\d*|vs_\d_\d|ps_\d_\d|D3D\d+|OpenGL.*|Metal.*)\b/gi, '')
    .replace(/\((R|TM)\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleUpperCase('pt-BR');
  if (!name) name = L('DESCONHECIDA', 'UNKNOWN');
  if (name.length > 44) name = name.slice(0, 44).trim();
  const software = SOFTWARE.test(raw);
  return { name, software, integrated: !software && INTEGRATED.test(raw) };
}
