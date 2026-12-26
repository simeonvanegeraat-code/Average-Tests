/**
 * De kaartafbeeldingen: welke er zijn, wat erop staat en of ze nog kloppen.
 *
 * WAAROM ZE BESTAAN (26 december 2026)
 *
 * De kaarten op de site zijn SVG in de pagina zelf. Google Afbeeldingen neemt alleen echte
 * afbeeldingen op, dus in drie maanden kwam daar niet één vertoning vandaan, terwijl de
 * zoekopdrachten van deze site daar vol kaarten staan. En een kaart die je niet kunt
 * opslaan, deelt niemand: externe links zijn de rem die niet met code op te lossen is.
 *
 * WIE DIT GEBRUIKT
 *
 * - `scripts/build-maps.mjs` tekent ze, in Chrome, naar public/maps/ en public/og/;
 * - `src/components/MapImage.astro` zet ze op de pagina;
 * - `src/layouts/BaseV2.astro` kiest er de deelafbeelding mee.
 *
 * Alle drie roepen `mapSpec()` aan. Wat er op de afbeelding staat en wat de pagina erover
 * zegt komt dus uit dezelfde berekening.
 *
 * HET SLOT
 *
 * Een afbeelding is een kopie, en een kopie veroudert zonder dat iemand het ziet. Daarom
 * schrijft het script per afbeelding een vingerafdruk van de cijfers en de tekst naar
 * data/map-images.json, en `madeImage()` weigert een afbeelding waarvan de vingerafdruk
 * niet meer klopt. Dan stopt de bouw en moet `npm run maps` opnieuw. Zelfde idee als
 * claim(): liever geen pagina dan een pagina met oude cijfers erop.
 *
 * Plain Node moet dit bestand kunnen laden, dus de JSON-imports dragen hun type.
 */
import { createHash } from 'node:crypto';
import { localise } from './country-names.js';
import { localiseMetric } from './metric-names.js';
import { bandOf, euAggregate, formatValue } from './metric.js';
import { periodLabel, periodShort } from './period.js';
import { grouped } from './format.js';
import { euro } from './wealth.js';
import { BANDS as LEGAL_BANDS, TICKS as LEGAL_TICKS, bandFor, legalAgeFacts, months } from './legal-age.js';
import { legalCopy, legalPageCopy } from './legal-age-copy.js';
import { legalRise } from './legal-rise.js';
import { riseCopy } from './legal-rise-copy.js';
import { SQUARE_FEET } from './units.js';
import { STAGES, oklchHex } from './hue.js';
import enCopy from '../locales/en/copy/map-image.js';
import nlCopy from '../locales/nl/copy/map-image.js';

import leavingHome from './metrics/leaving-home.js';
import householdSize from './metrics/household-size.js';
import dwellingSize from './metrics/dwelling-size.js';
import workingLife from './metrics/working-life.js';
import workingHours from './metrics/working-hours.js';
import unemployment from './metrics/unemployment.js';
import under25 from './metrics/unemployment-under25.js';
import pensionAge from './metrics/pension-age.js';
import healthyYears from './metrics/healthy-years.js';
import firstChild from './metrics/first-child.js';

import leavingHomeData from '../../data/leaving-home/index.json' with { type: 'json' };
import householdSizeData from '../../data/household-size/index.json' with { type: 'json' };
import dwellingSizeData from '../../data/dwelling-size/index.json' with { type: 'json' };
import workingLifeData from '../../data/working-life/index.json' with { type: 'json' };
import workingHoursData from '../../data/working-hours/index.json' with { type: 'json' };
import unemploymentData from '../../data/unemployment/index.json' with { type: 'json' };
import under25Data from '../../data/unemployment-under25/index.json' with { type: 'json' };
import pensionAgeData from '../../data/pension-age/index.json' with { type: 'json' };
import healthyYearsData from '../../data/healthy-years/index.json' with { type: 'json' };
import firstChildData from '../../data/first-child/index.json' with { type: 'json' };
import legalData from '../../data/legal-retirement-age/index.json' with { type: 'json' };
import rise2027Data from '../../data/legal-retirement-age/2027.json' with { type: 'json' };
import wealthData from '../../data/wealth/index.json' with { type: 'json' };
import made from '../../data/map-images.json' with { type: 'json' };

const COPY = { en: enCopy, nl: nlCopy };
export const mapImageCopy = (lang) => COPY[lang] ?? COPY.en;

/** Welke talen hier tekst hebben. Alleen voor de poort. */
export const COPY_LANGUAGES = Object.keys(COPY);

/** De maat van de afbeelding. Google toont pas groot vanaf 1200 breed. */
export const MAP_WIDTH = 1600;
export const MAP_HEIGHT = 1200;

