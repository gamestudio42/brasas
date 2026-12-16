# Telas de evento (o que hoje é desenho em código)

Estas telas aparecem fora da história: o pouso fora da pista, o reboque, o fim do dia, o pouso
sozinho das 16:30, a batida e o avião perdido. Hoje são desenhos simples feitos em código (céu em
faixas, um trator de retângulos) ou só uma tela preta com texto. Cada uma ganha uma imagem.

**Como gerar:** um bloco por imagem, já completo. Anexe as imagens que o item pede e cole o bloco inteiro, sem juntar nada.

**Onde ficam os gabaritos:** `docs/arte/referencia/gabaritos/` (`python gen-gabaritos-eventos.py` dentro de `referencia/`
os refaz).

**Quando gerar:** salve em `geradas/` com o nome sugerido e me avise. Aí eu reduzo, limpo e ligo no
jogo (as telas pretas viram quadros da fotonovela, com o texto na caixa de conversa).

**Total:** 8 telas de evento e 1 folha (opcional); mais 4 telas e 1 folha do clima (10 a 14); mais 4 telas
dos dias sem voo (15 a 18). O fim do arquivo diz o que veio de novo e não precisa de tela.

## O que já está pronto e o que falta (13/12)

Conferido em `geradas/` e no jogo (`public/hud/eventos/`). **As 18 estão prontas e no jogo** (13/12). Nada falta gerar desta lista.

| # | Tela | Situação |
| --- | --- | --- |
| 1 | Pouso fora da pista (o avião batido) | ✅ pronta, já no jogo |
| 2 | O reboque | ✅ pronta, já no jogo |
| 3 | De volta na Aero Brasa, com a avaria | ✅ pronta, já no jogo |
| 4 | Fim do dia no hangar | ✅ pronta, já no jogo |
| 5 | Fim do dia em casa | ✅ pronta, já no jogo |
| 6 | Pousou sozinho às 16:30 | ✅ pronta, já no jogo |
| 7 | Bateu (o dia não terminou bem) | ✅ pronta, já no jogo |
| 8 | O avião foi dado como perdido | ✅ pronta, já no jogo |
| 9 | Folha do aviso e da carta do autor | ✅ pronta, já no jogo |
| 10 | A primeira chuva (outubro) | ✅ pronta, já no jogo |
| 11 | Dia de queimada (setembro) | ✅ pronta, já no jogo |
| 12 | Friagem (fim de setembro) | ✅ pronta, já no jogo |
| 13 | Veranico (janeiro) | ✅ pronta, já no jogo |
| 14 | Termômetro, higrômetro e previsão (folha da PREVISÃO) | ✅ pronta, já no jogo |
| 15 | Dia de oficina com o Seu Ozias | ✅ pronta, já no jogo |
| 16 | Pescaria no rio | ✅ pronta, já no jogo |
| 17 | Quermesse da padroeira na praça (outubro) | ✅ pronta, já no jogo |
| 18 | Levar a Dona Dulce à cidade | ✅ pronta, já no jogo |

## O gabarito das telas de evento

`referencia/gabaritos/gabarito-evento-1920x1080.png`, o mesmo da fotonovela: só a faixa ciano em cima, que vira
o trilho da moldura com o título (céu ou parede lisa, sem detalhe). O resto é a cena inteira, de ponta a
ponta, sem moldura. O jogo esconde um pouco dos lados e o quarto de baixo (a caixa de conversa); o prompt já
pede rostos e objetos importantes no meio.

As telas 1 a 3 vieram com a moldura cinza do gabarito antigo pintada; o script recorta a pintura e
elas já estão no jogo, não precisa gerar de novo.

## O avião

Anexe sempre `apps/spike/art-hud/aviao-4-fases-ref.png`. É o Seriema: monomotor agrícola de asa
baixa, cabine alta, barra de pulverização sob as asas, verde-oliva com faixa creme, leme listrado e
pontas da hélice laranja. Nas telas de evento ele aparece no estado "meio enferrujado" (a segunda
figura da referência), porque o jogador passa a maior parte do jogo nele assim.

Cada bloco abaixo já é completo: copie só o bloco do item, com tudo o que ele precisa (o avião, o Juvenal, a cena). Não há trecho para juntar de outro lugar; só as imagens pedidas em "Anexe" vão junto.

# Telas de evento, 1 a 8

## 1. Pouso fora da pista (o avião batido) · ✅ PRONTA (já no jogo)

Hoje: céu e capim desenhados em código.
Texto no jogo: "POUSO FORA DA PISTA. NINGUÉM SE MACHUCOU. / AVARIA: ... / A RODA MARCOU A LAVOURA."
Anexe: gabarito de evento, referência do avião, ficha do Juvenal. Salvar como `evento-pouso-fora.png`.

