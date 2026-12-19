# BRasas: histórico das entregas

O que estava em "Estado atual" no `docs/HANDOFF.md` até 13/12, entrega por entrega, com os
detalhes técnicos, as medidas e os testes de cada uma. O HANDOFF agora guarda só o resumo e o
que está pendente; o resto vem para cá. Entradas mais novas não seguem uma ordem estrita: cada
sessão escreveu no topo do bloco em que estava.

**Atualizado em 2026-12-12, depois do teste completo.**

- **Correções da 0.3.0 depois do QA** (18/12, o dono: "corrija e teste novamente"; branch `correcoes-0.3.0`, local).
  Altos: as notícias da manhã (o efeito do PF, a peça que chegou de ônibus, a usada que acabou ou falhou) eram toasts
  da cabine, desenhados por baixo do hangar e da fotonovela, e um apagava o outro; agora entram numa lista e abrem
  como bilhete BOM DIA quando o hangar aparece, depois das telas do dia. `BAKE_VERSION` foi a mvp-14 (o mapa ganhou
  a Boa Esperança). A Boa Esperança ganhou serviço em setembro (dessecação pré-plantio, 0,8 do hectare), porque a tela
  13 e a Rosália dizem que o pedido já está no quadro; o telefone sem serviço diz que ele liga quando precisar.
  Médios: a prateleira e o caderno trabalham sobre a peça nova (antes uma usada no avião travava a compra da nova) e
  dizem USADA NO AVIÃO · NOVA R$ X; comprar pede dois cliques (o primeiro diz o preço, não pede quando falta
  dinheiro); a encomenda diz o dia em que chega. `dayShift()` é o maior entre o FÔLEGO (40 min) e o farol (até
  18:00), não a soma; o aviso da Dulce, o calendário, o rádio de fim de tarde e o pouso sozinho dizem a hora de
  verdade (o dia normal mantém as falas gravadas). `cashShare()` põe os 60% do Seu Arlindo no quadro, no contrato,
  na O.S. e no toast. As falas do Ozias sem aspas (a letra não tem). Baixos: TANQUE GRANDE "30% MAIS CALDA";
  HÉLICE NOVA virou HÉLICE BALANCEADA (o id `helice-nova` fica, por causa dos saves); a sucata não diz mais USADA
  (gênero); o prato simples em inglês é PLAIN PLATE; a peça "dura uma safra" conta do dia da compra, não de cada
  montagem; o terceiro `requestPointerLock` também tem `.catch`; versão 0.3.0-alpha e a entrada nos dois CHANGELOGs
  (sem etiqueta). Ferramentas: `?cenario=` toca a `story('dia')` antes do hangar (as telas 11, 12 e 13 tocam); o
  `sprayRun` desvia dos fios e dos eucaliptos (`Town.wireTop`, `Windbreaks.topNear`, o piloto de passada olha o chão
  de 30 em 30 m até 120 m) e o piloto da pista faz a volta a passo de gente depois de encher, para o lado do eixo
  (parado, a bequilha não vira desde 13/12). T1 antes: 0% e 25 batidas; agora 0 batidas e a volta para reabastecer
  funciona (o piloto ainda faz curvas largas: 45% em 30 min). Reteste no navegador com prints em
  `qa-0.3.0/reteste/`; 241 testes, typecheck e build verdes. Os três itens de design, decididos pelo dono em 19/12 ("o
  combustivel zero o aviao tem que desligar o motor"): o tanque seco apaga o motor (a Rosália avisa), a potência vai
  a zero e não dá partida sem combustível; puxando ainda arredonda, pagando com velocidade, e devagar o nariz desce
  para o planeio (testado: de 80 m ele plana e pousa no pasto). Fechar o dia no hangar sem jantar marca a noite com
  fome, como a cama de casa, e a tela diz. O céu: o minuto do jogo vira um minuto solar numa reta (6:00 a 2° de altura,
  atrás dos morros a leste; 16:00 a 10°), o sol desce até 2° e quatro chaves novas de luz levam o fim de tarde do
  dourado ao roxo e à noite às 18:00. 243 testes. Não conferido em jogo: o toast de fim do contrato da Boa
  Esperança (o piloto de teste não fecha contrato pago; conferido no código).

- **Rosália regravada, 22 falas** (16/12, o dono gerou no Google AI Studio, uma a uma, com o tom de cada fala do
  `docs/arte/geracao/prompts/LOTE-18-12-FALAS.md`): as falas 6 a 28 da lista (menos a 9, `80694d43`, que ficou com a voz
  clonada: acabaram os créditos dele). Conferidas antes no container: faster-whisper small leu o texto certo em todas,
  pico máximo 0,90, sem silêncio sobrando. Importadas com `scripts/voz-radio.py --importar` (pt: 124 falas, 0
  faltando). O dono mudou duas ao gravar, e o texto do tutorial foi junto (o id muda com o texto):
  "POTÊNCIA TODA." virou "POTÊNCIA TOTAL." (`71f906b4` → `b4b2782c`) e "NA CORRIDA, MIRA UM POUCO / ACIMA DO
  HORIZONTE." virou "DURANTE A CORRIDA, MIRA UM / POUCO ACIMA DO HORIZONTE." (`6902fca6` → `2dcdb99d`, cabe nos 26
  caracteres do rádio). `falas.json` refeito; os dois .ogg velhos saíram. 220 testes passando.
- **Telas em pixel de verdade, paleta única** (16/12, o dono: "rasterizar todas as imagens no aseprite, pra não
  ficarem com cara de png"). As 53 imagens feitas da arte gerada (fotonovela, cartas, eventos, hangar, vila, peças,
  bar, coop, casa, gente, aviões do hangar, lugares, folha de aviso, previsão) deixaram de ter 40-48 tons próprios
  cada: todas usam `apps/spike/art-hud/paleta-telas.txt`, 80 tons (os 23 da prancheta, a tinta da fotonovela e 56
  escolhidos por k-means em OKLab sobre todas as telas e dois prints do 3D sem HUD, `paleta-3d-*.png`, para o
  mundo caber na mesma paleta). Cada pixel vai ao tom mais perto em OKLab, sem dither, e o pixel solto (sem vizinho
  do mesmo tom) toma o tom que dois ou mais vizinhos têm. Antes, uma tela podia perder uma cor pequena (o avião
  verde da queimada saía bege). `scripts/hud_paleta.py` escolhe a paleta; hud-geradas.py e hud-hangar.py a usam.
  Sem a paleta nova, os scripts reproduziam as telas pixel a pixel (conferido antes da troca).

