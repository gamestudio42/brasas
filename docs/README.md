# Documentação do BRasas

> **Comece por [HANDOFF.md](HANDOFF.md)**: o estado atual, as regras do dono e a fila de trabalho.
> O detalhe de cada entrega já feita está em [historico.md](historico.md).

Índice por tema. Cada página separa o que **está no jogo** (✅), o que está **em parte** (🟡) e o
que é **plano** (📋). Os fatos vêm do código em `apps/spike/src`; quando uma página e o código
discordarem, vale o código, e a página deve ser corrigida.

## O jogo

| Página | Do que trata |
| --- | --- |
| [jogo/titulo.md](jogo/titulo.md) | A tela de título com o logo, CONTINUAR e NOVO JOGO, o ícone |
| [jogo/controles.md](jogo/controles.md) | Teclas, mouse, F1, painel clicável, hangar |
| [jogo/aviao.md](jogo/aviao.md) | Carcará Seriema 260, estágios 0–3, instrumentos, peso, tanque, corrida de decolagem |
| [jogo/voo.md](jogo/voo.md) | O instrutor (mouse aim), o elástico, o vento |
| [jogo/pulverizacao.md](jogo/pulverizacao.md) | Altura da barra, faixa, deriva, cobertura, contratos, resultados medidos |
| [jogo/pouso.md](jogo/pouso.md) | Toque, quique, batida, fora da pista e reboque, caminhão-pipa |
| [jogo/dia.md](jogo/dia.md) | Relógio 6:00–16:20, avisos, fim do dia, pouso forçado, autosave da manhã |
| [jogo/economia.md](jogo/economia.md) | Dinheiro: saldo, dívida, fiado, extrato, preços, onde aparece |
| [jogo/hangar.md](jogo/hangar.md) | O hangar, a vila e as cenas dentro dela (peças, bar, cooperativa, casa) |
| [jogo/som.md](jogo/som.md) | O som procedural: motor, vento, barra, rádio, estol, batida |
| [jogo/hud.md](jogo/hud.md) | Painel, prancheta, O.S., mapa de papel, MENU, saves em polaroide |
| [jogo/cabine.md](jogo/cabine.md) | A cabine 3D (padrão, painel no painel) e a de pixel art (`?cabine=2d`) |
| [jogo/campanha.md](jogo/campanha.md) | Juvenal, o teste de contratação, a carteira de piloto, rostos na fotonovela, tom |
| [jogo/dulce.md](jogo/dulce.md) | o segredo da Dona Dulce: por que ela parou de voar, e onde o jogo conta |

## O mundo

| Página | Do que trata |
| --- | --- |
| [mundo/mapa.md](mundo/mapa.md) | O mapa do MVP: relevo, rio, talhões, cidade, pistas, convenções de eixo |
| [mundo/streaming.md](mundo/streaming.md) | Como o mundo de 8 km não pesa: bake, cache, vegetação, terreno |

## Técnico

| Página | Do que trata |
| --- | --- |
| [tecnico/README.md](tecnico/README.md) | Stack, comandos, estrutura, render pixelado, escala do HUD |
| [tecnico/desempenho.md](tecnico/desempenho.md) | Como medir e os números medidos |
| [tecnico/testes.md](tecnico/testes.md) | Testes de node e os ganchos `__brasas` do navegador |

## Arte

| Página | Do que trata |
| --- | --- |
| [arte/geracao/GERAR-TUDO.md](arte/geracao/GERAR-TUDO.md) | Tudo o que falta gerar: um bloco de prompt por imagem e os gabaritos em `arte/referencia/gabaritos/` (refaça com `python gen-gabaritos.py`); as imagens prontas vão em `arte/geracao/geradas/` |
| [arte/pipeline.md](arte/pipeline.md) | Da arte do dono (`art-hud/`) ao jogo (`public/hud/`), os scripts `hud-*.py` |
| [REUSE.md](REUSE.md) | Origem e licença de tudo que veio de fora (Prestes, arte gerada) |

## Decisões

| Página | Do que trata |
| --- | --- |
| [decisoes.md](decisoes.md) | Registro curto das decisões, com data |
| [DECISAO-voo.md](DECISAO-voo.md) | A decisão do voo "apontar e ir" (2026-12-08), na íntegra |
