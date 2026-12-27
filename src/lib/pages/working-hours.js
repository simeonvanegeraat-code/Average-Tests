/**
 * Alles wat de pagina /working-hours/ uitrekent, los van de taal waarin hij het
 * verwoordt.
 *
 * Vijfde pagina in de vorm van 3 november 2026: één plek rekent, twee plekken
 * verwoorden. `src/lib/pages/leaving-home.js` legt uit waarom die scheiding er is.
 *
 * DRIE DODE BEREKENINGEN NIET MEEGENOMEN
 *
 * Het oude paginabestand rekende `ratio` (de langste week gedeeld door de kortste) en
 * `small5` / `large5` (de vijf uitersten aan elke kant) uit, en gebruikte geen van de
 * drie in de body. De import van `decimal` hing er alleen voor. Ze staan hier niet; wie
 * ze ooit nodig heeft rekent ze terug uit `order`.
 */
import { localise } from '../country-names.js';
import { localiseMetric } from '../metric-names.js';
import {
  currentCountries,
  edge,
  formatAmount,
  formatValue,
  genderGap,
  group,
  headline,
  ranked,
  staleCountries,
  trend,
} from '../metric.js';
import { claim } from '../claim.js';
import { andList, inWords } from '../articles.js';
import { grammarOf } from '../grammar.js';
import { pearson } from '../pairs.js';
import { BIG_ECONOMIES, SOUTH_EAST } from '../eu.js';
import { weekFacts } from '../full-time.js';
import baseMetric from '../metrics/working-hours.js';
import rawIndex from '../../../data/working-hours/index.json';
import householdData from '../../../data/household-size/index.json';
import leavingHomeData from '../../../data/leaving-home/index.json';
import workingLifeData from '../../../data/working-life/index.json';
import pensionAgeData from '../../../data/pension-age/index.json';
import healthyYearsData from '../../../data/healthy-years/index.json';
import unemploymentData from '../../../data/unemployment/index.json';

/**
 * De andere kaarten op de site die mannen en vrouwen apart laten zien. De pagina zegt dat
 * elk daarvan minstens één land heeft waar het andersom gaat; dat wordt hier nageteld.
 */
const OTHER_MAPS = {
  'leaving-home': leavingHomeData,
  'working-life': workingLifeData,
  'pension-age': pensionAgeData,
  'healthy-years': healthyYearsData,
  unemployment: unemploymentData,
};

/**
 * Per kaart de landen die tegen de meerderheid in gaan, of waar mannen en vrouwen gelijk
 * staan. Bij gezonde jaren is de meerderheid "vrouwen meer", bij thuis wonen "vrouwen
 * eerder": de richting komt uit de telling, niet uit wat we verwachten.
 */
function againstTheGrain(index) {
  const g = genderGap(index);
  if (!g) return null;
  const womenHigher = g.womenAbove.length > g.womenLower;
  const exceptions = currentCountries(index).filter(
    (c) => c.men !== null && c.women !== null && (womenHigher ? c.women <= c.men : c.men <= c.women),
  );
  return { of: g.of, exceptions };
}