```
Pixel art illustration in the style of a 1980s Brazilian fotonovela (photo-comic), cozy 16-bit, limited warm palette, warm afternoon Cerrado light, soap-opera scene framing, crisp 3x3 pixel blocks, no anti-aliasing. Exact canvas 1920 x 1080 (640 x 360 art pixels at 3x). Follow the attached template: keep the CYAN band at the top as plain sky with no important detail; paint the scene edge to edge over the whole rest of the canvas, with no border, frame or margin; the game hides the outer side edges and the bottom quarter, so keep faces and key objects in the middle. No text, no letters, no speech balloons in the image.
The plane is "Seriema", the same old crop-duster as the attached reference sheet (use the second figure, olive green with a cream stripe, patches of rust): single-engine low-wing agricultural plane, tall cockpit, spray boom under the wings, striped rudder, orange propeller tips.
Main character, Juvenal "Brasa": Brazilian man around 50, sun-tanned skin, grey stubble and mustache, messy longish grey hair, worn straw hat, aviator sunglasses, open patterned button shirt, faded jeans, flip-flops — same as the attached character sheet.
Scene: The Seriema stopped crooked in the middle of a green soybean field after a bad landing, one landing gear leg bent so the plane leans on a wingtip, a propeller blade chipped, a long muddy wheel track through the crop rows behind it, dust still settling. Juvenal unhurt, sitting on the wing scratching his head under the straw hat, sunglasses crooked, embarrassed grin. A few curious cows watching from the fence. Funny, not dramatic: nobody hurt, no fire.
```

## 2. O reboque · ✅ PRONTA (já no jogo)

Hoje: um trator vermelho de retângulos puxando o avião.
Texto no jogo: "O TRATOR DO KAMINSKI VEIO BUSCAR O SERIEMA. / DEVAGAR, PELA ESTRADA DE TERRA."
Anexe: gabarito de evento, referência do avião, ficha do Juvenal e a folha do Seu Kaminski
(`kazinski expressoes.png`). Salvar como `evento-reboque.png`.

```
Pixel art illustration in the style of a 1980s Brazilian fotonovela (photo-comic), cozy 16-bit, limited warm palette, warm afternoon Cerrado light, soap-opera scene framing, crisp 3x3 pixel blocks, no anti-aliasing. Exact canvas 1920 x 1080 (640 x 360 art pixels at 3x). Follow the attached template: keep the CYAN band at the top as plain sky with no important detail; paint the scene edge to edge over the whole rest of the canvas, with no border, frame or margin; the game hides the outer side edges and the bottom quarter, so keep faces and key objects in the middle. No text, no letters, no speech balloons in the image.
The plane is "Seriema", the same old crop-duster as the attached reference sheet (use the second figure, olive green with a cream stripe, patches of rust): single-engine low-wing agricultural plane, tall cockpit, spray boom under the wings, striped rudder, orange propeller tips.
Main character, Juvenal "Brasa": Brazilian man around 50, sun-tanned skin, grey stubble and mustache, messy longish grey hair, worn straw hat, aviator sunglasses, open patterned button shirt, faded jeans, flip-flops — same as the attached character sheet.
Scene: Side view of a red-earth country road. An old red farm tractor with a big rear wheel, driven by Seu Kaminski (Polish-Brazilian farmer, blond-grey hair, sunburnt, plaid shirt, same as his attached sheet) with a stern face, slowly towing the Seriema tail-first by a rope tied to the tail wheel; the plane's propeller is chipped and one gear leg is bent. Juvenal walking beside the plane holding the wingtip, hat in hand, looking sheepish. Red dust behind the tractor, barbed-wire fence, soybean field and a far-off silo.
```

## 3. De volta na Aero Brasa, com a avaria · ✅ PRONTA (já no jogo)

Hoje: um retângulo cinza de hangar.
Texto no jogo: "DE VOLTA NA AERO BRASA. A AVARIA FICA ANOTADA PARA A OFICINA. O DIA ANDOU UMA HORA E MEIA."
Anexe: gabarito de evento, referência do avião, ficha do Juvenal e a folha do Seu Ozias. Salvar como
`evento-avaria-hangar.png`.

```
Pixel art illustration in the style of a 1980s Brazilian fotonovela (photo-comic), cozy 16-bit, limited warm palette, warm afternoon light through the hangar door, soap-opera scene framing, crisp 3x3 pixel blocks, no anti-aliasing. Exact canvas 1920 x 1080 (640 x 360 art pixels at 3x). Follow the attached template: keep the CYAN band at the top as a plain wooden hangar wall or roof beams with no important detail; paint the scene edge to edge over the whole rest of the canvas, with no border, frame or margin; the game hides the outer side edges and the bottom quarter, so keep faces and key objects in the middle. No text, no letters, no speech balloons in the image.
The plane is "Seriema", the same old crop-duster as the attached reference sheet (use the second figure, olive green with a cream stripe, patches of rust): single-engine low-wing agricultural plane, tall cockpit, spray boom under the wings, striped rudder, orange propeller tips.
Main character, Juvenal "Brasa": Brazilian man around 50, sun-tanned skin, grey stubble and mustache, messy longish grey hair, worn straw hat, aviator sunglasses, open patterned button shirt, faded jeans, flip-flops — same as the attached character sheet.
Scene: Inside the Aero Brasa wooden hangar. The Seriema parked with its chipped propeller and a bent gear leg propped on a wooden block. Seu Ozias, the old mechanic in overalls (same as his attached sheet), crouched by the wheel with a wrench and a pencil behind his ear, writing on a greasy clipboard, giving Juvenal a sideways look. Juvenal standing behind with a guilty smile, hands in his pockets. Tools on the wall, oil drums, a calendar on the wall with no readable text.
```

## 4. Fim do dia no hangar · ✅ PRONTA (já no jogo)

