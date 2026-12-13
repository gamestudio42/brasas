# BRasas: passagem para uma nova sessão

Leia este arquivo inteiro antes de mexer em qualquer coisa. Ele substitui todo o contexto de conversa.

## Como começar numa conta nova

Abra o Claude Code em `C:\projetos\brasas` e cole:

> Leia docs/HANDOFF.md e docs/README.md. Continue a "Fila de trabalho" na ordem, seguindo as "Regras do projeto". Antes de cada item, me diga em uma linha o que vai fazer. Depois de cada item, faça commit (sem push) e atualize o HANDOFF.md.

## O jogo em uma frase

BRasas é um jogo cozy de aviação agrícola em pixel art low poly. Você é o Juvenal "Brasa", piloto de uns 50 anos, em Santa Brasa do Chapadão (GO), em setembro de 1986. Você paga a dívida com a Dona Dulce consertando um Carcará Seriema 260 velho, contrato por contrato.

O lore completo é o doc "Brasas: lore da época de ouro". O roteiro do MVP e o que falta estão no doc "BRasas: roteiro da campanha e o que falta". Os dois são docs do Claude do dono; se não abrirem na conta nova, tudo o que importa deles está resumido aqui e em docs/jogo/campanha.md.

## Regras do projeto (do dono, Clovis)

- **Idioma:** português, frases curtas. Ele gosta de uma linha de status depois de cada item ("gosto de status de saber o que tá acontecendo").
- **Git:**
  - nunca dar push;
  - merge só com aprovação dele;
  - branch de trabalho: `mapa-mvp`;
  - commits com `git -c user.name=BRasas -c user.email=brasas@local commit ...`;
  - preservar CRLF em `apps/spike/src/main.ts`, `README.md` e `aircraft.ts`; confira com `git diff --stat` que não virou o arquivo inteiro.
- **Pastas que não são deste trabalho:** não tocar em `art-src/` (modelos, outra frente) nem em `.claude-visual/`.
- **Sempre jogável:** cada commit deixa o jogo rodando, com typecheck, testes e build verdes e conferido no navegador. O que ficar pela metade vai atrás de uma flag desligada.
- **Tudo local:** nada referencia caminho fora do repo. O que vier do `C:\projetos\prestes` é copiado para dentro e registrado em `docs/REUSE.md`. Sons só com licença CC0, também registrados no REUSE.md.
- **Nomes reais:** nada de Ipanema, Embraer ou marca real em código, texto ou arte. O avião é o fictício Carcará Seriema 260.
- **Tom:** cozy e não punitivo. Não há falência nem game over; o pior é virar piada no rádio.
- **Maconha** só subentendida, nunca nomeada nem mostrada, e nunca junto do voo.

## Como rodar

- `pnpm install` e depois `pnpm dev`, que abre em http://localhost:5199.
- `pnpm typecheck`, `pnpm test` (node:test) e `pnpm build`.
- `?bake=fresh` regenera o mundo salvo no IndexedDB. Mude o `BAKE_VERSION` em `world-store.ts` a cada mudança de mapa.
- Outras chaves na URL: `?cabine=3d|2d|0`, `?som=0` ou `?som=proc`, `?aviso=0`, `?conservacao=0..3`.
- Ganchos de teste em `window.__brasas`: `money()`, `campaign()`, `sound()`, `placeOverField(talhão, altura)`, `conservacao(n)`, `sprayRun` e outros (veja docs/tecnico/testes.md).

## Decisões que já valem

