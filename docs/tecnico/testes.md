# Testes

## Node, sem navegador

```bash
node --experimental-strip-types --test "apps/spike/test/*.test.ts"
```

56 testes (2026-12-12): voo do instrutor, deriva e faixa, mapa, conservação e tanque, vibração,
saves, toque e rolagem (`ground.test.ts`), fim do dia (`day.test.ts`). Imports precisam de `.ts`,
e importações só de tipo usam `import type`.

## Ganchos do navegador (`window.__brasas`)

| Gancho | O quê |
| --- | --- |
| `pump(n)`, `bench(n)` | Avança n quadros sem rAF; mede |
| `sprayRun({ field, height, maxMinutes, refill })` | O piloto de teste voa um talhão, voltando para encher |
| `touchTest({ surface, kind, pitch, speed, wind, crab })` | Um toque de propósito; diz o que aconteceu |
| `takeoffTest({ load, conservation, wind })` | Corrida de decolagem |
| `fillTest()`, `finishTow()` | Reabastecer; passar a fotonovela do reboque |
| `hangar(lugar?)` | Estado do hangar; usa um lugar como um clique |
| `assist(on?, lineUp?)` | A ASSISTÊNCIA: liga ou desliga, a próxima faixa, a altura e o caminho no ar; `lineUp` põe o avião 30 m antes da faixa, ou `{ before, side, height, turn }` |
| `clock(minutos)` | Acerta o relógio |
| `quality('baixa' \| 'media' \| 'alta')` | Troca a qualidade |
| `saveGame(n)`, `loadGame(n)`, `slots()` | Saves |
| `conservacao(n)`, `help(true)`, `clipboard(aba)` | Estágio, ajuda, prancheta |