Hoje: pôr do sol em faixas e um retângulo de hangar.
Texto no jogo: "FIM DO DIA N. O SERIEMA DORME NO HANGAR." e, no quadro seguinte, Dona Dulce: "AMANHÃ CEDO TEM
MAIS. VAI DESCANSAR, MENINO." A mesma imagem serve para os dois quadros.
Anexe: gabarito de evento, referência do avião, ficha da Dona Dulce. Salvar como
`evento-fim-dia-hangar.png`.

```
Pixel art illustration in the style of a 1980s Brazilian fotonovela (photo-comic), cozy 16-bit, limited warm palette, golden-orange Cerrado sunset, soap-opera scene framing, crisp 3x3 pixel blocks, no anti-aliasing. Exact canvas 1920 x 1080 (640 x 360 art pixels at 3x). Follow the attached template: keep the CYAN band at the top as plain sunset sky with no important detail; paint the scene edge to edge over the whole rest of the canvas, with no border, frame or margin; the game hides the outer side edges and the bottom quarter, so keep faces and key objects in the middle. No text, no letters, no speech balloons in the image.
The plane is "Seriema", the same old crop-duster as the attached reference sheet (use the second figure, olive green with a cream stripe, patches of rust): single-engine low-wing agricultural plane, tall cockpit, spray boom under the wings, striped rudder, orange propeller tips.
Scene: The small wooden Aero Brasa hangar at the end of a red-earth airstrip at sunset, big doors half closed, the Seriema's nose and propeller peeking out of the warm-lit inside. Dona Dulce (same as her attached sheet: dark sunglasses pushed up on her head now, clipboard under her arm) pulling one hangar door closed, looking back with a tired but kind smile. Long shadows, a windsock hanging limp, first stars, a few birds flying home. Calm, cozy, end-of-work feeling.
```

## 5. Fim do dia em casa · ✅ PRONTA (já no jogo)

Hoje: o mesmo pôr do sol em faixas.
Texto no jogo: "FIM DO DIA N. O JUVENAL JANTA E VAI DORMIR." (quando o jogador escolhe DORMIR em casa)
Anexe: gabarito de evento, ficha do Juvenal. Salvar como `evento-fim-dia-casa.png`.

```
Pixel art illustration in the style of a 1980s Brazilian fotonovela (photo-comic), cozy 16-bit, limited warm palette, warm yellow lamp light at dusk, soap-opera scene framing, crisp 3x3 pixel blocks, no anti-aliasing. Exact canvas 1920 x 1080 (640 x 360 art pixels at 3x). Follow the attached template: keep the CYAN band at the top as a plain wooden wall with no important detail; paint the scene edge to edge over the whole rest of the canvas, with no border, frame or margin; the game hides the outer side edges and the bottom quarter, so keep faces and key objects in the middle. No text, no letters, no speech balloons in the image.
Main character, Juvenal "Brasa": Brazilian man around 50, sun-tanned skin, grey stubble and mustache, messy longish grey hair, worn straw hat, aviator sunglasses, open patterned button shirt, faded jeans, flip-flops — same as the attached character sheet.
Scene: Inside the small wooden pilot's house next to the hangar, evening. Juvenal at a simple wooden table eating a plate of rice, beans and fried egg, straw hat hung on a nail, an old AM radio on the table, a kerosene lamp, an enamel coffee pot on a wood stove. Through the window, the hangar and the last purple light of the sky. A hammock rolled up in the corner. Peaceful, a bit lonely, cozy.
```

## 6. Pousou sozinho às 16:30 · ✅ PRONTA (já no jogo)

Hoje: tela preta com "Às 16:30 o Seriema pousou sozinho...". A graça é só subentendida: nada de
cigarro, folha ou planta na imagem; só a fumacinha, o sorriso e o pouso torto.
Texto no jogo: "ÀS 16:30 O SERIEMA POUSOU SOZINHO: ..." (dano leve, arranhado)
Anexe: gabarito de evento, referência do avião, ficha do Juvenal. Salvar como
`evento-pousou-sozinho.png`.

```
Pixel art illustration in the style of a 1980s Brazilian fotonovela (photo-comic), cozy 16-bit, limited warm palette, hazy late-afternoon golden Cerrado light, soap-opera scene framing, crisp 3x3 pixel blocks, no anti-aliasing. Exact canvas 1920 x 1080 (640 x 360 art pixels at 3x). Follow the attached template: keep the CYAN band at the top as plain hazy sky with no important detail; paint the scene edge to edge over the whole rest of the canvas, with no border, frame or margin; the game hides the outer side edges and the bottom quarter, so keep faces and key objects in the middle. No text, no letters, no speech balloons in the image.
The plane is "Seriema", the same old crop-duster as the attached reference sheet (use the second figure, olive green with a cream stripe, patches of rust): single-engine low-wing agricultural plane, tall cockpit, spray boom under the wings, striped rudder, orange propeller tips.
Main character, Juvenal "Brasa": Brazilian man around 50, sun-tanned skin, grey stubble and mustache, messy longish grey hair, worn straw hat, aviator sunglasses, open patterned button shirt, faded jeans, flip-flops — same as the attached character sheet.
Scene: The Seriema stopped at a funny angle at the very edge of the red-earth airstrip, one wingtip resting in the tall grass with a fresh scrape on the paint, propeller still. The cockpit canopy is slid open and a lazy curl of soft grey smoke drifts out of it into the air. Juvenal slouched in the pilot seat, hat tipped over his eyes, sunglasses low on his nose, with a huge dreamy peaceful smile, one arm hanging out of the cockpit. A seriema bird (long-legged Cerrado bird) standing by the wheel staring at him. Absolutely no cigarettes, joints, leaves or plants in his hands: only the smoke and the smile tell the joke.
```

