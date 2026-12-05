/**
 * De poort voor de normale pensioenleeftijd van de OECD. Moet slagen voordat er iets
 * gepubliceerd wordt.
 *
 *   node scripts/validate-retirement.mjs
 *
 * Net als validate-oecd.mjs gelooft hij het gebouwde bestand niet: hij legt zelf een
 * tabel aan van elke waarneming in het ruwe antwoord en controleert elk cijfer daartegen.
 *
 * Vier controles zijn er speciaal voor deze bron:
 *
 * 1. **Precies de Europese landen uit scripts/oecd.mjs, elk met alle vier de cijfers.**
 *    Valt er een land weg, dan moet dat opvallen voordat de tabel een land mist dat
 *    iemand zoekt.
 * 2. **Geen totaal.** De OECD publiceert deze maten alleen per geslacht, en de wet maakt
 *    in een deel van de landen echt onderscheid. Een gemiddelde van de twee zou een
 *    leeftijd zijn die in geen enkele wet staat.
 * 3. **Het EU-cijfer is het ongewogen gemiddelde van de 27 lidstaten.** De pagina zegt
 *    dat zo ("elke lidstaat telt één keer"), dus de poort rekent het na. Gaat de OECD
 *    het ooit anders berekenen, dan klopt die zin niet meer en valt de poort om.
 * 4. **Eén jaar.** De pagina zegt "wie in {jaar} met pensioen ging" en "wie in {jaar}
 *    begon te werken". Publiceert de OECD er een jaar bij, dan bouwt de build het
 *    laatste, en zegt deze poort het erbij.
 */
import { readFile } from 'node:fs/promises';
import { readObservations, isCountry } from './lib/oecd.mjs';
import { RETIREMENT, EUROPE } from './oecd.mjs';
import { isEuMember } from '../src/lib/eu.js';

const RAW = new URL('../data/raw/oecd/', import.meta.url);
const DATA = new URL('../data/', import.meta.url);

/** De vangrail tegen schaalfouten. Türkiye staat met 49 het laagst; alles onder 45 of boven 80 is een fout. */
const PLAUSIBLE = { min: 45, max: 80 };

/** Velden die niet mogen bestaan: ze zouden mannen en vrouwen tot één leeftijd maken. */
const VERBODEN = ['total', 'avg', 'average', 'both', 'mean'];

const failures = [];
const notes = [];
const check = (ok, message) => {
  if (!ok) failures.push(message);
};

const raw = JSON.parse(await readFile(new URL(`${RETIREMENT.key}.json`, RAW), 'utf8'));
const index = JSON.parse(await readFile(new URL(`${RETIREMENT.key}/index.json`, DATA), 'utf8'));
const { rows, times } = readObservations(raw.json);
const { now: NOW, future: FUTURE } = RETIREMENT.measures;

check(index.source.dataset === RETIREMENT.dataflow, `Dataflow is ${index.source.dataset}, verwacht ${RETIREMENT.dataflow}.`);
check(
  index.source.measures?.now === NOW && index.source.measures?.future === FUTURE,
  `Maten in het bestand zijn ${JSON.stringify(index.source.measures)}, verwacht ${NOW} en ${FUTURE}.`,
);

const maten = [...new Set(rows.map((row) => row.MEASURE))].sort();
check(maten.join('/') === [NOW, FUTURE].sort().join('/'), `Het ruwe antwoord bevat de maten ${maten.join('/')}.`);
check(rows.every((row) => row.UNIT_MEASURE === 'Y'), 'Het ruwe antwoord bevat een andere eenheid dan jaren.');

const statussen = [...new Set(rows.map((row) => row.OBS_STATUS))].sort();
check(statussen.join('/') === 'A', `Niet elke waarneming is een normale waarde: status ${statussen.join('/')}. Bekijk dit eerst.`);

const seksen = [...new Set(rows.map((row) => row.SEX))].sort();
check(seksen.join('/') === 'F/M', `Het ruwe antwoord heeft nu geslacht ${seksen.join('/')}. Is er een totaal bij gekomen, dan moet de pagina herzien worden.`);

const laatste = [...times].sort().at(-1);
check(index.year === laatste, `Het bestand staat op ${index.year}, het laatste jaar in het ruwe antwoord is ${laatste}.`);
if (times.length > 1) notes.push(`De OECD publiceert nu ${times.length} jaren (${times.join(', ')}); de pagina toont ${index.year}.`);

/** Elke waarneming uit het ruwe antwoord, plat opgezocht. */
const ruw = new Map();
for (const row of rows) ruw.set(`${row.REF_AREA}|${row.time}|${row.MEASURE}|${row.SEX}`, row.value);

const CELLS = [
  ['now', 'men', NOW, 'M'],
  ['now', 'women', NOW, 'F'],
  ['future', 'men', FUTURE, 'M'],
  ['future', 'women', FUTURE, 'F'],
];