/** Verhoog dit als het ontwerp verandert: dan klopt geen vingerafdruk meer en moet alles opnieuw. */
const DESIGN = 1;

/** Eurostat schrijft Griekenland als EL, de ECB als GR. De vormen in data/geo volgen Eurostat. */
const shapeCode = (code) => (code === 'GR' ? 'EL' : code);

const eurostat = (metric, data, page) => ({
  page,
  hue: metric.hue,
  build(lang) {
    const index = localise(data, lang);
    const words = { ...localiseMetric(metric, lang), locale: lang };
    const fmt = (value) => formatValue(value, words);
    const eu = euAggregate(index);
    const second = (value) =>
      metric.key === 'dwelling-size' && lang === 'en' ? grouped(Math.round(value * SQUARE_FEET), { locale: lang }) : null;
    return {
      period: periodLabel(index.latestYear, { locale: lang }),
      /** Bij de kop van de deelafbeelding: "6.2%", "37.3 hours". */
      figure: eu ? { text: `${fmt(eu.total)}${words.unitShort ?? ''}`, unit: words.unitShort ? '' : words.unit } : null,
      ticks: metric.bands.slice(0, -1).map((band) => fmt(band.until)),
      classes: metric.bands.length,
      publisher: index.source.publisher,
      sourceText: `${index.source.publisher}, ${index.source.dataset}`,
      rows: index.countries.map((row) => ({
        code: row.code,
        name: row.name,
        value: row.total,
        text: fmt(row.total),
        second: second(row.total),
        raw: [row.total, row.year],
        band: bandOf(row.total, metric.bands),
        older: row.year === index.latestYear ? null : periodShort(row.year, { locale: lang }),
      })),
      reference: eu
        ? { name: mapImageCopy(lang).eu, value: eu.total, text: fmt(eu.total), second: second(eu.total), raw: [eu.total, eu.year] }
        : null,
    };
  },
});

/**
 * De wettelijke leeftijd van de Commissie, voor mannen en vrouwen in eigen kolommen. De kleur, de
 * volgorde en het getal op de kaart zijn die van mannen; vrouwen zitten nergens hoger. Er is geen
 * Europees cijfer, dus geen regel met de EU en op de deelafbeelding de leeftijd die het vaakst
 * voorkomt.
 */
const legal = {
  page: '/retirement-age/',
  hue: STAGES.legal,
  build(lang) {
    const index = localise(legalData, lang);
    const facts = legalAgeFacts(index);
    const copy = legalCopy(lang);
    const { map } = legalPageCopy(lang);
    return {
      period: facts.year,
      figure: { text: copy.short(facts.common.age), unit: map.unit, caption: map.caption(facts) },
      ticks: LEGAL_TICKS.map(String),
      classes: LEGAL_BANDS.length,
      publisher: index.source.publisher,
      sourceText: `${index.source.publisher}, MISSOC (${index.asOf}), CC BY 4.0`,
      alt: map.alt(facts),
      rows: index.countries.map((row) => ({
        code: row.code,
        name: row.name,
        value: months(row.men),
        text: copy.short(row.men),
        second: copy.short(row.women),
        /** Op de kaart zelf, waar "66y 4m" niet in een land past: het jaar, en klein eronder de maanden. */
        label: { text: String(row.men[0]), extra: row.men[1] ? copy.mapMonths(row.men[1]) : '' },
        raw: [row.men, row.women],
        band: bandFor(row.men),
        older: null,
      })),
      reference: null,
    };
  },
};

/**
 * Waar de wettelijke leeftijd in één jaar omhooggaat, bij het artikel daarover. Een andere tekening
 * dan de rest: de kleur is de stap in maanden, landen zonder stap zijn grijs (`band: null`), en de
 * lijst ernaast zegt van welke leeftijd naar welke. Alles wat alleen op deze tekening staat zit in
 * `steps`; scripts/build-maps.mjs kiest daaraan de vorm.
 *
 * Eigen kleuren, lichter dan de zes van de metriek. Hier is het nieuws wélke landen gekleurd zijn,
 * en de donkerste twee van die zes vallen op het podium bijna weg.
 */
