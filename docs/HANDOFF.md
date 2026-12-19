# BRasas: passagem para uma nova sessão

Leia este arquivo inteiro antes de mexer em qualquer coisa. Ele substitui todo o contexto de
conversa. Depois dele, leia `AGENTS.md` (regras técnicas) e `docs/README.md` (índice da
documentação).

## Como começar numa conta nova

Abra o Claude Code em `C:\projetos\brasas` e cole:

> Leia docs/HANDOFF.md, AGENTS.md e docs/README.md. Continue a "Fila de trabalho" na ordem,
> seguindo as "Regras do projeto". Antes de cada item, me diga em uma linha o que vai fazer.
> Depois de cada item, faça commit (sem push) e atualize o HANDOFF.md no mesmo commit.

## O jogo em uma frase

BRasas é um jogo cozy de aviação agrícola: mundo 3D low poly, com HUD, menus e cenas em pixel art.
Você é o Juvenal "Brasa", piloto de uns 50 anos, em Santa Brasa do Chapadão (GO), em setembro de
1986. Você paga a dívida com a Dona Dulce, dona da Aero Brasa, consertando o Carcará Seriema 260
velho, contrato por contrato.

O lore completo está no doc "Brasas: lore da época de ouro", e o roteiro do MVP no doc "BRasas:
roteiro da campanha e o que falta". Os dois são docs do Claude do dono (o Clovis). Se não
abrirem na conta nova, o que importa deles está aqui e em `docs/jogo/campanha.md`.

## Regras do projeto (do dono)

- **Idioma:** português e frases curtas. Ele gosta de uma linha de status depois de cada item.
- **Git:**
  - O branch principal é `main` (o antigo `master`, renomeado em 13/12). Em 14/12 o dono pediu um squash para a
    primeira versão: o `main` começa num commit só, e o histórico antigo (com o `mapa-mvp`) ficou em
    `historico-completo`, que não sobe. Trabalhe num branch novo a partir do `main`; o merge no `main` é
    fast-forward e só com o ok do dono.
  - Nunca dar push. Merge só com aprovação dele.
  - Um commit por item, em inglês, no formato `[ADD|CHG|FIX] área: o que mudou`, com corpo
    explicando o porquê e terminado por uma linha `Co-Authored-By:` do assistente.
  - Autor: sempre `git -c user.name=BRasas -c user.email=brasas@local commit ...`, a regra
    combinada com o dono. Os commits antigos com a identidade do Clovis ficam como estão; não reescreva.
- **Fins de linha:** `README.md` (raiz), `apps/spike/src/main.ts`, `game/save-game.ts`, `game/aircraft.ts`,
  `game/photo-novel.ts`, `world/map-mvp.ts` e `world/world-store.ts` são **CRLF**.
  - O `sed -i` do Git Bash e o `open(..., 'w')` do Python em modo texto viram o arquivo inteiro
    para LF.
  - Edite em binário (`open(p,'rb')` ... `.replace(a,b)` ... `open(p,'wb')`) ou reconverta depois.
  - Antes de cada commit, rode `git diff --cached --numstat`. Se aparecer o arquivo inteiro
    trocado, os fins de linha viraram.
- **Pastas que não são deste trabalho:** não tocar em `art-src/` (modelos, outra frente) nem em
  `.claude-visual/`, `.claude-tmp-hud/` e `.obsidian/`. Esses três últimos ficam sem rastrear.
- **Sempre jogável:** cada commit deixa o jogo rodando, com typecheck, testes e build verdes e
  conferido no navegador. O que ficar pela metade vai atrás de uma flag desligada.
- **Tudo local:** nada referencia caminho fora do repositório.
  - O que vier de `C:\projetos\prestes` (só leitura) é copiado para dentro e registrado em
    `docs/REUSE.md` com origem e licença.
  - Sons só com licença CC0, também registrados no `REUSE.md`.
  - **Baixar qualquer arquivo da internet precisa do "sim" explícito do dono.**
- **Nomes reais:** nada de Ipanema, Embraer ou outra marca real em código, texto ou arte. O avião
  é o fictício Carcará Seriema 260.
- **Tom:** cozy e não punitivo. Não há falência nem game over; o pior é virar piada no rádio.
- **Maconha:** só subentendida. Nunca nomeada nem mostrada, e nunca junto do voo.
- **Este arquivo:** a cada item entregue, atualize "Estado atual" (o resumo e as pendências) e "Fila de
  trabalho" no mesmo commit; o detalhe da entrega vai no topo de `docs/historico.md`. Se o limite de tokens estiver perto, pare num ponto jogável, faça commit e atualize o
  HANDOFF antes de qualquer outra coisa.

## Como rodar e conferir

```bash
pnpm install
pnpm dev          # http://localhost:5199
pnpm typecheck
pnpm test         # node:test em apps/spike/test/*.test.ts (189 testes, todos passam)
pnpm build
```

Chaves na URL (todas lidas em `main.ts`):

| Chave | Efeito |
| --- | --- |
| `?aviso=0` | pula o aviso de abertura |
| `?hangar=0` | começa em voo |
| `?titulo=0` | pula a tela de título |
| `?bake=fresh` | regenera o mundo salvo no IndexedDB |
| `?cabine=3d\|2d\|0` | escolhe a cabine (o padrão é `3d`) |
| `?som=0` | desliga o som |
| `?som=proc` | deixa os sons do avião feitos em código |
| `?conservacao=0..3` | escolhe o estágio do avião |
| `?seed=` | muda a semente do mundo |

Outras chaves: `density`, `levels`, `look`, `pixel` e `sacudida`.

**Ganchos de teste** ficam em `window.__brasas`. Os mais usados são `where()`,
`placeOverField()`, `steer()`, `setThrottle()`, `money()`, `campaign()`, `novel()`, `sound()`,
`recordings()`, `layer()`, `papi()`, `pump()` e `bench()`. Veja `docs/tecnico/testes.md`.

**Desempenho:** meça só com `__brasas.pump()` + `__brasas.bench()`, e nunca pelo FPS do painel.
Com a janela escondida, o Chromium entrega o rAF a ~1 Hz. Recoloque o avião com `placeOverField`
antes de cada bench: medidas seguidas sem recolocar inflam para 9 a 11 ms. Hoje um frame custa
~1,0 ms.

**Capturas sem janela:** abra o Chromium por CDP, com um script que recebe `{send, ev, shot, sleep}`.
Para começar em voo, use `?aviso=0&hangar=0`. Na sessão anterior esse script ficava no scratchpad,
fora do repo, e precisa ser refeito.

## Decisões que já valem

- **Mundo:**
  - Norte = +Z, leste = −X; `km(leste, norte)` dá `x = −leste·1000`, `z = norte·1000`.
  - O mundo tem 8 km; o avião voa no terço central.
  - O mapa do MVP (`world/map-mvp.ts`) tem 4 fazendas, a cidade, o rio, as estradas e a pista
    da Aero Brasa. A pista vai de x=450 (cabeceira 09) a x=−200 (cabeceira 27), em z=−1400.
  - O hangar fica em (500, −1420), e o quadrado amarelo do pátio em (476, −1420).
- **Geração:** o mundo é gerado pela semente uma vez, nos workers, e guardado no IndexedDB.
  Mudou altura, `spots.ts`, talhões, estradas ou o mapa? Suba o `BAKE_VERSION` em
  `world/world-store.ts`. Hoje ele está em `mvp-9`.
- **Avião:**
  - Estágios de conservação de 0 (detonado) a 3 (zero), em `game/conservation.ts`.
  - Nos baixos há instrumentos quebrados, tremor e tosse.
  - O tanque cresce com os consertos: 26, 31, 36 e 40 s de barra aberta.
- **Pulverização:**
  - A altura ideal vai de 3 a 7 m (`IDEAL_LOW` e `IDEAL_HIGH` em `game/drift.ts`), com uma
    faixa de 19 m.
  - Uma única conta de deriva serve para a fumaça, a névoa, a cobertura e a pontuação.
  - Há avisos de MUITO ALTO e MUITO BAIXO e uma régua de altura ao lado da mira.
- **Pouso:**
  - O toque bom rola, o duro quica e o muito duro é acidente.
  - Fora da pista dá avaria e reboque.
  - Um acidente ou sair do mapa reseta o dia a partir do autosave da manhã.
  - Para encher, é F no caminhão-pipa.
  - Depois do pouso vem o carimbo; taxia-se até o quadrado amarelo, que abre o hangar.
