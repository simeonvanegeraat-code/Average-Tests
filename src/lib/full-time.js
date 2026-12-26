/**
 * De voltijdweek tegen de werkweek van iedereen (5 december 2026).
 *
 * Voor het artikel /notes/working-week-usual-actual-hours/ en de deeltijdvraag op
 * /working-hours/. De werkweek op die pagina is een gemiddelde over voltijd- én
 * deeltijdwerkers. Dat het artikel er vroeger bij zei "the data on this site does not split
 * them, so this note does not say which it is", was waar; sinds vandaag haalt de pijplijn
 * dezelfde dataset ook voor alleen voltijd en alleen deeltijd op, plus het gepubliceerde
 * aandeel deeltijdwerkers (scripts/metrics.mjs, data/sources.md).
 *
 * Wat vastligt, en waarom:
 *
 * 1. **Eén jaar voor alle vier** (les 4). Ze komen uit dezelfde enquête en dezelfde uitgave,
 *    dus het laatste jaar is hetzelfde. Wijkt er één af, dan valt de build om in plaats van
 *    stil 2025 naast 2026 te zetten.
 * 2. **Alleen landen met alle vier de cijfers in dat jaar.** Wie er een mist valt erbuiten, en
 *    het artikel noemt dat land.
 * 3. **Het aandeel deeltijd is Eurostats eigen cijfer**, niet teruggerekend uit de uren:
 *    dat zou een eigen schatting zijn, en wie geen antwoord gaf op voltijd of deeltijd zit
 *    wel in het totaal en in geen van beide.
 * 4. **Wat "deeltijd" is, verschilt per land.** Meestal zegt de werkende het zelf; in
 *    Nederland en IJsland is het een grens van 35 uur. `PART_TIME_RULE` hieronder houdt die
 *    getallen bij hun bron, zodat het artikel ze niet met de hand hoeft te typen.
 * 5. **De samenhang staat niet op de pagina** (zie de kop van related.js), maar het artikel
 *    controleert er zijn zinnen mee.
 *
 * Alleen op de server: dit leest vijf databestanden.
 */
import { euAggregate, currentCountries } from './metric.js';
import { localise } from './country-names.js';
import { isEuMember } from './eu.js';
import { DEFAULT_LOCALE } from './locales.js';
import { pearson, spearman } from './pairs.js';

import allData from '../../data/working-hours/index.json';
import fullData from '../../data/working-hours-fulltime/index.json';
import partData from '../../data/working-hours-parttime/index.json';
import shareData from '../../data/part-time-share/index.json';
import actualData from '../../data/working-hours-actual/index.json';

/**
 * Hoe Eurostat voltijd van deeltijd scheidt. Geen data maar definitie, gelezen op
 * 5 december 2026 in Statistics Explained, "Actual and usual hours of work" (data uit mei
 * 2026): "Full-time and part-time work distinction is usually based on respondents'
 * spontaneous responses, except in the Netherlands and Iceland, where a 35-hour limit is
 * applied, Sweden where a limit is applied to the self-employed, and Norway where those
 * working between 32 and 36 hours are asked whether they have a full- or part-time position."
 */
export const PART_TIME_RULE = {
  source: 'https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Actual_and_usual_hours_of_work',
  threshold: { hours: 35, countries: ['NL', 'IS'] },
  asked: { from: 32, to: 36, countries: ['NO'] },
  selfEmployedLimit: ['SE'],
};

const round1 = (value) => Math.round(value * 10) / 10;
const mean = (rows, key) => rows.reduce((sum, row) => sum + row[key], 0) / rows.length;

/** Eén uiteinde, met gelijke waarden erbij: Bulgarije en Roemenië staan allebei op 0,2. */
function extreme(rows, key, side) {
  const sorted = [...rows].sort((a, b) => (side === 'high' ? b[key] - a[key] : a[key] - b[key]));
  const value = sorted[0]?.[key];
  return { value, lead: sorted.filter((row) => row[key] === value), sorted };
}

/** Van laag naar hoog op één veld, en de afstand ertussen. */
function spread(rows, key) {
  const low = extreme(rows, key, 'low');
  const high = extreme(rows, key, 'high');
  return { low, high, range: round1(high.value - low.value) };
}

