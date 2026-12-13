# Decisões

Registro curto, mais recente primeiro.

| Data | Decisão |
| --- | --- |
| 2026-12-13 | Teclas nos textos: `{k:<ação>}`, desenhada em vermelho e negrito na tecla que o jogador tem na página TECLAS. Tecla nunca vai entre parênteses (o vermelho basta): "GIRA A CHAVE NO G", não "(G)". Parênteses só para observação de verdade, e raros. Um teste falha se aparecer `({k:` ou uma tecla sozinha entre parênteses num texto. O radioaltímetro é do dono: escala fina 0–20 m com o verde largo, ponteiro curto até 300 m no anel de fora: [jogo/hud.md](jogo/hud.md) |
| 2026-12-12 | Nada de HUD de arcade: os indicadores ficam no painel ou no mundo. A janelinha de pouso ao lado da mira saiu; a descida na final virou um arco no pé do radioaltímetro, e o rádio avisa a descida rápida. A barra de luz (GPS) é anacrônica para 1986–1996: deve aparecer só no capítulo 4, quando o GPS chega, depois que as bandeirinhas existirem. Velocidade com piso (o instrutor não deixa estolar); um modo realista fica para o futuro: [jogo/pouso.md](jogo/pouso.md) |
| 2026-12-12 | Diorama: o tilt-shift entrou como EFEITO MAQUETE no MENU, ligado, só na qualidade ALTA. A borda do mundo como base de maquete foi descartada pelo dono: depois da área do serviço o terreno segue e some na névoa. O rascunho fica no `git stash` ("wip diorama edge") sem uso: [jogo/hud.md](jogo/hud.md) |
| 2026-12-12 | Prancheta: as abas ficam embaixo, na borda da prancheta, e ela cresce até 96% da janela, aceitando escala de 1/4 quando a inteira ficaria pequena (o dono prefere grande a pixel perfeito): [jogo/hud.md](jogo/hud.md) |
| 2026-12-12 | O painel ganhou o radioaltímetro de aplicação (no lugar do altímetro: barra sobre a lavoura, 0 a 30 m, verde 3–7, âmbar em volta, vermelho abaixo de 2) e a barra de luz de faixa sobre a borda do painel (siga a luz até o verde; FAIXA N/T). A lâmpada da altura só fica verde com os bicos abertos. As guias do meio da tela (a régua ao lado da mira) viraram opção do MENU, GUIAS NA TELA, desligada: [jogo/hud.md](jogo/hud.md) |
| 2026-12-12 | Exceções aprovadas pelo dono: GPT e Claude podem ser nomeados nos créditos do aviso de abertura; e o gag da fumacinha na cabine às 16:20 pode ser junto do voo (continua só subentendido, sem nome nem imagem) |
| 2026-12-12 | Os retratos não piscam: as folhas ficam sem olhos fechados |
| 2026-12-12 | Concluir um contrato não vira o dia. Antes do meio-dia o dia segue (dá para um segundo contrato); do meio-dia em diante o rádio manda voltar, o jogador sempre pousa e o dia termina no hangar |
| 2026-12-12 | Direção de arte geral, do dono: "deve tudo parecer um diorama". Formas de maquete (volumes limpos, telhados grossos, árvores em bola com tronco curto, props um pouco grandes), cores saturadas e quentes com poucos tons, sombra de contato barata no pé de cada coisa. A cidade segue cidade pequena de Minas (referência: Claraval): lotes de 12 m, casa na frente e quintal atrás (muro, mangueira, bananeira, varal, horta, galinheiro, puxadinho), os fundos se encostando. `BAKE_VERSION` passou a mvp-9: [mundo/mapa.md](mundo/mapa.md) |
| 2026-12-12 | A cidade é um set próprio feito por script no Blender (`tools/blender-cidade/`), no layout do mapa da vila em pixel girado meia volta (o canto do hangar é o hangar real). A igreja e a praça foram para o canto nordeste; a cooperativa, para o oeste. `BAKE_VERSION` passou a mvp-8: [mundo/mapa.md](mundo/mapa.md) |
| 2026-12-12 | O Seu Ozias e o Bilé seguem as folhas de expressões (Ozias de boné vermelho; Bilé de uns 40 anos e cabelo escuro). O avião zero das telas é verde-oliva com faixa creme: [arte/pipeline.md](arte/pipeline.md) |
| 2026-12-12 | Ambiente, bichos, rajada e papel são gravações Freesound CC0, vindas do Prestes. A fala é um murmúrio sem palavras, com timbre próprio por personagem e banda AM no rádio. Motor e o resto continuam procedurais até o dono autorizar baixar: [jogo/som.md](jogo/som.md) |
| 2026-12-12 | Do Prestes vieram mais dois kits, a cidade (`buildings-town.glb`) e as pedras (`stones.glb`), e mais peças do kit rural e dos props. Em código: currais com gado, pomares, rebanhos, espantalhos, cupinzeiros, buritis e uma queimada no horizonte. Medido ~1,0 ms/frame antes e depois, dentro do ruído: [mundo/mapa.md](mundo/mapa.md) |
| 2026-12-12 | As estradas viram splines e ganham uma fita própria (sulcos, acostamento, borda suave) por cima do chão pintado, que tem texel de 4 m e deixava a estrada em escada. Cerca, mata-burro e placa na estrada principal. `BAKE_VERSION` passou a mvp-7: [mundo/mapa.md](mundo/mapa.md) |
| 2026-12-12 | As pontes são achadas onde a estrada cruza o rio, em vez de ficarem num ponto fixo. A antiga estava 10 m ao lado da estrada e plana: [mundo/mapa.md](mundo/mapa.md) |
| 2026-12-12 | A sombra do avião fica no chão: 6 cm acima da terra, ou no topo da lavoura, e nunca acima das rodas. Antes ela flutuava a 2,6 m e, no chão, aparecia à frente do avião. Ela clareia com a altura e some a 70 m: [jogo/voo.md](jogo/voo.md) |
| 2026-12-12 | O aeródromo pintado (cabeceiras 09/27, barras, linha central) ganha um indicador de rampa de 4 luzes a 3°, uma biruta que gira com o vento, uma pista de táxi de terra e um pátio com cerca e casinha do rádio. `BAKE_VERSION` passou a mvp-6: [mundo/mapa.md](mundo/mapa.md) |
| 2026-12-12 | O toque dá um carimbo (MACIO, FIRME, DURO ou QUICOU), poeira, um baque e um comentário no rádio. Na Aero Brasa, depois do pouso, o rádio e uma seta levam o avião ao quadrado do pátio, que abre o hangar. `BAKE_VERSION` passou a mvp-5 porque o pátio cresceu até a pista: [jogo/pouso.md](jogo/pouso.md) |
| 2026-12-12 | A altura da barra aparece numa régua ao lado da mira e numa lâmpada verde, amarela ou vermelha no painel. A O.S. mostra "CHÃO" com o avião nas rodas. O jogo aceita de 3 a 7 m, e a aplicação real é a uns 3–4 m: [jogo/pulverizacao.md](jogo/pulverizacao.md) |
| 2026-12-12 | A prancheta aberta (`Esc`, clique) para o tempo: relógio, física, voo e som. O `M` virou uma olhada: segurado, mostra o MAPA sem parar nada; solto, fecha. Regra em `game/clipboard-time.ts`, com teste: [jogo/controles.md](jogo/controles.md) |
| 2026-12-12 | A pausa é só do voo (o hangar e a fotonovela já esperam o clique). Usa `F2` ou `Pause`, porque `P` é o elástico e `Esc` abre a prancheta, e também pausa sozinha quando a janela perde o foco. A prancheta continua com o elástico e não pausa: [jogo/controles.md](jogo/controles.md) |
| 2026-12-12 | O aviso de ficção do lore aparece antes do título, toda vez que o jogo abre; `?aviso=0` pula: [jogo/titulo.md](jogo/titulo.md) |
| 2026-12-12 | As cartas da Dona Dulce são 3, uma por capítulo a partir do 2. Ficam largadas no hangar e abrem em tela cheia. O texto é rascunho até o lore fechar o mistério dela: [jogo/campanha.md](jogo/campanha.md) |
| 2026-12-12 | A dívida se paga na caderneta do hangar: parcela de R$ 500 ou tudo o que o bolso cobre. Com estágio 3 e dívida zero, toca a tela 10 e o jogo segue livre: [jogo/economia.md](jogo/economia.md) |
| 2026-12-12 | Os capítulos 2 a 4 e as telas 1 a 10 são dados (`story.ts`), com gatilhos por evento. Os capítulos avançam por estágio do avião e dívida, nunca pelo calendário. O estágio sobe com reformas na bancada, pagas à vista: [jogo/campanha.md](jogo/campanha.md) |
| 2026-12-12 | Retratos falantes na fotonovela: 64 × 64 a 3×, com o Juvenal à esquerda e os outros à direita. A boca alterna entre neutro e falando enquanto o texto aparece. São 8 expressões para os três principais e 4 para os outros, próprias de cada um, mais um mapa de humores genéricos para o rosto mais próximo. As folhas têm células de 384 com fundo magenta: [jogo/campanha.md](jogo/campanha.md) |
| 2026-12-12 | O rádio é da Dona Rosália (rádio AM). A Dona Dulce entra só para assuntos da empresa. Cada fala diz quem fala, com retrato no painel. O jogo começa em 01/09/1986, e o Juvenal tem 50 anos. Nomes do lore no hangar: Bilé, Cida, Seu Ozias, Doutor Haroldo: [jogo/campanha.md](jogo/campanha.md) |
| 2026-12-12 | O jogador é o Juvenal Brasa (nome em `PLAYER`). A missão 1 é o teste de contratação no avião novo; ao voltar, a Dona Dulce entrega a carteira de piloto (aba PILOTO) e o avião velho, emprestado: [jogo/campanha.md](jogo/campanha.md) |
| 2026-12-12 | Som todo procedural em WebAudio, sem arquivos: motor, vento, barra, rádio, estol, batida, cliques: [jogo/som.md](jogo/som.md) |
| 2026-12-12 | Cabine 3D low poly é a padrão na vista de cockpit: o painel 2D some e vira o painel da cabine (clicável por raio); fora, o painel 2D fica. Cabine 2D em `?cabine=2d`: [jogo/cabine.md](jogo/cabine.md) |
| 2026-12-12 | Dinheiro: saldo, dívida com a Dona Dulce, fiado e extrato; o contrato paga na cooperativa (ou ao dormir) e nada recusa conta: a Dona Dulce adianta e vira dívida. Preços em `economy.ts`: [jogo/economia.md](jogo/economia.md) |
| 2026-12-12 | Barra aberta alta demais avisa MUITO ALTO no rádio e na tela |
| 2026-12-12 | Cabine em pixel art no jogo: canopi, mão no manche e laterais sobre o 3D, olhar até ±110° e ±20° |
| 2026-12-12 | Vila em pixel art entre o hangar e o fim do dia; a casa serve para dormir |
| 2026-12-12 | O dia dura 72 min reais (6:00–16:20), para sobrar tempo de passear: T1+T2 no avião velho terminam por volta de 12:00 |
| 2026-12-12 | Às 16:20 ainda fora: pouso forçado ruim, avaria leve e R$ 180 de reparo; parar antes não custa nada |
| 2026-12-12 | O jogo abre no hangar em pixel art, e parar na Aero Brasa volta para ele; o resto das cenas também será pixel art com navegação entre telas |
| 2026-12-12 | O hopper cresce com os consertos: 26 · 31 · 36 · 40 s de barra |
| 2026-12-12 | MENU com qualidade (pixel 4/3/2, alcance da vegetação, sombra) e visual pixel ou limpo |
| 2026-12-12 | Cabine em pixel art: canopi, painel, mão no manche e laterais em camadas sobre o 3D (proposta) |
| 2026-12-12 | Pouso fora da pista em terreno aberto: avaria e reboque (+1h30); batida recomeça o dia pelo autosave da manhã |
| 2026-12-11 | Hopper finito e volta para encher no caminhão-pipa; decolagem manual; pouso medido com vento lateral |
| 2026-12-11 | Avião de manche de bastão, como os agrícolas reais |
| 2026-12-11 | Painel sem texto, ajuda no `F1`; mapa e O.S. numa prancheta com abas |
| 2026-12-10 | Um avião só no MVP, o Carcará Seriema 260, em quatro estágios de conservação; instrumentos falham e o avião sacode quando velho |
| 2026-12-10 | Altura ideal da barra 3–7 m, faixa de ~19 m; uma única conta de deriva para fumaça, névoa, cobertura e pontuação |
| 2026-12-08 | Voo "apontar e ir" (mouse aim com instrutor): [DECISAO-voo.md](DECISAO-voo.md) |
