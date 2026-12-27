/**
 * De cijfers van de tien artikelen per metriek op /notes/ (21 november 2026).
 *
 * Elk artikel bespreekt de nieuwste cijfers van één metriek en linkt naar die pagina.
 * Geen enkel getal staat met de hand in een artikel: alles hieronder rekent uit de
 * databestanden, met dezelfde functies als de metriekpagina's. Publiceert een bron bij,
 * dan schuift het artikel mee. Zijn een zin en de nieuwe cijfers het dan niet meer eens
 * (een "rose" die een daling wordt), dan rekent de zin zelf de richting uit; zie de
 * pagina's.
 *
 * De schrijfregels staan in research/writing-rules.md.
 *
 * Alleen op de server: dit leest elf databestanden.
 */
import { headline, genderGap, trend, unbrokenRun, euAggregate, currentCountries, formatValue } from './metric.js';
import { localise } from './country-names.js';
import { spacePerPerson } from './space-per-person.js';
import { standsOut, commonWindow } from './wealth-standout.js';
import { DEFAULT_LOCALE } from './locales.js';
import { grouped } from './format.js';
import { SQUARE_FEET } from './units.js';

import leavingHomeData from '../../data/leaving-home/index.json';
import householdSizeData from '../../data/household-size/index.json';
import dwellingSizeData from '../../data/dwelling-size/index.json';
import workingLifeData from '../../data/working-life/index.json';
import workingHoursData from '../../data/working-hours/index.json';
import unemploymentData from '../../data/unemployment/index.json';
import pensionAgeData from '../../data/pension-age/index.json';
import healthyYearsData from '../../data/healthy-years/index.json';
import firstChildData from '../../data/first-child/index.json';
import wealthIndexData from '../../data/wealth/index.json';
import under25Data from '../../data/unemployment-under25/index.json';
import over25Data from '../../data/unemployment-25to74/index.json';
import exitAgeData from '../../data/exit-age/index.json';
import { exitAge, citation } from './exit-age.js';
import { withArticle } from './grammar.js';
import { isEuMember } from './eu.js';

const WEALTH_FILES = import.meta.glob('../../data/wealth/*.json', { eager: true, import: 'default' });
/** De eurozone van nu. Welke samenstelling dat is, kiest de pijplijn: EURO_AREA in scripts/lib/dwa.mjs. */
const euroAreaData = wealthIndexData.euroArea;
const WEALTH_COUNTRIES = Object.entries(WEALTH_FILES)
  .filter(([path]) => /\/[a-z]{2}\.json$/.test(path))
  .map(([, country]) => country);

/** Getallen in de notatie van de taal, met het aantal decimalen dat de bron gebruikt. */
const fmt = (value, decimals = 1, lang = DEFAULT_LOCALE) => formatValue(value, { decimals, locale: lang });

/** Het EU-cijfer van een eerdere periode, uit de reeks van het aggregaat. */
const euAt = (index, period) => euAggregate(index)?.series?.[period] ?? null;

/**
 * De regels van de haltergrafiek (DumbbellChart) in een artikel: per land twee waarden, in de
 * volgorde die de grafiek nodig heeft. `eu` krijgt dezelfde twee waarden, of is null.
 *
 * Sinds 26 december 2026. Zes artikelen beschreven een verschil per land in alleen zinnen; de
 * grafiek staat nergens anders op de site, want de metriekpagina toont één cijfer per land.
 */
const twoPer = (rows, a, b, order) => {
  const found = rows.map((row) => ({ code: row.code ?? row.area, name: row.name, a: a(row), b: b(row) }));
  return order ? found.sort(order) : found;
};
/** Het EU-cijfer als regel in de grafiek, of null als een van de twee waarden ontbreekt. */
const euPair = (a, b) => (typeof a === 'number' && typeof b === 'number' ? { a, b } : null);
const menWomen = (index, order) => {
  const eu = euAggregate(index);
  return {
    rows: twoPer(currentCountries(index).filter((c) => c.men !== null && c.women !== null), (c) => c.men, (c) => c.women, order),
    eu: euPair(eu?.men, eu?.women),
  };
};

/** De bron zoals hij onder elk artikel staat. */
const sourceOf = (index) => ({
  publisher: index.source?.publisher ?? 'Eurostat',
  dataset: index.source?.dataset ?? '',
  updated: String(index.source?.eurostatUpdated ?? '').slice(0, 10),
});

