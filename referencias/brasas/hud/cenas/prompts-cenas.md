# Cenas em pixel art para fechar o dia

## Como a navegação funciona

Cada lugar é uma tela parada de 640 × 360 px de arte (gerada a 3×, em 1920 × 1080). Você clica nos objetos, igual no hangar. Cada tela tem uma saída (porta) que volta para o **mapa da vila**, e o mapa é a tela de navegação entre os lugares.

Fluxo do fim do dia: **pousar → hangar (consertos) → caminhonete → mapa da vila → peças / bar / cooperativa → casa → jantar e dormir → manhã seguinte no hangar (autosave)**.

O relógio continua correndo na vila. A loja e a cooperativa fecham às 18:00, o bar fica aberto até mais tarde, e dormir encerra o dia.

## Regras (já embutidas em cada prompt)

- Mesmo estilo do hangar: pixel art 16-bit aconchegante, Cerrado brasileiro, fim dos anos 80.
- Sem texto legível, sem letras.
- Luz do fim da tarde ou do entardecer.
- Paleta do hangar.
- **Magenta** é o lugar de um personagem, que entra como sprite separado. Deixe essa área vazia.
- **Ciano** é um objeto clicável, que deve ser pintado no fundo.
- **Amarelo** é só decoração.

Para cada cena, anexe o gabarito indicado e cole o bloco inteiro. Cada bloco já está completo.

## 1. Mapa da vila (`vila`)

Anexe `vila-gabarito-1920x1080.png`:

```
Pixel art game background, cozy 16-bit style, Brazilian Cerrado small town, late 1980s, warm late-afternoon
/ dusk light. Exact canvas 1920 x 1080 (640 x 360 art pixels at 3x, crisp 3x3 blocks, no anti-aliasing,
no blur), top-down map view (not a side view). Follow the attached template exactly: CYAN areas contain the object described. No people
unless asked, no readable text or letters anywhere.
Palette: earthy browns #6e4a26 #a8743e, cream #f0e2be, ink #1e1814, rust #8e4a22 #b8662e,
olive #4e5436 #5f6b35, metal #8f8c80 #5c5a52, sky #9cc3dc, red earth #b0603a.
Top-down illustrated map of a tiny Cerrado town, like a painted board-game map, red-earth roads crossing.
CYAN 1: the Aero Brasa hangar with a small red-earth airstrip. CYAN 2: a junkyard with old airplane and
tractor parts plus a small parts shop. CYAN 3: a corner bar/grocery with plastic tables outside.
CYAN 4: a small cooperative office with a water tower. CYAN 5: a modest pilot's house with a porch and a
pickup truck. YELLOW 6: a little square with a white church. Fields and trees around, a few cattle.
```

## 2. Ferro-velho e loja de peças (`pecas`)

Anexe `pecas-gabarito-1920x1080.png`:

```
Pixel art game background, cozy 16-bit style, Brazilian Cerrado small town, late 1980s, warm late-afternoon
/ dusk light. Exact canvas 1920 x 1080 (640 x 360 art pixels at 3x, crisp 3x3 blocks, no anti-aliasing,
no blur), straight-on view, flat like a theater stage. Follow the attached template exactly: MAGENTA areas
stay EMPTY (characters are added later as sprites), CYAN areas contain the object described. No people
unless asked, no readable text or letters anywhere.
Palette: earthy browns #6e4a26 #a8743e, cream #f0e2be, ink #1e1814, rust #8e4a22 #b8662e,
olive #4e5436 #5f6b35, metal #8f8c80 #5c5a52, sky #9cc3dc, red earth #b0603a.
Interior of a cluttered aircraft and tractor parts shop attached to a junkyard. CYAN 1: wooden counter
with an old cash register. CYAN 2: tall shelves with aircraft parts (propeller, wheels, gauges, spark
plugs, oil cans). CYAN 3: open back door showing a junkyard with a wrecked old crop duster and scrap.
CYAN 4: a small order notebook hanging on a nail. CYAN 5: front door to the street. MAGENTA A: shopkeeper
spot behind the counter, empty.
```

## 3. Bar e mercearia (`bar`)

Anexe `bar-gabarito-1920x1080.png`:

```
Pixel art game background, cozy 16-bit style, Brazilian Cerrado small town, late 1980s, warm late-afternoon
/ dusk light. Exact canvas 1920 x 1080 (640 x 360 art pixels at 3x, crisp 3x3 blocks, no anti-aliasing,
no blur), straight-on view, flat like a theater stage. Follow the attached template exactly: MAGENTA areas
stay EMPTY (characters are added later as sprites), CYAN areas contain the object described. No people
unless asked, no readable text or letters anywhere.
Palette: earthy browns #6e4a26 #a8743e, cream #f0e2be, ink #1e1814, rust #8e4a22 #b8662e,
olive #4e5436 #5f6b35, metal #8f8c80 #5c5a52, sky #9cc3dc, red earth #b0603a.
Interior of a small rural bar and grocery. CYAN 1: counter with a jar of sweets and a worn "fiado"
notebook (no text). CYAN 2: cork board with pinned papers. CYAN 3: shelf with an AM radio and an old TV.
CYAN 4: a public phone on the wall. CYAN 5: saloon doors. MAGENTA A: bar owner spot behind the counter;
MAGENTA B: an empty table with two chairs and cards on it (players added later).
```

