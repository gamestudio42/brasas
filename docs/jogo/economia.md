# Dinheiro

O dinheiro do Juvenal fica em `apps/spike/src/game/economy.ts`. O arquivo é puro (sem Three, sem DOM)
e tem testes em `test/economy.test.ts`. Ele guarda:

- **no bolso**: o saldo em reais;
- **dívida com a Dona Dulce**: a dona da Aero Brasa emprestou o avião e espera sem pressa;
- **fiado no bar**: o prato feito anotado no caderno;
- **a receber na cooperativa**: talhões entregues e ainda não pagos;
- **extrato**: uma linha por entrada ou saída (dia, descrição, valor), com as últimas 40 guardadas.

Tudo vai no save (`ledger`). `money` e `debt` repetem o saldo e a dívida para as polaroides. Um save
antigo começa com o caderno novo e soma a dívida que já tinha.

## Preços (provisórios, todos em `ECONOMY`)

| O quê | Valor |
| --- | --- |
| Saldo no dia 1 | R$ 400 |
| Dívida no dia 1 | R$ 18.000 |
| Hectare tratado, qualidade 100% | R$ 65 × o serviço (0,7 pasto, 0,9 dessecação, 1 herbicida e inseticida, 1,15 fungicida) |
| Pouso sozinho às 16:30 | R$ 180 (`day.ts` repete o valor, e um teste confere) |
| Reboque do trator | R$ 120 |
| Tanque de combustível cheio | R$ 90 (a calda é do fazendeiro e não custa nada) |
| Prato feito no bar | R$ 18, no fiado |
| Trem torto · hélice lascada · tela rasgada · arranhado | R$ 650 · 900 · 380 · 150 |

Nada recusa uma conta: o que o bolso não cobre, a Dona Dulce adianta, vai para a dívida, e o
extrato mostra "DONA DULCE ADIANTOU".

## A safra e os contratos por época (12/12)

Um dia jogado é uma semana, e a safra (set→abr) dura uns 33 dias. O quadro de O.S. mostra só o que as fazendas
pedem no mês (`game/season-orders.ts`): a soja do Kaminski (T1, T2 e T3) a safra inteira, com o serviço da
época (dessecação em set–out, herbicida em nov, inseticida de lagarta em dez, fungicida em jan e mar,
inseticida de percevejo em fev, dessecação pré-colheita em abr); o pasto da São Bento só nas águas (nov–mar);
o arroz da Beira-Rio do plantio ao fim de fevereiro (out–fev); os talhões grandes do Chapadão na alta (nov–mar).
Uma O.S. já começada segue até o fim, mesmo fora do mês. Conta da safra (teste em
`test/season-orders.test.ts`): a dívida e as três reformas somam R$ 29,5 mil; num ritmo tranquilo, uns 25 ha
por dia, a safra rende uns R$ 40 mil, e uns 50 ha por dia rendem o dobro. Antes era R$ 190 o hectare, e um só
contrato do Chapadão pagava a dívida.

## Entradas

- **Contrato concluído (90%)**: paga a área dos talhões do contrato × R$ 65 × o serviço da época × qualidade. A qualidade
  é a cobertura × 1,15, menos 0,35 × a sobreposição, menos 1% por célula sensível atingida, limitada
  entre 0 e 1. O valor fica **a receber**: o aviso diz "CONTRATO CONCLUÍDO: R$ X NA COOPERATIVA".
- **Receber**: em RECEBER PAGAMENTO, na cooperativa. Quem não for buscar recebe ao dormir, e a
  fotonovela diz "A COOPERATIVA DEPOSITOU".

## Saídas

Combustível ao encher (no caminhão-pipa ou nos tambores do hangar, pago pelo que entrou), consertos na
bancada do hangar e no balcão de peças, reboque, pouso forçado e o fiado, quando pago no bar.

## Onde aparece

