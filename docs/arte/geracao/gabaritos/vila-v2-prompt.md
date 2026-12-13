# Prompt da vila nova

## Modo blocos (RECOMENDADO, 13/12)

Anexe **uma imagem só**: `vila-v2-blocos.png`. Nada de vila antiga nem de planta: o GPT se perde com muitas
referências. O prompt pode ser longo. Salve o resultado em `docs/arte/geracao/geradas/vila v2.png`.

Os arquivos internos (não vão para o GPT) são feitos por `scripts/vila-planta.mts`:
- `vila-v2-planta.svg` e `.png`: a planta com os números 1 a 8 e a legenda;
- `vila-v2-planta-limpa.png`: a planta só com as formas;
- `vila-v2-blocos.svg` e `.png`: a imagem que vai para o GPT.

```
TASK
Edit the attached image; do not make a new one. Keep the framing (1920x1080) and keep EXACTLY the position,
size and rotation of every block. The buildings are drawn BIG on purpose, as on a game map: keep them
that big, do not shrink them or add small ones between them. Same for every block, road, yard, tree, the river and the airstrip. Turn it into a finished
pixel art map of a small farming town seen from above at three-quarters.

HOW TO READ THE IMAGE
- Each small box with a roof is one building, in its real rotation. Its darker wall with a door, and the light
  edge on its roof, mark its FRONT.
- Dark grey with a dashed yellow line = asphalt (only the highway across and the main street down).
- Red-brown = dirt streets, the airstrip and the hangar's apron. Pale green rectangles = backyards and lots.
- Blue = the river with its bridge. Round dark green = trees. White cylinders = grain silos.
- The bright red roofs on yellow walls are the eight key places; the red lattice at the bottom is a radio mast.

ORIENTATION (most important)
Every building faces the street it stands on, as its marked front shows. The houses are NOT all turned to
the viewer: where a front faces away from the camera, show the back wall, the back of the roof and the
backyard instead. No rows of identical houses facing the camera.

KEY PLACES (keep each recognisable, a little larger than the houses around it)
- Top left, on the dirt apron by the airstrip: a corrugated metal hangar with a windsock.
- Big red block left of the main street, upper half: a scrap yard with an old crop-duster's wreck, tyres and junk.
- Small red block at the upper right crossing: a bar and grocery with a striped awning and tables outside.
- Red block below the highway, right side: the farmers' co-op, with the three silos and a water tower by it.
- Small red block right of the main street, lower half: the pilot's house, a pickup truck parked beside it.
- Tall red block at the lower left: a white church on its paved square with a bandstand and benches.
- Small red block just right of the church: a boarding house with an AM radio aerial on its roof.
- Bottom, by the lower dirt street: a tall radio mast in red and white bands.

THE TOWN
A real interior town of Goiás in 1986: walls whitewashed, ochre, pale blue and pink; clay tile roofs with two
and four slopes; irregular lots; backyards with mango trees, clotheslines, chicken coops and small vegetable
gardens; fences and walls of different kinds; sparser at the town's edge. Do not add houses where there are
none.

STYLE
Warm, saturated pixel art, chunky clean pixels with 1 px dark outlines, light from the top left, contact
shadows under every building and tree, red earth and dry golden cerrado grass, like a small diorama.

DO NOT
No text, letters or numbers anywhere. No cyan or magenta. No real brands or logos. No people or cars on the
roads (only the pickup by the pilot's house). Keep the top band (66 px) and the bottom right corner (300 x 70
px) as plain ground with nothing on it.
```

## Modo colagem (13/12, antes dos blocos)

Gerar a vila do zero não funcionou. Agora o modelo **edita** uma colagem que já tem tudo no lugar.

A colagem é `vila-v2-colagem.png`, feita por `scripts/vila-colagem.py`:
- os prédios são os da vila antiga, postos onde o 3D tem cada lugar;
- as ruas são blocos chapados.

O que anexar:
1. **Só a colagem**, pedindo edição, não criação.
2. Se der para mandar uma segunda imagem, a vila antiga (`apps/spike/public/hud/vila.png`), só como referência de estilo.

Salve o resultado em `docs/arte/geracao/geradas/vila v2.png`.

```
Edit the attached image; do not make a new one. It is a rough collage of a pixel art town map seen from above,
1920x1080. Repaint it in the same style as its own buildings (and as the second image, if attached:
the same town's older map), keeping EXACTLY the position and size of everything: every road, building,
square, river and the airstrip stay where they are. Unify the lighting and the pixel size, clean the
seams between the pasted pieces, turn the flat clay-coloured rectangles into small houses with clay
tile roofs and yards, the flat dark grey roads into pixel art asphalt with a dashed yellow centre line,
the red roads into dirt streets, the three grey circles into grain silos and the simple lattice tower
into a radio mast with red and white bands. Keep the top band (66 px) and the bottom right corner free
of buildings: only ground. No text, no labels, no people.
```

## Modo anterior: gerar a partir da perspectiva (não funcionou)

Anexe **as duas** imagens: `vila-v2-perspectiva.png` (a cidade 3D do jogo, a referência principal) e
`vila-v2-perspectiva-rotulos.png` (a mesma, com os 8 prédios que abrem tela contornados e numerados, só como guia). Salve o resultado em
`docs/arte/geracao/geradas/vila v2.png`. As áreas de clique eu ajusto depois, na imagem final.

A vista de cima (`vila-v2-referencia-3d.png`) e o gabarito de clique (`vila-v2-gabarito.png`) ficam como apoio.

```
Redraw the town in the first attached image (a 3D render of a small farming town in the cerrado of
Goiás, Brazil, September 1986) as a pixel art map seen from above at three-quarters, 1920x1080. Keep
the SAME town in the SAME layout as the render: every street, block, building and landmark where it is
(the second image names them: the dirt airstrip and the hangar at the top left, the paved highway
crossing left to right, the paved main street going down across it, the red dirt streets, the scrap
yard, the bar, the co-op with three silos and the water tower, the school, the pilot's house, the white
church on its square with the boarding house, the radio mast with red and white bands, the river with
its bridge at the right). Keep the camera's orientation: the airstrip at the top.
Style: warm, saturated pixel art like a diorama, chunky pixels, red earth, clay tile roofs, dry golden
grass, twisted cerrado trees, strong contact shadows under every building and tree; asphalt dark grey
with a yellow centre line and white edges on the highway and the main street; small houses with
backyards (walls, mango trees, clotheslines). Put a white pickup truck beside the pilot's house.
The numbered buildings in the second image are the ones the player clicks; draw each one clearly, a bit
larger than its neighbours, easy to tell apart, never hidden behind trees: 1 the hangar by the airstrip,
2 the scrap yard with an old wrecked plane, 3 the bar and grocery with tables in front, 4 the co-op with
three steel silos, its shed and the water tower, 5 the pilot's house with the white pickup truck, 6 the
white church on its square with a bandstand, 7 the big boarding house beside the square (it has the radio),
8 the radio mast with red and white bands (news and weather). Do not draw the numbers or the outlines.
Leave a calm band of plain ground along the top and in the bottom right corner (for the game's header
and help label). No text, no labels, no real brands, no large people, no cyan, no magenta.
```
