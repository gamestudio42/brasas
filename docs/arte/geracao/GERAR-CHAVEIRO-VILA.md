# Gerar: chaveiro (pino de extintor) e vila nova

Dois pedidos para o gerador de imagens, no padrão de `GERAR-TUDO.md`: anexe o gabarito (e, na vila, a
referência), cole o bloco inteiro, salve o resultado em `geradas/` com o nome indicado e rode
`python scripts/hud-geradas.py chaveiro-vila`. O jogo liga as peças sozinho quando os PNGs existem.

Gabaritos e referência: `python scripts/gabaritos-vila-chaveiro.py`.

## 1. Chaveiro (pino de extintor)

Anexar: `gabaritos/chaveiro-gabarito.png`. Salvar como `geradas/chaveiro.png`.
Sai em `public/hud/cabine/chave.png` (16 × 24), `pino.png` (16 × 32) e `fita.png` (10 × 36).

```
Pixel art sprite sheet, 1536x768, on a pure flat magenta background (#FF00FF), following the attached
template exactly: three separate objects, left to right, each centred in its cyan box, none touching or
overlapping, the cyan boxes and labels NOT drawn.
(a) An old aircraft ignition key in brass, seen from the front, hanging straight down: the rounded bow
with a hole at the BOTTOM, the short blade at the TOP (it goes into the lock).
(b) A fire extinguisher safety pin: a round steel pull ring on top and a straight steel pin hanging
straight down from it, like the pin of a red extinguisher.
(c) A red fabric "remove before flight" streamer, long and narrow, hanging straight down from a small
grommet at its top, with the words REMOVER ANTES DO VOO in white pixel capitals running down it; if the
words do not fit legibly, a plain white band across the red instead.
Warm, saturated pixel art, chunky pixels, a dark 1-pixel outline on every object, light from the top
left, no cast shadow on the background, no gradients on the background, no extra text, no logos, no real
brands. Each object reads clearly when reduced to about 16 pixels wide.
Optional second variation, on a second line: replace (c) with a small wooden tag with AERO BRASA burnt in.
```

Pivôs (amarelos no gabarito): a chave pende da ponta da lâmina (na fechadura); o pino, do topo da argola
(na cabeça da chave); a fita, do seu topo (no pé do pino), e balança mais solta, como segundo pêndulo.

## 2. Vila nova

Anexar: `gabaritos/vila-v2-referencia-3d.png` (o mundo 3D de agora, visto de cima, sul para cima como a
vila antiga, cada lugar com nome) e `gabaritos/vila-v2-gabarito.png` (áreas de clique em ciano, faixa
do cabeçalho e canto do F1 em magenta). Salvar como `geradas/vila v2.png`. Sai em `public/hud/vila.png`
(640 × 360); as áreas de clique se ajustam depois em `VILLAGE_PLACES` (`game/hangar.ts`), em pixels de
640 × 360 (as caixas do gabarito ÷ 3).

```
Pixel art top-down (three-quarter view from above) map of a small farming village in the cerrado of
Goiás, Brazil, September 1986, 1920x1080, as a warm, saturated diorama: red earth, clay tile roofs,
dry golden grass and twisted cerrado trees, strong contact shadows under every building and tree.
Follow EXACTLY the layout of the attached reference image (same places in the same positions, same
roads, south at the top): the dirt airstrip and the big metal hangar at the top left; the paved highway
crossing the whole picture left to right, dark grey asphalt with a yellow centre line and white edges;
the paved main street going down from the highway, the same asphalt and lines; the other streets of red
dirt; the scrap yard with an old wrecked plane and the shed beside it; the bar with its tables and the
grocery next to it; the co-op with three steel silos, its shed and a tall water tower; the pilot's house
with a white pickup truck parked beside it; the white church on its square with a bandstand; the big
boarding house beside the square; the school; the radio mast with red and white bands; the power line
along the highway; small houses with backyards along the streets; the river with its bridge at the right.
Keep the band along the top and the bottom right corner as plain ground, with no building, as in the
template. No text, no labels, no real brands, no large people (tiny figures at most), no cyan anywhere,
no magenta anywhere.
```

Comparar com a vila antiga (`public/hud/vila.png`): a nova troca as ruas de terra principais por asfalto
e põe cada lugar onde o 3D o pôs.