/**
 * De uitersten en de ligging rond het EU-cijfer, voor elk artikel hetzelfde. Alleen landen
 * met een cijfer voor het laatste jaar (les 4: elk land zijn eigen jaar, en een ranglijst
 * mengt geen jaren).
 */
function around(index, n = 5) {
  const rows = currentCountries(index).sort((a, b) => a.total - b.total);
  const eu = euAggregate(index);
  return {
    low: rows.slice(0, n),
    high: rows.slice(-n).reverse(),
    above: eu ? rows.filter((c) => c.total > eu.total).length : null,
    below: eu ? rows.filter((c) => c.total < eu.total).length : null,
    of: rows.length,
    euWomen: eu?.women ?? null,
    euMen: eu?.men ?? null,
  };
}

/**
 * Wat er in het laatste jaar veranderde, alleen voor landen zonder breuk in een van de twee
 * jaren.
 *
 * Tot 5 december 2026 telde alleen een breuk in het laatste jaar. Maar het breukjaar zelf is
 * een overgangsjaar (CLAUDE.md, les 2), en `trend()` en /method/ laten het vergelijkbare
 * venster daarom pas ná de breuk beginnen. Bij het eerste kind telden Duitsland en Servië,
 * met een breuk in 2023, zo toch mee in de vergelijking 2023–2024; bij gezonde levensjaren
 * Duitsland, Kroatië en Noorwegen.
 *
 * Hetzelfde geldt voor het EU-cijfer zelf: `euPrev` is null als de EU-reeks in een van de
 * twee jaren breekt, en `euBreak` zegt dan in welk jaar. Dat kwam pas aan het licht toen de
 * bouwer ook gecombineerde vlaggen als breuk las (5 december 2026): de EU-reeks van het eerste
 * kind breekt in 2023 (`bep`), die van de gezonde levensjaren ook.
 */
function lastYearMoves(index) {
  const eu = euAggregate(index);
  const periods = Object.keys(eu?.series ?? {}).sort();
  const prev = periods.at(-2);
  if (!prev) return null;
  const rows = currentCountries(index)
    .filter((c) => c.series[prev] !== undefined && !c.breaks.includes(index.latestYear) && !c.breaks.includes(prev))
    .map((c) => ({ ...c, change: c.total - c.series[prev] }))
    .sort((a, b) => a.change - b.change);
  const euBreak = [prev, index.latestYear].find((period) => (eu?.breaks ?? []).includes(period)) ?? null;
  return {
    prev,
    rows,
    up: rows.filter((r) => r.change > 0),
    down: rows.filter((r) => r.change < 0),
    same: rows.filter((r) => r.change === 0),
    euPrev: euBreak ? null : (eu?.series?.[prev] ?? null),
    euBreak,
  };
}

/**
 * Welk EU-land de hoogste werkloosheid heeft, sinds wanneer, en bij welke leeftijd dat
 * verschil zit (20 december 2026). Voor /notes/unemployment-highest-rate-europe/.
 *
 * Alleen lidstaten op de ranglijst: het is een Europese vergelijking, en twee landen buiten
 * de EU staan hoger. Die komen apart terug, elk met zijn eigen maand (les 4).
 *
 * **Alles in dezelfde maand, per land gelezen.** De reeks van de jongeren staat als geheel op
 * september, omdat er voor oktober nog te weinig landen in zitten, maar Finland en Spanje
 * zitten er al wel in. Een vergelijking tussen die twee mag dus over oktober gaan.
 *
 * `lowerInBoth` zijn de maanden waarin het eerste land in béide leeftijdsgroepen onder het
 * tweede zat en in totaal toch erboven. Dat is geen fout in de data: het totaal is een
 * gewogen gemiddelde, en jongeren zijn in Finland een groter deel van de beroepsbevolking.
 * Dat volgt uit de cijfers zelf, want bij gelijke gewichten kan het niet. Nagekeken op
 * 19 december 2026 in `lfsq_agan`: 10,6 tot 13,2% van de Finse beroepsbevolking is 15 tot 24,
 * tegen 7,1 tot 8,2% van de Spaanse.
 */
