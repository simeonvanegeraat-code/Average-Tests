/**
 * Alles wat de pagina /working-life/ uitrekent, los van de taal waarin hij het
 * verwoordt.
 *
 * Zesde pagina in de vorm van 3 november 2026: één plek rekent, twee plekken
 * verwoorden. `src/lib/pages/leaving-home.js` legt uit waarom die scheiding er is.
 *
 * DRIE DODE VELDEN NIET MEEGENOMEN
 *
 * Het oude paginabestand stuurde `latestYear`, `eu` en een `year` per land mee in het
 * JSON-blok, en het script las geen van de drie. Ze staan hier niet.
 */
import { localise } from '../country-names.js';
import { localiseMetric } from '../metric-names.js';
import {
  currentCountries,
  formatAmount,
  formatValue,
  genderGap,
  headline,
  ranked,
  staleCountries,
  trend,
} from '../metric.js';
import { claim } from '../claim.js';
import { andList, inWords } from '../articles.js';
import { grammarOf } from '../grammar.js';
import baseMetric from '../metrics/working-life.js';
import rawIndex from '../../../data/working-life/index.json';

export function workingLifePage(lang) {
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
   * De alinea onder de tegels zei: "landen groeien niet naar één getal toe; het zijn de
   * achterblijvers die inhalen", met als bewijs dat geen land op zijn plek bleef. Dat bewijst
   * het niet. Hier staat wat het wel laat zien: de landen die het laagst begonnen, wonnen
   * gemiddeld meer dan de landen die het hoogst begonnen. Gelijke beginwaarden op de grens
   * gaan mee, zoals bij edge() in metric.js.
   */
  /** "In deze landen werken vrouwen langer dan mannen": een gelijke stand hoort daar niet bij. */
  claim((gender?.exceptions ?? []).every((c) => c.women > c.men), 'In these countries women are expected to spend longer in the labour market than men');

  let start = null;
  if (movement) {
    const bySince = [...movement.moved].sort((a, b) => a.series[movement.since] - b.series[movement.since]);
    const cut = (list, n) => list.filter((c, i) => i < n || c.series[movement.since] === list[n - 1].series[movement.since]);
    const low = cut(bySince, 5);
    const high = cut([...bySince].reverse(), 5);
    const mean = (list) => list.reduce((sum, c) => sum + c.change, 0) / list.length;
    start = { low: { count: inWords(low.length, lang), gain: amt(mean(low)) }, high: { count: inWords(high.length, lang), gain: amt(mean(high)) } };
    claim(mean(low) > mean(high), 'The countries that started with the shortest working lives gained the most');
    claim(movement.spreadNow < movement.spreadThen, 'The spread between the shortest and the longest working life narrowed');
    /** De kop boven de tegels: "bijna overal langer". */
    claim(movement.later.length >= 0.85 * movement.countries, 'Working lives got longer almost everywhere');
  }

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
    /** De landen waar vrouwen juist lánger werken dan mannen. */
    exceptions: gender?.exceptions ?? [],
    exceptionNames: andList((gender?.exceptions ?? []).map((c) => g.withArticle(c.name)), lang),
    start,
    /** De drie grootste stijgers, als lijst in de taal van de pagina. */
    largestGains: movement
      ? andList(movement.later.slice(0, 3).map((c) => `${g.withArticle(c.name)} (${amt(c.change, { sign: true })})`), lang)
      : null,
    clientJson,
  };
}