/**
 * De derden op het aandeel deeltijd: hoeveel lager het gemiddelde ligt dan de voltijdweek
 * waar deeltijd het meest en het minst voorkomt. Gemiddelden van landen, elk land telt één
 * keer, zoals overal op de site.
 */
function thirds(rows) {
  const sorted = [...rows].sort((a, b) => a.share - b.share);
  const size = Math.floor(sorted.length / 3);
  const low = sorted.slice(0, size);
  const high = sorted.slice(-size);
  return {
    size,
    low,
    high,
    lowShare: mean(low, 'share'),
    highShare: mean(high, 'share'),
    lowGap: mean(low, 'gap'),
    highGap: mean(high, 'gap'),
  };
}

const sourceOf = (index) => ({
  publisher: index.source?.publisher ?? 'Eurostat',
  dataset: index.source?.dataset ?? '',
  updated: String(index.source?.eurostatUpdated ?? '').slice(0, 10),
});

/**
 * Alles wat het artikel en de vraag nodig hebben, met landnamen in de taal van de pagina.
 *
 * Per land: `all` (iedereen), `full`, `part` (uren), `share` (% deeltijd), de voltijduren en
 * het aandeel per geslacht, en `gap`: hoeveel uur het gemiddelde onder de voltijdweek ligt.
 */
export function fullTimeFacts(lang = DEFAULT_LOCALE) {
  const [all, full, part, share] = [allData, fullData, partData, shareData].map((data) => localise(data, lang));
  const year = all.latestYear;
  for (const index of [full, part, share]) {
    if (index.latestYear !== year) {
      throw new Error(
        `fullTimeFacts: ${index.source?.dataset} staat op ${index.latestYear}, de werkweek op ${year}. ` +
          'Eén jaar voor alle vier (les 4); kijk het artikel na voordat het weer bouwt.',
      );
    }
  }

  const at = (index) => new Map(currentCountries(index).map((country) => [country.code, country]));
  const F = at(full);
  const P = at(part);
  const S = at(share);
  const complete = (country) => F.has(country.code) && P.has(country.code) && S.has(country.code);

  const rows = currentCountries(all)
    .filter(complete)
    .map((country) => {
      const f = F.get(country.code);
      const s = S.get(country.code);
      return {
        code: country.code,
        name: country.name,
        eu: isEuMember(country.code),
        all: country.total,
        full: f.total,
        part: P.get(country.code).total,
        share: s.total,
        fullMen: f.men,
        fullWomen: f.women,
        shareMen: s.men,
        shareWomen: s.women,
        gap: round1(f.total - country.total),
      };
    });

  /** Wie er niet in staat: een land zonder alle vier, of met een ouder jaar. */
  const incomplete = currentCountries(all).filter((country) => !complete(country)).map(({ code, name }) => ({ code, name }));
  const behind = all.countries.filter((country) => country.year !== year).map(({ code, name, year: y }) => ({ code, name, year: y }));

  const A = euAggregate(all);
  const FA = euAggregate(full);
  const PA = euAggregate(part);
  const SA = euAggregate(share);
  const eu = {
    all: A?.total ?? null,
    full: FA?.total ?? null,
    part: PA?.total ?? null,
    share: SA?.total ?? null,
    fullMen: FA?.men ?? null,
    fullWomen: FA?.women ?? null,
    shareMen: SA?.men ?? null,
    shareWomen: SA?.women ?? null,
  };
  if (Object.values(eu).some((value) => typeof value !== 'number')) {
    throw new Error(`fullTimeFacts: een EU-cijfer ontbreekt voor ${year}; het artikel leunt op alle acht.`);
  }

  const members = rows.filter((row) => row.eu);
  const correlation = (set) => {
    const points = set.map((row) => ({ x: row.share, y: row.gap }));
    return { r: pearson(points), rho: spearman(points) };
  };

  return {
    year,
    rows,
    n: rows.length,
    members,
    euN: members.length,
    incomplete,
    behind,
    eu,
    /** De spreiding binnen de EU, en over alle landen. */
    allSpread: spread(members, 'all'),
    fullSpread: spread(members, 'full'),
    allSpreadEurope: spread(rows, 'all'),
    fullSpreadEurope: spread(rows, 'full'),
    share: { members: spread(members, 'share'), europe: spread(rows, 'share') },
    gap: spread(members, 'gap'),
    thirds: thirds(members),
    checks: { europe: correlation(rows), members: correlation(members) },
    /** Landen met een langere voltijdweek én een kortere werkweek dan de EU. */
    longFullShortAll: rows.filter((row) => row.full > eu.full && row.all < eu.all).sort((a, b) => a.all - b.all),
    women: {
      moreOften: rows.filter((row) => row.shareWomen > row.shareMen),
      lessOften: rows.filter((row) => row.shareWomen < row.shareMen),
      fullShorter: rows.filter((row) => row.fullWomen < row.fullMen),
      mostOften: extreme(rows, 'shareWomen', 'high'),
    },
    lastBreak: all.lastBreak ?? null,
    brokenAtLast: all.lastBreak ? currentCountries(all).filter((country) => country.breaks?.includes(all.lastBreak)).length : 0,
    sources: [sourceOf(all), sourceOf(share)],
  };
}

