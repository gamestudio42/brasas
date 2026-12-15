/**
 * The radio's spoken voice (owner, 15/12: "to achando complicado o pessoal ler"):
 * each radio line is said in words, from a clip recorded ahead of time into
 * public/audio/radio/<lang>/<id>.ogg (scripts/voz-radio.py; the owner records the
 * clips in a voice service from docs/jogo/voz-radio.md). A line with no clip keeps
 * the murmur (game/murmur.ts).
 *
 * Pure, for the tests and the script: which clip a line is said with, and how its
 * words are read aloud. Each line is one clip, said whole (owner, 15/12: lines said
 * in pieces, with a made-up voice, sounded disjointed):
 *
 * - a key mark ({k:look}) is said as "the red key" (the display shows which, in red);
 * - the wind tip is said without the number: "Vento nordeste. Tá bom pra voar, vai.";
 * - the order tip says a new order is on the clipboard (farm and crop stay on the display);
 * - the co-op's payment is said without the amount, which the display keeps.
 */
import type { Lang } from './lang.ts';

/** The compass points as the cockpit writes them (game/cockpit.ts COMPASS_POINTS). */
export const POINTS: Record<Lang, readonly string[]> = {
  pt: ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'],
  en: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
};
const POINT_WORDS: Record<Lang, Record<string, string>> = {
  pt: { N: 'norte', NE: 'nordeste', L: 'leste', SE: 'sudeste', S: 'sul', SO: 'sudoeste', O: 'oeste', NO: 'noroeste' },
  en: { N: 'north', NE: 'northeast', E: 'east', SE: 'southeast', S: 'south', SW: 'southwest', W: 'west', NW: 'northwest' },
};
/** The wind tip's advice, as the cockpit writes it. */
export const ADVICE: Record<Lang, readonly string[]> = {
  pt: ['MELHOR ESPERAR', 'CUIDADO COM A DERIVA', 'TÁ BOM PRA VOAR, VAI'],
  en: ['BETTER WAIT', 'MIND THE DRIFT', 'GOOD TO FLY, GO ON'],
};
/** A key mark, as it is said. */
const RED_KEY: Record<Lang, string> = { pt: 'A TECLA VERMELHA', en: 'THE RED KEY' };
/** Lines better said another way than read off the display. */
const SAY_INSTEAD: Record<Lang, Record<string, string>> = {
  pt: {
    // The keys by their default name, as the owner says them (15/12); the display shows the player's own in red.
    'LIGA O MOTOR NA CHAVE: {k:ignition}. AS LUZES SÃO NO {k:lights}.': 'Liga o motor na chave, na tecla G. As luzes são no éle.',
    'ANTES DE DECOLAR, SEGURA {k:look} E OLHA O AVIÃO EM VOLTA.': 'Antes de decolar, segura a tecla C e olha o avião em volta.',
    'EM CIMA DA SOJA, SEGURA {k:spray}: ABRE OS BICOS.': 'Em cima da soja, segura o espaço: abre os bicos.',
    'AQUI ESTÁ SUA CARTEIRA DE PILOTO. REGISTRO AB-0427.': 'Aqui está sua carteira de piloto. Registro A B, zero quatro dois sete.',
    // Written as it is said, where the voice read the grammar and paused where no one does (owner, 15/12:
    // "escrever de um jeito que a inteligencia leia mais parecido com o que a gente fala", "um eeeiiinnn").
    'EITA! CHEGOU DE UMA VEZ SÓ, HEIN.': 'Eita, chegou de uma vez só, eeinnn!',
    'BOA NOITE, BRASA. QUE CHEIRINHO DE MATO, HEIN.': 'Boa noite, Brasa! Que cheirinho de mato, heeein?',
    'ASA NIVELADA NO HORIZONTE. SOBE UNS 50 METROS.': 'Asa nivelada no horizonte, e sobe uns cinquenta metros.',
    'A ÁREA DE TESTE É A SOJA AO SUL DA PISTA. VAI LÁ.': 'A área de teste é a soja ao sul da pista, vai lá!',
    'ISSO! VAI E VOLTA EM FAIXAS COLADAS, NO VERDE.': 'Isso! Vai e volta em faixas coladas no verde.',
    'POUSO FIRME, VIU? O TREM AGUENTA.': 'Pouso firme, viu?? O trem aguenta!',
    'TÁ CHOVENDO AÍ? ESPERA PASSAR, MENINO.': 'Tá chovendo aí?? Espera passar, menino.',
    'TÁ BOM, JUVENAL... A CARTEIRA TE ESPERA NO HANGAR.': 'Tá bom, Juvenal... a carteira te espera no hangar.',
    'DESCENDO RÁPIDO, BRASA... LEVANTA ESSE NARIZ!': 'Descendo rápido, Brasa... Levanta esse nariz!!!',
    'PODE CONFIAR, EU JÁ FUI O MELHOR DO SUL.': 'Pode confiar, que eu já fui o melhor do sul!',
    'ESSA VEIO DE AVIÃO DE DEPUTADO.': 'Essa aqui veio de avião de deputado!',
    'ESSE VASO AINDA VAI TE PASSAR, CAPITÃO.': 'Esse vaso ainda vai te passar, capitão!',
    'E O SERIEMA NOVO, FICA COMIGO?': 'E o Seriema novo, fica comigo?',
    'DEIXA ELE PUXAR, OZIAS. O PEIXE TAMBÉM TEM DIREITO DE DESCANSAR.': 'Deixa ele puxáa, Ozias... o peixe também tem direito de descansá.',
    'OLHO NA REDE ELÉTRICA PERTO DA CIDADE!': 'Ôlho na rede elétrica perto da cidade!',
    'E O DEPUTADO, CHEGOU INTEIRO?': 'E o deputado... chegou inteiro??',
    'VEM DANÇAR, JUVENAL! AVIÃO VOCÊ PILOTA, E UM ARRASTA-PÉ, NÃO?': 'Vem dançar, Juvenalll! O avião você pilota... e um arrasta-pé?? Não???',
    'DIA SECO E BONITO: A CALDA SECA LIGEIRO.': 'Dia seco e bonito: a calda séca ligeiro.',
    'FUMACINHA NA CABINE? POUSA ESSE TROÇO, HOMEM!': 'Fumacinha na cabine? Pousa esse tróço, homem!',
    'QUEIMADA LÁ NA SERRA. CÉU AMARELO DE FUMAÇA.': 'Queimada lá na serra, o céu tá amarelo de fumaça.',
  },
  en: {
    'KEY THE ENGINE ON: {k:ignition}. LIGHTS ARE ON {k:lights}.': 'Key the engine on with the red key. The lights are on the other one.',
    "HERE'S YOUR PILOT'S LICENSE. REGISTRATION AB-0427.": "Here's your pilot's license. Registration A B, zero four two seven.",
  },
};

