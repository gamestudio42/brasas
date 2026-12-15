# Som

O som tem duas fontes. O motor, o vento, a barra, a estática, a buzina, o toque, a batida e o
murmúrio são feitos em código com WebAudio (`apps/spike/src/game/audio.ts`). O ambiente, os bichos
e o papel são gravações do **Freesound** em **CC0**, a mesma biblioteca de onde vieram os sons do
Prestes. Foram copiadas de lá para `apps/spike/public/audio/` e estão registradas em `docs/REUSE.md`.
O navegador só deixa tocar depois do primeiro clique ou da primeira tecla, então o som entra
suave nesse momento. `?som=0` desliga.

| Voz | Como é feita | O que a move |
| --- | --- | --- |
| Motor | Dente de serra + quadrada uma oitava abaixo, num passa-baixa | A manete: de 38 Hz (lenta) a 96 Hz (toda). No avião velho o tom oscila e tosse junto com a fumaça do escapamento (`Smoke.coughing`) |
| Vento | Ruído branco numa banda que abre | A velocidade ao quadrado |
| Barra | Chiado agudo (ruído com passa-alta) | Barra aberta e calda no tanque |
| Rádio AM | Ruído numa banda estreita, no volume do rádio | A estática do estágio (`radioStatic`); some com o rádio mudo |
| Bipe do rádio | Dois tons curtos | Cada fala nova do rádio, como o aviso MUITO ALTO ou a próxima dica |
| Buzina de estol | Quadrada a 420 Hz, cinco vezes por segundo | No ar, abaixo de 132 km/h (um pouco antes do arco vermelho) e acima de 3 m |
| Batida | Rajada de ruído e um baque grave | O evento `crash` |
| Clique | Um tique curto | Prancheta e hangar |

| Ambiente | Gravações: `hour-dawn`, `hour-day`, `hour-dusk`, mais `bed-cerrado` e `bed-pasture` | A hora do dia, o que está embaixo (cidade, sede, campo) e a altura. Toca inteiro perto do chão e quase some a 150 m |
| Bichos e vila | Gravações: seriema, bem-te-vi, maritaca, gado, galo, cachorro, sino da igreja | Um de vez em quando, a cada 7 a 23 s, abaixo de 90 m, conforme o lugar |
| Rajada | Gravação `gust` | Vento acima de 2,5 m/s, a cada 18 a 48 s |
| Papel da prancheta | Gravações: abrir (`messenger-arrived`), virar página (`communique-arrived`), carimbo (`messenger-left`) | Abrir a prancheta, trocar de aba e o carimbo do pouso |
| Baque do toque | Ruído grave e um tom | O toque e o quique |
| Murmúrio (fala) | Uma língua inventada, sílaba por sílaba, na voz de cada um (`game/murmur.ts`) | Cada letra da fotonovela conforme é datilografada, e cada fala nova do rádio, filtrada como AM |

## O murmúrio

Ninguém fala de verdade. Desde 12/12, a pedido do dono, a fala é uma língua inventada, como a
conversa de jogos de simulação de vida. Ela segue as sílabas da própria fala, no ritmo da datilografia:
- Cada grupo de vogais é uma sílaba cantada. Um zumbido passa por três formantes, que entram vindo da
  consoante e deslizam para a segunda vogal ("ou", "ei"). O i é a vogal mais aguda, depois e, a, o e u.
- A consoante antes da vogal colore o começo da sílaba: b, p, t, d, k e g dão um estalo; s, z, x, f, v e j,
  um chiado; m e n, um zumbido de boca fechada; l e r, uma rolada. Um s no fim da palavra vira um sopro só dele.
- O tom cai ao longo da frase, algumas sílabas são tônicas (mais altas e longas) e as últimas antes de
  um "?" sobem. Espaço e pontuação são silêncio.
- O primeiro formante fica sempre acima de 1,8 vez o tom da voz: numa voz aguda, o i e o u batiam no
  harmônico mais forte e saíam quatro vezes mais altos.
- Para não soar robô (dono, 12/12): o zumbido é uma onda de garganta, com os harmônicos caindo como
  1/n^inclinação. O serrote é mais brilhante e o triângulo e o seno são mais suaves. O quadrado guarda o
  oco (os harmônicos pares mais fracos). Cada sílaba entra um pouco grave e sobe, tem um vibrato de
  4,5 a 7 Hz com 1 a 2,4% de profundidade, um tom sorteado em ±2,5%, formantes em ±6% e um fio de fôlego
  em toda voz. No rádio, as sílabas saem um pouco fora do tempo, com duração de ±15% e, às vezes, uma
  pausa de respiro. O acaso fica no `audio.ts`; o `murmur.ts` continua determinístico (testado).
