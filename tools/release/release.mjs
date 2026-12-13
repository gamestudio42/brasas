// The GameStudio42 game server's release: the production build served under
// /games/<game_id>/, zipped with index.html at the root of the archive
// (.gs42/standards/rules/web/deployment.md).
//
//   node tools/release/release.mjs            -> release/brasas-<version>.zip
//   node tools/release/release.mjs --id teste -> a throwaway id, for a trial upload
//
// GitHub Pages does not need this: its workflow builds with BASE_PATH=/brasas/.
// No dependencies: the archive is written here, stored (the images and the music
// are compressed already).
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const DIST = join(ROOT, 'apps/spike/dist');
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const idAt = process.argv.indexOf('--id');
const gameId = idAt > 0 ? process.argv[idAt + 1] : 'brasas';
const version = pkg.version;

const built = spawnSync('pnpm', ['build'], {
  cwd: ROOT,
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: { ...process.env, BASE_PATH: `/games/${gameId}/` },
});
if (built.status !== 0) process.exit(built.status ?? 1);

/** Every file under `dir`, as paths relative to it with forward slashes; source maps and dotfiles left out. */
function files(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.')) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...files(path));
    else if (!name.endsWith('.map')) out.push(path);
  }
  return out;
}

const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(data) {
  let c = 0xffffffff;
  for (const byte of data) c = CRC[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Today, in the archive's own date format (the time left at midnight). */
const now = new Date();
const DOS_DATE = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();

/** A ZIP of `entries` ([name, bytes]), stored, no compression. */
function zip(entries) {
  const parts = [];
  const central = [];
  let offset = 0;
  for (const [name, data] of entries) {
    const nameBytes = Buffer.from(name, 'utf8');
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // UTF-8 names
    local.writeUInt16LE(DOS_DATE, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    parts.push(local, nameBytes, data);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(20, 4);
    entry.writeUInt16LE(20, 6);
    entry.writeUInt16LE(0x0800, 8);
    entry.writeUInt16LE(DOS_DATE, 14);
    entry.writeUInt32LE(crc, 16);
    entry.writeUInt32LE(data.length, 20);
    entry.writeUInt32LE(data.length, 24);
    entry.writeUInt16LE(nameBytes.length, 28);
    entry.writeUInt32LE(offset, 42);
    central.push(entry, nameBytes);
    offset += 30 + nameBytes.length + data.length;
  }
  const size = central.reduce((sum, part) => sum + part.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(size, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, ...central, end]);
}

const entries = files(DIST).map((path) => [relative(DIST, path).split(sep).join('/'), readFileSync(path)]);
if (!entries.some(([name]) => name === 'index.html')) throw new Error('index.html is not at the root of the build');
const leaked = entries.filter(([name]) => /(^|\/)\.env|\.pem$|\.key$/.test(name));
if (leaked.length) throw new Error(`secrets in the build: ${leaked.map(([name]) => name).join(', ')}`);
mkdirSync(join(ROOT, 'release'), { recursive: true });
const out = join(ROOT, 'release', `${gameId}-${version}.zip`);
writeFileSync(out, zip(entries));
console.log(`game_id ${gameId}, version ${version}: ${relative(ROOT, out)} (${entries.length} files, ${(statSync(out).size / 1048576).toFixed(1)} MB)`);
