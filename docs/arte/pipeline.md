# Pipeline de arte

A arte do dono (gerada por ele, uso dele) fica original em `apps/spike/art-hud/`. Um script
Pillow reprodutível por peça reduz, prende numa paleta e escreve o que o jogo usa em
`apps/spike/public/hud/`. Ninguém edita o PNG de saída à mão: muda o script e roda de novo.

| Script | Entrada (`art-hud/`) | Saída (`public/hud/`) |
| --- | --- | --- |
| `scripts/hud-painel.py` | `paineis-4-estados-original.png` | `painel-fundo-0..3.png`, `painel-borda-0..3.png` |
| `scripts/hud-prancheta.py` | `prancheta-*-original.png`, `polaroide-original.png`, `papel-mapa-original.png` | `prancheta-aberta.png`, `prancheta-recolhida.png`, `polaroide.png`, `papel-mapa.png`, `prancheta.json` |
| `scripts/hud-botoes.py` | `botoes-original.png`, `icones-original.png` | `botoes.png` (200 × 150), `icones.png` (oito de 16 × 16) |
| `scripts/hud-personagens.py` | `personagens/carteira-piloto-original.png`, `ficha-juvenal-original.png`, `ficha-dulce-original.png` | `hud/carteira.jpg` (1152 × 768) e `carteira.json` (onde ficam os campos); de `retratos/<quem>.png` (folhas de 4 × 2 ou 4 × 1 células de 384, fundo magenta), `hud/retratos/<quem>-<expressão>.png` (64 × 64, sem fundo); sem folha, o Juvenal e a Dona Dulce saem das fichas |
| `scripts/hud-logo.py` | `logo-original.png` | `hud/logo.png` (576 × 192), `icon-16/32/180/512.png` |
| `scripts/hud-cabine.py` | `cabine-canopi-original.png`, `cabine-lateral-original.png`, `cabine-mao-original.png` | `cabine-canopi.png` (704 × 307), `cabine-lateral.png` (640 × 360), `cabine-mao.png` (96 × 128) |
| `scripts/hud-hangar.py` | `hangar-original.png`, `aviao-4-fases-ref.png`, `vila-original.png`, `pecas-original.png`, `bar-original.png`, `coop-original.png`, `casa-original.png`, `pecas-vendedor-original.png`, `bar-dono-original.png`, `retrato-balcao-original.png`, `bar-truco-original.png` | `hangar.png`, `vila.png`, `pecas.png`, `bar.png`, `coop.png`, `casa.png` (640 × 360), `hangar-aviao-0..3.png` (320 × 180), `gente-vendedor.png`, `gente-dono.png`, `gente-atendente.png`, `gente-truco.png` |

| `scripts/hud-geradas.py` | `docs/arte/geracao/geradas/*.png` (a arte gerada pelo dono, fora do git) | `art-hud/retratos/<quem>.png` e `<quem>-bocas.png` (para o `hud-personagens.py`), `fotonovela/tela-01..10.png`, `cartas/carta-1..3.png`, `lugares/<tela>.png` (640 × 360, sem fundo); copia o hangar novo e o bar sem mesa sobre `art-hud/hangar-original.png` e `bar-original.png` |

As telas de evento (`geradas/evento*.png`) vão para `hud/eventos/<chave>.png` no tamanho exato da janela da
fotonovela (624 × 330, cobrindo e cortando o excesso). O script recorta a pintura quando o GPT desenha
moldura (faixa ciano, cinza, linha branca). Só elas: `python scripts/hud-geradas.py eventos`. No jogo, o
campo `art` do quadro (`Panel`) as usa no lugar da `scene`.

```bash
python scripts/hud-geradas.py
python scripts/hud-personagens.py
python scripts/hud-hangar.py
```

**A arte gerada não vem no tamanho nem no magenta pedidos.** O `hud-geradas.py` faz a limpeza:

- usa uma chave de magenta tolerante e come 1 px da franja rosa, porque a Cida e o Neném têm
  fundo em degradê;
- nas folhas de 4 (2172 × 724), recorta um quadrado de cada célula a partir do alto do chapéu;
- nas folhas de bocas, move cada célula até assentar no rosto neutro; a caixa da boca
  (`MOUTH_BOX` em `game/portraits.ts`) foi medida nesse rosto;
- no recibo, apaga o cartão bege atrás dos objetos;
- reduz as telas e as cartas com caixa e trava em 48 tons, sem pontilhado.

O Juvenal veio olhando para a direita, como o gabarito pede, e não é espelhado.

As telas dos lugares (`lugares/`) abrem no jogo pelo `game/place-sheets.ts`; as áreas de texto e
dos botões, medidas nesta arte, estão em `AREAS`. Se a arte mudar, meça de novo. Veja
`docs/jogo/economia.md`.

## Regras