export function workingHoursPage(lang) {
  const index = localise(rawIndex, lang);
  const metric = { ...localiseMetric(baseMetric, lang), locale: lang };

  const h = headline(index);
  const gender = genderGap(index);
  const movement = trend(index);
  const stale = staleCountries(index);
  const order = ranked(index);
  const current = currentCountries(index);

  /** Opmaak in de taal van deze pagina: `metric` draagt zijn locale. */
  const fmt = (value) => formatValue(value, metric);
  const amt = (value, options = {}) => formatAmount(value, metric, options);
  const g = grammarOf(lang);

  /**
   * De kop zegt "in elk gemeten land", en de tabel dat het verschil in elke rij positief is.
   * Tot 20 december 2026 controleerde niets dat. Het klopt (35 van de 35), en zo blijft het
   * bewaakt.
   */
  claim(gender !== null && gender.womenLower === gender.of, 'In every country measured, women work fewer paid hours than men');

  /**
   * "Geen ander cijfer op deze site loopt overal dezelfde kant op" stond hier, en dat was
   * onwaar: de voltijdweek doet het ook, en het rijkste vijfde woont in elk land groter. Wat
   * wel klopt gaat over de kaarten met mannen en vrouwen, en dat telt deze functie na.
   */
  const others = Object.entries(OTHER_MAPS)
    .map(([key, data]) => ({ key, ...againstTheGrain(localise(data, lang)) }))
    .filter((row) => row.of);
  claim(others.every((row) => row.exceptions.length > 0), 'On every other map that splits men and women, at least one country goes the other way');
  const closest = [...others].sort((a, b) => a.exceptions.length - b.exceptions.length)[0];

  /** De kortste week, en hoeveel het volgende land erboven zit. Bij een gelijke stand klopt "the shortest" niet meer. */
  claim(order.length > 1 && order[1].total > order[0].total, 'the shortest week in Europe');

  /** "De vijf langste weken liggen allemaal in Zuidoost-Europa", met gelijke waarden erbij. */
  const longest = edge(index, 5, 'high');
  claim(longest.every((c) => SOUTH_EAST.includes(c.code)), 'The longest weeks are all in south-eastern Europe');

  /**
   * Hier stond dat de lijn door de werkweek "dezelfde is als die door huishoudgrootte, maar
   * andersom". Ze lopen dezelfde kant op: r = 0,62 over 30 landen op 20 december 2026.
   */
  const households = localise(householdData, lang);
  const sizeOf = new Map(currentCountries(households).map((c) => [c.code, c.total]));
  const together = pearson(current.filter((c) => sizeOf.has(c.code)).map((c) => ({ x: c.total, y: sizeOf.get(c.code) })));
  claim(together !== null && together >= 0.4, 'Where the week is longer, households tend to be larger as well');

  /** Hier stond dat de grote economieën "dicht bij elkaar" zaten; ze beslaan 64% van de lijst. */
  const big = group(index, BIG_ECONOMIES);
  claim(big !== null && big.share >= 0.5, 'The big economies are spread across the list');

  /**
   * Bij de tweede tabel: waar de gemiddelde week uit bestaat, en waarom Eurostat in het
   * nieuws een ander getal noemt dan deze pagina (zie weekFacts() in src/lib/full-time.js).
   */
  const w = weekFacts(lang);
  claim(w.mostPartInEu, '… has the shortest average week and the most part-time workers in the EU');
  const below = Math.round((w.eu.full - w.shortest.full) * 10) / 10;
  claim(below > 0 && below < 2, 'A full-time week there is … fewer than in the EU');
  claim(w.eu.actual < w.eu.all, 'the hours people actually worked: … fewer than usual');
  const week = {
    n: w.n,
    full: fmt(w.eu.full),
    part: fmt(w.eu.part),
    share: fmt(w.eu.share),
    actual: fmt(w.eu.actual),
    fewer: amt(Math.round((w.eu.all - w.eu.actual) * 10) / 10),
    shortest: g.withArticle(w.shortest.name, { capitalise: true }),
    shortestShare: fmt(w.shortest.share),
    shortestFull: fmt(w.shortest.full),
    below: amt(below),
  };

  const clientJson = JSON.stringify({
    decimals: metric.decimals,
    unit: metric.unit,
    unitOne: metric.unitOne,
    locale: lang,
    words: metric.words,
    countries: current.map(({ code, name, total }) => ({ code, name, total })),
  }).replace(/</g, '\u003c');

  return {
    index,
    metric,
    h,
    gender,
    movement,
    stale,
    fmt,
    amt,
    euValue: h.eu ? fmt(h.eu.total) : fmt(order[Math.floor(order.length / 2)].total),
    bigOnes: andList(big.rows.map((country) => `${g.withArticle(country.name)} ${fmt(country.total)}`), lang),
    /** De kaart die het dichtst bij "overal dezelfde kant op" komt, met de landen die afwijken. */
    closest: { key: closest.key, names: andList(closest.exceptions.map((c) => g.withArticle(c.name)), lang), count: closest.exceptions.length },
    /** Het land na de kortste week, en het verschil. */
    runnerUp: order[1],
    shortestLead: amt(order[1].total - order[0].total),
    longest: { count: inWords(longest.length, lang), names: andList(longest.map((c) => g.withArticle(c.name)), lang) },
    week,
    clientJson,
  };
}
