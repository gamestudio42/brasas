# HUD, prancheta e saves

✅ No jogo. Tudo em pixel art, em canvases com escala inteira (3× em 1080p, 2× em 1366 × 768),
com a fonte própria de `game/pixel-font.ts`. Com `?hud=codigo` tudo é desenhado em código, sem as
imagens.

## Painel (`game/cockpit.ts`)

O painel do Seriema fica fixo embaixo em todas as câmeras: velocímetro, horizonte, radioaltímetro,
COMB. e CALDA, manete, barra, luzes, mapa, a lâmpada do elástico, a descida na final (no pé do
radioaltímetro), um relógio de ponteiro parafusado na borda de cima, sobre o velocímetro (escolha do dono), e o rádio da Dona Rosália, com a hora no visor e o retrato de quem fala (`campanha.md`). O fundo vem do estágio
(`public/hud/painel-fundo-*.png`). O painel **não tem texto**: o `F1` liga uma camada com um
balão por item (`game/help-layer.ts`). Em cima ficam a bússola de fita (rumo e distância até o
contrato) e a biruta.

**Radioaltímetro** (o terceiro mostrador): a barra sobre o topo da lavoura (a mesma altura da pontuação),
com duas escalas (dono, 13/12; `game/dial-scale.ts`). A de dentro, fina, vai de 0 a 20 m, com os primeiros 10 m
em 82% do arco: o verde de 3 a 7 m (`IDEAL_LOW`..`IDEAL_HIGH`) tem 72°, o dobro de antes; vermelho abaixo de
2 m, âmbar de 2 a 3 e de 7 a 10. Acima de 20 m o ponteiro longo fica no batente. Um ponteiro curto creme, de
ponta em triângulo, fica parado no zero até lá e só então gira na escala de fora (anel pontilhado ocre, marcas
em 50, 100, 200 e 300 m). O número mostra sempre a altura. Com os bicos abertos, um pontinho embaixo do número
acende verde na altura certa e âmbar fora dela. Na final, alinhado, o arco de razão de descida toma o lugar dele.
Os mostradores varrem 220°: depois de 110° o ponteiro passava sob a janela do número. Os defeitos do altímetro (trincado, riscado,
sujo) continuam valendo nele. A lâmpada ALTURA DA BARRA só acende verde com os bicos abertos.

**Barra de luz** (`game/light-bar.ts`): 15 LEDs sobre a borda de cima do painel (no 3D, sobre o
painel da cabine), verde no meio, três âmbar e quatro vermelhos de cada lado, 2 m por LED. O LED
aceso fica do lado em que está a próxima faixa (a mesma bandeirinha do croqui): vire para a luz até
o verde. Ao lado, FAIXA N/T. Some no chão e a mais de 400 m da faixa. **Só no capítulo 4** (decisão do dono,
12/12: o jogo é antes do GPS), com `cockpit.gps`, que o `main.ts` põe a cada quadro.

**Bandeirinhas** (`world/flaggers.ts`, B7), do capítulo 1 ao 3: o Tião (camisa vermelha, bandeira branca)
e o Neném (camisa amarela, bandeira laranja) ficam 12 m para fora de cada ponta da próxima faixa, a mesma do croqui
e da barra (`Cockpit.swathEnds`). Quando a faixa fica pronta, correm até a seguinte (3,2 m/s). Uma ordem nova os
põe no lugar de uma vez. Acenam com a bandeira quando o avião está a menos de 700 m e se agacham quando ele
passa baixo (menos de 18 m) por cima. São figuras 1,6× o tamanho real, para que se leiam da cabine, e não são
obstáculo. Gancho: `__brasas.bandeirinhas()`.

As guias do meio da tela (a régua da barra ao lado da mira) ficam desligadas; o MENU tem GUIAS NA
TELA para ligar (`brasas.config`, `guides`).

## Prancheta (`game/clipboard.ts`)

A arte da prancheta tem 400 × 272 pixels, mas só a prancheta em si aparece (374 × 270, `VIEW` em
`clipboard.ts`): a coluna transparente da direita, onde ficavam as abas, saiu. Ela usa a maior escala
que cabe em 96% da janela, contada em pixels da tela (um monitor com zoom de 125% conta os pixels de
verdade). A escala é inteira quando uma inteira fica a menos de 0,2 da que cabe; se não, vai em passos
de 1/4, porque o dono prefere a prancheta grande a todo pixel com a mesma largura (12/12).

As abas ficam embaixo, na borda de baixo da prancheta, lado a lado e com o nome na horizontal; a
aberta sobe um pouco na folha, na cor creme, com a listra da sua cor. Antes ficavam na direita.

Recolhida no canto: número da O.S., fazenda, croqui, cobertura e altura da barra. No croqui, o
avião pixel do mapa gira com o rumo; fora dele, fica na borda, meio apagado. `M` ou um
clique abrem no meio, com as abas:

