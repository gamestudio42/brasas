# Referências de arte (16/12)

Tudo o que se anexa no GPT para gerar arte nova, só com o que o jogo usa hoje. Os prompts ficam em
`docs/arte/geracao/` (GERAR-TUDO.md, GERAR-EVENTOS.md) e no kit local `docs/arte/geracao/prompts/` (fora do git).

## personagens/
Uma folha de expressões por pessoa (`<quem>-expressoes.png`, células de 384 no magenta, na ordem de
`SHEETS` em `scripts/hud-personagens.py`) e, para quem fala com a boca mexendo, `<quem>-bocas.png`
(8 células: repouso, a, e, i, o, u, mbp, fv). São cópias das folhas de `apps/spike/art-hud/retratos/`,
que é de onde o jogo corta os rostos. Para uma pessoa nova, anexe uma folha parecida como estilo e o
gabarito `gabaritos/gabarito-4-expressoes-1536x384.png`.

Juvenal (chapéu de palha, camisa florida) e Dona Dulce (cabelo cacheado, óculos escuros) valem só como
estão aqui. As fichas antigas (Juvenal de boné, Dulce de macacão) saíram em 16/12.

## aviao/
- `seriema-4-fases.png`: o Carcará Seriema 260, nos 4 estágios de conservação. Base para o Anu 150 e o
  Tuiuiú 400 (mesma pose e mesma luz).
- `seriema-hangar-0..3.png`: como ele aparece no hangar (320 × 180), um por estágio.

## paleta/
`paleta-48.png` e `paleta-48.txt`: as 48 cores que todas as telas usam ("Fino 640"). A arte gerada passa
por ela no `scripts/hud-geradas.py`; não precisa pedir a paleta ao GPT.

## gabaritos/
Ciano = área útil (vira moldura ou recorte), magenta = vira transparente. Tamanho no nome.

| Gabarito | Para quê |
| --- | --- |
| `gabarito-fotonovela-1920x1080.png`, `gabarito-evento-1920x1080.png` | telas da fotonovela e de evento (a faixa de cima vira a moldura) |
| `gabarito-carta*`, `gabarito-foto*`, `carta-1..3-*` | as cartas e a foto antiga |
| `gabarito-8-expressoes-1536x768.png`, `gabarito-4-expressoes-1536x384.png`, `bocas-1536x768.png` | retratos e bocas |
| `<tela>-gabarito-1920x1080.png` | as telas de lugar que já existem (quadro, bancada, caderneta, balcão, coop, recibo, fiado, calendário) |
| `folha-aviso-gabarito-1920x1080.png` | a folha do aviso |
| `painel-4-estados-*`, `alavancas-*`, `walkman-*`, `chaveiro-*`, `vila-v2-*` | painel, alavancas, walkman, chaveiro e a vila |
| `lugar-novo-1920x1080.png` | telas novas da campanha longa (fogão, receitas, catálogo, sucata, encomendas, telefone) |
| `icones-16-1536x1536.png` | 16 ícones por folha (ingredientes, pratos, peças) |
| `aviao-hangar-1920x1080.png` | um avião novo no hangar, na pose do Seriema |

Refazer: dentro desta pasta, `python gen-gabaritos.py`, `python gen-gabaritos-eventos.py` e
`python gen-gabaritos-campanha.py`.
