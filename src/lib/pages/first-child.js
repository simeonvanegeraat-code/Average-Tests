/**
 * Alles wat de pagina /first-child/ uitrekent, los van de taal waarin hij het verwoordt.
 *
 * Derde pagina in de vorm van 3 november 2026: één plek rekent, twee plekken verwoorden.
 * `src/lib/pages/leaving-home.js` legt uit waarom die scheiding er is en wat hij kost.
 */
import { localise } from '../country-names.js';
import { localiseMetric } from '../metric-names.js';
import { currentCountries, edge, formatAmount, formatValue, group, headline, ranked, staleCountries, trend } from '../metric.js';
import { claim } from '../claim.js';
import { andList, inWords } from '../articles.js';
import { grammarOf } from '../grammar.js';
import { BIG_ECONOMIES } from '../eu.js';
import baseMetric from '../metrics/first-child.js';
import rawIndex from '../../../data/first-child/index.json';
import leavingHomeData from '../../../data/leaving-home/index.json';
import pensionAgeData from '../../../data/pension-age/index.json';

/** De zes grote economieën die de alinea over het patroon noemt. */

export function firstChildPage(lang) {
  const index = localise(rawIndex, lang);
  const metric = { ...localiseMetric(baseMetric, lang), locale: lang };

  const h = headline(index);
  const movement = trend(index);
  const stale = staleCountries(index);
  const order = ranked(index);
  const current = currentCountries(index);

  /** Opmaak in de taal van deze pagina: `metric` draagt zijn locale. */
  const fmt = (value) => formatValue(value, metric);
  const amt = (value, options = {}) => formatAmount(value, metric, options);

  /**
   * De kop zei "Europa is het hierover meer eens dan over wat dan ook op deze site", en de
   * vergelijking eronder dat thuis wonen "meer dan twee keer zo breed" spreidt. Het eerste
   * hangt af van de maat (de pensioenleeftijd ligt in verhouding dichter bij elkaar), het
   * tweede was onwaar: 10,2 tegen 5,5 jaar is 1,85 keer. Wat wel klopt, in jaren: van de
   * drie leeftijden op de site verschillen de landen hierover het minst.
   */
  const leaving = headline(leavingHomeData);
  const pension = headline(pensionAgeData);
  claim(h.gap < leaving.gap && h.gap < pension.gap, 'Countries differ less on this age than on when people leave home or start a pension');

  /** Hier stond dat de grote economieën "dicht bij elkaar" lagen; ze beslaan 58% van de lijst. */
  const big = group(index, BIG_ECONOMIES);
  claim(big !== null && big.share >= 0.5, 'The big economies are spread across the list');

  /** De uitersten met gelijke waarden erbij; zie edge() in metric.js. */
  const g = grammarOf(lang);
  const names = (list) => andList(list.map((country) => g.withArticle(country.name)), lang);
  const youngest = edge(index, 5, 'low');
  const oldest = edge(index, 5, 'high');

  /**
   * Hoeveel landen een breuk dragen in het laatste breukjaar. De methodetekst zei dat er
   * daarom "geen vergelijking met het verleden" op de pagina stond, terwijl de korte
   * antwoorden het laatste jaar wel met het jaar ervoor vergelijken, zonder die landen.
   */
  const broken = current.filter((country) => country.breaks.includes(index.lastBreak));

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
    movement,
    stale,
    fmt,
    amt,
    euValue: h.eu ? fmt(h.eu.total) : fmt(order[Math.floor(order.length / 2)].total),
    bigOnes: andList(big.rows.map((country) => `${country.name} ${fmt(country.total)}`), lang),
    /** De afstand tussen het vroegste en het laatste land bij de twee andere leeftijden op de site. */
    youngest: { count: inWords(youngest.length, lang), names: names(youngest) },
    oldest: { count: inWords(oldest.length, lang), names: names(oldest) },
    broken: { count: broken.length, names: names(broken) },
    leavingGap: amt(leaving.gap),
    pensionGap: amt(pension.gap),
    clientJson,
  };
}