let compared = 0;
function checkArea(area, land) {
  const where = `${area.code} (${area.name})`;
  check(isCountry(area.code) === land, `${area.code} staat ${land ? 'bij de landen' : 'bij de aggregaten'} maar hoort daar niet.`);

  for (const veld of VERBODEN) {
    check(!(veld in area) && !(veld in (area.now ?? {})) && !(veld in (area.future ?? {})), `${where} heeft een veld ${veld}; mannen en vrouwen mogen niet samengevat worden.`);
  }

  for (const [when, who, measure, sex] of CELLS) {
    const built = area[when]?.[who];
    const fromRaw = ruw.get(`${area.code}|${index.year}|${measure}|${sex}`);
    check(typeof built === 'number' && built === fromRaw, `${where} ${when} ${who}: gebouwd ${built}, ruw ${fromRaw}.`);
    check(built >= PLAUSIBLE.min && built <= PLAUSIBLE.max, `${where} ${when} ${who} valt buiten ${PLAUSIBLE.min}-${PLAUSIBLE.max}: ${built}.`);
    compared += 1;
  }
}

for (const area of index.countries) checkArea(area, true);
for (const area of index.aggregates) checkArea(area, false);

// 1. Precies de Europese landen, met de juiste Eurostat-code.
const codes = index.countries.map((area) => area.code);
const verwacht = Object.keys(EUROPE);
check(new Set(codes).size === codes.length, 'Dubbele landcodes.');
const ontbreekt = verwacht.filter((code) => !codes.includes(code));
const teveel = codes.filter((code) => !(code in EUROPE));
check(ontbreekt.length === 0, `Deze Europese landen ontbreken: ${ontbreekt.join(', ')}.`);
check(teveel.length === 0, `Deze landen staan erin maar niet op de Europese lijst: ${teveel.join(', ')}.`);
for (const area of index.countries) {
  check(area.geo === EUROPE[area.code], `${area.code} heeft Eurostat-code ${area.geo}, verwacht ${EUROPE[area.code]}.`);
}

// De landen die niet gebouwd zijn, en of die lijst klopt.
const gebieden = [...new Set(rows.map((row) => row.REF_AREA))];
const nietGetoond = gebieden.filter((code) => isCountry(code) && !(code in EUROPE)).sort();
check(
  JSON.stringify(index.notShown) === JSON.stringify(nietGetoond),
  `notShown is ${index.notShown?.join(', ')}, het ruwe antwoord geeft ${nietGetoond.join(', ')}.`,
);

// 3. Het EU-cijfer als ongewogen gemiddelde van de lidstaten.
const eu = index.aggregates.find((area) => area.code === 'EU27');
const leden = index.countries.filter((area) => isEuMember(area.geo));
check(leden.length === 27, `${leden.length} EU-lidstaten in het bestand, verwacht 27.`);
if (!eu) failures.push('Geen EU27-regel; de pagina noemt het EU-cijfer.');
else {
  for (const [when, who] of CELLS) {
    const mean = leden.reduce((sum, area) => sum + area[when][who], 0) / leden.length;
    const rounded = Math.round(mean * 10) / 10;
    check(
      Math.abs(rounded - eu[when][who]) < 1e-9,
      `EU27 ${when} ${who} is ${eu[when][who]}, het ongewogen gemiddelde van de ${leden.length} lidstaten is ${rounded}. De zin "elke lidstaat telt één keer" klopt dan niet meer.`,
    );
  }
}
check(Boolean(index.aggregates.find((area) => area.code === 'OECD_REP')), 'Geen OECD-gemiddelde; de pagina noemt het.');

// Wat er op de pagina terechtkomt, zodat een verandering opvalt bij het verversen.
const verschilt = (when) => index.countries.filter((area) => area[when].men !== area[when].women).map((area) => area.code);
notes.push(`Vrouwen en mannen verschillen nu in ${verschilt('now').length} landen (${verschilt('now').join(', ')}), voor wie nu begint in ${verschilt('future').length} (${verschilt('future').join(', ')}).`);
const omlaag = index.countries.filter((area) => area.future.men < area.now.men || area.future.women < area.now.women);
if (omlaag.length) notes.push(`Lager voor wie nu begint dan voor wie nu stopt: ${omlaag.map((area) => area.code).join(', ')}.`);
notes.push(`Niet getoond: ${index.notShown.join(', ')}.`);

console.log(`\n${RETIREMENT.key} (${RETIREMENT.dataflow}, ${NOW} + ${FUTURE})`);
console.log(`  ${codes.length} landen en ${index.aggregates.length} aggregaten op ${index.year}, ${compared} cijfers teruggerekend naar het ruwe antwoord`);
for (const note of notes) console.log(`  let op: ${note}`);

if (failures.length) {
  console.error(`  ${failures.length} probleem(en):`);
  for (const failure of failures) console.error(`    - ${failure}`);
  process.exit(1);
}
console.log('  in orde\n');