- **Mundo:** norte = +Z, leste = −X, e `km(leste, norte)` converte. O mapa do MVP tem 4 fazendas e a cidade.
- **Avião:** estágios de conservação 0 (detonado) a 3 (zero). Os estágios baixos têm instrumentos quebrados e tremor. O tanque cresce com os consertos: 26, 31, 36 e 40 s de barra aberta.
- **Pulverização:** altura ideal de 3 a 7 m (na vida real é uns 3 a 4 m), faixa de ~19 m. Uma única conta de deriva serve para a fumaça, a névoa, a cobertura e a pontuação. Há avisos de MUITO ALTO e MUITO BAIXO e uma régua de altura perto da mira.
- **Pouso:** toque bom rola, toque duro quica e toque muito duro é acidente. Fora da pista dá avaria e reboque (+1h30). Um acidente ou sair do mapa reseta o dia a partir do autosave da manhã. Para encher, é F no caminhão-pipa (12 s). Depois de pousar, taxia-se até o quadrado amarelo, que abre o hangar.
- **Dia:** das 6:00 às 16:20, em uns 72 min reais, com umas 4 h de folga para passear. Se o avião ainda estiver no ar às 16:20, há um pouso forçado com dano leve (R$ 180). A pausa é F2 ou Pause; a prancheta não pausa (o dono ainda vai decidir isso).
- **Dinheiro:** começa com R$ 400 e uma dívida de R$ 18.000 com a Dulce. Os preços ficam em `economy.ts`. As reformas são R$ 2.500, 3.800 e 5.200.
- **Campanha:** 4 capítulos e 10 telas de fotonovela, como dados em `story.ts`. O Juvenal é o jogador. A Dona Rosália é a voz do rádio (dona da pensão e da rádio AM); a Dulce só fala de assuntos da empresa.
- **Elenco:** Seu Ozias (mecânico), Bilé (ferro-velho), Doutor Haroldo (agrônomo da cooperativa), Cida (secretária da cooperativa), Kaminski (clientes), Tião e Neném (bandeirinhas) e Capitão Vidal (rival).
- **Cabine:** a padrão é a 3D low poly, com o painel 3D clicável; o painel 2D aparece na câmera externa.
- **Fala:** um murmúrio sem sentido, no estilo animalese, com um timbre por personagem. Nunca haverá voz gravada.
- **Arte 2D:**
  - pipeline em `scripts/hud-*.py`, com originais em `apps/spike/art-hud/` e saídas em `apps/spike/public/hud/`;
  - nos gabaritos, magenta = transparente e ciano = área de texto ou clique;
  - escala de HUD inteira, contada em pixels da tela (DPR), não em CSS.

## Onde estão as coisas

- Documentação: `docs/README.md` (índice), `docs/jogo/`, `docs/mundo/`, `docs/tecnico/`, `docs/arte/pipeline.md` e `docs/decisoes.md`.
- Pedidos de arte: `docs/arte/geracao/GERAR-TUDO.md` (38 blocos), `gabaritos/` e `geradas/`, onde o dono salva o que gera.
- Áudio em `apps/spike/public/audio/` e modelos em `apps/spike/public/models/`, ambos registrados no REUSE.md.

## Fila de trabalho (em ordem)

1. **Diagnóstico das imagens geradas** (em `docs/arte/geracao/geradas/` ou nos Downloads). Compare cada uma com o gabarito e mande uma prancha dizendo o que serve e o que refazer, com o ajuste do prompt. Não integre antes de o dono ver.
2. **Cidade no Blender:** um set low poly próprio e coeso, montado via script `bpy` em background e exportado em glTF.
   - Peças: casinhas, venda e bar, igreja, galpão, cooperativa com caixa-d'água e silos, ferro-velho, casa do piloto, hangar e escola.
   - Layout igual ao mapa em pixel art (`art-hud/vila-original.png`).
   - Os fontes ficam em `tools/blender-cidade/`, fora de `art-src/`.
3. **Motor:** um 6 cilindros boxer a ~2.700 rpm, com pulsos de explosão sintetizados, gravação CC0 de avião agrícola por baixo, estalos e tosse conforme o estágio, eco e Doppler. Deixe um seletor A/B no MENU. O download de prévias do Freesound pode estar parado numa aprovação no PC.
4. **Obstáculos:** torres de transmissão treliçadas com cabos colidíveis, antenas com luz vermelha, silos, árvores altas e garças. Postes de madeira só na cidade.
5. **Vento visível:** Tião e Neném com bandeiras na cabeceira, birutas, fumaça inclinada e plantação balançando, tudo com o mesmo vetor de vento da deriva.
6. **Clima:** nuvens com sombra, neblina até umas 8h, dias de chuva (o Haroldo adia), previsão na casa e no rádio. A sequência vem da seed, e o primeiro dia é sempre bom.
7. **Depois, pela lista do roteiro:**
   - os 5 defeitos do lore ligados aos consertos;
   - peças usadas (Bilé) e novas (cooperativa, pelo triplo);
   - contratos T3 a T5 com o Haroldo;
   - comida diária na pensão;
   - Vidal na pista;
   - casa e cidade melhorando aos poucos;
   - sons de toque e quique;
   - trinca só no para-brisa da cabine 3D;
   - assinatura da carteira seguindo o nome do jogador;
   - balanceamento (a dívida e as reformas cabem em ~20 dias?).

## Esperando o dono

- Decidir se a prancheta deve pausar o tempo.
- Escrever o mistério da Dulce (por que ela parou de voar), para os textos finais das cartas.
- Aprovar no PC o download dos sons do Freesound, se ainda estiver pendente.
- Jogar para medir o equilíbrio do dinheiro.

## Estado atual

<!-- ATUALIZAR A CADA ENTREGA: último commit, testes, o que está em andamento -->
