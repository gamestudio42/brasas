# Hangar

✅ No jogo (`game/hangar.ts`; arte do dono reduzida por `scripts/hud-hangar.py`).

O jogo abre no hangar. Parar o avião ao lado do caminhão da Aero Brasa por 1 s volta para ele. É
uma tela 2D de 640 × 360 px de arte em escala inteira (3× em 1920 × 1080), com barras pretas se
sobrar; o mundo 3D e o relógio esperam por baixo. O avião no meio mostra o estágio de conservação
(`public/hud/hangar-aviao-0..3.png`). No topo: dia, hora, calda e combustível.

## Os lugares (px de arte, onde estão na pintura)

| Lugar | Balão | O que faz | Retângulo |
| --- | --- | --- | --- |
| Quadro de cortiça e telefone | CONTRATOS | Abre a prancheta na O.S. | 28, 50, 128 × 72 |
| Calendário | CALENDÁRIO | Dia e hora; lembra das 16:20 | 164, 66, 38 × 54 |
| Caderneta de couro | SALVAR | Saldo, dívida, fiado, a receber; botão SALVAR O JOGO ([economia.md](economia.md)) | 158, 142, 34 × 46 |
| Bancada | CONSERTOS | Estágio, hopper, preço de cada avaria e CONSERTAR (o que faltar, a Dona Dulce adianta) | 6, 148, 124 × 92 |
| Rádio na prateleira | RÁDIO | De manhã, a Dona Rosália; depois das 15:30, a Dona Dulce, com a parcela | 330, 60, 110 × 46 |
| Portão grande, aberto para a pista | VOAR | Volta ao 3D com o avião na cabeceira, parado | 420, 46, 136 × 166 |
| Tambores e bomba | ENCHER | Enche calda e combustível em 3 s | 448, 212, 156 × 124 |
| Gato nas caixas | GATO | "ZZZ..." | 8, 268, 56 × 30 |
| Porta lateral, com a caminhonete | IR PARA A VILA | Abre o mapa da vila | 564, 84, 72 × 130 |

O cursor vira mãozinha sobre um lugar, que ganha contorno e balão. `F1` mostra todos os balões;
`Esc` fecha a tela de um lugar, se houver uma aberta; senão abre a prancheta, e fechar a prancheta volta ao hangar. `?hangar=0` pula a abertura (testes).

## A vila

✅ No jogo: o mapa da vila (`public/hud/vila.png`, do `art-hud/vila-original.png` do dono, pelo
mesmo `scripts/hud-hangar.py`). O relógio **corre** na vila; o topo mostra o dia e a hora.

| Lugar | Balão | O que faz | Retângulo |
| --- | --- | --- | --- |
| Hangar e pista | VOLTAR AO HANGAR | Volta ao hangar | 8, 28, 178 × 118 |
| Ferro-velho e loja | FERRO-VELHO E PEÇAS | Entra na loja de peças | 216, 28, 168 × 88 |
| Bar com mesas | BAR E MERCEARIA | Entra no bar | 418, 38, 104 × 74 |
| Casa com caixa-d'água | COOPERATIVA | Entra no escritório | 404, 132, 122 × 84 |
| Casa com a caminhonete | CASA | Entra na casa | 232, 196, 120 × 76 |
| Praça com igreja | PRAÇA DA IGREJA | Decoração | 38, 188, 142 × 124 |

## Dentro da vila

✅ No jogo: quatro cenas internas, 640 × 360, da arte do dono (`art-hud/pecas-original.png`,
`bar-original.png`, `coop-original.png`, `casa-original.png`), pelo `scripts/hud-hangar.py`, cada
uma na paleta da prancheta mais 40 tons dela. O relógio corre em todas, F1 mostra os balões, e a
porta (SAIR PARA A VILA) volta ao mapa. O que ainda não existe abre um balão dizendo o que vai fazer.

As pessoas (`public/hud/gente-*.png`) ficam atrás do balcão: o script as corta na altura do tampo,
e o balcão da cena fica na frente. Respiram (a metade de cima sobe 1 px a cada 2,2 s) e, clicadas,
dizem quem são; os nomes virão do lore.

### Ferro-velho e peças

