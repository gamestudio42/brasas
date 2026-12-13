# Campanha

✅ **No jogo: o protagonista, a missão 1 e a carteira** (`game/campaign.ts`, com testes em
`test/campaign.test.ts`). O resto das missões ainda é plano.

## Juvenal, o jogador

O jogador é o **Juvenal Brasa**, piloto da Aero Brasa (decisão do dono). O nome fica em `PLAYER`
(`campaign.ts`), num lugar só: a fotonovela e a carteira o leem.

## Missão 1, "Teste de contratação"

1. Um jogo novo (NOVO JOGO ou COMEÇAR no título) começa o teste num avião novo, no estágio 3. O
   dinheiro também começa do zero. `?conservacao=` na URL manda no estágio.
2. O teste é um **voo guiado** de uns 5 minutos (decisão do dono, 12/12; `game/tutorial.ts`), sobre a
   **soja de teste** da Aero Brasa: 200 × 60 m, 100 m ao sul da pista (`aerobrasa/teste` em
   `map-mvp.ts`, o último de `CONTRACTS`, fora do quadro e sem pagamento). A Dona Dulce dá a ordem e a
   Rosália vai dizendo no rádio, um passo de cada vez, enquanto o painel mostra o balão do item de
   cada passo (o mesmo da ajuda F1, sozinho, sem escurecer a vista):

   | Passo | Rádio | Balão | Passa quando |
   | --- | --- | --- | --- |
   | início | Dulce: teste rápido, decola, pulveriza e pousa | RÁDIO | 6 s |
   | potência | roda do mouse pra frente | POTÊNCIA | manete ≥ 85% |
   | decolar | correndo, mira acima do horizonte | VELOCÍMETRO | no ar, acima de 10 m |
   | subir | asa nivelada, sobe uns 50 m | HORIZONTE | 35 m ou 20 s |
   | rumo | a soja de teste ao sul da pista | BÚSSOLA | a 450 m da área |
   | descer | ponteiro do rádio no verde | RADIOALTÍMETRO | entre 2 e 9 m perto da área |
   | barra | segura ESPAÇO em cima da soja | BARRA | 4% coberto |
   | faixas | vai e volta em faixas coladas | ALTURA DA BARRA | 50% |
   | calda | metade; o caminhão enche na pista | CALDA | 90%: passou |
   | pousar | Dulce: passou, agora pousa | RADIOALTÍMETRO | no chão, abaixo de 8 m/s |
   | hangar | taxia até o hangar | nenhum | a carteira |

   Passar antes da hora (90% já na primeira faixa) pula direto para o pouso. Cada fala volta a cada
   40 s, para as dicas do rádio não a esconderem. **PULAR O TESTE**, na aba PILOTO da prancheta, dá o
   teste por feito: no hangar, a carteira vem na hora; no ar, a Dulce manda voltar.
3. Ao entrar no hangar, uma fotonovela com os rostos da Dona Dulce e do Juvenal: ela entrega a
   carteira e o avião velho, emprestado, no estágio 0. O T1 dos Kaminski vira a ordem do dia: é o
   primeiro serviço de verdade. A partir daí o jogo é livre.

Um save do meio do teste antigo (no T1) termina o teste no T1, como antes.

Um save de antes da campanha conta como já aprovado: a carteira já está na mão e o jogo é livre.

## A carteira de piloto (prancheta, aba PILOTO)

Antes do teste, a aba explica o que falta e mostra as horas de voo e o avião. Depois, mostra a
carteira, que é a arte do dono numa camada própria sobre o papel, na resolução da janela. Os campos
são escritos pelo jogo:

| Campo | O que mostra |
| --- | --- |
| Nº | `AB-0427`, um registro da Aero Brasa, nada oficial |
| Nome | `PLAYER.name` |
| Horas de voo | O tempo no ar desde o começo, no lugar onde a arte tinha um CPF |
| Aeronave | CARCARÁ SERIEMA 260 |
| Estágio e dia | No canto onde a arte tinha o brasão da República, que foi apagado |