| Aba | Conteúdo |
| --- | --- |
| O.S. | A ordem inteira, croqui ampliado, pontuação, dia e hora |
| MAPA | O mapa de papel: talhões, cidade, pistas, rio, escarpa, estradas, rede elétrica, perigos; o contrato circulado de vermelho |
| MENU | Qualidade, visual, som do motor, guias na tela, efeito maquete, sacudida, volume geral e do rádio, tela cheia, SAIR (e conservação com o `H`) |
| SALVAR | Três polaroides com a foto da vista; SALVAR, CARREGAR e APAGAR (dois cliques) |

Abrir em voo prende o elástico; `M`, `Esc` ou um clique fora devolvem o controle.

## MENU: configurações (`game/settings.ts`, guardadas em `brasas.config`)

| Qualidade | Pixel do mundo | Vegetação | Sombra do avião |
| --- | --- | --- | --- |
| BAIXA | 4 | 70% do alcance | Não |
| MÉDIA | 3 | Como sempre | Sim |
| ALTA | 2 | 130% do alcance | Sim |

A qualidade muda na hora. VISUAL (PIXEL ou LIMPO) vale ao reiniciar. Tela cheia usa a API do
navegador (o F11 continua valendo). Cada linha tem o ícone de `public/hud/icones.png`.
`?pixel=` e `?look=` na URL mandam mais que o MENU.

EFEITO MAQUETE (ligado de fábrica) é o tilt-shift: no visual PIXEL e só na qualidade ALTA, o mundo
fica nítido numa faixa logo abaixo do meio da tela (onde o avião voa) e se desfoca até 5 pixels do
jogo em cima e embaixo (`uTilt` em `world/look.ts`). Fora da ALTA, o MENU avisa SÓ NA ALTA. Gancho:
`__brasas.diorama(true|false)`.

PLACA DE VÍDEO (pedido do dono, 12/12) abre uma página de AJUDA para jogo lento. Ela mostra em qual placa
o jogo está desenhando: o nome vem do WebGL (`WEBGL_debug_renderer_info`), fica legível em
`game/gpu-info.ts` e aparece em vermelho quando é a placa do processador ou desenho em software. A
página diz como mandar o navegador para a placa forte no Windows ou no painel da placa, como ligar a
aceleração de hardware e como conferir em `chrome://gpu`. O jogo já pede a placa de alto desempenho ao
criar o WebGL (`powerPreference`). Quem decide se atende são o navegador e o sistema. Com placa fraca,
a linha do MENU mostra JOGO LENTO?. No PC do dono, a página mostrou a placa dedicada.

DIFICULDADE (MENU > CONTROLES, 16/12): PIÁ, de fábrica, com a assistência ligada e o verde da barra de 5 a 10 m em
todos os mostradores; PILOTO, verde de 3 a 7 m, assistência desligada (ligada, os arcos só mostram o caminho, a mira
não é puxada).

ASSISTÊNCIA: CAMINHO NO AR (MENU > CONTROLES, ligada de fábrica; pedido do dono a partir dos testadores, 15/12). Desde
a tarde de 15/12: arcos para passar dentro (16 × 10 m, a cada 60 m) só na aproximação do campo (400 m alinhados com a
faixa, a 30 m, mergulhando na borda), na faixa e na final da pista; depois de passar por dentro de dois arcos seguidos (do lado não
conta), a mira é puxada para a linha deles (mexer o mouse manda; ver `docs/historico.md`). A rota planejada continua a mesma: até a próxima faixa (branco e laranja), a
faixa na altura da barra (verde), a curva em gota no fim dela e, com o serviço feito ou a calda no fim, a volta e a
final da pista (creme). Na pista, alinhado, o caminho começa pela
decolagem: o eixo da pista e 600 m de subida reta até 40 m. A rota sai de `game/assist-path.ts` (caminhos de
Dubins, raio de 230 m: a curva sai só com o mouse, a mira uns 21° à frente) e o desenho de `world/assist-trail.ts`. Vale em todas as missões; desligada, nada aparece. Gancho:
`__brasas.assist(on?, lineUp?)`.

## Saves (`game/save-game.ts`)

Três espaços no `localStorage`. Cada um guarda: conservação, contrato, cobertura dos talhões
(recorte do raster em RLE), posição e rumo, no chão ou no ar, tanques, avarias, dia e hora,
dívida e a data. Dinheiro e comida têm campo, vazio (📋).

## Balão de rádio

Quando alguém fala no rádio, um balão de quadrinho aparece um pouco acima do painel, com o retrato, a boca no ritmo do murmúrio e a fala inteira. O rabicho é um raio que desce até o visor. O visor mostra só as duas linhas que cabem. O balão some uns segundos depois da fala e não aparece com a prancheta, a pausa ou outra tela por cima (`game/radio-bubble.ts`). A letra do balão é a fonte pequena do jogo (5 × 7): a Pixelify Sans ficou difícil de ler (dono, 13/12). Até 15/12 cada pixel vinha dobrado; os testadores acharam o balão grande demais, e ele ficou com a letra do tamanho da prancheta e o retrato de 22 px. `?balao=pixelify` traz a antiga de volta, para comparar.