- **Árvores todas no estilo do Prestes** (16/12, o dono: "a mistura dos dois não tá legal, minha preferência é do
  prestes mas gostaria que ela renderizasse muito mais de longe"). Medido no PC do dono, na mata mais fechada: todas as
  árvores até 600 m como modelo inteiro deram 3,4 M triângulos na tela e o mesmo quadro (~0,85 ms) que com os vultos.
  `TREE_MODEL` foi de 150 m para 450 m (× alcance: MÉDIA 450, ALTA 585; BAIXA continua `TREE_MODEL_LOW` 150 × 0,7).
  As árvores soltas agora são do kit (`world/kit-trees.ts`: `plantKitTree`, `shadeTree`; `main.ts` junta tudo numa
  malha com as palmeiras): `tree()` do `airport.ts` (aeroporto e pomares dos sítios, que ficam `tree-broad`), as
  árvores dos quintais (tiradas de `cidade.py`, que regera o `cidade.glb` sem elas; posições em `YARD_TREES` de
  `town-layout.ts`) e as mangueiras do meio das quadras (`tree-broad` × 1,6). Eucalipto novo, feito em código no jeito
  do kit (`world/eucalipto.ts`: tronco escuro embaixo e claro em cima, galhos, 14 bolinhas verde-azuladas; 4 variantes,
  20 m, ~330 triângulos), nos quebra-ventos, com a mesma colisão. Colisão conferida: nenhuma árvore com caixa perto de
  talhão; duas árvores da cerca do aeroporto estavam 100 m antes da cabeceira 09, na reta da pista, e foram afastadas.
  Testes: 220 passam, typecheck verde; conferido num clone com Chrome sem tela (`brasas-teste/arvores/`).

- **Barra ENCHENDO dentro do hangar** (16/12, o dono: "a barra de enchendo no galpao fica um pedaço para fora na
  direita"). O cartão começava em x 476 com 168 de largura e passava 4 px da borda da tela (640). Agora `x = HANGAR_W
  - w - 14`: o cartão termina em 630.

- **Nada de rascunho na troca de tela** (16/12, o dono: "as vezes ao mudar de tela aparece um outro desenho feio por
  tras"). A arte das telas é pedida na primeira vez que aparece; até chegar, `photo-novel.ts` desenhava a cena em
  código (`drawScene`: céu em faixas, trator, papel), `hangar.ts` o `placeholder` (paredes e caixas com os nomes) e o
  avião em retângulo, e as folhas dos lugares um cartão em branco com as palavras. Era isso que piscava antes da
  arte. Agora: a fotonovela pede de uma vez a arte de todos os quadros no `play()` e, enquanto a do quadro ainda vem,
  pinta só o fundo escuro e segura o texto e a caixa (o relógio do quadro recomeça quando a arte chega); o hangar
  pinta o escuro enquanto a cena carrega e pede as 9 folhas (`SHEET_ARTS` em `place-sheets.ts`) já ao abrir o jogo;
  uma folha ainda sem arte deixa só a cena escurecida. O desenho em código fica para arte que falhou (`onerror`) e
  para `?hud=codigo`. Depois ("verifique todas as telas"): revistas as outras telas; o resto da arte (prancheta,
  painel, cabine, botões, logo) carrega na tela de carregamento e não pisca. A foto da tela escura (`darkScreen` em
  `main.ts`, a batida, o perdido) fica escondida até carregar, sem a moldura vazia antes. Testes: 220 passam; conferido no navegador embutido (NOVO JOGO, telas 1 a 3, hangar, portão).

- **Duas dificuldades** (16/12, o dono: "e os retângulos devem ficar um pouco mais alto"; "fazemos duas
  dificuldades, piá que tem os quadrados e uma faixa verde maior de 5 a 10 metros e uma versão piloto que é do jeito
  que está sem os retângulos por padrão"; "no modo piloto os retângulos não assumem o controle, se por acaso o
  jogador os ligar"). `Settings.difficulty` ('pia' | 'piloto', de fábrica PIÁ; um save sem ela e com a assistência
  desligada vira PILOTO). MENU > CONTROLES > DIFICULDADE, primeira linha, um botão PIÁ/PILOTO (ROOKIE/PILOT); trocar
  liga a assistência no PIÁ e desliga no PILOTO, e o jogador ainda pode mexer nela. A faixa verde está em
  `game/drift.ts`: `BANDS` (PIÁ 5-10, PILOTO 3-7), `setDifficultyBand` muda `IDEAL_LOW`/`IDEAL_HIGH` (exportados como
  `let`, que os módulos leem vivos), e os mostradores redesenham porque a faixa entrou na chave do cache
  (radioaltímetro, régua ao lado da mira; a BARRA da prancheta desenha a cada vez). Os textos "BARRA A 3-7 M"
  (aviso de muito alto, ordem do hangar, prancheta, ajuda F1, dica do painel) usam `bandText()`. Na física da calda,
  o ponto em que ela abre ficou fixo em 3,5 m (`OPEN_HEIGHT`) e o afinamento começa no topo do verde: no PIÁ a 10 m a
  faixa ainda é inteira. No PILOTO a mão na mira nunca age, e o passo `arcos` do rádio não aparece. Os arcos
  subiram: a barra na faixa fica 1 m acima do meio do verde (`lineHeight()` em `world/assist-trail.ts`: PIÁ 8,5 m,
  PILOTO 6 m; antes 5 m). Medido no Chrome headless, alinhado e sem mouse: PIÁ, a mão pega no segundo arco e voa a
  faixa a 8-11 m do chão; PILOTO com os arcos ligados, a conta chega a 2 e a mira não se mexe. Testes:
  `test/difficulty.test.ts` (2). Depois (o dono: "não vi onde escolhe a dificuldade"; "eu gosto de no novo jogo, o
  jogador escolher a dificuldade... tô com vontade de pôr um botão, pular intro"): NOVO JOGO e CLIQUE PARA COMEÇAR
  abrem no título a escolha ESCOLHA A DIFICULDADE, PIÁ ("ARCOS NO AR · VERDE 5-10 M") ou PILOTO ("SEM ARCOS · VERDE
  3-7 M"), e VOLTAR (ou Esc); Enter escolhe PIÁ (`TitleDeps.pickDifficulty`). A fotonovela do novo jogo ganhou
  PULAR INTRO no canto de cima (`PhotoNovel.play(..., skippable)`, um canvas por cima da página; `story(..., true)`
  só no `novo-jogo`): fecha tudo e vai para o hangar. Conferido no Chrome headless: escolher PILOTO grava
  `difficulty: 'piloto'` e `assist: false`; PULAR INTRO cai no hangar, dia 1.

- **Dubladores no sonho do autor** (15/12, "precisamos de dubladores reais... pode por na carta de entrada junto com
  devs e ilustradores"). Na confissão do autor (`authorNote`, a segunda folha do aviso): "O SONHO? CONTRATAR DEVS,
  ILUSTRADORES E DUBLADORES." / "THE DREAM? TO HIRE DEVS, ILLUSTRATORS AND VOICE ACTORS." (55 letras, dentro das 56
  da folha; testes de story e lang-en passam).

- **Voz falada no rádio** (15/12, "consegue gerar uma voz para o radio? com o que temos aqui local? to achando
  complicado o pessoal ler"; o dono ouviu as amostras e escolheu a voz local mais o roteiro para gerar fora). Kokoro
  (Apache-2.0, offline) gravou 434 clipes, pt e en, Rosália e Dulce: as falas fixas do rádio (avisos do `main.ts`,
  pouso, voo de teste, dicas do painel, boletim do tempo) e os pedaços das que mudam (números de 0 a 99, teclas,
  pontos cardeais, conselhos do vento, ordem, pagamento). `game/radio-voice.ts` diz que clipes uma fala usa;
  `GameAudio.sayOnRadio` carrega o índice do idioma no começo e cada clipe na primeira vez, toca em sequência
  pela banda AM com squelch e chiado, e murmura o que não tem clipe. `?voz=0` volta ao murmúrio. Nível do clipe
  (0,55 na entrada do rádio) medido igual ao do murmúrio numa OfflineAudioContext. Conferido no Chrome headless:
  pt e en, vento em três pedaços, tecla, pagamento e uma fala desconhecida (murmurada). 6 testes novos
  (`test/radio-voice.test.ts`). Roteiro para gravar em outro serviço: `docs/jogo/voz-radio.md`.
  Primeira escuta do dono: "ta muito sem pontuação". O Kokoro corria a frase inteira; agora cada frase e oração é
  dita à parte e emendada com pausa do tamanho da pontuação, a fala ficou mais lenta (Rosália 0,95, Dulce 0,88) e
  os pedaços se emendam com 0,12 s. Tudo regravado.
  Segunda escuta: "ta errada a entonação, fica desconexo como esses audiobooks safados de youtube". O dono vai
  gravar num serviço de voz: os clipes do Kokoro saíram do jogo, cada fala virou um arquivo só com a frase inteira
  (o vento, a ordem e o pagamento sem o número; a tecla como "a tecla vermelha"), 82 falas por idioma, e
  `docs/jogo/voz-radio.md` é o roteiro com um bloco por fala. `scripts/voz-radio.py --importar <pasta>` põe as
  gravações no jogo.
  Por fim: o dono gerou no Google AI Studio uma referência de cada voz (~35 s) e o Chatterbox Multilingual (MIT)
  clonou as duas e disse as 82 falas em português, uns 25 s por fala na CPU do container ("gostei viu"). O modelo
  veio do Hugging Face (o dono liberou huggingface.co e os servidores de arquivos dele no ambiente). Inglês só no
  texto. Conferido no Chrome headless: o vento, a tecla e o pagamento tocam o arquivo; fala fora do roteiro murmura.
  **Fotonovela falada** (15/12, noite, "quer fazer o restante das vozes?"): `PhotoNovel.onPanel` avisa cada quadrinho
  que começa; `GameAudio.sayPanel` toca o arquivo do quadrinho inteiro, limpo, junto das outras vozes, e o murmúrio
  daquele quadrinho fica quieto. O `falas.ts` agora lê também os quadrinhos com `who` de `story.ts`, `off-days.ts`
  e `main.ts` (38 quadrinhos, 8 personagens; `${name}`/`${first}` viram JUVENAL, a matrícula é lida letra a letra).
  O `--clonar` pula quem não tem referência. Clonados primeiro Dulce, Rosália e Juvenal; minutos depois o dono
  mandou as referências de Ozias, Kaminski, Bilé, Vidal e da mulher, e os 38 quadrinhos ficaram com voz. Conferido no
  Chrome headless: o quadrinho com arquivo toca o arquivo; sem arquivo, murmura. 1 teste novo.
  Tentado e desfeito (15/12, 19h): tirar da fala a vírgula antes de quem é chamado ("deixa ele puxar Ozias") e
  regravar 22 falas. O dono ouviu: "ficou pior". Voltaram as gravações com a vírgula.
  Depois (dono: "escrever de um jeito que a inteligencia leia mais parecido com o que a gente fala", "um
  eeeiiinnn"): medidas as pausas dentro de cada arquivo (silencedetect), 23 falas com pausa longa. As piores
  ganharam um jeito de falar em `SAY_INSTEAD` (heeein, pousooo, frases emendadas, puxá/descansá; a tela não muda) e
  cada uma das 23 foi gravada 3 vezes (sementes 7, 3, 42), ficando a de pausa mais curta (`scripts/voz-tomadas.py`).
  Amostra antes/depois em brasas-teste/voz-radio/antes-depois.wav. Dono: "ficou bom demais"; só a do gato
  ("que pouso! nem acordou o gato") voltou para a primeira gravação, que ele achou melhor.
  Página para ouvir todas as falas (dono: "precisa caçar os barulhos estranhos, mas como eu vejo no jogo?"):
  `apps/spike/ouvir-vozes.html`, só no servidor de teste (o build leva só o index.html).
  Lista do dono ouvindo a página (números dela): 2 "tróço" (O aberto); 3 e 12 mudam na tela também ("TÁ BOM,
  JUVENAL... A CARTEIRA", "DESCENDO RÁPIDO, BRASA... LEVANTA ESSE NARIZ!"); 5, 8 e 60 em tom de pergunta; 6 "einnn";
  14, 15 e 22 dizem a tecla de fábrica (C, G, "éle", o espaço) em vez de "a tecla vermelha"; 38 "ôlho"; 73 e 74 como ele
  falou; 82 "séca"; 44, 66 e 75 com barulho no fim, regravadas. 3 versões de cada em
  brasas-teste/voz-radio/escolher-versoes.wav; ele escolheu (2A 3C 5B 8A 12B 14B 15C 22C 38C 44C 60C 66B 73C 74B
  75B 82C; A, B, C = sementes 7, 3, 42). "Tem muito barulho estranho no final das frases": `scripts/voz-cortar-fim.py`
  acha, com um reconhecedor de fala (faster-whisper small), o menor começo do arquivo em que a última palavra ainda
  é ouvida e corta o resto com um fade. 34 das 122 falas cortadas (até 2 s de ruído); a transcrição antes e depois
  conferiu cada uma (a 87268155 perdia o fim de "prestações" e ficou como estava).
  Depois (16/12, dono: "quero as vozes somente durante o voo"): a fotonovela voltou ao murmúrio; os arquivos e o
  GameAudio.sayPanel ficam, sem uso.
  Rádio um tiquinho mais rádio (16/12, "pode aumentar um tiquinho o efeito de radio"): banda 500 Hz–2,5 kHz
  (era 400 Hz–2,8 kHz), saturação tanh 3 (era 2,2), chiado sob a fala 0,034 (era 0,024).

- **Jogo em inglês** (15/12, "quero que o jogo seja em ingles tbm, é dificil, escolher a lingua tem que ser
  bandeirinhas, pode ser no menu de entrada do jogo, e as atualizações tbm"; bandeira dos EUA, escolha do dono).
  `game/lang.ts`: `lang()`, `L(pt, en)`, `pick(pt, en)`, `switchLang()`. O idioma fica em `brasas.idioma`; sem nada
  guardado, `navigator.languages` decide (pt-* é português, o resto inglês). As bandeirinhas são desenhadas em código
  (22x15) no título; a do idioma em uso tem moldura creme. O clique guarda a escolha, marca `brasas.trocouIdioma` no
  sessionStorage e recarrega: o `index.html` pula a abertura e o `main.ts` pula o aviso, direto no título (muito texto
  é montado quando o módulo carrega, então recarregar é o jeito seguro). Uns 900 textos em 30 arquivos viraram
  `L('pt', 'en')`, os dois lado a lado para revisar. Inglês americano, o rádio curto e mandão ("LAND IT"), os nomes
  como estão (Seu Ozias, Dona Dulce, Juvenal "Brasa"), R$ e as datas dd/mm do jeito do Brasil. Os pontos cardeais
  viram N/E/S/W. Chaves que também são texto passam por `L` dos dois lados; o extrato aceita as linhas nas duas
  línguas (um save guarda as palavras do idioma em que foi feito). `tsconfig`: `allowImportingTsExtensions`, para os
  módulos puros dos testes importarem `./lang.ts`. Testes novos em `test/lang-en.test.ts` (o rádio até 26 letras, a
  previsão até 22, as folhas da história e das cartas). Conferido num clone limpo: typecheck, 200 testes, build e
  capturas no Chrome headless do título, do aviso, do hangar, da bancada, da caderneta, do quadro e da cabine em
  inglês, e da troca de bandeira. Ficam em português: o painel de depuração (H) e as artes com palavras pintadas.

- **Cartinha de novidades** (15/12, "quero criar um role para essas atualizações no jogo, no prestes fizemos uma
  cartinha"). Como no Prestes (`VersionNotes.tsx` e `changelog.ts` de lá): `CHANGELOG.md` e `CHANGELOG.en.md` na raiz,
  lidos no build com `?raw` (`src/raw.d.ts`) e partidos por versão (`game/changelog.ts`, o parser do Prestes). Na
  tela de título, um envelope desenhado em código no canto de baixo à direita, ao lado da versão; o clique abre a
  folha (`game/version-notes.ts`) no próprio canvas do título, nas letras do HUD, com rolagem (roda, setas, PgUp/PgDn,
  Home/End) e X, Esc, Enter ou clique fora para fechar. O ritual: versão que o jogador ainda não leu põe um lacre
  vermelho e NOVO! no envelope até a cartinha ser aberta (`brasas.novidades-lidas` no localStorage). Primeira visita
  sem jogo salvo conta como lida. A língua vem de uma função no construtor (`'pt'` por enquanto). Testes
  (`test/changelog.test.ts`): o parser, os dois arquivos com as mesmas versões e o mesmo número de linhas, a mais nova
  igual à do título, toda letra desenhável pela fonte do HUD (sem aspas duplas nem ponto e vírgula), a quebra de linha
  e o lacre. Conferido num clone limpo: typecheck, 195 testes, build `/brasas/`, e capturas no Chrome headless em
  português e em inglês, sem erro no console.
- **Assistência e rádio menor** (15/12, feedback dos testadores do dono: "tela muito grande do rádio na missão de
  teste"; "faltam indicadores no ar, para mostrar o caminho, a curva, e a primeira missão toda assistida"; o dono
  propôs o botão no MENU, para todas as missões). Branch `assistencia`.
  - **Rádio:** o balão (`game/radio-bubble.ts`) desenhava a fonte 5 × 7 com cada pixel dobrado; numa tela 1080p cada
    letra tinha 42 px e a linha chegava a ~900 px. Agora a letra tem o tamanho da prancheta (21 px a 1080p), o retrato
    22 px em vez de 32, a linha no máximo 200 px de arte e o rabicho menor. O balão ficou com metade da largura.
  - **ASSISTÊNCIA: CAMINHO NO AR** (MENU > CONTROLES, primeira linha; `settings.assist`, ligada de fábrica e também
    para quem já tinha `brasas.config`). No ar e na corrida de decolagem, uma fila de bolinhas low poly a cada 15 m
    mostra para onde voar. Bolinha, e não seta: a seta deitada sumia de perfil vista da cabine. As cores: branco e
    laranja (as bandeiras do Tião e do Neném) no caminho e na curva, verde na faixa (o verde do radioaltímetro) e creme
    na final. Um brilho corre pela fila no sentido do voo. A próxima faixa, depois da curva, vem mais pálida e menor.
    Alturas: 5 m sobre a lavoura na faixa, 25 m na curva, descendo até a faixa na entrada; na final, ~3° até a
    cabeceira. Nenhuma a menos de 30 m do avião. Não é HUD na tela: fica no mundo e some com a opção desligada.
  - **A rota** (`game/assist-path.ts`, puro): caminhos de Dubins (o mais curto com curva de raio mínimo, 170 m, uns 50°
    de inclinação a 50 m/s), então é uma curva que o avião faz. Fora da faixa: até 150 m antes da ponta mais curta da
    próxima faixa (`cockpit.swathGuide`), e a faixa inteira. Em cima da faixa: o resto dela e a curva em gota até a
    vizinha, no outro sentido (para faixas a 19 m, Dubins dá o "bulbo" de ir, contornar e voltar). A faixa em voo fica
    a mesma até a ponta, mesmo com o croqui já mostrando a próxima. Com o contrato pronto (`contractDone`) ou a calda
    seca: a volta até a final (700 m) da cabeceira mais perto, em qualquer pista. A rota fica parada no mundo e só é
    refeita quando o avião se afasta 45 m dela, o alvo muda ou ela acaba.
  - **Ajuste do dono, no mesmo dia** ("as bolinhas não consideram a decolagem, então você já tá devendo, e a curva
    tem que prever só o uso do mouse, é para jogadores iniciantes"): no chão, numa pista e alinhado, o caminho começa
    pela decolagem (`roll`, bolinhas a 1,5 m no eixo da pista, e `climb`, 600 m retos subindo até 40 m) e só depois
    vira para o serviço; vale até passar a subida ou os 40 m de altura, e não na corrida de um pouso com o serviço
    feito. O raio das curvas foi de 170 para 230 m: o instrutor pede 0,6 × o desvio da mira em giro, então 230 m a
    50 m/s pede a mira uns 21° à frente do nariz (uns 48° de inclinação), e 170 m pedia 28°, perto do limite de 60°.
    A gota entre faixas ficou com ~1,7 km (uns 34 s); o pedaço mostrado foi para 2,6 km. No chão as bolinhas aparecem
    só em cima de uma pista ou rolando. Testes: 9.
  - **Arcos e mão na mira** (15/12, 17h, o dono voou: "ainda não consegue seguir as bolinhas"; "e se ficar só na
    aproximação do campo?"; "como se fossem arcos para passar dentro?"; "acertar a primeira e soltar o mouse, é só
    apertar o espaço para borrifar?"). As bolinhas viraram **arcos** quadrados de 16 × 10 m, um a cada 60 m, presos
    no mundo (`PathPoint.s`), e só aparecem na aproximação (400 m alinhados com a faixa; branco e laranja), na faixa
    (verde) e na final (creme); a ida, a curva em gota e a decolagem continuam planejadas, mas não aparecem
    (`SHOWN`). A aproximação vem a 30 m, por cima dos eucaliptos de 20 m que ficam 60 m antes do T1, desce a 22 m na
    borda e chega à altura da barra 100 m dentro da faixa. A **mão na mira** (`main.ts`, `ASSIST_*`): com o avião a até
    600 m da linha dos arcos e rumando a menos de 75° dela, a mira vai a um ponto 160 m à frente na linha
    (`AssistPath.lineCarrot`, perseguição pura, com o desvio do vento por `crabbed`), e a altura por um alcance de
    70 m. Mexeu o mouse, ela espera 0,6 s e volta devagar; não age no chão nem baixo na final. A primeira versão
    seguia a curva invisível de Dubins e, no teste, deu uma volta grande e bateu. Medido no Chrome headless, sem mouse,
    com potência: de 550 m antes, 70 m ao lado e 20° fora, o avião passa a 31 m sobre os eucaliptos, mergulha e voa a
    faixa inteira a 3–7 m de barra, a menos de 5 m da linha. Depois da faixa ele segue reto: a curva é do jogador.
  - **Dois arcos por dentro** (15/12, noite; o dono: "garanta que precisa realmente passar dentro do retângulo para
    ele assumir"; "ele deveria acertar os dois primeiros, pq aí garantimos que o avião não está vindo numa
    diagonal"). A mão só pega a linha depois de o avião cruzar **dois arcos seguidos** dela por dentro
    (`AssistTrail.through`: o plano do arco cruzado entre um quadro e o outro, dentro de 16 × 10 m; cruzou do lado,
    por cima ou por baixo, a conta volta a zero; `ASSIST_GATES` em `main.ts`). Antes disso a passagem nunca era vista:
    o arco a menos de 8 m do avião saía da lista junto com o desenho, bem no quadro em que ele passava. Na primeira
    missão, um passo novo do rádio depois do rumo (`arcos`, só com a assistência ligada): "PASSA DENTRO DE DOIS ARCOS /
    E SOLTA O MOUSE, BRASA."; passa quando a mão pegou ou em 45 s. Medido no Chrome headless: alinhado, a mão pega no
    segundo arco; 25 m ao lado, nada até o avião entrar nos arcos.
  - **Testes:** `test/assist-path.test.ts` (7): Dubins chega no ponto e no rumo pedidos em 300 casos; ida, faixa e
    curva; a curva para a faixa vizinha; a faixa segura enquanto o croqui muda; a final; as marcas paradas no mundo.
    Conferido num clone limpo: typecheck, 197 testes, build `/brasas/` e capturas no Chrome headless (fora, cabine,
    de cima, o MENU e o balão), sem erro no console. Gancho: `__brasas.assist(on?, lineUp?)`; `lineUp` põe o avião
    30 m antes da próxima faixa, para as capturas.

- **Travou depois do teste, online** (13/12 à noite, o dono no gamestudio42.com.br/brasas: "quando passei do teste
  começou a dar pau nos textos e travou, nem quando aperto F5 destrava"). Causa achada no console do build publicado:
  a fala da fotonovela (`syllable` em `game/audio.ts`) começava o vibrato até 0,2 s antes da sílaba; com o som recém
  ligado (o relógio do áudio perto de 0) o horário dava negativo e o navegador lançava `RangeError`. O erro matava o
  laço da fotonovela no meio da palavra ("AQU"), e como a fala não se pula enquanto digita, o clique não fazia mais
  nada. A cena da carteira, logo depois do teste, é a primeira fala longa. Consertos: o vibrato nunca antes do relógio;
  `murmur` e `speak` engolem erro de som (a letra segue muda); a fotonovela segue mesmo se o som falhar; o laço do jogo
  pede o próximo quadro antes e só registra um erro, sem parar; save com campo faltando ou NaN vira slot vazio
  (`isSave`, com teste); CONTINUAR com save que não carrega começa jogo novo em vez de travar; `?limpar=1` (no
  `index.html`, funciona mesmo se o jogo não sobe) apaga saves, ajustes e o cache do mundo deste navegador.
  Não consegui reproduzir a trava exata do dono (o save dele não estava neste PC); o erro, sim, apareceu no build publicado.


- **Verificação completa e o final na manhã** (14/12, "jogue tudo... a campanha é jogada de ponta a ponta? o
  dinheiro está balanceado?"). Todos os lugares de todas as cenas abertos pelo jogo (hangar, vila, peças, bar,
  cooperativa, casa), as cartas 1 a 4, receber pagamento, fiado, reforma 2 para 3, parcela e PAGAR TUDO, prancheta,
  pausa, ajuda, e noites dormidas do dia 23 ao 30, sem erro no console. Achado: com tudo pago antes do dia 27, a tela
  10 só vinha num pouso no hangar; a manhã agora passa pelo `story('hangar')` (`endOfDayReceipt` em `main.ts`) e o
  final toca na manhã do dia 27. Bocas por expressão (`MOUTH_SHIFT` em `portraits.ts`): Juvenal, Dulce e Rosália
  mexem a boca em todos os rostos, na fotonovela e no balão do rádio. Conta do dinheiro e lista de telas no parecer.

- **Revisão da primeira versão** (madrugada de 14/12). Build limpo num clone novo, todas as telas jogadas no build
  de `/brasas/` com capturas, o teste, a carteira e os quatro cenários. Consertos: a boca do Juvenal só sobre o rosto
  neutro, a frase do rádio limpa com ordem ou dia novo, a tela da batida cabendo, as palmeiras da cidade, o
  `.gitignore` das pastas locais e os prints do README. O `main` avançou até o `mapa-mvp`. Parecer em
  `docs/PARECER-0.1.0.md`.

- **Cenários de teste** (13/12, "se quiser fazer um save para eu testar outras coisas"). `?cenario=<nome>` (só com as
  ferramentas de debug: dev ou `?debug=1`): o botão da abertura começa ali, no hangar, sem mexer nos saves.
  `teste-feito` (dia 1, Seriema velho, capítulo 2), `novembro` (dia 12, estágio 1, capítulo 3, duas cartas),
  `fevereiro` (dia 23, estágio 2, capítulo 4, quatro papéis), `final` (dia 27, estágio 3, dívida paga: a tela 10).
  Caixa e dívida são chutes. Conferido `fevereiro` no navegador (DIA 23, R$ 4.000, estágio 2).

- **Motor sobe com a manete** (13/12, "acelerado no máximo parece que o barulho do motor é mais baixo"). Medido fora
  do navegador (o worklet rodado no node): o boxer cai ~2 dB da metade ao máximo (a saturação). `boxerLift()` em
  `engine-voice.ts`, 0,7 a 1,6 pela manete: agora parado -14 dB, no ar baixo -6, metade -4,6, máximo -3.

- **O rádio fala uma vez só** (13/12, "não precisa ficar repetindo... fica repetindo sem parar até você fazer"). O passo
  do voo guiado é dito uma vez quando chega (`tutorialSaid` guarda o id do passo, não há mais a repetição de 40 s) e
  fica no display até o próximo. `cockpit.say()` com a mesma frase só a mantém, sem falar de novo; a frase dita não
  some mais depois do tempo, só com outra frase ou com o TROCA. As dicas só giram com nada dito, e cada dica fala
  (voz e balão) só na primeira vez que aparece.

- **Batida no teste voltava para o lote 1 do Kaminski, de avião novo** (13/12, jogando o dono). A batida põe de volta a
  manhã gravada em `brasas.dia`, e o NOVO JOGO (`beginCampaign`) não gravava essa manhã: valia a da abertura da página
  (contrato 0, o lote 1, e a conservação que estivesse guardada). Agora `beginCampaign` e `loadState` chamam
  `startDay()`, e a batida no teste recomeça o voo guiado (`tutorial.reset()`). Conferido no navegador: depois de
  `bater()` o contrato continua o do teste e o passo volta a "inicio".

- **Motor mais alto** (13/12, "o volume do motor achei baixo, o vento gostei"). `audio.ts` `ENGINE_LIFT` (+4,4 dB) nas
  três vozes do motor; o vento, a barra e o resto ficam como estavam. Um limitador suave no fim do master (-3 dB)
  segura o pico quando motor, batida, buzina e música somam. Não ouvido aqui (sem som no PC).

- **Alavancas maiores** (13/12, "pode aumentar... mais a da velocidade"). A pega da manete foi de 68 para 120 px finos
  (30 pixels do painel, o dobro do trilho) e a bola de 40 para 56 (14 pixels); as duas passam para os lados do rasgo.
  Os canvas cresceram (`THROTTLE_PAD`, `BOOM_PAD`) e os meios (`GRIP_MID` 22, `BALL_MID` 28) acompanham.
  Depois ("tá passando para baixo"): o curso da pega é o trilho menos a altura dela, então ela fica inteira no poço
  e não cobre mais a velocidade embaixo.

- **Gente do bar maior de novo** (13/12, "ainda achei pequeno"). Em `scripts/hud-hangar.py` o dono foi de 100 para
  114 px e a mesa de truco de 150 para 174 (1,5x do primeiro corte). `hangar.ts`: o dono em (278, 96), com as mãos
  ainda no balcão; a mesa em (30, 186), com o pé no chão da tela; as áreas de clique acompanham.

- **Alavancas do GPT no painel** (13/12). `scripts/hud-alavancas.py` recorta do magenta de `geradas/alavancas.png`
  a pega em T da manete (`public/hud/cabine/manete-hd.png`, 68 px) e a bola vermelha da barra (`bola-hd.png`, 40 px),
  em 4 pixels finos por pixel do painel, como a fechadura. `cockpit.ts` `drawHandles()` põe cada uma num canvas
  próprio sobre o poço: a pega anda com a manete no trilho, a bola fica em cima com a barra fechada e embaixo aberta;
  a haste entra no rasgo e some no pé do canvas. Na cabine 3D ficam as desenhadas. tsc 0, 188 testes.

- **Segredo da Dulce pela safra inteira** (13/12). `LETTERS` ganhou `from` (o dia) e `name`; agora são 5 papéis
  (carta 1976 e recibo do Bilé novos), em `LETTER_SPOTS` 1 a 5 (3 no caixote do gato e 4 no quadro de cortiça,
  posições estimadas na arte). `GOSSIP` tem `from`. `screensFor` só dá a tela 10 a partir de `END_DAY` (27); antes,
  com tudo pago, o objetivo diz "TUDO PAGO. MAS O OZIAS ANDA CALADO...". Teste novo: o estágio não adianta o
  calendário. 188 testes passam.

- **Os 7 sons do Freesound** (13/12, aprovados pelo dono): baixados como prévias HQ pelo navegador do app num zip,
  guardados em `geradas/sons-freesound/` (fora do git), feitos em `public/audio/sfx/` por `scripts/sfx-freesound.py`:
  vento, barra, estática e buzina em loop sem emenda; batida, toque e clique como golpes. Todos CC0, listados no
  `REUSE.md`; os créditos da confissão do autor ganharam a linha do Freesound. Conferido que carregam e decodificam
  (sem tocar som). O dono ouve e diz se algum volume destoa.

- **Revisão dos textos e o segredo da Dulce** (13/12). O segredo está em `docs/jogo/dulce.md`. Trocas, arquivo por arquivo:
  `story.ts`: tela 3 "AO SUL DA PISTA" (era "DO LADO"); tela 4, o Juvenal pergunta se o avião voa e a Dulce,
  saudosa, planta a pista; tela 10 com a confissão do Ozias e a volta da Dulce ao ar; cartas 1973, 1978 e Natal de
  1979, sem "RASCUNHO" (o avião é verde com faixa creme, como na arte, e não amarelo). `off-days.ts`: a quermesse é
  em outubro, então arrasta-pé em vez de quadrilha e sem bandeirinha (que no jogo é o sinaleiro); "CIDADE GRANDE".
  `tutorial.ts`: chave e luzes numa frase só; "NA CORRIDA"; "RADIOALTÍMETRO" em vez de "rádio". `hangar.ts`: fofoca
  com pistas da Dulce e do Vidal; "HOPPER" virou "TANQUE". `cockpit.ts` (dicas do rádio) e `main.ts` (falas): a
  Rosália e a Dulce falam no imperativo do rádio (POUSA, DESCE, FECHA, PASSA), "NEM NA MATA DA BEIRA", "DESLOCA A
  FAIXA CONTRA O VENTO", "LEVANTA ESSE NARIZ", "JÁ SÃO 15:30". Cartas conferidas na largura da arte (cabem).
  188 testes passam. Typecheck e build não rodam na VM; só strings mudaram.

- **Manche com a arte do dono** (13/12, "dá para aproveitar esse manche?"; `geradas/manche.png`). `scripts/hud-manche.py`
  tira o magenta e reduz para 10 × 44 (`public/hud/manche.png`). `drawStick()` o desenha no poço do manche, com o pé
  na bota, inclinando 3° por passo de rolagem e subindo com o empurrão (as mesmas contas do desenho antigo, que
  fica como reserva). Visto no navegador parado; a inclinação não foi vista (no chão, sem motor, o manche não se
  mexeu com o teclado simulado).

- **Toca-fitas no painel 2D** (13/12; arte do dono, `geradas/walkman.png`). `scripts/hud-walkman.py` recorta os
  dois estados (desligado, tocando com notinhas) na mesma caixa, 42 × 40, em `public/hud/walkman-0|1.png`. Na vista
  de fora fica com o pé na borda do painel, entre o horizonte e o radioaltímetro (na ponta do rádio ficava sob a
  dica F1 e fora de janelas estreitas). Clique = B = `toggleRadinho()` (`CockpitActions.toggleMusic`), o mesmo
  `settings.music` do hangar e da cabine 3D; `CockpitState.musicOn` escolhe o desenho. Some na cabine 3D, que tem o
  radinho no quebra-sol. Conferido no navegador sem som: clicar troca o desenho e o ajuste (o ajuste foi desfeito).

- **Painel 2D novo** (13/12; arte do dono, `geradas/painel 4 estados.png`, do gabarito `painel-4-estados-gabarito.png`).
  `scripts/hud-painel-v2.py` recorta as 4 faixas (a mais gasta em cima = estado 0), reduz para 634 × 76, pinta os
  poços de escuro e faz a borda espelhando a ponta esquerda. O `L` de `cockpit.ts` foi medido na arte: mostradores
  r 23 em 43/105/167; COMB. e CALDA viraram mostradores redondos de ponteiro (`gauge()`, r 10, em 258 e 288, y 26),
  numa coluna só com a chave (`L.parts.gauges`); chave em (273, 57) também em `cabin3d.ts`; rádio, régua, lâmpadas
  ajustados. O radinho que o GPT fez ao lado não foi usado. Conferido no navegador (vista de fora).
- **Vila: casa e galpão** (13/12): a casa da varanda saiu de cima da rua de terra; o galpão de telhado vermelho com o
  avião virou o galpão redondo e vazio da outra vila (`geradas/vila colada.png`), em `scripts/vila-v2-arte.py`.
- **Bar** (13/12, "os carinha tão pequenos demais"): dono 76 → 100 px e mesa de truco 116 → 150 px
  (`scripts/hud-hangar.py`), pés no mesmo lugar; áreas de clique ajustadas.

- **Vila v2 com a arte do dono** (13/12, madrugada; dono: "cansei do GPT", "vc consegue ajustar essa imagem?").
  Das duas imagens, `geradas/cidade teste.png` seguia a planta do 3D (hangar e pista no canto, ferro-velho com o
  avião, bar com toldo, cooperativa com silos ao sul da rodovia, pensão com antena, torre vermelha, rio com ponte);
  a outra, colada no chat, era mais bonita mas trocava lugares. O GPT deixou em branco a faixa de cima e o canto de
  baixo à direita (as áreas "livres" do gabarito). `scripts/vila-v2-arte.py` continua o rio no canto (a faixa de cima
  dele deslocada 42 px para a esquerda, com costura suave), corta a faixa de cima e a largura para 16:9 pela
  esquerda, e reduz para 640 × 360 em `public/hud/vila-v2.png` (no lugar da colagem). `VILLAGE_V2_PLACES` medidos
  nessa arte. Conferido no navegador com `?vila=v2`: a arte carrega e o rótulo da praça aparece no lugar.
- **Chave e chaveiro no painel 2D** (13/12; dono: "na vista da cabine até apareceu, mas quero na outra vista
  também"). O painel 2D (câmera externa) desenhava a chave em código. Agora usa os mesmos arquivos da cabine 3D
  (`public/hud/cabine/`), reduzidos uma vez: a fechadura e o miolo com a chave em 18 px (o vão entre os tubos), o
  miolo gira um quarto com o motor ligado, a luz verde no canto de cima; o pino e a fita pendem parados da chave só
  no 2D (na cabine 3D o mesmo canvas é o painel e o chaveiro 3D balança por cima). Achado: as colunas dos tubos
  (`L.parts.fuel` e `calda`) invadem a da chave e a apagavam quando o nível mudava; a chave agora redesenha junto.

- **Balão de rádio** (13/12, dono: "e se ele aparecesse como um balão um pouco acima do hud"; "pode ter um balão
  típico de conversa de rádio"). `game/radio-bubble.ts`: a cada fala nova do rádio, um balão de quadrinho um pouco
  acima do painel, à direita, com o texto inteiro na fonte da conversa (Pixelify, cai para a fonte pequena se ela não
  carregou), papel creme, borda escura de 1 px quebrada em tracinhos (o "elétrico"), rabicho em raio em zigue-zague
  até o visor do rádio, retrato de 32 px à esquerda com a boca pelas folhas de boca (`<quem>-boca-<m>.png`) no ritmo
  do murmúrio (15 letras/s) e fechada no fim, ondinhas no canto, tremor de 1 px no primeiro meio segundo. Some 3,5 s
  depois da fala (no máximo 14 s). Some com a prancheta, a pausa, o hangar, o título e a fotonovela; a primeira fala
  da sessão não abre balão. O visor continua com as 2 linhas que cabem. Tempo, boca e quebra em `game/radio-line.ts`
  (puro, 3 testes). Gancho: `__brasas.radio(['linha 1', 'linha 2'], 'rosalia')` faz alguém falar.

- **Telas novas para gerar** (este commit), pedido do dono: o levantamento do que veio de novo e não estava previsto.
  - **Clima:** a thread do clima já tinha posto as telas 10 a 14 no `docs/arte/geracao/GERAR-EVENTOS.md`.
  - **Dias sem voo:** entraram as 15 a 18, **opcionais**, porque o dono ainda não decidiu sobre esses dias. São a
    oficina com o Seu Ozias num dia de chuva, a pescaria no rio, a quermesse na praça e levar a Dona Dulce à cidade.
  - **O que não pede arte:** o voo de teste usa as telas 3 e 4 e retratos que já existem. Asfalto, trânsito e a
    ajuda da placa de vídeo são feitos em código.

  (O dono depois aprovou os dias sem voo: ver acima.) `para-gerar-eventos/GERAR-EVENTOS.md` foi atualizado; as fichas pedidas já estavam lá. O `GERAR-TUDO.md` aponta
  para tudo isso.

- **Suno nos créditos** (commit `1610261`), pedido do dono: a confissão do autor (a segunda folha do aviso) diz
  "AS IMAGENS SAÍRAM DO GPT; A MÚSICA, DO SUNO." O Suno entra na exceção à regra das marcas, ao lado do GPT e do
  Claude. A trilha está em planejamento com o dono: 10 faixas instrumentais do Suno, de 5 prompts com 2 versões
  cada. Os prompts ajustados ficam em `para-gerar-eventos/TRILHA-SUNO.md`.

- **Tocador da trilha** (este commit), o dono escolheu montar já, mudo até as faixas chegarem. Cinco momentos
  (quarto do Juvenal, manhã de sol, chuva, serviço, susto), A e B alternando, crossfade de 3 s, silêncio entre as
  faixas e VOLUME DA MÚSICA no MENU. Regras em `game/music.ts` (5 testes), tocador em `game/audio.ts`, ligação em
  `main.ts` (`updateMusic`). `scripts/musica.py` converte `geradas/musica/*.mp3` para `public/audio/music/`. Tudo
  em `docs/jogo/som.md`, seção Trilha. Visto no navegador com o volume geral em 0: de manhã, com céu limpo, tocou
  `manha-b` (faixas de silêncio pelo gancho `musica(8)`).

- **As 10 faixas do Suno no jogo** (este commit). O dono mandou canto e manhã em mp3 e chuva, serviço e acalmar
  (o susto) em vídeo, duas versões por arquivo. `scripts/musica.py` separa os pares, corta o fim do vídeo da chuva
  (o começo de outra música), nivela e comprime: de ~94 MB para 9,5 MB, Opus mono 40 kbps em
  `public/audio/music/*.ogg`. Os originais ficam fora do git. O susto agora vale por 60 s (era 20): a música de
  acalmar tem 3 min e não deve ser cortada logo pela do serviço. Visto no navegador com o volume geral em 0: as
  10 faixas carregam e no hangar tocou `canto-a`.
  - **O dono deve ouvir** no PC dele (eu não toco som lá).

- **As 15 telas que faltavam, no jogo** (este commit). O dono gerou todas (4 a 18). Estavam em `geradas/`, 11 com
  crases no nome (`` `evento-bateu.png`.png ``): renomeei. `scripts/hud-geradas.py eventos` converte tudo.
  - **4 e 5:** os quadros do fim do dia (hangar e casa).
  - **6 a 8:** a tela escura do 16:30, da batida e do perdido agora mostra a imagem em cima do texto e fica 5 s
    (era 2,6 s; sem imagem continua 2,6). `darkScreen(text, art)` em `main.ts`.
  - **9:** a folha do aviso e da confissão é a prancheta do dono (`public/hud/folha-aviso.png`), com o texto nas
    linhas. Usa a fonte grande quando cabe e tem todas as letras (o "@" do GITHUB não tem: a confissão fica na fonte
    pequena).
  - **10 a 13:** a manhã do dia marcante abre com a imagem e a Dona Rosália dizendo o boletim (slot que a thread do
    clima deixou em `morningPanels`).
  - **14:** PREVISÃO DE AMANHÃ (casa) e NOTÍCIAS E CLIMA (vila) abrem o quadro: o termômetro marca a máxima, o
    higrômetro a umidade do meio-dia, o bilhete a previsão. Arte em `public/hud/lugares/previsao.png`, áreas em
    `AREAS.previsao` (`place-sheets.ts`); a folha é `forecastSheet` em `hangar.ts`.
  - **15 a 18:** os dias sem voo já apontavam para essas imagens; agora elas existem.
  - **Título:** CONTINUAR e NOVO JOGO usam o botão largo da prancheta, em vez do cartão liso. O dono perguntou se
    precisava gerar botões: não precisa.
  - Friagem e cidade tinham perdido a borda no corte automático (o céu azul parecia a faixa ciano do gabarito).
    Corrigido a pedido do dono: `painted()` só procura a moldura quando há as faixas cinza ou a linha branca do
    gabarito; as telas pintadas de ponta a ponta ficam inteiras.

- **Juntado no master** (13/12, pedido do dono: "depois a 1 e a 2"). Antes, o build de verdade numa cópia limpa do
  repositório (fora do PC, `pnpm install --frozen-lockfile`): `pnpm typecheck` 0 erros, 167 testes passam,
  `pnpm build` ok (35 MB em `dist`). O `master` estava 0 commits atrás: avançou até o `mapa-mvp` (fast-forward,
  só a referência; o `mapa-mvp` continua sendo o branch aberto). **Sem remoto, nada enviado.**

- **Preparado para a Game Studio 42, só local** (este commit). Ver [PUBLICAR.md](PUBLICAR.md): build com `BASE_PATH`
  (`src/env.ts`), ganchos de teste só no dev ou com `?debug=1`, workflows de CI e de GitHub Pages, `pnpm release`
  (ZIP do servidor de jogos), `gs42.json`, README em inglês (o antigo virou `docs/LEIA-ME.md`), `LICENSE` e
  `LICENSING.md`. As decisões do dono (onde publicar, a licença da música do Suno, `main` ou `master`, versão,
  idioma, prints) estão listadas lá.
  - **O dono decidiu (13/12):** GitHub Pages; a música do Suno fica (o jogo não é vendido); o branch principal é
    `main` (renomeado do `master`, os workflows e o README já dizem `main`); versão `0.1.0-alpha`.
  - **"Não ouço o jogo" (13/12):** o código do som estava bom (no navegador embutido, depois de um clique de verdade,
    o contexto fica `running` e o `canto` toca). A aba do navegador embutido estava em `?som=0`, das minhas
    sessões de teste, e isso desliga todo o som. Voltei a aba para `http://localhost:5199/` e apaguei o
    `brasas.volume` de teste. No Chrome do dono, conferir MENU > VOLUME GERAL.

- **Abertura, som e tela inicial** (13/12, pedidos do dono, um commit):
  - **Abertura da Game Studio 42** como a do Prestes: o vídeo `public/opening/gamestudio42.mp4` (e o logo `.webp`,
    copiados do Prestes) num `#ident` no `index.html`, com `gamestudio42.com.br` e `github.com/gamestudio42` embaixo.
    Clique ou tecla pula; 4 s no máximo se não tocar. Sem som com `?som=0` ou VOLUME GERAL 0. Pulam: `?abertura=0`,
    `?titulo=0`, `?hangar=0`, navegador automatizado e movimento reduzido. O domínio `gamestudio42.com.br` é a
    página do estúdio, e os jogos do Pages abrem nele (`/sitio/` é o Sítio): o BRasas vai abrir em
    `gamestudio42.com.br/brasas/` sem nada a mais (ver PUBLICAR.md).
  - **Aviãozinho no carregamento:** a Seriema em pixel (SVG no `main.ts`, `LOADING_PLANE`) voa sobre a barra e
    pulveriza; a parte cheia é a faixa feita.
  - **Texto e bocas mais lentos:** `TYPE_RATE` 30 → 18 letras/s, `MOUTH_RATE` 7 → 4,5, `MOUTH_HOLD` 0,09 → 0,15
    (`game/portraits.ts`). O rádio fala no ritmo de antes (`RADIO_SPEAK_RATE = 15` no `main.ts`).
  - **"Continua mudo":** o som só ligava no primeiro gesto e largava os ouvintes logo. Se o navegador não contasse
    aquele gesto (Shift, Alt-Tab, toque) o contexto ficava suspenso para sempre. Agora `GameAudio` escuta
    pointerdown, pointerup, keydown, touchend e click até o contexto estar `running`, pedindo `resume()` a cada um
    (menos com o jogo pausado). A abertura também comia a primeira tecla (`stopImmediatePropagation` na captura do
    window); agora só `stopPropagation`. Se ainda ficar mudo, falta saber em que navegador ele joga.
  - **CONFIGURAÇÕES na tela inicial:** botão embaixo de CONTINUAR/NOVO JOGO (e Esc no título). Abre a prancheta
    só com a aba MENU (`clipboard.solo`), por cima do título (z-index 31), sem SAIR DO JOGO, sem pausar o som.
  - **Música desde o começo:** a fotonovela e a tela escura dos eventos contam como "no chão" para a trilha
    (`updateMusic`), como o título e o hangar: toca o `canto` (ou `chuva`). Conferido: no título, `canto-b` toca.
  - **Mouse sem clicar:** sair do hangar e qualquer tecla em voo (menos Esc, C, P, M, Enter, H, Tab) pedem o
    pointer lock (`grabMouse`). O clique continua valendo. O navegador embutido não dá pointer lock nenhum, então
    isso só se confere no Chrome do dono.
  - **Debug vira joaninha:** o cartão "H: DEBUG" do painel virou uma joaninha em pixel (`drawLadybug` no
    `cockpit.ts`), clicável, só onde há ferramentas de debug (dev ou `?debug=1`); antes aparecia até na versão
    publicada. O painel de debug ganhou a madeira da prancheta.
  - **Falas presas ao que está na tela** (13/12, "as falas falam com o tempo, independente de onde está"): o rádio
    do painel girava as linhas por relógio mesmo com a fotonovela, o hangar ou o título por cima, e falava as
    linhas novas embaixo deles. Agora, com uma tela por cima, o rádio fica parado (`cockpit.radioHeld`), não fala,
    e a fala que estava tocando para (`audio.hush()`). A linha nova é falada quando o painel volta. Na fotonovela
    cada letra que aparece é a fala (como antes); quadros sem personagem (o papel, o narrador) não têm voz.
  - **"@" na fonte pequena** (`pixel-font.ts`): o aviso mostrava "GITHUB ?PARZEWSKI".
- **Mais pedidos de 13/12** (um commit):
  - **Áreas de clique conferidas com a arte** nas 6 cenas (hangar, vila, ferro-velho, bar, cooperativa, casa),
    desenhando as caixas por cima de cada PNG. Estavam fora: CALENDÁRIO (agora x 155, y 66, 34 x 50), SALVAR/caderneta
    (150, 141, 29 x 38) e CONTRATOS (altura 70). As outras batem.
  - **Radinho liga e desliga a música:** o rádio da prateleira do hangar (e o da casa) agora se chama "RÁDIO: MÚSICA";
    um clique alterna `settings.music` (guardado em `brasas.config`) e `audio.musicOn`. Desligado, a faixa some em
    1 s e nenhuma começa (`MusicPlan.stopped()`); ligado, volta na hora. O bilhete mostra RÁDIO LIGADO com a fala do
    dia ou RÁDIO DESLIGADO.
  - **Árvores não crescem mais do chão:** a vegetação sumia e aparecia escalando de 0 a 1 perto do limite, e o dono
    via as árvores "brotando" quando o avião chegava. Agora ela se dissolve num pontilhado (dither ordenado 4 x 4 na
    tela, `vegBayer` em `vegetation-streamer.ts`) no tamanho cheio; a faixa do pontilhado é 90 m nas árvores e 30 m
    nas plantações.
  - **Falas com voz não pulam:** na fotonovela, um clique ou tecla com a linha de alguém ainda sendo falada não faz
    nada (`press()` em `photo-novel.ts`); espera terminar e clica. Linhas sem personagem (o papel) ainda aparecem
    inteiras no clique. O gancho de teste `next()` continua pulando.
  - **Roda de trás no chão:** a Seriema é de bequilha e ficava nivelada no chão, com a roda de trás 1 m no ar. Agora,
    parada e rodando devagar, ela senta nas três rodas, nariz 11,5° para cima (medido no `aircraft-ag.glb`), e a cauda
    sobe com a velocidade entre 15 e 30 m/s (a decolagem é a 42). Só no visual (`sitOnTail` em `aircraft-model.ts`,
    girando em volta das rodas principais); a física continua nivelada.
- **MENU em páginas, mouse invertido e teclas** (13/12):
  - **"Inverteu o eixo do mouse" (lados):** nada no código mudou o sinal. As teclas I e O invertiam os eixos sem
    avisar e sem guardar (O fica do lado do P do elástico). Agora avisam no painel ("MOUSE INVERTIDO: LADOS (O)") e
    ficam guardadas em `brasas.config` (`invertPitch`, `invertRoll`); o `?invertPitch=`/`?invertRoll=` da URL ainda manda.
  - **MENU em quatro páginas** (estava apertado): VÍDEO (qualidade, visual, guias, maquete, tela cheia, placa de
    vídeo), SOM (motor e os 4 volumes), CONTROLES (mouse cima/baixo, mouse lados, sacudida, sair), TECLAS. Botões no
    topo da folha (`MENU_PAGES` em `clipboard.ts`); vale também na CONFIGURAÇÕES do título.
  - **TECLAS (trocar as teclas):** `game/keys.ts` (com teste). O código do jogo continua lendo as teclas padrão; o
    `keydown`/`keyup` do `main.ts` passa por `remap()`, que troca a tecla do jogador pela padrão que ela faz. Dar uma
    tecla que outra ação tinha troca as duas. Guardado em `brasas.teclas`; PADRÃO volta tudo. Esc, Enter, Tab, F1/F2
    ficam com o jogo. Clique na tecla, aperte a nova (Esc desiste).
  - **Sobra "MENU" na CONFIGURAÇÕES do título:** era a aba de cartão MENU da prancheta, desenhada sozinha. Do
    título agora não há aba nenhuma; o rótulo "MENU" do topo saiu e os quatro botões de página ocupam a largura.
- **Chave do motor e checagem antes de decolar** (13/12, pedido do dono: "C antes de decolar, para verificar o
  avião, ligar e desligar as luzes; ponha uma chave de liga e desliga o motor"):
  - **A chave:** desenhada em código no painel, entre os tubos de COMB. e CALDA (`L.ignition`, `ignition()` em
    `cockpit.ts`): fechadura de latão, a chave em pé (desligado) ou deitada para a direita (ligado), e uma lâmpada
    verde embaixo. Clique nela ou tecla **G** (entra em TECLAS como CHAVE DO MOTOR). Só gira no chão; no ar o painel
    diz "NO AR A CHAVE FICA LIGADA". Não precisou de arte gerada; se o dono quiser uma pintada, fazer um gabarito.
  - **Desligado:** `aircraft.engineOn = false`: no chão a alavanca vale 0 (freia parado), a hélice desacelera até
    parar (`animateAircraft(..., engineOn)`), e o som do motor cai junto com o rpm (`AudioFrame.engineOn`). Ligado, o
    rpm sobe da marcha lenta, como uma partida.
  - **Ao sair do hangar o motor está desligado** e o painel diz "NA CABECEIRA: C OLHA O AVIÃO, G LIGA O MOTOR".
    `reset` (R) e `placeAt` deixam ligado (testes e ganchos).
  - **Voo guiado:** dois passos novos depois do início: `checagem` (segura C e olha o avião em volta; passa quando
    a câmera virou mais de 1 rad, ou em 25 s) e `motor` (gira a chave; aponta o balão MOTOR). Teste atualizado.
- **Versão na tela inicial** (13/12): no lugar de "AVIAÇÃO AGRÍCOLA" o título mostra `V0.1.0-ALPHA`, de `VERSION`
  em `src/env.ts`. Ao subir a versão no `package.json` da raiz, mudar ali também: `test/version.test.ts` falha se
  os dois não baterem.
- **Som do chão em voo** (13/12, "animais e tal só se estiver voando baixo e MUITO abafado pelo motor, nas outras
  telas tudo bem"): com o motor ligado e fora das telas, a ambiência (camas e chamados de bicho) só se ouve abaixo de
  40 m, a 20% do volume, e passa por um passa-baixa de 650 Hz (`outside` em `audio.ts`), como se o motor tapasse.
  Nas telas (hangar, casa, menus) continua igual; com o motor desligado também.
- **Luzes do avião no lugar** (13/12): estavam 1 m acima das asas (posições de um modelo antigo). Agora nas pontas
  das asas do `aircraft-ag.glb` (±6,3; 0,5; 0,1), a de cauda no alto do leme (0; 1,85; -4,28) e o farol no queixo da
  carenagem (0; -0,3; 2,95). **Não conferido na tela** (a sessão parou antes); conferir com L no chão.
- **Avião não gira parado** (13/12, "não é tanque de guerra"): a bequilha só esterça com o avião andando
  (`clamp(speed / 4)` em `ground.ts`), toda a partir de 4 m/s. 174 testes passam.

- **Bandeirinhas** (commit `16bf560`), o fim do item B7. O Tião e o Neném ficam nas duas pontas da próxima faixa,
  com uma bandeira num mastro. Quando a faixa fica pronta, correm até a seguinte. Acenam quando o avião vem e se
  agacham quando ele passa baixo.
  - **Até o capítulo 3**, eles guiam e a **barra de luz fica apagada**. No capítulo 4 chega o GPS: a barra
    acende e eles vão embora (decisão do dono, 12/12).
  - Arquivos: `world/flaggers.ts` (novo); `cockpit.ts` (`gps`, `swathEnds`, a ponta da faixa no mundo);
    `main.ts` (cena, update e o gancho `__brasas.bandeirinhas()`).
  - Conferido no navegador, no lote de teste: os dois nas pontas e a barra apagada (print
    `brasas-teste/bandeirinha-tiao.jpg`). Docs: `docs/jogo/hud.md`.
  - **Falta:** o dono ver de dentro da cabine se a escala e as cores se leem bem.

- **Obstáculos do serviço** (commit `d7bfff4`), item B7, a pedido do dono ("continue"):
  - **Ramais da rede elétrica** com bolas laranja nos fios. Um passa entre as lavouras da Kaminski (T1/T2 e T3);
    o outro corre entre F1 e F2 do Chapadão.
  - **Fileiras de eucalipto** de 20 a 26 m na ponta das lavouras: norte do T2, oeste do T1 e leste do Chapadão.
    Os dois são batida.
  - Os ramais e as fileiras entraram no mapa de papel, e a Rosália ganhou duas dicas novas.
  - Arquivos: `map-mvp.ts` (`POWER_BRANCHES`, `POWER_LINES`, `WINDBREAKS`; os polígonos não mudaram, então
    não precisa de `BAKE_VERSION`), `town.ts`, o novo `world/windbreaks.ts`, `paper-map.ts`, `cockpit.ts` e o
    `main.ts` (cena e colisão).
  - Conferido no navegador (prints `brasas-teste/eucaliptos-chapadao.jpg` e `rede-bolas-laranja.jpg`).
    1,23 ms por quadro. Docs: `docs/mundo/mapa.md`.

- **Telas prontas e a fazer** (commit `3323ed6`), pedido do dono: o `GERAR-EVENTOS.md` (e a cópia em
  `para-gerar-eventos/`) ganhou uma tabela no topo e uma marca em cada item. Prontas e no jogo: 1 a 3. A fazer:
  4 a 8, 10 a 18 (a 14 é a folha da previsão); a 9 é opcional. Ao gerar uma, marcar ✅ ali.

- **Dias sem voo** (commit `9fe9e36`). O dono quis ("quero que entrem"). Às vezes a manhã abre com um quadro da
  fotonovela contando o resto da semana (`game/off-days.ts`, puro, 6 testes):
  - **Oficina com o Seu Ozias:** numa semana de chuva, ele conserta de graça a avaria mais barata.
  - **Quermesse da padroeira:** perto de 12/10.
  - **Levar a Dona Dulce à cidade:** numa semana nublada.
  - **Pescaria no rio:** em mar–abr.

  Cada um acontece uma vez por safra, nunca em dia marcante do clima e com pelo menos 4 dias entre dois. O voo
  do dia segue; nenhum dia se perde e nenhum dinheiro entra ou sai.
  - **`main.ts`:** `morningPanels(dia)` toca depois de `story('dia')`, no recibo da noite. A thread do clima vai
    pôr o dia marcante dela ali, antes. O gancho é `__brasas.semana()`.
  - **Save:** `campaign.offDays` (o save antigo lê vazio).
  - **Arte:** as telas 15 a 18 do `GERAR-EVENTOS.md` deixaram de ser opcionais. A quermesse foi para outubro,
    porque a safra jogada vai só até abril (dia 34), e a pescaria foi para mar–abr.

  Conferido no navegador: o plano da safra dá quermesse no dia 7, cidade no 11, oficina no 15 e pescaria no 29.
  Os quadros tocam com o retrato e, na oficina, o "trem torto" foi consertado. Docs: `docs/jogo/dia.md`.

- **Vozes sem estalo de máquina de escrever** (commit `f60ca3f`). O dono ouviu um estalo de tecla de máquina de escrever
  na fala. Era o estouro das consoantes b, p, t, d, k e g: um chiado curto e forte em 2,2 kHz. Agora é um sopro
  baixo, largo e suave, na frequência de onde a vogal sai. A entrada de cada sílaba também ficou mais macia (25 ms),
  e o fim, sem degrau. Amostra: `brasas-teste/amostra-vozes-3.wav` (agudos acima de 3 kHz: 2,5% do som).

- **Vozes menos robóticas** (commit `b9eb9c3`). O dono ouviu e achou as vozes "um pouco robotizadas, mas
  legal". Mudou só o `game/audio.ts`, e o jeito de cantar ficou mais de garganta:
  - **Onda:** saiu a onda quadrada ou serrote pura. Entrou uma onda de garganta, com os harmônicos caindo
    devagar.
  - **Tom:** cada sílaba entra um pouco abaixo e sobe até o tom, e tem um vibrato lento e pequeno, que
    muda a cada sílaba.
  - **Vogais e fôlego:** os formantes caem uns por cento para cá ou para lá a cada sílaba, e toda voz
    tem um fio de fôlego.
  - **Ritmo:** no rádio, cada sílaba sai um pouco adiantada ou atrasada e com duração que varia. De vez
    em quando entra uma pausa de respiro.

  O `murmur.ts` continua determinístico; o acaso fica só no áudio. Conferido renderizando sem tocar som
  (amostra `brasas-teste/amostra-vozes-2.wav`, sem NaN, pico 0,33).

- **Vozes em língua inventada** (commit `4b3d20a`), pedido do dono: a fala deixou de ser bipe. Agora são
  sílabas cantadas com três formantes e a consoante na frente (`game/murmur.ts`), com o tom caindo na
  frase e sílabas tônicas. No rádio, ela vem com squelch, faixa AM, saturação e chiado por baixo. Entrou
  VOLUME DAS VOZES no MENU. Achado: numa voz aguda, o i e o u saíam 4× mais altos, porque o primeiro
  formante caía no tom; foi corrigido. Conferido renderizando sem tocar som (amostra
  `brasas-teste/amostra-vozes.wav`). O dono ouviu: gostou e pediu menos robô (feito acima).

- **Ajuda da placa de vídeo** (este commit), pedido do dono: a linha PLACA DE VÍDEO no MENU abre uma
  página que mostra em qual placa o jogo está desenhando (`game/gpu-info.ts`, com testes). Ela também
  ensina a mandar o navegador para a placa forte, ligar a aceleração de hardware e conferir em chrome://gpu.
  No PC do dono, a página mostrou a placa dedicada. Os nomes do sistema e do endereço aparecem só nessa
  ajuda técnica.

- **Voo de teste guiado** (este commit), pedido do dono ("um tutor guiado decolando, aprendendo os
  instrumentos e botões, pulverizando uma área teste"): o teste de contratação deixou de ser o T1
  inteiro. Agora é um voo de uns 5 minutos sobre a soja de teste ao sul da pista, com a Rosália no
  rádio passo a passo e o balão do item do painel de cada passo (`game/tutorial.ts`, passos em
  `docs/jogo/campanha.md`). Não paga, dá para pular (PULAR O TESTE na aba PILOTO), e o T1 vira o
  primeiro serviço depois da carteira. As falas das telas 3, 4 e 5 e o objetivo do capítulo 1 foram
  acertados. O NOVO JOGO agora limpa a pulverização de um jogo anterior. `BAKE_VERSION` mvp-13.
  Conferido no navegador: os passos, a aprovação, o pouso, a carteira com o T1 depois e o PULAR.
  Ganchos `__brasas.tutorial()` e `campaign({ begin: true })`. 134 testes verdes.

- **Contratos por época e economia de uma safra** (este commit), pedido do dono ("continue"). `game/season-orders.ts`
  (puro, testes): o quadro só mostra o que a fazenda pede no mês, com o serviço da época e o preço dele (soja
  sempre, de dessecação a pré-colheita; pasto nas águas; arroz out–fev; Chapadão nov–mar). O hectare caiu de
  R$ 190 para R$ 65 × o serviço (0,7 a 1,15): a dívida e as reformas (R$ 29,5 mil) se pagam na safra num ritmo
  tranquilo, e não mais com um contrato só. `nextContract` ganhou o filtro do mês; numa semana nova, uma O.S. fora
  da época e ainda não começada dá lugar a uma da época (`seasonOrders` no main, chamado em `applyWeatherDay`).
  `contractPay` recebe o fator do serviço. Detalhes em `docs/jogo/economia.md`. Conferido no quadro do hangar em
  setembro (2 O.S. de dessecação) e novembro (5, com o pasto). A O.S. da prancheta mostra o serviço do mês
  (`Cockpit.setContract(..., service)`), conferida em abril: "SOJA · DESSECAÇÃO PRÉ-COLHEITA".
- **Clima, passo 4: o tempo de cada dia e o calendário por semanas** (este commit), pedido do dono ("faça tudo").
  Calendário: cada dia jogado vira uma semana (`DAYS_PER_TURN` 7 e `gameDate(n)` em `game/campaign.ts`); o dia 1 é
  01/09/1986, o 6 é 06/10, o 34 é 20/04/1987. O calendário do hangar marca a semana certa. `world/weather.ts` (puro,
  testes em `test/weather.test.ts`): a estação por mês (chance de chuva, umidade, máxima) e seis tipos de dia
  (CÉU LIMPO, POUCAS NUVENS, VENTO FORTE, ABAFADO, PANCADAS À TARDE, NUBLADO), sorteados pela data e nunca o mesmo
  dois dias seguidos. Cada tipo mexe na direção e força do vento, na umidade (a névoa dura mais ou menos), na
  névoa de distância, na quantidade de nuvens (0,35 a 1,35 das famílias; `Clouds.setDay`) e nas pancadas
  (`showersFor` ganhou as chances: `ShowerOdds`). Dias marcantes pela data: queimada (8–14/9, céu amarelo de
  fumaça, sol avermelhado), friagem (22–28/9, vento sul, céu lavado, 10 °C de manhã), a primeira chuva (o
  primeiro dia de outubro, 2 a 3 pancadas certas; antes dela não chove) e veranico (10–23/1, sol e quase nada de
  chuva). O dia 1 (o teste) é sempre bom. O sol segue a data (declinação: ~8° N em setembro, a pino no fim do
  ano). O boletim da Rosália: duas linhas de até 22 letras por tipo, no rádio do hangar e na decolagem (menos no
  dia 1, que é do teste). Cada dia já traz máxima, mínima e umidade do meio-dia para o termômetro e o higrômetro
  do hangar (ainda sem arte). Gancho `__brasas.tempo(dia?)`. Som da chuva (`584437b`): chiado e batucada na asa,
  com a força da chuva no avião. Conferido no navegador: queimada, friagem e primeira chuva
  (`brasas-teste/tempo-*.jpg`). Sem erro no console.
  Depois: a PREVISÃO DE AMANHÃ da casa e o NOTÍCIAS E CLIMA da vila deixaram de ser "em breve": mostram o tipo
  de dia, o vento (forte, moderado ou fraco, e de onde), mínima, máxima e umidade (`forecastLines` em
  `world/weather.ts`; `deps.forecast` no hangar). Conferido na casa.
  Depois: as lavouras e o cerrado mudam de cor com a época (`world/crop-season.ts`, puro, testes; uniforme
  `FIELD_SEASON.uSeason` em `world/terrain.ts`, posto pelo main quando o dia muda). Soja: palhada em setembro, terra
  e brotos em outubro, verde-claro em novembro, fechada de dezembro a fevereiro, amarela em março, restolho em
  abril; milho um pouco atrás; arroz com lâmina d'água até novembro e dourado no fim; pasto, cerrado e o chão sem
  lavoura (tipo 0) pardos na seca e verdes nas águas; cana quase sempre igual; a mata não muda. O tom troca a cor
  pintada e guarda o claro-escuro das linhas. Conferido em setembro e dezembro (`brasas-teste/lavoura-*.jpg`).
  O VENTO FORTE caiu de 1,45 para 1,25× (passava de 20 km/h e acendia PARAR na biruta), a friagem 1,15×.
  Telas novas para gerar (pedido do dono): `docs/arte/geracao/GERAR-EVENTOS.md` itens 10 a 14 (primeira chuva,
  queimada, friagem, veranico e a folha da previsão com termômetro e higrômetro), copiado em `para-gerar-eventos/`.
  Ainda não ligadas: quando chegarem, as 10 a 13 abrem o dia marcante como quadro da fotonovela e a 14 vira a folha
  da PREVISÃO.
- **Clima, passo 3: chuva e poças** (este commit). `world/rain-data.ts` (puro, testes): pelo número do dia, 1 a 3
  pancadas entre 12:30 e 16:30 (uma em cada 4 dias é seca), nas nuvens grandes; cada uma cresce em 20 min e some em
  25. `world/rain.ts`: a nuvem escurece (cor por instância, que também apaga o brilho) e uma cortina cinza de riscos
  caindo vai até o chão, andando com a nuvem. Dentro (`rain.amount`): névoa ×4 e cinza, sol mais fraco, sacolejo
  (soma na vibração), gotas no para-brisa (`game/rain-glass.ts`, canvas `px` z 2, gotas d'água que escorrem para
  fora com a velocidade, só acima do painel ou do painel 3D), e a calda rende menos (`washedDose`, até 45% menos;
  o que já estava aplicado fica). A Rosália: "TÁ CHOVENDO AÍ? ESPERA PASSAR, MENINO." (no máximo a cada 2 min,
  pulverizando). Poças (`world/puddles.ts`, pedido do dono, "só um brilho"): na pista, estradas, cidade e
  carreadores o chão escurece molhado e manchinhas pegam a cor do céu; secam em 2 h de jogo. Gancho
  `__brasas.chuva(minutos?)`. Medido: sem custo visível (0,93 ms parado). Som de chuva ainda não.
  Depois, a pedido do dono, a cauda: a cortina inclina com o vento (o pé vai a favor dele, até 0,6 da altura;
  matriz cisalhada à mão em `rain.ts`) e virou `ShaderMaterial` com bordas e pontas suaves, sem cara de tubo.
- **Relógio de ponteiro no painel** (este commit), escolha do dono ("não vi relógio em lugar nenhum"; a hora só
  estava no visor do rádio, que sai da tela em janelas estreitas). Um relógio redondo parafusado na borda de cima do
  painel, sobre o velocímetro (`drawClock` e `clockPiece` em `game/cockpit.ts`): mostrador escuro, aro de aço,
  ponteiro das horas creme e dos minutos amarelo, como as agulhas. Na cabine 3D o mesmo canvas vira textura num
  plano filho do painel (`Cabin3D.setClock`), e gira com a cabine; o 2D some ali. Conferido nas duas vistas.
- **Clima, passo 2: o dia passando** (este commit). `world/daylight.ts` (puro, com testes): o sol nasce a leste, fica
  ~67° ao norte ao meio-dia (15° S, setembro) e se põe a oeste, nunca abaixo de 12°; no visual pixel ele fica até
  40° de altura (o relevo só lê com luz rasante), no limpo até 75°. Cor e força do sol, luz do céu, cor e
  densidade da névoa (que é também o horizonte do céu), zênite e brilho mudam por hora: manhã úmida e enevoada,
  meio-dia branco e seco, tarde dourada. `applyDaylight()` em `main.ts`, todo quadro, pelo `day.minutes`. A névoa
  da pulverização dura pela umidade (`mistLife`, uniforme `uMistLife`): ~75 s de manhã, ~30 s ao meio-dia.
  Medido às 9:00 parado na pista: 1,78 ms, 123 chamadas. Conferido no navegador às 6:20, 12:30 e 16:05.
- **Clima, passo 1: nuvens e sombras** (este commit), plano do dono no item 7 da parte B. Cúmulos de maquete
  (`world/cloud-data.ts`, puro, e `world/clouds.ts`): 150 nuvens num ladrilho de 8 km que se repete, base a
  340 m acima da pista, andando com o vento (×1,4); perto da borda do ladrilho, já na névoa, a nuvem
  encolhe em vez de pular. Um `InstancedMesh` só (1.055 bolhas, 1 chamada). A sombra é um mapa de 256 px que
  anda junto; todo material iluminado lê o mapa no `lights_fragment_end` (tira só o sol, 62% no máximo).
  `installCloudShadows()` põe isso no `onBeforeCompile` do protótipo; quem tem `onBeforeCompile` próprio chama
  `cloudShadow(shader, material)` (terreno, vegetação, rio, cidade). A cabine 3D fica de fora (`noCloudShadow`)
  e só escurece o sol dela (`setLight`); a sombra do avião também clareia sob a nuvem. Medido parado na pista:
  2,64 ms com nuvens contra 2,50 sem, +1 chamada, +84 mil triângulos. Conferido no navegador. 120 testes verdes.
  Depois (pedido do dono): três tamanhos, metade pequenas (55–115 m de raio), um terço médias (140–230 m) e
  umas 20 grandes (300–480 m, mais altas); 130 nuvens, ~14% do chão em sombra; barriga mais clara.
  Depois, a pedido do dono ("como se estivessem se afastando"), as nuvens vêm em famílias: 40 nuvens médias
  ou grandes, cada uma com uma fila de 2 a 6 pequenas a favor do vento, cada vez menores e mais afastadas,
  mais 40 pequenas soltas (225 nuvens, ~7% do chão em sombra). `cloudLayout(seed, windFrom)`; o main passa 45.
  **Próximo passo do clima:** ligar as telas 10 a 14 quando a arte chegar.
- **Asfalto, placas e trânsito** (este commit), pedido do dono: a rodovia e a rua principal (x 700, agora
  com 10 m como a rodovia) são de asfalto, com bordas brancas e tracejado amarelo fora da cidade; placa da
  cidade e de velocidade em cada entrada, marco a cada km. Carros, caminhões e ônibus low poly passam de vez
  em quando pela rodovia (`world/traffic.ts`, no máximo três; não são obstáculo). Achado no caminho: as
  fitas das estradas de terra (sulcos, acostamento) estavam viradas para baixo e nunca apareciam; agora
  aparecem. `BAKE_VERSION` mvp-12. Medido sobre o T1 na ALTA: 1,65 ms, 91 chamadas; estradas e trânsito
  escondidos contra visíveis, 0,89 contra 0,81 ms (ruído). Conferido no navegador. 115 testes verdes.
- **Árvores e palmeiras** (`cd6b68f`), pedido do dono ("precisa das palmeiras também"): ipê
  amarelo florido e ipê branco no cerrado e no pasto; tucumã, juçara e árvores do cerrado no pasto;
  um terço das árvores do miolo das quadras da cidade virou palmeira (malha única `palmeiras`). As
  árvores do kit do Prestes agora têm tamanho por espécie (`SPECIES_SCALE` em `world/fields-data.ts`:
  buriti 2,1×, palmeiras e ipês 1,5×...), porque estavam do tamanho de arbustos perto do avião.
  `BAKE_VERSION` mvp-11. Medido sobre o T1 na ALTA: antes 1,72 ms, 92 chamadas, 749 mil triângulos;
  depois 1,26 ms, 91 chamadas, 725 mil triângulos (vegetação 92 → 100 mil, 11,2 → 11,7 mil
  instâncias). Conferido no navegador: ipê florido no cerrado, palmeiras na cidade. 115 testes verdes.
- **Descida no painel** (`8f381e4`), decisão do dono: a janelinha de pouso ao lado da mira saiu. Na
  final, a descida é um arco no pé do radioaltímetro, e o rádio avisa quando desce rápido demais.
  Conferido no navegador na final da Aero Brasa.
- **Aba MAPA encaixada** (`674a7c4`): o papel do mapa é mais alto que a folha da prancheta e cobria
  o topo das abas, e o rio passava da moldura. Agora o papel é cortado na altura da folha (CSS
  `clip-path`), as abas são redesenhadas por cima dele na camada do prendedor e as linhas do mapa
  ficam dentro da moldura. Conferido no navegador.
- **Variômetro de pouso só na final** (`64033a5`): a janelinha ao lado da mira (descida e altura)
  aparecia sobre o T1 inteiro, porque o talhão fica a menos de 1,4 km da Aero Brasa. Agora só aparece
  alinhado com uma pista e de barra fechada. Conferido: some sobre o T1, aparece na final da Aero Brasa.
- **Motor gravado, voz C** (`754278e`): SOM DO MOTOR ganhou C · GRAVADO. Conferido no navegador sem
  som (volume geral em 0): as duas gravações carregam e só tocam na voz C. 115 testes verdes.
  **Falta o dono ouvir** e dizer se o trecho e o volume estão bons.
- **Vento visível** (`e659627`): rajadas claras correm a favor do vento nas lavouras e no pasto,
  mais fortes com mais vento. Conferido no navegador sobre o T1. 115 testes verdes.
- **B5, efeito maquete** (`d35527d`): tilt-shift no visual PIXEL, só na ALTA, desligável no MENU;
  a borda de maquete foi descartada. Conferido no navegador com e sem o efeito. 115 testes verdes.
- **B3, aviãozinho no croqui** (`2497034`): o croqui da prancheta recolhida mostra o avião pixel do
  mapa de papel, girando com o rumo; fora do croqui ele fica na borda, meio apagado. Conferido no
  navegador sobre o T1. 115 testes verdes.
- **B2, pulverização mais legível** (`98413cf`): névoa com 70% da força, 60–90 s, indo com o vento
  a vida toda; o chão aplicado mais escuro e azulado; de manhã o chão seca, menos o contrato em
  andamento. Conferido no navegador (faixa escura no T1 vista de cima). 115 testes verdes.
- **Prendedor sem o vão** (`26cb53c`): a borda escura do prendedor tinha saído com o fundo preto da
  arte, e um vão transparente de 1–2 px em volta da barra mostrava o jogo por trás. `close_gaps` em
  `scripts/hud-prancheta.py` preenche esses vãos com a sombra do prendedor na prancheta.
- **Prancheta maior, abas embaixo** (`47bd7da`), pedido do dono: a prancheta mostra só a si mesma
  (sem a coluna das abas) e cresce até 96% da janela, em escala inteira ou de 1/4; as abas foram para a
  borda de baixo. Conferido no navegador em O.S., MAPA, PILOTO, MENU e SALVAR.
- **B1, radioaltímetro e barra de luz** (`6c7d540`). Conferido no navegador: a barra acende do lado
  da faixa 1/10 do T1, o mostrador lê 13–14 m, GUIAS NA TELA liga a régua. 115 testes verdes.
- **Telas de evento 1 a 3 no jogo** (`4b939d2`): pouso fora, reboque e avaria, no `landedOff`. Gabarito
  de evento simplificado (o GPT pintou o cinza como moldura). Faltam as telas 4 a 8 (o GPT do dono volta às 22h).
- **A10, arroz do Beira-Rio afastado da encosta** (`4b939d2`), decisão do dono: o talhão desceu 250 m
  (norte 0,05–0,8 virou −0,2–0,48 km) e saiu de cima da sede. Zero batidas no `sprayRun`.
- **A10, investigação** (`a3abc4b`).
- **Prompts das telas de evento**: `docs/arte/geracao/GERAR-EVENTOS.md`, com dois gabaritos
  novos (`gen-gabaritos-eventos.py`). Pedido do dono: tudo o que hoje é desenho em código ou tela preta. Cada prompt é completo (o dono copia um bloco só). Commits `dce6f51`, `efe1c85`, `5ba3018`.
- **A12, gag das 16:20** (`50336ea`). Conferido no navegador: fumaça às 16:20, pouso sozinho às 16:30.
- **A9, linha amarela da pista de taxiar** (`f695235`). Conferida de cima no navegador.
- **A11, segunda folha do aviso** (`c6ecc44`). Conferida no navegador: cabe na folha.
- **A8, pequenos** (`e2f829d`). Conferido no navegador: relógio parado no título, tecla 3 sem efeito em voo.
- **A7, laços sem travar** (`c872749`). Typecheck e 110 testes verdes; conferido no navegador.
- **A6, régua some com a prancheta** (`57d5972`). Conferido no navegador em voo com o MENU aberto.
- **A5, telas dos lugares fecham** (`aa66b28`). Conferido no navegador com `Esc` e com um clique de
  verdade na faixa escura. Typecheck e 109 testes verdes.
- **A4, save automático** (`5fd61d8`). Conferido no navegador: jogo novo, dormir, GUARDAR, recarregar
  a página e CONTINUAR voltou no dia 2. Typecheck e 109 testes verdes.
- **A3, o dia não vira no ar** (`004218c`). Conferido no navegador: o T1 pronto às 13:28 do dia 1,
  pouso, hangar, carteira, fim do dia e recibo; o dia 2 só começou no GUARDAR, com a tela 5 no lugar
  certo. Typecheck e 108 testes verdes.
- **A2, contrato pago uma vez só** (`2c6216d`). Veja o item A2 da fila. Typecheck e 107 testes verdes.
- **A1, contratos avançam** (`e204b4b`). Depois do T1 o quadro oferece o próximo contrato; um papel
  do quadro escolhe a O.S. Testes de `finishContract`, `nextContract` e do save. Typecheck (fora o
  `vite.config.ts`, que a VM não resolve) e 107 testes verdes; conferido no navegador (save antigo
  carregado: o T1 conta como pronto e o quadro mostra a O.S. 02 em andamento). Build não rodou (a VM não
  roda o rolldown do Windows): rodar `pnpm build` no PC.
- **Teste completo da jogabilidade** (12/12, no navegador do app Claude, `?som=0`, com os ganchos
  `__brasas`). Nenhum código mudou; os consertos achados viraram a parte A da "Fila de trabalho".
  - **Funcionou:** carregar o mundo do zero (1,9 s) e do cache; aviso, título e telas 1 a 9 da
    fotonovela, cada uma uma vez; hangar e as 6 cenas da vila; as telas dos lugares (quadro, calendário,
    caderneta, bancada, balcão, contrato, recibo, fiado); o T1 a 90% em ~10 min com uma recarga, sem
    acidente; o pagamento na cooperativa; o teste passado e a carteira (tela 4); a reforma do estágio 1
    (R$ 2.500, tela 9); PAGAR R$ 500 à Dulce; o pouso bom; o acidente com reboque e o dia refeito; a
    decolagem (480 m no estágio 0, 431 m no 1); o pouso forçado às 16:20 (R$ 180, Dulce adiantou o resto);
    o recibo do fim do dia e a manhã seguinte; salvar e carregar slot; a prancheta e o MENU em voo. Sem
    erro no console; ~1 ms por quadro.
  - **Não testado:** as cartas (só vi a primeira no hangar, sem abrir), o capítulo 4 e a tela 10, o som
    (teste sem som), a cabine 3D com o mouse, o Mouse Aim de verdade (o voo foi pelo piloto de teste).
  - **Ganchos:** com o painel do navegador escondido, `setTimeout` fica lento; rode o trabalho longo
    num `async` guardado em `window` e leia depois. `touchTest` espera `wind: {x, z}` (um número trava
    a página, item A7).

- **Branch:** `mapa-mvp`, 96 commits à frente de `master`, nenhum enviado. A lista sai com
  `git log --oneline master..mapa-mvp`.
- **Testes:** 102 passam. Typecheck e build verdes.
- **Últimos commits:**

  | Commit | Mudança |
  | --- | --- |
  | `699d01f` | Os sons do avião vêm de gravações em `public/audio/sfx/` quando existirem; `?som=proc` volta tudo para o código |
  | `8b5d2d5` | Fotonovela com a escala contada em pixels da tela |
  | `11632e2` | Ambiente Freesound CC0, papel da prancheta e murmúrio |
  | `21c9cbd` | Fazendas e cidade com os kits do Prestes |
  | `80b50f8` | Estradas em curva, com sulcos, acostamento e cerca |
  | `1b23988` | Ponte na estrada |
  | `6bcba41` | Aeroporto: pintura, rampa de luzes, biruta, pátio |
  | `0f3e334` | Sombra corrigida |

- **A prancheta para o tempo; `M` é uma olhada no mapa** (este commit). Decisão do dono. Aberta
  por `Esc` ou clique, a prancheta segura relógio, física e som (o som some 0,26 s depois do farfalhar).
  `M` segurado abre o MAPA sem elástico e sem soltar o mouse, com o tempo correndo; soltou, volta à aba
  de antes. `__brasas.pump` respeita a pausa e a prancheta, como o quadro. Saiu de "Esperando o dono".
- **Rodada fechada** (`9717597`). Typecheck, 102 testes e build verdes. Ciclo jogado no navegador
  sem cabeça: o piloto automático decolou, pulverizou o T1 dos Kaminski a 90% em 12 passadas e 2
  recargas, e pousou, sem acidente. Nada ficou atrás de flag; a borda de maquete está só no stash.
- **Fonte Pixelify Sans** (`65c7c23`), baixada com o ok do dono (OFL, registrada em `docs/REUSE.md`).
  `scripts/fonte-pixel.py` corta um atlas de 16 px de pixels inteiros; `game/pixel-font-big.ts` desenha.
  Usada nas falas e na narração da fotonovela (acentos legíveis). Abaixo de 16 px os acentos viram pontos,
  então a prancheta, as abas e o painel continuam com a fonte em código 5 × 7 (nomes na caixa também).
- **Ritmo da boca** (`cb4d428`). A boca troca no máximo a cada 90 ms (~11 vezes/s), fecha nas pausas
  de vírgula e ponto, e a fala sempre termina de boca fechada: quando a linha acaba entre dois quadros,
  desenho mais um. O retrato balança 1 px a 2 Hz. Dois testes novos (boca fechada no fim; trocas por segundo).
- **Abas da prancheta de fichário** (`74ee02f`). Seis abas iguais e com o mesmo espaço, cantos
  arredondados, borda escura de 1 px, luz em cima e sombra embaixo, grão de cartolina, cores puxadas um
  terço para o bege da prancheta. A aba aberta avança sobre a borda na cor creme da folha, com uma
  listra da sua cor; as outras ficam recuadas e mais escuras; o mouse clareia a aba.
- **Animações da conversa** (`93987c9`). A caixa sobe de baixo do quadro ao abrir (0,2 s, passos de
  4 px); o retrato balança 1 px enquanto fala; a boca só mexe enquanto o texto digita (já era assim).
  O céu do retrato é desenhado uma vez só. Sem piscar: decisão do dono (12/12), as folhas ficam sem olhos fechados.
- **Estouro com a fumaça** (`a7c2424`). Cada tosse da fumaça (`ExhaustSmoke`, só com o defeito de
  fumaça, que some no conserto) começa com uma baforada escura grossa e um estouro no escapamento, ao
  mesmo tempo. Tosses a cada 2,5–7 s, de uma semente fixa. Na tosse o motor engasga em marcha lenta e só
  tropeça com o manete todo. Também estoura ao cortar o manete de repente. Os estouros soltos ao acaso saíram.
- **Esc: abre e fecha a prancheta** (`371973e`), na última aba (antes abria em SALVAR, que parecia
  pausa). A pausa segue em F2, Pause e ‖.
- **Murmúrio mais alto e no tempo da leitura** (anterior). As falas digitam a 30 letras/s (eram 45),
  com pausa curta na vírgula (0,16 s) e longa no ponto (0,38 s), e o murmúrio segue as letras. A voz
  subiu ~7,5 dB e passa por um limitador; o ambiente abaixa enquanto alguém fala. Não há volume próprio
  de voz no MENU ainda (só GERAL e RÁDIO).
- **Boxer "falhando": corrigido** (`19d1902`). Causa: os ressoadores do escapamento eram dois polos
  sem zero no DC, e o trem de pulsos (todo positivo) virava um DC enorme que prendia o `tanh` em ±1:
  99% das amostras saturadas a 2.700 rpm, um zumbido rasgado. Agora são passa-banda (zeros no DC e no
  Nyquist), o ganho de saída foi ajustado (rms ~0,45 em cruzeiro, nada preso) e as falhas de ignição
  ficaram raras (0,2% por disparo no avião velho; 16% na tosse da fumaça; disparo fraco em vez de buraco).
  Teste novo mede a saturação em 750, 2.000, 2.700 e 3.200 rpm.
- **Caixa de conversa nova** (`47e6b65`). A fotonovela virou um quadro de madeira com o título no
  trilho de cima (onde estava a faixa ciano, agora cortada da imagem) e a caixa de tábuas embaixo,
  sem balão: retrato num porta-retrato sobre céu de fim de tarde, texto em papel creme. A mulher da tela
  1 tem o rosto recortado da própria tela (`face`). Falas: todas usam retrato gerado, menos a mulher
  (recorte). Fonte: continua a nossa 5 × 7 em código; a Pixelify Sans (OFL) espera o dono aprovar o
  download.
- **Portas do hangar: trocadas** (`26eb292`). O portão grande, aberto para a pista, é VOAR
  (420, 46, 136 × 166); a porta lateral, com a caminhonete, é IR PARA A VILA (564, 84, 72 × 130).
  O canto de baixo à esquerda deixou de levar à vila. A borda do mundo como base de maquete está
  num rascunho guardado (`git stash list`: "wip diorama edge"), ainda não entregue.
- **Retângulo ciano: escondido** (`2551445`). O gerador deixou no topo das 10 telas da fotonovela a
  faixa dos balões pintada de azul-ciano liso. Agora toda tela tem a faixa da conversa (`STRIP` = 90 px,
  madeira escura) com o retrato e o balão, ou a narração, cobrindo a faixa inteira; o script ainda pinta
  a faixa da cor da madeira. Reprocessei todas as imagens: só as telas mudaram (retratos, cartas,
  lugares e hangar não tinham ciano).
- **Referências locais: copiadas** (`7e6c426`). As 85 peças do artifact de referências estão em
  `referencias/` (veja "Referências locais").
- **Cidade com quintais: entregue** (`14fd9e9`). Lotes de 12 m; atrás de cada casa um quintal
  (`quintal-a..d` no `cidade.glb`: muro, mangueira, bananeira, varal, horta, galinheiro, puxadinho)
  e, nas quadras fundas, um segundo; no miolo que sobra, mangueiras. Casas com beiral grosso e sombra
  de contato. Quintais e mangueiras não são obstáculo (`TOWN_YARDS`). `BAKE_VERSION` mvp-9. Medido:
  0,7 ms/frame sobre a cidade, 61 chamadas.
- **Motor sintetizado: entregue** (este commit). `game/engine-voice.ts` é um boxer de 6 cilindros
  feito pulso a pulso num AudioWorklet (carregado de um Blob): rpm/60 × 3 pulsos (135/s a 2.700 rpm),
  ressonâncias do escapamento por cilindro, falhas pelo estágio e pela tosse da fumaça, estalos ao
  cortar o manete, o zumbido da hélice de 2 pás, o eco do chão abaixo de 45 m e o Doppler pela
  distância à câmera (quase nada na câmera de perseguição, que anda junto). O MENU tem SOM DO MOTOR:
  A · BOXER ou B · ANTIGO (a voz de antes), salvo em `settings.engine`. Gancho: `__brasas.engine()`.
  Não ouvi o som (a captura não tem áudio): o dono precisa ouvir e dizer.
- **As 8 telas dos lugares: ligadas** (este commit). `game/place-sheets.ts` desenha a arte de
  `public/hud/lugares/` com o texto do jogo nas áreas medidas (`AREAS`) e os botões nas plaquinhas.
  O fim do dia agora termina no recibo do dia (GUARDAR começa a manhã). A tabela de onde cada uma
  abre está em `docs/jogo/economia.md`. Gancho: `__brasas.sheet()`.
- **Cidade no Blender: entregue** (este commit). 17 peças próprias em `cidade.glb`, o layout do
  mapa da vila girado meia volta, ~230 casas em fileiras nas ruas, tudo numa malha só.
  `BAKE_VERSION` em mvp-8. A igreja e a praça foram para o canto nordeste (CHURCH), os silos da
  cooperativa para o oeste (COOPERATIVA). Desempenho igual ao de antes no mesmo ambiente.
  Detalhes em `docs/mundo/mapa.md`. O kit do Prestes na cidade saiu; nas sedes fica a caixa-d'água.
  O Blender 5.2 está em `C:\Program Files\Blender Foundation\Blender 5.2\blender.exe`.
- **Imagens geradas: integradas** (este commit). Diagnóstico em
  https://claude.ai/artifact/8iC6r5745iYyEJ9LRxru1M.
  - `scripts/hud-geradas.py` lê `docs/arte/geracao/geradas/` (fora do git, ~87 MB; a tela 1 veio
    de `Downloads\prancha 01.png`) e escreve as folhas de retrato, as 10 telas, as 3 cartas, as 8
    telas de lugares, o hangar com porta lateral e o bar sem mesa. Depois rode
    `hud-personagens.py` e `hud-hangar.py`. Veja `docs/arte/pipeline.md`.
  - 12 personagens com retrato próprio; Juvenal, Dulce e Rosália com bocas. `MOUTH_BOX` medido de novo.
  - O Juvenal **não** é espelhado: a folha veio olhando para a direita, como pede o gabarito.
  - Pontos do hangar (`HANGAR_PLACES`) movidos para a arte nova (quadro, rádio, portão, tambores, gato).
  - A carta 3 (foto antiga) leva o texto num bilhete creme por cima (`note: true` na `area`).
  - O dono refez as telas 3, 4 e 7, já integradas. A 10 ficou: o avião certo é verde-oliva com
    faixa creme (o avião zero), e era a tela 3 que estava amarela.
  - Ozias e Bilé: vale a folha de expressões (decisão do dono, em `docs/decisoes.md`).
  - A tela 7 veio com a moldura ciano do gabarito; o script apaga linhas ciano das telas.
  - As telas de lugares estão em `public/hud/lugares/` mas **nenhum código as abre ainda**.
- **Download pendente:** o script ficava no scratchpad, fora do repo, e precisa ser refeito. Ele
  baixa as prévias HQ (`-hq.mp3`) das páginas do Freesound, todas CC0:

  | Som | Autor | Freesound |
  | --- | --- | --- |
  | Motor em lenta | craigsmith | 437757 |
  | Motor em voo | keng-wai-chane-chick-te | 444940 |
  | Vento | BaDoink | 560554 |
  | Barra | deleted_user_7146007 | 383713 |
  | Estática | cognito perceptu | 38693 |
  | Buzina | cognito perceptu | 17468 |
  | Batida | squareal | 237375 |
  | Toque | leonelmail | 504626 |
  | Clique | kwahmah_02 | 256116 |

  Depois de baixar:
  - recorte, normalize (`loudnorm`) e grave em `.ogg` mono, como `public/audio/sfx/<nome>.ogg`,
    com os nomes de `LOOPS` e `HITS` em `game/audio.ts`;
  - o ffmpeg está em `%LOCALAPPDATA%\Programs\Open Design\resources\app\node_modules\@ffmpeg-installer\win32-x64\ffmpeg.exe`;
  - registre cada som no `REUSE.md`.
- **Próximo passo exato:** parte B, item 7 (obstáculos e clima; o vento visível já foi).
