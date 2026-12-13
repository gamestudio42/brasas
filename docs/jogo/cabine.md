# Cabine

## Cabine 3D (padrão)

✅ **No jogo** (`game/cabin3d.ts`). Na câmera de cockpit (`V`) a cabine é low poly, feita em código:

- a moldura do para-brisa com o montante do meio;
- o vidro com poeira, insetos e escorridos, mais sujo quanto mais velho o avião, e trincado no
  estágio 0;
- as janelas e paredes dos lados, o teto, o piso e a antepara atrás do banco;
- o painel no painel de verdade, com a luva no manche que mexe com o manche;
- a manete, os pedais e o banco.

A tinta, a ferrugem e o vidro mudam com o estágio de conservação.

- **O painel de baixo some** e o painel passa a estar no painel da cabine. O rosto dele é o próprio
  canvas do painel 2D (`cockpit.panelCanvas`) como textura: os ponteiros, as luzes e o rádio são os
  mesmos. Um clique nele vira um raio que acerta o painel 3D, e `cockpit.pressAt(x, y)` faz o mesmo
  que um clique no 2D: a manete arrastada, PULVERIZAR, LUZES, MAPA, ELÁSTICO e o rádio. A mão vira
  quando passa sobre um controle. Um clique no painel não prende o mouse; fora dele, sim.
- **As teclas não mudam.** O `C` continua olhando ±110° para os lados e ±20° para cima e para baixo.
- **Na câmera de fora** (`V` de novo), o painel 2D volta.
- **Como é desenhada:** é uma cena à parte, feita em metros em volta do olho e aumentada 20 vezes
  (a câmera do mundo tem o plano próximo a 1 m). O `PixelLook` (`world/look.ts`) a desenha depois do
  mundo, com a mesma câmera, na faixa de profundidade [0; 0,002], e o mundo vai em [0,002; 1]: ela
  fica sempre na frente, sem limpar a profundidade. O casco entra na imagem em pixel junto com o
  mundo, com contorno e pontilhado. O painel, o manche e a luva (camada `CRISP_LAYER`) vão depois,
  na resolução da janela, para os números e as letras do painel ficarem legíveis.

### Custo (Intel UHD, ANGLE D3D11, 1920×1080)

Medi `look.render` intercalando com e sem a cabine, 80 rodadas de 5 quadros:

| Versão | Com cabine | Sem cabine |
| --- | --- | --- |
| Primeira | 11,4 ms | 2,7 ms |
| Peças fixas juntadas por material (poucas chamadas de desenho) | 5,6–6,3 ms | 5,9 ms |

Na primeira versão havia umas noventa caixas e barras. A diferença final fica dentro do ruído da
medição.

Limpar a profundidade da textura (o jeito óbvio) custava sozinho uns 3 ms, por isso uso as faixas
de profundidade. Pelo `__brasas.bench(120)` na passada do T1: 2,4 ms/quadro com a cabine 3D.

### Modos

| URL | O que mostra |
| --- | --- |
| (nada) ou `?cabine=3d` | A cabine 3D |
| `?cabine=2d` | A cabine em pixel art abaixo, com o painel 2D |
| `?cabine=0` | Sem cabine |

📋 **Para depois:**

- a trinca aparece também nas janelas dos lados, porque a textura é uma só;
- a luva é simples;
- a manete do painel 2D e a alavanca 3D mexem juntas, mas a alavanca não é clicável.

## Cabine em pixel art (`?cabine=2d`)

✅ **No jogo, versão base** (`game/cabin.ts`, arte do dono por `scripts/hud-cabine.py`). Na câmera
de cockpit (`V`) a ordem é: o 3D, o canopi e as laterais, o painel e o HUD, e a mão no manche por
cima de tudo, só na vista de frente (ao virar a cabeça ela desce para fora da tela). Nenhuma camada
pega clique. `?cabine=0` desliga. 📋 Falta: versões por estágio (sujeira e ferrugem) e o
vidro trincado do estágio 0 como camada própria.

## A proposta

O mundo 3D já é desenhado a 1/3 da resolução e o HUD a 3×, então camadas 2D em px de arte ficam
na mesma grade de pixel do 3D.

| Camada | Tamanho em px de arte | Comportamento |
| --- | --- | --- |
| Arco e montantes do canopi | 704 × 307 (sem a faixa do painel da arte), vidro transparente | Parallax de até 32 px ao olhar com `C` |
| Painel | O atual, ~640 × 120 | Fixo |
| Mão no manche | 96 × 128 | Segue `stickRoll` e `stickPitch`; parallax menor |
| Laterais (porta e janela) | 640 × 360 por lado, janela transparente | Entram deslizando a partir de ~60° de giro |

- Limites do olhar: ±110° para o lado, ±20° para cima e para baixo.
- Deslocar sempre em pixel inteiro, senão a borda tremula.
- A asa 3D precisa caber na janela pintada: pose de câmera fixa por lado.
- O vidro sujo e trincado do estágio 0 vira mais uma camada.
- Custo: 3 ou 4 `drawImage` por quadro.

## Arte

`art-hud/cabine-canopi-original.png` (1672 × 941, já com vidro transparente e riscos),
`cabine-lateral-original.png` (1671 × 941, janela pintada de preto, que o script abre) e
`cabine-mao-original.png` (1086 × 1448, sobre um xadrez pintado, que o script tira).
O script corta a faixa de painel do canopi, recupera os contornos pretos da moldura lateral que o
recorte da janela comeria e prende cada peça na paleta da prancheta mais 32 tons próprios.
