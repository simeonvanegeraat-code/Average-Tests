/**
 * De normale pensioenleeftijd van de OECD, in de sectie `#start-now` op /retirement-age/.
 *
 * Tot 26 december 2026 stond dit op /pension-age/. Het gaat over de wet, dus het hoort bij de
 * wettelijke leeftijden van de Commissie (src/lib/legal-age.js), maar het is een andere maat:
 * de Commissie zegt welke leeftijd in 2026 geldt, de OECD wat iemand krijgt die in {jaar} op
 * zijn 22e begon. Daarom een eigen sectie, een eigen bron en geen zin die een cijfer uit beide
 * bevat (les 5 in CLAUDE.md: twee uitgevers, twee metingen).
 *
 * Wat de OECD meet (Pensions at a Glance 2025, gelezen op 4 december 2026): "the
 * eligibility age to pensions without penalty in all schemes combined after a full
 * career from age 22". Twee keer per land:
 *
 *   now     voor wie in {jaar} met pensioen ging
 *   future  voor wie in {jaar} op zijn 22e begon te werken: de wet van {jaar}
 *           doorgerekend, "assuming that legislated life-expectancy links are applied"
 *
 * Er is geen totaal, en dat is hier inhoud in plaats van een beperking: in een deel van
 * de landen geeft de wet vrouwen een andere leeftijd. Alles hieronder houdt mannen en
 * vrouwen apart, en elke telling die over "landen" gaat zegt voor wie.
 */
import { isEuMember } from './eu.js';
import { upTo } from './format.js';

export const WHO = ['women', 'men'];

/** Een leeftijd zoals een wet hem schrijft: "65" en "64.8", niet "65.0". */
export const age = (value, locale) => upTo(value, 1, { locale }) ?? '—';

/** Het verschil tussen de twee leeftijden, met een echt minteken: "+7", "−2", "0". */
export function change(value, locale) {
  const rounded = Math.round(value * 10) / 10;
  const magnitude = upTo(Math.abs(rounded), 1, { locale }) ?? '—';
  return rounded > 0 ? `+${magnitude}` : rounded < 0 ? `−${magnitude}` : magnitude;
}

/** Gelijk voor mannen en vrouwen, nu én voor wie nu begint? Dan krijgt het land één regel. */
export const sameForBoth = (country) =>
  country.now.men === country.now.women && country.future.men === country.future.women;

/**
 * De hoogste of laagste leeftijd op één moment, met elk land dat hem haalt en voor wie:
 * `both`, `women` of `men`. Türkiye staat het laagst met 49, maar alleen voor vrouwen;
 * een zin die dat weglaat, zegt iets wat de wet niet zegt.
 */
function extreme(countries, when, which) {
  if (!countries.length) return null;
  const values = countries.flatMap((country) => WHO.map((who) => country[when][who]));
  const value = which === 'high' ? Math.max(...values) : Math.min(...values);
  const hits = countries
    .map((country) => {
      const who = WHO.filter((each) => country[when][each] === value);
      return who.length ? { country, who: who.length === 2 ? 'both' : who[0] } : null;
    })
    .filter(Boolean);
  return { value, hits };
}

/** De hoogste leeftijd van een land op één moment, over beide geslachten. */
const top = (country, when) => Math.max(country[when].men, country[when].women);

/**
 * De as van de grafiek: hele vijftallen, met minstens een jaar ruimte aan beide kanten,
 * zodat een stip op het uiterste niet over de rand valt.
 */
function axis(countries) {
  const values = countries.flatMap((country) => ['now', 'future'].flatMap((when) => WHO.map((who) => country[when][who])));
  const lo = 5 * Math.floor((Math.min(...values) - 1) / 5);
  const hi = 5 * Math.ceil((Math.max(...values) + 1) / 5);
  const ticks = [];
  for (let tick = lo; tick <= hi; tick += 5) ticks.push(tick);
  return { lo, hi, ticks, at: (value) => ((value - lo) / (hi - lo)) * 100 };
}

