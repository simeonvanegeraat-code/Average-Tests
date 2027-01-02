/**
 * De poort op de test van /which-country/.
 *
 *   npm run match:validate
 *
 * Draait mee met `npm run metrics`, want na een verversing kan een land erbij komen of wegvallen.
 *
 *   1. de landen die meedoen zijn precies de landen met een cijfer voor het laatste jaar bij alle zes,
 *      hier opnieuw geteld uit de bestanden, en hun cijfers zijn gelijk;
 *   2. wie de cijfers van een land invult, krijgt dat land, ook als er een vraag is overgeslagen;
 *   3. de schuif gaat bij elke vraag voorbij het laagste en het hoogste land, en begint ertussen;
 *   4. elk land kan winnen met antwoorden die de schuif heeft, en geen land wint altijd;
 *   5. met te weinig antwoorden komt er geen uitslag.
 */
import { readFile } from 'node:fs/promises';
import { MATCHING, matchData } from '../src/lib/match-data.js';
import { LEAST, place, rank } from '../src/lib/match.js';
import { LOCALES } from '../src/lib/locales.js';

const faults = [];
const fault = (ok, what) => ok || faults.push(what);
const { questions, countries } = matchData();
const files = await Promise.all(questions.map(async ({ path }) => JSON.parse(await readFile(new URL(`../data${path}index.json`, import.meta.url), 'utf8'))));
const figures = files.map(({ countries: rows, latestYear }) => new Map(rows.filter(({ year, total }) => year === String(latestYear) && Number.isFinite(total)).map(({ code, total }) => [code, total])));
const counted = [...figures[0].keys()].filter((code) => figures.every((figure) => figure.has(code))).sort();

fault(counted.join() === [...MATCHING].sort().join(), `de landen die meedoen kloppen niet: ${MATCHING} in plaats van ${counted}`);
for (const lang of LOCALES) {
  for (const { code, name, inSentence, values } of matchData(lang).countries) {
    fault(name && name !== code && inSentence.includes(name), `${lang}, ${code}: geen naam`);
    fault(values.every((value, i) => value === figures[i].get(code)), `${lang}, ${code}: de cijfers wijken af van de bestanden`);
  }
}

for (const { code, values } of countries) {
  fault(rank(countries, values)[0].code === code, `wie de cijfers van ${code} invult, krijgt ${rank(countries, values)[0].code}`);
  values.forEach((_, skip) => {
    const top = rank(countries, values.map((value, i) => (i === skip ? null : value)))[0];
    fault(top.alike > 1 - 1e-9, `${code} zonder vraag ${skip + 1}: het beste land staat niet op jouw plek`);
  });
}

questions.forEach(({ key, min, max, step, start }, i) => {
  const row = countries.map(({ values }) => values[i]);
  const [low, high] = [Math.min(...row), Math.max(...row)];
  fault(min < low && max > high, `${key}: de schuif loopt van ${min} tot ${max}, de landen van ${low} tot ${high}`);
  fault(start > low && start < high && (start - min) % step === 0, `${key}: de schuif begint op ${start}`);
  fault(place(min, row) === 0 && place(max, row) === 1, `${key}: de uiteinden van de schuif zijn niet de uiteinden van de rij`);
});

fault(rank(countries, questions.map(({ start }, i) => (i < LEAST - 1 ? start : null))).length === 0, 'met te weinig antwoorden komt er toch een uitslag');

/** Steeds dezelfde reeks antwoorden, zodat deze poort niet de ene keer slaagt en de andere keer niet. */
let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const TRIES = 20_000;
const wins = new Map(counted.map((code) => [code, 0]));
for (let n = 0; n < TRIES; n += 1) {
  const answers = questions.map(({ min, step }, i) => {
    const row = countries.map(({ values }) => values[i]);
    const [low, high] = [Math.min(...row), Math.max(...row)];
    return min + Math.round((low - (high - low) * 0.2 + random() * (high - low) * 1.4 - min) / step) * step;
  });
  const { code } = rank(countries, answers)[0];
  wins.set(code, wins.get(code) + 1);
}
const never = counted.filter((code) => !wins.get(code));
const [most, times] = [...wins].sort((a, b) => b[1] - a[1])[0];
fault(never.length === 0, `deze landen komen nooit bovenaan: ${never.join(', ')}`);
fault(times < TRIES / 4, `${most} wint ${Math.round((times / TRIES) * 100)} van de 100 keer`);

if (faults.length) {
  console.error(`${faults.length} fout(en) in de test van /which-country/:\n`);
  for (const what of faults) console.error(`  - ${what}`);
  process.exit(1);
}
console.log(`${counted.length} landen, ${questions.length} vragen. Elk land kan winnen; ${most} het vaakst, ${Math.round((times / TRIES) * 100)} van de 100 keer. Alles in orde.`);