O script `scripts/hud-personagens.py` apaga da arte o CPF, o brasão, o número, o nome e o modelo
antigo. A assinatura manuscrita continua "Juvenal Brasa": se o nome mudar, ela não acompanha.

## Retratos falantes

A fotonovela (`game/photo-novel.ts`) mostra a tela da história e, por cima, os balões. Quem fala
tem o retrato de 64 × 64 na caixa da conversa (3× numa janela de 1920 × 1080): o Juvenal à esquerda,
olhando para a direita, e os outros à direita, olhando para a esquerda. Enquanto o texto aparece,
letra por letra, a boca alterna entre `neutro` e `falando`; quando acaba, fica a expressão da fala.
Um clique durante a digitação mostra a fala inteira, e o próximo clique avança.

A tela fica num quadro de madeira: um trilho em cima com o título da tela numa plaquinha, laterais
finas e, sobre o pé da imagem, a caixa da conversa, de tábuas, com o retrato num porta-retrato de
madeira sobre um céu de fim de tarde e o texto em papel creme (o nome em vermelho na primeira linha).
Não há balão. O trilho fica onde o gerador deixou a faixa azul-ciano lisa reservada aos balões: a
imagem é desenhada sem essas linhas (`BAND_ROWS`: 62 px, 84 na tela 7), cortando um pouco das
laterais para não esticar. Quem não tem folha de retrato (a mulher da tela 1) tem o rosto recortado
da própria tela (`face` na fala, em `story.ts`); sem retrato nem recorte, o texto ocupa a caixa toda.

Cada fala diz quem fala e a expressão (`who`, `expression`). Cada personagem tem as suas
expressões, na ordem das células da folha (`SHEETS` em `game/portraits.ts`, e a mesma tabela no
script). As duas primeiras são sempre neutro e falando:

| Quem | Folha | Expressões |
| --- | --- | --- |
| Juvenal | 4 × 2 | neutro, falando, sorriso_malandro, preocupado, cansado, surpreso, envergonhado, orgulhoso |
| Dona Dulce | 4 × 2 | neutro, falando, sorrindo, seria, brava, preocupada, rindo, saudosa |
| Dona Rosália | 4 × 2 | neutro, falando, rindo, fofocando, preocupada, brava, surpresa, microfone |
| Seu Ozias | 4 × 1 | neutro, falando, resmungando, satisfeito |
| Bilé | 4 × 1 | neutro, falando, vendendo, rindo |
| Doutor Haroldo | 4 × 1 | neutro, falando, desconfiado, aprovando |
| Cida | 4 × 1 | neutro, falando, sorrindo, apressada |
| Dono do bar | 4 × 1 | neutro, falando, rindo, cobrando |
| Kaminski | 4 × 1 | neutro, falando, desconfiado, satisfeito |
| Capitão Vidal | 4 × 1 | neutro, falando, debochando, contrariado |
| Tião, Neném | 4 × 1 cada | neutro, falando, animado, cansado |
| A mulher (tela 1) | 4 × 1 | neutro, falando, brava, rindo |

O roteiro pode pedir uma expressão do próprio personagem ou um humor genérico: alegre, rindo,
sério, bravo, surpreso, preocupado ou pensativo. O mapa `NEAREST` leva cada humor para o rosto
mais próximo de cada um. Por exemplo, alegre vira sorriso_malandro no Juvenal e debochando no Vidal.
Um rosto que a pessoa não tem vira neutro.

As folhas entram em `apps/spike/art-hud/retratos/<quem>.png`, com fundo magenta. O script
`scripts/hud-personagens.py` corta cada célula, tira o magenta e grava
`public/hud/retratos/<quem>-<expressão>.png`. Os nomes dos arquivos são `juvenal`, `dulce`,
`rosalia`, `ozias`, `bile`, `haroldo`, `cida`, `bar`, `kaminski`, `vidal`, `tiao`, `nenem` e `mulher` (a da tela 1).

