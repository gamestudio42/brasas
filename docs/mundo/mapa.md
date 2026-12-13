# O mapa do MVP

✅ No jogo (`apps/spike/src/world/map-mvp.ts`, `fields-data.ts`).

Mundo de **8 × 8 km** gerado por semente em volta da região de **Santa Brasa do Chapadão**; o
avião trabalha no quadrado central de 4 × 4 km.

## Convenções

- **Norte é +Z, leste é −X.** O mapa é escrito em km como (leste, norte) e passa por
  `km(leste, norte)`, que dá (−leste·1000, norte·1000) em metros.
- Rumo 0 é +Z (norte) e cresce para +X (à esquerda do piloto). A bússola marca N no +Z e L no −X.

## O que tem

- **Relevo:** vale suave; ao norte a **chapada**, ~105 m acima, atrás de uma escarpa de ~150 m
  com borda em ziguezague e uma **rampa** onde a estrada sobe. Morros redondos de 40–90 m a SE,
  SO e O; fora do quadrado, morraria e a **serra** no horizonte.
- **Rio:** desce do norte, corta um cânion raso na chapada e cai numa **cachoeira**; mata ciliar
  de ~120 m e veredas com buritis.
- **Talhões:** `kaminski/T1`, `T2` (soja), `T3` (soja em nível), `saobento/pasto` (pasto com
  gado sobre os morros), `beirario/arroz` (arroz irrigado em 4 quadras com taipas; a faixa até o
  rio é **área sensível**) e `chapadao/F1–F3` (soja na chapada). Três capões de mata; o resto é
  cerrado ralo.
- **Cidade:** um set próprio feito no Blender (`tools/blender-cidade/cidade.py` →
  `public/models/cidade.glb`, 17 peças, ~5 mil triângulos, uma paleta numa textura 32 × 32).
  - O layout (`world/town-layout.ts`, puro) segue o mapa da vila em pixel
    (`art-hud/vila-original.png`) girado meia volta: o canto do hangar do mapa é o hangar de verdade,
    a sudeste da cidade. O alto do mapa é o sul; a direita é o oeste.
  - Ao sul da estrada principal (z −1000), do lado do hangar para o oeste: ferro-velho, galpão,
    bar com toldo e mesas, venda. Ao norte: a casa do piloto com a caminhonete (pela rua x 700), a
    cooperativa com a caixa-d'água e os 3 silos (26 m + chapéu), a escola, e a praça da igreja no
    canto nordeste, com coreto e a pensão ao lado. A rua z −850 termina na praça.
  - As casas (~230, quatro modelos) ficam em fileiras dos dois lados das ruas, a cada 15 m, de
    frente para a rua; são densas perto do cruzamento e rareiam até a borda.
  - Tudo vira **uma malha só** (`placeMerged` em `world/buildings.ts`), com o brilho da cidade
    (`withGlow`): a face na sombra não fica azul. Os obstáculos saem das caixas de cada peça.
  - Em código continuam o posto, a antena da rádio AM (62 m) e a linha de energia.
  - Medido com `bench`, no mesmo ambiente: 5,3 ms por frame sobre o talhão contra 5,6 ms antes,
    79 chamadas contra 83 (+60 mil triângulos). A máquina estava mais lenta que no ~1,0 ms de antes;
    o que vale é a comparação.
- **Pontes** (`world/bridges.ts`): uma em cada cruzamento de estrada com o rio. O cruzamento é
  calculado a partir das linhas da estrada e do rio, então a ponte fica sempre na estrada e alinhada a ela.
  Tem tabuleiro de concreto 1,6 m acima das margens, rampas de 16 m até a estrada, três pilares na
  água, cabeceiras e guarda-corpo branco. É obstáculo.
- **Pistas:** **Aero Brasa** (650 × 30 m de terra, em z −1,4 km) e a pista de apoio do
  **Chapadão** (280 × 30 m). Cada uma tem balizas e um caminhão-pipa (`world/strip-gear.ts`).
