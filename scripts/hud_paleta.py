"""
One palette for every screen painted from the owner's generated art (owner, 16/12: "rasterizar
tudo", so the screens stop looking like pictures and read as one game's sprites).

Until now each screen picked its own 40-48 tones, so the same red or green changed from one
screen to the next, and a pick could lose a colour that covered little of its screen (the
plane's green on the fire screen). Now all of them share the clipboard's tones (hud-prancheta.py)
and TONES more, picked once with k-means in OKLab over samples of every screen and of the 3D world, kept in
apps/spike/art-hud/paleta-telas.txt (one "r g b" per line) so the screens do not shift when one
is redrawn. `lock` snaps each pixel to the nearest tone in OKLab (no dither) and then takes off
the lone pixels the generator's speckle leaves: a pixel with no neighbour of its own tone, of
which at least two neighbours agree, takes theirs.

    python scripts/hud_paleta.py        (picks the palette again, from the sources below)

then hud-geradas.py and hud-hangar.py, which lock with it.
"""
from __future__ import annotations

import importlib.util
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
GEN = ROOT / 'docs/arte/geracao/geradas'
ART = ROOT / 'apps/spike/art-hud'
FILE = ART / 'paleta-telas.txt'
TONES = 56

_spec = importlib.util.spec_from_file_location('prancheta', ROOT / 'scripts/hud-prancheta.py')
_prancheta = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_prancheta)
# The photo-novel's conversation strip (STRIP_INK in hud-geradas.py, game/photo-novel.ts).
FIXED = list(dict.fromkeys([*_prancheta.PALETTE, (26, 18, 12)]))


def oklab(rgb: np.ndarray) -> np.ndarray:
    c = rgb.astype(np.float64) / 255.0
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    lms = np.cbrt(c @ np.array([[0.4122214708, 0.5363325363, 0.0514459929],
                                [0.2119034982, 0.6806995451, 0.1073969566],
                                [0.0883024619, 0.2817188376, 0.6299787005]]).T)
    return lms @ np.array([[0.2104542553, 0.7936177850, -0.0040720468],
                           [1.9779984951, -2.4285922050, 0.4505937099],
                           [0.0259040371, 0.7827717662, -0.8086757660]]).T


def palette() -> list[tuple[int, int, int]]:
    """The shared palette, as saved (the fixed tones first)."""
    rows = [line.split() for line in FILE.read_text().splitlines() if line.strip() and not line.startswith('#')]
    return [tuple(int(v) for v in row) for row in rows]


def _nearest(lab: np.ndarray, pal_lab: np.ndarray) -> np.ndarray:
    out = np.empty(len(lab), dtype=np.int32)
    for s in range(0, len(lab), 100000):
        out[s:s + 100000] = np.argmin(((lab[s:s + 100000, None] - pal_lab[None]) ** 2).sum(-1), axis=1)
    return out


def _clean(idx: np.ndarray, passes: int = 2) -> np.ndarray:
    """Lone pixels (4-way) take the tone two or more of their neighbours share. -1 (clear) is never
    painted over nor spread."""
    for _ in range(passes):
        p = np.pad(idx, 1, mode='edge')
        nb = np.stack([p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]], -1)
        lone = (nb != idx[..., None]).all(-1) & (idx >= 0)
        best, most = nb[..., 0].copy(), np.zeros(idx.shape, int)
        for k in range(4):
            n = (nb == nb[..., k:k + 1]).sum(-1)
            m = (n > most) & (nb[..., k] >= 0)
            best[m], most[m] = nb[..., k][m], n[m]
        idx = np.where(lone & (most >= 2), best, idx)
    return idx


def lock(image: Image.Image, tones: list[tuple[int, int, int]] | None = None) -> Image.Image:
    """Every opaque pixel to its nearest shared tone (OKLab, no dither), the lone ones cleaned."""
    pal = np.array(tones or palette(), dtype=np.uint8)
    rgba = np.asarray(image.convert('RGBA'))
    h, w = rgba.shape[:2]
    idx = _nearest(oklab(rgba[..., :3].reshape(-1, 3)), oklab(pal)).reshape(h, w)
    if image.mode == 'RGBA':
        idx = np.where(rgba[..., 3] >= 128, idx, -1)
    idx = _clean(idx)
    out = pal[np.maximum(idx, 0)]
    if image.mode == 'RGBA':
        alpha = np.where(idx >= 0, rgba[..., 3], 0).astype(np.uint8)
        return Image.fromarray(np.dstack([out, alpha]), 'RGBA')
    return Image.fromarray(out, 'RGB')


def _sources() -> list[Image.Image]:
    names = [f'prancha {n:02d}' for n in range(1, 11)] + ['carta dobrada', 'carta com envelope', 'foto antiga']
    names += sorted(p.stem for p in GEN.glob('evento*.png'))
    images = [Image.open(GEN / f'{n}.png').convert('RGB') for n in names if (GEN / f'{n}.png').exists()]
    for name in ('hangar', 'vila', 'pecas', 'bar', 'coop', 'casa'):
        images.append(Image.open(ART / f'{name}-original.png').convert('RGB'))
    images.append(Image.open(ART / 'aviao-4-fases-ref.png').convert('RGB'))
    images = [image.resize((640, 360), Image.Resampling.BOX) for image in images]
    # The 3D world too (prints with the HUD hidden, at 640 x 360), four times over: its greens and sky are
    # what the generated art lacks, and the owner wants the whole game on the one palette (16/12).
    return images + [Image.open(ART / f'paleta-3d-{name}.png').convert('RGB') for name in ('cidade', 'eucalipto')] * 4


def pick(tones: int = TONES, per: int = 8000, rounds: int = 30) -> list[tuple[int, int, int]]:
    rng = np.random.default_rng(42)
    samples = np.concatenate([np.asarray(im).reshape(-1, 3)[rng.choice(640 * 360, per, replace=False)] for im in _sources()])
    lab = oklab(samples)
    fixed = oklab(np.array(FIXED, dtype=np.uint8))
    # k-means++ seeded after the fixed tones, which stay put.
    cent = [lab[rng.integers(len(lab))]]
    for _ in range(tones - 1):
        d = np.min(((lab[:, None] - np.vstack([fixed, cent])[None]) ** 2).sum(-1), axis=1)
        cent.append(lab[rng.choice(len(lab), p=d / d.sum())])
    cent = np.array(cent)
    for _ in range(rounds):
        near = _nearest(lab, np.vstack([fixed, cent])) - len(fixed)
        for j in range(tones):
            if (near == j).any():
                cent[j] = lab[near == j].mean(0)
    near = _nearest(lab, np.vstack([fixed, cent])) - len(fixed)
    picked = [tuple(int(v) for v in samples[near == j].mean(0).round()) for j in range(tones) if (near == j).any()]
    picked.sort(key=lambda c: float(oklab(np.array([c], dtype=np.uint8))[0, 0]))
    return list(dict.fromkeys([*FIXED, *picked]))


if __name__ == '__main__':
    tones = pick()
    FILE.write_text('# The screens\' shared palette (scripts/hud_paleta.py): r g b, the clipboard\'s tones first.\n'
                    + ''.join(f'{r} {g} {b}\n' for r, g, b in tones))
    print(len(tones), 'tones ->', FILE.relative_to(ROOT))
