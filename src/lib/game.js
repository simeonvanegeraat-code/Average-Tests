/**
 * Het land van de dag: de regels van het spel.
 *
 * Eén geheim land per dag, voor iedereen hetzelfde en zonder server: het volgt uit de datum
 * en de vaste volgorde hieronder. Dit bestand kent geen cijfers en geen zinnen. De pagina, de
 * browser en de controles gebruiken allemaal deze functies, dus de regels staan maar op één plek.
 *
 * Welke cijfers en landen meedoen staat in game-data.js. Dat leest zes databestanden en blijft
 * daarom op de server; dit bestand gaat wel mee naar de browser.
 */
import { decimal } from './format.js';

/** Het aantal pogingen. */
export const GUESSES = 6;

/** Zoveel dagen blijft een land weg nadat het aan de beurt was. */
export const REST = 20;

/** Een dag in milliseconden. Een dag in UTC duurt altijd precies 24 uur. */
const DAY = 86_400_000;

/** Het nummer van de dag, geteld in UTC, zodat de dag overal op hetzelfde moment begint. */
export const dayOf = (time = Date.now()) => Math.floor(time / DAY);

/** De datum van een dagnummer. */
export const dateOf = (day) => new Date(day * DAY);

/** De eerste dag van het spel: 27 december 2026. */
export const FIRST_DAY = dayOf(Date.UTC(2026, 11, 27));

/**
 * De volgorde waarmee het spel begint. Wie hier iets omwisselt, verandert ook het land van
 * vandaag, dus blijf ervan af. Een land dat er niet in staat en wel meedoet, sluit achteraan.
 */
const ORDER = [
  'PT', 'SE', 'HU', 'IE', 'EL', 'DK', 'LV', 'AT', 'IT', 'CZ', 'MT', 'NO', 'SI', 'FR',
  'RO', 'EE', 'BE', 'CY', 'PL', 'FI', 'HR', 'LU', 'DE', 'BG', 'NL', 'LT', 'ES', 'SK',
];

/** Een getal dat er willekeurig uitziet, maar alleen van de dag afhangt. */
function scramble(day) {
  let n = Math.imul(day, 0x9e3779b1);
  n = Math.imul(n ^ (n >>> 15), 0x85ebca6b);
  n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35);
  return (n ^ (n >>> 16)) >>> 0;
}

/**
 * Het land van een dag, uit de landen die meedoen.
 *
 * De landen staan in een rij. Elke dag gaat er één uit het voorste stuk naar achteren, en dat is
 * het land van die dag. Achter dat stuk staan er altijd `REST`, dus zoveel dagen duurt het minstens
 * voordat een land weer kan. Een vast rondje van 27 landen zou dat ook halen, maar wie een maand
 * meespeelt kent dan de volgende maand uit zijn hoofd.
 *
 * Verandert na een verversing welke landen meedoen, dan schuift de rij op. Een land kan dan één
 * keer eerder terugkomen. `npm run game:validate` laat zien of de reeks verder klopt.
 */
export function countryOn(day, playing) {
  const row = [...ORDER.filter((code) => playing.includes(code)), ...playing.filter((code) => !ORDER.includes(code)).sort()];
  const front = Math.max(1, row.length - REST);
  let today = null;
  for (let d = FIRST_DAY; d <= Math.max(day, FIRST_DAY); d++) {
    [today] = row.splice(scramble(d) % front, 1);
    row.push(today);
  }
  return today;
}

/**
 * Waar het geheime land zit ten opzichte van de gok: 'higher', 'lower' of 'same'.
 *
 * Gelijk is wat er op het scherm gelijk uitziet. Zou een bron ooit meer decimalen geven dan de
 * site toont, dan stond er anders "hoger dan 2,1" bij een land dat zelf ook 2,1 heeft.
 */
export function hint(secret, guess, decimals = 1) {
  if (!Number.isFinite(secret) || !Number.isFinite(guess)) throw new Error('game: een hint heeft twee cijfers nodig.');
  if (decimal(secret, decimals) === decimal(guess, decimals)) return 'same';
  return secret > guess ? 'higher' : 'lower';
}

/**
 * Wat alle pogingen samen over één cijfer zeggen, in hooguit twee hints.
 *
 * Wie Duitsland en Frankrijk raadt, leest twee keer "later dan". Dan telt alleen het land dat er het
 * dichtst onder zit. Zo staat er nooit meer dan "later dan in het ene land, eerder dan in het andere".
 * Is het cijfer van een geraden land gelijk, dan is dat het enige wat er staat.
 */
export function closest(secret, tried, decimals = 1) {
  const found = {};
  for (const { code, value } of tried) {
    const side = hint(secret, value, decimals);
    if (!found[side] || Math.abs(value - secret) < Math.abs(found[side].value - secret)) found[side] = { hint: side, code, value };
  }
  return found.same ? [found.same] : [found.higher, found.lower].filter(Boolean);
}

/**
 * De landen die bij alle hints passen. Het geheime land zit er altijd bij, en een geraden land nooit:
 * dat zou met zichzelf zes keer gelijk zijn, en geen twee landen hebben dezelfde zes cijfers.
 */
export const fitting = (countries, answer, guesses, decimals) =>
  countries.filter(({ values }) =>
    guesses.every((guess) => guess.values.every((value, i) => hint(values[i], value, decimals[i]) === hint(answer.values[i], value, decimals[i]))),
  );

/** 'won', 'lost' of 'playing'. */
export function outcome(guesses, answer) {
  if (guesses.includes(answer)) return 'won';
  return guesses.length >= GUESSES ? 'lost' : 'playing';
}

/**
 * Het bewaarde spel, als het van vandaag is en nog klopt. Anders null, en dan begint er een nieuw.
 *
 * Het antwoord wordt mee bewaard. Komt er midden op de dag een verversing online waardoor de rij
 * opschuift, dan houdt wie al klaar was gewoon zijn uitslag.
 */
export function restore(saved, day, playing) {
  if (saved?.day !== day || !playing.includes(saved.answer) || !Array.isArray(saved.guesses)) return null;
  const guesses = [...new Set(saved.guesses)].filter((code) => playing.includes(code)).slice(0, GUESSES);
  const found = guesses.indexOf(saved.answer);
  return { day, answer: saved.answer, guesses: found < 0 ? guesses : guesses.slice(0, found + 1) };
}

/** Hoe lang het nog duurt tot de volgende dag, naar boven afgerond op hele minuten. */
export function untilNextDay(time = Date.now()) {
  const minutes = Math.ceil((DAY - (time % DAY)) / 60_000);
  return { hours: Math.floor(minutes / 60), minutes: minutes % 60 };
}

/** Een vakje per hint. Oranje en blauw zijn ook voor kleurenblinden uit elkaar te houden. */
const SQUARES = { higher: '🟧', lower: '🟦', same: '🟩' };

/** "4/6", of "X/6" voor wie het land niet vond. */
export const score = (guesses, answer) => `${outcome(guesses, answer) === 'won' ? guesses.length : 'X'}/${GUESSES}`;

/** Wat er gedeeld wordt. Er staat geen land in, en ook niet welke landen je koos. */
export const shareText = ({ title, date, score: result, rows, url }) =>
  [`${title}, ${date}: ${result}`, '', ...rows.map((row) => row.map((h) => SQUARES[h]).join('')), '', url].join('\n');