## 7. Bateu (o dia não terminou bem) · ✅ PRONTA (já no jogo)

Hoje: tela preta com "O dia não terminou bem...". Depois dela o jogo volta para a manhã (ou para
o fim do último contrato).
Anexe: gabarito de evento, referência do avião, ficha do Juvenal. Salvar como `evento-bateu.png`.

```
Pixel art illustration in the style of a 1980s Brazilian fotonovela (photo-comic), cozy 16-bit, limited warm palette, warm afternoon Cerrado light, soap-opera scene framing, crisp 3x3 pixel blocks, no anti-aliasing. Exact canvas 1920 x 1080 (640 x 360 art pixels at 3x). Follow the attached template: keep the CYAN band at the top as plain sky with no important detail; paint the scene edge to edge over the whole rest of the canvas, with no border, frame or margin; the game hides the outer side edges and the bottom quarter, so keep faces and key objects in the middle. No text, no letters, no speech balloons in the image.
The plane is "Seriema", the same old crop-duster as the attached reference sheet (use the second figure, olive green with a cream stripe, patches of rust): single-engine low-wing agricultural plane, tall cockpit, spray boom under the wings, striped rudder, orange propeller tips.
Main character, Juvenal "Brasa": Brazilian man around 50, sun-tanned skin, grey stubble and mustache, messy longish grey hair, worn straw hat, aviator sunglasses, open patterned button shirt, faded jeans, flip-flops — same as the attached character sheet.
Scene: Cartoon crash, slapstick and cozy, nobody hurt. The Seriema with its nose buried in a big haystack (or a pile of limestone) at the edge of a field, tail sticking up in the air, propeller bent into a curl, spray boom hanging loose, a puff of black smoke from the engine and a few loose feathers and straw floating around. Juvenal sitting on the ground beside it, covered in dust, hat squashed, sunglasses cracked, dizzy with little stars circling his head. No fire, no blood.
```

## 8. O avião foi dado como perdido · ✅ PRONTA (já no jogo)

Hoje: tela preta com "O avião foi dado como perdido". Acontece quando o jogador passa 30 segundos
fora da área do serviço.
Anexe: gabarito de evento, referência do avião. Salvar como `evento-perdido.png`.

```
Pixel art illustration in the style of a 1980s Brazilian fotonovela (photo-comic), cozy 16-bit, limited warm palette, late-afternoon Cerrado light, wide landscape framing, crisp 3x3 pixel blocks, no anti-aliasing. Exact canvas 1920 x 1080 (640 x 360 art pixels at 3x). Follow the attached template: keep the CYAN band at the top as plain sky with no important detail; paint the scene edge to edge over the whole rest of the canvas, with no border, frame or margin; the game hides the outer side edges and the bottom quarter, so keep key objects in the middle. No text, no letters, no speech balloons in the image.
The plane is "Seriema", the same old crop-duster as the attached reference sheet (use the second figure, olive green with a cream stripe, patches of rust).
Scene: A huge empty Cerrado landscape seen from a hill: the flat-topped chapada and a blue serra on the horizon, twisted Cerrado trees, red-earth roads going nowhere, not a single house. Far away, the tiny Seriema flying off toward the horizon, leaving a thin trail of smoke, almost lost in the sky. In the foreground, a lonely road sign post with its sign missing (blank wooden board, no text) and an armadillo looking up at the plane. Funny and a little melancholic.
```

# Folha opcional

## 9. Folha do aviso e da carta do autor · ✅ PRONTA (já no jogo)

Hoje: um papel creme com linhas, desenhado em código, onde aparecem o aviso de abertura e a sua
carta assinada "GITHUB @PARZEWSKI".
Anexe: `referencia/gabaritos/folha-aviso-gabarito-1920x1080.png`. Salvar como `folha-aviso.png`.

```
Pixel art game UI screen, cozy 16-bit style, Brazilian Cerrado, late 1980s, crisp 3x3 pixel blocks, no anti-aliasing, no blur. Exact canvas 1920 x 1080 (640 x 360 art pixels at 3x). Follow the attached template exactly: everything MAGENTA stays pure flat magenta #FF00FF (it becomes transparent; no shadow or glow on it); the beige area is the object described below, seen straight-on and flat; the CYAN area must be left plain and empty (smooth paper with at most very faint ruled lines), because the game writes the text there. No readable text, letters or numbers anywhere.
Palette: earthy browns #6e4a26 #a8743e, cream #f0e2be, ink #1e1814, rust #8e4a22 #b8662e, olive #4e5436 #5f6b35, metal #8f8c80 #5c5a52, red stamp #b0302a.
The object: A big sheet of cream lined notebook paper, slightly crumpled, held at the top by a rusty clip of a clipboard, a coffee ring in one corner, a faint smear of red earth and a small pencil doodle of a crop-duster in the bottom margin, outside the cyan area.
```

# Clima e estações, 10 a 14 (novas, 12/12)

