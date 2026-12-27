/**
 * Alles wat de pagina /dwelling-size/ uitrekent, los van de taal waarin hij het
 * verwoordt.
 *
 * Zevende pagina in de vorm van 3 november 2026: één plek rekent, twee plekken
 * verwoorden. `src/lib/pages/leaving-home.js` legt uit waarom die scheiding er is.
 *
 * Deze pagina heeft iets dat geen andere heeft: de deling door de huishoudgrootte.
 * Vierkante meters per woning en per persoon geven een andere rangorde, en dat is het
 * antwoord op een vraag die een tabel met woninggroottes niet beantwoordt. De rekensom
 * staat in `src/lib/space-per-person.js`, met de beperking erbij: het is één gepubliceerd
 * gemiddelde gedeeld door een ander.
 */
import { localise } from '../country-names.js';
import { localiseMetric } from '../metric-names.js';
import { decimal, grouped, upTo } from '../format.js';
import { SQUARE_FEET } from '../units.js';
import {
  currentCountries,
  edge,
  formatAmount,
  formatValue,
  group,
  headline,
  ranked,
  staleCountries,
} from '../metric.js';
import { claim } from '../claim.js';
import { andList, inWords } from '../articles.js';
import { grammarOf } from '../grammar.js';
import { BIG_ECONOMIES } from '../eu.js';
import { spacePerPerson } from '../space-per-person.js';
import baseMetric from '../metrics/dwelling-size.js';
import baseHouseholdMetric from '../metrics/household-size.js';
import rawIndex from '../../../data/dwelling-size/index.json';
import rawHouseholdData from '../../../data/household-size/index.json';

export function dwellingSizePage(lang) {
  const index = localise(rawIndex, lang);
  const householdData = localise(rawHouseholdData, lang);
  const metric = { ...localiseMetric(baseMetric, lang), locale: lang };
  const householdMetric = { ...localiseMetric(baseHouseholdMetric, lang), locale: lang };

  const h = headline(index);
  const stale = staleCountries(index);
  const order = ranked(index);
  const current = currentCountries(index);
  const space = spacePerPerson(index, householdData);

  /** Opmaak in de taal van deze pagina: beide metrieken dragen hun locale. */
  const fmt = (value) => formatValue(value, metric);
  const amt = (value, options = {}) => formatAmount(value, metric, options);
  const people = (value) => formatAmount(value, householdMetric);
  const peopleValue = (value) => formatValue(value, householdMetric);

  const g = grammarOf(lang);
  const names = (list) => andList(list.map((country) => g.withArticle(country.name)), lang);

  /** De kop: de grootste woningen staan niet waar mensen per persoon de meeste ruimte hebben. */
  claim(!space || space.biggest.code !== space.mostSpace.code, 'The largest homes in Europe are not where people have the most room');
  /** "De spreiding wordt groter als je dit doet." */
  claim(!space || space.ratioPerson > space.ratioArea, 'The spread widens when you do this');

  /**
   * "Rijkdom verklaart hier minder dan je zou denken" stond boven deze alinea, terwijl het
   * kaartje over vermogen verderop terecht zegt dat grotere woningen met meer vermogen
   * samengaan (r = 0,71 over 20 landen). Wat de grote economieën wél laten zien: vijf van de
   * zes liggen binnen een paar vierkante meter van elkaar, en één ver daarboven.
   */
  const big = group(index, BIG_ECONOMIES);
  const cluster = big ? big.rows.slice(0, -1) : [];
  const apart = big ? big.last : null;
  const clusterSpread = cluster.length > 1 ? cluster[cluster.length - 1].total - cluster[0].total : null;
  claim(
    big !== null &&
      clusterSpread <= 0.1 * h.gap &&
      apart.total - cluster[cluster.length - 1].total >= 0.2 * h.gap,
    'Five of the big economies are within a few square metres of each other, and one is far above them',
  );

  /** De uitersten met gelijke waarden erbij; zie edge() in metric.js. */
  const small = edge(index, 5, 'low');
  const large = edge(index, 5, 'high');

  const clientJson = JSON.stringify({
    decimals: metric.decimals,
    unit: metric.unit,
    unitOne: metric.unitOne,
    /**
     * Een halve vierkante meter is geen verschil, een halve komma-eenheid wel. Deze
     * drempel hoort bij de metriek en niet bij het onderdeel dat de zin zet: zie
     * `src/lib/metrics/dwelling-size.js`.
     */
    exactWithin: metric.exactWithin,
    locale: lang,
    words: metric.words,
    countries: current.map(({ code, name, total }) => ({ code, name, total })),
  }).replace(/</g, '\\u003c');

  /** Vierkante voet, voor wie daarin denkt: in de antwoordzin en als kolom in de Engelse tabel. */
  const toSquareFeet = (m2) => grouped(Math.round(m2 * SQUARE_FEET), { locale: lang });

  return {
    index,
    householdData,
    metric,
    householdMetric,
    h,
    stale,
    space,
    /**
     * De twee verhoudingen komen als getal uit space-per-person.js en gingen zo de
     * pagina in, dus met een punt — ook op /nl/. upTo() laat nullen achteraan weg, want
     * er stond "2.7" en niet "2.70".
     */
    ratioArea: space ? upTo(space.ratioArea, 2, { locale: lang }) : null,
    ratioPerson: space ? upTo(space.ratioPerson, 2, { locale: lang }) : null,
    fmt,
    amt,
    people,
    peopleValue,
    euValue: h.eu ? fmt(h.eu.total) : fmt(order[Math.floor(order.length / 2)].total),
    /** "average house size in square feet" is een eigen zoekvraag; daarom staat het in de antwoordzin. */
    toSquareFeet,
    squareFeet: h.eu ? toSquareFeet(h.eu.total) : null,
    ratio: decimal(h.latest.total / h.earliest.total, 2, { locale: lang }),
    small: { count: inWords(small.length, lang), names: names(small) },
    large: { count: inWords(large.length, lang), names: names(large) },
    cluster: {
      count: inWords(cluster.length, lang),
      spread: clusterSpread === null ? null : amt(clusterSpread),
      list: andList(cluster.map((country) => `${g.withArticle(country.name)} ${fmt(country.total)}`), lang),
      apart,
    },
    /** De landen die het meest van plaats veranderen zodra je door de huishoudgrootte deelt. */
    movers: space
      ? [...space.byArea]
          .sort((a, b) => Math.abs(b.areaRank - b.personRank) - Math.abs(a.areaRank - a.personRank))
          .slice(0, 3)
      : [],
    clientJson,
  };
}
