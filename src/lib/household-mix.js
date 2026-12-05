/**
 * De samenstelling achter het gemiddelde huishouden (5 december 2026).
 *
 * Voor het artikel /notes/household-size-europe/. Het oude artikel zei: "A country with many
 * people living alone and many large families can have the same average as one where nearly
 * every household has two or three people. The figures do not show that mix." Dit is die mix.
 *
 * Drie tabellen uit dezelfde enquête (EU-SILC), en dezelfde uitgave van Eurostat:
 *
 * - **`ilc_lvph01`**: het gemiddelde aantal personen per huishouden, de metriek van
 *   /household-size/.
 * - **`ilc_lvph03`**: het aandeel huishoudens met 1, 2, 3, 4, 5 en 6 of meer personen. Per
 *   huishouden.
 * - **`ilc_lvps02`**: het aandeel mensen dat alleen woont, ook onder en vanaf 65 en onder en
 *   boven de armoedegrens. Per persoon.
 *
 * Een eenpersoonshuishouden telt één persoon en een gezin van vier telt er vier, dus de twee
 * laatste tellingen verschillen sterk. Ze delen ook niet dezelfde indeling (naar grootte, naar
 * type), dus het artikel zet ze in eigen alinea's en geen zin bevat een cijfer uit allebei.
 *
 * Wat vastligt:
 *
 * 1. **Eén jaar**: het laatste jaar van de groottes. Alle elf tabellen en het gemiddelde moeten
 *    erop staan, anders weigert deze module; het artikel zet ze naast elkaar.
 * 2. **Alleen landen met alle zes groottes in dat jaar.** Wie een ouder jaar draagt, staat in
 *    `missing` met dat jaar (les 4: elk land draagt zijn eigen jaar).
 * 3. **"Het meest voorkomende" telt op de gepubliceerde, afgeronde aandelen.** `margin` zegt
 *    hoe ver de grootste groep voor de tweede ligt; onder één punt (`close`) zegt het artikel
 *    dat erbij.
 * 4. **Geen jaren vergelijken.** De reeksen breken tot en met 2025, en sommige staan jaren stil
 *    zonder breukvlag (`frozen`). Het artikel noemt dat als reden en trekt geen trend.
 *
 * Alleen op de server: dit leest twaalf databestanden.
 */
import { euAggregate, currentCountries } from './metric.js';
import { localise, countryNames } from './country-names.js';
import { isEuMember, EU_MEMBERS } from './eu.js';
import { DEFAULT_LOCALE } from './locales.js';

import averageData from '../../data/household-size/index.json';
import size1Data from '../../data/households-1/index.json';
import size2Data from '../../data/households-2/index.json';
import size3Data from '../../data/households-3/index.json';
import size4Data from '../../data/households-4/index.json';
import size5Data from '../../data/households-5/index.json';
import size6Data from '../../data/households-6plus/index.json';
import aloneData from '../../data/living-alone/index.json';
import aloneYoungerData from '../../data/living-alone-under65/index.json';
import aloneOlderData from '../../data/living-alone-65plus/index.json';
import alonePoorData from '../../data/living-alone-poor/index.json';
import aloneRestData from '../../data/living-alone-nonpoor/index.json';

/** De zes groepen zoals Eurostat ze publiceert; de laatste is "6 persons or more". */
export const SIZES = ['1', '2', '3', '4', '5', '6+'];

/**
 * De gewichten van de gewijzigde OESO-schaal waarmee Eurostat de armoedegrens trekt: 1,0 voor
 * de eerste volwassene, 0,5 voor elke volgende persoon van 14 of ouder. Bron: Eurostat,
 * Glossary: Equivalised disposable income (gelezen op 5 december 2026),
 * https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Glossary:Equivalised_disposable_income
 */
export const EQUIVALENCE = { firstAdult: 1, otherAdult: 0.5 };

const round1 = (value) => Math.round(value * 10) / 10;

/** Eén uiteinde, met gelijke waarden erbij. */
function extreme(rows, key, side) {
  const sorted = [...rows].sort((a, b) => (side === 'high' ? b[key] - a[key] : a[key] - b[key]));
  const value = sorted[0]?.[key];
  return { value, lead: sorted.filter((row) => row[key] === value), sorted };
}

const sourceOf = (index) => ({
  publisher: index.source?.publisher ?? 'Eurostat',
  dataset: index.source?.dataset ?? '',
  updated: String(index.source?.eurostatUpdated ?? '').slice(0, 10),
});

