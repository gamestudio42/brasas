# O avião: Carcará Seriema 260

✅ No jogo. O MVP tem um avião só, de marca imaginária: monomotor de asa alta com hopper à
frente da cabine e barra de pulverização sob a asa (`game/aircraft-model.ts`). O piloto o recebe
todo detonado e vai consertando até ficar zero.

## Estágios de conservação (`game/conservation.ts`)

| Estágio | Aparência (shader `game/aircraft-wear.ts`, sem mexer no GLB) | Defeitos | Hopper |
| --- | --- | --- | --- |
| 0 | Enferrujado, remendos de chapa, fumaça escura no escapamento | Altímetro trincado, horizonte OFF, combustível travado, bússola oscilando, farol queimado, vibração forte, pesado | 26 s de barra |
| 1 | Desbotado e gasto nas emendas | Altímetro riscado, horizonte atrasado, combustível desligado, vibração média | 31 s |
| 2 | Sujo | Altímetro sujo, vibração leve | 36 s |
| 3 | Novo (verde-oliva, faixa creme, leme listrado, pontas da hélice laranja) | Nenhum | 40 s |

- A vibração (`game/vibration.ts`) sacode o modelo, a câmera e o manche; o voo leva uma
  perturbação leve que o instrutor corrige.
- "Pesado" (`heaviness` 1 · 0,5 · 0,15 · 0) tira potência, deixa a resposta lenta e pede mais
  velocidade para voar (`burdened` em `game/ground.ts`).
- O estágio fica salvo no navegador; `?conservacao=n`, `K` ou `__brasas.conservacao(n)` trocam.
- 📋 A oficina (consertar e subir de estágio) ainda não existe; a bancada do hangar só mostra.

## Peso e tanque

- O hopper dura o tempo de barra aberta da tabela (cerca de 600 L no estágio 0, 4 a 5 tiros do T1).
- Cheio, o avião acelera e sobe menos e estola antes. Um hopper maior pesa um pouco mais: no
  estágio 3, cheio, um quarto a mais que o do estágio 0.
- O combustível gasta em voo e enche junto com a calda.

## Corrida de decolagem (medida, sem vento, manete toda, mira 0,1 acima)

| Avião | Vazio | Cheio |
| --- | --- | --- |
| Novo (3) | 213 m | 388 m |
| Velho (0) | 263 m | 480 m |

Velho e cheio com 5 m/s de vento lateral: 480 m e 4,7 m de deriva. A pista da Aero Brasa tem 650 m.

## Avarias (`game/ground.ts`, `Damage`)

| Avaria | De onde vem | Efeito no voo |
| --- | --- | --- |
| Trem torto | Pouso fora da pista | Puxa para um lado no chão, −2% de velocidade máxima |
| Hélice lascada | Pouso fora da pista | −10% de tração |
| Tela rasgada | Pouso fora da pista | −6% de velocidade máxima, rolagem 10% mais lenta |
| Arranhado | Pouso forçado às 16:20 | −0,5% de velocidade máxima |

As avarias ficam no save. 📋 Consertá-las é da oficina.
