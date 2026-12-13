# Pulverização

✅ No jogo.

## Altura da barra (`game/drift.ts`, `swathAt`)

A faixa e a dose dependem da altura da barra sobre a lavoura, em curvas suaves, sem degrau:

| Altura | Faixa | O que acontece |
| --- | --- | --- |
| 1–2 m | 7–9 m | Dose passa de duas no meio: conta como sobreposição |
| 3–7 m | ~19 m | Ideal: dose uniforme |
| 8–14 m | Abre | Dose cai, as bordas viram deriva |
| 15–20 m ou mais | — | Quase tudo deriva, sem efeito |

O vento antecipa a deriva com a altura. A mesma conta alimenta a cobertura, a névoa, a
DERIVA FORA e a pontuação. O HUD mostra ALTURA DA BARRA numa régua verde/ocre/vermelha.

## Aviso de barra alta

Com a barra aberta no ar, `boomAdvice` (em `drift.ts`) olha a faixa a cada momento:

- Se mais de 40% da calda vai embora com o vento (`kept < 0,6`, por volta de 15 m acima da lavoura),
  o rádio diz "MUITO ALTO! A CALDA / VOA EMBORA. DESÇA" e o aviso "MUITO ALTO: DESÇA A BARRA A 3-7 M"
  aparece. Isso se repete a cada 4 s enquanto continuar.
- Abaixo de 1,5 m aparece "MUITO BAIXO: SUBA UM POUCO".

O motivo: a 20 m o tanque esvazia (15% a cada 4 s no avião velho) e quase nada cai na lavoura. Antes
não havia aviso, então o jogador via a fumaça, a COB. parada em 0% e não entendia. O teste de
regressão está em `test/drift.test.ts`, e `__brasas.placeOverField(talhão, altura)` põe o avião
numa passada para testar com as teclas reais.

## O que se vê

A fumaça sai dos bicos, freia no ar, alarga, desce e some em ~2 s; onde o produto cai fica uma
névoa baixa e fraca que vai embora com o vento o tempo todo e some em 60 a 90 s, cada fiapo no seu
tempo (dois `Points` com pool fixo). O chão já aplicado fica bem mais escuro e azulado, de folha
molhada (`uSpray` no shader do terreno), até o fim do dia: de manhã só o contrato em andamento guarda
as marcas, como num save (`nextDay`).

## Contratos e cobertura

| Tecla | Contrato | Talhões |
| --- | --- | --- |
| `1` | Kaminski · T1 | `kaminski/T1` (soja, 400 × 190 m) |
| `2` | Kaminski · T2 e T3 | `kaminski/T2`, `kaminski/T3` (soja em nível) |
| `3` | São Bento · pasto | `saobento/pasto` |
| `4` | Beira-Rio · arroz | `beirario/arroz` (a faixa até o rio é área sensível) |
| `5` | Chapadão · F1 a F3 | `chapadao/F1–F3` |

A meta é 90% de cobertura com pouca sobreposição; a cobertura é contada por talhão
(`CoverageTally`, em `packages/kernel`). Chegar a 90% marca CONTRATO CONCLUÍDO e começa um novo
dia de autosave. `Enter` mostra o cartão com a nota.

## Resultados medidos (piloto de teste, `__brasas.sprayRun`, barra a 5 m)

| Caso | Resultado |
| --- | --- |
| T1, estágio 3, sem limite de tanque | 10 passadas, 90%, 7,3 min |
| T1, estágio 3, tanque de 26 s, voltando para encher | 12 passadas, 90%, 14,2 min, 2 idas ao caminhão |
| T1 e T2, estágio 0 | T1 em 15,6–16,6 min, T2 em 21,5–25,6 min (com 1–2 batidas do piloto de teste) |

O piloto de teste (`game/pass-pilot.ts` e `game/strip-pilot.ts`) voa como um jogador, só com a
mira, a manete e a barra. Ele ainda não faz o T3 limpo.

## A altura da barra, à vista

Na aplicação de verdade, o avião agrícola passa com a barra a uns 3–4 m da cultura. O jogo aceita de
3 a 7 m (`IDEAL_LOW`..`IDEAL_HIGH` em `drift.ts`). A altura aparece em três lugares, sempre medida
sobre a lavoura:

- **Radioaltímetro no painel** (o terceiro mostrador), de 0 a 30 m com o verde de 3–7 m (`jogo/hud.md`).
- **Régua ao lado da mira** (`game/height-ruler.ts`), só com GUIAS NA TELA ligada no MENU. É uma régua
  vertical de 0 a 20 m, à esquerda do círculo, com a faixa de 3–7 m em verde e um aviãozinho na altura
  da barra. Ela aparece só no ar, abaixo de 30 m ou com a barra aberta.
- **Lâmpada no painel**, entre a barra e o elástico. Fica verde na faixa com os bicos abertos, amarela perto dela (1,5–3 m
  ou 7–12 m) e vermelha fora disso. Apaga no chão e acima de 30 m.
- **O.S. (prancheta recolhida)**. A linha BARRA mostra os metros sobre a lavoura e "CHÃO" com o
  avião nas rodas.

O F1 diz isso numa linha: "BARRA: REAL 3-4 M, JOGO 3-7 M".

