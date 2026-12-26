/**
 * De poort voor de pensioenleeftijd van 2027 (data/legal-retirement-age/2027.json).
 *
 *   npm run legal:validate
 *
 * Dit bestand is met de hand gelezen, uit veertien wetten en pensioeninstituten in dertien talen.
 * Het gevaar is dus een tikfout of een verkeerde lezing. De poort gelooft het bestand niet:
 *
 * 1. **Precies de 31 landen van de Commissie.**
 * 2. **Elke leeftijd staat in zijn eigen citaat.** De jaren en maanden worden hier los uit het stuk
 *    tekst gelezen ("66 anos e 11 meses", "62,0", "65 aastat ja üks kuu") en vergeleken.
 * 3. **De leeftijd van 2026 is die van de Commissie.** Twee landen wijken af en zeggen waarom:
 *    Malta (de Commissie noemt alleen wie vanaf 1962 geboren is) en Roemenië (62 jaar en 6 maanden
 *    op 1 januari, een maand meer aan het eind van het jaar). Die hebben een eigen citaat.
 * 4. **Waar de Commissie de stap noemt, is het dezelfde stap.** Dat kan voor acht van de veertien:
 *    een tweede, onafhankelijke bron.
 * 5. **Het geboortejaar en de maand kloppen met elkaar.** De eersten met de nieuwe leeftijd bereiken
 *    hem in 2027 en niet in een ander jaar.
 * 6. **Het Verenigd Koninkrijk** staat niet in de tabellen. Zijn bereik wordt nagerekend uit de
 *    geboortedata van GOV.UK, met de groep ervoor en erna: die vallen buiten 2027.
 *
 * Punt 3 en 4 kunnen alleen zolang data/legal-retirement-age/ de editie van 1 januari 2026 bevat.
 * Komt er een nieuwere, dan zegt de poort dat hij die twee overslaat.
 *
 * Of een citaat echt op de pagina van de uitgever staat, kan dit script niet nagaan: er zitten
 * PDF's en een Word-bestand tussen. Dat is op 26 december 2026 apart gedaan; zie data/sources.md.
 */
import { readFile } from 'node:fs/promises';
import { COUNTRIES, agesIn, flat } from './lib/missoc.mjs';
import { months } from '../src/lib/legal-age.js';
import { legalRise, reachedIn } from '../src/lib/legal-rise.js';

const DIR = new URL('../data/legal-retirement-age/', import.meta.url);
const read = async (name) => JSON.parse(await readFile(new URL(name, DIR), 'utf8'));
const data = await read('2027.json');
const edition = await read('index.json');
const texts = (await read('source.json')).texts;