Enquanto as folhas não chegam, os retratos do Juvenal e da Dona Dulce saem das fichas: os quatro
rostos de cada uma fazem as oito expressões, e o `falando` é o neutro com o queixo baixado. Quem
não tem arte aparece como silhueta com a inicial. O rádio do painel usa os mesmos retratos,
reduzidos.

## Capítulos e telas

O roteiro do MVP é o primeiro ato do lore, "Caindo aos pedaços": 4 capítulos e 10 telas de
fotonovela, todos como dados em `game/story.ts` (com testes). Os capítulos avançam por marcos de
conserto e de dinheiro, nunca pelo calendário. O capítulo atual e o objetivo dele aparecem no
calendário do hangar.

A página da fotonovela tem 640 × 360 pixels de arte e usa a maior escala inteira que cabe na
janela, contada em pixels da tela, como a prancheta. Num monitor 1080p com zoom de 125% do Windows,
ela ocupa a tela inteira em 3×. Antes ficava em 2× nos pixels CSS, o que dava 2,5 pixels da tela
por pixel de arte e borrava.

| Capítulo | Começa com | Objetivo |
| --- | --- | --- |
| 1. O teste | Telas 1 a 3, num jogo novo | O T1 dos Kaminski a 90%; a tela 4 entrega a carteira |
| 2. Caindo aos pedaços | A carteira (tela 5 no dia 2) | Motor revisado e rádio novo: estágio 1 |
| 3. A cidade de olho | Estágio 1 (tela 9, o rival) | Asa alinhada e cabos novos: estágio 2 |
| 4. Seriema zero | Estágio 2 | Barra, bicos e painel (estágio 3) e a dívida paga: tela 10 |

| Tela | Quando aparece |
| --- | --- |
| 1, 2, 3 | No NOVO JOGO, antes do hangar |
| 4. A surpresa | No hangar, depois de passar no teste |
| 5. O primeiro contrato | No começo do dia 2 |
| 6. O primeiro voo | No primeiro VOAR com o avião velho |
| 7. O ferro-velho | Na primeira entrada no Bilé |
| 8. Noite em casa | Na primeira noite dormindo em casa |
| 9. O rival | No hangar, ao chegar ao estágio 1 |
| 10. Avião zero, dívida paga | No hangar, com estágio 3 e dívida zero; o jogo continua livre |

Cada tela toca uma vez (`campaign.seen`). Um save de antes das telas conta as do capítulo 1 como
vistas.

### A arte das telas

A arte de cada tela está em `public/hud/fotonovela/tela-01.png` a `tela-10.png`, em 640 × 360.
Ela sai de `docs/arte/geracao/geradas/prancha NN.png` pelo `scripts/hud-geradas.py`. A faixa de
cima fica livre para os balões; na arte gerada ela tem ~58 px. Sem a arte, o jogo desenha uma cena
provisória com a etiqueta "TELA n: TÍTULO · ARTE EM BREVE".

O avião das telas é o avião zero: verde-oliva com faixa creme. O Seu Ozias e o Bilé seguem as
folhas de expressões.

As cartas usam `public/hud/cartas/carta-1..3.png`. A área do texto de cada uma (`area` em
`LETTERS`, `game/story.ts`) foi medida no papel em branco da arte. A carta 3 é uma foto: o texto
vai num bilhete creme por cima do canto (`note: true`).

### As cartas da Dona Dulce

São 3 cartas antigas largadas no hangar, uma por capítulo a partir do 2: em cima da bancada, na
prateleira do rádio e na tampa dos tambores. Elas aparecem quando o capítulo chega (`LETTERS` em
`story.ts`). Ao clicar, a carta abre em tela cheia, escrita no papel. Uma carta não lida tem um
brilho e se chama "UMA CARTA VELHA"; depois de lida (`campaign.letters`), o nome muda para "CARTA DA
DONA DULCE (LIDA)" e ela pode ser relida.

