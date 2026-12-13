# Decisão: o voo do BRasas é "apontar e ir"

**Data:** 2026-12-08 · **Status:** aprovado · **Substitui:** o modelo de banco comandado

## Por que

O jogo é **cozy**: fácil de pilotar, sem estresse. A aeronave deve voar sozinha em direção
ao que o jogador aponta; o trabalho do jogador é escolher a passagem, não domar o avião.

Depois de quinze iterações de ajuste no controlador de banco, ficou claro que **comandar
banco é a fonte de todos os problemas** (samba na saída de curva, estol ao puxar em curva,
perda de controle no canto da tela). Nenhum ganho resolve porque o problema é estrutural:
o jogador não deveria estar pilotando a asa.

## O modelo

O jogador aponta; o avião voa.

- **Mouse**: gira o rumo desejado (`aim.heading`) e o caminho de voo (`aim.climb`, −0,25 a
  +0,25). Não há banco para o jogador comandar.
- **Scroll**: velocidade alvo. O manete persegue sozinha.
- **Z**: nivela e mantém o rumo atual.
- **Espaço**: barra de pulverização. **Enter**: fecha a passagem e mostra a nota.

Sob o capô:

1. O rumo vira a uma taxa proporcional ao erro de proa, **limitada a ~35°/s**, e o banco
   mostrado é `-headingRate × 0,9` (cosmético, limitado a 35°).
2. O caminho de voo (`climb`) segue o alvo com resposta de primeira ordem (~1,5 s), também
   limitado: o avião nunca aponta para o chão a baixa altitude.
3. A velocidade persegue a alvo com aceleração limitada (empuxo e arrasto reais).
4. **O avião nunca estola**: o ângulo de ataque é consequência, não comando. Se a velocidade
   cair, o nariz baixa sozinho e ele recupera — sem intervenção do jogador.
5. Piso de 40 m: abaixo disso, o avião sobe independentemente do alvo.

A física (sustentação, arrasto, estol) continua no código para **aeronaves sem assistência**
e para os testes, mas o voo do jogador usa o controlador acima.

## Referência

[OpenSkyFlight](https://github.com/jeanjerome/OpenSkyFlight) (MIT) faz exatamente isto: "the
mouse moves an aim circle and an instructor flies the nose to it within the aircraft's
limits". Serve de referência para o instrutor e para o HUD (horizonte, bússola, fitas).
Atribuição obrigatória no README se algum código for portado.

## O que isso apaga

- Zona de estabilização, trava de proa, nivelador de asas, limitador de ângulo de ataque no
  profundor e rampa de comandos: todos eram remendos do modelo de banco e saem.
- A bússola e o horizonte ficam (são leitura, não controle).

## Critério de aceite

Um jogador que nunca voou em simulador consegue, em menos de dois minutos: decolar, achar o
talhão pela bússola, alinhar uma passagem e pulverizar sem perder o controle.

## Atualização (2026-12-11): o banco faz a curva

O modelo para o jogador não muda: ele aponta, o avião voa. O que mudou sob o capô, em
`apps/spike/src/game/instructor.ts`:

- O erro de proa pede uma **taxa de curva**; o instrutor calcula a inclinação que a voa e a
  limita a 55°, com rolagem limitada. A curva sai da inclinação (`g · tan(banco) / v`),
  então asa e caminho sempre concordam. Antes a taxa ia a 54°/s com a asa a 40°, e o avião
  deslizava de lado.
- A velocidade tem energia: subir custa, descer devolve, o manete segura a velocidade alvo.
- O piso de 40 m e a proteção de velocidade baixa estão de fato no código, e `pnpm test`
  verifica os dois.
- O mouse move a mira por movimento (`movementX/Y`), não pela posição do cursor: com o
  ponteiro travado, a posição congela, e era isso que deixava o avião girando sem parar.

## Atualização (2026-12-11, tarde): a câmera segue a mira

Depois do primeiro teste, a pilotagem ainda parecia quadrada. Seguindo a mecânica do Mouse
Aim de jogos de combate aéreo arcade (só a mecânica, nada de código ou arte):

- A mira é uma direção no mundo e **a câmera olha por ela**. O mouse gira a vista na hora;
  o avião aparece inclinando e puxando para alcançá-la. O horizonte da câmera fica nivelado.
- O avião tem orientação 3D com inércia nos três eixos. Longe da mira, ele inclina e puxa;
  perto, nivela e fecha com leme. A gravidade curva a trajetória: manter a linha pede puxar.
- Inclinação máxima de 60°, limite de 3,5 g, e puxar forte custa velocidade.

## Atualização (2026-12-11): sem piso

A pedido do autor, depois de testar: com o voo suave, o piso de 40 m saiu. O jogador cuida
do chão, e qualquer toque no chão é batida (o avião volta ao circuito). O item 5 do modelo
acima não vale mais.
