/**
 * De wettelijke pensioenleeftijd per land: het rekenwerk achter /retirement-age/.
 *
 * De data komt van de Europese Commissie (MISSOC, `data/legal-retirement-age/index.json`) en
 * wordt gelezen in scripts/legal-ages.mjs. Een leeftijd is hier altijd een paar: `[66, 4]` is 66
 * jaar en 4 maanden. Nooit 66,3, want daar leest iemand 66 jaar en 3 maanden in.
 *
 * Er is geen Europees gemiddelde. De Commissie publiceert er geen, en een gemiddelde van wetten
 * is geen leeftijd waarop iemand met pensioen kan. Wat er wel te zeggen valt: de uitersten, de
 * leeftijd die het vaakst voorkomt, waar vrouwen eerder mogen, en welke stappen al vastliggen.
 *
 * Zuivere functies zonder data: de server en de browser rekenen er allebei mee.
 */
export const WHO = ['men', 'women'];

export const months = ([years, extra]) => years * 12 + extra;
export const fromMonths = (value) => [Math.floor(value / 12), value % 12];

/** De klassen op de kaart. `until` telt niet mee: 65 valt in de klasse 65 tot 66. */
export const BANDS = [{ until: 62 }, { until: 64 }, { until: 65 }, { until: 66 }, { until: 67 }, { until: Infinity }];
export const bandFor = (age) => BANDS.findIndex((band) => months(age) < band.until * 12);
export const TICKS = BANDS.slice(0, -1).map((band) => band.until);

export const sameForBoth = (row) => months(row.men) === months(row.women);

/** De volgorde volgt de hoogste van de twee, en dat zijn overal de mannen (de poort bewaakt dat). */
export const byAge = (a, b) => months(b.men) - months(a.men) || months(b.women) - months(a.women) || a.name.localeCompare(b.name);

/** De landen waar de leeftijd voor deze groep lager is dan `age`. */
export const lowerThan = (rows, who, age) => rows.filter((row) => months(row[who]) < months(age));

/** De landen waar iemand van deze leeftijd (in hele jaren) er al is. */
export const reached = (rows, who, own) => rows.filter((row) => months(row[who]) <= own * 12);

/**
 * Hoe lang het nog duurt, in hele jaren naar beneden. Wie 45 invult kan net 45 zijn of bijna 46,
 * dus een antwoord op de maand nauwkeurig zou een precisie beloven die de vraag niet geeft.
 * 0 betekent: minder dan een jaar. null: de leeftijd is bereikt.
 */
export function yearsLeft(age, own) {
  const left = months(age) - own * 12;
  return left <= 0 ? null : Math.floor(left / 12);
}

/**
 * De leeftijd die gaat gelden voor iemand die in het jaar van de bron `own` jaar oud is.
 *
 * De leeftijd van dit jaar is de verkeerde voor bijna iedereen die hem opzoekt: een Duitser van
 * 30 valt onder de 67 die voor geboortejaar 1964 en later geldt, niet onder de 66 jaar en 4
 * maanden van nu. Daarom telt een stap die al vastligt mee, maar alleen als zeker is dat hij voor
 * deze persoon geldt. Is dat niet zeker, dan is het antwoord een bereik.
 *
 *   { lo, hi }              lo en hi gelijk: dit is de leeftijd
 *   { ..., later: true }    de stap geldt al voor deze persoon
 *   { ..., between: true }  ergens tussen nu en de stap
 *
 * Wie in 2026 45 is, is geboren in 1981 of 1980. Zeker is iets pas als het voor allebei klopt.
 */
export function ageFor(row, who, own, year) {
  const now = row[who];
  const { next, born } = row;
  const current = { lo: now, hi: now };
  if (!next || (next.who !== 'both' && next.who !== who) || months(now) <= own * 12) return current;

  /** Hoort deze persoon zeker bij de geboortejaren van nu, dan verandert er niets meer. */
  if (born?.to && !born.month && year - own <= (born.toMonth ? born.to - 1 : born.to)) return current;

  const later = { lo: next.age, hi: next.age, later: true };
  const between = { lo: now, hi: next.age, between: true };
  const from = next.born ?? (next.bornAfter ? next.bornAfter + 1 : null);
  if (from !== null) return year - own - 1 >= from ? later : between;
  if (next.year) return year + next.age[0] - own - 1 >= next.year ? later : between;
  return between;
}

/** Alles wat het antwoord op "hoe lang nog?" nodig heeft. De zinnen staan in copy/legal-age.js. */
export function personal(rows, code, own, year) {
  const row = rows.find((other) => other.code === code);
  if (!row) return null;
  const others = rows.filter((other) => other !== row);
  const side = (who) => {
    const age = ageFor(row, who, own, year);
    return { ...age, now: row[who], from: yearsLeft(age.lo, own), to: yearsLeft(age.hi, own) };
  };
  const men = side('men');
  const women = side('women');
  return {
    row,
    own,
    year,
    men,
    women,
    same: months(men.lo) === months(women.lo) && months(men.hi) === months(women.hi),
    of: rows.length,
    others: others.length,
    lower: { men: lowerThan(others, 'men', row.men).length, women: lowerThan(others, 'women', row.women).length },
    reached: { men: reached(rows, 'men', own).length, women: reached(rows, 'women', own).length },
  };
}