Desde 13/12 são 5 papéis, que aparecem pelo capítulo e pelo dia, de outubro a março: três cartas da Dulce
para a mãe, o recibo do Bilé e o bilhete do Natal de 1979 na foto. A tela 10 espera o dia 27. Veja
[dulce.md](dulce.md). A arte das cartas (`hud/cartas/`) ainda não está no jogo:
o papel é desenhado em código.

### As reformas

O avião sobe de estágio na bancada do hangar, com o Seu Ozias. Sem avaria anotada, o botão é
REFORMAR, pago à vista (a Dona Dulce adianta conserto, não melhoria):

| Reforma | Estágio | Preço |
| --- | --- | --- |
| Motor revisado e rádio novo | 1 | R$ 2.500 |
| Asa alinhada e cabos novos | 2 | R$ 3.800 |
| Barra, bicos e painel | 3 | R$ 5.200 |

Os preços estão em `ECONOMY.overhauls` (`economy.ts`).

## Quem fala no rádio

Cada fala do rádio diz quem fala (`RadioLine.who` em `cockpit.ts`), e o retrato dela aparece no
painel, à esquerda do visor, em cima da grade do alto-falante.

| Quem | Quando |
| --- | --- |
| Dona Rosália, dona da pensão e da rádio AM | A voz principal: vento, ordens de serviço, dicas, MUITO ALTO, pagamento liberado, a batida |
| Dona Dulce, dona da Aero Brasa | Só assuntos da empresa: o aviso das 15:30, o teste de contratação, o rádio do hangar no fim do dia (a parcela) |

A Dona Rosália ainda não tem arte: o retrato dela é um placeholder desenhado em código (uma cabeça
com fone, no verde do visor).

## Data e idade

O dia 1 do jogo é 01/09/1986, em Santa Brasa do Chapadão (`GAME_START`, `calendarDate` em
`campaign.ts`). O calendário do hangar mostra a data. O Juvenal tem 50 anos (`PLAYER_AGE`): a
carteira diz nascido em 1936, emitida em 1986 e válida até 1991. O script apaga os anos da arte, e o
jogo escreve os anos certos.

## Tom

Cozy e não punitivo: o jogador erra e o dia continua (reboque, avaria, dívida pequena). Sem
fome, sem dívida pesada no MVP. Umas duas missões por dia, cabendo com folga no relógio.

## Estrutura planejada

- Missões como dados.
- Uma fotonovela em pixel art entre as missões, avançando com clique ou `Espaço`.
- **Missão 1, "Teste de contratação":** um avião novo (estágio 3) no T1. Depois, a fotonovela
  entrega o avião velho, emprestado, no estágio 0, e abre a missão 2.
- As missões têm no máximo uns 2 talhões pequenos ou 1 médio.

## Personagens que já aparecem

- **Juvenal Brasa:** o jogador.
- **Dona Dulce:** a dona da Aero Brasa. Emprestou o avião, e a dívida é com ela (`economia.md`).
- **Dona Rosália:** dona da pensão e da rádio AM; a voz do rádio.
- **Seu Ozias:** o mecânico (a bancada do hangar).
- **Bilé:** o vendedor do ferro-velho ("veio de avião de deputado").
- **Doutor Haroldo:** o agrônomo da cooperativa, gaúcho e cauteloso; assina os contratos.
- **Cida:** secretária da cooperativa (nome provisório, para a atendente de óculos).
- **Família Kaminski:** os clientes.
- **Tião e Neném:** os bandeirinhas.
- **Capitão Vidal:** o rival.
- **Kaminski:** o dono da fazenda do T1; o trator dele faz o reboque.

A história, os personagens e o mundo estão no documento de lore do dono, fora
deste repositório, e no GDD (`asa_brasil_gdd_consolidado.md`).