- As consoantes b, p, t, d, k e g eram um estouro curto e forte em 2,2 kHz, que soava como tecla de máquina de
  escrever (dono, 12/12). Agora são um sopro baixo e suave, no lugar de onde a vogal sai.

**No rádio:** o aperto do microfone dá um chiado curto (squelch). Depois a fala passa pela faixa AM
(400 Hz a 2,8 kHz), com um pouco de saturação de alto-falante barato e um chiado baixo por baixo. No fim,
outro squelch.

**VOLUME DAS VOZES**, no MENU, vale para a fotonovela e para o rádio (`brasas.volume`, campo `voices`;
padrão 100%).

Uma amostra renderizada sem tocar (OfflineAudioContext, 16 kHz) fica em
`/mnt/project-files/brasas-teste/amostra-vozes.wav` (a primeira) e `amostra-vozes-2.wav` (menos robô, 22 kHz): Rosália no rádio e Juvenal, Dulce, Ozias, Bilé e Cida
na fotonovela.

Cada personagem tem um timbre:

| Quem | Voz |
| --- | --- |
| Juvenal | grave e preguiçosa |
| Dulce | média e firme |
| Rosália | aguda e rápida |
| Ozias | grave e rouca, com ar |
| Bilé | anasalada |
| Haroldo | média e lenta |
| Cida | aguda e suave |

No rádio a voz passa por uma banda de AM, no volume do rádio. Tudo respeita o volume do MENU, e `?som=0` desliga.

## A voz falada do rádio

Desde 15/12 o rádio em voo **pode falar de verdade** (dono: "to achando complicado o pessoal ler"). Cada fala da
Rosália e da Dulce tem um arquivo em `public/audio/radio/<pt|en>/<id>.ogg` (Opus 24 kbps) e o `index.json` ao lado
lista os que existem. O jogo toca o arquivo no lugar do murmúrio, pela mesma banda AM, com o squelch e o chiado;
uma fala sem arquivo continua murmurada. `?voz=0` volta ao murmúrio. O volume do clipe (0,55 na entrada do rádio)
foi medido igual ao do murmúrio (OfflineAudioContext).

**Quem fala:** vozes clonadas (15/12). O dono gerou no Google AI Studio uma referência de uns 35 s para cada uma
(`para-gerar-eventos/voz-radio/gravadas/referencia rosalia.wav` e `referencia dulce.wav`, fora do git), e o
Chatterbox Multilingual (Resemble AI, MIT) disse as falas em português (83 com a dos arcos) com essas vozes (`scripts/voz-radio.py
--clonar`; o dono ouviu as amostras: "gostei"). **Inglês só no texto** (dono: "ingles é so texto"): sem arquivos,
murmurado. Antes disso o Kokoro foi recusado ("desconexo, como esses audiobooks de YouTube"). O roteiro
`docs/jogo/voz-radio.md` continua valendo para gravar num serviço de voz, se um dia mudar.

**A fotonovela também fala** (15/12, noite): cada quadrinho com personagem tem um arquivo com todas as falas dele
(mesma pasta e índice, chave = o texto do quadrinho), tocado limpo, com as outras vozes, sem a banda do rádio; o
quadrinho com arquivo não murmura. Cada personagem precisa da sua referência (`referencia <who>.wav`, com o nome do
código: juvenal, ozias, kaminski, bile, vidal, mulher); `--clonar` pula quem ainda não tem e diz quem faltou.

**Fala que soa estranha:** cada gravação sai diferente. Escrever a fala como se diz (`SAY_INSTEAD` em
`game/radio-voice.ts`: "heeein", "puxá", frases emendadas; a tela continua com o texto certo) e gravar várias
tomadas, ficando com a de menor pausa no meio: `python scripts/voz-tomadas.py <ids> <pasta das referências>` e
depois `--importar` da pasta `melhores`. Regra geral de pontuação não funciona: tirar as vírgulas dos vocativos
deixou pior (dono, 15/12).

- **Uma fala, um arquivo, sempre a frase inteira** (`game/radio-voice.ts`, puro e testado). A chave é o texto da
  fala; o nome do arquivo é um FNV-1a de idioma, voz e texto. As falas que mudam são ditas inteiras, sem o número:
  o vento ("Vento nordeste. Tá bom pra voar, vai.", 8 pontos × 3 conselhos), a ordem ("Ordem nova na prancheta.") e
  o pagamento ("Cooperativa: pagamento liberado!"); o número fica no display. Uma tecla `{k:…}` é dita "a tecla
  vermelha" (o display mostra qual).
- **Roteiro:** `node tools/voz-radio/falas.ts > tools/voz-radio/falas.json` lê as falas do código (os `cockpit.say`
  do `main.ts`, o voo de teste, as dicas do painel e o boletim do tempo) e escreve quem fala, o texto e como se lê
  (números por extenso, 15:30 vira "quinze e trinta"). O `docs/jogo/voz-radio.md` sai desse JSON.
