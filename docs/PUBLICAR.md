# Publicar na Game Studio 42

Preparado em 13/12/2026, **só local**: nada foi enviado, nenhum repositório foi criado. O dono joga o
`master` primeiro e depois decide.

## O padrão, de onde veio

- `.gs42/standards/` (já estava no repositório): `rules/web/deployment.md` e
  `skills/web-game-release/SKILL.md` (o ZIP do servidor de jogos, servido em `/games/<game_id>/`),
  `rules/01-language.md` (código, commits e docs públicos em inglês), `rules/03-security.md` (nada de
  atalho de teste no build publicado).
- Os jogos do org no GitHub (o Sítio, o Vazante, o Urbe): README em inglês com selos, botão
  "Play", capa e galeria; `.github/workflows/deploy.yml` que publica no GitHub Pages em
  `gamestudio42.github.io/<jogo>/`; `BASE_PATH` no build.
- O domínio `gamestudio42.com.br` (13/12): é a página do estúdio (o site do org, com domínio
  próprio), e cada jogo do Pages abre também nele: `gamestudio42.com.br/sitio/` é o Sítio. Então o
  BRasas, no repositório `brasas`, abre sozinho em `gamestudio42.com.br/brasas/`, sem nada a mais
  (o build já usa `/brasas/`). A abertura mostra `gamestudio42.com.br` e `github.com/gamestudio42`.
- O Prestes (`C:\projetos\prestes`): `gs42.json` (a ficha do jogo na página do estúdio), CI que roda
  `pnpm check`, e o LICENSE AGPL.

## O que já está pronto aqui

| Peça | Onde |
| --- | --- |
| Build servido em qualquer caminho | `vite.config.ts` lê `BASE_PATH`; tudo que o jogo busca passa por `src/env.ts` (`BASE_URL`) |
| Ganchos de teste fora do build publicado | `window.__brasas`, o painel do `H` e o `[`/`]` só no `pnpm dev`, ou com `?debug=1` |
| GitHub Pages | `.github/workflows/deploy.yml` (a cada push no `master`, `BASE_PATH=/brasas/`) |
| CI | `.github/workflows/ci.yml` (`pnpm check`: tsc, testes, build) |
| ZIP do servidor de jogos | `pnpm release` → `release/brasas-<versão>.zip`, `index.html` na raiz, servido em `/games/brasas/` (`--id teste` para um id descartável) |
| Ficha do estúdio | `gs42.json` (título, frase em 5 línguas, capa, gênero, ordem 7) |
| README público | `README.md` em inglês, no molde do Sítio; o antigo virou `docs/LEIA-ME.md` |
| Licença | `LICENSE` (AGPL, o mesmo texto do Prestes) e `LICENSING.md` (mapa por pasta) |

## Decisões que são do dono

**Respondidas em 13/12:** 1. GitHub Pages. 2. A música do Suno fica (o jogo não é vendido, uso não comercial). 3. O branch virou `main`. 4. Versão `0.1.0-alpha`. As demais (idioma, prints) seguem abertas.

1. **Onde se joga:** GitHub Pages (`gamestudio42.github.io/brasas/`, como o Sítio) ou o VPS/servidor
   de jogos (como o Prestes). Os dois estão prontos; o README aponta para o Pages.
2. **A música do Suno:** no plano grátis o Suno fica dono das faixas e só permite uso não comercial.
   Para um repositório aberto, o mais limpo é gerar de novo com plano pago (o direito vale para o que
   foi gerado durante a assinatura, não para trás). Até lá o `LICENSING.md` diz que a trilha não é
   CC-BY nem CC0.
3. **O branch:** os outros jogos usam `main`; aqui é `master`. Renomear antes do primeiro push é
   simples (`git branch -m master main`, e trocar `master` nos dois workflows e no selo do README).
4. **A versão:** `package.json` está em `0.0.1-spike`. Sugestão: `0.1.0-alpha` no primeiro
   lançamento.
5. **Idioma:** o jogo é só em português, e a documentação de projeto também. O padrão pede inglês
   como fonte das falas e dos docs; seria um trabalho grande. O README já está em inglês.
6. **As imagens do README:** são prints de teste. Vale trocar por capturas limpas (sem o aviso
   "Clique para pilotar" nem o botão DEBUG) antes de publicar.
7. **O que fica fora do git:** `docs/arte/geracao/geradas/` (~87 MB de originais) continua fora.

## A cartinha de cada versão (15/12)

Toda versão publicada ganha uma entrada na cartinha de novidades, que o jogador abre pelo envelope da tela de
título (e que ganha um lacre vermelho até ele ler). Antes de publicar uma versão:

1. Subir o número em `package.json` e em `VERSION` (`apps/spike/src/env.ts`); `test/version.test.ts` segura os dois.
   Correção é `0.1.1`; lote grande de novidades é `0.2.0`.
2. Escrever a entrada no topo de `CHANGELOG.md` e de `CHANGELOG.en.md`: `## Alfa 0.2.0 (dia de mês de ano)` /
   `## Alpha 0.2.0 (Month day, year)`, uma frase, grupos em negrito e uma linha por novidade, do ponto de vista de
   quem joga. Sem aspas duplas nem ponto e vírgula (a letra do jogo não tem). `pnpm test` confere as duas línguas.
3. Commit `[ADD] release: BRasas 0.2.0`, etiqueta `v0.2.0-alpha` no git e, com o ok do dono, push.

## Passo a passo, quando o dono disser

A revisão de 14/12 e os passos exatos estão em `docs/PARECER-0.1.0.md`.

1. Criar o repositório `gamestudio42/brasas` (o README do org pede proposta e revisão para
   projetos de fora; o BRasas é do próprio dono).
2. `git remote add origin …` e `git push -u origin master`.
3. Em Settings > Pages, Source: GitHub Actions. O deploy roda sozinho.
4. Pôr o `gs42.json` na lista do `gamestudio42.github.io` (como os outros jogos entram lá).