Vieram com o clima: o calendário por semanas e os dias marcantes da safra (`world/weather.ts`). As telas 10 a 13
aparecem no começo do dia marcante, como um quadro da fotonovela, com as falas da Rosália na caixa de conversa.
A 14 é a folha que abre na PREVISÃO DE AMANHÃ (casa) e no NOTÍCIAS E CLIMA (vila); hoje é só um bilhete de texto.
Todas ligadas (13/12): 10 a 13 abrem a manhã do dia marcante, com a Dona Rosália no rádio; a 14 é o quadro da PREVISÃO (casa) e do NOTÍCIAS (vila).

## 10. A primeira chuva (outubro) · ✅ PRONTA (já no jogo)

Texto no jogo: Rosália, "O CHEIRO DE CHUVA, VIU? / HOJE CAI A PRIMEIRA!"
Anexe: gabarito de evento, referência do avião, ficha do Juvenal, ficha da Dona Dulce. Salvar como
`evento-primeira-chuva.png`.

```
Pixel art illustration in the style of a 1980s Brazilian fotonovela (photo-comic), cozy 16-bit, limited warm palette, soap-opera scene framing, crisp 3x3 pixel blocks, no anti-aliasing. Exact canvas 1920 x 1080 (640 x 360 art pixels at 3x). Follow the attached template: keep the CYAN band at the top as plain stormy sky with no important detail; paint the scene edge to edge over the whole rest of the canvas, with no border, frame or margin; the game hides the outer side edges and the bottom quarter, so keep faces and key objects in the middle. No text, no letters, no speech balloons in the image.
The plane is "Seriema", the same old crop-duster as the attached reference sheet (use the second figure, olive green with a cream stripe, patches of rust): single-engine low-wing agricultural plane, tall cockpit, spray boom under the wings, striped rudder, orange propeller tips.
Main character, Juvenal "Brasa": Brazilian man around 50, sun-tanned skin, grey stubble and mustache, messy longish grey hair, worn straw hat, aviator sunglasses, open patterned button shirt, faded jeans, flip-flops — same as the attached character sheet.
Dona Dulce: the owner of the little air service, same as her attached sheet.
Scene: The first rain of the season at the end of the long dry months, early afternoon at the small wooden Aero Brasa hangar. Big heavy drops start falling on the dusty red-earth airstrip, each drop leaving a dark spot, a little steam and dust rising from the hot ground, a dark grey shower curtain slanting down from a tall cumulus over the dry brown Cerrado in the background, while the near sky is still bright. Juvenal stands just outside the hangar door with one open palm up and his face turned to the sky, eyes closed, smiling, hat in the other hand. Dona Dulce in the doorway, arms crossed, laughing. The Seriema's nose peeks out of the hangar. Joyful, relieved, the smell of wet earth almost visible.
```

## 11. Dia de queimada (setembro) · ✅ PRONTA (já no jogo)

Texto no jogo: Rosália, "QUEIMADA LÁ NA SERRA. / CÉU AMARELO DE FUMAÇA."
Anexe: gabarito de evento, referência do avião, ficha do Juvenal. Salvar como `evento-queimada.png`.

```
Pixel art illustration in the style of a 1980s Brazilian fotonovela (photo-comic), cozy 16-bit, limited warm palette, soap-opera scene framing, crisp 3x3 pixel blocks, no anti-aliasing. Exact canvas 1920 x 1080 (640 x 360 art pixels at 3x). Follow the attached template: keep the CYAN band at the top as plain hazy sky with no important detail; paint the scene edge to edge over the whole rest of the canvas, with no border, frame or margin; the game hides the outer side edges and the bottom quarter, so keep faces and key objects in the middle. No text, no letters, no speech balloons in the image.
The plane is "Seriema", the same old crop-duster as the attached reference sheet (use the second figure, olive green with a cream stripe, patches of rust): single-engine low-wing agricultural plane, tall cockpit, spray boom under the wings, striped rudder, orange propeller tips.
Main character, Juvenal "Brasa": Brazilian man around 50, sun-tanned skin, grey stubble and mustache, messy longish grey hair, worn straw hat, aviator sunglasses, open patterned button shirt, faded jeans, flip-flops — same as the attached character sheet.
Scene: A dry-season morning on the red-earth airstrip in September. The whole sky is a dull yellow-brown haze of smoke, the sun a flat orange-red disk you can look at. Far away on the serra, a long low line of grass fire with a grey-brown smoke column leaning with the wind. The Cerrado grass is straw-coloured, the twisted trees half bare, ash flakes drifting in the air. Juvenal next to the parked Seriema, a cloth tied over his nose and mouth like a bandana, squinting at the sky with one hand shading his eyes, a thermos cup of coffee in the other. A windsock pointing toward the fire. Worried but calm, nothing burning near the hangar.
```

## 12. Friagem (fim de setembro) · ✅ PRONTA (já no jogo)

Texto no jogo: Rosália, "ENTROU FRIAGEM! DEZ / GRAUS CEDO. VENTO SUL."
Anexe: gabarito de evento, referência do avião, ficha do Juvenal. Salvar como `evento-friagem.png`.