| Lugar | O que mostra |
| --- | --- |
| Linha de cima do hangar e das cenas da vila | O saldo |
| Caderneta do hangar | Saldo, dívida, fiado e o que a cooperativa deve; botão SALVAR O JOGO |
| Prancheta, aba CONTAS | Os quatro totais e as últimas linhas do extrato |
| O.S. | "PAGA R$ X · ASSIM: R$ Y" (o contrato bem feito, e o que paga na cobertura atual) |
| Bancada e COMPRAR | O preço de cada avaria, o total, se dá para pagar, e o botão CONSERTAR |
| Cooperativa | RECEBER PAGAMENTO, com botão |
| Bar | O dono e o FIADO E COMIDA: prato feito no fiado, pagar o fiado |
| Casa, JANTAR | Prato feito no fiado |
| Fim do dia (fotonovela) | "O CADERNO DE CONTAS": ganhou, gastou, no bolso, deve |

Os cartões do hangar ganharam um botão amarelo: clicar nele faz a ação, e clicar fora fecha.

## Testar

`__brasas.money()` devolve uma cópia do caderno. Com `{ cash, debt, tab, owe, damage }` ele ajusta
o caderno antes (o `owe` põe um contrato a receber, e `damage` define as avarias).

## Para depois

- Pagar a Dona Dulce: ainda não há onde. `payDebt` existe e está testado.
- Peças novas no balcão (o estágio de conservação comprado).
- O balanceamento dos preços, quando houver mais contratos.

## Reformas

As reformas do Seu Ozias levam o avião ao próximo estágio, pagas à vista: R$ 2.500 (estágio 1),
R$ 3.800 (2) e R$ 5.200 (3). A Dona Dulce adianta conserto, não melhoria. Sem dinheiro, o botão
avisa quanto falta. Detalhes em [campanha.md](campanha.md).

## Pagar a Dona Dulce

A caderneta do hangar (CADERNETA DE CONTAS) tem os botões de pagamento ao lado de SALVAR: uma
parcela fixa de R$ 500 (`INSTALMENT` em `hangar.ts`) e "PAGAR TUDO" com tudo o que o bolso cobre,
até o total da dívida. Quando a dívida zera com o avião no estágio 3, toca a tela 10 e o MVP termina. O
jogo continua livre depois disso.

## As telas dos lugares

Cada lugar onde o dinheiro mexe abre a sua tela, a arte do dono em `public/hud/lugares/`, com o
texto escrito pelo jogo na fonte pixel (`game/place-sheets.ts`; as áreas foram medidas na arte, em
`AREAS`). Os botões ficam nas plaquinhas e fitas da arte; um clique fora do papel (também na faixa escura em volta da cena) ou `Esc` fecha; cada tela
abre com som de papel.

| Tela | Onde abre | O que mostra | Botões |
| --- | --- | --- | --- |
| Quadro de contratos | quadro do hangar, RECADOS no bar | três O.S. nos papéis, a que está sendo voada primeiro, com área, quanto paga e EM ANDAMENTO, CONCLUÍDO ou NA FILA | um papel escolhe aquela O.S. (se não estiver pronta) e a abre na prancheta |
| Bancada | bancada do hangar | as avarias e o total na prancheta, uma etiqueta por avaria, o bolso, a próxima reforma | CONSERTAR (ou REFORMAR, sem avaria) |
| Caderneta | caderneta do hangar | bolso, dívida, fiado e o que a cooperativa deve; o extrato na página direita | SALVAR, PAGAR R$ 500, PAGAR TUDO |
| Balcão de peças | COMPRAR no Bilé | as 6 peças (motor, rádio, cabos, barra, painel, hélice), as da próxima reforma marcadas | REFORMAR |
| Contrato | ASSINAR na cooperativa | o contrato da O.S. em andamento | ASSINAR: o nome entra, o carimbo cai e a prancheta abre |
| Recibo | RECEBER PAGAMENTO e o fim do dia | o que os talhões pagam; no fim do dia, o resumo do dia | RECEBER, ou GUARDAR (o dia seguinte começa) |
| Fiado | FIADO no bar | o que deve, o bolso, os pratos | PAGAR, PRATO FEITO |
| Calendário | calendário do hangar | o mês, os dias passados riscados, hoje com círculo, e o capítulo num bilhete | nenhum |

Nos testes, `__brasas.hangar('bancada')` abre a tela, `__brasas.sheet()` diz qual está aberta e
`__brasas.sheet('CONSERTAR R$ 1.550')` aperta um botão.
