# Técnico

## Stack

- **Vite + Three.js + TypeScript**, um app em `apps/spike`.
- `packages/kernel`: RNG xoshiro128**, hash FNV-1a, ruído, contagem de cobertura. **Puro**: sem
  Three, sem DOM, sem relógio; roda no worker e nos testes.
- Também puros: `apps/spike/src/world/{spots,fields-data,kinds,terrain-data,height}.ts` e os
  módulos de jogo `game/{ground,day,settings,strip-pilot,conservation,drift}.ts`.
- Padrões do estúdio em `.gs42/standards` (ler antes de mudar código ou design).

## Comandos

```bash
pnpm install
pnpm dev          # http://localhost:5199
pnpm typecheck
pnpm build
node --experimental-strip-types --test "apps/spike/test/*.test.ts"
```

## Parâmetros de URL

| Parâmetro | Efeito |
| --- | --- |
| `?conservacao=0..3` | Estágio do avião |
| `?hangar=0` | Não abre no hangar |
| `?hud=codigo` | HUD desenhado em código, sem as imagens |
| `?look=clean` | Sem o visual pixelado |
| `?pixel=2..4` | Tamanho do pixel do mundo |
| `?levels=n` | Níveis de cor por canal |
| `?density=0..1` | Quanto da vegetação é desenhado |
| `?bake=fresh` | Gera o mundo de novo |

## Render

- **Visual pixelado** (`world/look.ts`): o mundo é desenhado num alvo pequeno (um pixel de jogo =
  3 pixels de tela na qualidade MÉDIA) com filtro nearest, paleta curta, contorno e sol rasante.
- **HUD em escala inteira**: os canvases de pixel art são ampliados por um fator inteiro (3× em
  1920 × 1080, 2× em 1366 × 768), com `image-rendering: pixelated`.

## Arquivos de jogo principais

| Arquivo | O quê |
| --- | --- |
| `main.ts` | A cena, o laço, as teclas, o dia, o hangar, os ganchos `__brasas` |
| `game/aircraft.ts` | O avião: ar, rolagem, eventos de pouso |
| `game/instructor.ts` | O voo "apontar e ir" |
| `game/ground.ts` | Rodas, toque, peso, avarias |
| `game/cockpit.ts` | O painel e o rádio |
| `game/clipboard.ts` | A prancheta e as abas |
| `game/hangar.ts` | A cena do hangar |
| `game/photo-novel.ts` | A fotonovela |
| `game/day.ts` | O fim do dia e o pouso forçado |

Mais em [desempenho.md](desempenho.md) e [testes.md](testes.md).
