# AGENTS.md

> **Antes de tudo, leia [docs/HANDOFF.md](docs/HANDOFF.md):** o estado atual, as regras do dono,
> a fila de trabalho e as armadilhas. Atualize a seção "Estado atual" dele a cada entrega.

## O que é este repositório

**BRasas** — jogo de aviação agrícola brasileira (single-player, arcade com física
convincente, mundo 3D low poly, menus e HUD em pixel art). Nasce do projeto **Prestes**
(mesmo autor), de quem herda a casca técnica, o pipeline de arte e o kit rural.

Estado: **jogável** (spike de voo em andamento). `docs/REUSE.md` diz o que vem do Prestes,
arquivo por arquivo. O GDD é `asa_brasil_gdd_consolidado.md` (fora do repositório);
as decisões já tomadas estão em `docs/decisoes.md`, e a documentação inteira em `docs/README.md`.

## Estrutura

```
apps/spike       Vite + Three.js; cena, streaming e painel de medição
packages/kernel  RNG, hash e ruído — puro, sem DOM, sem Three, sem relógio
.gs42/standards  padrões GameStudio42 (ler antes de mudar código ou design)
docs/REUSE.md    mapa de reaproveitamento
```

## Comandos

```bash
pnpm install
pnpm dev          # http://localhost:5199
pnpm typecheck
pnpm build
```

## Regras

- Tudo que o jogo busca (`fetch`, modelos, áudio) passa por `BASE_URL` de `apps/spike/src/env.ts`: o build
  publicado roda em `/brasas/` ou `/games/brasas/`. Ferramenta de teste nova fica atrás de `DEV_TOOLS`.
  Publicação: [docs/PUBLICAR.md](docs/PUBLICAR.md).

- `packages/kernel` e `apps/spike/src/world/{spots,fields-data,kinds,terrain-data,height}.ts` são
  **puros**: sem Three, sem DOM, sem `performance.now()`. Eles rodam no worker e nos testes.
- Todo número de desempenho se mede com `__brasas.pump()` + `__brasas.bench()`, nunca pelo
  FPS do painel: com a janela ocluída o Chromium entrega rAF a ~1 Hz.
- O mundo é gerado por semente **uma vez**, no carregamento (workers), e guardado no
  IndexedDB. Mudou o gerador (altura, `spots.ts`, talhões)? Mude `BAKE_VERSION` em
  `world-store.ts`, senão o cache mostra o mundo antigo. Em voo nada é gerado.
- Mudar densidade muda o orçamento: `DENSITY` (em `spots.ts`) e os alcances `CROP_*` e
  `TREE_*` (em `vegetation-streamer.ts`) são o lugar da decisão.
- O mundo é 8 km; o avião voa no terço central. O terreno fino vai a 2560 m; a terra
  grossa passa por baixo dele, rebaixada onde precisa, e os tiles finos têm saia: não há buraco.
- O que vem do Prestes é AGPL-3.0 (código) e CC-BY-4.0 (ambiente). Não copiar asset de
  terceiro sem registrar origem e licença em `docs/REUSE.md`.

## Próximo marco

Spike de voo: física arcade, Mouse Aim e a sensação de pilotagem. É o que decide a engine
(§13.3 do GDD). Não expandir conteúdo antes disso.
