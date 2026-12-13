<p align="center">
  <img src="apps/spike/public/icon-512.png" width="88" alt="BRasas">
</p>

<h1 align="center">BRasas</h1>

<p align="center"><strong>An old crop duster, a red-earth strip and the whole Cerrado to spray.</strong></p>

<p align="center">
  <a href="https://gamestudio42.github.io/brasas/"><img src="https://img.shields.io/badge/Play-e0662a?style=for-the-badge&labelColor=21160e&color=e0662a" alt="Play BRasas"></a>
  <a href="https://github.com/gamestudio42/brasas/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/gamestudio42/brasas/ci.yml?branch=main&style=for-the-badge&labelColor=21160e&label=CI" alt="CI status"></a>
  <a href="https://github.com/gamestudio42"><img src="https://img.shields.io/badge/Game_Studio_42-21160e?style=for-the-badge&labelColor=21160e&color=8fbf6a" alt="Game Studio 42"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-AGPL--3.0--or--later-e0662a?style=for-the-badge&labelColor=21160e" alt="License: AGPL-3.0-or-later"></a>
</p>

<p align="center">
  Brazilian agricultural aviation, 1986. Juvenal "Brasa" flies the Seriema, a tired
  single-engine crop duster, for Dona Dulce's little air service. Take the orders off
  the hangar board, spray the soy, cane and rice plots swath by swath, land on dirt to
  refill at the truck, and make it home before 16:30. A low-poly 3D world with pixel-art
  menus, cockpit and photo-novel scenes. In Portuguese. Nothing to install.
</p>

<p align="center">
  <a href="https://gamestudio42.github.io/brasas/"><img src="docs/screenshots/play.svg" alt="Play BRasas in the browser" height="56"></a>
</p>

<p align="center">
  <a href="https://gamestudio42.github.io/brasas/"><img src="docs/screenshots/cover.jpg" alt="Dona Dulce hands Juvenal the new Seriema for his hiring test" width="800"></a>
</p>

## See the work

<table>
<tr>
<td align="center" width="50%" valign="top">
<img src="docs/screenshots/spraying.jpg" alt="Spraying the Kaminskis' soy in the lent, rusted Seriema" width="460"><br>
Spray the plot swath by swath; the clipboard keeps the order.
</td>
<td align="center" width="50%" valign="top">
<img src="docs/screenshots/windbreaks.jpg" alt="Eucalyptus windbreaks at the end of a field" width="460"><br>
Power lines and eucalyptus rows wait at the field ends.
</td>
</tr>
<tr>
<td align="center" width="50%" valign="top">
<img src="docs/screenshots/forecast.jpg" alt="The forecast board: thermometer, hygrometer and a pinned note" width="460"><br>
The forecast board at home says what tomorrow brings.
</td>
<td align="center" width="50%" valign="top">
<img src="docs/screenshots/marked-day.jpg" alt="A burning-season morning, Dona Rosália on the radio" width="460"><br>
Marked days of the season: fire, cold front, first rain, dry spell.
</td>
</tr>
</table>

## Why BRasas

- **Fly it, don't fight it.** Arcade handling with believable physics: the aim leads, the
  plane follows. Wind drifts the spray, a hard landing bends the gear.
- **A working day.** 6:00 to 16:20. One or two contracts, a tank of mix, a tank of fuel,
  and the bill at the end of the day.
- **Before GPS.** Until chapter 4 the flaggers, Tião and Neném, mark each swath at the
  field's ends. The light bar comes later.
- **A season of weather.** One day played is one week, from September to April: dry haze,
  burning season, the first rain, summer storms.
- **Photo-novel story.** Dona Dulce, Seu Ozias, Rosália on the AM radio, and days off at
  the fishing spot or the town festival.

## Play

Open **[gamestudio42.github.io/brasas](https://gamestudio42.github.io/brasas/)**.

| Action | How |
| --- | --- |
| Fly | Click the view to take the mouse; the mouse aims, the plane follows |
| Pitch, roll, rudder | `W` `S`, `A` `D`, `Q` `E` |
| Throttle | `+` `-` or the mouse wheel |
| Spray | Hold `Space` |
| Refill at the truck | Stop beside it and press `F` |
| Clipboard (orders, map, accounts, menu) | `Esc`; hold `M` for a glance at the map |
| Help over the panel | `F1` |
| Pause | `F2` |

The full list is in [docs/jogo/controles.md](docs/jogo/controles.md) (Portuguese).

## Develop

Requires Node.js 22+ and pnpm 10.

```sh
pnpm install
pnpm dev        # http://localhost:5199
```

| Command | Purpose |
| --- | --- |
| `pnpm check` | Type check, unit tests and the production build |
| `pnpm test` | Unit tests (`node --test`) |
| `pnpm build` | Production build in `apps/spike/dist` (`BASE_PATH=/path/` to serve it elsewhere) |
| `pnpm release` | The GameStudio42 game-server ZIP: `release/brasas-<version>.zip` |

Every push to `main` builds `apps/spike/dist` for GitHub Pages. In development,
`window.__brasas` holds the testing hooks and `H` shows the measuring panel; a release
build has them only with `?debug=1`.

The design and technical notes are in Portuguese, starting at [docs/README.md](docs/README.md);
[docs/LEIA-ME.md](docs/LEIA-ME.md) is the developer's guide and [AGENTS.md](AGENTS.md) the
rules for agents.

## Licence

| Path | License |
| --- | --- |
| Code: `apps/`, `packages/`, `scripts/`, `tools/`, root build and config files | `AGPL-3.0-or-later` |
| Art, screenshots and documentation: `apps/spike/public/hud/`, `apps/spike/public/icon-*.png`, `docs/`, `art-src/` | `CC-BY-4.0` |
| Sounds from Freesound: `apps/spike/public/audio/beds/`, `oneshots/`, `sfx/` | `CC0-1.0` (credited in [docs/REUSE.md](docs/REUSE.md)) |
| Font: `apps/spike/public/fonts/` | `OFL-1.1` |

See [LICENSING.md](LICENSING.md) for the details, the 3D models reused from Prestes and the
soundtrack.

The images were made with GPT, the music with Suno and the code with Claude, from the
author's ideas and many hours of testing. A work of fiction: the game encourages neither
drug use nor reckless flying.