| Lugar | Balão | O que faz | Retângulo |
| --- | --- | --- | --- |
| O vendedor (sprite 72 × 76 em 247, 144) | BILÉ, DO FERRO-VELHO | "Veio de avião de deputado" | 249, 144, 68 × 74 |
| Balcão e caixa registradora | COMPRAR | Os consertos da bancada, com preço; peças novas 🟡 depois | 186, 165, 290 × 140 |
| Prateleiras | CATÁLOGO | As 6 peças novas (game/parts.ts): compra, monta, tira para a prateleira; abre com a tela 10 ou na 2ª safra | 80, 48, 178 × 240 |
| Porta dos fundos, pátio de sucata | SUCATA: USADAS BARATAS | 3 peças usadas por semana a 40%, defeito escondido, o Ozias olha por R$ 100; só depois da tela 10 | 476, 86, 136 × 180 |
| Caderninho na parede | ENCOMENDAS | Radioaltímetro (R$ 5.000, 3 dias) e rádio VHF (R$ 3.500, 2 dias), pelo ônibus | 270, 104, 34 × 54 |
| Porta | SAIR PARA A VILA | Volta à vila | 0, 70, 80 × 236 |

### Bar e mercearia

| Lugar | Balão | O que faz | Retângulo |
| --- | --- | --- | --- |
| O dono (sprite 70 × 76 em 295, 134) | O DONO DO BAR | Cafezinho por conta da casa; PRATO FEITO no fiado (R$ 18) | 297, 134, 66 × 74 |
| Caderno no balcão | FIADO E COMIDA | O fiado e o bolso; PAGAR O FIADO (ou prato feito, se não deve) | 372, 190, 118 × 110 |
| Quadro de avisos | RECADOS E CONTRATOS | Abre a O.S. na prancheta | 472, 80, 102 × 86 |
| Rádio e TV | NOTÍCIAS E CLIMA | 🟡 Em breve | 306, 40, 136 × 76 |
| Orelhão | TELEFONE | 🟡 Em breve | 578, 112, 46 × 72 |
| Mesa de truco (sprite 181 × 116 em 70, 244) | MESA DE TRUCO | Fofoca e dica, uma de quatro por clique | 76, 244, 176 × 116 |
| Porta | SAIR PARA A VILA | Volta à vila | 6, 58, 70 × 250 |

### Cooperativa

| Lugar | Balão | O que faz | Retângulo |
| --- | --- | --- | --- |
| A atendente (sprite 67 × 70 em 266, 172) | CIDA, SECRETÁRIA | Os contratos passam por ela; quem assina é o Doutor Haroldo | 268, 172, 63 × 68 |
| Mesa, carimbo e máquina | ASSINAR CONTRATO | Abre a O.S. na prancheta | 184, 200, 260 × 130 |
| Mapa das fazendas | ESCOLHER TALHÃO | Abre a O.S. na prancheta | 70, 50, 192 × 124 |
| Guichê com cofre | RECEBER PAGAMENTO | Recebe os contratos concluídos (senão, recebe ao dormir) | 432, 106, 164 × 120 |
| Arquivo | HISTÓRICO | 🟡 Em breve | 70, 180, 70 × 130 |
| Porta | SAIR PARA A VILA | Volta à vila | 4, 88, 56 × 244 |

### Casa

| Lugar | Balão | O que faz | Retângulo |
| --- | --- | --- | --- |
| Cama | DORMIR: FIM DO DIA | Fecha o dia (fotonovela), manhã seguinte no hangar com autosave | 466, 178, 174 × 150 |
| Mesa com prato e lamparina | JANTAR | Prato feito do bar, no fiado | 46, 228, 154 × 128 |
| Quadro com polaroides | ÁLBUM: SALVAR E CARREGAR | Abre a prancheta na aba de salvar | 484, 57, 134 × 91 |
| Fogão a lenha | COZINHAR | ❌ Cortado (18/12, o Juvenal vive de PF): vira só cenário | 167, 142, 86 × 132 |
| Janela | PREVISÃO DE AMANHÃ | 🟡 Em breve | 11, 60, 151 × 118 |
| Rádio | RÁDIO | Uma fala da Dona Rosália | 384, 53, 57 × 31 |
| Porta | SAIR PARA A VILA | Volta à vila | 260, 100, 89 × 167 |

## Próximas cenas (📋)

- Um mecânico no hangar (sprite 96 × 192 a 3×).
- Animação dos personagens além da respiração (piscar), quando houver folhas de sprite.

Arte pedida: 1920 × 1080 (ou maior, 16:9), sem texto, objetos clicáveis bem separados, espaço
livre no meio.