```
Pixel art illustration in the style of a 1980s Brazilian fotonovela (photo-comic), cozy 16-bit, limited cool-and-warm palette, soap-opera scene framing, crisp 3x3 pixel blocks, no anti-aliasing. Exact canvas 1920 x 1080 (640 x 360 art pixels at 3x). Follow the attached template: keep the CYAN band at the top as plain clear pale-blue sky with no important detail; paint the scene edge to edge over the whole rest of the canvas, with no border, frame or margin; the game hides the outer side edges and the bottom quarter, so keep faces and key objects in the middle. No text, no letters, no speech balloons in the image.
The plane is "Seriema", the same old crop-duster as the attached reference sheet (use the second figure, olive green with a cream stripe, patches of rust): single-engine low-wing agricultural plane, tall cockpit, spray boom under the wings, striped rudder, orange propeller tips.
Main character, Juvenal "Brasa": Brazilian man around 50, sun-tanned skin, grey stubble and mustache, messy longish grey hair, aviator sunglasses, faded jeans — same face as the attached character sheet, but dressed for an unexpected cold morning: an old brown leather flight jacket over his patterned shirt, a knitted wool cap instead of the straw hat, socks with his flip-flops.
Scene: A cold, crystal-clear early morning at the Aero Brasa hangar after a cold front from the south. Low sun, long shadows, a thin white mist lying in the hollows of the dry Cerrado, dew drops shining on the Seriema's wings, a stiff wind making the windsock stand straight. Juvenal hugging himself by the hangar door, breath visible as a small cloud, holding a steaming enamel mug of coffee with both hands, a funny shivering face. Cozy, comic, refreshing.
```

## 13. Veranico (janeiro) · ✅ PRONTA (já no jogo)

Texto no jogo: Rosália, "VERANICO, SOL QUENTE. / O POVO REZA POR CHUVA."
Anexe: gabarito de evento, referência do avião, ficha do Juvenal, ficha do Seu Kaminski
(`kazinski expressoes.png`). Salvar como `evento-veranico.png`.

```
Pixel art illustration in the style of a 1980s Brazilian fotonovela (photo-comic), cozy 16-bit, limited warm palette, harsh white midday light, soap-opera scene framing, crisp 3x3 pixel blocks, no anti-aliasing. Exact canvas 1920 x 1080 (640 x 360 art pixels at 3x). Follow the attached template: keep the CYAN band at the top as plain cloudless glaring sky with no important detail; paint the scene edge to edge over the whole rest of the canvas, with no border, frame or margin; the game hides the outer side edges and the bottom quarter, so keep faces and key objects in the middle. No text, no letters, no speech balloons in the image.
The plane is "Seriema", the same old crop-duster as the attached reference sheet (use the second figure, olive green with a cream stripe, patches of rust): single-engine low-wing agricultural plane, tall cockpit, spray boom under the wings, striped rudder, orange propeller tips.
Main character, Juvenal "Brasa": Brazilian man around 50, sun-tanned skin, grey stubble and mustache, messy longish grey hair, worn straw hat, aviator sunglasses, open patterned button shirt, faded jeans, flip-flops — same as the attached character sheet.
Seu Kaminski: the soybean farmer, same as his attached sheet.
Scene: A dry spell in the middle of the rainy season. At the edge of a green soybean field whose leaves are curling and turning grey-green in the heat, the red soil between the rows cracked, heat shimmer over the field. Seu Kaminski crouching, holding a wilted soybean plant, looking up at an empty blue sky with a sad, stubborn face. Juvenal standing beside him fanning himself with his straw hat, sweat on his forehead, the Seriema parked on a dirt road behind them. A thin dog lying in the shade of the plane's wing. Hot and a little sad, but warm and human.
```

## 14. Termômetro, higrômetro e previsão (folha da PREVISÃO) · ✅ PRONTA (já no jogo)

A folha que abre na PREVISÃO DE AMANHÃ e no NOTÍCIAS E CLIMA: o jogo desenha o mercúrio, o ponteiro e escreve a previsão.
Anexe: nada (a folha não tem gabarito; as áreas ciano vão descritas no texto). Salvar como `previsao.png`.

```
Pixel art game UI screen, cozy 16-bit style, Brazilian Cerrado, late 1980s, crisp 3x3 pixel blocks, no anti-aliasing, no blur. Exact canvas 1920 x 1080 (640 x 360 art pixels at 3x). Everything outside the object stays pure flat magenta #FF00FF (it becomes transparent; no shadow or glow on it). No readable text, letters or numbers anywhere.
Palette: earthy browns #6e4a26 #a8743e, cream #f0e2be, ink #1e1814, rust #8e4a22 #b8662e, olive #4e5436 #5f6b35, metal #8f8c80 #5c5a52, red #b0302a.
The object, seen straight-on and flat, filling about 70% of the canvas, centred: a weathered wooden board hanging on a nail, the kind found beside a hangar door. On the left, a tall old wall thermometer on a tin plate with a rusty frame, its glass tube EMPTY and its scale left as a plain flat CYAN #00FFFF strip about 30 art pixels wide and 200 tall, because the game draws the mercury and the marks. In the middle, a round brass hygrometer dial about 110 art pixels across with a glass cover; its face is plain flat CYAN #00FFFF with no needle and no marks, because the game draws them. On the right, a small cream paper note pinned with a thumbtack, slightly curled, its writing area a plain flat CYAN #00FFFF rectangle about 150 by 120 art pixels, because the game writes the forecast there. A little dried mud splash and a moth on the board for charm, outside the cyan areas.
```

# Dias sem voo, 15 a 18

