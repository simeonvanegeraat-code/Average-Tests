/**
 * Het land van de dag: de regels van het spel.
 *
 * Eén geheim land per dag, voor iedereen hetzelfde en zonder server: het volgt uit de datum
 * en de vaste volgorde hieronder. Dit bestand kent geen cijfers en geen zinnen. De pagina, de
 * browser en de controles gebruiken allemaal deze functies, dus de regels staan maar op één plek.
 *
 * DE REGELS (1 januari 2027)
 *
 * Je ziet één cijfer van het geheime land en wijst op de kaart aan welk land het is. Is het fout, dan
 * hoor je hoe ver je ernaast zit: koud, warm of heet. Elk land dat daar niet bij past gaat uit op de
 * kaart, en er komt een cijfer bij. Je hebt vier kansen.
 *
 * Tot die dag kreeg je na elke poging zes zinnen die twee landen vergeleken. Simeon speelde het,
 * raakte in de war van de tekst en stopte na twee landen. Koud, warm en heet kent iedereen al, en dat
 * de kaart leegloopt zie je zonder iets te lezen.
 *
 * Waarom vier kansen en drie warmtes: wie alleen gokt uit wat er nog aan staat, vindt het land twee
 * op de drie keer. Met vijf kansen is dat negen op de tien, en dan doen de cijfers er niet meer toe.
 * `npm run game:validate` rekent dat bij elke verversing opnieuw uit.
 *
 * Welke cijfers en landen meedoen staat in game-data.js, wat heet en warm is in game-map.js. Die
 * lezen databestanden en blijven daarom op de server; dit bestand gaat wel mee naar de browser.
 */

/** Het aantal kansen. Na elke misser komt er een cijfer bij, dus je ziet er hooguit zoveel. */
export const GUESSES = 4;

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

/** Hoe warm een gok is: 'found', 'hot', 'warm' of 'cold'. `near` is wat neighbours() in game-map.js per land geeft. */
export function heat(near, guess, secret) {
  if (guess === secret) return 'found';
  if (near[guess].hot.includes(secret)) return 'hot';
  return near[guess].warm.includes(secret) ? 'warm' : 'cold';
}

/** De landen die het nog kunnen zijn: even ver van elke gok als het geheime land. Dat zit er zelf altijd bij. */
export const possible = (near, answer, guesses) =>
  Object.keys(near).filter((code) => guesses.every((guess) => code !== guess && heat(near, guess, code) === heat(near, guess, answer)) || code === answer);

/**
 * De volgorde waarin de cijfers verschijnen: eerst waarin het land het meest opvalt.
 *
 * "Meest opvalt" is het dichtst bij een uiteinde van de rij landen. Zo zegt het eerste cijfer meteen
 * iets, en begint het spel niet elke dag met hetzelfde onderwerp. `figures` is per cijfer de waarde
 * van elk land. Bij gelijke stand telt de vaste volgorde.
 */
export function clueOrder(figures, answer) {
  const lead = figures.map((figure) => {
    const all = Object.values(figure);
    return Math.abs(all.filter((value) => value < figure[answer]).length - all.filter((value) => value > figure[answer]).length);
  });
  return figures.map((_, i) => i).sort((a, b) => lead[b] - lead[a] || a - b);
}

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

/**
 * Hoeveel dagen op rij je het land vond, na een afgelopen spel. Verloren is opnieuw beginnen, en een
 * dag overslaan ook. Twee keer hetzelfde spel afsluiten telt één keer.
 */
export function nextStreak(saved, day, won) {
  const days = Number.isInteger(saved?.days) && saved.days > 0 ? saved.days : 0;
  if (!won) return { day, days: 0 };
  if (saved?.day === day && days) return { day, days };
  return { day, days: saved?.day === day - 1 ? days + 1 : 1 };
}

/** De rij die vandaag nog doorloopt: gisteren of vandaag bijgewerkt. Anders 0. */
export const runningStreak = (saved, day) => ((saved?.day === day || saved?.day === day - 1) && Number.isInteger(saved.days) ? Math.max(0, saved.days) : 0);

/** Een vakje per gok, in de kleuren van de kaart. */
const SQUARES = { cold: '🟦', warm: '🟧', hot: '🟥', found: '🟩' };

/** "3/4", of "X/4" voor wie het land niet vond. */
export const score = (guesses, answer) => `${outcome(guesses, answer) === 'won' ? guesses.length : 'X'}/${GUESSES}`;

/** Wat er gedeeld wordt. Er staat geen land in, en ook niet welke landen je koos. */
export const shareText = ({ title, date, score: result, heats, url }) => [`${title}, ${date}: ${result}`, heats.map((h) => SQUARES[h]).join(''), '', url].join('\n');
