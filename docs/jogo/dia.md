# O dia

✅ No jogo (`main.ts`, `game/day.ts`).

## O relógio

- O dia de voo vai das **6:00 às 16:20** (620 minutos de jogo) em **72 minutos reais**
  (`DAY_REAL_MINUTES` em `main.ts`).
- O relógio **para** no hangar, na prancheta aberta e nas fotonovelas.
- A hora aparece no visor do rádio (canto de cima) e na O.S. da prancheta.

**Balanço:** o piloto de teste, no avião velho, faz o T1 e o T2 com as idas ao caminhão em 37 a
42 minutos reais; o dia simulado termina entre 11:20 e 12:03. Sobram umas 4 horas para voar à
toa, fazer traslado, esperar um reboque (1h30) ou errar. As missões da campanha devem ter no
máximo uns 2 talhões pequenos ou 1 médio (📋).

## A luz do dia

O sol anda com o relógio (`world/daylight.ts`): nasce a leste, fica alto ao norte ao meio-dia e se põe
a oeste. De manhã a luz é quente e baixa e a névoa é mais grossa e úmida; ao meio-dia é branca e seca; à
tarde fica dourada. A névoa da pulverização dura uns 75 s de manhã e uns 30 s ao meio-dia.

## Avisos no rádio

| Hora | Fala |
| --- | --- |
| 15:30 | "15:30: POUSE ANTES DAS 16:20, VIU?" |
| 16:20 | Fim do expediente |

## Fim do dia

- **Contrato concluído:** o número do dia não muda no ar (só vira ao GUARDAR o recibo do dia, ou ao
  dormir). Concluído antes do meio-dia, o dia segue e dá tempo de um segundo contrato. Do meio-dia em
  diante (`DAY_LAST_CONTRACT` em `day.ts`), a Rosália diz "SERVIÇO DO DIA FEITO! POUSE E VOLTE PRO
  HANGAR": o jogador sempre pousa, e o dia termina ao entrar no hangar (a fotonovela de fim de dia e o
  recibo). Um acidente depois do contrato volta para o momento em que ele foi concluído.
- **Parou a tempo** (no hangar, ou parado ao lado do caminhão da Aero Brasa): nada acontece.
  Chegar ao hangar depois das 16:20 mostra a fotonovela de fim de dia e abre a manhã seguinte.
- **Ainda no ar às 16:20:** sai uma fumacinha clara da cabine (`CabinSmoke` em `aircraft-wear.ts`) e
  a Rosália diz "FUMACINHA NA CABINE? POUSA ESSE TROÇO, HOMEM!". É o fim do expediente, só subentendido
  (exceção aprovada pelo dono à regra de nunca junto do voo). Pousou na base antes das 16:30: nada acontece.
- **Ainda no ar às 16:30** (`DAY_AUTOLAND`): o Seriema pousa sozinho. A tela escurece, o avião volta
  para o hangar com a avaria "arranhado", e o conserto de R$ 180 (`FORCED_LANDING_COST`) entra no extrato
  como "POUSOU SOZINHO 16:30". A fotonovela de fim de dia mostra "ÀS 16:30 O SERIEMA POUSOU SOZINHO:
  AVIÃO ARRANHADO, R$ 180 DE REPARO." Sem reboque e sem recomeçar o dia.
- 📋 Dinheiro de verdade: o campo de dívida já existe no save; ganho por contrato ainda não.
- 📋 Uma cena de fim de dia em pixel art (casa ou varanda do piloto) no lugar da fotonovela provisória.

## Os dias sem voo (o resto da semana)

Cada dia jogado é o dia de serviço de uma semana. O dono pediu, em 12/12, que o resto da semana não passasse vazio.
Então, de vez em quando, a manhã abre com um quadro da fotonovela contando o que se passou nela
(`game/off-days.ts`, com testes). Ele toca depois do recibo da noite e da história do dia (`story('dia')`),
pelo `morningPanels(dia)` do `main.ts`. Ali o dia marcante do clima (thread do clima) vem antes, e o
evento vem depois. O voo do dia segue normal; nenhum dia se perde.

| Evento | Quando | O que deixa |
| --- | --- | --- |
| Oficina com o Seu Ozias | semana de pancadas, de outubro a abril, com avaria (sem avaria, só em mar–abr) | o Ozias conserta de graça a avaria mais barata |
| Quermesse da padroeira | a semana perto de 12/10 (ou jun–jul, se o jogo passar de abril) | nada: uma dança |
| Levar a Dona Dulce à cidade | semana nublada ou abafada, de novembro a março | nada: um recado |
| Pescaria no rio | março ou abril, semana seca, com a colheita acabando | nada: um descanso |

Cada um acontece uma vez por safra (set a ago). Não acontecem no teste nem antes do dia 3, nem em dia marcante
do clima, e nunca com menos de 4 dias entre dois (`OFF_DAY_GAP`). Os já contados ficam no save
(`campaign.offDays`, chaves como "oficina-1986-15"). Eles não dão nem tiram dinheiro, até o rebalanceamento da
economia. Na safra jogada (01/09/1986 até uns 20/04/1987, dia 34), o sorteio do clima de hoje dá: quermesse
no dia 7, cidade no 11, oficina no 15 e pescaria no 29. Gancho: `__brasas.semana()` lista o plano da safra;
`__brasas.semana('oficina')` toca o evento agora. A arte vem das telas 15 a 18 do `GERAR-EVENTOS.md`; até lá,
o desenho é em código.
