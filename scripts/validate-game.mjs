/**
 * De poort op het land van de dag (/game/).
 *
 *   npm run game:validate
 *
 * Draait mee met `npm run metrics`, want na een verversing kan een land erbij komen of wegvallen.
 * Leest alleen bestanden die in de repo staan, dus `data/raw/` is niet nodig.
 *
 *   1. de landen die meedoen zijn precies de landen met een cijfer voor het laatste jaar in alle
 *      zes, hier opnieuw geteld uit data/<metriek>/index.json;
 *   2. het zijn er genoeg om een land 20 dagen weg te laten blijven;
 *   3. elk land heeft in elke taal een naam, en zes cijfers die gelijk zijn aan die in de bestanden;
 *   4. de hint klopt voor elk tweetal landen en elk cijfer, en geen twee landen hebben zes gelijke
 *      cijfers, want dan stond er zes keer "gelijk" bij een fout antwoord;
 *   5. elke dag van het komende jaar heeft een land dat meedoet, geen land komt binnen 20 dagen
 *      terug, en elk land komt een keer aan de beurt.
 */
import { readFile } from 'node:fs/promises';
import { PLAYING, gameData } from '../src/lib/game-data.js';
import { FIRST_DAY, GUESSES, REST, countryOn, dateOf, dayOf, hint } from '../src/lib/game.js';
import { LOCALES } from '../src/lib/locales.js';

const YEAR = 366;
const faults = [];
const fault = (ok, what) => ok || faults.push(what);
const list = (items) => [...items].sort().join(' ');

/** De cijfers uit de bestanden zelf, in de volgorde van de kolommen. */
const { figures } = gameData();
const files = await Promise.all(
  figures.map(async ({ path }) => JSON.parse(await readFile(new URL(`../data${path}index.json`, import.meta.url), 'utf8'))),
);
const figureOf = files.map(({ countries, latestYear }) => new Map(countries.filter(({ year, total }) => year === String(latestYear) && Number.isFinite(total)).map(({ code, total }) => [code, total])));
const counted = [...figureOf[0].keys()].filter((code) => figureOf.every((figure) => figure.has(code)));

fault(figures.length === 6 && new Set(figures.map(({ path }) => path)).size === 6, `er zijn ${figures.length} cijfers in plaats van zes verschillende`);
fault(list(counted) === list(PLAYING), `de landen die meedoen kloppen niet met de bestanden: ${list(PLAYING)} in plaats van ${list(counted)}`);
fault(PLAYING.length > REST, `${PLAYING.length} landen is te weinig om een land ${REST} dagen weg te laten blijven. Welk cijfer mist er landen? ${figures.map(({ key }, i) => `${key}: ${figureOf[i].size}`).join(', ')}`);

for (const lang of LOCALES) {
  const { countries, figures: localised } = gameData(lang);
  fault(list(countries.map(({ code }) => code)) === list(counted), `${lang}: niet elk land staat in de lijst`);
  localised.forEach(({ key, year, label, meaning, unit, source }, i) => {
    fault(String(year) === String(files[i].latestYear), `${lang}, ${key}: het jaar is ${year}, in het bestand ${files[i].latestYear}`);
    fault(label && meaning && unit && source, `${lang}, ${key}: naam, uitleg, eenheid of bron ontbreekt`);
  });
  for (const { code, name, inSentence, values } of countries) {
    fault(name && name !== code && inSentence?.includes(name), `${lang}, ${code}: geen naam`);
    fault(values.length === 6 && values.every((value, i) => value === figureOf[i].get(code)), `${lang}, ${code}: de cijfers wijken af van de bestanden`);
  }
}

let hints = 0;
figures.forEach(({ key, decimals }, i) => {
  for (const secret of counted) {
    for (const guess of counted) {
      const [a, b] = [secret, guess].map((code) => Number(figureOf[i].get(code).toFixed(decimals)));
      const right = a === b ? 'same' : a > b ? 'higher' : 'lower';
      const said = hint(figureOf[i].get(secret), figureOf[i].get(guess), decimals);
      fault(said === right, `${key}: ${secret} (${a}) tegenover ${guess} (${b}) geeft "${said}"`);
      hints += 1;
    }
  }
});

counted.forEach((a, i) => {
  for (const b of counted.slice(i + 1)) fault(figures.some(({ decimals }, k) => hint(figureOf[k].get(a), figureOf[k].get(b), decimals) !== 'same'), `${a} en ${b} hebben dezelfde zes cijfers`);
});

/** Vanaf een paar weken terug, zodat ook de eerste dagen van het jaar een verleden hebben. */
const today = Math.max(dayOf(), FIRST_DAY);
const last = new Map();
const turns = new Map(counted.map((code) => [code, 0]));
let shortest = Infinity;
for (let day = Math.max(FIRST_DAY, today - REST); day < today + YEAR; day++) {
  const code = countryOn(day, PLAYING);
  const date = dateOf(day).toISOString().slice(0, 10);
  fault(counted.includes(code), `${date}: ${code} doet niet mee`);
  fault(code === countryOn(day, [...PLAYING].reverse()), `${date}: het land hangt af van de volgorde van de lijst`);
  const gap = day - (last.get(code) ?? -Infinity);
  fault(gap > REST, `${date}: ${code} komt na ${gap} dagen al terug`);
  if (gap < shortest) shortest = gap;
  last.set(code, day);
  if (day >= today) turns.set(code, (turns.get(code) ?? 0) + 1);
}
const often = [...turns.values()];
fault(Math.min(...often) > 0, `komt een heel jaar niet aan de beurt: ${[...turns].filter(([, n]) => !n).map(([code]) => code).join(' ')}`);

if (faults.length) {
  console.error(`Land van de dag: ${faults.length} fout(en)\n${faults.slice(0, 25).map((line) => `  - ${line}`).join('\n')}${faults.length > 25 ? `\n  en nog ${faults.length - 25}` : ''}`);
  process.exit(1);
}
console.log(
  `Land van de dag in orde: ${PLAYING.length} landen, ${GUESSES} pogingen, ${hints} hints nagerekend.\n` +
    `${YEAR} dagen vanaf ${dateOf(today).toISOString().slice(0, 10)}: elke dag een geldig land, nooit binnen ${REST} dagen terug (kortst: ${shortest}), elk land ${Math.min(...often)} tot ${Math.max(...often)} keer.`,
);
