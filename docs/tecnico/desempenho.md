# Desempenho

## Como medir

Todo número se mede com `await __brasas.pump(500)` e `__brasas.bench(180)` no console, **nunca**
pelo FPS do painel: com a janela ocluída o Chromium entrega `requestAnimationFrame` a ~1 Hz.

## Números do spike de terreno (1296 × 886, dpr 1)

| Medida | Valor | Limite |
| --- | --- | --- |
| Custo por frame (CPU + submit) | 3,6 ms | 16,7 ms (60 fps) |
| Pior frame | 5,2 ms | — |
| Draw calls | 246 | 400 |
| Triângulos desenhados | 1,48 M | 2 M |
| Instâncias de vegetação | 115 mil em 112 tiles | — |
| Download | ~2,9 MB | 10 MB |

## Qualidade do MENU (1920 × 1080, `__brasas.bench(120)`, 2026-12-12)

| Qualidade | Triângulos de vegetação | Instâncias |
| --- | --- | --- |
| BAIXA | 34 mil | 2,8 mil |
| MÉDIA | 59 mil | 3,3 mil |
| ALTA | 85 mil | 5,1 mil |

Os ms por quadro dessa medição oscilaram demais para tirar conclusão; o que muda entre as
qualidades é a vegetação.
