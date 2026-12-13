# Parecer da primeira versão (0.1.0-alpha)

Revisão feita de 13 para 14/12/2026, a pedido do dono ("jogue tudo e me fale se é viável, se está tudo
funcionando... a campanha é jogada de ponta a ponta? o dinheiro está balanceado?"). **Nada foi enviado e
nenhum repositório foi criado.** O `main` é um commit só com tudo; o histórico inteiro (300 commits) ficou no
branch local `historico-completo`, que não sobe.

## Veredito

**Viável: pode subir como 0.1.0-alpha.**

- **Todas as telas e cenas abrem e funcionam** (lista abaixo), sem erro no console e sem arquivo faltando.
- **A campanha vai de ponta a ponta**: novo jogo, teste, carteira, contratos de setembro a março, as três
  reformas, a dívida paga e a tela 10 no fim da temporada. Achei e consertei um defeito no fim (abaixo): quem
  pagava tudo antes da última semana só via o final depois de voar e pousar no dia 27; agora ele toca na manhã
  do dia 27.
- **O dinheiro fecha**, com folga moderada (conta abaixo). Quem voa bem paga tudo por volta da semana 20 a 23;
  quem voa pouco não fecha a conta no dia 27, mas o jogo segue livre e nunca trava (não há tela de derrota).
- 189 testes passam; o build de publicação (`BASE_PATH=/brasas/`) roda num clone limpo.

## Telas e cenas conferidas

Conferido = aberto no jogo de verdade (servidor de desenvolvimento e build `/brasas/`, Chrome sem janela),
com os erros do console e as respostas HTTP registrados. Todas sem erro.

**Entrada**
- [x] Abertura (endereço do estúdio), aviso, título `V0.1.0-ALPHA`, NOVO JOGO, CONTINUAR, configurações
- [x] Telas 1 a 3 (novo jogo), digitação, rosto falando, balanço do retrato

**Hangar**
- [x] Quadro de contratos
- [x] Calendário
- [x] Caderneta de contas: pagar a parcela (R$ 500) e PAGAR TUDO, dívida baixa certo
- [x] Bancada: consertos e reforma (estágio 2 para 3, R$ 5.200 saem do bolso)
- [x] Tambores (encher), rádio (liga e desliga, frase do dia), gato
- [x] Cartas da Dulce 1 a 4: cada uma abre a fotonovela de papel e fica marcada como lida
- [x] Portão: sair para voar

**Vila e interiores**
- [x] Vila, Praça da Igreja
- [x] Ferro-velho e peças: Bilé, comprar (balcão), catálogo, sucata, encomendas
- [x] Bar e mercearia: dono, fiado e comida (prato feito no fiado, R$ 18), recados, notícias e clima,
  telefone, mesa de truco (as conversas giram)
- [x] Cooperativa: Cida, assinar contrato, escolher talhão (mapa), receber pagamento (o dinheiro entra), histórico
- [x] Casa: jantar, álbum (salvar e carregar), cozinhar, previsão de amanhã, rádio, dormir

**Prancheta e voo**
- [x] Prancheta: O.S., MAPA, MENU, SALVAR, PILOTO
- [x] Pausa, ajuda (F1)
- [x] Voo: câmera de fora com o painel 2D, cabine 3D, olhar para a chave
- [x] Pulverização (névoa, cobertura subindo), carimbo de pouso
- [x] Batida: tela escura, volta ao teste no primeiro passo
- [x] Voo guiado do teste: cada passo dito uma vez

**História e dias**
- [x] Telas 4 a 10 (33 falas no total), cada rosto mexendo a boca em todas as expressões
- [x] Folgas: quermesse, cidade, oficina, pescaria (caem nos dias 7, 11, 15 e 29)
- [x] Fim do dia: fotonovela do pôr do sol, recibo do dia (GUARDAR), manhã seguinte; dormido do dia 23 ao 30
- [x] Fim da temporada: tudo pago e avião reformado, a tela 10 toca na manhã do dia 27; depois, jogo livre
- [x] Cenários `teste-feito`, `novembro`, `fevereiro` e `final`

## A campanha de ponta a ponta

Novo jogo, teste guiado, carteira e as telas da história foram jogados em sequência. Do meio para o fim, os
cenários põem o jogo em novembro e fevereiro; dali, reforma, dívida paga e noites dormidas até o dia 30
fecharam a história com a tela 10. O pagamento de um contrato concluído (90% de cobertura) passa pelo mesmo
caminho que foi testado: a cooperativa fica devendo, o jogador recebe no balcão.

## O dinheiro

Um dia do jogo é uma semana. A temporada vai até o dia 27.

- **Para fechar a conta:** R$ 18.000 da dívida mais R$ 11.500 das três reformas (2.500, 3.800 e 5.200)
  = **R$ 29.500**, mais uns R$ 3.000 de combustível e comida na temporada.
- **O que entra:** R$ 65 por hectare, vezes a taxa do serviço e a qualidade. T1 do Kaminski paga cerca de
  R$ 445; T2 e T3, R$ 2.000 a 2.500; São Bento, R$ 4.500; Beira-Rio, R$ 2.100 a 2.400; Chapadão, R$ 7.300 a 8.400.
- **Ritmo:** a 25 ha por dia o jogador junta perto de R$ 44.000 até o dia 27; folgado, sem sobrar demais.
  A 15 ha por dia não fecha a tempo, e o jogo continua: a Dulce cobre a conta que passar do bolso e soma na dívida.
- **Começo apertado de propósito:** R$ 400 no bolso, o tanque do avião velho rende cerca de 3 ha por carga.
  A primeira reforma (R$ 2.500) é o primeiro alívio.

Ajuste sugerido para depois, não para esta versão: medir com jogadores quantos hectares por dia eles fazem.

## O que foi consertado nesta revisão

- **Final da campanha:** a tela 10 só vinha num pouso no hangar; agora vem também na manhã (o defeito acima).
- **Bocas:** cada expressão tem a boca no lugar dela (Juvenal, Dulce e Rosália); antes só o rosto neutro mexia
  a boca.
- **Rádio:** a frase é dita uma vez e fica no display; uma ordem nova ou um dia novo limpa o display.
- **Tela da batida**, **palmeiras da cidade** (modelo de tucumã inexistente), **.gitignore** e capturas do
  **README**.
- Pedidos do dono na mesma noite: alavancas do GPT, gente do bar maior, motor mais alto subindo com a manete,
  cenários de teste. Tudo em `docs/historico.md`.

## O que não deu para conferir

- **Som no ouvido:** o PC fica sem som. O motor foi medido fora do navegador; o equilíbrio é com o dono.
- **Mouse em voo** (pointer lock): o navegador dos testes não dá; só no Chrome do dono.
- **Cada contrato voado à mão até o fim:** o piloto automático dos testes bate nos quebra-ventos de eucalipto
  (a 12 m fez 37% do T1 em 20 minutos, com 6 batidas). É limite da ferramenta, não do jogo; o dono voa.
- **Desempenho em máquina fraca:** os testes usam renderização por software.

## Pendências conhecidas (nenhuma impede jogar)

- **Tucumã no pasto:** a lista de espécies ainda pede tucumã; a vegetação o pula sem aviso. Trocar mexe no
  mundo gerado (`BAKE_VERSION`).
- **Os cenários** começam com dinheiro e dívida estimados; o extrato só mostra o saldo inicial.
- **O pacote JS tem 1,1 MB** (334 KB com gzip): o Vite avisa, mas carrega bem.
- **Docs em português** com caminhos `C:\projetos\...`: notas do projeto. O README já está em inglês.

## Tamanho

637 arquivos rastreados, 112 MB, o maior com 4,4 MB (`buildings-town.glb`); longe do limite de 100 MB por
arquivo do GitHub. Sem LFS, como o dono decidiu. O `dist/` tem 37 MB.

## Para publicar (quando o dono mandar)

1. Jogue o `main` uma vez (`pnpm dev`, http://localhost:5199). Para pular o teste: `?cenario=teste-feito`.
2. Crie o repositório vazio `gamestudio42/brasas` no GitHub (sem README, sem licença: já estão aqui).
3. No PC:
   ```bash
   cd C:\projetos\brasas
   git checkout main
   git remote add origin https://github.com/gamestudio42/brasas.git
   git push -u origin main
   ```
4. No GitHub, Settings > Pages > Source: **GitHub Actions**. O `deploy.yml` publica sozinho a cada push no
   `main`, em `gamestudio42.github.io/brasas/` (e `gamestudio42.com.br/brasas/`).
5. Opcional: `git tag v0.1.0-alpha && git push --tags`, e o `gs42.json` na lista do site do estúdio.

Suba **só o `main`** (`git push -u origin main`, nunca `--all`): o `historico-completo`, o `mapa-mvp` e os outros
branches têm o histórico antigo. Para voltar ao histórico completo antes do push:
`git update-ref refs/heads/main historico-completo`.