/**
 * De tweede tabel op /working-hours/ (26 december 2026): per land de voltijdweek, de
 * deeltijdweek, het aandeel deeltijders en de uren die mensen echt hebben gewerkt.
 *
 * Die laatste is `lfsa_ewhais`, de zusterreeks van de werkweek. Het is het cijfer uit
 * Eurostats jaarlijkse nieuwsbericht (35,9 uur over 2025, bericht van 27 mei 2026), dus wie
 * elders "36 uur" las, vindt het hier terug naast de gebruikelijke week. Eurostats definitie:
 * alle uren die in de week van de enquête in de hoofdbaan zijn gewerkt, overuren meegerekend,
 * ziekte en vakantie niet.
 *
 * Twee maten, dus twee kolommen; het verschil ertussen staat alleen voor de EU in een zin.
 */
export function weekFacts(lang = DEFAULT_LOCALE) {
  const f = fullTimeFacts(lang);
  const index = localise(actualData, lang);
  if (index.latestYear !== f.year) {
    throw new Error(`weekFacts: de gewerkte uren staan op ${index.latestYear}, de werkweek op ${f.year}. Eén jaar voor de hele tabel (les 4).`);
  }
  const actual = new Map(currentCountries(index).map((country) => [country.code, country.total]));
  const euActual = euAggregate(index)?.total;
  if (typeof euActual !== 'number') throw new Error('weekFacts: geen EU-cijfer voor de gewerkte uren.');

  const rows = f.rows
    .map((row) => ({ ...row, actual: actual.get(row.code) ?? null }))
    .sort((a, b) => a.full - b.full || a.name.localeCompare(b.name, lang));

  /**
   * Wie de kortste gemiddelde week van alle landen heeft, en waar binnen de EU het vaakst in
   * deeltijd wordt gewerkt. Over heel Europa is dat laatste een ander land: Zwitserland.
   */
  const shortest = extreme(rows, 'all', 'low').lead;
  const mostPart = extreme(rows.filter((row) => row.eu), 'share', 'high').lead;

  /** Hoeveel uur de gewerkte week onder de gebruikelijke ligt. In één land was hij juist langer. */
  const less = rows.filter((row) => row.actual !== null).map((row) => ({ ...row, less: round1(row.all - row.actual) }));

  return {
    year: f.year,
    n: rows.length,
    rows,
    less: { n: less.length, lower: less.filter((row) => row.less > 0).length, widest: extreme(less, 'less', 'high') },
    eu: { ...f.eu, actual: euActual },
    shortest: shortest.length === 1 ? shortest[0] : null,
    mostPartInEu: shortest.length === 1 && mostPart.length === 1 && shortest[0].code === mostPart[0].code,
    datasets: [allData, shareData, actualData].map((data) => data.source.dataset),
    sources: [...f.sources, sourceOf(actualData)],
    ruleNames: PART_TIME_RULE.threshold.countries.map((code) => rows.find((row) => row.code === code)?.name).filter(Boolean),
  };
}
