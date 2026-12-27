/**
 * Alles wat de pagina /household-size/ uitrekent, los van de taal waarin hij het
 * verwoordt.
 *
 * Tweede pagina in de vorm van 3 november 2026: één plek rekent, twee plekken
 * verwoorden. `src/lib/pages/leaving-home.js` legt uit waarom die scheiding er is en wat
 * hij kost.
 *
 * Wat hier dus níét staat: een zin, een kop, een titel. Die horen in de paginabestanden,
 * want dat is precies wat per taal verschilt.
 */
import { localise } from '../country-names.js';
import { localiseMetric } from '../metric-names.js';
import { decimal } from '../format.js';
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
import { BALTIC, BIG_ECONOMIES, NORDIC } from '../eu.js';
import baseMetric from '../metrics/household-size.js';
import rawIndex from '../../../data/household-size/index.json';

export function householdSizePage(lang) {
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
  const names = (list) => andList(list.map((country) => g.withArticle(country.name)), lang);

  /**
   * De uitersten met gelijke waarden erbij. Er stond "de vijf kleinste", en Noorwegen stond
   * daar niet bij terwijl het met Duitsland en Zweden op 2,0 stond.
   */
  const small = edge(index, 5, 'low');
  const large = edge(index, 5, 'high');

  /**
   * "Huishoudens krimpen naar het noorden en westen" stond hier, met Ierland in de top vijf
   * van de grootste. Wat de data wel zegt: de kleinste huishoudens zijn Noords of Baltisch.
   */
  const north = small.filter((country) => NORDIC.includes(country.code) || BALTIC.includes(country.code));
  const notNorth = small.filter((country) => !north.includes(country));
  claim(north.length * 2 > small.length, 'The north lives in the smallest households');

  /** Hier stond dat de grote economieën "dicht bij elkaar in het midden" zaten; ze beslaan 62% van de lijst. */
  const big = group(index, BIG_ECONOMIES);
  claim(big !== null && big.share >= 0.5, 'The big economies are spread across the list');

  const clientJson = JSON.stringify({
    decimals: metric.decimals,
    unit: metric.unit,
    unitOne: metric.unitOne,
    locale: lang,
    words: metric.words,
    countries: current.map(({ code, name, total }) => ({ code, name, total })),
  }).replace(/</g, '\\u003c');

  return {
    index,
    metric,
    h,
    gender,
    movement,
    stale,
    order,
    current,
    fmt,
    amt,
    euValue: h.eu ? fmt(h.eu.total) : fmt(order[Math.floor(order.length / 2)].total),
    ratio: decimal(h.latest.total / h.earliest.total, 2, { locale: lang }),
    small: { count: inWords(small.length, lang), names: names(small) },
    large: { count: inWords(large.length, lang), names: names(large) },
    /** Voor de zin over het noorden: alle kleinste landen, of zoveel van zoveel en de rest bij naam. */
    north: {
      all: notNorth.length === 0,
      count: inWords(north.length, lang),
      of: inWords(small.length, lang),
      others: names(notNorth),
      single: notNorth.length === 1,
    },
    bigOnes: andList(big.rows.map((country) => `${g.withArticle(country.name)} ${fmt(country.total)}`), lang),
    clientJson,
  };
}