function topOfTheEu(index, young, older) {
  const month = index.latestYear;
  const months = index.years.filter((m) => m <= month);
  const start = months[0];
  const members = index.countries.filter((c) => isEuMember(c.code));
  const order = (from, m) => from.filter((c) => c.series[m] !== undefined).sort((a, b) => b.series[m] - a.series[m]);
  const of = (other, country) => other.countries.find((c) => c.code === country.code);

  const now = order(members, month);
  const [top, second] = now;
  const above = (m) => top.series[m] > second.series[m];
  const passed = months.find(above);
  const since = months.filter((m) => m >= passed);
  const before = months.filter((m) => m < passed);
  const leads = (country, m) => country.series[m] === order(members, m)[0].series[m];

  /** Hoeveel het cijfer van maand op maand verschuift sinds de wissel: gemiddeld, en de grootste stap. */
  const steps = (country) => since.slice(1).map((m, i) => ({ from: since[i], to: m, size: Math.abs(country.series[m] - country.series[since[i]]) }));
  const restless = (country) => steps(country).reduce((sum, move) => sum + move.size, 0) / (since.length - 1);

  const ages = (country) => ({ young: of(young, country)?.series, older: of(older, country)?.series });
  const a = ages(top);
  const b = ages(second);

  /** Van de eerste maand tot nu, alleen landen zonder breuk daartussen (les 2). */
  const whole = now.filter((c) => c.series[start] !== undefined && !c.breaks.some((m) => m > start && m <= month));
  const moved = whole.map((c) => ({ ...c, began: c.series[start], change: c.total - c.series[start] })).sort((x, y) => y.change - x.change);

  return {
    month,
    start,
    months,
    of: now.length,
    top,
    second,
    lowest: now.at(-1),
    rankThen: order(members, start).filter((c) => c.series[start] > top.series[start]).length + 1,
    passed,
    since,
    ahead: since.filter(above),
    behind: since.filter((m) => !above(m)),
    secondLedBefore: before.filter((m) => leads(second, m)).length / before.length,
    secondLeadsWhenBehind: since.filter((m) => !above(m)).every((m) => leads(second, m)),
    restless: { top: restless(top), second: restless(second) },
    jump: steps(top).sort((x, y) => y.size - x.size)[0],
    ages: {
      top: { young: a.young?.[month], older: a.older?.[month] },
      second: { young: b.young?.[month], older: b.older?.[month] },
      /** Wie in de EU bovenaan staat als je alleen de 25- tot 74-jarigen telt. */
      olderFirst: order(older.countries.filter((c) => isEuMember(c.code)), month)[0],
      lowerInBoth: since.filter((m) => above(m) && a.young[m] < b.young[m] && a.older[m] < b.older[m]),
      /** Jongeren zijn in elke maand vaker werkloos dan wie ouder is; anders gaat de uitleg niet op. */
      youngAlwaysHigher: since.every((m) => a.young[m] > a.older[m] && b.young[m] > b.older[m]),
    },
    moved: { all: moved, rose: moved.filter((c) => c.change > 0), fell: moved.filter((c) => c.change < 0).reverse() },
    /** Lidstaten die in deze maand, of in het verloop, ontbreken. */
    noFigure: members.filter((c) => c.series[month] === undefined),
    broken: now.filter((c) => !whole.includes(c)),
    /** Landen buiten de EU met een hoger cijfer, elk in zijn eigen laatste maand. */
    higherOutside: index.countries.filter((c) => !isEuMember(c.code) && c.total > top.total).sort((x, y) => x.total - y.total),
  };
}