- **Paleta:** a da prancheta (`PALETTE` em `hud-prancheta.py`), ampliada por peça com os tons da
  própria arte quando precisa (o hangar e o avião acrescentam os seus).
- **Tamanhos em px de arte:** a tela de referência é 640 × 360 (1080p a 3×). Peça a arte em 3×.
- **Posições seguem a arte:** quando um objeto não está onde o gabarito pedia, mudam-se os
  retângulos no código (como no painel e no hangar), não a pintura.
- **Sem texto pintado:** o texto é da fonte do jogo. Abas e rótulos pintados são apagados pelo script.
- **O que gerar:** a lista completa, com um bloco de prompt por imagem, está em
  [geracao/GERAR-TUDO.md](geracao/GERAR-TUDO.md); as telas de evento (o que hoje é desenho em código ou
  tela preta: pouso fora, reboque, fim do dia, batida) estão em [geracao/GERAR-EVENTOS.md](geracao/GERAR-EVENTOS.md). Os gabaritos ficam em `geracao/gabaritos/`
  (`python gen-gabaritos.py` dentro de `geracao/` os refaz). Os antigos de `docs/arte/gabaritos/`
  continuam valendo para as bocas e as cartas, mas o lugar novo é `geracao/`.
- **Gabaritos:** quando a arte precisa encaixar em lugares exatos, o gabarito marca em magenta o
  que vira transparente e em ciano os retângulos de cada peça.
- **Origem e licença:** toda arte de fora entra em [../REUSE.md](../REUSE.md).
- `art-src/` (fontes do avião 3D) não se mexe por aqui.

## Limpeza dos sprites

Todo sprite de uma peça só passa por `scripts/hud_clean.py` (`despeckle`) antes de ser salvo. O
passe deixa o alfa só em 0 ou 255, tira pedaços soltos menores que 2% da peça maior e fecha furinhos
de até 4 pixels. Com `thin=True` (prancheta, papel do mapa, polaroide), tira também tiras de 1 pixel
de largura, as "bordas voando" ao lado do contorno. As folhas de vários itens (`botoes.png`,
`icones.png`) e o canopi, que tem vidro translúcido de propósito, ficam de fora.

O avião do hangar tem a própria limpeza (`cleaned` em `hud-hangar.py`). O recorte do fundo usa uma
tolerância de 12, porque o fundo da arte é chapado, com variação de no máximo 7. Assim os pneus e a
ferrugem escura não somem. Depois a limpeza tira a franja escura, as pontas soltas e os pedaços
isolados, e fecha a silhueta com um contorno de 1 px.

O Aseprite está instalado nesta máquina, mas a limpeza fica no Pillow para o script rodar em
qualquer lugar.

## Bocas por fonema

Juvenal, Dulce e Rosália podem ter uma folha de bocas, `art-hud/retratos/<quem>-bocas.png`.

**Formato da folha**
- 1536 × 768, em 4 × 2 células de 384 px, com fundo magenta.
- As células seguem esta ordem: repouso, A, E, I, O, U, M/B/P, F/V.
- O rosto é o mesmo nas 8 células; só a boca muda.
- Gabarito: `docs/arte/gabaritos/bocas-1536x768.png`.

**Como entra no jogo**
- `python scripts/hud-personagens.py` corta a folha em `public/hud/retratos/<quem>-boca-<som>.png`.
- Enquanto a fala aparece, o retrato mostra a expressão da fala, e por cima dele vai a boca da letra
  que está sendo digitada (`mouthAt` em `portraits.ts`).
- As vogais têm cada uma a sua boca. M, B e P fecham a boca, e F e V põem os dentes no lábio.
- L, N, R, S, D, T, C e Z abrem um pouco a boca (usam a do E). Espaço, pontuação e as outras
  consoantes ficam em repouso.
- Cada boca dura pelo menos 70 ms.
- Só o retângulo `MOUTH_BOX` de cada personagem (em px do rosto de 64) é copiado da folha de bocas.
  Ajuste esse retângulo quando a arte chegar.
- Sem a folha, o retrato alterna neutro e falando, como antes.

## Cartas com arte

As cartas da Dona Dulce vão em `public/hud/cartas/carta-1.png`, `carta-2.png` e `carta-3.png`
(1920 × 1080). O papel precisa ficar em branco nestas áreas (px de arte 640 × 360; na imagem de 1920,
é o triplo):

| Carta | Área do texto | Gabarito |
| --- | --- | --- |
| 1 | x 150, y 40, 340 × 280 | `gabaritos/carta-1-1920x1080.png` |
| 2 (envelope à direita) | x 110, y 50, 300 × 270 | `gabaritos/carta-2-1920x1080.png` |
| 3 (foto) | x 190, y 50, 260 × 240 | `gabaritos/carta-3-1920x1080.png` |

O texto quebra na largura da área e aparece letra por letra. Enquanto a arte não chega, a folha é
desenhada em código.