O dono quis (12/12). Cada dia jogado é o dia de serviço de uma semana; de vez em quando, a manhã abre contando o
que se passou no resto dela (`game/off-days.ts`). Já estão no jogo com o desenho em código; a imagem entra no
lugar quando chegar em `geradas/` (no jogo: `public/hud/eventos/oficina.png`, `pescaria.png`, `quermesse.png`,
`cidade.png`).

## 15. Dia de oficina com o Seu Ozias · ✅ PRONTA (já no jogo)

Quando: uma semana de pancadas, de outubro a abril, com o avião avariado (o Seu Ozias conserta uma avaria de graça).
Texto no jogo: "NESTA SEMANA CHOVEU QUASE TODO DIA. O SERIEMA FICOU NO HANGAR, COM O MOTOR ABERTO." e o Seu Ozias:
"SEGURA A LÂMPADA DIREITO, JUVENAL. PRONTO: (a avaria). ESSA FICA POR MINHA CONTA."
Anexe: gabarito de evento, referência do avião, ficha do Juvenal, ficha do Seu Ozias. Salvar como
`evento-oficina.png`.

```
Pixel art illustration in the style of a 1980s Brazilian fotonovela (photo-comic), cozy 16-bit, limited warm palette, soap-opera scene framing, crisp 3x3 pixel blocks, no anti-aliasing. Exact canvas 1920 x 1080 (640 x 360 art pixels at 3x). Follow the attached template: keep the CYAN band at the top as the plain dark wooden roof beams of the hangar with no important detail; paint the scene edge to edge over the whole rest of the canvas, with no border, frame or margin; the game hides the outer side edges and the bottom quarter, so keep faces and key objects in the middle. No text, no letters, no speech balloons in the image.
The plane is "Seriema", the same old crop-duster as the attached reference sheet (use the second figure, olive green with a cream stripe, patches of rust): single-engine low-wing agricultural plane, tall cockpit, spray boom under the wings, striped rudder, orange propeller tips.
Main character, Juvenal "Brasa": Brazilian man around 50, sun-tanned skin, grey stubble and mustache, messy longish grey hair, worn straw hat, aviator sunglasses, open patterned button shirt, faded jeans, flip-flops — same as the attached character sheet.
Seu Ozias: old grumpy retired aircraft mechanic in stained overalls and cap, grey mustache, a rag over the shoulder — same as his attached sheet.
Scene: A rainy day inside the wooden Aero Brasa hangar, the big doors half open on a grey curtain of rain over the red-earth airstrip, puddles outside. The Seriema stands inside with its engine cowling off and the old radial engine exposed. Seu Ozias on a wooden step ladder with his arms deep in the engine, a wrench in his mouth, grumbling. Juvenal below him holding a work lamp on a long cord and handing up a spanner, oil on his cheek, grinning. A workbench with tools, tin cans of bolts, a calendar and an old AM radio, a bucket catching a drip from the roof, a cat asleep on a tyre. Warm lamp light against the cold blue rain light. Cozy, a lazy work day.
```

## 16. Pescaria no rio · ✅ PRONTA (já no jogo)

Quando: março ou abril, numa semana seca, com a colheita acabando.
Texto no jogo: "A COLHEITA ACABOU E A SEMANA FOI MANSA. DOMINGO CEDO, PESCARIA NO RIO COM O SEU OZIAS.", o Ozias:
"ACORDA, JUVENAL! TÁ PUXANDO A SUA LINHA!" e o Juvenal: "DEIXA ELE PUXAR, OZIAS. O PEIXE TAMBÉM TEM DIREITO DE DESCANSAR."
Anexe: gabarito de evento, ficha do Juvenal, ficha do Seu Ozias. Salvar como `evento-pescaria.png`.

```
Pixel art illustration in the style of a 1980s Brazilian fotonovela (photo-comic), cozy 16-bit, limited warm palette, soft early-morning light, soap-opera scene framing, crisp 3x3 pixel blocks, no anti-aliasing. Exact canvas 1920 x 1080 (640 x 360 art pixels at 3x). Follow the attached template: keep the CYAN band at the top as plain pale morning sky with no important detail; paint the scene edge to edge over the whole rest of the canvas, with no border, frame or margin; the game hides the outer side edges and the bottom quarter, so keep faces and key objects in the middle. No text, no letters, no speech balloons in the image.
Main character, Juvenal "Brasa": Brazilian man around 50, sun-tanned skin, grey stubble and mustache, messy longish grey hair, worn straw hat, aviator sunglasses, open patterned button shirt, faded jeans, flip-flops — same as the attached character sheet.
Seu Ozias: old grumpy retired aircraft mechanic, grey mustache, cap — same face as his attached sheet, today in an old tank top and rolled-up trousers instead of overalls.
Scene: Early morning on the sandy bank of a small Cerrado river with clear brownish water, gallery forest of tall green trees and buriti palms along the banks, a light mist on the water. Juvenal and Seu Ozias sitting on upturned wooden crates with simple bamboo fishing rods, a styrofoam cooler between them, a thermos of coffee and a tin can of worms. Juvenal is half asleep with his hat over his eyes while his float bobs; Ozias is wide awake and annoyed, pointing at Juvenal's line. A kingfisher on a branch, a small aluminium boat pulled up on the sand, a dirt track and an old pickup truck behind them in the trees. Peaceful, funny, slow.
```

## 17. Quermesse da padroeira na praça (outubro) · ✅ PRONTA (já no jogo)