- **Aeródromo da Aero Brasa** (`world/airport.ts`):
  - cabeceiras pintadas (faixa, barras, números **09** e **27**) e linha central tracejada;
  - um indicador de rampa de 4 luzes em cada cabeceira, à esquerda de quem pousa, a 60 m da
    cabeceira. Duas brancas e duas vermelhas é a rampa de 3°; todas vermelhas, baixo; todas brancas, alto;
  - chevrons brancos na grama antes da 27;
  - uma biruta listrada de 9 m, com anel branco no chão, que gira e enche com o vento;
  - uma pista de táxi de terra ao sul da pista (`TAXIWAY` em `map-mvp.ts`, 140 × 13 m) com linha
    amarela até o quadrado de estacionamento;
  - no pátio: cerca, tambores, poste de luz, casinha do rádio com antena, árvores e cupinzeiros em volta.
  O pátio e a pista de táxi rolam como pista.
- **Estradas** (`world/roads.ts`): a linha de cada uma é uma spline Catmull-Rom (`smooth` em `map-mvp.ts`).
  Por cima do chão pintado vai uma fita que segue o relevo: terra vermelha com dois sulcos mais escuros e o
  meio mais claro, borda suave e acostamento de capim seco. Na estrada principal há cerca de arame dos dois
  lados, com vão onde outra estrada entra, mata-burro, mourões brancos e uma placa.
  As fitas estavam viradas para baixo (ordem dos triângulos) e nunca apareciam até 12/12: o que se via era
  só o chão pintado de 4 m.
- **Asfalto** (pedido do dono, 12/12; `paved` em `ROADS`): a rodovia e a rua principal da cidade (a rua
  de x 700, que cruza a rodovia), as duas com 10 m. Asfalto cinza com as trilhas das rodas mais claras,
  acostamento estreito de poeira; fora da cidade, linhas brancas nas bordas e tracejado amarelo no meio
  (4 m pintados, 8 m vazios). As outras ruas, as vicinais e os acessos de fazenda seguem de terra.
  Placas: verde na junção de cada estrada, a placa da cidade (verde, em dois pés) e a de velocidade
  (aro vermelho) em cada entrada, e um marco quilométrico branco a cada km. Sem letras: de cima não se lê.
- **Trânsito** (`world/traffic.ts`): de vez em quando um carrinho redondo, um caminhão bicudo com
  carroceria de madeira ou um ônibus de linha passa pela rodovia de ponta a ponta, na mão direita, mais
  devagar na cidade, subindo as rampas das pontes (`bridgeDeckAt`) e esperando atrás de quem vai mais
  devagar. No máximo três, um a cada 20–60 s. Não é obstáculo (o avião passa por eles). No console:
  `__brasas.traffic('caminhao', 1, 600, true)` põe um caminhão a 600 m do começo e para tudo.
- Estradas de terra vermelha, **linha de força** e as sedes Kaminski, Beira-Rio, São Bento e
  Chapadão.
- **Fazendas** (`world/farms.ts`): em cada sede, numa vaga livre do quintal, ficam:
  - um curral com gado nelore, um pomar, duas casas de colono e uma caixa d'água;
  - um caminhão ou um carro, e um palheiro;
  - fora do quintal, um rebanho no pasto com cupinzeiros e um espantalho na lavoura.
  Também há buritis em grupos ao longo do rio, pedras no cerrado aberto e uma queimada com fumaça no horizonte
  (2,7 km a leste e 1,2 km ao norte). A praça ganhou venda, armazém, escola, casas e caixa d'água do Prestes.