const STEP_SIZES = [1, 2, 3, 6, 12];
const STEP_RAMP = [[0.62, 0.13, 66], [0.7, 0.145, 73], [0.78, 0.15, 81], [0.87, 0.14, 91], [0.95, 0.08, 100]].map((stop) => oklchHex(...stop));
const rise = (data, page) => ({
  page,
  hue: STAGES.legal,
  build(lang) {
    const facts = legalRise(localise(data, lang));
    const copy = legalCopy(lang);
    const words = riseCopy(lang);
    /** Hoe groter de stap, hoe lichter. */
    const bandOfStep = (step) => {
      const at = STEP_SIZES.indexOf(step);
      if (at < 0) throw new Error(`De kaart van ${facts.year} heeft geen kleur voor een stap van ${step} maanden.`);
      return at;
    };
    return {
      period: String(facts.year),
      figure: words.map.figure(facts),
      caption: words.map.caption(facts),
      ramp: STEP_RAMP,
      ticks: STEP_SIZES.map(String),
      classes: STEP_SIZES.length,
      publisher: data.base.publisher,
      sourceText: words.map.source(facts),
      alt: words.map.alt(facts),
      rows: facts.rows.map((row) => {
        const sizes = [...new Set(row.lines.map((line) => line.step))].sort((a, b) => a - b);
        const [first] = row.lines;
        return {
          code: row.code,
          name: row.name,
          value: row.step,
          text: row.step ? `+${row.step}` : '',
          second: null,
          /** "+2", en bij een verhoging voor één groep klein eronder voor wie. */
          label: row.step ? { text: `+${sizes.join('–')}`, extra: row.lines.length === 1 && first.who !== 'both' ? words.who[first.who] : '' } : null,
          raw: [row.men, row.women, row.rise?.men ?? null, row.rise?.women ?? null],
          band: row.step ? bandOfStep(row.step) : null,
          older: null,
        };
      }),
      reference: null,
      steps: {
        legend: words.map.legend,
        legendSizes: STEP_SIZES.map((size) => ({ size, band: bandOfStep(size) })),
        still: words.map.still,
        outside: words.map.outside,
        head: words.map.head(facts),
        lines: facts.groups.flatMap(({ step, lines }) =>
          lines.map((line) => ({
            name: line.name,
            who: words.who[line.who] ?? '',
            from: copy.short(line.from),
            to: copy.short(line.to),
            step: `+${step}`,
            band: bandOfStep(step),
          })),
        ),
        restTitle: words.map.rest(facts),
        rest: facts.still.map((row) => ({ name: row.name, age: words.pair(row.men, row.women) })),
      },
    };
  },
});

/** De mediaan van de ECB. Klassen in euro's; de grenzen staan ook in de legenda. */
const WEALTH_BANDS = [{ until: 75000 }, { until: 125000 }, { until: 175000 }, { until: 250000 }, { until: 400000 }, { until: Infinity }];
const wealth = {
  page: '/wealth/',
  hue: STAGES.money,
  build(lang) {
    const index = localise(wealthData, lang);
    const fmt = (value) => euro(value, { compact: true, locale: lang });
    const latest = index.latestPeriod;
    const area = index.euroArea;
    return {
      period: periodLabel(latest, { locale: lang }),
      figure: null,
      ticks: WEALTH_BANDS.slice(0, -1).map((band) => fmt(band.until)),
      classes: WEALTH_BANDS.length,
      publisher: 'ECB',
      sourceText: 'European Central Bank, Distributional Wealth Accounts',
      rows: index.countries.map((row) => ({
        code: shapeCode(row.area),
        name: row.name,
        value: row.median,
        text: fmt(row.median),
        second: null,
        raw: [row.median, row.period],
        band: bandOf(row.median, WEALTH_BANDS),
        older: row.period === latest ? null : periodShort(row.period, { locale: lang }),
      })),
      /** De eurozone komt een kwartaal later uit; een lijn uit een ander kwartaal hoort er niet tussen. */
      reference:
        area && area.period === latest
          ? { name: mapImageCopy(lang).euroArea, value: area.median, text: fmt(area.median), second: null, raw: [area.median, area.period] }
          : null,
    };
  },
};

/** De volgorde telt: heeft een pagina meer dan één kaart, dan is de eerste haar deelafbeelding. */
const MAPS = {
  'leaving-home': eurostat(leavingHome, leavingHomeData, '/leaving-home/'),
  'household-size': eurostat(householdSize, householdSizeData, '/household-size/'),
  'dwelling-size': eurostat(dwellingSize, dwellingSizeData, '/dwelling-size/'),
  'working-life': eurostat(workingLife, workingLifeData, '/working-life/'),
  'working-hours': eurostat(workingHours, workingHoursData, '/working-hours/'),
  unemployment: eurostat(unemployment, unemploymentData, '/unemployment/'),
  'unemployment-under25': eurostat(under25, under25Data, '/unemployment/by-age/'),
  'retirement-age': legal,
  'retirement-age-2027': rise(rise2027Data, '/notes/retirement-age-2027/'),
  'pension-age': eurostat(pensionAge, pensionAgeData, '/pension-age/'),
  'healthy-years': eurostat(healthyYears, healthyYearsData, '/healthy-years/'),
  'first-child': eurostat(firstChild, firstChildData, '/first-child/'),
  wealth,
};

