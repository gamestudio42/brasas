# Voo

✅ No jogo. A decisão está em [../DECISAO-voo.md](../DECISAO-voo.md).

## O instrutor (`game/instructor.ts`)

Na linha do Mouse Aim dos jogos de combate aéreo arcade: o mouse gira a **vista**, a câmera
olha para onde você aponta e o avião vai atrás. O instrutor inclina a asa (até 60°) e puxa,
com inércia em rolagem, arfagem e leme; perto da mira ele nivela e termina com um toque de
leme. A gravidade curva a trajetória: manter a linha pede puxar, e a curva sai da asa (cerca de
15°/s a 64 m/s). Subir custa velocidade, e puxar forte também; perto da velocidade mínima o
nariz baixa sozinho. `WASDQE` seguradas voam o eixo direto por cima do instrutor.

Números do instrutor (`SPRAYER_INSTRUCTOR`): velocidade mínima 42 m/s, máxima 82 m/s, manete
de 48 a 82 m/s. O peso e o estágio mudam isso (ver [aviao.md](aviao.md)).

O modelo físico completo (sustentação, arrasto, estol) fica em `flight-physics.ts`, fora do jogo.

## Manche no elástico (`P`)

A gambiarra do Brasa no lugar do piloto automático. Voa só nivelado, no rumo e na altura em que
foi preso, e vai saindo de leve da linha (±2°, ±3 m em meio minuto). Abaixo de 15 m não engata.
Preso, o mouse fica livre para o painel; um clique na vista, `P` ou qualquer tecla do manche
devolvem o controle, com a mira no nariz. Abrir a prancheta em voo também prende o elástico.

## Vento

Cerca de 3,4 m/s vindo de ~45° (`WIND` em `main.ts`), com rajadas lentas. Ele empurra o avião no
ar e na rolagem, entorta a fumaça e a névoa e leva a deriva. A biruta e o rádio dizem de onde vem.
Nas lavouras e no pasto o vento aparece: faixas mais claras, a uns 30 m uma da outra, correm a favor
do vento com o dobro da velocidade dele, em manchas que vêm e vão (`FIELD_WIND` em `world/terrain.ts`).

## Nuvens

Cúmulos baixos, de maquete (decisão do dono): a base fica a 340 m acima da pista, para passar entre
eles no traslado. Andam com o vento, um pouco mais rápido que ele, e a sombra de cada um corre pelo chão,
pelas árvores, pela cidade e pelo avião; sob a nuvem a cabine e a sombra do avião ficam mais fracas
(`world/clouds.ts`, `world/cloud-data.ts`). O céu é um ladrilho de 8 km que se repete, com as nuvens em famílias: uma média ou grande e uma fila de pequenas a favor do vento, cada vez menores, como se fossem se desprendendo, e pequenas soltas entre elas.

## Chuva

Quase todo dia, depois do almoço, uma a três nuvens grandes escurecem e chovem: uma cortina cinza até o
chão, andando com o vento. Dá para contornar ou esperar. Dentro dela a vista fecha, o avião sacode, as gotas
escorrem no para-brisa e a calda rende menos (o que já foi aplicado fica). Depois, a pista e as estradas
ficam com poças brilhando, que secam ao longo da tarde.

## A sombra

A sombra (`game/aircraft-shadow.ts`) é uma silhueta (asa, fuselagem, cauda) projetada pela direção do sol e girada com o rumo. Ela fica deitada no relevo e serve para julgar a altura:

- no chão fica 6 cm acima da terra, encostada nas rodas;
- sobre a lavoura fica no topo da planta (soja 0,95 m, milho 2,05 m, cana 2,55 m), mas nunca acima das rodas;
- ao subir, afasta-se para o lado oposto ao sol, cresce um pouco e clareia;
- some aos 70 m.