export function articleFacts(key, lang = DEFAULT_LOCALE) {
  const L = (index) => localise(index, lang);

  switch (key) {
    case 'leaving-home': {
      const idx = L(leavingHomeData);
      const t = trend(idx);
      /** Van laat naar vroeg in het eerste jaar: dan zie je de late landen eerder worden en de vroege later. */
      const chart = { rows: twoPer(t.moved, (c) => c.series[t.since], (c) => c.series[t.until], (x, y) => y.a - x.a), eu: euPair(t.euThen, t.euNow) };
      return { idx, chart, a: around(idx), h: headline(idx), t, g: genderGap(idx), source: sourceOf(idx), fmt: (v) => fmt(v, 1, lang) };
    }
    case 'household-size': {
      const idx = L(householdSizeData);
      const space = spacePerPerson(L(dwellingSizeData), idx);
      const lastBreakCount = currentCountries(idx).filter((c) => c.breaks.includes(idx.latestYear)).length;
      const chart = space && { rows: twoPer(space.byPerson, (c) => c.m2, (c) => c.exact), eu: euPair(space.eu?.m2, space.eu?.per) };
      return { idx, chart, a: around(idx), h: headline(idx), space, lastBreakCount, u: unbrokenRun(idx), source: sourceOf(idx), fmt: (v) => fmt(v, 1, lang) };
    }
    case 'dwelling-size': {
      const idx = L(dwellingSizeData);
      const space = spacePerPerson(idx, L(householdSizeData));
      return { idx, a: around(idx), h: headline(idx), space, sqft: (m2) => grouped(m2 * SQUARE_FEET, { locale: lang }), sqftPer: SQUARE_FEET, source: sourceOf(idx), fmt: (v) => fmt(v, 1, lang) };
    }
    case 'working-life': {
      const idx = L(workingLifeData);
      const u = unbrokenRun(idx, { minimumMove: 0.05 });
      /** Van de grootste stijging naar de kleinste. Voor 2000 heeft Eurostat geen EU-cijfer. */
      const chart = { rows: twoPer(u.moved, (c) => c.began, (c) => c.total, (x, y) => y.b - y.a - (x.b - x.a)), eu: euPair(u.euThen, u.euNow) };
      return { idx, chart, a: around(idx), h: headline(idx), u, g: genderGap(idx), y: lastYearMoves(idx), source: sourceOf(idx), fmt: (v) => fmt(v, 1, lang) };
    }
    case 'working-hours': {
      const idx = L(workingHoursData);
      const periods = Object.keys(euAggregate(idx)?.series ?? {}).sort();
      return { idx, a: around(idx), h: headline(idx), g: genderGap(idx), first: periods[0], euFirst: euAt(idx, periods[0]), source: sourceOf(idx), fmt: (v) => fmt(v, 1, lang) };
    }
    case 'unemployment': {
      const idx = L(unemploymentData);
      return { idx, h: headline(idx), eu: euAggregate(idx), race: topOfTheEu(idx, L(under25Data), L(over25Data)), source: sourceOf(idx), fmt: (v) => fmt(v, 1, lang) };
    }
    case 'pension-age': {
      const idx = L(pensionAgeData);
      /** Van het land waar vrouwen het meest eerder beginnen naar het land waar ze later beginnen. */
      const chart = menWomen(idx, (x, y) => y.a - y.b - (x.a - x.b));
      return { idx, chart, a: around(idx), h: headline(idx), g: genderGap(idx), exit: exitAge(L(exitAgeData)), cite: citation(exitAgeData), source: sourceOf(idx), fmt: (v) => fmt(v, 1, lang) };
    }
    case 'healthy-years': {
      const idx = L(healthyYearsData);
      const eu = euAggregate(idx);
      const periods = Object.keys(eu?.series ?? {}).sort();
      /**
       * De grootste stap van een jaar op het volgende in de EU-reeks, buiten breukjaren. Een stap
       * is gebroken als een van de twee jaren een breukjaar is, want het breukjaar zelf is een
       * overgangsjaar (les 2); tot 5 december 2026 telde alleen het jaar waarin de stap eindigt.
       */
      const broke = (period) => (eu.breaks ?? []).includes(period);
      const steps = periods.slice(1).map((p, i) => ({ from: periods[i], to: p, change: eu.series[p] - eu.series[periods[i]], broken: broke(p) || broke(periods[i]) }));
      const lastStep = steps.at(-1);
      const biggestBefore = steps.slice(0, -1).filter((s) => !s.broken).sort((a, b) => Math.abs(b.change) - Math.abs(a.change))[0];
      const flagged = currentCountries(idx).filter((c) => c.breaks.includes(idx.latestYear));
      /** Van het land waar vrouwen de meeste jaren vóórliggen naar het land waar mannen dat doen. */
      const chart = menWomen(idx, (x, y) => y.b - y.a - (x.b - x.a));
      return { idx, chart, a: around(idx), h: headline(idx), g: genderGap(idx), y: lastYearMoves(idx), lastStep, biggestBefore, flagged, first: periods[0], source: sourceOf(idx), fmt: (v) => fmt(v, 1, lang) };
    }
    case 'first-child': {
      const idx = L(firstChildData);
      return { idx, a: around(idx), h: headline(idx), y: lastYearMoves(idx), source: sourceOf(idx), fmt: (v) => fmt(v, 1, lang) };
    }
    case 'wealth': {
      const named = L(wealthIndexData);
      const result = standsOut(WEALTH_COUNTRIES, euroAreaData);
      const window = commonWindow(WEALTH_COUNTRIES);
      const nameOf = Object.fromEntries(named.countries.map((c) => [c.area, c.name]));
      const growth = WEALTH_COUNTRIES
        .map((c) => ({ area: c.area, name: nameOf[c.area] ?? c.name, change: result.byArea[c.area].all.find((m) => m.key === 'growth')?.value ?? null }))
        .filter((r) => r.change !== null)
        .sort((a, b) => b.change - a.change);
      const median = named.countries.filter((c) => typeof c.median === 'number').sort((a, b) => b.median - a.median);
      /** Bruto bezittingen van het middelste vijfde (Q3), en welk deel daarvan vastgoed is. */
      const propertyShare = (area) => {
        const parts = area.composition?.Q3 ?? [];
        const assets = parts.filter((part) => part.side === 'asset').reduce((sum, part) => sum + part.value, 0);
        const property = parts.find((part) => part.code === 'NUN')?.value ?? null;
        const debt = -parts.filter((part) => part.side === 'liability').reduce((sum, part) => sum + part.value, 0);
        return assets > 0 && property !== null ? { share: property / assets, assets, property, debt, deposits: parts.find((part) => part.code === 'F2M')?.value ?? null, mortgage: -(parts.find((part) => part.code === 'F4B')?.value ?? 0) } : null;
      };
      const statusOf = (area, code) => area.status?.find((s) => s.code === code)?.netWealth ?? null;
      const shares = WEALTH_COUNTRIES
        .map((c) => ({ area: c.area, name: nameOf[c.area] ?? c.name, ...propertyShare(c) }))
        .filter((r) => typeof r.share === 'number')
        .sort((a, b) => b.share - a.share);
      const owners = WEALTH_COUNTRIES
        .map((c) => ({ area: c.area, name: nameOf[c.area] ?? c.name, owner: statusOf(c, 'HSO'), renter: statusOf(c, 'HST') }))
        .filter((r) => r.owner > 0 && r.renter > 0)
        .map((r) => ({ ...r, ratio: r.owner / r.renter }))
        .sort((a, b) => b.ratio - a.ratio);
      const euroMix = propertyShare(euroAreaData);
      /**
       * De mediaan aan het begin en het eind van het venster, in duizenden euro's, op volgorde van
       * de groei. Loopt de eurozone een kwartaal achter, dan staat zij er niet bij: een cijfer
       * uit een ander kwartaal hoort niet in dezelfde kolom (CLAUDE.md, les 4).
       */
      const medianAt = (country, period) => {
        const found = country.medianHistory.find((row) => row.period === period)?.value;
        if (typeof found !== 'number') throw new Error(`articleFacts(wealth): ${country.area} heeft geen mediaan in ${period}.`);
        return found / 1000;
      };
      const inFile = Object.fromEntries(WEALTH_COUNTRIES.map((c) => [c.area, c]));
      const percent = (share) => `${share > 0 ? '+' : share < 0 ? '−' : ''}${fmt(Math.abs(share) * 100, 1, lang)}`;
      const ends = (country) => ({ a: medianAt(country, window.from), b: medianAt(country, window.to) });
      const chart = {
        rows: growth.map((r) => ({ code: r.area, name: r.name, ...ends(inFile[r.area]), extra: [percent(r.change)] })),
        eu: result.euroAreaGrowth?.behind === false ? { ...ends(euroAreaData), extra: [percent(result.euroAreaGrowth.value)] } : null,
      };
      if (!result.euroAreaGrowth) throw new Error('articleFacts(wealth): geen groei voor de eurozone in dit venster.');
      return {
        chart,
        shares,
        euroMix,
        owners,
        euroOwner: statusOf(euroAreaData, 'HSO'),
        euroRenter: statusOf(euroAreaData, 'HST'),
        window,
        growth,
        euroAreaGrowth: result.euroAreaGrowth,
        median,
        euroArea: named.euroArea,
        rose: growth.filter((r) => r.change > 0).length,
        fell: growth.filter((r) => r.change < 0).length,
        source: { publisher: 'European Central Bank', dataset: 'Distributional Wealth Accounts', updated: wealthIndexData.generated },
        /** Weigert een ontbrekend cijfer: `Math.abs(null)` is 0, en zo stond er "0,0%" live. */
        pct: (v) => {
          if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`pct: ${v} is geen getal`);
          return fmt(Math.abs(v) * 100, 1, lang);
        },
        fmt: (v) => fmt(v, 1, lang),
      };
    }
    default:
      throw new Error(`articleFacts: geen artikel voor ${key}`);
  }
}