- **Obstáculos do serviço** (B7, 12/12):
  - **Ramais da rede elétrica** (`POWER_BRANCHES` em `map-mvp.ts`, desenhados por `world/town.ts` como a
    linha principal): um sai da linha da rodovia e sobe para o norte, entre T1/T2 e o T3 da Kaminski, até a
    bomba ao lado do T2. O outro corre no vão de 50 m entre F1 e F2 do Chapadão, até o galpão a leste.
    Postes de 11 m a cada 70 m, transformador no primeiro poste e duas **bolas laranja** de sinalização no fio do
    meio de cada vão.
  - **Quebra-ventos de eucalipto** (`WINDBREAKS` em `map-mvp.ts`, `world/windbreaks.ts`): fileiras de 20 a 26 m
    a 40–70 m da ponta das lavouras: ao norte do T2, a oeste do T1 e a leste das três do Chapadão. Uma árvore a
    cada 5 m, com tronco claro e copa estreita verde-azulada, numa só malha (cerca de 300 árvores). Entrar na
    copa é batida (`CROWN_REACH` 3,5 m da linha, abaixo da altura da fileira). As curvas da passada automática
    (`pass-pilot`, 30 m) passam por cima.
  - O mapa de papel desenha os ramais e os eucaliptos (EUCALIPTO na legenda), e a Rosália ganhou duas dicas:
    "BOLA LARANJA NO FIO / É REDE: PASSE POR CIMA" e "EUCALIPTO NA PONTA? / SOBE ANTES, NÃO DEPOIS".
  - Medido no T1, ALTA: 1,23 ms por quadro.
- **Colisão:** silos, antena, postes, fios, construções e caminhões são batida, e também a biruta, a casinha do rádio, sua antena, o poste do pátio, as árvores do aeródromo e as fileiras de eucalipto.

## Gerar de novo

O mundo é gerado uma vez e guardado no navegador com a chave `BAKE_VERSION` (hoje `mvp-4`, em
`world/world-store.ts`). **Mudou o gerador** (altura, `spots.ts`, talhões)? Mude `BAKE_VERSION`,
senão o cache mostra o mundo antigo. `?bake=fresh` força gerar de novo sem mudar a chave.

## Pendências (📋)

- Talhões orgânicos: hoje são polígonos de lados retos com ruído de borda; o alvo são curvas de
  verdade e, depois, pintar com o editor do Prestes.
- Árvores: os cartões de longe somem aos 600 m; levar mais longe se o desempenho deixar. Faltam
  props e construções rurais do Prestes nas sedes, muros e porteiras.
- Cercas, e pátios das sedes melhores que retângulos de terra batida.

### Os lotes e os quintais

Como numa cidade pequena do interior de Minas (referência: Claraval): lotes de 12 m de frente, a
casa na frente com recuo pequeno, e atrás dela o quintal murado (`quintal-a` a `quintal-d`: muro,
mangueira, bananeira, varal, horta, galinheiro, puxadinho, caixa-d'água), 12 × 22 m. Nas quadras
fundas vem um segundo quintal atrás do primeiro, e no miolo que ainda sobra, uma mangueira aqui e
ali. Os fundos dos quintais se encostam no meio da quadra; na borda da cidade os lotes rareiam.
Tudo em `world/town-layout.ts` (`lots()`); os quintais entram na malha única da cidade, mas não na
colisão (`TOWN_YARDS`). Um terço das árvores do miolo vira palmeira (juçara ou tucumã, `TOWN_PALMS`),
montadas numa malha só (`palmeiras`) com as peças do kit de árvores.

### Vegetação

As espécies saem do kit do Prestes (`world/tree-kit.ts`), por tipo de terreno (`SPECIES_BY_KIND` em
`world/fields-data.ts`). Cerrado e pasto ganham ipê amarelo florido e ipê branco (o branco é o
amarelo recolorido no carregamento); o pasto tem tucumã, juçara e árvores do cerrado. Cada espécie
tem um tamanho (`SPECIES_SCALE`): buriti 2,1×, palmeiras e ipês 1,5×, as do cerrado 1,15–1,25×.