- **Pôr as gravações no jogo:** `python scripts/voz-radio.py --importar para-gerar-eventos/voz-radio/gravadas`
  (só precisa do ffmpeg). Cada arquivo com o nome do id entra cortado nas pontas e com o volume igualado.
- **Fala nova no código:** rodar o roteiro de novo e `python scripts/voz-radio.py --clonar para-gerar-eventos/voz-radio/gravadas`
  (grava só as que faltam; precisa do Hugging Face liberado no ambiente para baixar o modelo). Sem arquivo, a fala sai
  murmurada, sem quebrar nada. Mudar o texto de uma fala muda o id: a gravação antiga deixa de valer.

## Trilha

Dez faixas instrumentais do Suno (exceção à regra das marcas, aprovada pelo dono): cinco momentos,
duas versões de cada. Os prompts estão em `para-gerar-eventos/TRILHA-SUNO.md`.

| Momento | Arquivo | Quando toca |
| --- | --- | --- |
| Quarto do Juvenal | `canto-a/b` | no chão (hangar, título), dia sem chuva |
| Manhã de sol | `manha-a/b` | no ar, céu limpo ou aberto, antes das 10:00, antes do primeiro serviço do dia |
| Chuva | `chuva-a/b` | no chão em dia nublado ou de pancadas; no ar com chuva caindo |
| Serviço | `servico-a/b` | no ar, aplicando (cobertura subiu nos últimos 40 s e o talhão passou de 6%) |
| Susto (o "acalmar") | `susto-a/b` | até 60 s depois de pouso duro, quique, sair da pista, batida ou rodas a 1,5 m da lavoura longe da pista |

As regras ficam em `game/music.ts` (puro, com testes em `test/music.test.ts`); o tocador em
`game/audio.ts`.

- O susto passa na frente de tudo e toca uma vez por susto (no máximo um por minuto).
- As versões A e B se alternam.
- Uma faixa toca até o fim, menos o serviço, que some em 3 s quando o trabalho para. Entre uma faixa
  e outra há silêncio: 20 a 45 s no chão, 1 a 3 min no ar. Ao trocar de momento, 3 s de crossfade.
- No ar a música fica por baixo do motor, e abaixa mais quando alguém fala.
- VOLUME DA MÚSICA no MENU (guardado em `brasas.volume`).
- Faixa que falta é silêncio. As originais ficam em `docs/arte/geracao/geradas/musica/` (fora do git,
  ~94 MB). `python scripts/musica.py` (precisa do ffmpeg) grava `apps/spike/public/audio/music/<nome>.ogg`:
  Opus mono 40 kbps, volume nivelado em -18 LUFS (duas passadas), 0,3 s de entrada e 2 s de saída. As 10
  somam 9,5 MB. Chuva, serviço e acalmar vieram em vídeo, duas versões por arquivo: `PAIRS` no script diz
  onde cada uma começa e acaba (achado com silencedetect). O fim do vídeo da chuva, que começa outra
  música, fica de fora.
- Gancho: `__brasas.musica()` devolve o momento pedido, o que toca e as faixas carregadas;
  `__brasas.musica(20)` preenche as faixas que faltam com 20 s de silêncio, para ver as regras sem os arquivos.

## Ainda procedural

Motor, vento, barra, estática do rádio, buzina de estol, batida, toque e quique, e o clique da
interface. Nenhum deles tem gravação no Prestes. Substituir exige baixar do Freesound (CC0), e isso
espera a permissão do dono.

O hangar, a fotonovela e a tela de título silenciam o mundo, mas os cliques continuam. O ambiente
continua baixo no hangar, como se viesse pela porta.

O volume geral e o do rádio estão no MENU da prancheta e ficam guardados (`brasas.volume`).

SOM DO MOTOR, no MENU, tem três vozes: A · BOXER (o boxer feito pulso a pulso), B · ANTIGO (a
primeira, mais simples) e C · GRAVADO: o boxer na metade do volume por cima de uma gravação real de
monomotor (`public/audio/sfx/engine-idle.ogg` e `engine-flight.ogg`, CC0, em `docs/REUSE.md`). A
manete troca a lenta pela de voo e acelera as duas um pouco. As gravações só tocam na voz C. Gancho:
`__brasas.engine('gravado')` (devolve `taped`, o volume da gravação agora).

Para testar, `__brasas.sound()` devolve `waiting` antes do primeiro gesto e `running` depois, e `__brasas.recordings()` devolve quantas gravações carregaram (16).

📋 **Para depois:** o caminhão-pipa enchendo e as gravações do motor e dos outros sons que ainda são procedurais.
