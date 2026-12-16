# O que vem do Prestes

Mapa de reaproveitamento, com o estado real de cada peça no repositório
`C:\projetos\prestes` (Alfa 0.3.0). Licença de código: AGPL-3.0-or-later; modelos de
ambiente CC-BY-4.0; árvores são obra do próprio dono (Refloreste).

## 1. Já está neste spike

| Peça | Origem no Prestes | Estado aqui |
| --- | --- | --- |
| Kernel determinístico (RNG, hash, ruído) | `packages/kernel` | copiado |
| Leitor do CHANGELOG da cartinha de novidades | `apps/game/src/ui/menu/changelog.ts` (`parseChangelog`) | copiado em 2026-12-15 para `game/changelog.ts`; o desenho da folha é próprio (`game/version-notes.ts`) |
| Milho, cana, capim, scrub (geometria em código) | `packages/view3d/src/plant-meshes.ts` | reescrito como "speck" (6 tris) e "blob" (8 tris) |
| Impostor de árvore (~30 tris) | `environment-models.ts` (`impostorGeometry`) | reimplementado |
| Terreno pintado por vértice + listras de linha no shader | `painted-ground.ts` (ideia), `docs/decisions/0002` | novo, mesma ideia |
| Construções rurais (10 modelos + variantes `.far`) | `apps/game/public/models/buildings-rural.glb` | carregado e posicionado no quintal |
| Casas de colono e de pau a pique nas sedes | `buildings-rural.glb` (`colonist-house`, `wattle-house`) | colocadas por `world/farms.ts` |
| Caminhão, carro, palheiros nas sedes | `props.glb` (`lorry`, `motor-car`, `haystack`) | colocados por `world/farms.ts` |
| Cidade: venda, armazém, escola, casas térreas, caixas d'água (17 modelos + `.far`, 104 mil tris no arquivo) | `apps/game/public/models/buildings-town.glb`, CC-BY-4.0, Prestes project; copiado para `apps/spike/public/models/buildings-town.glb` em 2026-12-12 | Só a caixa d'água de cada sede (`TOWN_KIT` em `world/farms.ts`). A cidade passou a ser o set próprio do Blender (`tools/blender-cidade/`, nosso, sem asset de terceiro) |
| Pedras: matacão, afloramento, pedregulho, monte de pedra (8 modelos) | `apps/game/public/models/stones.glb`, CC-BY-4.0, Prestes project; copiado para `apps/spike/public/models/stones.glb` em 2026-12-12 | 34 a 40 espalhadas no cerrado aberto (`STONE_PLACES`) |
| Rio (polilinha, leito escavado, lâmina d'água) | `shared/src/maps/water-outline.ts`, `document.ts` (compile) | reimplementado em escala de fazenda |

## Sons (Freesound, CC0 1.0, pelo Prestes)

Copiados em 2026-12-12 de `C:\projetos\prestes\apps\game\public\audio\` para `apps/spike/public/audio/`.
São os mesmos recortes do Prestes; a origem de cada um está em `docs/assets.md` de lá. CC0 não exige crédito, e ele fica aqui assim mesmo.

| Arquivo | Autor, Freesound | Uso |
| --- | --- | --- |
| `beds/bed-cerrado.mp3` | samwd, [414413](https://freesound.org/people/samwd/sounds/414413/) | ambiente do campo aberto |
| `beds/bed-pasture.mp3` | samwd, [414410](https://freesound.org/people/samwd/sounds/414410/) | ambiente das sedes |
| `beds/hour-dawn.mp3` | marc.om, [426276](https://freesound.org/people/marc.om/sounds/426276/) | madrugada e manhã |
| `beds/hour-day.mp3` | jmbphilmes, [194851](https://freesound.org/people/jmbphilmes/sounds/194851/) | dia |
| `beds/hour-dusk.mp3` | saralana, [559114](https://freesound.org/people/saralana/sounds/559114/) | fim de tarde |
| `oneshots/bird-seriema.mp3` | saralana, [560319](https://freesound.org/people/saralana/sounds/560319/) | seriema |
| `oneshots/bird-bem-te-vi.mp3` | dtmendes, [591058](https://freesound.org/people/dtmendes/sounds/591058/) | bem-te-vi |
| `oneshots/bird-maritaca.mp3` | saralana, [559294](https://freesound.org/people/saralana/sounds/559294/) | maritaca |
| `oneshots/cattle.mp3` | spurioustransients, [513565](https://freesound.org/people/spurioustransients/sounds/513565/) | gado nas sedes |
| `oneshots/rooster.mp3` | matiasromero, [21711](https://freesound.org/people/matiasromero/sounds/21711/) | galo |
| `oneshots/dog-far.mp3` | felix.blume, [705299](https://freesound.org/people/felix.blume/sounds/705299/) | cachorro longe |
| `oneshots/church-bell.mp3` | jerry.berumen, [511681](https://freesound.org/people/jerry.berumen/sounds/511681/) | sino da igreja |
| `oneshots/gust.mp3` | ZIP.Creates, [726319](https://freesound.org/people/ZIP.Creates/sounds/726319/) | rajada de vento |
| `oneshots/messenger-arrived.mp3` | Breviceps, [447931](https://freesound.org/people/Breviceps/sounds/447931/) | abrir a prancheta (mapa desdobrado) |
| `oneshots/communique-arrived.mp3` | cabusta9, [444709](https://freesound.org/people/cabusta9/sounds/444709/) | virar página da prancheta |
| `oneshots/messenger-left.mp3` | Cerise_Virtuelle, [759526](https://freesound.org/people/Cerise_Virtuelle/sounds/759526/) | carimbo do pouso |

## Motor gravado (Freesound, CC0 1.0, baixado pelo dono em 2026-12-12)

Os originais (WAV) ficaram fora do git, com o dono (estavam em `para-gerar-eventos\`, que saiu em 16/12). Cada um virou um loop
mono 44,1 kHz: um trecho estável, o fim cruzado com o começo em 1 s, volume igualado, `.ogg` (Vorbis q4).

| Arquivo | Autor, Freesound | Trecho | Uso |
| --- | --- | --- | --- |
| `sfx/engine-idle.ogg` | craigsmith, [437757](https://freesound.org/s/437757/) (light plane, Cessna, idles) | 12 s a 23 s | motor em lenta, voz C |
| `sfx/engine-flight.ogg` | keng-wai-chane-chick-te, [444940](https://freesound.org/s/444940/) (Cessna 152 em voo) | 80 s a 92 s | motor em voo, voz C |

## Efeitos (Freesound, CC0 1.0, baixados em 2026-12-13 com o ok do dono)

As prévias HQ (MP3) ficam fora do git, em `docs/arte/geracao/geradas/sons-freesound/`. `scripts/sfx-freesound.py`
faz os loops (o fim cruzado com o começo) e os golpes (silêncio do começo cortado, fade no fim), mono 44,1 kHz, `.ogg`.

| Arquivo | Autor, Freesound | Uso |
| --- | --- | --- |
| `sfx/wind.ogg` | BaDoink, [560554](https://freesound.org/s/560554/) (Seamless Windtunnel Loop) | vento |
| `sfx/spray.ogg` | deleted_user_7146007, [383713](https://freesound.org/s/383713/) (Garden Hose Spraying) | barra aberta |
| `sfx/static.ogg` | cognito perceptu, [38693](https://freesound.org/s/38693/) (am band static) | estática do rádio |
| `sfx/horn.ogg` | cognito perceptu, [17468](https://freesound.org/s/17468/) (buzzer of car wash) | buzina de estol |
| `sfx/crash.ogg` | squareal, [237375](https://freesound.org/s/237375/) (Car Crash) | batida |
| `sfx/thud.ogg` | leonelmail, [504626](https://freesound.org/s/504626/) (Body Fall, Heavy, Dirt) | toque no chão |
| `sfx/click.ogg` | kwahmah_02, [256116](https://freesound.org/s/256116/) (Click) | clique |

## Arte gerada fora do Prestes

| Peça | Origem | Estado aqui |
| --- | --- | --- |
| Placa do painel nos quatro estados (`apps/spike/art-hud/paineis-4-estados-original.png`) | gerada pelo dono com o ChatGPT (gerador de imagem); uso do dono | `scripts/hud-painel.py` (Pillow) recorta os quatro estados, reduz a 634×76 na paleta do painel e escreve `apps/spike/public/hud/painel-fundo-0..3.png` e `painel-borda-0..3.png`. A arte anterior, de um estado só (`painel-gerado-original.png`), saiu do repositório e fica no histórico do git |
| Prancheta, polaroide e papel do mapa (`apps/spike/art-hud/prancheta-desgastada-original.png`, `prancheta-aba-amarela-original.png`, `prancheta-abas-coloridas-original.png`, `polaroide-original.png`, `papel-mapa-original.png`) | geradas pelo dono com o ChatGPT (gerador de imagem); uso do dono | `scripts/hud-prancheta.py` (Pillow) tira o fundo, apaga as abas pintadas, reduz na paleta e escreve `public/hud/prancheta-recolhida.png` (150×112), `prancheta-aberta.png` (400×272), `papel-mapa.png` (346×238), `polaroide.png` (64×76) e `prancheta.json`; a de aba amarela ficou só como referência |
| Folha de botões e ícones das configurações (`apps/spike/art-hud/botoes-original.png`, `icones-original.png`) | geradas pelo dono com o ChatGPT (gerador de imagem); uso do dono | `scripts/hud-botoes.py` (Pillow) acha cada peça pela forma, reduz na paleta e escreve `public/hud/botoes.png` (200×150) e `icones.png` (196×24, oito de 16×16) |
| Interior do hangar, o avião em quatro estágios e o mapa da vila (`apps/spike/art-hud/hangar-original.png`, `aviao-4-fases-ref.png`, `vila-original.png`) | gerados pelo dono com o ChatGPT (gerador de imagem); uso do dono | `scripts/hud-hangar.py` (Pillow) reduz o hangar a 640×360 e cada avião a 320×180 sem o fundo, numa paleta da prancheta mais os tons da própria arte; escreve `public/hud/hangar.png`, `hangar-aviao-0..3.png` e `vila.png` |
| Cenas internas da vila e as pessoas nelas (`apps/spike/art-hud/pecas-original.png`, `bar-original.png`, `coop-original.png`, `casa-original.png`, `pecas-vendedor-original.png`, `bar-dono-original.png`, `retrato-balcao-original.png`, `bar-truco-original.png`) | geradas pelo dono com o ChatGPT (gerador de imagem); uso do dono | `scripts/hud-hangar.py` reduz as cenas a 640×360 e as pessoas ao tamanho do balcão, sem fundo, cada uma na paleta da sua cena; escreve `public/hud/pecas.png`, `bar.png`, `coop.png`, `casa.png` e `gente-*.png` |
| Carteira de piloto e fichas do Juvenal e da Dona Dulce (`apps/spike/art-hud/personagens/*-original.png`) | gerado pelo dono com o ChatGPT (gerador de imagem); uso do dono | `scripts/hud-personagens.py`: na carteira apaga o CPF, o brasão, o número, o nome e o modelo antigo (o jogo escreve os seus) e grava `public/hud/carteira.jpg`; das fichas tira os retratos provisórios do Juvenal e da Dona Dulce, `public/hud/retratos/*.png` 64 × 64, até as folhas de expressões chegarem |
| Logo do jogo (`apps/spike/art-hud/logo-original.png`) | gerado pelo dono com o ChatGPT (gerador de imagem); uso do dono | `scripts/hud-logo.py` reduz para `public/hud/logo.png` e faz os ícones `public/icon-*.png` só com o avião |
| Cabine: canopi, lateral com janela, mão no manche (`apps/spike/art-hud/cabine-*-original.png`) | geradas pelo dono com o ChatGPT (gerador de imagem); uso do dono | `scripts/hud-cabine.py` (Pillow) recorta, abre o vidro, reduz e prende na paleta; escreve `public/hud/cabine-canopi.png`, `cabine-lateral.png`, `cabine-mao.png` |

## Voz do rádio (15/12/2026)

| Peça | Origem | Estado aqui |
| --- | --- | --- |
| Falas em português, `apps/spike/public/audio/radio/pt/*.ogg` (82 do rádio e as da fotonovela, 123 arquivos em 15/12) | geradas em 2026-12-15 com o Chatterbox Multilingual ([resemble-ai/chatterbox](https://github.com/resemble-ai/chatterbox), MIT; modelo `ResembleAI/chatterbox` no Hugging Face), clonando as vozes de referências que o dono gerou (Rosália e Dulce no Google AI Studio; uma `referencia <nome>.wav` por personagem da fotonovela). O Chatterbox põe uma marca d'água inaudível (Perth) em tudo o que gera | `scripts/voz-radio.py --clonar`; as referências ficam fora do git, em `docs/arte/geracao/voz/gravadas/` |

## Fonte: Pixelify Sans (SIL OFL 1.1)

- Origem: repositório google/fonts no GitHub, `ofl/pixelifysans/` (autores: The Pixelify Sans Project
  Authors, https://github.com/eifetx/Pixelify-Sans). Baixada em 2026-12-12 com a aprovação do dono.
- Arquivos: `apps/spike/public/fonts/PixelifySans.ttf` (sha256 9ba86cd0…e8a5) e a licença
  `apps/spike/public/fonts/OFL.txt`, junto.
- Uso: `scripts/fonte-pixel.py` corta um atlas de 16 px (`pixelify-16.png` e `.json`), desenhado por
  `game/pixel-font-big.ts` na caixa da fotonovela. A fonte não é vendida sozinha nem renomeada.

## 2. Pronto para entrar, quase sem mudança

| Peça | Origem | O que fazer |
| --- | --- | --- |
| Árvores (5 GLBs por bioma, 506–766 tris, teto 9 m) | `art-src/environment/trees*.glb` | trocar a árvore procedural pelo GLB; já têm impostor e orçamento (`tools/tree-budgets.json`) |
| Arbustos e formas mortas/floridas | idem, `catalog-objects.ts` (species) | idem |
| Cercas (13 tipos: taipa, tijolo, tábua, piquete, mourão, bambu, pau-a-pique, adobe, caiada, gradil, arame, cerca-viva, tronqueira) | `view3d/src/battle-map-layer.ts` (linhas), `world-layer.ts` (arame) | extrair as funções de linha e fazê-las seguir o relevo do tile |
| Pedras (5 kinds) | `models/stones*.glb` | direto |
| Propriedade rural: curral, galpão, tulha, moinho | `buildings-rural.glb` | direto |
| Props de fazenda: carroça, trator, arado, engenho de cana, sacos de café, galinheiro, chiqueiro, moinho | `models/props.glb` (`props_objects.py`) | direto |
| Água: vau, margens, junco | `battle-map-layer.ts` | adaptar |

## 3. Construções: o que serve e o que não serve

O catálogo do Prestes tem 30 construções (`catalog-objects.ts`). Para uma fazenda
brasileira contemporânea:

**Serve (13):** `casa-sede`, `farmhouse`, `colonist-house`, `barn`, `rancho`,
`flour-house`, `wattle-house`, `engenho`, `armazem`, `warehouse`, `depot`, `water-tank`,
`chapel` (capela de fazenda).

**Serve com outro nome/uso:** `factory` (40 × 24 m) como usina; `market-shed` como
barracão de máquinas; `ferry-house` como casa de bomba.

**Não serve:** `barracks-block`, `guardhouse`, `jail`, `town-hall`, `school`,
`railway-station`, `telegraph-office`, `sobrado`, `venda`, `casa-terrea`, `terraced-house`,
`terraced-house-wide`, `coreto`, `church` — são cidade e Exército de 1920.

**O que falta modelar:** hangar do avião, silo/tulha de grãos, pivô de irrigação,
aviário, oficina, balança, curral (as cercas já existem) e a pista (terreno).

### Por que a arte é barata de reaproveitar

Todo modelo é construído por script Blender (`art-src/blender/buildings_kit.py` +
`target_buildings.py`), e cada face tem UV dentro de **uma célula do atlas**
`textures/environment.png`. Trocar a paleta é trocar a imagem do atlas: nenhuma geometria
muda. O Prestes já faz variações movendo UVs entre células (`withSwatches`). Para o BRasas:
gerar um atlas novo em cores contemporâneas e manter o kit inteiro.

## 4. Descartado

- `packages/simulation` (infantaria, cobertura, moral, ordens), `packages/content`
  (compêndio, campanha), toda a camada de Comando/mapa estratégico.
- Personagens, cavalos, uniformes, HUD de batalha, menu de mesa do Prestes como conteúdo
  (a *ideia* de mesa pixel-art, sim — vira mesa de hangar).
- Paleta sépia e pós-processamento pixel no mundo 3D: o GDD (§9.1) pede mundo low poly
  limpo. O que amarra 3D e pixel-art no BRasas é paleta, tipografia e ícone.

## 5. Próximos passos

1. Trocar as árvores procedurais pelos GLBs de bioma do Prestes.
2. Cercas: divisa de talhão, curral e arame, seguindo o relevo.
3. Props de fazenda no quintal.
4. Spike de voo: física arcade + Mouse Aim (o que decide a engine).
5. Mapa autoral: reaproveitar o editor do Prestes (`editor.html`, documentos de mapa v3)
   para desenhar o pátio e os talhões.