- **Dia:**
  - Vai das 6:00 às 16:20 (620 min de jogo) em 72 min reais.
  - No ar às 16:20, sai fumacinha da cabine (o gag); às 16:30 o avião pousa sozinho, com R$ 180 de reparo.
  - A pausa é F2, Pause ou o botão. A prancheta aberta também para o tempo; `M` segurado é só uma
    olhada no mapa, com o tempo correndo.
- **Dinheiro (`game/economy.ts`):**
  - Começa com R$ 400 e uma dívida de R$ 18.000 com a Dulce.
  - As reformas custam R$ 2.500, 3.800 e 5.200.
- **Campanha:**
  - 4 capítulos e 10 telas de fotonovela, como dados em `game/story.ts`, com testes.
  - O Juvenal é o jogador.
  - A Dona Rosália é a voz do rádio (dona da pensão e da rádio AM); a Dulce fala da empresa.
- **Elenco:**
  - Seu Ozias, mecânico; Bilé, do ferro-velho;
  - Doutor Haroldo, agrônomo, e Cida, secretária, ambos da cooperativa;
  - os Kaminski, clientes;
  - Tião e Neném, bandeirinhas;
  - Capitão Vidal, o rival;
  - o dono do bar.
- **Cabine:** a padrão é a 3D low poly, com painel clicável; o painel 2D aparece na câmera externa.
- **Fala:** um murmúrio sem sentido, no estilo animalese (`game/murmur.ts`), com timbre por
  personagem. Nunca haverá voz gravada.
- **Som:**
  - Ambiente, bichos e papel são gravações Freesound CC0 vindas do Prestes.
  - O motor tem a voz C · GRAVADO: loops de duas gravações em `public/audio/sfx/` (`engine-idle.ogg`,
    `engine-flight.ogg`), com o boxer em código por cima; as vozes A e B são só código.
  - Vento, barra, estática, buzina, batida, toque e clique ainda são feitos em código. O código troca
    cada um por uma gravação em `public/audio/sfx/*.ogg` quando ela existir (7 sons esperam o download).
- **Arte 2D:**
  - Os originais ficam em `apps/spike/art-hud/`, os scripts em `scripts/hud-*.py` e as saídas
    em `apps/spike/public/hud/`.
  - `scripts/hud_clean.py` limpa os pixels soltos.
  - Nos gabaritos, magenta = transparente e ciano = área de texto ou clique.
  - A escala de HUD é inteira e contada em pixels da tela (DPR), não em CSS. Prancheta e
    fotonovela já seguem essa regra.
- **Árvores (dono, 16/12):** todas no estilo do kit do Prestes; nada de árvore-bola da cidade. A árvore de verdade vai até
  450 m (MÉDIA) e 585 m (ALTA); o vulto de 20 triângulos só no fim. BAIXA fica em 105 m. Árvore com colisão (aeroporto,
  pomares) nunca no caminho de talhão nem na reta da pista; os eucaliptos dos quebra-ventos são obstáculo de propósito.
- **Sombra do avião:** fica no chão quando ele está parado e sobe só até o topo da lavoura. Some
  aos 70 m de altura.

## Referências locais

Uma conta nova do Claude **não vê** o projeto do Claude, os documentos nem os artifacts. A fonte
da verdade é este repositório e este HANDOFF. Nada lá precisa de internet. Arrumado em 16/12.

| Pasta | O que tem |
| --- | --- |
| `docs/arte/referencia/` | o que se anexa no GPT: folhas de expressões e bocas de cada pessoa, o Seriema (4 fases e no hangar), a paleta de 48 cores e **todos** os gabaritos, com os scripts que os refazem (`LEIA-ME.md`) |
| `docs/arte/geracao/` | os pedidos de arte (`GERAR-TUDO.md`, `GERAR-EVENTOS.md`); fora do git: `geradas/` (a arte do dono, ~360 MB, só neste PC), `prompts/` (prompts GPT e Suno), `voz/` (gravações de referência das vozes) e `teste-paleta/` |
| `docs/jogo/lore-epoca-de-ouro.md` | o lore (**não editar**) |
| `docs/jogo/roteiro-campanha.md` | o roteiro da campanha de 12/12 |
| `para-marcel/` | o pacote das vinhetas para o Marcel (fora do git) |

- O que era `referencias/` (pedidos de arte do começo, pranchas, prints antigos) saiu em 16/12; está na
  etiqueta `arquivo/historico-completo` e no GitHub (0.1.0/0.2.0). `para-gerar-eventos/` virou
  `docs/arte/geracao/prompts/` e `voz/`.
- O `aircraft-ag.glb` já está em `apps/spike/public/models/`.
- As imagens geradas pelo dono (`docs/arte/geracao/geradas/`) **continuam fora do git**,
  só neste PC. Trocar de conta do Claude não as apaga; trocar de PC, sim: copie a pasta.

## Onde estão as coisas

| Sistema | Arquivo | O que faz |
| --- | --- | --- |
| Entrada | `apps/spike/src/main.ts` | cena, laço, ganchos `__brasas`, liga todos os sistemas (CRLF, ~2.700 linhas) |
| Voo | `game/aircraft.ts`, `game/flight-physics.ts` | física arcade e Mouse Aim |
| Chão | `game/ground.ts` | taxi, freio, excursão de pista |
| Instrutor | `game/instructor.ts`, `game/strip-pilot.ts`, `game/pass-pilot.ts` | piloto automático dos testes e das demonstrações |
| Assistência | `game/assist-path.ts`, `world/assist-trail.ts` | o caminho no ar do MENU > CONTROLES > ASSISTÊNCIA |
| Dificuldade | `game/drift.ts` (`BANDS`, `setDifficultyBand`), `game/settings.ts` | PIÁ (arcos, verde 5-10 m) ou PILOTO (verde 3-7 m, arcos sem mão) |
| Pulverização | `game/drift.ts`, `game/spray-effects.ts`, `world/spray.ts` | deriva, cobertura, névoa |
| Avião | `game/conservation.ts`, `game/aircraft-model.ts`, `game/aircraft-wear.ts`, `game/aircraft-shadow.ts` | estágios, modelo, desgaste, sombra |
| Dia | `game/day.ts`, `game/campaign.ts`, `game/save-game.ts` | relógio, calendário, saves |
| Novidades | `CHANGELOG.md`, `CHANGELOG.en.md`, `game/changelog.ts`, `game/version-notes.ts` | a cartinha de cada versão, aberta pelo envelope do título |
| Dinheiro | `game/economy.ts` | caixa, dívida, fiado, reformas |
| Campanha | `game/story.ts`, `game/photo-novel.ts`, `game/portraits.ts` | roteiro, fotonovela, retratos e bocas |
| HUD | `game/hud.ts`, `game/cockpit.ts`, `game/height-ruler.ts`, `game/landing-card.ts`, `game/pause.ts` | painel 2D, rádio, régua, carimbo, pausa |
| Prancheta | `game/clipboard.ts`, `game/paper-map.ts` | O.S., mapa, piloto, menu |
| Hangar e título | `game/hangar.ts`, `game/title.ts` | telas em pixel art |
| Cabine | `game/cabin3d.ts`, `game/cabin.ts` | cabine 3D e a 2D antiga |
| Som | `game/audio.ts`, `game/murmur.ts` | WebAudio, gravações, murmúrio |
| Mapa | `world/map-mvp.ts` | fazendas, talhões, rio, estradas, pista (CRLF) |
| Geração | `world/height.ts`, `world/spots.ts`, `world/fields-data.ts`, `world/terrain-data.ts`, `world/kinds.ts` | **puros**: rodam no worker e nos testes |
| Cache do mundo | `world/world-store.ts`, `world/bake.worker.ts` | IndexedDB, `BAKE_VERSION` (CRLF) |
| Cidade | `tools/blender-cidade/cidade.py` (gera `public/models/cidade.glb`: `blender -b -P tools/blender-cidade/cidade.py`), `world/town-layout.ts` (onde fica cada peça, puro), `world/town.ts` (posto, antena, linha de energia), `world/farms.ts`, `world/buildings.ts` | cidade, sedes, kits glTF do Prestes; veja `docs/mundo/mapa.md` |
| Infraestrutura | `world/airport.ts`, `world/bridges.ts`, `world/roads.ts` | pista pintada, rampa de luzes, biruta, pontes, estradas |
| Vegetação | `world/vegetation-streamer.ts`, `world/plants.ts`, `world/tree-kit.ts`, `world/kit-trees.ts`, `world/eucalipto.ts` | streaming de plantas e árvores (`CROP_*`, `TREE_*`); árvores soltas do kit (cidade, quintais, pomares, aeroporto) e o eucalipto dos quebra-ventos |
| Kernel | `packages/kernel` | RNG, hash e ruído; puro |