function extreme(rows, who, pick) {
  const value = pick(...rows.map((row) => months(row[who])));
  return { age: fromMonths(value), rows: rows.filter((row) => months(row[who]) === value) };
}

/** De leeftijd die het vaakst voorkomt. Zijn het er twee, dan klopt "de meest voorkomende" niet. */
function commonest(rows, who) {
  const tally = new Map();
  for (const row of rows) tally.set(months(row[who]), (tally.get(months(row[who])) ?? 0) + 1);
  const [[value, count], second] = [...tally].sort((a, b) => b[1] - a[1]);
  if (second?.[1] === count) throw new Error('legalAgeFacts: twee leeftijden komen even vaak voor.');
  return { value, count };
}

/** De stappen die al vastliggen: eerst op jaar, dan per geboortejaar, dan zonder einddatum. */
const stepKind = ({ next }) => (next.year ? 'year' : next.born || next.bornAfter ? 'born' : 'open');

export function legalAgeFacts(index) {
  const rows = [...index.countries].sort(byAge);
  const byName = (list) => [...list].sort((a, b) => a.name.localeCompare(b.name));
  if (rows.some((row) => months(row.women) > months(row.men))) {
    throw new Error('legalAgeFacts: een land waar vrouwen later met pensioen gaan dan mannen. De zinnen op de pagina gaan daar niet van uit.');
  }

  const common = commonest(rows, 'men');
  if (commonest(rows, 'women').value !== common.value) {
    throw new Error('legalAgeFacts: voor vrouwen komt een andere leeftijd het vaakst voor. Het menu en de voordeur noemen er één.');
  }

  /**
   * De laagste leeftijd van allemaal. Vrouwen gaan nergens later, dus die staat bij hen. Geldt hij
   * alleen voor vrouwen, dan zegt `women` dat, en hoort het erbij te staan: tot 26 december 2026
   * noemden het menu en de voordeur de ondergrens van mannen alsof die voor iedereen gold.
   */
  const youngest = extreme(rows, 'women', Math.min);
  const forBoth = youngest.rows.filter(sameForBoth);

  const steps = rows.filter((row) => row.next);
  const years = [...new Set(steps.map((row) => row.next.year).filter(Boolean))].sort();
  const group = (kind) => ({ kind, rows: byName(steps.filter((row) => stepKind(row) === kind)) });

  /** Waar vrouwen eerder mogen, het grootste verschil eerst. */
  const womenEarlier = rows
    .filter((row) => !sameForBoth(row))
    .sort((a, b) => months(b.men) - months(b.women) - (months(a.men) - months(a.women)) || a.name.localeCompare(b.name));

  return {
    year: index.latestYear,
    asOf: index.asOf,
    of: rows.length,
    rows,
    byName: byName(rows),
    high: { men: extreme(rows, 'men', Math.max), women: extreme(rows, 'women', Math.max) },
    low: { men: extreme(rows, 'men', Math.min), women: youngest },
    lowest: { age: youngest.age, rows: forBoth.length ? forBoth : youngest.rows, women: !forBoth.length },
    common: {
      age: fromMonths(common.value),
      men: common.count,
      both: rows.filter((row) => sameForBoth(row) && months(row.men) === common.value).length,
    },
    womenEarlier,
    /** Van die landen: waar de leeftijd van vrouwen al op weg is naar die van mannen. */
    closing: womenEarlier.filter((row) => row.next && row.next.who !== 'men' && months(row.next.age) >= months(row.men)),
    /** Waar kinderen de leeftijd verlagen, terwijl de gewone leeftijd voor iedereen gelijk is. */
    children: byName(rows.filter((row) => row.children)),
    steps: [
      ...years.map((year) => ({ kind: 'year', year, rows: byName(steps.filter((row) => row.next.year === year)) })),
      group('born'),
      group('open'),
    ].filter(({ rows: list }) => list.length),
    stepCount: steps.length,
    linked: byName(rows.filter((row) => row.linked)),
    earlier: byName(rows.filter((row) => row.earlier)),
  };
}

/** De bronvermelding, zoals CC BY 4.0 die vraagt: maker, titel, licentie, en dat er bewerkt is. */
export function legalCitation(index) {
  const { publisher, name, asOf, archive, url, licence, licenceUrl, terms, topic } = index.source;
  return { publisher, name, topic, asOf, archive, url, licence, licenceUrl, terms, fetched: String(index.source.fetchedOn).slice(0, 10) };
}