const WIND: Record<Lang, RegExp> = {
  pt: /^VENTO (\S+) A (\d+) KM\/H: (.+)$/,
  en: /^WIND (\S+) AT (\d+) KM\/H: (.+)$/,
};
const ORDER: Record<Lang, RegExp> = { pt: /^ORDEM (\d+): .+, FAIXA 15 M$/, en: /^ORDER (\d+): .+, 15 M SWATH$/ };
const PAYMENT: Record<Lang, RegExp> = { pt: /^COOPERATIVA: PAGAMENTO DE R\$ [\d.]+ LIBERADO$/, en: /^CO-OP: PAYMENT OF R\$ [\d.]+ RELEASED$/ };
const ORDER_KEY: Record<Lang, string> = { pt: 'ORDEM NOVA NA PRANCHETA. FAIXA DE 15 M.', en: 'NEW ORDER ON THE CLIPBOARD. 15-METER SWATH.' };
const PAID: Record<Lang, string> = { pt: 'COOPERATIVA: PAGAMENTO LIBERADO!', en: 'CO-OP: PAYMENT RELEASED!' };
const MARK = /\{k:([^}]+)\}/g;

/** The line as a key: one space between words, no space at the ends. */
export function lineKey(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** A clip's file name: FNV-1a of language, voice and key, 8 hex digits. */
export function clipId(lang: Lang, who: string, key: string): string {
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(`${lang}|${who}|${key}`)) {
    hash ^= byte;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

/** The clip's key a radio line is said with: `text` as the radio has it, key marks still in. */
export function clipKey(lang: Lang, text: string): string {
  const line = lineKey(text);
  const wind = WIND[lang].exec(line);
  if (wind) return `${lang === 'pt' ? 'VENTO' : 'WIND'} ${wind[1]}: ${wind[3]}`;
  if (ORDER[lang].test(line)) return ORDER_KEY[lang];
  if (PAYMENT[lang].test(line)) return PAID[lang];
  return line;
}

/** The clips for the game's changing lines: what the script lists besides the fixed lines. */
export function changingKeys(lang: Lang): string[] {
  const keys: string[] = [];
  for (const point of POINTS[lang]) for (const advice of ADVICE[lang]) keys.push(`${lang === 'pt' ? 'VENTO' : 'WIND'} ${point}: ${advice}`);
  keys.push(ORDER_KEY[lang], PAID[lang]);
  return keys;
}

const UNITS = {
  pt: ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'],
  en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'],
};
const TENS = {
  pt: ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'],
  en: ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'],
};
const HUNDREDS_PT = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];

/** A whole number from 0 to 9999 in words. */
export function numberWords(lang: Lang, n: number): string {
  if (n < 20) return UNITS[lang][n]!;
  if (n < 100) {
    const tens = TENS[lang][Math.floor(n / 10)]!;
    const unit = n % 10;
    if (!unit) return tens;
    return lang === 'pt' ? `${tens} e ${UNITS.pt[unit]}` : `${tens}-${UNITS.en[unit]}`;
  }
  if (n < 1000) {
    const rest = n % 100;
    if (lang === 'en') return `${UNITS.en[Math.floor(n / 100)]} hundred${rest ? ` ${numberWords('en', rest)}` : ''}`;
    if (n === 100) return 'cem';
    return `${HUNDREDS_PT[Math.floor(n / 100)]}${rest ? ` e ${numberWords('pt', rest)}` : ''}`;
  }
  const thousands = Math.floor(n / 1000);
  const rest = n % 1000;
  const head = lang === 'pt' ? (thousands === 1 ? 'mil' : `${numberWords('pt', thousands)} mil`) : `${numberWords('en', thousands)} thousand`;
  if (!rest) return head;
  return lang === 'pt' ? `${head}${rest < 100 || rest % 100 === 0 ? ' e' : ''} ${numberWords('pt', rest)}` : `${head} ${numberWords('en', rest)}`;
}

/** Names and words that keep their capitals when a line is read in sentence case. */
const NAMES = ['Juvenal', 'Brasa', 'Dulce', 'Rosália', 'Kaminski', 'Ozias', 'Bilé', 'Seriema', 'Santa', 'Aero', 'Chapadão', 'Goiás', 'Tião', 'Neném', 'Vidal', 'Haroldo', 'Cida', 'Dona'];

/** Abbreviations and symbols, as each language reads them. */
const READ: Record<Lang, [RegExp, string | ((...m: string[]) => string)][]> = {
  pt: [
    [/(\d+)\s*KM\/H/g, (_, n) => `${numberWords('pt', Number(n))} quilômetros por hora`],
    [/^KM\/H:\s*/g, 'quilômetros por hora. '],
    [/(\d+)%/g, (_, n) => `${numberWords('pt', Number(n))} por cento`],
    [/(\d+)\s*M\b/g, (_, n) => `${numberWords('pt', Number(n))} metros`],
    [/(\d{1,2}):(\d{2})/g, (_, h, m) => `${numberWords('pt', Number(h))}${Number(m) ? ` e ${numberWords('pt', Number(m))}` : ' horas'}`],
    [/\bT(\d)\b/g, (_, n) => `tê ${numberWords('pt', Number(n))}`],
    [/\bP\//g, 'pra '],
    [/(\d+)°/g, (_, n) => `${numberWords('pt', Number(n))} graus`],
    [/(\d+)/g, (_, n) => numberWords('pt', Number(n))],
  ],
  en: [
    [/(\d+)\s*KM\/H/g, (_, n) => `${numberWords('en', Number(n))} kilometers an hour`],
    [/^KM\/H:\s*/g, 'kilometers an hour. '],
    [/(\d+)%/g, (_, n) => `${numberWords('en', Number(n))} percent`],
    [/(\d+)\s*M\b/g, (_, n) => `${numberWords('en', Number(n))} meters`],
    [/(\d{1,2}):(\d{2})/g, (_, h, m) => `${numberWords('en', Number(h))} ${Number(m) ? numberWords('en', Number(m)) : 'hundred'}`],
    [/\bT(\d)\b/g, (_, n) => `tee ${numberWords('en', Number(n))}`],
    [/\bCO-OP\b/g, 'co-op'],
    [/(\d+)°/g, (_, n) => `${numberWords('en', Number(n))} degrees`],
    [/\bTHIS PM\b/g, 'this afternoon'],
    [/(\d+)/g, (_, n) => numberWords('en', Number(n))],
  ],
};

/** A clip's words as they are read aloud: numbers in words, sentence case, the names capitalised. */
export function speakable(lang: Lang, key: string): string {
  const instead = SAY_INSTEAD[lang][key];
  if (instead) return instead;
  let text = key.replace(MARK, RED_KEY[lang]);
  // The wind tip ("VENTO NE: ..."): the wind from that point, then the advice.
  const wind = /^(VENTO|WIND) (\S+): (.+)$/.exec(text);
  if (wind && POINT_WORDS[lang][wind[2]!]) {
    const point = POINT_WORDS[lang][wind[2]!]!.toUpperCase();
    text = `${lang === 'pt' ? `VENTO ${point}` : `WIND FROM THE ${point}`}. ${wind[3]}${/[.!?]$/.test(wind[3]!) ? '' : '.'}`;
  }
  for (const [pattern, to] of READ[lang]) text = text.replace(pattern, to as string);
  // The wind from a point ("VENTO DE NE:"): the point in words.
  text = text.replace(/\b(DE|FROM) (N|NE|L|E|SE|S|SO|SW|O|W|NO|NW):/g, (_, of: string, p: string) => `${of === 'DE' ? 'do' : 'from the'} ${POINT_WORDS[lang][p] ?? p}:`);
  text = text.toLowerCase().replace(/(^|[.!?]\s+)(\p{L})/gu, (_, before: string, letter: string) => before + letter.toUpperCase());
  for (const name of NAMES) text = text.replace(new RegExp(`(^|[^\\p{L}])${name.toLowerCase()}(?![\\p{L}])`, 'gu'), (_, before: string) => before + name);
  text = text.replace(/\s+/g, ' ').trim();
  return /[.!?]$/.test(text) ? text : `${text}.`;
}