export const MAP_KEYS = Object.keys(MAPS);

/** Alles wat er op één kaartafbeelding staat, en wat de pagina erover zegt. */
export function mapSpec(key, lang) {
  const map = MAPS[key];
  if (!map) throw new Error(`Geen kaartafbeelding "${key}". Bekend: ${MAP_KEYS.join(', ')}.`);
  const copy = mapImageCopy(lang);
  const words = copy.items[key];
  const facts = map.build(lang);

  /** Van hoog naar laag, en bij een gelijke stand op naam: zo leest een ranglijst. */
  const rows = [...facts.rows].sort((a, b) => b.value - a.value || a.name.localeCompare(b.name, lang));
  /**
   * De uitersten, met elk land dat erop staat: "67 in Denemarken" is niet het hele verhaal als
   * drie andere landen ook op 67 staan. Landen met een ouder jaar doen niet mee (CLAUDE.md, les 4).
   */
  const current = rows.filter((row) => !row.older);
  const extreme = (row) => ({ text: row.text, names: current.filter((other) => other.text === row.text).map((other) => other.name) });
  const sub = words.sub.replace('{period}', facts.period);
  const [high, low] = [extreme(current[0]), extreme(current[current.length - 1])];

  const spec = {
    key,
    lang,
    page: map.page,
    hue: map.hue,
    file: `${words.file}.jpg`,
    title: words.title,
    sub,
    /** Staat de periode al in de ondertitel, dan komt hij er niet nog een keer achter. */
    periodInSub: sub !== words.sub,
    columns: words.columns ?? null,
    ...facts,
    rows,
    low,
    high,
    alt: facts.alt ?? copy.alt({ title: words.title, period: facts.period, count: rows.length, low, high }),
  };

  /**
   * Over de cijfers zelf en de vaste tekst, niet over de opgemaakte periode: maandnamen komen
   * uit de browser of uit Node, en die schrijven "Sep" niet in elke versie hetzelfde. Dan zou
   * Vercel een kaart weigeren die gewoon klopt.
   */
  const drawn = (row) => (row ? [row.code ?? '', row.name, row.raw] : null);
  const signature = createHash('sha1')
    .update(
      JSON.stringify([
        DESIGN, spec.file, spec.title, words.sub, spec.columns, spec.sourceText, map.hue, spec.ticks, spec.rows.map(drawn), drawn(spec.reference),
        ...(spec.steps ? [spec.steps, spec.ramp] : []),
      ]),
    )
    .digest('hex')
    .slice(0, 12);

  return { ...spec, signature };
}

/** Het adres van de afbeelding, zonder domein. */
export const mapPath = (spec) => `/maps/${spec.file}`;

/**
 * De afbeelding zoals het script hem gemaakt heeft, of een fout als hij bij oudere cijfers
 * hoort. Zie "het slot" hierboven.
 */
export function madeImage(spec) {
  const found = made.images[`${spec.lang}/${spec.key}`];
  if (found?.signature !== spec.signature) {
    throw new Error(
      `De kaartafbeelding van ${spec.key} (${spec.lang}) hoort bij ${found ? 'oudere cijfers of een oudere tekst' : 'niets: hij is nog niet gemaakt'}. Draai npm run maps.`,
    );
  }
  return { path: mapPath(spec), width: MAP_WIDTH, height: MAP_HEIGHT, bytes: found.bytes };
}

/** De kaarten van één pagina, de deelafbeelding eerst. */
export const mapsOf = (page) => MAP_KEYS.filter((key) => MAPS[key].page === page);

/**
 * Is de deelafbeelding van deze kaart de deelafbeelding die er nu ligt? Verhuist een kaart naar
 * een andere pagina, dan houdt de oude pagina anders haar oude plaatje: dat gebeurde op 26 december
 * 2026 bijna met /pension-age/, waar de kaart van de wettelijke leeftijd was blijven staan.
 */
export function cardIsMade(spec, images = made.images) {
  const card = cardPath(spec.page, spec.lang);
  return (images[`${spec.lang}/${spec.key}`]?.card?.path ?? null) === (card.key === spec.key ? card.path : null);
}

/** De deelafbeelding van een pagina, of null als die pagina geen kaart heeft. */
export function cardPath(page, lang) {
  const [key] = mapsOf(page);
  if (!key) return null;
  const slug = page.replace(/^\/|\/$/g, '').replace(/\//g, '-');
  return { key, path: `/og/${lang === 'en' ? '' : `${lang}-`}${slug}.jpg` };
}
