/**
 * Twee metrieken naast elkaar, over dezelfde landen in hetzelfde jaar (5 december 2026).
 *
 * Voor de artikelen die twee datasets combineren. Het eerste: werkweek tegen werkzaam
 * leven. Dat paar koos zichzelf, net als de buren in src/lib/related.js: over alle
 * metrieken is het een van de sterkste verbanden tussen landen, en het gaat tegen wat
 * je zou verwachten (wie korter werkt per week, werkt niet minder jaren).
 *
 * Wat vastligt, en waarom:
 *
 * 1. **Eén jaar voor beide.** Het laatste jaar dat béíde datasets hebben, niet ieders
 *    eigen laatste jaar (les 4). Eurostat publiceert het werkzame leven in april en de
 *    werkweek in het najaar; een half jaar lang loopt de ene dus een jaar voor. Dan valt
 *    deze module terug op het gedeelde jaar in plaats van 2026 tegen 2025 te zetten.
 * 2. **Alleen landen die in allebei staan.** Een land met alleen een werkweek telt niet
 *    mee, anders vergelijk je twee verschillende verzamelingen.
 * 3. **De samenhang staat niet op de pagina** (zie de kop van related.js): een r van
 *    −0,69 nodigt uit tot een oorzakelijke lezing die een verband tussen landen niet
 *    draagt. Hij wordt hier uitgerekend omdat het artikel zijn kop er met claim() op
 *    controleert, samen met de rangcorrelatie, de EU-landen apart, het patroon zonder de
 *    twee uitersten en het patroon zonder elk land afzonderlijk. De lezer krijgt landen
 *    met naam, tellingen en de grafiek.
 * 4. **Mannen en vrouwen apart alleen als het kan.** De datasets dragen de uitsplitsing
 *    naar geslacht voor hun laatste jaar, en voor een ouder jaar alleen als `sexPeriods` in
 *    scripts/metrics.mjs erom vraagt. Ontbreekt het gedeelde jaar, dan is `bySex` null en
 *    laat het artikel die alinea weg.
 *
 * Alleen op de server: dit leest twee databestanden.
 */
import { euAggregate } from './metric.js';
import { localise } from './country-names.js';
import { isEuMember } from './eu.js';
import { DEFAULT_LOCALE } from './locales.js';

import workingHoursData from '../../data/working-hours/index.json';
import workingLifeData from '../../data/working-life/index.json';
import leavingHomeData from '../../data/leaving-home/index.json';
import pensionAgeData from '../../data/pension-age/index.json';

/**
 * De datasets die in een artikel over twee metrieken staan. Een nieuw paar met een nieuwe
 * metriek: hier een regel. Bewust geen glob over data/: elke dataset hier wordt in de
 * build meegenomen, en een artikel hoort te weten waar zijn cijfers vandaan komen.
 */
const DATA = {
  'working-hours': workingHoursData,
  'working-life': workingLifeData,
  'leaving-home': leavingHomeData,
  'pension-age': pensionAgeData,
};

/**
 * Onder dit aantal landen beschrijft deze module niets. Een artikel eist er zelf twintig
 * (research/writing-rules.md, regel 20); dit is alleen de ondergrens waaronder de
 * rekenkunde zelf geen betekenis meer heeft.
 */
const MINIMUM = 8;

