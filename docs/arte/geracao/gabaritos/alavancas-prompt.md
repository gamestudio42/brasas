# Alavancas do painel: manete e barra de pulverizar

Anexe **só** `alavancas-gabarito.png` (nesta pasta) e cole o bloco abaixo inteiro.
Salve o resultado como `docs/arte/geracao/geradas/alavancas.png` e me avise.

```
Pixel art game sprite sheet for a cozy 1986 Brazilian crop-duster game. Use the attached template as an EXACT layout guide and keep its canvas, 1920 x 1080, landscape: two square boxes side by side on a white page, each filled with flat magenta (#FF00FF). Paint one object centred in each box, on that flat magenta background, nothing else on the page.

These are the HANDLES ONLY of two levers on an old aircraft instrument panel; the slots they slide in are already painted on the panel, so do NOT draw any slot, plate, rail or panel. Both seen straight from the front, flat, no perspective, upright.

LEFT BOX: the THROTTLE handle. A chunky black bakelite T-shaped grip, wider than tall, on a short polished steel stem pointing straight down out of it. Worn glossy black with a few scuffs and a small dull brass cap in the middle of the grip. About 15 x 9 art pixels for the grip, the stem 3 pixels wide and 6 long.

RIGHT BOX: the SPRAY VALVE lever handle. A round red knob (#c0392b, darker red shading, one small white highlight) on a thin steel shaft pointing straight down, like a ball-top lever on old farm machinery. About 9 x 9 art pixels for the ball, the shaft 2 pixels wide and 10 long.

Style: crisp hand-made 16-bit pixel art drawn big so each art pixel is a clean square block, a dark 1-pixel outline (#1e1814), no anti-aliasing, no blur, no gradients, no shadow on the background, readable when shrunk to its real size. Slightly worn, matching an olive-drab 1970s panel. Limited palette: #1e1814 #2c2622 #0b0907 #5c5a52 #8f8c80 #b4b1a4 #d8d2bc #c8a048 #7a5a20 #b03a28 #c0392b #e07a2e, plus magenta #FF00FF only as the background inside the boxes.

Absolutely NO text, letters, numbers, brand names or logos anywhere.
```

## Depois de gerar (para quem continuar)

Recortar cada peça do magenta e reduzir: a manete com 13 px de largura (a pega), a da barra com 9 px. `cockpit.ts`:
`throttle()` desenha a pega em `y = rail.bottom - knob` no meio de `L.rail`, e `lever()` desenha a bola em cima com
a barra fechada e embaixo com ela aberta, em `L.slot`. O poço vem da arte do painel.