- **Documentação:**
  - `docs/README.md`, o índice;
  - `docs/jogo/`, um arquivo por sistema;
  - `docs/mundo/mapa.md`;
  - `docs/tecnico/`;
  - `docs/arte/pipeline.md`;
  - `docs/decisoes.md`, as decisões com data;
  - `docs/REUSE.md`, a origem e a licença de tudo o que veio de fora.
- **Pedidos de arte:** `docs/arte/geracao/GERAR-TUDO.md` tem 38 blocos. Os gabaritos estão em
  `gabaritos/`, e o que o dono gerou está em `geradas/` (fora do git). A `prancha 01` é
  `geradas/prancha 01.png` (a mesma que estava em Downloads).
- **Assets:**
  - áudio em `apps/spike/public/audio/` (`beds/`, `oneshots/` e `sfx/`, ainda vazio);
  - modelos em `apps/spike/public/models/`;
  - HUD em `apps/spike/public/hud/`.

## Armadilhas conhecidas

- **CRLF:** veja as Regras. Já virou `main.ts`, `map-mvp.ts`, `world-store.ts` e o `README.md`.
- **DPR:** com zoom de 125% no Windows, `devicePixelRatio` = 1,25. Escala em CSS dá pixel borrado.
  Conte em pixels da tela, como `clipboard.ts` e `photo-novel.ts` fazem (`layout()`).
- **`BAKE_VERSION`:** se esquecer de subir, o cache mostra o mundo antigo.
- **Downloads:** o classificador do Claude Code bloqueia o download do Freesound até o dono
  aprovar no PC. O script e a lista dos 7 sons que faltam estão em `docs/historico.md` ("Download pendente").
- **Node e `height.ts`:** o Node não importa `height.ts`, porque o kernel importa sem extensão. No
  navegador funciona: `await import('/src/world/map-mvp.ts')`.
- **Sombra das nuvens:** material novo com `onBeforeCompile` próprio precisa chamar `cloudShadow(shader,
  material)` (`world/clouds.ts`), senão fica sem a sombra das nuvens. Poças: `puddles(shader)` e `brasasPuddle`. Cena fora do mundo: `noCloudShadow(raiz)`.
- **Sombra e talhões:** a sombra lê `fieldMap.kinds` para saber a altura da lavoura
  (`CROP_TOPS` em `main.ts`).

## Direção de arte

"Deve tudo parecer um diorama" (o dono, 12/12). Vale para tudo que vier:
- formas de maquete: volumes simples, telhados grossos com beiral marcado, árvores como bolas de
  copa em tronco curto, props um pouco grandes para lerem de cima;
- cores saturadas e quentes, poucos tons por material, chão em retalhos nítidos, sem ruído;
- luz de sol quente de lado e uma sombra de contato barata no pé de cada objeto (na cidade é um
  retângulo `sombra` na peça do Blender);
- o tilt-shift já existe: EFEITO MAQUETE no MENU, só na ALTA. A borda do mundo como base de diorama
  foi descartada pelo dono: o terreno segue e some na névoa.
- telas em pixel de verdade (dono, 16/12, "rasterizar tudo"): toda tela feita da arte gerada (fotonovela,
  cartas, eventos, hangar, vila, peças, bar, coop, casa, gente, aviões, lugares, folhas) usa UMA paleta só,
  `apps/spike/art-hud/paleta-telas.txt` (os tons da prancheta e mais 56, escolhidos por `scripts/hud_paleta.py`
  sobre as telas e dois prints do 3D, para o mundo caber nela),
  e perde os pixels soltos. Arte nova: rodar hud-geradas.py/hud-hangar.py, que já usam a paleta; só rode
  hud_paleta.py de novo se entrar arte de cor muito diferente (aí todas as telas mudam um pouco).

## Fila de trabalho (em ordem)

### A. Consertos achados no teste completo de 12/12 (fazer primeiro)

O teste completo está em `docs/historico.md` ("Teste completo da jogabilidade"). Ordem sugerida:

1. ~~**Os contratos não avançam.**~~ **Feito.** `campaign.done` guarda os contratos concluídos na
   rodada (vai no save). Ao entrar no hangar, o contrato pronto dá lugar ao próximo da lista
   (`nextContract`); com todos prontos, começa uma rodada nova. No quadro, um papel escolhe aquela O.S.
   (fora do teste e se não estiver pronta) e o quadro marca EM ANDAMENTO, CONCLUÍDO ou NA FILA.
2. ~~**Contrato pago duas vezes e um dia pulado.**~~ **Feito.** Um contrato que já está em
   `campaign.done` não é concluído de novo quando um acidente ou um save devolve a cobertura de 90%:
   não paga nem mexe no dia. Conferido no navegador: save com o T1 a 90% carregado, nada pago de novo.
3. ~~**O dia muda no meio do voo.**~~ **Feito**, com a decisão do dono: veja `docs/jogo/dia.md` e
   `docs/decisoes.md`. O dia só vira no recibo; contrato pronto do meio-dia em diante encerra o dia
   no hangar, depois do pouso. O save automático do dia agora guarda a hora.
4. ~~**Sem save automático entre sessões.**~~ **Feito.** O jogo se salva sozinho a cada manhã e ao
   começar um jogo novo (`brasas.auto`); CONTINUAR carrega o mais novo entre esse e as 3 polaroides.
5. ~~**Telas dos lugares não fecham clicando fora.**~~ **Feito.** Um clique na faixa escura em volta da
   cena e o `Esc` fecham a tela do lugar (`Hangar.dismissSheet`); com nenhuma aberta, o `Esc` segue
   abrindo a prancheta.
6. ~~**A régua de altura aparece por cima da prancheta aberta.**~~ **Feito.** Com a prancheta parada
   o mundo não atualiza, e nada escondia a régua; agora o quadro a esconde (`HeightRuler.hide`), e ela
   também some na olhada do mapa (`M`).
7. ~~**`wrapAngle` (`game/instructor.ts`) trava a página com `Infinity`.**~~ **Feito.** `wrapAngle` e o
   rumo da fita da bússola (`cockpit.ts`) usam módulo, e a linha em pixel (`pixel-draw.ts`) ignora ponta
   NaN; os três laços travavam a página com um ângulo inválido. Com o vento errado de antes
   (`touchTest({ wind: 8 })`), a página agora não trava: dá acidente e volta à manhã. Teste novo.
8. Pequenos. **Feitos:** as teclas 1 a 5 só trocam o contrato com o painel de depuração (`H`) aberto;
   o relógio não anda mais na tela de título. **Não eram defeito:** JANTAR abre um bilhete com botão (o
   teste não clicou). **Ficam para o dono decidir:** DORMIR às 06:09 encerra o dia na hora (pular o dia
   é permitido?); o texto do rádio no painel corta na direita numa janela de 1024 px, e as telas do
   hangar ficam em 1× (texto miúdo) em janelas menores que 1280 px. Uma vez, carregar o slot logo depois
   de GUARDAR manteve o dia novo; não se repetiu.
9. ~~**A pista de taxiar está com o desenho errado.**~~ **Feito** (`world/airport.ts`). O desenho da
   pista ficou; o que estava errado era a linha amarela. A saída da pista começava antes da pista de
   taxiar e passava pela grama, e um trecho da linha sumia debaixo do terreno. Agora a saída sai do eixo
   da pista e cai dentro da pista de taxiar, e a pintura do chão fica 15 cm acima do terreno.