export function retirementAge(index) {
  const countries = index.countries;
  const find = (code) => index.aggregates.find((area) => area.code === code) ?? null;
  const members = countries.filter((country) => isEuMember(country.geo));

  const moves = (who) => ({
    up: countries.filter((country) => country.future[who] > country.now[who]),
    same: countries.filter((country) => country.future[who] === country.now[who]),
    down: countries.filter((country) => country.future[who] < country.now[who]),
  });

  /** Van de hoogste toekomstige leeftijd naar de laagste; bij gelijke stand de huidige, dan de naam. */
  const order = [...countries].sort(
    (a, b) => top(b, 'future') - top(a, 'future') || top(b, 'now') - top(a, 'now') || a.name.localeCompare(b.name),
  );

  /** De grootste stap van nu naar straks, per land en geslacht. */
  const steps = countries
    .flatMap((country) => WHO.map((who) => ({ country, who, step: country.future[who] - country.now[who] })))
    .sort((a, b) => b.step - a.step || a.country.name.localeCompare(b.country.name));

  /** Waar de wet vrouwen een lagere leeftijd geeft, met het grootste verschil eerst. */
  const womenEarlier = (when) =>
    countries
      .filter((country) => country[when].women < country[when].men)
      .sort((a, b) => b[when].men - b[when].women - (a[when].men - a[when].women) || a.name.localeCompare(b.name));

  return {
    year: index.year,
    of: countries.length,
    members: members.length,
    eu: find('EU27'),
    oecd: find('OECD_REP'),
    countries,
    order,
    same: countries.filter(sameForBoth),
    womenEarlier: { now: womenEarlier('now'), future: womenEarlier('future') },
    womenLater: {
      now: countries.filter((country) => country.now.women > country.now.men),
      future: countries.filter((country) => country.future.women > country.future.men),
    },
    moves: { men: moves('men'), women: moves('women') },
    highest: { now: extreme(countries, 'now', 'high'), future: extreme(countries, 'future', 'high') },
    lowest: { now: extreme(countries, 'now', 'low'), future: extreme(countries, 'future', 'low') },
    /** Dezelfde uitersten binnen de EU: wie naar "Europe" zoekt, bedoelt vaak de EU. */
    euHighest: { now: extreme(members, 'now', 'high'), future: extreme(members, 'future', 'high') },
    euLowest: { now: extreme(members, 'now', 'low'), future: extreme(members, 'future', 'low') },
    biggestStep: steps[0],
    steps,
    /** De tweede plaats voor wie nu begint, voor "daarna komt ...". */
    nextFuture: (() => {
      const first = top(order[0], 'future');
      const rest = order.filter((country) => top(country, 'future') < first);
      if (!rest.length) return null;
      const value = top(rest[0], 'future');
      return { value, countries: rest.filter((country) => top(country, 'future') === value) };
    })(),
    axis: axis(countries),
    notShown: index.notShown?.length ?? 0,
  };
}

/** Een land met zijn plek op de as, per regel die de grafiek tekent. */
export function chartRows(facts) {
  return facts.order.map((country) => ({
    country,
    lines: sameForBoth(country)
      ? [{ who: 'both', now: country.now.men, future: country.future.men }]
      : WHO.map((who) => ({ who, now: country.now[who], future: country.future[who] })),
  }));
}

/**
 * De bronvermelding in de vorm die de OECD voorschrijft, zoals `citation()` in
 * exit-age.js. Een eigen functie omdat dit een eigen ophaaldatum heeft.
 */
export function retirementCitation(index) {
  const source = index.source ?? {};
  const day = (source.fetchedOn ?? '').slice(0, 10);
  return {
    before: `OECD (${day.slice(0, 4)}), ${source.name ?? 'Pensions at a glance'}, OECD Data Explorer, `,
    url: source.explorer ?? source.url,
    after: ` (accessed on ${day})`,
    terms: source.terms ?? null,
  };
}
