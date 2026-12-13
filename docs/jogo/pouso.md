# Pouso, rolagem e reabastecimento

✅ No jogo (`game/ground.ts`, puro; `game/aircraft.ts`; `world/strip-gear.ts`).

## O toque

| Toque | Condição | Resultado |
| --- | --- | --- |
| Bom | Afundamento < 2,5 m/s, inclinação < 8°, velocidade < mínima + 15 | Rola e freia |
| Duro | 2,5–5 m/s, ou um pouco torto, ou rápido demais | Quica (até 3 vezes) e levanta poeira, sem dano |
| Muito ruim | > 5 m/s, asa no chão, ou terreno perigoso | Batida |

Na final, a descida aparece no pé do radioaltímetro: um arco curto por dentro da escala, sob o visor,
verde até 2,5 m/s, âmbar até 5, vermelho depois, com uma marca creme onde a descida está. Vale com o
avião baixo (< 60 m), alinhado com uma pista (a menos de 120 m do eixo, rumo dentro de 30°, até
1,2 km antes da cabeceira) e com a barra fechada. Descendo rápido demais abaixo de 30 m, o rádio
avisa ("DESCENDO RÁPIDO, BRASA!"). Decisão do dono (12/12): a janelinha que ficava ao lado da mira
saiu; nada flutua na tela.
Abaixo de 4 m há efeito solo (30% do afundamento é devolvido).

**Vento lateral:** no ar o avião deriva; voa-se caranguejado (mira contra o vento) e endireita-se
no toque com a mira e `Q`/`E`. Toque de lado demais guina; só bate se sair da pista para mata.

Medido com 5 m/s de vento lateral: sem corrigir, sai da pista (avaria e reboque); caranguejando,
para na pista.

## O retorno do toque

No toque, entra um carimbo grande no alto da vista (`game/landing-card.ts`) com o afundamento em m/s.
Junto vêm poeira nas rodas, um baque (`audio.thump`) e um comentário da Rosália no rádio:

| Carimbo | Afundamento |
| --- | --- |
| POUSO MACIO | < 1,2 m/s |
| POUSO FIRME | 1,2–2 m/s |
| POUSO DURO | 2–2,5 m/s |
| QUICOU! | > 2,5 m/s, ou torto, ou rápido demais |

## Taxiar até o hangar

Depois de parar na pista da Aero Brasa, o rádio diz "TAXIE ATÉ O HANGAR NO QUADRADO AMARELO". Uma
seta laranja gira e balança sobre o quadrado de estacionamento, pintado no pátio em frente à porta
do hangar (`PARKING` em `map-mvp.ts`, 14 × 14 m). O pátio (`APRON`) conta como pista para as rodas.
Parar dentro do quadrado por 1 s abre o hangar. Parar ao lado do caminhão-pipa também abre, como
antes.

## O terreno (`surfaceAt` em `main.ts`)

| Superfície | Onde | Tocar ou rolar ali |
| --- | --- | --- |
| Pista | Aero Brasa (650 × 30 m), o pátio do hangar e Chapadão (280 × 30 m) | Normal |
| Aberto | Pasto, lavoura, estrada, cerrado ralo | Pouso fora da pista |
| Perigo | Mata, vereda, arroz, taipa, cidade, rio, ladeira > 14% | Batida |

## Fora da pista: avaria e reboque

Um pouso controlado em terreno aberto não é batida. O avião para, ganha uma avaria (trem torto,
hélice lascada ou tela rasgada; ver [aviao.md](aviao.md)) e entra uma fotonovela curta: o trator
do Kaminski reboca o avião de volta à Aero Brasa e o relógio anda 1h30. Na lavoura fica o rastro
das rodas.

## Batida: o dia recomeça

Bater, ou perder o avião além da área de serviço, escurece a tela com "O dia não terminou
bem..." e devolve a manhã: o autosave do começo do dia (`brasas.dia`), com o avião na Aero
Brasa, a cobertura e o contrato como estavam. Ver [dia.md](dia.md).

## Caminhão-pipa e balizas

Cada pista tem balizas a cada 50 m e um caminhão-pipa. Parado ao lado dele (até 45 m), `F` ou um
clique no caminhão enchem a calda e o combustível em 12 s, com a mangueira à vista; `F` de novo,
ou andar, param. Na Aero Brasa, parar ao lado do caminhão por 1 s abre o [hangar](hangar.md),
onde os tambores também enchem.

Quando a calda acaba, o rádio avisa "CALDA ACABOU: VOLTE PARA ENCHER".
