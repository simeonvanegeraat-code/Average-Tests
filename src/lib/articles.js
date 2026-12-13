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
import exitAgeData from '../../data/exit-age/index.json';
import { exitAge, citation } from './exit-age.js';
import { withArticle } from './grammar.js';
import euroAreaData from '../../data/wealth/i9.json';

const WEALTH_FILES = import.meta.glob('../../data/wealth/*.json', { eager: true, import: 'default' });
const WEALTH_COUNTRIES = Object.entries(WEALTH_FILES)
  .filter(([path]) => /\/[a-z]{2}\.json$/.test(path))
  .map(([, country]) => country);

/** Getallen in de notatie van de taal, met het aantal decimalen dat de bron gebruikt. */
const fmt = (value, decimals = 1, lang = DEFAULT_LOCALE) => formatValue(value, { decimals, locale: lang });

/** Het EU-cijfer van een eerdere periode, uit de reeks van het aggregaat. */
const euAt = (index, period) => euAggregate(index)?.series?.[period] ?? null;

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

export function articleFacts(key, lang = DEFAULT_LOCALE) {
  const L = (index) => localise(index, lang);

  switch (key) {
    case 'leaving-home': {
      const idx = L(leavingHomeData);
      return { idx, a: around(idx), h: headline(idx), t: trend(idx), g: genderGap(idx), source: sourceOf(idx), fmt: (v) => fmt(v, 1, lang) };
    }
    case 'household-size': {
      const idx = L(householdSizeData);
      const space = spacePerPerson(L(dwellingSizeData), idx);
      const lastBreakCount = currentCountries(idx).filter((c) => c.breaks.includes(idx.latestYear)).length;
      return { idx, a: around(idx), h: headline(idx), space, lastBreakCount, u: unbrokenRun(idx), source: sourceOf(idx), fmt: (v) => fmt(v, 1, lang) };
    }
    case 'dwelling-size': {
      const idx = L(dwellingSizeData);
      const space = spacePerPerson(idx, L(householdSizeData));
      /** Een eenheid omrekenen is geen statistiek: 1 m² is per definitie 10,7639 ft². */
      const SQFT = 10.7639;
      return { idx, a: around(idx), h: headline(idx), space, sqft: (m2) => grouped(m2 * SQFT, { locale: lang }), sqftPer: SQFT, source: sourceOf(idx), fmt: (v) => fmt(v, 1, lang) };
    }
    case 'working-life': {
      const idx = L(workingLifeData);
      return { idx, a: around(idx), h: headline(idx), u: unbrokenRun(idx, { minimumMove: 0.05 }), g: genderGap(idx), y: lastYearMoves(idx), source: sourceOf(idx), fmt: (v) => fmt(v, 1, lang) };
    }
    case 'working-hours': {
      const idx = L(workingHoursData);
      const periods = Object.keys(euAggregate(idx)?.series ?? {}).sort();
      return { idx, a: around(idx), h: headline(idx), g: genderGap(idx), first: periods[0], euFirst: euAt(idx, periods[0]), source: sourceOf(idx), fmt: (v) => fmt(v, 1, lang) };
    }
    case 'unemployment': {
      const idx = L(unemploymentData);
      const cur = currentCountries(idx).sort((a, b) => b.total - a.total);
      const u = unbrokenRun(idx);
      const from = u?.from ?? null;
      const then = from
        ? idx.countries.filter((c) => c.series[from] !== undefined).sort((a, b) => b.series[from] - a.series[from])
        : [];
      /** Jongeren onder de 25: dezelfde maand, dezelfde dataset, een andere leeftijdsgroep. */
      const youthIdx = L(under25Data);
      const youthRows = currentCountries(youthIdx).sort((a, b) => b.total - a.total);
      const youth = {
        month: youthIdx.latestYear,
        eu: euAggregate(youthIdx),
        rows: youthRows,
        top: youthRows[0],
        low: youthRows.at(-1),
        topAdult: cur.find((c) => c.code === youthRows[0]?.code) ?? null,
      };
      return { idx, a: around(idx), h: headline(idx), cur, u, from, then, youth, source: sourceOf(idx), fmt: (v) => fmt(v, 1, lang) };
    }
    case 'pension-age': {
      const idx = L(pensionAgeData);
      return { idx, a: around(idx), h: headline(idx), g: genderGap(idx), exit: exitAge(L(exitAgeData)), cite: citation(exitAgeData), source: sourceOf(idx), fmt: (v) => fmt(v, 1, lang) };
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
      return { idx, a: around(idx), h: headline(idx), g: genderGap(idx), y: lastYearMoves(idx), lastStep, biggestBefore, flagged, first: periods[0], source: sourceOf(idx), fmt: (v) => fmt(v, 1, lang) };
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
      return {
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
        pct: (v) => fmt(Math.abs(v) * 100, 1, lang),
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
 */
const CONJUNCTION = { en: 'and', nl: 'en' };

export function andList(items, lang = DEFAULT_LOCALE) {
  if (items.length < 2) return items.join('');
  const word = CONJUNCTION[lang];
  if (!word) throw new Error(`andList(): geen voegwoord voor ${lang}.`);
  return `${items.slice(0, -1).join(', ')} ${word} ${items.at(-1)}`;
}

/**
 * Een bewering in een artikel die niet uit één getal volgt: een kop als "The gap between
 * countries is closing" of "A jump in the European figure". De getallen in een artikel
 * schuiven mee als de bron bijwerkt; zo'n zin niet. Klopt hij niet meer, dan stopt de
 * build hier, met de zin erbij, in plaats van dat de pagina iets beweert wat de data
 * tegenspreekt. Dan moet het artikel herschreven worden; dat is de bedoeling.
 */
export function claim(holds, sentence) {
  if (!holds) throw new Error(`Artikel klopt niet meer met de data: "${sentence}". Herschrijf de zin of het artikel.`);
}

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