const failures = [];
let checks = 0;
const check = (ok, message) => {
  checks += 1;
  if (!ok) failures.push(message);
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Telwoorden die in de citaten voorkomen: "e un mese", "ja üks kuu". */
const WORDS = { un: 1, üks: 1 };
/** De leeftijd in een stuk tekst. Oostenrijk schrijft een half jaar als ",5"; de rest noemt maanden. */
function ageIn(text) {
  const decimal = text.match(/^(\d{2}),(\d)$/);
  if (decimal) return [Number(decimal[1]), (Number(decimal[2]) * 12) / 10];
  const numbers = (text.toLowerCase().match(/\d+|\p{L}+/gu) ?? []).map((part) => WORDS[part] ?? Number(part)).filter(Number.isInteger);
  return [numbers[0], numbers[1] ?? 0];
}
const RO_MONTHS = ['Ianuarie', 'Februarie', 'Martie', 'Aprilie', 'Mai', 'Iunie', 'Iulie', 'August', 'Septembrie', 'Octombrie', 'Noiembrie', 'Decembrie'];

/** De stap zoals de Commissie hem noemt, in haar eigen woorden. */
const COMMISSION = {
  AT: { women: 6, quote: 'an increase in the retirement age by 6 months per calendar year' },
  BG: { men: 1, women: 2, quote: 'for women: by 2 months per calendar year until 31/12/2029 and by 3 months from 1/1/2030 until it reaches 65; * for men: by 1 month until it reaches 65' },
  HR: { women: 3, quote: 'the pensionable age for women is being gradually increased by 3 months per calendar year' },
  CZ: { men: 2, women: 2, quote: 'gradually being raised by 2 months each year until it has reached 65 years' },
  FI: { men: 3, women: 3, quote: 'The retirement age is raised by 3 months annually until it will reach 65 years in 2027' },
  DE: { men: 2, women: 2, quote: 'born in 1960 or 1961, the age limit will rise to 66 years and four months and 66 years and six months, respectively' },
  ES: { men: 2, women: 2, quote: 'Increase of the legal age (in case of insufficient contributions) of 2 months per year' },
  CH: { women: 3, quote: 'increases by 3 months per year, reaching 65 in 2028' },
};

const expected = Object.values(COUNTRIES).sort().join(' ');
check(data.countries.map((row) => row.code).sort().join(' ') === expected, 'Niet precies de 31 landen van de Commissie.');
check(data.year === 2027 && /^\d{4}-\d{2}-\d{2}$/.test(data.readOn), 'Jaar of leesdatum klopt niet.');

const comparable = edition.asOf === data.base.asOf;
for (const row of data.countries) {
  const { code, men, women, commission, was, rise, stays, next, linked, stated, group, until } = row;
  const official = edition.countries.find((other) => other.code === code);
  for (const who of ['men', 'women']) {
    check(months(row[who]) >= 60 * 12 && months(row[who]) <= 70 * 12, `${code} ${who}: ${row[who]} is geen aannemelijke pensioenleeftijd.`);
    if (comparable) check(same(official?.[who], (commission ?? row)[who]), `${code} ${who}: de Commissie zegt ${official?.[who]}, hier staat ${(commission ?? row)[who]}.`);
  }
  check(months(women) <= months(men), `${code}: vrouwen later dan mannen.`);
  check(Boolean(commission) === Boolean(was), `${code}: een afwijking van de Commissie hoort een eigen citaat te hebben, en andersom.`);
  for (const item of was ?? []) {
    check(item.text.includes(item.age), `${code}: "${item.age}" staat niet in "${item.text}".`);
    check(same(ageIn(item.age), item.who === 'both' ? men : row[item.who]), `${code}: de oude leeftijd staat niet in "${item.text}".`);
  }

  if (comparable && stays) check(flat(texts[code]).includes(stays), `${code}: "${stays}" staat niet in de tekst van de Commissie.`);
  if (stays && !stays.includes('applicable')) check(agesIn(stays).has(men.join('-')), `${code}: ${men} staat niet in "${stays}".`);
  if (comparable && next) check(same(official?.next && { year: official.next.year, age: official.next.age }, next), `${code}: de volgende stap wijkt af van die van de Commissie.`);
  if (group) check(group.every((year) => was[0].text.includes(`/${year}`)), `${code}: de geboortejaren ${group} staan niet in "${was[0].text}".`);
  if (until) check(stays.endsWith(String(until)), `${code}: ${until} staat niet in "${stays}".`);
  if (comparable && linked) check(same(official?.linked, linked), `${code}: de band met de levensverwachting wijkt af van wat de Commissie zegt.`);
  if (stated) check(!rise && stated.text.includes(String(data.year)) && stated.url.startsWith('https://') && /^\d{4}-\d{2}-\d{2}$/.test(stated.on), `${code}: de uitspraak van de regering mist het jaar, de datum of het adres.`);
  if (!rise) continue;

  check(!stays && !next, `${code}: heeft een verhoging, en tegelijk een tekst dat hij gelijk blijft.`);
  check(rise.women && (rise.men || months(women) < months(men)), `${code}: een verhoging alleen voor vrouwen, terwijl hun leeftijd al gelijk is.`);
  for (const who of ['men', 'women']) {
    if (rise[who]) check(months(rise[who]) > months(row[who]), `${code} ${who}: ${rise[who]} ligt niet hoger dan ${row[who]}.`);
  }
  check(months(rise.women) <= months(rise.men ?? men), `${code}: na de verhoging zitten vrouwen boven mannen.`);
  check(rise.read.every((item) => item.url.startsWith('https://')) && Boolean(rise.source.name && rise.source.lang), `${code}: bron zonder adres, naam of taal.`);

  const covered = new Set(rise.read.flatMap((item) => (item.who === 'both' ? ['men', 'women'] : [item.who])));
  check(same([...covered].sort(), ['men', 'women'].filter((who) => rise[who])), `${code}: de gelezen teksten horen niet bij de groepen die stijgen.`);
  for (const item of rise.read) {
    check(item.text.includes(item.age), `${code}: "${item.age}" staat niet in "${item.text}".`);
    for (const who of item.who === 'both' ? ['men', 'women'] : [item.who]) {
      check(same(ageIn(item.age), rise[who]), `${code} ${who}: "${item.age}" is ${ageIn(item.age)}, hier staat ${rise[who]}.`);
    }
    if (rise.born) check(item.text.includes(String(rise.born[0])), `${code}: geboortejaar ${rise.born[0]} staat niet in "${item.text}".`);
    else check(item.text.includes(String(data.year)), `${code}: ${data.year} staat niet in "${item.text}".`);
  }
  if (rise.born) {
    const [year] = reachedIn(rise.born, rise.women);
    check(year === data.year, `${code}: wie in ${rise.born.join('-')} geboren is, bereikt ${rise.women} in ${year}.`);
    check([1, 7].includes(rise.born[1]), `${code}: de zinnen kennen alleen een groep die in januari of in juli begint.`);
    /** Noemt de tekst een datum in dat geboortejaar, dan telt die maand; anders gaat het om het hele jaar. */
    const [, from] = rise.read.map((item) => item.text.match(new RegExp(`01\\.(\\d{2})\\.${rise.born[0]}`))).find(Boolean) ?? [];
    check(rise.born[1] === Number(from ?? 1), `${code}: de groep begint volgens de tekst in maand ${from ?? 1}, hier staat ${rise.born[1]}.`);
  }
  for (const [i, step] of (rise.steps ?? []).entries()) {
    check(step.text.includes(step.age) && same(ageIn(step.age), step.women), `${code}: stap ${i + 1} staat niet in "${step.text}".`);
    check(step.text.includes(`${RO_MONTHS[step.month - 1]} ${data.year}`), `${code}: maand ${step.month} staat niet in "${step.text}".`);
  }
  if (rise.steps) check(same(rise.steps.at(-1).women, rise.women), `${code}: de laatste stap is niet de leeftijd aan het eind van het jaar.`);
  if (rise.equal && comparable) check(official?.next?.year === rise.equal && same(official.next.age, men), `${code}: de Commissie noemt ${rise.equal} niet als het jaar waarin vrouwen gelijk zijn.`);
  if (rise.earlier && comparable) check(flat(texts[code]).includes(`${rise.earlier.age[0]} years (with ${rise.earlier.after[0]} years and ${rise.earlier.after[1]} months of contributions)`), `${code}: de lagere leeftijd staat zo niet bij de Commissie.`);

  const second = COMMISSION[code];
  if (second && comparable) {
    check(flat(texts[code]).includes(second.quote), `${code}: "${second.quote}" staat niet in de tekst van de Commissie.`);
    for (const who of ['men', 'women']) {
      if (rise[who] ?? second[who]) check(rise[who] && months(rise[who]) - months(row[who]) === second[who], `${code} ${who}: de stap is niet de ${second[who]} maanden van de Commissie.`);
    }
  }
}

/* ---------- het Verenigd Koninkrijk ---------- */
const { uk } = data;
const EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const groups = uk.read.slice(1).map((text) => {
  const [, d1, m1, y1, d2, m2, y2, years, extra] = text.match(/^(\d+) (\w+) (\d{4}) – (\d+) (\w+) (\d{4}) \| (\d+) years and (\d+) months$/);
  const at = (day, month, year) => reachedIn([Number(year), EN.indexOf(month) + 1], [Number(years), Number(extra)]).concat(Number(day));
  return { age: [Number(years), Number(extra)], born: [[Number(y1), EN.indexOf(m1) + 1, Number(d1)], [Number(y2), EN.indexOf(m2) + 1, Number(d2)]], first: at(d1, m1, y1), last: at(d2, m2, y2) };
});
const [earlier, first, last, later] = groups;
check(groups.length === 4, 'VK: vier groepen verwacht.');
check(earlier.last[0] < data.year && later.first[0] > data.year, 'VK: de groepen eromheen horen buiten het jaar te vallen.');
check(first.first[0] === data.year && last.last[0] === data.year, 'VK: de groepen in het jaar vallen er niet in.');
check(same(first.age, uk.from) && same(last.age, uk.to), 'VK: het bereik wijkt af van de tabel van GOV.UK.');
check(same(uk.born, [first.born[0], last.born[1]]), 'VK: de geboortedata wijken af van de tabel van GOV.UK.');
check(uk.read[0].includes(`increase to ${uk.goal.age[0]} between ${uk.goal.from} and ${uk.goal.until}`), 'VK: het doel staat niet in de tekst.');

/* ---------- wat de pagina ervan maakt ---------- */
const facts = legalRise(data);
check(facts.count === data.countries.filter((row) => row.rise).length && facts.count + facts.still.length === facts.of, 'De telling van het artikel klopt niet met het bestand.');
check(facts.lines.reduce((sum, line) => sum + line.step, 0) === facts.groups.reduce((sum, group) => sum + group.step * group.lines.length, 0), 'De groepen van de grafiek missen een regel.');

console.log(`Pensioenleeftijd ${data.year}: omhoog in ${facts.count} van de ${facts.of} landen, ${checks} controles.`);
if (!comparable) console.log(`  de editie van de Commissie is nu die van ${edition.asOf}; de vergelijking met ${data.base.asOf} is overgeslagen`);
if (failures.length) {
  console.error(`\n${failures.length} fout(en):`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log('  in orde');
