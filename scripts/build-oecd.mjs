/**
 * Bouwt de twee OECD-bestanden uit het ruwe antwoord:
 *
 *   data/exit-age/index.json        de feitelijke uittreedleeftijd (hieronder)
 *   data/retirement-age/index.json  de normale pensioenleeftijd (buildRetirement)
 *
 * Mannen en vrouwen staan naast elkaar en worden nooit gemiddeld: de OECD
 * publiceert geen totaal, en het verschil loopt op tot bijna twaalf jaar. Een eigen
 * gemiddelde zou een getal zijn dat nergens gepubliceerd is.
 *
 * Elk gebied draagt zijn eigen jaar — de reeks loopt van 1970 tot 2024 maar niet elk
 * land rapporteert tot het eind — en binnen een gebied komen beide geslachten uit
 * datzelfde jaar.
 *
 * De hele reeks gaat mee, niet alleen het laatste jaar. Dat is wat deze bron
 * toevoegt aan de Eurostat-kop erboven: 55 jaargangen, en de OECD vlagt geen enkele
 * waarneming als breuk of schatting (alles staat op OBS_STATUS A, en pairSeries
 * weigert de rest). De aggregaten EU27 en OECD staan apart, zoals bij Eurostat.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { readObservations, pairSeries, isCountry } from './lib/oecd.mjs';
import { PENSION, RETIREMENT, EUROPE } from './oecd.mjs';

const RAW = new URL('../data/raw/oecd/', import.meta.url);
const OUT = new URL('../data/exit-age/', import.meta.url);
const RETIREMENT_OUT = new URL('../data/retirement-age/', import.meta.url);

const rond = (value) => Math.round(value * 100) / 100;

/** Mannen min vrouwen, uit hetzelfde jaar. Positief betekent dat mannen later stoppen. */
const withGap = (area) => ({ ...area, gap: rond(area.men - area.women) });

async function buildExitAge() {
  const raw = JSON.parse(await readFile(new URL(`${PENSION.key}.json`, RAW), 'utf8'));
  const { rows, times } = readObservations(raw.json);

  const countries = pairSeries(rows).map(withGap);
  const aggregates = pairSeries(rows, { include: (code) => !isCountry(code) }).map(withGap);

  const latestYear = countries.reduce((max, area) => (Number(area.year) > Number(max) ? area.year : max), '0');

  /**
   * De woorden van de uitgever zelf, net als bij Eurostat: /method/ citeert ze en
   * vat ze niet samen. `name` is de dataflow ("Pensions at a glance"), `label` de
   * maat eruit ("Effective labour market exit age").
   */
  const structure = (raw.json.data ?? raw.json).structure ?? {};

  const index = {
    source: {
      publisher: 'OECD',
      dataset: PENSION.dataflow,
      measure: PENSION.measure,
      label: PENSION.label,
      name: structure.name ?? null,
      description: structure.description ?? null,
      url: raw.url,
      explorer: PENSION.explorer,
      terms: PENSION.terms,
      fetchedOn: raw.fetchedOn,
    },
    latestYear,
    years: times,
    countries,
    aggregates,
    /** Hoeveel landen rapporteren tot het laatste jaar van de reeks. */
    countriesAtLatestYear: countries.filter((area) => area.year === latestYear).length,
  };

  await mkdir(OUT, { recursive: true });
  await writeFile(new URL('index.json', OUT), JSON.stringify(index) + '\n');

  const vroegste = countries[0];
  const laatste = countries[countries.length - 1];
  console.log(
    `exit-age   ${countries.length} landen, ${times[0]}-${times[times.length - 1]}, ` +
      `${vroegste.code} ${vroegste.men} ... ${laatste.code} ${laatste.men} (mannen), ` +
      `aggregaten ${aggregates.map((area) => area.code).join('/')}`,
  );
}

/** De gebieden die geen land zijn maar wel een eigen regel op de pagina krijgen. */
const RETIREMENT_AGGREGATES = ['EU27', 'OECD_REP'];