/**
 * Een opsomming: "Malta", "Malta and Denmark", "Spain, Italy and Portugal", of in het
 * Nederlands "Spanje, Italië en Portugal".
 *
 * Alleen het voegwoord verschilt; de komma's staan in beide talen hetzelfde. Engels
 * blijft de standaard, zodat de bestaande artikelen niet van vorm veranderen.
 *
 * Zit het voegwoord al in een van de namen, dan komt er een komma voor het laatste stuk.
 * Zonder die komma lees je "Bosnia and Herzegovina and North Macedonia" als drie landen
 * (gevonden 26 december 2026 bij de jeugdwerkloosheid, waar die twee gelijk bovenaan staan).
 * In het Nederlands alleen als die naam bij het voegwoord in de buurt staat: "Zweden, en
 * Zwitserland" omdat Bosnië en Herzegovina twaalf landen eerder kwam, is gewoon fout.
 */
const CONJUNCTION = { en: 'and', nl: 'en' };

export function andList(items, lang = DEFAULT_LOCALE) {
  if (items.length < 2) return items.join('');
  const word = CONJUNCTION[lang];
  if (!word) throw new Error(`andList(): geen voegwoord voor ${lang}.`);
  const near = lang === 'nl' ? items.slice(-2) : items;
  const comma = near.some((item) => item.includes(` ${word} `)) ? ',' : '';
  return `${items.slice(0, -1).join(', ')}${comma} ${word} ${items.at(-1)}`;
}