/** Een land in een bepaald jaar, of null. */
const valueIn = (country, year) => country?.series?.[year] ?? null;

const byCode = (index) => new Map(index.countries.map((country) => [country.code, country]));

/**
 * De langste reeks opeenvolgende jaren met precies hetzelfde aandeel. Griekenland stond van
 * 2013 tot en met 2022 elk jaar op 25,7% eenpersoonshuishoudens, Cyprus van 2008 tot en met
 * 2018 op 20,8%. Een cijfer dat tien jaar niet beweegt, meet geen jaarlijkse verandering.
 */
function longestRun(country) {
  const years = Object.keys(country.series).sort();
  let best = [];
  let run = [];
  for (const year of years) {
    const last = run.at(-1);
    if (last && Number(year) === Number(last) + 1 && country.series[year] === country.series[last]) run.push(year);
    else run = [year];
    if (run.length > best.length) best = [...run];
  }
  return { code: country.code, name: country.name, from: best[0], to: best.at(-1), years: best.length, value: country.series[best[0]] };
}

/**
 * Alles wat het artikel nodig heeft, met landnamen in de taal van de pagina.
 *
 * Per land in `rows`: `shares` (de zes aandelen, in de volgorde van SIZES), `avg` (personen
 * per huishouden), `mode` (de index van de grootste groep), `tie` en `margin`. Gesorteerd op
 * het aandeel eenpersoonshuishoudens, van hoog naar laag.
 */
