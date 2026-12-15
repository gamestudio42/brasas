import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { changingKeys, clipId, clipKey, numberWords, speakable } from '../src/game/radio-voice.ts';

test('a fixed line is its own clip, keyed by its own text', () => {
  assert.equal(clipKey('pt', 'TÁ CHOVENDO AÍ?  ESPERA PASSAR, MENINO.'), 'TÁ CHOVENDO AÍ? ESPERA PASSAR, MENINO.');
  assert.equal(clipKey('pt', 'ANTES DE DECOLAR, SEGURA {k:look} E OLHA O AVIÃO EM VOLTA.'), 'ANTES DE DECOLAR, SEGURA {k:look} E OLHA O AVIÃO EM VOLTA.');
});

test('a key is said as the red key, whichever the player has', () => {
  assert.equal(speakable('pt', 'ANTES DE DECOLAR, SEGURA {k:look} E OLHA O AVIÃO EM VOLTA.'), 'Antes de decolar, segura a tecla vermelha e olha o avião em volta.');
  assert.equal(speakable('en', 'OVER THE SOY, HOLD {k:spray}: OPENS THE NOZZLES.'), 'Over the soy, hold the red key: opens the nozzles.');
});

test('the changing lines are said whole, without their numbers, from clips the script lists', () => {
  assert.equal(clipKey('pt', 'VENTO NE A 12 KM/H: TÁ BOM PRA VOAR, VAI'), 'VENTO NE: TÁ BOM PRA VOAR, VAI');
  assert.equal(speakable('pt', 'VENTO NE: TÁ BOM PRA VOAR, VAI'), 'Vento nordeste. Tá bom pra voar, vai.');
  assert.equal(speakable('en', 'WIND SW: BETTER WAIT'), 'Wind from the southwest. Better wait.');
  assert.equal(clipKey('en', 'ORDER 3: KAMINSKI · T1 SOY, 15 M SWATH'), 'NEW ORDER ON THE CLIPBOARD. 15-METER SWATH.');
  assert.equal(clipKey('pt', 'COOPERATIVA: PAGAMENTO DE R$ 5.200 LIBERADO'), 'COOPERATIVA: PAGAMENTO LIBERADO!');
  for (const lang of ['pt', 'en'] as const) {
    const keys = new Set(changingKeys(lang));
    assert.ok(keys.has(clipKey(lang, lang === 'pt' ? 'VENTO SO A 23 KM/H: MELHOR ESPERAR' : 'WIND SW AT 23 KM/H: BETTER WAIT')));
  }
});

test('a clip is named the same way the recorder names it', () => {
  // FNV-1a, as scripts/voz-radio.py reads it from tools/voz-radio/falas.json.
  assert.equal(clipId('pt', 'rosalia', ''), clipId('pt', 'rosalia', ''));
  assert.notEqual(clipId('pt', 'rosalia', 'A'), clipId('pt', 'dulce', 'A'));
  assert.match(clipId('en', 'dulce', 'PASSOU!'), /^[0-9a-f]{8}$/);
  const script = JSON.parse(readFileSync(new URL('../../../tools/voz-radio/falas.json', import.meta.url), 'utf8')) as { id: string; lang: 'pt' | 'en'; who: string; key: string }[];
  for (const clip of script) assert.equal(clip.id, clipId(clip.lang, clip.who, clip.key));
});

test('numbers, hours and units are read in words', () => {
  assert.equal(numberWords('pt', 21), 'vinte e um');
  assert.equal(numberWords('pt', 100), 'cem');
  assert.equal(numberWords('pt', 5200), 'cinco mil e duzentos');
  assert.equal(numberWords('en', 45), 'forty-five');
  assert.equal(speakable('pt', 'JÁ SÃO 15:30. POUSA ANTES DAS 16:20, VIU?'), 'Já são quinze e trinta. Pousa antes das dezesseis e vinte, viu?');
  assert.equal(speakable('pt', 'VOA BAIXO, A 5 M, FECHA A BARRA NA CURVA'), 'Voa baixo, a cinco metros, fecha a barra na curva.');
  assert.equal(speakable('en', 'GOAL: 90% COVERED AND LITTLE OVERLAP'), 'Goal: ninety percent covered and little overlap.');
  assert.equal(speakable('pt', 'VENTO DE SO: DESLOCA A FAIXA CONTRA O VENTO'), 'Vento do sudoeste: desloca a faixa contra o vento.');
  assert.equal(speakable('pt', 'CALDA NO AR É DINHEIRO JOGADO FORA, JUVENAL'), 'Calda no ar é dinheiro jogado fora Juvenal.');
});

test('every radio line in the script has its words, and none is left with a ${...} or a mark read aloud', () => {
  const script = JSON.parse(readFileSync(new URL('../../../tools/voz-radio/falas.json', import.meta.url), 'utf8')) as { key: string; say: string }[];
  assert.ok(script.length > 150);
  for (const clip of script) {
    assert.ok(clip.say.trim(), clip.key);
    assert.ok(!clip.key.includes('${') && !clip.say.includes('{k:'), clip.key);
  }
});

test('the photo-novel speaks a panel whole, keyed as the panel shows it, the registration read letter by letter', () => {
  const script = JSON.parse(readFileSync(new URL('../../../tools/voz-radio/falas.json', import.meta.url), 'utf8')) as { id: string; lang: 'pt' | 'en'; who: string; key: string; say: string }[];
  const panel = script.find((clip) => clip.lang === 'pt' && clip.who === 'kaminski' && clip.key.startsWith('O SENHOR É O PILOTO NOVO?'));
  assert.ok(panel);
  assert.equal(panel.id, clipId('pt', 'kaminski', 'O SENHOR É O PILOTO NOVO? COM AQUELE AVIÃO VELHO?'));
  assert.equal(speakable('pt', 'AQUI ESTÁ SUA CARTEIRA DE PILOTO. REGISTRO AB-0427.'), 'Aqui está sua carteira de piloto. Registro A B, zero quatro dois sete.');
  for (const who of ['juvenal', 'ozias', 'kaminski', 'bile', 'vidal', 'mulher']) assert.ok(script.some((clip) => clip.who === who), who);
});

test('speech drops the comma before the person called, which grammar has and speech does not', () => {
  assert.equal(speakable('pt', 'DEIXA ELE PUXAR, OZIAS. O PEIXE TAMBÉM TEM DIREITO DE DESCANSAR.'), 'Deixa ele puxar Ozias. O peixe também tem direito de descansar.');
  assert.equal(speakable('pt', 'SÓ SE A SENHORA FOR NA FRENTE MOSTRANDO O CAMINHO, DONA DULCE.'), 'Só se a senhora for na frente mostrando o caminho Dona Dulce.');
  assert.equal(speakable('pt', 'FARMÁCIA, FERRAGEM, CORREIO E BANCO.'), 'Farmácia, ferragem, correio e banco.');
});
