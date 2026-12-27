/**
 * Alles wat de pagina /healthy-years/ uitrekent, los van de taal waarin hij het
 * verwoordt.
 *
 * Vierde pagina in de vorm van 3 november 2026: één plek rekent, twee plekken
 * verwoorden. `src/lib/pages/leaving-home.js` legt uit waarom die scheiding er is.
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
import { BIG_ECONOMIES } from '../eu.js';
import baseMetric from '../metrics/healthy-years.js';
import rawIndex from '../../../data/healthy-years/index.json';

export function healthyYearsPage(lang) {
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
   * Tot 20 december 2026 stond op deze pagina dat vrouwen "bij levensverwachting overal in
   * Europa voorlopen, vaak jaren", en dat "een paar van de rijkste landen onder een paar van
   * de armste" staan. De site heeft geen levensverwachting en geen inkomen per hoofd in de
   * repo, dus die zinnen zijn eruit. Wat er nu staat, komt uit deze dataset.
   *
   * De tegel noemde `gender.widest` "het grootste verschil tussen mannen en vrouwen". Dat is
   * het grootste verschil in het voordeel van mannen (Noorwegen, 4,7 jaar). In Litouwen ligt
   * het cijfer voor vrouwen 5,4 jaar hoger. Hier staan dus beide richtingen, en de grootste
   * van de twee voorop.
   */
  const gapOf = (country) => country.men - country.women;
  const forWomen = gender?.widestOther ?? null;
  const forMen = gender && gapOf(gender.widest) > 0 ? gender.widest : null;
  const sides = [
    forWomen && { country: forWomen, gap: -gapOf(forWomen), side: 'women' },
    forMen && { country: forMen, gap: gapOf(forMen), side: 'men' },
  ]
    .filter(Boolean)
    .sort((a, b) => b.gap - a.gap);
  claim(sides.length === 2 && gender.womenAbove.length > gender.womenLower, 'Women expect more healthy years in most countries, men in the rest');

  /** De kop: waar je geboren wordt maakt hier meer uit dan of je een man of een vrouw bent. */
  claim(h.gap > 2 * sides[0].gap, 'Where you are born makes a bigger difference here than whether you are a man or a woman');

  /** Hier stond dat de grote economieën "uitkomen op" hun cijfer; ze beslaan 67% van de lijst. */
  const big = group(index, BIG_ECONOMIES);
  claim(big !== null && big.share >= 0.5, 'The big economies are spread across the list');
  const fewest = edge(index, 5, 'low');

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
    fmt,
    amt,
    euValue: h.eu ? fmt(h.eu.total) : fmt(order[Math.floor(order.length / 2)].total),
    bigOnes: andList(big.rows.map((country) => `${g.withArticle(country.name)} ${fmt(country.total)}`), lang),
    /** Het grootste verschil tussen mannen en vrouwen, en het grootste de andere kant op. */
    widest: sides[0],
    otherWay: sides[1],
    womenMore: gender.womenAbove.length,
    menMore: gender.womenLower,
    fewest: { count: inWords(fewest.length, lang), names: names(fewest) },
    clientJson,
  };
}