## 4. Escritório da cooperativa (`coop`)

Anexe `coop-gabarito-1920x1080.png`:

```
Pixel art game background, cozy 16-bit style, Brazilian Cerrado small town, late 1980s, warm late-afternoon
/ dusk light. Exact canvas 1920 x 1080 (640 x 360 art pixels at 3x, crisp 3x3 blocks, no anti-aliasing,
no blur), straight-on view, flat like a theater stage. Follow the attached template exactly: MAGENTA areas
stay EMPTY (characters are added later as sprites), CYAN areas contain the object described. No people
unless asked, no readable text or letters anywhere.
Palette: earthy browns #6e4a26 #a8743e, cream #f0e2be, ink #1e1814, rust #8e4a22 #b8662e,
olive #4e5436 #5f6b35, metal #8f8c80 #5c5a52, sky #9cc3dc, red earth #b0603a.
Interior of a modest farmers' cooperative office. CYAN 1: desk with papers, stamp and typewriter.
CYAN 2: big wall map of farm fields with pins. CYAN 3: cashier window with a small safe. CYAN 4: steel
filing cabinet. CYAN 5: glass door. Ceiling fan, wall calendar, plant in a can. MAGENTA A: clerk's chair
spot, empty.
```

## 5. Casa do piloto (`casa`)

Anexe `casa-gabarito-1920x1080.png`:

```
Pixel art game background, cozy 16-bit style, Brazilian Cerrado small town, late 1980s, warm late-afternoon
/ dusk light. Exact canvas 1920 x 1080 (640 x 360 art pixels at 3x, crisp 3x3 blocks, no anti-aliasing,
no blur), straight-on view, flat like a theater stage. Follow the attached template exactly: MAGENTA areas
stay EMPTY (characters are added later as sprites), CYAN areas contain the object described. No people
unless asked, no readable text or letters anywhere.
Palette: earthy browns #6e4a26 #a8743e, cream #f0e2be, ink #1e1814, rust #8e4a22 #b8662e,
olive #4e5436 #5f6b35, metal #8f8c80 #5c5a52, sky #9cc3dc, red earth #b0603a.
Interior of a simple, cozy pilot's house at dusk. CYAN 1: table with a plate of rice and beans and an oil
lamp. CYAN 2: simple bed with a colorful blanket. CYAN 3: wall with pinned polaroid photos (blank, no
faces needed). CYAN 4: wood-burning stove with pans. CYAN 5: window showing the orange dusk sky.
CYAN 6: front door. Hanging pilot jacket and cap, small radio, cat bowl.
```

## Sprites opcionais

Os nomes dos personagens seguem o lore.

### Vendedor do ferro-velho

```
Same style and palette as the attached scenes: cozy 16-bit pixel art, Brazilian Cerrado, late 1980s, crisp 3x3 pixel blocks, no anti-aliasing, transparent background, no text. Palette: earthy browns #6e4a26 #a8743e, cream #f0e2be, ink #1e1814, rust #8e4a22 #b8662e, olive #4e5436 #5f6b35, metal #8f8c80 #5c5a52.
A pixel art sprite of an old junkyard parts seller in a stained shirt, standing behind a counter (visible from the waist up), front view, exact 144 x 240 pixels (48 x 80 art pixels at 3x).
```

### Dono do bar

```
Same style and palette as the attached scenes: cozy 16-bit pixel art, Brazilian Cerrado, late 1980s, crisp 3x3 pixel blocks, no anti-aliasing, transparent background, no text. Palette: earthy browns #6e4a26 #a8743e, cream #f0e2be, ink #1e1814, rust #8e4a22 #b8662e, olive #4e5436 #5f6b35, metal #8f8c80 #5c5a52.
A pixel art sprite of a friendly rural bar owner with a mustache and apron, standing behind a counter (visible from the waist up), front view, exact 144 x 240 pixels (48 x 80 art pixels at 3x).
```

### Atendente da cooperativa

```
Same style and palette as the attached scenes: cozy 16-bit pixel art, Brazilian Cerrado, late 1980s, crisp 3x3 pixel blocks, no anti-aliasing, transparent background, no text. Palette: earthy browns #6e4a26 #a8743e, cream #f0e2be, ink #1e1814, rust #8e4a22 #b8662e, olive #4e5436 #5f6b35, metal #8f8c80 #5c5a52.
A pixel art sprite of a cooperative office clerk woman with glasses, sitting at a desk (visible from the waist up), front view, exact 144 x 240 pixels (48 x 80 art pixels at 3x).
```

### Peões jogando truco

```
Same style and palette as the attached scenes: cozy 16-bit pixel art, Brazilian Cerrado, late 1980s, crisp 3x3 pixel blocks, no anti-aliasing, transparent background, no text. Palette: earthy browns #6e4a26 #a8743e, cream #f0e2be, ink #1e1814, rust #8e4a22 #b8662e, olive #4e5436 #5f6b35, metal #8f8c80 #5c5a52.
A pixel art sprite of two farm workers in straw hats sitting at a small table playing cards, side view, exact 420 x 270 pixels (140 x 90 art pixels at 3x).
```

