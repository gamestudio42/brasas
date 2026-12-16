# Licensing

BRasas is free software. The game code is under the GNU Affero General Public License,
version 3 or later ([LICENSE](LICENSE)); the corresponding source is this repository.

| Path | License | Notes |
| --- | --- | --- |
| `apps/`, `packages/`, `scripts/`, `tools/`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `tsconfig*.json`, `.github/` | AGPL-3.0-or-later | `packages/kernel` comes from Prestes, same author and license |
| `apps/spike/public/hud/`, `apps/spike/public/icon-*.png`, `art-src/`, `docs/` | CC-BY-4.0 | © 2026 Game Studio 42. Images generated with GPT from the author's prompts, then cut and palette-locked by `scripts/` |
| `apps/spike/public/models/` | CC-BY-4.0 | Prestes project and the author's own Blender set (`tools/blender-cidade/`); origin per file in [docs/REUSE.md](docs/REUSE.md) |
| `apps/spike/public/audio/beds/`, `oneshots/`, `sfx/` | CC0-1.0 | Freesound; author and link per file in [docs/REUSE.md](docs/REUSE.md) |
| `apps/spike/public/audio/radio/` | CC-BY-4.0 | © 2026 Game Studio 42. The spoken lines, generated with Chatterbox (MIT) from voice references the author made; details in [docs/REUSE.md](docs/REUSE.md) |
| `apps/spike/public/audio/music/` | see below | The soundtrack, made with Suno |
| `apps/spike/public/fonts/` | OFL-1.1 | Pixelify Sans, [OFL.txt](apps/spike/public/fonts/OFL.txt) |

## The soundtrack

The ten instrumental tracks in `apps/spike/public/audio/music/` were generated with Suno.
Their terms depend on the plan the account had when each track was made: on the free
plan Suno keeps the ownership and allows only non-commercial use; on a paid plan the
author owns the tracks. Until that is settled the soundtrack is **not** covered by
CC-BY-4.0 or CC0; it is shipped for playing this free game only.

Real brands do not appear in the game. GPT, Suno and Claude are named in the author's note
as credits.
