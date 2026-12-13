# Painel 2D novo: os 4 estados numa imagem só

Anexe **só** `painel-4-estados-gabarito.png` (está nesta pasta) e cole o bloco abaixo inteiro.
Salve o resultado como `docs/arte/geracao/geradas/painel 4 estados.png` e me avise.

```
Pixel art game UI asset sheet for a cozy 1986 Brazilian crop-duster game. Use the attached template as an EXACT layout guide and keep its canvas, 1920 x 1080, landscape.

The template has four long horizontal strips stacked on a white page, plus one small square box at the top right. Each strip is the same aircraft instrument panel, seen perfectly straight on, completely flat, no perspective, no shadow outside the strip. Each strip is 634 x 76 art pixels drawn at 2.5x: crisp square pixels, no blur, no gradients, no anti-aliasing, hand-made 16-bit look, readable when shrunk.

THE FOUR STRIPS ARE THE SAME PANEL IN FOUR STATES OF WEAR, top to bottom:
1 (top): very old and abandoned. Olive drab paint mostly gone, heavy orange-brown rust, peeling flakes, dents, a missing screw, grime, red Cerrado dust in the corners.
2: used and worn. Olive paint scratched and chipped, rust only on edges and around screws, light dust.
3: working condition. Olive paint whole with small scratches, bezels clean, a little dust.
4 (bottom): freshly restored, like new. Even satin olive paint, shiny screws, crisp edges, no rust.
Keep every strip's geometry identical; only the wear changes.

MAGENTA AREAS (#FF00FF): holes where the game draws moving needles, gauges, screens and lights later. In every strip paint each magenta area as a flat, empty, very dark recess (#1e1814), exactly the same position, size and shape as in the template. Nothing inside them: no needles, numbers, glass glare, levers or lights. Around the three big round holes paint a worn metal bezel ring, about 2 art pixels wide, with four small screws. The two small round holes side by side right of the stick's well are the FUEL gauge (left) and the SPRAY TANK gauge (right): make them proper built-in aircraft instruments, sunk into the panel like the big dials, each with its own metal bezel ring, two tiny screws, and a small blank placard plate under the pair; they must look integrated in the panel, not added tubes. The smaller round hole under them is the IGNITION LOCK: give it a thick round brass-and-steel bezel ring (2 art pixels) so a key can sit in it. Around every rectangular hole paint a thin beveled metal frame (1 art pixel). The tall wide hole near the left is the control stick's well: under it paint a dark leather stick boot (#3a332d).

MAKE IT FEEL WELL DESIGNED AND DISTRIBUTED: group the instruments on slightly raised sub-plates with their own screws and seams, like a real panel built in sections: the three big flight dials on one plate; the stick well in its own frame; the fuel and spray gauges with the ignition on one small plate; the throttle rail, the spray lever slot and the little lamps and switches on another; the comm radio on the right. Leave even breathing room between groups, with a thin darker gutter line between sections.

THE GREY AREA (#96968c) is the panel plate: olive drab painted sheet metal (#4e5436) with darker seams (#363b25), lighter worn edges (#6c7449), rivets and Phillips screws along the top and bottom edges. On the right third, behind the long wide hole and the three small holes under it, paint the COMM RADIO: a slightly darker grey-metal sub-plate screwed onto the panel, with a small round speaker grille at its left end (between the radio's left edge and the long hole) and two tiny knobs. The radio is part of the panel in all four states and wears with it.

THE SQUARE BOX AT THE TOP RIGHT (cyan frame): paint, centred in it on a flat magenta (#FF00FF) background, one small 1980s battery transistor radio, the kind a pilot straps to the panel to hear music: red plastic case with rounded corners, a cream speaker grille on the left half, a round tuning dial with a tiny red needle, a small amber lamp, a black carry strap on top and a chrome telescopic antenna raised at an angle. Seen straight on, same pixel scale as the panel (about 40 x 34 art pixels), dark 1-pixel outline, no shadow. Only one radio, new and cheerful.

Everything else on the page stays plain white. Absolutely NO text, letters, numbers, labels, brand names or logos anywhere, not even on the radio or on placards. Limited palette: #4e5436 #363b25 #6c7449 #1e1814 #8f8c80 #5c5a52 #b4b1a4 #d8d2bc #b03a28 #864e28 #522e18 #3a332d #2c2622 #c8a048 #f0e2be #c0392b #ffd23f, plus magenta #FF00FF only where the template has it.
```

## Depois de gerar (para quem continuar)

- O gabarito é o `L` de `apps/spike/src/game/cockpit.ts` a 2,5x (`scripts/hud-painel-gabarito.py`), com uma mudança
  (dono, 13/12: "gasolina e tanque mais integrados"): os tubos COMB. e CALDA viram dois mostradores redondos com
  ponteiro, em (258, 27) e (290, 27), raio 12, e a chave desce para (274, 59). Mudar em `L`, trocar `bar()` por um
  mostrador pequeno e ajustar `L.parts` e as áreas de clique. Não precisa de dobra como em `scripts/hud-painel.py`: recortar cada faixa, reduzir para 634 × 76, prender na paleta e limpar os
  poços (WELLS + a fechadura em (270, 41) r 9). As bordas (32 × 76) saem das pontas de cada faixa.
- O radinho: recortar do magenta, reduzir para ~40 × 34 e pôr como peça sobre a borda de cima do painel, acima do
  rádio de comunicação (como o relógio de ponteiro sobre o velocímetro), clicável: liga e desliga a música
  (`settings.music`, a mesma tecla B da cabine 3D).