/**
 * Bouwt data/retirement-age/index.json: per Europees land de normale pensioenleeftijd
 * voor wie in het jaar van de bron met pensioen ging (`now`) en voor wie toen op zijn
 * 22e begon te werken (`future`), elk voor mannen en voor vrouwen.
 *
 * Drie keuzes:
 *
 * 1. **Alle vier de cijfers of het land valt eruit.** Een land met alleen een cijfer
 *    voor mannen zou in de tabel staan alsof de wet voor vrouwen niets zegt. Voor de
 *    Europese landen geldt dat vandaag voor geen enkel land; de build valt om zodra het
 *    gebeurt, in plaats van een lege cel te tekenen.
 * 2. **Alleen Europa**, met de lijst in scripts/oecd.mjs. De rest van het antwoord gaat
 *    niet verloren maar wordt alleen bij code genoemd (`notShown`), zodat de pagina kan
 *    zeggen dat de OECD meer dekt dan deze pagina toont. Niet 'buiten Europa': Rusland
 *    staat er ook in, omdat de OECD daar maar één van de vier cijfers voor geeft.
 * 3. **De waarden ongewijzigd.** Geen afronding: de poort vergelijkt elk getal exact met
 *    het ruwe antwoord, en 64,8 blijft 64,8.
 */
async function buildRetirement() {
  const raw = JSON.parse(await readFile(new URL(`${RETIREMENT.key}.json`, RAW), 'utf8'));
  const { rows, times } = readObservations(raw.json);
  const { now: NOW, future: FUTURE } = RETIREMENT.measures;

  for (const row of rows) {
    if (row.OBS_STATUS !== 'A') {
      throw new Error(`${row.REF_AREA} ${row.MEASURE} ${row.SEX} ${row.time} heeft status ${row.OBS_STATUS}, niet A. Bekijk dit voordat het gepubliceerd wordt.`);
    }
  }

  /** Het laatste jaar in het antwoord. Vandaag is er maar één: 2024. */
  const year = [...times].sort().at(-1);
  const cell = new Map();
  const names = new Map();
  for (const row of rows) {
    names.set(row.REF_AREA, row.REF_AREA_name);
    if (row.time === year) cell.set(`${row.REF_AREA}|${row.MEASURE}|${row.SEX}`, row.value);
  }

  const pick = (code) => {
    const value = (measure, sex) => cell.get(`${code}|${measure}|${sex}`);
    const now = { men: value(NOW, 'M'), women: value(NOW, 'F') };
    const future = { men: value(FUTURE, 'M'), women: value(FUTURE, 'F') };
    const complete = [now.men, now.women, future.men, future.women].every((each) => typeof each === 'number');
    return complete ? { code, name: names.get(code) ?? code, now, future } : null;
  };

  const countries = Object.entries(EUROPE).map(([code, geo]) => {
    const area = pick(code);
    if (!area) throw new Error(`${code} mist een van de vier cijfers voor ${year}; de tabel zou een lege cel tonen.`);
    return { ...area, geo };
  });
  countries.sort((a, b) => a.name.localeCompare(b.name, 'en'));

  const aggregates = RETIREMENT_AGGREGATES.map(pick).filter(Boolean);
  const notShown = [...names.keys()]
    .filter((code) => isCountry(code) && !(code in EUROPE))
    .sort();

  /** De namen van de twee maten zoals de OECD ze schrijft. */
  const structure = (raw.json.data ?? raw.json).structure ?? {};
  const measureNames = Object.fromEntries(
    (structure.dimensions?.series?.find((dim) => dim.id === 'MEASURE')?.values ?? []).map((value) => [value.id, value.name]),
  );

  const index = {
    source: {
      publisher: 'OECD',
      dataset: RETIREMENT.dataflow,
      measures: RETIREMENT.measures,
      labels: { now: measureNames[NOW] ?? null, future: measureNames[FUTURE] ?? null },
      definition: RETIREMENT.definition,
      definitionUrl: RETIREMENT.definitionUrl,
      name: structure.name ?? null,
      description: structure.description ?? null,
      url: raw.url,
      explorer: RETIREMENT.explorer,
      terms: RETIREMENT.terms,
      fetchedOn: raw.fetchedOn,
    },
    year,
    countries,
    aggregates,
    notShown,
  };

  await mkdir(RETIREMENT_OUT, { recursive: true });
  await writeFile(new URL('index.json', RETIREMENT_OUT), JSON.stringify(index) + '\n');

  console.log(
    `retirement-age ${countries.length} Europese landen op ${year}, aggregaten ` +
      `${aggregates.map((area) => area.code).join('/')}, ${notShown.length} andere landen niet gebouwd`,
  );
}

await buildExitAge();
await buildRetirement();