/**
 * Een bewering in een artikel die niet uit één getal volgt: een kop als "The gap between
 * countries is closing" of "A jump in the European figure". Staat sinds 20 december 2026 in
 * claim.js, omdat de metriekpagina's hem ook nodig hebben; hier doorgegeven zodat elk
 * artikel dat hem uit articles.js haalt ongewijzigd blijft.
 */
export { claim } from './claim.js';

/**
 * Landen met hun waarde in een zin: "the Netherlands (33.0), Germany (34.1) and Austria
 * (34.7)". Met lidwoord waar het Engels er een wil.
 */
export function named(rows, format, unit = '', lang = DEFAULT_LOCALE) {
  return andList(
    rows.map((c) => `${withArticle(c.name, { lang })} (${format(c.total)}${unit})`),
    lang,
  );
}

/**
 * Een klein aantal als woord: "ten countries", niet "10 countries". Vanaf dertien een cijfer.
 *
 * Het Nederlands schrijft "één" met accenten waar het het telwoord is en niet het
 * lidwoord — "in één van de 31 landen" tegenover "in een land". In deze lijst is het
 * altijd het telwoord, dus altijd met accenten.
 */
const NUMBER_WORDS = {
  en: ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'],
  nl: ['geen', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf'],
};

export function inWords(n, lang = DEFAULT_LOCALE) {
  const words = NUMBER_WORDS[lang];
  if (!words) throw new Error(`inWords(): geen telwoorden voor ${lang}.`);
  return words[n] ?? String(n);
}

/**
 * Het begin van "the second-longest": "second-". Voor de eerste plek leeg, want daar staat
 * gewoon "the longest". Na de tiende een cijfer ("14th-"), wat in een zin zelden voorkomt.
 */
export function rankPrefix(k, lang = DEFAULT_LOCALE) {
  if (k === 1) return '';
  if (lang === 'nl') {
    /*
     * Het Nederlands heeft hier geen voorvoegsel maar een omschrijving: niet "de
     * tweede-langste" maar "de op één na langste". Dat is één na k, dus het telwoord
     * voor k - 1. Vanaf dertien een cijfer, zoals inWords().
     */
    const word = NUMBER_WORDS.nl[k - 1] ?? String(k - 1);
    return `op ${word} na `;
  }
  const words = ['', '', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
  return `${words[k] ?? `${k}th`}-`;
}
