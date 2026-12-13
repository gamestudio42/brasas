# BRasas: roteiro da campanha e o que falta

Dec 12, 2026 · @Clovis Parzewski Ribeiro Guimarães

## Resumo

O MVP conta o primeiro ato do lore, "Caindo aos pedaços": do teste de contratação até o Seriema zero e a dívida com a Dona Dulce quitada. São 4 capítulos, cerca de 20 dias de jogo e 10 telas de fotonovela.

O ritmo de cada dia já está no jogo: o dia vai das 6:00 às 16:20, com cerca de duas missões, e o resto do tempo é passeio, conserto, ferro-velho e conversa. Os capítulos são liberados por marcos de conserto e de dinheiro, e não por calendário. Assim ninguém fica preso nem perde o avião.

Os atos 2 a 4 do lore (1989–1996) e o epílogo de 2025 ficam como roteiro futuro, fora do MVP.

Base: [Brasas: lore da época de ouro](https://claude.ai/artifact/12NXxizEkgJQ9K4Hefb6r6).

## Elenco

Os nomes e papéis vêm do lore. A coluna "No jogo hoje" diz onde o personagem já aparece.

| Personagem | Quem é | Função no MVP | No jogo hoje |
| --- | --- | --- | --- |
| Juvenal "Brasa" | O jogador, piloto de uns 50 anos, malandro de bom coração | Protagonista | Carteira de piloto, fotonovela |
| Dona Dulce | Dona da Aero Brasa, ex-pilota lendária que parou de voar | Credora, chefe, mistério do hangar | Fotonovela da missão 1 |
| Dona Rosália | Dona da pensão e da rádio AM | Voz do rádio: notícias, vento, contratos, fofoca | Falas do rádio |
| Seu Ozias | Mecânico aposentado, rabugento | Bancada do hangar, consertos, dicas de voo | Bancada (sem sprite) |
| Bilé | Dono do ferro-velho | Peças usadas e baratas | Sprite no ferro-velho |
| Doutor Haroldo | Agrônomo gaúcho da cooperativa | Contratos, regras de vento e segurança | Ainda não |
| Cida | Secretária da cooperativa (a arte de óculos) | Pagamentos, histórico | Sprite na cooperativa |
| Dono do bar | Dono do bar e venda | Fiado, fofoca | Sprite no bar |
| Família Kaminski | Colonos paranaenses da primeira soja | Primeiros clientes (T1) | Nome no T1 |
| Tião e Neném | Irmãos adolescentes, bandeirinhas | Marcam as faixas na lavoura | Ainda não |
| Capitão Vidal | Dono da empresa rival, Pawnee importado | Deboche e disputa de contrato | Ainda não |

## Roteiro do MVP

O MVP tem 4 capítulos. Cada capítulo abre e fecha com telas de fotonovela, numeradas como no lore (1 a 10). O estágio do avião segue o código: 0 é detonado e 3 é zero. O jogo começa em setembro de 1986, em Santa Brasa do Chapadão.

### Capítulo 1. O teste (dia 1)

- Abertura: tela 1, "Expulso de casa", e tela 2, "Chegada".
- Tela 3, "O teste": o Juvenal voa o avião novo da Dulce, no estágio 3.
- Missão 1: pulverizar o T1 dos Kaminski no teste de contratação. É o tutorial, com decolagem, altura da barra, vento e pouso. Já está no jogo.
- Fecho: tela 4, "A surpresa". A Dulce entrega a carteira de piloto e o Seriema velho, no estágio 0, com a dívida de R$ 18.000. Já está no jogo.

### Capítulo 2. Caindo aos pedaços (dias 2 a 6)

- Tela 5, "O primeiro contrato": os Kaminski contratam desconfiados, com o T1 e o T2 no avião velho.
- Tela 6, "O primeiro voo": aparece no primeiro voo com fumaça preta, com a Rosália no rádio.
- Tela 7, "O ferro-velho": aparece na primeira visita ao Bilé.
- Tela 8, "Noite em casa": aparece na primeira noite dormindo em casa.
- Objetivo: juntar dinheiro para a revisão do motor e o rádio novo, os primeiros consertos do lore. Eles levam o avião ao estágio 1.
- Pistas da Dulce: a primeira carta achada no hangar.

### Capítulo 3. A cidade de olho (dias 7 a 13)

- Novos clientes: os talhões T3 a T5, com vento cruzado e obstáculos, contratados pelo Doutor Haroldo na cooperativa.
- Tela 9, "O rival": o Capitão Vidal disputa um contrato e debocha do Seriema.
- Bandeirinhas: Tião e Neném entram em campo e marcam as faixas.
- Objetivo: alinhar a asa, trocar os cabos e depois a barra e os bicos, levando o avião aos estágios 2 e 3.
- Pistas da Dulce: a segunda e a terceira carta, e uma foto antiga.

### Capítulo 4. Seriema zero (dias 14 a 20)

- Objetivo: revisar o painel e terminar de pagar a dívida.
- Contrato final: um serviço grande para os Kaminski, com a cidade assistindo.
- Tela 10, "Avião zero, dívida paga": a cidade reunida na pista.
- Depois: jogo livre, com a mesma cidade e os mesmos contratos, até chegar o ato 2.

### Perguntas em aberto

- A dívida de R$ 18.000 cabe em uns 20 dias com os preços atuais? Isso precisa ser medido jogando.
- A parcela semanal do lore entra, ou fica só a dívida aberta?
- O mistério da Dulce, ou seja, por que ela parou de voar, precisa de um texto final para o capítulo 4.

## Artes para gerar

Para fechar a história do MVP faltam 3 grupos de arte: as 10 telas da fotonovela, os retratos falantes e as cartas da Dulce. Os prompts de todos já estão prontos. Cada arquivo de prompts tem um bloco completo por imagem: anexe o gabarito indicado e cole o bloco.

| Prioridade | O quê | Quantas | Prompts e gabarito | Status |
| --- | --- | --- | --- | --- |
| 1 | Fotonovela, telas 1 a 10 | 10 | `brasas/hud/fotonovela/prompts-fotonovela.md` + `gabarito-fotonovela-1920x1080.png` | Prompts prontos |
| 1 | Retratos de Juvenal, Dulce e Rosália (8 expressões) | 3 folhas | `brasas/hud/retratos/prompts-retratos.md` + `gabarito-8-expressoes-1536x768.png` | Prompts prontos |
| 2 | Retratos de Ozias, Bilé, Haroldo e Cida (4 expressões) | 4 folhas | mesmo arquivo + `gabarito-4-expressoes-1536x384.png` | Prompts prontos |
| 3 | Retratos do dono do bar, Kaminski, Vidal, Tião e Neném | 5 folhas | mesmo arquivo | Prompts prontos |
| 2 | Cartas e foto antiga da Dulce, achadas no hangar | 3 | brasas/hud/cartas/prompts-cartas.md (sem gabarito) | Prompts prontos |
| 3 | Hangar com caminhonete ou porta lateral (saída para a vila) | 1 | ajuste do prompt do hangar | Opcional |
| 3 | Bar sem a mesa pintada (a mesa do truco entra por cima) | 1 | ajuste do prompt do bar | Opcional |

Já estão prontas e no jogo: o painel nos 4 estágios, o avião nos 4 estágios, a prancheta, o mapa de papel, as polaroides, os botões, os ícones, o hangar, o mapa da vila, as 4 cenas internas, os 4 personagens de balcão, o logo, a carteira de piloto e as fichas da Dulce e do Juvenal.

A tela de aviso da abertura é só texto, e o jogo desenha.

Os arquivos ficam na pasta do projeto, em `brasas/hud/`.

## O que falta no jogo

O voo, a pulverização, o dia, o dinheiro, a vila, a cabine 3D, o som e o capítulo 1 já funcionam. Para o MVP ficar completo de ponta a ponta faltam os itens abaixo, em ordem de prioridade. Eu faço todos eles no código. Da sua parte, só as artes da seção anterior.

### Para fechar a história

- [x] Sistema de retratos falantes: a boca anima e a expressão vem marcada em cada fala
- [x] Capítulos 2 a 4 como dados, com os gatilhos das telas 5 a 10
- [x] Pagar a dívida à Dulce na caderneta, e o fim do MVP com o avião zero e a dívida paga
- [x] Cartas da Dulce no hangar, uma por capítulo (texto ainda é rascunho)
- [x] Tela de aviso na abertura

### Para o loop ficar completo

- [ ] Os 5 defeitos do lore ligados aos consertos: motor engasgando, avião balançando, barra vazando, rádio chiando e ponteiro de combustível solto
- [ ] Peças: usadas e baratas no Bilé, novas na cooperativa pelo triplo do preço
- [ ] Contratos novos com o Doutor Haroldo: T3 a T5, vento e distância de casas e rios como regra de segurança
- [ ] Comida diária na pensão da Rosália, com fiado quando faltar dinheiro
- [ ] Balancear a dívida e os preços para o MVP caber em uns 20 dias de jogo

### Para dar vida à cidade

- [ ] Tião e Neném como bandeirinhas low poly na lavoura, marcando a próxima faixa
- [ ] Capitão Vidal com o Pawnee na pista e disputando contratos
- [ ] Casa do piloto melhorando aos poucos: colchão, cama, ventilador, rádio
- [ ] A cidade mudando com o progresso: rua calçada, silo novo, festa da colheita

### Polimento

- [ ] Sons do toque e do quique no pouso
- [ ] Trinca só no para-brisa da cabine 3D, sem aparecer nas janelas laterais
- [ ] Assinatura da carteira seguindo o nome do jogador
- [ ] Música de rádio de raiz, se um dia houver licença ou composição própria

Os atos 2 a 4, a expansão para o Sul e o epílogo de 2025 ficam para depois do MVP.