Quando: a semana da festa da padroeira, perto de 12 de outubro (e junho, se o jogo passar de abril).
Texto no jogo: "SÁBADO TEVE A QUERMESSE DA PADROEIRA NA PRAÇA: BANDEIRINHA, LEILÃO DE PRENDA, PAMONHA E PASTEL.",
a Dona Dulce: "VEM DANÇAR, JUVENAL! AVIÃO VOCÊ PILOTA, QUADRILHA NÃO?" e o Juvenal: "SÓ SE A SENHORA FOR NA
FRENTE MOSTRANDO O CAMINHO, DONA DULCE."
Anexe: gabarito de evento, ficha do Juvenal, ficha da Dona Dulce, ficha do Seu Ozias. Salvar como
`evento-quermesse.png`.

```
Pixel art illustration in the style of a 1980s Brazilian fotonovela (photo-comic), cozy 16-bit, limited warm palette, night scene lit by strings of bulbs and paper lanterns, soap-opera scene framing, crisp 3x3 pixel blocks, no anti-aliasing. Exact canvas 1920 x 1080 (640 x 360 art pixels at 3x). Follow the attached template: keep the CYAN band at the top as plain dark night sky with no important detail; paint the scene edge to edge over the whole rest of the canvas, with no border, frame or margin; the game hides the outer side edges and the bottom quarter, so keep faces and key objects in the middle. No text, no letters, no speech balloons in the image.
Main character, Juvenal "Brasa": Brazilian man around 50, sun-tanned skin, grey stubble and mustache, messy longish grey hair, worn straw hat, aviator sunglasses, open patterned button shirt, faded jeans, flip-flops — same as the attached character sheet.
Dona Dulce: the owner of the little air service, same as her attached sheet, today in her best flowered dress.
Seu Ozias: old grumpy retired mechanic, same as his attached sheet, today in a clean ironed shirt and his cap.
Scene: The October feast of the town's patron saint (a quermesse) on the small town square in the Cerrado, a warm night at the start of the rains, a few far-off lightning flashes on the horizon. A little white church with its door open and lit, strings of small coloured paper flags and bare light bulbs crisscrossing overhead, wooden stalls with blank signs selling corn cakes, pastries and popcorn, a small stage where a man auctions a roast chicken, a three-man band with an accordion and a triangle. Townspeople dancing in a line in front of the stage. In front: Dona Dulce pulling a reluctant Juvenal by the hand into the dance, Juvenal laughing and holding his hat on; Seu Ozias by a stall holding a corn on the cob and shaking his head with a smile. A few children with sparklers. Warm, joyful, small-town.
```

## 18. Levar a Dona Dulce à cidade · ✅ PRONTA (já no jogo)

Quando: uma semana nublada ou abafada, de novembro a março.
Texto no jogo: "NA SEMANA NUBLADA, A DONA DULCE PRECISOU IR À CIDADE. QUEM LEVOU NA CAMINHONETE FOI O JUVENAL.", a
Dona Dulce: "FARMÁCIA, FERRAGEM, CORREIO E BANCO. É RAPIDINHO, VOCÊ NEM DESLIGA O MOTOR." e o Juvenal: "TRÊS HORAS
DEPOIS..."
Anexe: gabarito de evento, ficha do Juvenal, ficha da Dona Dulce. Salvar como `evento-cidade.png`.

```
Pixel art illustration in the style of a 1980s Brazilian fotonovela (photo-comic), cozy 16-bit, limited warm palette, bright mid-morning light, soap-opera scene framing, crisp 3x3 pixel blocks, no anti-aliasing. Exact canvas 1920 x 1080 (640 x 360 art pixels at 3x). Follow the attached template: keep the CYAN band at the top as plain clear sky with no important detail; paint the scene edge to edge over the whole rest of the canvas, with no border, frame or margin; the game hides the outer side edges and the bottom quarter, so keep faces and key objects in the middle. No text, no letters, no speech balloons in the image.
Main character, Juvenal "Brasa": Brazilian man around 50, sun-tanned skin, grey stubble and mustache, messy longish grey hair, worn straw hat, aviator sunglasses, open patterned button shirt, faded jeans, flip-flops — same as the attached character sheet.
Dona Dulce: the owner of the little air service, same as her attached sheet, with a handbag and a shopping list.
Scene: The main street of a small Cerrado farm town in the late 1980s: freshly paved asphalt with a white edge line, red dust on the kerbs, low colourful shop fronts with blank signs and awnings, a pharmacy, a hardware store with tools hanging outside, a feed store with stacked sacks, a few palm trees and a yellow ipê in bloom, an old bus and a beetle-shaped car parked by the kerb. Juvenal's dented old pickup truck parked in front of the hardware store, red mud on the doors. Dona Dulce stepping out of the passenger side, already pointing at the store with her list, Juvenal at the wheel looking tired and resigned, an arm hanging out of the window. No real brands or logos anywhere. Light, comic, everyday.
```

# O que não precisa de tela nova

- **Voo de teste guiado:** usa as telas 3 e 4 da fotonovela que já existem (só o texto mudou) e os retratos da
  Rosália e da Dona Dulce que já estão no jogo.
- **Asfalto, placas e trânsito:** são 3D, feitos em código.
- **Ajuda da placa de vídeo:** é uma página da prancheta, desenhada em código.
