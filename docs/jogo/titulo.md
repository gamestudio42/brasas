# Tela de título

✅ No jogo (`game/title.ts`). É a primeira tela, antes do hangar.

- O logo do dono (`art-hud/logo-original.png`, 2172 × 724) vai a 576 × 192 por
  `scripts/hud-logo.py`, em 48 tons e com o fundo preto transparente. A tela o desenha numa
  escala inteira, sobre preto.
- Sem jogo salvo, a tela mostra **CLIQUE PARA COMEÇAR**, piscando; Enter ou espaço também servem.
- Com jogo salvo, mostra **CONTINUAR**, que carrega o save mais recente (das três polaroides e do
  save automático) e vai ao hangar se o avião estiver no chão, e **NOVO JOGO**. Embaixo aparece quando
  foi salvo.
- **Save automático** (`brasas.auto`, `readAuto`/`writeAuto` em `save-game.ts`): o jogo se salva
  sozinho a cada manhã (ao GUARDAR o recibo do dia) e ao começar um jogo novo. Fechar a janela perde no
  máximo o dia em andamento.
- Os botões CONTINUAR e NOVO JOGO são os botões largos da prancheta (`public/hud/botoes.png`, `wideButton` de
  `game/ui-sheet.ts`), com o realce quando o mouse passa. Não pedem arte nova.
- O clique é também o gesto que o navegador exige para ligar o som.
- `?titulo=0` pula a tela de título; `?hangar=0` pula a tela de título e o hangar (é o que os testes
  usam). O gancho de teste é `__brasas.title(botão?)`.

## Ícone

`scripts/hud-logo.py` também gera `public/icon-16.png`, `icon-32.png`, `icon-180.png` (Apple) e
`icon-512.png`. Os ícones mostram só o avião, porque o nome não se lê nesse tamanho. O `<title>`
da página é "BRasas".

## O aviso antes do título

Ao abrir o jogo, antes do título, aparece o aviso do lore numa folha em tela cheia: "Brasas é
uma obra de ficção... Aperte o cinto." O texto está em `disclaimer()` (`game/story.ts`) e cita o
nome do jogador (`PLAYER.first`). Ele aparece letra por letra: um clique mostra tudo, e o clique
seguinte abre o título. `?aviso=0` pula o aviso.
