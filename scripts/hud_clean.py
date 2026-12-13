"""
The last pass over a HUD sprite (one piece, not a sheet): alpha either 0 or
255, and nothing loose around it. Bits of opaque smaller than a fiftieth of the
biggest piece (specks, stray dashes of an outline) go, and with `thin` the
strands one pixel wide; pinholes of clear inside
it, under 5 pixels, take the colour of a neighbour.

    from hud_clean import despeckle   (or loaded with importlib, as the scripts do)
"""
from __future__ import annotations

from collections import deque

from PIL import Image

STEPS = ((1, 0), (-1, 0), (0, 1), (0, -1))


def _parts(image: Image.Image, want_solid: bool) -> list[list[tuple[int, int]]]:
    w, h = image.size
    alpha = image.getchannel('A').load()
    seen = bytearray(w * h)
    found = []
    for y0 in range(h):
        for x0 in range(w):
            if seen[y0 * w + x0] or (alpha[x0, y0] == 255) != want_solid:
                continue
            part, queue = [], deque([(x0, y0)])
            seen[y0 * w + x0] = 1
            while queue:
                x, y = queue.popleft()
                part.append((x, y))
                for dx, dy in STEPS:
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx] and (alpha[nx, ny] == 255) == want_solid:
                        seen[ny * w + nx] = 1
                        queue.append((nx, ny))
            found.append(part)
    return found


def despeckle(image: Image.Image, share: float = 0.02, thin: bool = False) -> Image.Image:
    """`thin`: also take off strands one pixel wide (no 2x2 block of opaque holds
    them), the stray strips beside an outline. Not for art with fine lines."""
    image = image.convert('RGBA')
    image.putalpha(image.getchannel('A').point(lambda a: 255 if a >= 128 else 0))
    w, h = image.size
    px = image.load()
    if thin:
        alpha = [[px[x, y][3] == 255 for x in range(w)] for y in range(h)]
        block = lambda x, y: 0 <= x < w - 1 and 0 <= y < h - 1 and alpha[y][x] and alpha[y][x + 1] and alpha[y + 1][x] and alpha[y + 1][x + 1]
        for y in range(h):
            for x in range(w):
                if alpha[y][x] and not (block(x, y) or block(x - 1, y) or block(x, y - 1) or block(x - 1, y - 1)):
                    px[x, y] = (0, 0, 0, 0)
    solid = _parts(image, True)
    if solid:
        biggest = max(len(part) for part in solid)
        for part in solid:
            if len(part) < biggest * share:
                for x, y in part:
                    px[x, y] = (0, 0, 0, 0)
    for part in _parts(image, False):
        if len(part) < 5 and all(0 < x < w - 1 and 0 < y < h - 1 for x, y in part):
            for x, y in part:
                for dx, dy in STEPS:
                    colour = px[x + dx, y + dy]
                    if colour[3] == 255:
                        px[x, y] = colour
                        break
    return image
