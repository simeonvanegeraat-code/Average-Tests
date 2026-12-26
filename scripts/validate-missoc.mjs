/**
 * De poort voor de wettelijke pensioenleeftijd. Moet slagen voordat er iets gepubliceerd wordt.
 *
 *   npm run legal:validate
 *
 * De bron geeft zinnen en geen getallen, dus het gevaar is hier een verkeerde lezing. De poort
 * gelooft daarom noch het gebouwde bestand, noch de lezing:
 *
 * 1. **Alle 31 landen, en geen ander.** Valt er een weg, dan mist de tabel een land dat iemand zoekt.
 * 2. **Elk citaat staat letterlijk in de tekst van dat land.**
 * 3. **Elk getal staat in zijn eigen citaat.** Leeftijden, premiejaren en jaartallen worden er
 *    hier los uit gelezen en vergeleken met wat er in de lezing staat.
 * 4. **Het gebouwde bestand zegt hetzelfde als de lezing.**
 * 5. **Het klopt met zichzelf.** Vrouwen nooit later dan mannen (dat komt in deze tabel niet
 *    voor), een volgende stap nooit lager dan nu, alles tussen 60 en 70.
 * 6. **De spreadsheet, als die er nog staat, geeft dezelfde teksten.** Hij is te groot voor git,
 *    dus op een verse kopie van de repo wordt dit overgeslagen, en dat zegt de poort erbij.
 */
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { COUNTRIES, agesIn, fingerprint, flat, retirementTexts } from './lib/missoc.mjs';
import { READINGS } from './legal-ages.mjs';

const DIR = new URL('../data/legal-retirement-age/', import.meta.url);
const source = JSON.parse(await readFile(new URL('source.json', DIR), 'utf8'));
const index = JSON.parse(await readFile(new URL('index.json', DIR), 'utf8'));

const failures = [];
let checks = 0;
const check = (ok, message) => {
  checks += 1;
  if (!ok) failures.push(message);
};

const expected = Object.values(COUNTRIES).sort().join(' ');
check(Object.keys(source.texts).sort().join(' ') === expected, 'De brontekst heeft niet precies de 31 landen.');
check(Object.keys(READINGS).sort().join(' ') === expected, 'De lezing heeft niet precies de 31 landen.');
check(index.countries.map((row) => row.code).sort().join(' ') === expected, 'Het gebouwde bestand heeft niet precies de 31 landen.');
check(index.asOf === source.asOf && index.latestYear === source.asOf.slice(0, 4), 'De peildatum van het gebouwde bestand wijkt af van de bron.');

const months = ([years, extra]) => years * 12 + extra;
const plain = (detail) => {
  if (!detail) return undefined;
  const { quote, ...rest } = detail;
  return rest;
};
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

for (const [code, reading] of Object.entries(READINGS)) {
  const text = flat(source.texts[code] ?? '');
  const built = index.countries.find((row) => row.code === code);
  check(reading.hash === fingerprint(text), `${code}: de tekst is veranderd sinds hij gelezen werd.`);
  if (!built) continue;

  for (const who of ['men', 'women']) {
    const [years, extra, quote] = reading[who];
    check(text.includes(quote), `${code} ${who}: citaat staat niet in de bron: "${quote}"`);
    check(agesIn(quote).has(`${years}-${extra}`), `${code} ${who}: ${years} jaar en ${extra} maanden staat niet in "${quote}"`);
    check(same(built[who], [years, extra]), `${code} ${who}: het gebouwde bestand zegt ${built[who]}, de lezing ${years},${extra}`);
    check(built.quotes[who] === quote, `${code} ${who}: het citaat in het gebouwde bestand wijkt af.`);
    check(months(reading[who]) >= 60 * 12 && months(reading[who]) <= 70 * 12, `${code} ${who}: ${years} is geen aannemelijke pensioenleeftijd.`);
  }
  check(months(reading.women) <= months(reading.men), `${code}: vrouwen later dan mannen. Dat kwam nog niet voor; klopt de lezing, pas dan de zinnen op de pagina aan.`);

  for (const key of ['born', 'earlier', 'insurance', 'children', 'flexible', 'next', 'linked']) {
    const detail = reading[key];
    const { asMen, ...literal } = plain(detail) ?? {};
    const reads = detail && (asMen ? { who: literal.who, age: reading.men.slice(0, 2), year: literal.year } : literal);
    check(same(built[key], reads), `${code} ${key}: het gebouwde bestand wijkt af van de lezing.`);
    if (!detail) continue;
    if (asMen) check(detail.quote.includes('same retirement age as for men'), `${code} ${key}: het citaat zegt niet dat de leeftijd die van mannen wordt.`);
    check(text.includes(detail.quote), `${code} ${key}: citaat staat niet in de bron: "${detail.quote}"`);

    const ages = agesIn(detail.quote);
    for (const field of ['age', 'after', 'from', 'least', 'less', 'both', 'men', 'women']) {
      if (Array.isArray(detail[field])) check(ages.has(detail[field].join('-')), `${code} ${key}.${field}: ${detail[field].join(' jaar en ')} maanden staat niet in "${detail.quote}"`);
    }
    for (const field of ['year', 'born', 'bornAfter', 'from', 'to', 'after', 'until', 'frozenUntil']) {
      if (typeof detail[field] === 'number' && detail[field] > 1900) check(detail.quote.includes(String(detail[field])), `${code} ${key}.${field}: ${detail[field]} staat niet in "${detail.quote}"`);
    }
    if (detail.loneMen) check(detail.quote.includes('men who have raised children alone'), `${code} ${key}: het citaat noemt geen mannen die alleen kinderen opvoedden.`);
    for (const field of ['month', 'toMonth']) {
      if (detail[field]) check(detail.quote.includes(MONTHS[detail[field] - 1]), `${code} ${key}.${field}: maand ${detail[field]} staat niet in "${detail.quote}"`);
    }
  }
  if (reading.next && built.next) {
    const now = reading.next.who === 'women' ? reading.women : reading.men;
    check(months(built.next.age) > months(now), `${code}: de volgende stap ligt niet hoger dan nu.`);
    check(reading.next.who === 'both' || months(reading.women) < months(reading.men), `${code}: een stap alleen voor vrouwen, terwijl hun leeftijd nu gelijk is.`);
  }
  if (reading.earlier) check(months(reading.earlier.age) < months(reading.men), `${code}: de lagere leeftijd na veel premiejaren is niet lager.`);
}

let spreadsheet = 'niet aanwezig, dus niet vergeleken (npm run legal:fetch haalt hem op)';
try {
  const file = await readFile(new URL('../data/raw/missoc/tables.xlsx', import.meta.url));
  check(createHash('sha256').update(file).digest('hex') === source.sha256, 'De spreadsheet op schijf is een andere dan waar de teksten uit komen.');
  check(same(await retirementTexts(file), source.texts), 'De spreadsheet geeft andere teksten dan source.json.');
  spreadsheet = 'opnieuw gelezen, zelfde teksten';
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

console.log(`Wettelijke pensioenleeftijd, peildatum ${index.asOf}: ${index.countries.length} landen, ${checks} controles.`);
console.log(`  spreadsheet: ${spreadsheet}`);
if (failures.length) {
  console.error(`\n${failures.length} fout(en):`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log('  in orde');
