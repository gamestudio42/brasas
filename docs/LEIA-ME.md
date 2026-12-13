# BRasas

> **Nova sessão ou nova conta?** Comece por [HANDOFF.md](HANDOFF.md): o estado atual, as regras e a fila de trabalho.

Aviação agrícola brasileira: single-player, arcade com física convincente, mundo 3D low poly e
menus, HUD e cenas em pixel art. Nasce do projeto **Prestes** (mesmo autor,
`gamestudio42/prestes`), de quem herda a casca técnica, o pipeline de arte e o kit rural.

**Estado (2026-12-12):** jogável no navegador. Abre no hangar; voa-se o Carcará Seriema 260 em
quatro estágios de conservação, pulveriza-se os talhões do mapa do MVP, pousa-se para encher no
caminhão-pipa, e o dia corre das 6:00 às 16:20. Sem som ainda; cabine em pixel art e campanha são
os próximos passos.

## Rodar

```bash
pnpm install
pnpm dev          # http://localhost:5199
pnpm typecheck
pnpm build
node --experimental-strip-types --test "apps/spike/test/*.test.ts"
```

## Documentação

Tudo em [`docs/`](README.md), por tema:

- **Jogo:** [controles](jogo/controles.md) · [avião](jogo/aviao.md) ·
  [voo](jogo/voo.md) · [pulverização](jogo/pulverizacao.md) ·
  [pouso](jogo/pouso.md) · [dia](jogo/dia.md) · [hangar](jogo/hangar.md) ·
  [HUD](jogo/hud.md) · [cabine](jogo/cabine.md) · [campanha](jogo/campanha.md)
- **Mundo:** [mapa](mundo/mapa.md) · [streaming](mundo/streaming.md)
- **Técnico:** [stack e comandos](tecnico/README.md) · [desempenho](tecnico/desempenho.md) ·
  [testes](tecnico/testes.md)
- **Arte:** [pipeline](arte/pipeline.md) · [REUSE](REUSE.md) (origem e licença)
- **Decisões:** [registro](decisoes.md)

## Estrutura

```
apps/spike        Vite + Three.js: o jogo (src/game, src/world), testes, arte (art-hud → public/hud)
packages/kernel   RNG, hash, ruído, cobertura: puro, sem DOM, sem Three, sem relógio
scripts           hud-*.py: a arte do dono reduzida para o jogo
.gs42/standards   padrões GameStudio42
docs              a documentação
```

O GDD é `asa_brasil_gdd_consolidado.md` e a lore é do dono, ambos fora do repositório.
Código vindo do Prestes é AGPL-3.0, e o ambiente, CC-BY-4.0 (ver `docs/REUSE.md`).