/** Pearson over punten { x, y }. Null bij minder dan drie punten of zonder spreiding. */
export function pearson(points) {
  const n = points.length;
  if (n < 3) return null;
  const mx = points.reduce((sum, p) => sum + p.x, 0) / n;
  const my = points.reduce((sum, p) => sum + p.y, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (const p of points) {
    sxy += (p.x - mx) * (p.y - my);
    sxx += (p.x - mx) ** 2;
    syy += (p.y - my) ** 2;
  }
  return sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : null;
}

/** Rangnummers vanaf 1; gelijke waarden krijgen het gemiddelde van hun plaatsen. */
function ranks(values) {
  const order = values.map((value, i) => [value, i]).sort((a, b) => a[0] - b[0]);
  const out = new Array(values.length);
  let i = 0;
  while (i < order.length) {
    let j = i;
    while (j + 1 < order.length && order[j + 1][0] === order[i][0]) j++;
    for (let k = i; k <= j; k++) out[order[k][1]] = (i + j) / 2 + 1;
    i = j + 1;
  }
  return out;
}

/**
 * Spearman: Pearson over de rangnummers. Eén uitschieter kan een Pearson maken of
 * breken; een rangcorrelatie kijkt alleen naar de volgorde.
 */
export function spearman(points) {
  const rx = ranks(points.map((p) => p.x));
  const ry = ranks(points.map((p) => p.y));
  return pearson(points.map((_, i) => ({ x: rx[i], y: ry[i] })));
}

/** De rechte lijn die het best door de punten gaat, voor de afwijkingen hieronder. */
function fit(points) {
  const n = points.length;
  const mx = points.reduce((sum, p) => sum + p.x, 0) / n;
  const my = points.reduce((sum, p) => sum + p.y, 0) / n;
  const sxx = points.reduce((sum, p) => sum + (p.x - mx) ** 2, 0);
  const slope = points.reduce((sum, p) => sum + (p.x - mx) * (p.y - my), 0) / sxx;
  return { slope, at: (x) => my + slope * (x - mx) };
}

/** Het laatste jaar dat in de reeks van allebei voorkomt. */
function sharedYear(a, b) {
  const years = new Set(b.years ?? []);
  return [...(a.years ?? [])].filter((year) => years.has(year)).sort().at(-1) ?? null;
}

/**
 * De landen van beide datasets in één jaar, als punten { code, name, x, y }.
 *
 * `x` komt uit de eerste dataset, `y` uit de tweede. Aggregaten staan in `aggregates`
 * en niet in `countries` (les 3), dus die komen hier niet in.
 */
export function matched(xIndex, yIndex) {
  const year = sharedYear(xIndex, yIndex);
  if (!year) return null;
  const right = new Map(yIndex.countries.map((country) => [country.code, country]));
  const points = [];
  const onlyX = [];
  for (const country of xIndex.countries) {
    const x = country.series?.[year];
    if (x === undefined) continue;
    const other = right.get(country.code);
    const y = other?.series?.[year];
    if (y === undefined) {
      onlyX.push(country);
      continue;
    }
    points.push({ code: country.code, name: country.name, x, y, eu: isEuMember(country.code), xc: country, yc: other });
  }
  /** Andersom: landen met een y-cijfer voor dit jaar maar zonder x-cijfer. */
  const left = new Set(xIndex.countries.filter((country) => country.series?.[year] !== undefined).map((country) => country.code));
  const onlyY = yIndex.countries.filter((country) => country.series?.[year] !== undefined && !left.has(country.code));
  const euX = euAggregate(xIndex)?.series?.[year] ?? null;
  const euY = euAggregate(yIndex)?.series?.[year] ?? null;

  /** `men` en `women` gelden voor het laatste jaar van een dataset; ouder staat in `sexSeries`. */
  const sexAt = (index, area, sex) => (index.latestYear === year ? area?.[sex] : area?.sexSeries?.[sex]?.[year]) ?? null;
  /**
   * Een dataset zonder uitsplitsing naar geslacht (huishoudgrootte, woonoppervlak), of
   * zonder die van het gedeelde jaar, geeft nul punten. Dan geen `bySex`, in plaats van een
   * beschrijving van een lege wolk.
   */
  const sexes = ['men', 'women']
    .map((sex) => {
      const pts = points
        .map((p) => ({ code: p.code, name: p.name, x: sexAt(xIndex, p.xc, sex), y: sexAt(yIndex, p.yc, sex), eu: p.eu }))
        .filter((p) => p.x !== null && p.y !== null);
      return [sex, { year, points: pts, onlyX: [], onlyY: [], euX: sexAt(xIndex, euAggregate(xIndex), sex), euY: sexAt(yIndex, euAggregate(yIndex), sex) }];
    })
    .filter(([, part]) => part.points.length >= MINIMUM);
  const bySex = sexes.length === 2 ? Object.fromEntries(sexes) : null;

  /**
   * De laatste reeksbreuk van elke dataset, en bij hoeveel van deze landen hij ligt. Een
   * vergelijking binnen één jaar steekt geen breuk over (les 2), maar een artikel moet
   * kunnen zeggen dat er een is, met het jaar en het aantal uit de data.
   */
  const breakOf = (index, side) => ({
    year: index.lastBreak ?? null,
    flagged: index.lastBreak ? points.filter((p) => p[side].breaks?.includes(index.lastBreak)).length : 0,
  });

  return {
    year,
    breaks: { x: breakOf(xIndex, 'xc'), y: breakOf(yIndex, 'yc') },
    points: points.map(({ xc, yc, ...rest }) => rest),
    onlyX: onlyX.map((country) => ({ code: country.code, name: country.name })),
    onlyY: onlyY.map((country) => ({ code: country.code, name: country.name })),
    euX,
    euY,
    bySex,
  };
}

/**
 * Alles wat een artikel over een paar nodig heeft: de punten, de uitersten, de vier
 * vakken rond de twee EU-cijfers, de derden, de landen die het verst van het patroon
 * af liggen, en de controles waar de kop op leunt.
 */
export function describe(pair) {
  const { points, euX, euY } = pair;
  const n = points.length;
  if (n < MINIMUM) throw new Error(`describe(): ${n} landen is te weinig om een patroon te beschrijven (minimaal ${MINIMUM})`);
  const byX = [...points].sort((a, b) => a.x - b.x);
  const byY = [...points].sort((a, b) => a.y - b.y);

  /** Zonder de landen aan beide uiteinden van beide assen. */
  const ends = new Set([byX[0], byX.at(-1), byY[0], byY.at(-1)].map((p) => p.code));
  const withoutEnds = points.filter((p) => !ends.has(p.code));

  /** Elk land er één keer uit: hoe ver kan één land de uitkomst verschuiven? */
  const leaveOneOut = points.map((p) => pearson(points.filter((q) => q.code !== p.code)));

  const eu = points.filter((p) => p.eu);

  /**
   * De vier vakken rond de EU-cijfers. Een land precies op een EU-cijfer hoort in geen
   * enkel vak en wordt apart geteld; "korter dan de EU" is dan niet waar en niet onwaar.
   */
  const quadrants =
    euX !== null && euY !== null
      ? {
          lowXhighY: points.filter((p) => p.x < euX && p.y > euY),
          lowXlowY: points.filter((p) => p.x < euX && p.y < euY),
          highXhighY: points.filter((p) => p.x > euX && p.y > euY),
          highXlowY: points.filter((p) => p.x > euX && p.y < euY),
          onALine: points.filter((p) => p.x === euX || p.y === euY),
        }
      : null;

  /** Het laagste en het hoogste derde op de x-as, met het gemiddelde van y in elk. */
  const third = Math.floor(n / 3);
  const mean = (rows) => rows.reduce((sum, p) => sum + p.y, 0) / rows.length;
  const thirds = third >= 3 ? { size: third, low: byX.slice(0, third), high: byX.slice(-third), lowMeanY: mean(byX.slice(0, third)), highMeanY: mean(byX.slice(-third)) } : null;

  /** Afstand tot de lijn die het best door de punten gaat, in de eenheid van y. */
  const line = fit(points);
  const residuals = points.map((p) => ({ ...p, off: p.y - line.at(p.x) })).sort((a, b) => b.off - a.off);

  /**
   * Welke vakken bij het patroon horen, hangt van zijn richting af. Bij een dalend verband
   * (werkweek, werkzaam leven) zijn dat linksboven en rechtsonder; bij een stijgend
   * verband de andere twee. Hard coderen per artikel zou bij een stijgend paar precies
   * de verkeerde landen "uitzondering" noemen.
   */
  const r = pearson(points);
  const falling = r !== null && r < 0;
  const fits = quadrants ? (falling ? [...quadrants.lowXhighY, ...quadrants.highXlowY] : [...quadrants.lowXlowY, ...quadrants.highXhighY]) : [];
  const against = quadrants ? (falling ? [...quadrants.lowXlowY, ...quadrants.highXhighY] : [...quadrants.lowXhighY, ...quadrants.highXlowY]) : [];
  const againstCodes = new Set(against.map((p) => p.code));

  return {
    year: pair.year,
    n,
    points,
    euX,
    euY,
    onlyX: pair.onlyX,
    onlyY: pair.onlyY ?? [],
    breaks: pair.breaks ?? null,
    lowX: byX[0],
    highX: byX.at(-1),
    lowY: byY[0],
    highY: byY.at(-1),
    byX,
    quadrants,
    thirds,
    /** Boven de lijn: hoger dan x doet verwachten. Onder: lager. Het verst eerst. */
    above: residuals.filter((p) => p.off > 0),
    below: residuals.filter((p) => p.off < 0).reverse(),
    /** De landen in de vakken die bij het patroon horen, en die erin tegen. */
    fits,
    against,
    /** Van de landen die tegen het patroon in gaan: het verst boven en onder de lijn eerst. */
    exceptions: {
      above: residuals.filter((p) => p.off > 0 && againstCodes.has(p.code)),
      below: residuals.filter((p) => p.off < 0 && againstCodes.has(p.code)).reverse(),
    },
    checks: {
      r,
      rho: spearman(points),
      euOnly: { n: eu.length, r: pearson(eu) },
      withoutEnds: { n: withoutEnds.length, r: pearson(withoutEnds), dropped: [...ends] },
      leaveOneOut: { weakest: Math.max(...leaveOneOut), strongest: Math.min(...leaveOneOut) },
    },
    /** Hetzelfde voor mannen en vrouwen apart, of null; zie punt 4 bovenaan. */
    bySex: pair.bySex
      ? Object.fromEntries(Object.entries(pair.bySex).map(([sex, part]) => [sex, describe({ ...part, bySex: null })]))
      : null,
  };
}

/** Op één decimaal, zoals Eurostat publiceert: 61,8 − 61,3 is anders 0,4999… */
const tenth = (value) => Math.round(value * 10) / 10;

/**
 * Passers en uitzonderingen, gesplitst in duidelijk en op het randje: `near` ligt minder dan
 * `within` van een van de twee EU-cijfers.
 *
 * Op 19 december 2026 bleken vier van de zeven "uitzonderingen" bij werkzaam leven tegen
 * pensioen binnen twee tiende jaar van een EU-lijn te liggen. Het artikel noemde ze even
 * zwaar als België, en verkocht daarmee een afronding als een bevinding.
 *
 * Alleen zinnig als beide assen dezelfde eenheid hebben, zoals jaren en jaren: een half uur
 * werkweek en een half jaar werkzaam leven zijn niet even veel.
 */
export function nearLines(facts, within) {
  const margin = (p) => tenth(Math.min(Math.abs(p.x - facts.euX), Math.abs(p.y - facts.euY)));
  const split = (rows) => ({
    clear: rows.filter((p) => margin(p) >= within),
    near: rows.filter((p) => margin(p) < within),
  });
  return { fits: split(facts.fits), against: split(facts.against) };
}

/**
 * De twee landen met (bijna) dezelfde y en het grootste verschil in x, of null.
 *
 * Het antwoord op de tegenwerping dat twee metrieken eigenlijk één ding zijn (regel 33): was
 * dat zo, dan kon dit paar niet bestaan.
 */
export function sameYFarX(facts, within) {
  let widest = null;
  for (const low of facts.points) {
    for (const high of facts.points) {
      const gap = tenth(high.x - low.x);
      if (gap <= 0 || tenth(Math.abs(high.y - low.y)) > within) continue;
      if (!widest || gap > widest.gap) widest = { low, high, gap };
    }
  }
  return widest;
}

/**
 * Twee metrieken uit DATA tegen elkaar, `xKey` op de x-as, met namen in de taal van de
 * pagina. De bronregels gaan mee zodat het artikel onderaan beide datasets kan noemen.
 */
export function pairFacts(xKey, yKey, lang = DEFAULT_LOCALE) {
  if (!DATA[xKey] || !DATA[yKey]) throw new Error(`pairFacts: geen data voor ${DATA[xKey] ? yKey : xKey}; zet hem in DATA bovenaan pairs.js`);
  const xIndex = localise(DATA[xKey], lang);
  const yIndex = localise(DATA[yKey], lang);
  const pair = matched(xIndex, yIndex);
  if (!pair) throw new Error(`pairFacts: ${xKey} en ${yKey} hebben geen jaar gemeen`);
  const sourceOf = (index) => ({
    publisher: index.source?.publisher ?? 'Eurostat',
    dataset: index.source?.dataset ?? '',
    updated: String(index.source?.eurostatUpdated ?? '').slice(0, 10),
  });
  /**
   * Dezelfde beschrijving voor alleen de 27 EU-landen. Türkiye, Servië, Noord-Macedonië,
   * Noorwegen en Zwitserland maken het patroon sterker; een artikel dat dat niet zegt,
   * verkoopt een Europees verband als een EU-verband.
   */
  const only = (part, keep) => describe({ ...part, points: part.points.filter(keep), onlyX: [], onlyY: [], bySex: null });
  return {
    ...describe(pair),
    euMembers: only(pair, (p) => p.eu),
    bySexEu: pair.bySex ? Object.fromEntries(Object.entries(pair.bySex).map(([sex, part]) => [sex, only(part, (p) => p.eu)])) : null,
    sources: [sourceOf(xIndex), sourceOf(yIndex)],
  };
}
