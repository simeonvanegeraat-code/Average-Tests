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
 *    naar geslacht alleen voor hun laatste jaar. Valt het gedeelde jaar eerder, dan is
 *    `bySex` null en laat het artikel die alinea weg.
 *
 * Alleen op de server: dit leest twee databestanden.
 */
import { euAggregate } from './metric.js';
import { localise } from './country-names.js';
import { isEuMember } from './eu.js';
import { DEFAULT_LOCALE } from './locales.js';

import workingHoursData from '../../data/working-hours/index.json';
import workingLifeData from '../../data/working-life/index.json';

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
  const euX = euAggregate(xIndex)?.series?.[year] ?? null;
  const euY = euAggregate(yIndex)?.series?.[year] ?? null;

  /** De uitsplitsing naar geslacht staat alleen bij het laatste jaar van elke dataset. */
  const sexesAvailable = xIndex.latestYear === year && yIndex.latestYear === year;
  /**
   * Een dataset zonder uitsplitsing naar geslacht (huishoudgrootte, woonoppervlak) geeft
   * nul punten. Dan geen `bySex`, in plaats van een beschrijving van een lege wolk.
   */
  const sexes = sexesAvailable
    ? ['men', 'women']
        .map((sex) => {
          const pts = points
            .filter((p) => typeof p.xc[sex] === 'number' && typeof p.yc[sex] === 'number')
            .map((p) => ({ code: p.code, name: p.name, x: p.xc[sex], y: p.yc[sex], eu: p.eu }));
          return [sex, { year, points: pts, onlyX: [], euX: euAggregate(xIndex)?.[sex] ?? null, euY: euAggregate(yIndex)?.[sex] ?? null }];
        })
        .filter(([, part]) => part.points.length >= MINIMUM)
    : [];
  const bySex = sexes.length === 2 ? Object.fromEntries(sexes) : null;

  return {
    year,
    points: points.map(({ xc, yc, ...rest }) => rest),
    onlyX: onlyX.map((country) => ({ code: country.code, name: country.name })),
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

  return {
    year: pair.year,
    n,
    points,
    euX,
    euY,
    onlyX: pair.onlyX,
    lowX: byX[0],
    highX: byX.at(-1),
    lowY: byY[0],
    highY: byY.at(-1),
    byX,
    quadrants,
    thirds,
    /** Boven de lijn: langer dan de werkweek doet verwachten. Onder: korter. */
    above: residuals.filter((p) => p.off > 0),
    below: residuals.filter((p) => p.off < 0).reverse(),
    checks: {
      r: pearson(points),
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

/**
 * Werkweek (x) tegen werkzaam leven (y), met namen in de taal van de pagina.
 *
 * De bronregels gaan mee zodat het artikel onderaan beide datasets kan noemen.
 */
export function hoursAndWorkingLife(lang = DEFAULT_LOCALE) {
  const hours = localise(workingHoursData, lang);
  const life = localise(workingLifeData, lang);
  const pair = matched(hours, life);
  if (!pair) throw new Error('hoursAndWorkingLife: geen jaar dat beide datasets hebben');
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
  const only = (part, keep) => describe({ ...part, points: part.points.filter(keep), onlyX: [], bySex: null });
  return {
    ...describe(pair),
    euMembers: only(pair, (p) => p.eu),
    bySexEu: pair.bySex ? Object.fromEntries(Object.entries(pair.bySex).map(([sex, part]) => [sex, only(part, (p) => p.eu)])) : null,
    sources: [sourceOf(hours), sourceOf(life)],
  };
}