export function householdMixFacts(lang = DEFAULT_LOCALE) {
  const average = localise(averageData, lang);
  const sizes = [size1Data, size2Data, size3Data, size4Data, size5Data, size6Data].map((data) => localise(data, lang));
  const [alone, younger, older, poor, rest] = [aloneData, aloneYoungerData, aloneOlderData, alonePoorData, aloneRestData].map(
    (data) => localise(data, lang),
  );

  const year = sizes[0].latestYear;
  for (const index of [average, ...sizes, alone, younger, older, poor, rest]) {
    if (index.latestYear !== year) {
      throw new Error(
        `householdMixFacts: ${index.source?.dataset} staat op ${index.latestYear}, de groottes op ${year}. ` +
          'Het artikel zet ze naast elkaar; haal ze opnieuw op uit dezelfde uitgave van Eurostat.',
      );
    }
  }

  const sizeMaps = sizes.map(byCode);
  const averages = byCode(average);

  const describe = (code, name, shares, avg, provisional) => {
    const top = Math.max(...shares);
    const modes = shares.flatMap((value, i) => (value === top ? [i] : []));
    const second = [...shares].sort((a, b) => b - a)[1];
    return { code, name, eu: isEuMember(code), avg, shares, mode: modes[0], tie: modes.length > 1, margin: round1(top - second), provisional };
  };

  const rows = currentCountries(sizes[0])
    .map((country) => {
      const shares = sizeMaps.map((map) => valueIn(map.get(country.code), year));
      if (shares.some((value) => value === null)) return null;
      const provisional = sizeMaps.some((map) => (map.get(country.code)?.provisional ?? []).includes(year));
      return describe(country.code, country.name, shares, valueIn(averages.get(country.code), year), provisional);
    })
    .filter(Boolean)
    .sort((a, b) => b.shares[0] - a.shares[0] || a.name.localeCompare(b.name));

  const euShares = sizes.map((index) => valueIn(euAggregate(index), year));
  const euAverage = valueIn(euAggregate(average), year);
  if (euShares.some((value) => value === null) || euAverage === null) {
    throw new Error(`householdMixFacts: een EU-cijfer ontbreekt voor ${year}; het artikel begint ermee.`);
  }
  const eu = describe('EU27_2020', euAggregate(sizes[0]).name, euShares, euAverage, false);

  /** Landen die niet in `rows` staan, met het jaar dat ze wel hebben. */
  const missing = sizes[0].countries
    .filter((country) => !rows.some((row) => row.code === country.code))
    .map(({ code, name, year: own }) => ({ code, name, year: own }))
    .sort((a, b) => b.year.localeCompare(a.year) || a.name.localeCompare(b.name));
  const members = rows.filter((row) => row.eu);
  const missingMembers = EU_MEMBERS.filter((code) => !members.some((row) => row.code === code)).map((code) => ({
    code,
    name: countryNames(lang)[code] ?? code,
  }));

  /**
   * Twee EU-landen met hetzelfde gepubliceerde gemiddelde en een zo verschillend mogelijke
   * mix, waarvan het ene meer alleenwonenden én meer huishoudens van zes of meer heeft, en het
   * andere meer huishoudens van twee en drie. Precies het voorbeeld dat het oude artikel
   * alleen als mogelijkheid kon noemen. Alleen EU-leden: het artikel gaat over de EU, en het
   * gemiddelde is afgerond op één decimaal, dus "hetzelfde" is hetzelfde gepubliceerde cijfer.
   */
  let pair = null;
  for (const a of members) {
    for (const b of members) {
      if (a.code >= b.code || a.avg === null || a.avg !== b.avg) continue;
      const [many, middle] = a.shares[0] > b.shares[0] ? [a, b] : [b, a];
      const pattern =
        many.shares[0] > middle.shares[0] &&
        many.shares[5] > middle.shares[5] &&
        middle.shares[1] > many.shares[1] &&
        middle.shares[2] > many.shares[2];
      if (!pattern) continue;
      const distance = many.shares.reduce((sum, value, i) => sum + Math.abs(value - middle.shares[i]), 0);
      if (!pair || distance > pair.distance) pair = { avg: a.avg, many, middle, distance };
    }
  }

  // Wie alleen woont: per persoon, uit ilc_lvps02.
  const [Y, O, P, R] = [younger, older, poor, rest].map(byCode);
  const aloneRows = currentCountries(alone)
    .map((country) => ({
      code: country.code,
      name: country.name,
      eu: isEuMember(country.code),
      total: country.total,
      younger: valueIn(Y.get(country.code), year),
      older: valueIn(O.get(country.code), year),
      poor: valueIn(P.get(country.code), year),
      rest: valueIn(R.get(country.code), year),
      provisional: (country.provisional ?? []).includes(year),
    }))
    .filter((row) => [row.younger, row.older, row.poor, row.rest].every((value) => value !== null))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  const euAlone = Object.fromEntries(
    [
      ['total', alone],
      ['younger', younger],
      ['older', older],
      ['poor', poor],
      ['rest', rest],
    ].map(([key, index]) => [key, valueIn(euAggregate(index), year)]),
  );
  if (Object.values(euAlone).some((value) => value === null)) {
    throw new Error(`householdMixFacts: een EU-cijfer voor alleenwonenden ontbreekt in ${year}.`);
  }

  const frozen = rows
    .map((row) => longestRun(sizes[0].countries.find((country) => country.code === row.code)))
    .filter((run) => run.years >= 6)
    .sort((a, b) => b.years - a.years || a.name.localeCompare(b.name));

  return {
    year,
    sizes: SIZES,
    rows,
    n: rows.length,
    members,
    euN: members.length,
    missing,
    missingMembers,
    eu,
    /** Per groep de landen waar die het vaakst voorkomt; landen met een gelijke stand staan in geen. */
    byMode: SIZES.map((_, i) => rows.filter((row) => row.mode === i && !row.tie)),
    ties: rows.filter((row) => row.tie),
    /** De grootste groep ligt minder dan één punt voor de tweede, op afgeronde cijfers. */
    close: rows.filter((row) => row.margin < 1).sort((a, b) => a.margin - b.margin),
    oneHigh: extreme(rows.map((row) => ({ ...row, one: row.shares[0] })), 'one', 'high'),
    oneLow: extreme(rows.map((row) => ({ ...row, one: row.shares[0] })), 'one', 'low'),
    /** Meer dan de helft van de huishoudens is één persoon. */
    majorityAlone: rows.filter((row) => row.shares[0] > 50),
    pair,
    alone: {
      rows: aloneRows,
      n: aloneRows.length,
      eu: euAlone,
      high: extreme(aloneRows, 'total', 'high'),
      low: extreme(aloneRows, 'total', 'low'),
      /** Meer mensen van 65 of ouder die alleen wonen dan mensen onder de 65, als aandeel van iedereen. */
      olderMore: aloneRows.filter((row) => row.older > row.younger),
      olderSame: aloneRows.filter((row) => row.older === row.younger),
      /** Onder de armoedegrens woont een groter deel alleen dan erboven. */
      poorMore: aloneRows.filter((row) => row.poor > row.rest),
      poorNotMore: aloneRows.filter((row) => !(row.poor > row.rest)),
      /** Meer dan de helft van de mensen onder de armoedegrens woont alleen. */
      poorMajority: aloneRows.filter((row) => row.poor > 50).sort((a, b) => b.poor - a.poor),
      poorHigh: extreme(aloneRows, 'poor', 'high'),
    },
    frozen,
    sources: [sourceOf(sizes[0]), sourceOf(alone)],
  };
}
