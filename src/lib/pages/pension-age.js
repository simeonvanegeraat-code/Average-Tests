/**
 * Alles wat de pagina /pension-age/ uitrekent, los van de taal waarin hij het verwoordt.
 *
 * Achtste pagina in de vorm van 3 november 2026, met twee uitgevers en twee maten:
 *
 *   kop     Eurostat `lfso_23pens03` — de leeftijd waarop mensen een ouderdomspensioen
 *           zijn gaan ontvangen
 *   onder   de OECD — de leeftijd waarop mensen de arbeidsmarkt verlaten
 *
 * Twee vragen, geen twee metingen van hetzelfde. De pagina zegt dat uitdrukkelijk en
 * trekt ze niet van elkaar af; zie `src/lib/exit-age.js`. Wat de wet zegt staat op
 * /retirement-age/ (src/lib/pages/retirement-age.js).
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
} from '../metric.js';
import { citation, exitAge, exitAgeRows } from '../exit-age.js';
import { claim } from '../claim.js';
import { andList, inWords } from '../articles.js';
import { grammarOf } from '../grammar.js';
import { BIG_ECONOMIES } from '../eu.js';
import baseMetric from '../metrics/pension-age.js';
import rawIndex from '../../../data/pension-age/index.json';
import rawExitIndex from '../../../data/exit-age/index.json';


export function pensionAgePage(lang) {
  const index = localise(rawIndex, lang);
  const exitIndex = localise(rawExitIndex, lang);
  const metric = { ...localiseMetric(baseMetric, lang), locale: lang };

  const h = headline(index);
  const gender = genderGap(index);
  const stale = staleCountries(index);
  const order = ranked(index);
  const current = currentCountries(index);
  const exit = exitAge(exitIndex);
  const exitRows = exitAgeRows(exitIndex);
  const cite = citation(exitIndex);

  /** Opmaak in de taal van deze pagina: `metric` draagt zijn locale. */
  const fmt = (value) => formatValue(value, metric);
  const amt = (value, options = {}) => formatAmount(value, metric, options);

  const names = (list) => list.map((country) => country.name).join(', ');
  const g = grammarOf(lang);
  const list = (rows) => andList(rows.map((country) => g.withArticle(country.name)), lang);

  /**
   * De uitersten met gelijke waarden erbij. "De vijf vroegste" noemde Polen en niet
   * Slowakije, terwijl die allebei op 60,0 staan.
   */
  const early = edge(index, 5, 'low');
  const late = edge(index, 5, 'high');

  /** Hier stond dat de grote economieën "dicht bij elkaar in het midden" zaten; ze lopen van de 5e tot de 29e plaats. */
  const big = group(index, BIG_ECONOMIES);
  claim(big !== null && big.share >= 0.5, 'The big economies are spread across the list');

  /** "Vrouwen begonnen later dan mannen in ...": een gelijke stand hoort daar niet bij. */
  claim((gender?.exceptions ?? []).every((c) => c.women > c.men), 'Women started later than men in these countries');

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
    exitIndex,
    metric,
    h,
    gender,
    stale,
    exit,
    exitRows,
    cite,
    fmt,
    amt,
    names,
    euValue: h.eu ? fmt(h.eu.total) : fmt(order[Math.floor(order.length / 2)].total),
    early: { count: inWords(early.length, lang), names: list(early) },
    late: { count: inWords(late.length, lang), names: list(late) },
    bigOnes: andList(big.rows.map((country) => `${g.withArticle(country.name)} ${fmt(country.total)}`), lang),
    /**
     * De landen waar vrouwen juist láter begonnen dan mannen: de helft van het verhaal
     * die niemand verwacht.
     */
    womenLater: gender ? [...gender.exceptions].sort((a, b) => a.men - a.women - (b.men - b.women)) : [],
    clientJson,
  };
}