10. **O piloto de teste não voa o arroz do Beira-Rio:** `sprayRun({ field: 'beirario/arroz' })` bateu 36
    vezes em 30 min e cobriu 2,5%. **Causa achada:** a ponta norte do talhão (z ≈ 1100) encosta numa
    encosta de 45° que sobe 70 m em 90 m; toda curva da ponta norte entra na encosta. E a sede da
    fazenda (caixa-d'água de 10 m) fica no meio da faixa 16. **Feito:** o `PassPilot` olha o chão à
    frente no rumo (não só na linha) e sobe cedo; no `sprayRun` ele desvia por cima das construções; o
    `crashLog` diz o motivo. As batidas caíram de 36 para 4, mas a cobertura não sobe: as curvas sobre a
    encosta ficam enormes e ele volta alto demais para pulverizar. **Falta o dono decidir:** afastar o
    talhão da encosta (ou suavizar o terreno ali). Um jogador tem o mesmo problema. **Decidido: afastar.**
    O polígono em `world/map-mvp.ts` agora vai de −0,2 a 0,48 km ao norte: 500 m até a encosta.
    `BAKE_VERSION` foi para `mvp-10`. O `PassPilot` encurta a curva (de 520 m até 160 m) quando o chão
    depois da ponta sobe mais de 15 m, e só olha o chão no rumo fora das passadas (nas passadas isso o
    deixava alto e o T1 caía para 11%). Medido: arroz com 0 batidas e 20% em 40 min (antes, 36 batidas e
    2,5%); o talhão é grande (27 faixas) e as curvas do piloto são largas. T1 igual a antes: 90% em 10 min.
    De quebra: a caixa de colisão das pontes usava a altura do tabuleiro no mundo como se fosse altura
    sobre o chão (`world/bridges.ts`); corrigido.
11. ~~**Segunda folha do aviso de abertura.**~~ **Feito** (`authorNote` em `game/story.ts`). O texto do
    dono, assinado GITHUB @PARZEWSKI, sem o "(É BRINCADEIRA)". GPT e Claude são exceção à regra das
    marcas reais, só nos créditos. A folha comporta 12 linhas, então "DE MIM SAÍRAM AS IDEIAS E HORAS E
    HORAS / DE TESTE E DE CONSERTO" virou uma linha só: "DE MIM, AS IDEIAS E HORAS E HORAS DE CONSERTO."
12. ~~**Gag das 16:20.**~~ **Feito** (exceção aprovada pelo dono à regra "nunca junto do voo"; continua
    sem nome nem imagem). Veja `docs/jogo/dia.md`. Às 16:20 no ar: fumacinha da cabine e a Rosália no
    rádio; às 16:30, o avião pousa sozinho, arranhado, R$ 180.

### B. Pedidos do dono de 12/12 ainda não feitos, nesta ordem:

1. ~~**Dois instrumentos no painel, no lugar das guias do meio da tela**~~ **Feito** (veja `docs/jogo/hud.md`;
   o radioaltímetro ocupa o lugar do altímetro). O pedido era:
   - radioaltímetro de aplicação: 0 a 30 m, arco verde de 3 a 7 m, amarelo em volta, vermelho abaixo de
     2 m, lâmpada verde quando a altura está certa e a barra ligada;
   - barra de luz de faixa (como as lightbars de GPS): LEDs no topo do painel com o desvio da próxima
     faixa, centro verde, lados âmbar e vermelho, e "faixa N/total";
   - as guias antigas ficam como opção do MENU "Guias na tela", desligada; registrar em `docs/decisoes.md`.
2. ~~**Pulverização mais legível:**~~ **Feito** (veja `docs/jogo/pulverizacao.md`). névoa mais fraca que dura 60–90 s e se desfaz com a deriva; o chão já
   aplicado mais escuro/úmido até o fim do dia (o shader do terreno já escurece pelo `uSpray`: reforçar).
3. ~~**Aviãozinho na prancheta recolhida:**~~ **Feito.** O croqui do canto mostra o mesmo avião pixel do
   mapa (`planeTop` e `compassStep` em `game/pixel-draw.ts`), girando com o rumo em 16 passos. Fora do
   croqui ele fica preso na borda, meio apagado, com o nariz ainda no rumo certo.
4. ~~**Volume das vozes no MENU**~~ **Feito**: VOLUME DAS VOZES no MENU. A fala virou uma língua inventada, com
   rádio e chiado (`docs/jogo/som.md`). O pedido era:
   **Vozes mais presentes** (pedido do dono, 12/12, vai junto deste item): o murmúrio (`game/murmur.ts`)
   hoje são bipes sintetizados, discretos. O dono quer algo como uma fala inventada à moda de jogos de
   simulação de vida ou de gerência de cemitério: sílabas de verdade, sem palavras, com o jeito de cada
   personagem. No rádio, com chiado e o filtro AM. Caminho provável: gravar ou sintetizar um banco de
   sílabas por voz (CC0 ou feito aqui) e tocar picado no ritmo do texto; subir o volume delas e dar o
   controle próprio no MENU.
5. ~~**Diorama, o resto:**~~ **Feito.** O tilt-shift é o EFEITO MAQUETE do MENU (ligado, só na ALTA;
   veja `docs/jogo/hud.md`). A borda do mundo como base de maquete foi **descartada** pelo dono: o
   terreno segue e some na névoa. O rascunho fica no `git stash` ("wip diorama edge"), sem uso.
6. ~~**Motor:**~~ **Feito.** O dono baixou as duas gravações (437757 e 444940); viraram loops em
   `public/audio/sfx/` e a voz C · GRAVADO do MENU (boxer na metade por cima delas; `docs/jogo/som.md`).
   Os outros 7 sons da tabela de "Download pendente" seguem esperando.
7. ~~**Obstáculos, vento visível, clima**~~ **Feito** (12/12): ramais da rede e eucaliptos (`d7bfff4`),
   bandeirinhas com a barra de luz só no capítulo 4 (`16bf560`), vento visível e o clima da outra thread. O pedido era:
   No clima: a névoa da pulverização pode se desfazer mais rápido com tempo quente, seco ou de vento
   (pedido do dono, 12/12; hoje é fixa em 60–90 s, `MIST_LIFE` em `game/spray-effects.ts`).
   **Barra de luz no capítulo 4** (decisão do dono, 12/12): o jogo é antes do GPS; a barra de luz deve
   aparecer só quando o GPS chega (cap. 4). Antes disso, as bandeirinhas (Tião e Neném, do roteiro)
   guiam as faixas; fazer as bandeirinhas primeiro.
   **Vento visível: feito** (rajadas claras correndo nas lavouras e no pasto, `docs/jogo/voo.md`).
   **Clima (aprovado pelo dono, 12/12):** o tempo muda ao longo do dia, com um tipo de dia sorteado por cima (mais ventoso, mais abafado). Manhã fresca e úmida: neblina baixa nas grotas e névoa da pulverização mais longa (~90 s); é o melhor horário. Meio-dia quente e seco: a névoa some mais rápido (~30 s), a deriva aumenta um pouco, as térmicas dão solavancos e o horizonte treme. À tarde aparecem pancadas: nuvens que andam com o vento, com a sombra correndo nas lavouras e uma cortina de chuva até o chão, que o jogador contorna ou espera passar. Dentro da chuva: gotas no para-brisa escorrendo com a velocidade, visibilidade menor, som de chuva na lata e um leve sacolejo. Pulverizar na chuva rende menos, mas o que já estava aplicado não se perde, e a Rosália avisa. O clima atrapalha sem castigar: no máximo a cobertura fica mais fraca, gasta mais calda ou se perde tempo; nunca falha um contrato nem dá multa. O jogador lê o tempo pelo mundo (boletim da Rosália, termômetro e higrômetro no hangar, biruta, céu), sem HUD. Nuvens em altura de maquete (decisão do dono, 12/12): base a uns 300–400 m, para passar entre elas no traslado, com fiapos na asa. Luz: a sombra de cada nuvem corre pelo chão e escurece o avião ao passar; nuvens claras do lado do sol e douradas no fim da tarde; raios de sol só na ALTA. A névoa de distância (`FogExp2`) muda de cor e densidade com a hora. Sem sombra própria de árvores e casas (decisão do dono, 12/12): o chão escurece só pelas sombras das nuvens. Estações (seca e águas) ficam para depois.
   **Calendário comprimido (aprovado pelo dono, 12/12):** cada dia jogado é um dia de serviço daquela semana, e o calendário do hangar pula uma semana. A safra (set→abr) vira uns 30 a 35 dias jogados, e a progressão fica mais lenta (reequilibrar preços para a campanha durar uma safra). As lavouras seguem a época: terra vermelha e dessecação (set–out), plantio da soja e do arroz e chegada das águas (out–dez), lavoura fechada com lagarta e percevejo e pancadas toda tarde (dez–fev), soja amarela e colheita (mar–abr), e uma entressafra curta de seca, com pasto, cana e conserto. Mexe nas cores do terreno por estágio, nos contratos por época e na chuva por mês. Licença poética: ciclos encurtados e nenhuma praga anacrônica (a ferrugem asiática é de 2001). O sol e o clima acompanham a época (pedido do dono, 12/12): o sol a ~15° S, quase a pino ao meio-dia em nov–jan e mais ao norte e baixo na seca; o céu, a névoa e a chance de pancada seguem o mês. Sem muitos dias iguais: o tipo de dia sai de uma semente da data, nunca repete o mesmo dia seguido, e há dias marcantes da época (fumaça de queimada em setembro, a primeira chuva, veranico em janeiro, friagem na seca). Os dias sem voo **entraram** (dono, 12/12): veja `docs/jogo/dia.md`.
8. **Telas de evento com arte** (1 a 3 já ligadas): quando o dono gerar as imagens de `docs/arte/geracao/GERAR-EVENTOS.md`
   (pouso fora, reboque, avaria, fim do dia no hangar e em casa, pousou sozinho, bateu, perdido, folha do
   aviso), ligar no jogo: `hud-geradas.py` reduz para `public/hud/eventos/`, o `Panel` ganha um campo de
   arte, e as telas pretas (`lostScreen`) viram quadros da fotonovela com o texto na caixa de conversa.
9. ~~**Asfalto e trânsito**~~ **Feito** (veja `docs/mundo/mapa.md`). O pedido era: anos 80/90 já tinham asfalto
   na rodovia e na rua principal da cidade. A rua principal fica da largura da rodovia, as duas
   asfaltadas, com faixas pintadas e placas (se não pesar). Se ficar barato, trânsito ocasional bem
   low poly pela estrada principal: carros tipo fusca, ônibus e caminhões velhos (sem marcas reais).
   Ruas de bairro, vicinais e acessos de fazenda continuam de terra vermelha.
10. ~~**Placa de vídeo no notebook**~~ **Feito** (MENU > PLACA DE VÍDEO > AJUDA; `docs/jogo/hud.md`). O pedido era (12/12): em notebook com vídeo integrado e GeForce,
   usar a GeForce. O jogo já pede `powerPreference: 'high-performance'` ao criar o WebGL (`main.ts`); o
   navegador e o Windows decidem se atendem. Falta: um botão AJUDA no MENU para quem tem o jogo lento,
   mostrando qual placa está em uso (`WEBGL_debug_renderer_info`) e explicando como forçar a GeForce
   (Windows: Configurações > Sistema > Tela > Gráficos > navegador em "Alto desempenho"; painel da NVIDIA)
   e conferir em `chrome://gpu`. Esperando a thread do clima liberar o repositório.

## Esperando o dono

- Aprovar no PC o download dos 7 sons do Freesound que faltam.
- Gerar no GPT as telas que faltam: 4 a 8, 10 a 13 e 15 a 18, a folha da previsão (14) e, opcional, a folha
  do aviso (9). A tabela no topo do `docs/arte/geracao/GERAR-EVENTOS.md` diz o que está pronto (gabaritos
  `gabarito-evento-1920x1080.png` e `folha-aviso-gabarito-1920x1080.png`). O que ele anexa está em
  `docs/arte/referencia/` (gabaritos, retratos, avião).
- Aprovar o segredo da Dulce (`docs/jogo/dulce.md`), já nas cartas e na tela 10.
- Gerar o lote da campanha longa até 18/12 (`docs/arte/geracao/prompts/LOTE-18-12.md`, fora do git, cópia na pasta do projeto `lote-sexta/`): 12 telas de fotonovela (tela-11 a 22), 4 retratos de clientes, 6 lugares, 3 folhas de ícones (gabarito `icones-16`), Anu e Tuiuiú em 4 fases, 2 músicas do Suno, 8 sons do Freesound, 4 vozes de referência e as 83 falas do rádio uma a uma (`LOTE-18-12-FALAS.md`/`.csv`, pelo id, para `--importar`).
- Jogar para medir o equilíbrio do dinheiro.
- Ouvir o boxer novo (o estouro com a fumaça, o murmúrio mais alto) e conferir a caixa de conversa.

## Estado atual

<!-- ATUALIZAR A CADA ENTREGA: as cinco linhas e as pendências. O detalhe de cada entrega vai em docs/historico.md. -->

**Atualizado em 2026-12-14: verificação completa da primeira versão (pedido do dono: "jogue tudo e me fale se é
viável... a campanha é jogada de ponta a ponta? o dinheiro está balanceado?").** O parecer, com a lista de todas as
telas conferidas e o veredito (viável), está em `docs/PARECER-0.1.0.md`.

- **Branch:** `main` é **um commit só** (squash pedido pelo dono em 14/12), com o mesmo conteúdo do `mapa-mvp`. O
  histórico inteiro ficou em `historico-completo` (local, não sobe). Daqui em diante, trabalhar no `main`.
  **Subido em 13/12 à tarde** (o dono mandou): `main` (fcc5db7) em https://github.com/gamestudio42/brasas, público.
  Só o `main`; os branches antigos ficam locais. CI verde; o deploy do Pages espera o dono ligar Settings > Pages >
  Source: GitHub Actions e rodar de novo o "Deploy to GitHub Pages".
- **Último commit:** `[ADD] BRasas 0.1.0-alpha: the first public version` (o único do `main`).
- **Testes:** 189 passam; typecheck e build de publicação (`BASE_PATH=/brasas/`) verdes num clone limpo.
- **Jogo:** versão 0.1.0-alpha. Passos para publicar no fim do parecer e em `docs/PUBLICAR.md`.
- **Trailer do Instagram (13/12, fora do git, não commitado):** `docs/arte/geracao/geradas/trailer/brasas-trailer-instagram.mp4`,
  1080x1920, 76 s, -14 LUFS (2ª versão: voo alto, chuva e queimada; sem o fim indo reto nos eucaliptos). Piada: classificado de jornal "AERO BRASA PRECISA DE PILOTOS!" (`classificado.png`, GPT),
  locução do ElevenLabs (`locucao.mp3`, cortada em `ferramentas/voz/`), música `manha-a` (Suno, post sem fins
  comerciais), vinheta GS42 no começo e cartão GS42 no fim (como os trailers do Prestes). Para refazer:
  `ferramentas/` tem a captura por CDP com relógio virtual (`cdp.mjs`, `vclock.js`, `cap2d.mjs`, `cap3d.mjs`; `pnpm dev`
  rodando) e a montagem (`build.py`, ffmpeg do Kdenlive). O disco C: estava cheio: a captura grava direto em mp4.
- **Correções da 0.3.0 depois do QA (18/12, branch `correcoes-0.3.0`, local, sem push):** 14 commits sobre o 4fe3398, um por item do relatório `qa-0.3.0/RELATORIO.md` (fora do git), e o reteste com prints em `qa-0.3.0/reteste/`. As notícias da manhã viram um bilhete BOM DIA no hangar; `BAKE_VERSION` mvp-14; a Boa Esperança tem serviço em setembro e paga 60% em todos os papéis; o farol e o FÔLEGO não somam (vale o mais tarde) e os avisos dizem a hora certa; a prateleira vende a peça nova por cima da usada e pede dois cliques; versão 0.3.0-alpha com a cartinha. Os cenários de teste tocam as telas da manhã e o piloto de teste não bate mais no fio dos Kaminski. Depois o dono decidiu os três itens de design (19/12): o tanque seco apaga o motor e zera a potência (plana até o chão), fechar o dia no hangar sem jantar também é noite com fome, e o sol nasce atrás dos morros às 6:00, está baixo às 16:00, se põe perto das 16:40 e às 18:00 é noite (`solarMinute()` em `world/daylight.ts`; prints em `qa-0.3.0/ceu/`). Detalhe em `docs/historico.md`. Merge e push esperam o dono.
- **Rosália regravada (16/12):** 22 falas do rádio na voz nova que o dono gerou no AI Studio (6 a 28 do lote, menos a
  9, sem créditos), com "POTÊNCIA TOTAL" e "DURANTE A CORRIDA" no tutorial. Subido junto com a barra ENCHENDO e a
  arrumação das pastas. Detalhe em `docs/historico.md`. Falta gravar: a 9 e da 29 em diante (Dulce 1 a 5 também).
- **Pastas arrumadas (16/12, dono: "nossas pastas estão uma bagunça"):** sem mexer no `main` (a barra do galpão
  segue para a próxima leva). Git: saíram os `.git/stale-*` (~600 MB, cada bundle conferido antes) e os branches
  que já estavam no GitHub; os que tinham commits fora dele viraram etiquetas `arquivo/historico-completo`,
  `arquivo/luz-ceu`, `arquivo/voo-instrutor`, `arquivo/dificuldade-titulo` e `arquivo/stash-diorama-edge`.
  Ficam `main` e `paleta-ao-vivo`. Pastas: `referencias/` saiu (o lore e o roteiro foram para `docs/jogo/`);
  todos os gabaritos foram para `docs/arte/referencia/gabaritos/`, com retratos, avião e paleta ao lado e três
  novos para a campanha longa (`lugar-novo`, `icones-16`, `aviao-hangar`); `para-gerar-eventos/` virou
  `docs/arte/geracao/prompts/`, `voz/` e `teste-paleta/` (fora do git; scripts de voz e docs apontam para lá);
  `para-marcel/` entrou no `.gitignore`; saíram `apps/spike/dist`, `.claude-tmp-hud` e `.claude-visual`. As
  fichas antigas do Juvenal de boné e da Dulce saíram do repo e do `scripts/hud-personagens.py` (o jogo já usava
  as folhas novas).
- **Sem desenho feio na troca de tela (16/12, dono: "as vezes ao mudar de tela aparece um outro desenho feio por
  tras"):** enquanto a arte carregava, a fotonovela, o hangar e as folhas dos lugares mostravam o rascunho em código.
  Agora fica o escuro até a arte chegar (a foto da tela escura também); o rascunho só aparece se a arte faltar ou com `?hud=codigo`. Detalhe em
  `docs/historico.md`. A barra ENCHENDO do hangar também não passa mais da borda direita. Sem commit no remoto.
- **Conserto da trava depois do teste (14/12):** `317e7ea`, no `main` e **publicado** (o dono mandou,
  14/12; o repositório local agora tem o remoto `origin`). A fala da fotonovela lançava erro com o som recém ligado e
  travava a cena (detalhe no topo de `docs/historico.md`). Para destravar um navegador: `?limpar=1`.
- **Main local de 15/12 (o dono mandou juntar tudo):** `main` = `novidades` + `idioma` + `voz` + `assistencia`, num
  merge só (os quatro branches abaixo ficam como estão). **Não subido**: push só quando o dono mandar. Tradução da
  assistência: `ASSIST: PATH IN THE AIR` e o passo dos arcos `FLY THROUGH TWO ARCHES / THEN LET GO OF THE MOUSE.`; a
  fala dos arcos já tem voz em português. Versão no `package.json`: 0.2.0-alpha (a cartinha já conta tudo isso).
- **Dubladores na confissão do autor (15/12, pedido do dono):** a segunda folha do aviso de entrada
  (`authorNote` em `game/story.ts`) agora sonha com "DEVS, ILUSTRADORES E DUBLADORES" (em inglês, "VOICE ACTORS").
- **Cartinha de novidades (15/12, pedido do dono, como no Prestes):** branch `novidades`, a partir do `main`. Um
  envelope no canto de baixo à direita da tela de título abre uma folha com todas as versões, lidas de
  `CHANGELOG.md` e `CHANGELOG.en.md` (raiz) no build. Versão não lida põe lacre vermelho e NOVO! no envelope
  (`brasas.novidades-lidas`). **Toda versão nova ganha entrada nos dois CHANGELOGs** (passo a passo em
  `docs/PUBLICAR.md`). A cartinha segue o idioma do jogo (`new VersionNotes(lang)` em `game/title.ts`). Detalhe em `docs/historico.md`.
  **Entrada da Alfa 0.2.0 escrita (15/12):** inglês, assistência, rádio menor e a cartinha, com o agradecimento a
  @mondegrass pelos feedbacks (pedido do dono). `package.json` e `VERSION` já em `0.2.0-alpha`; a data da entrada
  é 15/12 e muda se a publicação for outro dia.
- **Jogo em inglês (15/12, pedido do dono):** branch `idioma`, por cima do `novidades`. Bandeirinhas do Brasil e dos
  EUA no canto de cima à direita do título; o clique guarda `brasas.idioma` e reabre a página direto no título.
  **Todo texto novo que o jogador lê vai como `L('português', 'English')`** (`game/lang.ts`; em `cockpit.ts` é `T`,
  porque `L` lá é o layout). Nomes e R$ não se traduzem. Palavras que também são chave (pontos do tutorial, faixa do
  vento, avarias, motivo da batida) passam por `L` dos dois lados. Ficam em português: o painel de depuração (H) e
  as artes com palavras pintadas. `test/lang-en.test.ts` confere que o inglês cabe no rádio e nas folhas.
- **Voz falada no rádio (15/12, pedido do dono):** branch `voz`, por cima do `idioma`. As 82 falas do rádio em
  português saem faladas, com as vozes da Rosália e da Dulce clonadas (Chatterbox, MIT) de referências que o dono
  gerou no Google AI Studio (`para-gerar-eventos\voz-radio\gravadas\referencia *.wav`). Inglês só no texto
  (murmúrio). Sem arquivo, a fala murmura; `?voz=0` volta ao murmúrio. **Fala nova do rádio no código:**
  `node tools/voz-radio/falas.ts > tools/voz-radio/falas.json` e `python scripts/voz-radio.py --clonar
  para-gerar-eventos/voz-radio/gravadas` (detalhe em `docs/jogo/som.md`).
  **Fotonovela falada (15/12, noite, "quer fazer o restante das vozes?"):** cada quadrinho com personagem diz a fala
  inteira de um arquivo, de cara (sem rádio), e não murmura; sem arquivo, murmura como antes. Os 8 personagens
  falam (38 quadrinhos), cada um clonado da sua `referencia <nome>.wav` (a da mulher é `mulher do juvenal.wav`,
  copiada com o nome do código). Só o quadrinho do Ozias com a peça consertada (`${fixed}`, muda) murmura.
  Fala com pausa estranha: escrever como se fala em `SAY_INSTEAD` e regravar com `scripts/voz-tomadas.py` (3 tomadas,
  fica a de menor pausa); 23 falas já passaram por isso (15/12).
  Para ouvir e caçar fala ruim: `http://localhost:5199/ouvir-vozes.html` (só no servidor de teste; lista as 122 falas
  com número, filtro por personagem e tocar em sequência). As teclas na voz são as de fábrica (C, G, L, espaço):
  quem trocar a tecla ouve a de fábrica e vê a sua em vermelho. Fala nova gravada: rodar também
  `python scripts/voz-cortar-fim.py <id>` (corta o ruído depois da última palavra; `pip install faster-whisper`).
  Depois (16/12, dono: "quero as vozes somente durante o voo"): a fotonovela voltou ao murmúrio; os arquivos e o GameAudio.sayPanel ficam, sem uso.
  Rádio um tiquinho mais rádio (16/12): banda 500 Hz–2,5 kHz, mais saturação, chiado sob a fala 0,034.
- **Assistência e rádio menor (15/12, feedback dos testadores):** branch `assistencia`, junto no `main` em 15/12.
  MENU > CONTROLES > ASSISTÊNCIA: CAMINHO NO AR, ligada de fábrica (a missão de teste vem toda
  assistida), em todas as missões. Depois de o dono voar (17h): **arcos para passar dentro**, só na aproximação do
  campo (400 m alinhados com a próxima faixa, a 30 m por cima das árvores da borda, mergulhando na borda), na faixa (na
  altura da barra) e na final da pista; a ida e a curva ficam com o jogador. Perto dos arcos e rumando para eles, a
  **mão na mira** puxa a mira para a linha (corrigindo o vento), mas só depois de o avião passar **por dentro de
  dois arcos seguidos** (passou do lado, a conta zera; assim ele não vem na diagonal); aí é soltar o mouse, o avião
  segue a faixa e é só segurar ESPAÇO. Na primeira missão o rádio ensina ("PASSA DENTRO DE DOIS ARCOS"). Mexeu o mouse, manda o jogador. A rota (Dubins, raio 230 m, com a decolagem)
  fica em `game/assist-path.ts`; arcos em `world/assist-trail.ts`; a mão em `main.ts` (`ASSIST_*`). O balão do rádio
  ficou com metade do tamanho. Gancho: `__brasas.assist(on?, lineUp?)`. Detalhe em `docs/historico.md`.
- **Duas dificuldades (16/12, dono):** branch `dificuldade`, junto no `main` em 16/12. MENU > CONTROLES >
  DIFICULDADE: **PIÁ** (de fábrica; ROOKIE em inglês) liga os arcos e a mão na mira, e a faixa verde da barra vai
  para **5 a 10 m**; **PILOTO** é como era (verde 3 a 7 m) com a assistência desligada; se o jogador ligar os arcos
  no PILOTO, eles só mostram o caminho, **nunca assumem a mira**, e o rádio não ensina os arcos. Trocar a dificuldade
  liga ou desliga a assistência junto. Os arcos subiram: a barra passa a 1 m acima do meio do verde (PIÁ 8,5 m,
  PILOTO 6 m; antes 5 m). A faixa mora em `game/drift.ts` (`setDifficultyBand`, `IDEAL_LOW/HIGH` vivos, `bandText()`
  nos textos "BARRA A 3-7 M"); no PIÁ a calda abre igual embaixo e só começa a afinar depois de 10 m. Save antigo com
  a assistência desligada vira PILOTO. No NOVO JOGO (ou CLIQUE PARA COMEÇAR) o título pergunta a dificuldade antes
  (PIÁ / PILOTO / VOLTAR), e a fotonovela do começo tem o botão **PULAR INTRO** no canto (só ela). Detalhe em
  `docs/historico.md`.
- **Subir a 0.2.0 (15/12, noite, "bora subir no git o game com as falas"):** branch `publicar-0.2.0` (a partir do `main` local) com o `LICENSING.md` cobrindo `audio/radio/` (CC-BY-4.0, vozes do Chatterbox) e o `REUSE.md` contando as falas da fotonovela. `pnpm check` verde. O `main` local está 24 commits à frente do `origin/main` (630a3a6), em fast-forward. **Subido em 15/12 às 21h11** (o dono mandou): `main` (571a285) e a etiqueta `v0.2.0-alpha` no origin. Ficam fora: `docs/arte/geracao/geradas/`, `para-gerar-eventos/` (referências de voz), `para-marcel/`, os stashes e os outros branches.
- **Próximo item:** o dono joga o `main` e diz se sobe. Cenários para pular o teste: `?cenario=teste-feito`,
  `novembro`, `fevereiro`, `final` (só com debug: dev ou `?debug=1`).

### O que entrou na noite de 13/12 (resumo)

- **Tela da batida** com relógio real: sai com clique, Enter, Espaço ou Esc (`game/dark-screen.ts`).
- **Teclas** `{k:ação}` em vermelho e negrito, nunca entre parênteses (regra em `docs/decisoes.md`).
- **Balão de rádio** de quadrinho; a fonte da prancheta (5 × 7) dobrada no balão e na fotonovela, texto centrado
  na vertical pelas maiúsculas (`game/text-layout.ts`). `?balao=pixelify` traz a fonte antiga para comparar.
- **Radioaltímetro** no desenho do dono: escala fina 0–20 m com o verde de 3 a 7 m em 72°; ponteiro curto creme de
  20 a 300 m no anel de fora; a luz de altura; o número é a altura da barra sobre a lavoura.
- **Cabine 3D:** o chaveiro com a arte do dono (pino de extintor e fita "REMOVER ANTES DO VOO") e a chave no
  contato vista de frente, que gira um quarto com o motor ligado. O radinho de pilha no painel e a bandeirinha
  1,5× vieram antes, na mesma noite (`docs/historico.md`).

### Vila v2: EM ANDAMENTO

O que já existe, em `docs/arte/geracao/gabaritos/`:
- **Colagem** (`vila-v2-colagem.png`, `scripts/vila-colagem.py`): prédios da vila antiga onde o 3D os tem.
  No jogo, `?vila=v2` mostra essa colagem como mapa provisório (`VILLAGE_V2_PLACES` em `game/hangar.ts`).
- **Perspectiva numerada** (`vila-v2-perspectiva*.png`): a vista ¾ da cidade 3D, com os 8 prédios marcados.
- **Planta** (`scripts/vila-planta.mts`; `node --experimental-strip-types scripts/vila-planta.mts`):
  - `vila-v2-planta.svg` e `.png`, com os números 1 a 8 e a legenda;
  - `vila-v2-planta-limpa.png`, só as formas;
  - `vila-v2-blocos.svg` e `.png`, cada prédio como caixinha com telhado, na rotação real, com a fachada marcada
    (parede escura com porta, borda clara no telhado) virada para a rua mais próxima. Os PNGs saem do SVG
    renderizado pelo Chromium a 1920 × 1080.

Lições:
- O GPT se perde com muitas referências: vai **uma imagem só**, `vila-v2-blocos.png`.
- O prompt pode e deve ser longo e detalhado.
- Sozinho, o GPT vira tudo para a câmera numa grade de casas iguais. O prompt exige a fachada para a rua, os
  fundos e quintais à mostra quando a frente fica do outro lado, e variedade.

O prompt recomendado está em `vila-v2-prompt.md`, no "Modo blocos".

Caminho de entrada da arte:
1. O dono salva `docs/arte/geracao/geradas/vila v2.png`.
2. `python scripts/hud-geradas.py chaveiro-vila` corta para `public/hud/vila.png`.
3. Troque a colagem pela arte; a flag `?vila=v2` some.
4. Ajuste as áreas de clique (`VILLAGE_PLACES`) aos prédios da arte nova, conferindo com o gabarito ÷ 3.

### Esperando o dono

- Gerar a vila v2 (acima).
- Ouvir o boxer, o radinho, o murmúrio e a trilha.
- Aprovar o segredo da Dulce (`docs/jogo/dulce.md`) e a revisão dos textos.
- Jogar para medir o equilíbrio do dinheiro.
- Conversar antes de subir para o GitHub: o `.git` tem ~188 MB e o bundle do `main` ~109 MB. Ver o que pesa e
  se convém Git LFS. **Decisão do dono (13/12): sem Git LFS por enquanto** ("tá, pode ficar assim por hora").
  Nunca dar push sem ele.

### Fila depois da vila (prioridade)

1. Trocar a colagem pela arte da vila e ajustar os cliques.
2. O dono jogar o radioaltímetro e dizer se acerta a altura de pulverizar.
3. Telas de evento que faltam (`docs/arte/geracao/GERAR-EVENTOS.md`).
4. A conferência para o GitHub, sem subir (item 3 das pendências abaixo).
5. O que restar da "Fila de trabalho" (A e B, acima).

O detalhe de cada entrega, com medidas, ganchos e testes, está em [historico.md](historico.md).

### Pendências de 13/12
Entregas da noite de 13/12 (mais novas primeiro):

- **Segredo da Dulce pela safra inteira** (este commit; dono: "mais longo para desvendar, durante toda a campanha"). 5 papéis no hangar (3 cartas, o recibo do Bilé, o bilhete na foto), cada um pelo capítulo e pelo dia (outubro a março); fofocas do truco liberadas por dia; a tela 10 espera o dia 27 (`END_DAY`). Tabela em `docs/jogo/dulce.md`. Falta conferir na arte os lugares dos papéis 3 e 4.
- **Revisão dos textos e o segredo da Dulce** (este commit; dono: "revise todos os textos ingame... escreva o segredo da dulce"). Por que ela parou de voar em `docs/jogo/dulce.md`; as 3 cartas sem o "RASCUNHO", a tela 4 e a tela 10 com a confissão do Ozias, a fofoca do truco com pistas. Textos: Rosália sempre no "você" do rádio (POUSA, DESCE, FECHA); quermesse de outubro sem quadrilha (arrasta-pé); HOPPER virou TANQUE; dicas mais claras no tutorial e no rádio. Lista em `historico.md`. Esperando o ok do dono.
- **Blocos da vila maiores** (este commit; dono: "as casas muito pequenas na planta... use a licença poética"). Em `vila-v2-blocos.png` os prédios-chave têm 120 a 200 px e as casas ~70 px. Cada prédio cresce em volta do próprio lugar e é empurrado para fora da rua; as ruas estão 2,6× mais largas e as casas que sobrepunham saíram. Quando a pensão encostava na igreja, ela foi para o outro lado da rua principal. As áreas de clique serão medidas na arte final do GPT.
- **Planta e blocos da vila v2** (`scripts/vila-planta.mts`). A planta em SVG lida do 3D (talhões de `map-mvp.ts`,
  a cidade de `vila-v2/layout-3d.json`); os blocos ¾ orientados como a única imagem para o GPT; o prompt
  "Modo blocos" em `vila-v2-prompt.md`. Veja "Vila v2: EM ANDAMENTO", acima.
- **Colagem da vila v2** (este commit; dono: "ainda não ficou bom a geração do mapa"). `scripts/vila-colagem.py`
  monta `gabaritos/vila-v2-colagem.png`:
  - os prédios são da vila antiga, postos onde o 3D os tem;
  - o cerrado é feito da grama e das árvores da vila antiga;
  - rodovia e rua principal em asfalto com faixa amarela, o resto em terra;
  - as casas são telhados chapados.

  O prompt (`vila-v2-prompt.md`) agora pede **edição** da colagem, não criação. No jogo, `?vila=v2` mostra a
  colagem (`public/hud/vila-v2.png`) com as áreas de clique do gabarito ÷ 3 (`VILLAGE_V2_PLACES` em
  `hangar.ts`). Quando o dono gerar `geradas/vila v2.png`, cortar e trocar a colagem por ela.
- **Chave no contato, de frente** (este commit; arte do dono, `geradas/chave no contato.png`). Recortada por
  `hud-geradas.py chaveiro-vila` (`lock()`) em `public/hud/cabine/fechadura.png` (30 px) e `cilindro.png` (o miolo
  com a chave). Só na cabine 3D: com 16 px, no painel 2D, a chave virava borrão, então o 2D segue com a chave
  desenhada. O miolo gira um quarto para a direita com o motor ligado (`CabinFrame.engine`), e o chaveiro pende do
  pé da chave, onde ele estiver; o pino e a fita ficaram menores para não cobrir a fechadura. A chave do recorte
  anterior (`chave.png`) não é mais usada.
- **Fotonovela na fonte do balão, e texto centrado** (este commit; dono: "troca, mas centralize bem esses textos
  verticalmente"). A caixa da fotonovela e as narrações usam a fonte pequena dobrada, como o balão, quebrada na
  largura da caixa; um texto que não caiba em três linhas dobradas cai para a fonte 1x. A caixa ficou 22 px mais
  alta. O bloco de texto se centra pela altura das maiúsculas (`game/text-layout.ts`, com teste), no balão e na
  caixa. `drawTextZoomed` (pixel-font.ts) também deixou de cortar os acentos de cima. `?balao=pixelify` volta a
  Pixelify nos dois, para comparar.
- **Letra do balão do rádio** (este commit; dono: "essa fonte em pixel na conversa do rádio está difícil de ler").
  O balão passou da Pixelify Sans para a fonte pequena do jogo (5 × 7) com cada pixel dobrado, comparadas em
  1366 × 768 e em 1920 × 1080 com DPR 1,25: a pequena dobrada lê bem nas duas. `?balao=pixelify` traz a antiga.
  A caixa de diálogo da fotonovela segue na Pixelify; mudar lá também se o dono quiser.
- **Chaveiro com a arte do dono** (este commit). `geradas/chaveiro.png` (duas linhas; vale a de cima) recortado
  por `python scripts/hud-geradas.py chaveiro-vila` em `public/hud/cabine/{chave,pino,fita}.png` (a chave com
  32 px, as três no mesmo pixel). Na cabine: chave fixa na ignição, o pino pendurado pelo furo da chave e a fita
  atrás dele, pendurada pela argola, como segundo pêndulo. A plaquinha AERO BRASA (linha de baixo) ficou de fora.
- **Vila em perspectiva** (`333b078`): o GPT não seguia a vista de cima; agora a referência é uma vista ¾ da
  cidade 3D tirada pela câmera do jogo (`gabaritos/vila-v2-perspectiva*.png`), com prompt novo.
- **Parênteses** (este commit; dono: "tem que padronizar se põe () ou não"): tecla nunca entre parênteses,
  o vermelho basta (`docs/decisoes.md`); teste em `key-marks.test.ts`. Gabaritos e prompts do chaveiro e da vila
  movidos para `docs/arte/geracao/gabaritos/` (`458ef46`). Em seguida: a legibilidade do balão do rádio.
- **Radioaltímetro com duas escalas** (este commit; o desenho do dono: "esse atual fica colado no max e outro
  ponteiro gira quando passa; duas linhas de marcadores; essa mais fina para ter mais área verde"). Os dois
  ponteiros de `60d85f1` foram desfeitos. Agora: escala fina 0–20 m com o verde de 3 a 7 m em 72° (antes 36°),
  ponteiro longo no batente acima de 20 m; ponteiro curto creme parado até 20 m, depois gira até 300 m no anel
  de fora; número sempre a altura da barra sobre a lavoura (a da pontuação); pontinho verde/âmbar com os bicos
  abertos (`docs/jogo/hud.md`). Esperando o dono jogar e dizer se acerta a altura de pulverizar.
- **Esperando o dono: arte do chaveiro e da vila nova** (`5797476`). Prompts, gabaritos e a referência do 3D em
  `docs/arte/geracao/GERAR-CHAVEIRO-VILA.md`. O dono salva `geradas/chaveiro.png` (chave de latão, pino de
  extintor com argola, fita "REMOVER ANTES DO VOO") e `geradas/vila v2.png` (asfalto na rodovia e na rua
  principal, cada lugar onde o 3D o pôs) e roda `python scripts/hud-geradas.py chaveiro-vila`: a chave, o pino
  e a fita entram sozinhos; na vila, ajustar `VILLAGE_PLACES` (`game/hangar.ts`) às caixas do gabarito ÷ 3.
- **Chaveiro na frente do painel** (`bf7c446`): o de low poly ficava atrás do painel. Agora são sprites planos
  (nearest, recorte por alfa, sem mipmap) na camada nítida: chave fixa, pino que balança, fita como segundo
  pêndulo mais solto. Desenho provisório até a arte acima.
- **Tela escura presa** (`7b67741`; "a tela do dia não terminou bem não deixa eu passar"). Causa: a tela da
  batida contava no relógio do jogo, que para com a prancheta aberta; a batida solta o mouse e a prancheta abria
  sozinha por baixo do preto. Agora conta no relógio real (`game/dark-screen.ts`), sai com clique, Enter, Espaço
  ou Esc após 0,8 s, mostra "CLIQUE PARA CONTINUAR" aos 2 s, a prancheta não abre sob ela e um save da manhã que
  falhe põe o avião na pista. Ganchos `__brasas.bater()` e `__brasas.altura(m, rumo?)`.
- **Teclas em vermelho e negrito** (`eedd213`). Nos textos, `{k:<ação>}` (`{k:ignition}`, `{k:look}`,
  `{k:spray}`... ou a tecla padrão, `{k:g}`) vira a tecla que o jogador tem na página TECLAS, em vermelho e
  dobrada 1 px pelas duas fontes (`game/key-marks.ts`). Vale no rádio, no balão, nos avisos, na fotonovela e na
  prancheta. Texto novo que cite tecla: use a marca.

1. ~~Luzes, giro parado e rádio sem relógio~~ **Conferidos** na tela (13/12): luz vermelha na ponta da asa
   esquerda vista de dentro e de fora com `L`; parado com o leme todo, o rumo não muda (0,0000 rad em 3 s);
   o texto do rádio usa a largura toda. O parâmetro `clock` de `radio()` pode ser limpo depois.
2. **Som, só o dono ouvindo:** no Chrome sem cabeça o contexto fica `suspended` (não há gesto), então não
   deu para ouvir a trilha no hangar, o murmúrio nem os estouros. Os testes do boxer passam (menos de 2% de
   amostras presas em 750, 2.000, 2.700 e 3.200 rpm) e o código manda o `pop` a cada tosse.
3. **Conferência para o GitHub, sem subir:** começada, não terminada. Falta: build limpo fora do PC (`git bundle`,
   `pnpm install --frozen-lockfile && pnpm check`, `BASE_PATH=/brasas/ pnpm build`), ver o tamanho do repositório
   (o bundle do `main` deu ~109 MB: ver o que pesa e se convém Git LFS ou tirar arquivos), README/LICENSE/workflows,
   versão. O dono quer conversar antes de subir; nunca dar push sem ele.
4. Chave do motor: arte pintada é opcional (hoje desenhada em código).
5. ~~Balão de fala acima do HUD~~ **Feito** (este commit): balão de rádio de quadrinho (`game/radio-bubble.ts`).
6. ~~Chaveiro na chave do motor~~ **Feito** (este commit) na cabine 3D: argola, corrente e plaquinha de madeira
   "AERO BRASA" na chave (`buildKeyring` em `game/cabin3d.ts`), pêndulo com mola e amortecimento rumo à gravidade
   sentida (gravidade menos a aceleração do avião), chutado pela trepidação (`shaking`), sem atravessar o painel.
   Gancho `__brasas.chaveiro()`. **Falta:** o pingente pixel no painel 2D (opcional, não fiz).
   Junto: a bandeira e o mastro das bandeirinhas ficaram 1,5× maiores; o menino no mesmo tamanho.
   **Achado:** na cabine 3D o balão de rádio fica sobre o canto do painel quando se olha para baixo (ele se ancora
   a 36% da altura da tela, como o painel 2D); com a vista para a frente fica acima. Ajustar se incomodar.
7. ~~Radinho de pilha no voo~~ **Feito** (este commit). Um radinho vermelho de plástico com antena, grade e
   lâmpada, preso na ponta esquerda do quebra-sol da cabine 3D (`buildRadio` em `game/cabin3d.ts`). Clique nele ou
   `B` (RADINHO na página TECLAS) liga e desliga a música, com aviso RADINHO LIGADO/DESLIGADO. **Escolha:** é o
   mesmo `settings.music` do radinho do hangar, porque é o mesmo rádio que o Juvenal leva para o avião; um ajuste só,
   sem ficar ligado num lugar e mudo no outro. As faixas seguem o `MusicPlan` como antes. No ar a música passa pelo
   alto-falante pequeno (`audio.ts`: passa-alta 300 Hz, passa-baixa 3,5 kHz, `tanh` leve); nas telas do chão segue
   limpa. Enquanto toca no ar, o motor baixa 2,5 dB (`DASH_RADIO_DUCK`). **Não ouvido** (sem som no navegador sem
   tela): o dono confere o volume e a cor. Falta: um radinho no painel 2D (câmera externa), se o dono quiser.
