/**
 * Per dataset: waar het vandaan komt, wat de uitgever er zelf over zegt, wat wij
 * ermee doen, hoe ver het reikt en wanneer het ververst is.
 *
 * Net als src/lib/catalogue.js rekent dit niets zelf uit. Elk veld komt uit het
 * `source`-blok dat de pipeline meeschrijft, uit de index zelf, of uit de
 * beschrijving in src/lib/metrics. De definitie is die van de uitgever, woordelijk
 * — niet onze samenvatting ervan. Dat is het hele punt van deze pagina: een lezer
 * moet kunnen nagaan of wij de bron goed gelezen hebben.
 *
 * Alleen op de server: dit importeert zeven JSON-bestanden.
 */
import { headline, staleCountries, currentCountries } from './metric.js';
import { localiseMetric } from './metric-names.js';
import { localise } from './country-names.js';
import { DEFAULT_LOCALE } from './locales.js';
import { ui } from './ui.js';
import { periodLabel } from './period.js';
import { formatPeriod } from './wealth.js';
import { STAGES } from './hue.js';
import { legalCopy } from './legal-age-copy.js';

import leavingHome from './metrics/leaving-home.js';
import workingLife from './metrics/working-life.js';
import workingHours from './metrics/working-hours.js';
import householdSize from './metrics/household-size.js';
import dwellingSize from './metrics/dwelling-size.js';
import healthyYears from './metrics/healthy-years.js';
import firstChild from './metrics/first-child.js';
import pensionAge from './metrics/pension-age.js';
import unemployment from './metrics/unemployment.js';
import unemploymentUnder25 from './metrics/unemployment-under25.js';

import leavingHomeData from '../../data/leaving-home/index.json';
import workingLifeData from '../../data/working-life/index.json';
import workingHoursData from '../../data/working-hours/index.json';
import householdSizeData from '../../data/household-size/index.json';
import dwellingSizeData from '../../data/dwelling-size/index.json';
import healthyYearsData from '../../data/healthy-years/index.json';
import firstChildData from '../../data/first-child/index.json';
import pensionAgeData from '../../data/pension-age/index.json';
import unemploymentData from '../../data/unemployment/index.json';
import unemploymentUnder25Data from '../../data/unemployment-under25/index.json';
import partTimeShareData from '../../data/part-time-share/index.json';
import actualHoursData from '../../data/working-hours-actual/index.json';
import roomsData from '../../data/rooms-per-person/index.json';
import exitAgeData from '../../data/exit-age/index.json';
import retirementData from '../../data/retirement-age/index.json';
import legalData from '../../data/legal-retirement-age/index.json';
import wealthData from '../../data/wealth/index.json';
import wealthCheck from '../../data/wealth-validation.json';
import wealthAgeData from '../../data/wealth-age/index.json';
import wealthAgeCheck from '../../data/wealth-age-validation.json';

/** Eurostat levert zijn definitie als HTML. Hier wordt het gewone tekst. */
function plain(html) {
  if (!html) return null;
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

/** "2026-04-16T23:00:00+0200" en "2026-10-24T16:49:53.624Z" worden allebei 2026-04-16. */
function day(stamp) {
  if (!stamp) return null;
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(String(stamp));
  return match ? match[1] : null;
}

function eurostat(rawMetric, rawIndex, lang) {
  /**
   * De woorden en de landnamen in de taal van de pagina, vóórdat er iets uit gelezen
   * wordt. Dit blok leest `metric.label`, `metric.unit` en de lenslabels, en `stale`
   * hieronder leest landnamen — alle vier dingen die per taal verschillen.
   */
  const metric = localiseMetric(rawMetric, lang);
  const index = localise(rawIndex, lang);

  const source = index.source ?? {};
  const { countries, year } = headline(index);
  const stale = staleCountries(index);

  /**
   * Tellen binnen dezelfde verzameling als `countries` hierboven, anders komt er
   * "32 of 31" te staan: landen die achterlopen dragen hun breukvlag nog wel.
   */
  const broken = currentCountries(index).filter((country) => country.breaks?.includes(index.lastBreak));

  /**
   * Landen met een breuk op een ánder moment dan de laatste. Bij de jaarreeksen is dat
   * er geen: Eurostat herzag in 2021 alles tegelijk. Werkloosheid breekt per land, en
   * zonder dit getal zou hier "1 van de 30 landen draagt een vlag" staan terwijl het er
   * twee zijn met twee verschillende data.
   */
  const alsoBroken = currentCountries(index).filter(
    (country) => (country.breaks?.length ?? 0) > 0 && !country.breaks.includes(index.lastBreak),
  );

  return {
    key: metric.key,
    label: metric.label,
    path: metric.path,
    hue: metric.hue,

    publisher: source.publisher ?? 'Eurostat',
    dataset: source.dataset ?? null,
    doi: source.doi ?? null,
    metadata: source.metadata ?? null,
    api: source.url ?? null,

    /** Hoe de uitgever het zelf noemt, en hoe hij het zelf definieert. */
    sourceLabel: source.label ?? null,
    definition: plain(source.definition),

    unit: metric.unit,
    decimals: metric.decimals,
    lenses: (metric.lenses ?? []).map((lens) => lens.label),

    countries,
    /**
     * Als leesbare naam en niet als code: werkloosheid staat op "2026-08", en dat hoort
     * "August 2026" te zijn zodra het in een zin belandt. Bij de jaarreeksen verandert
     * `periodLabel()` niets. Vermogen doet dit al met `formatPeriod()` hieronder.
     */
    year: periodLabel(year, { locale: lang }),
    firstYear: index.years?.length ? periodLabel(index.years[0], { locale: lang }) : null,
    lastYear: index.years?.length ? periodLabel(index.years[index.years.length - 1], { locale: lang }) : null,
    /**
     * Vier werkelijk verschillende gevallen, en ze vragen vier verschillende zinnen.
     * Eén sjabloon eroverheen leverde "0 of 32 countries carry a break flag in "
     * voor een reeks zonder breuk, en "no series break is published" voor een reeks
     * waar de breuk in het laatste jaar valt. Allebei onwaar.
     *
     * `single-year` is het vierde geval, en het moest apart: woninggrootte en
     * pensioenleeftijd hebben één jaargang. Die hebben geen breuk, maar "de hele
     * reeks vanaf 2023 is vergelijkbaar" zeggen over één jaar is een lege belofte.
     */
    comparability: index.years?.length === 1
      ? { kind: 'single-year', year: periodLabel(index.years[0], { locale: lang }) }
      : !index.lastBreak
        ? { kind: 'unbroken', from: periodLabel(index.comparableSince ?? index.years?.[0] ?? null, { locale: lang }) }
        : index.comparableSince
          ? {
              kind: 'since',
              since: periodLabel(index.comparableSince, { locale: lang }),
              year: periodLabel(index.lastBreak, { locale: lang }),
              broken: broken.length,
              /*
               * Eén jaar na de breuk is nog geen venster (5 december 2026). Arbeidsuren en
               * deeltijd breken in 2024 en lopen tot 2025: "comparable since 2025" klopte, maar
               * zei er niet bij dat er dan niets over tijd te vergelijken valt. De poort
               * (validate-metrics) zegt dat wel: "geen vergelijkbaar venster".
               */
              alone: index.comparableSince === index.years?.[index.years.length - 1],
              others: alsoBroken.length,
              /*
               * Op volgorde (5 december 2026). In landvolgorde stond er "2005, 2006, 2013, 2021,
               * 2007, …": 26 jaartallen die niemand kan lezen. De codes zijn "2021" of "2023-06",
               * binnen één dataset steeds dezelfde vorm, dus een gewone sortering klopt.
               */
              otherYears: [...new Set(alsoBroken.flatMap((country) => country.breaks))]
                .sort()
                .map((p) => periodLabel(p, { locale: lang }))
                .join(', '),
            }
          : { kind: 'break-at-end', year: periodLabel(index.lastBreak, { locale: lang }), broken: broken.length },

    stale: stale.map((country) => ({ name: country.name, year: periodLabel(country.year, { locale: lang }) })),

    published: day(source.eurostatUpdated),
    fetched: day(source.fetchedOn),
  };
}

/**
 * Het deeltijdaandeel, Eurostat `lfsa_eppga` (5 december 2026). Een eigen dataset maar geen
 * eigen metriekpagina: het staat in het artikel over de voltijdweek en als vraag op
 * /working-hours/. Daar wijst dit blok heen, en niet naar het artikel: dat is alleen Engels,
 * en een link naar /nl/notes/… zou op de Nederlandse pagina een 404 zijn.
 *
 * Een beschrijving hier en niet in src/lib/metrics, net als de uittreedleeftijd hieronder:
 * een bestand daar hoort bij een kaart, met klassegrenzen en kaartwoorden, en die kaart
 * is er niet. De voltijd- en deeltijduren uit hetzelfde artikel hebben geen eigen blok: ze
 * zijn `lfsa_ewhuis`, met dezelfde definitie, dekking en uitgave als het blok van de
 * werkuren (zie data/sources.md).
 */
function partTimeShare(lang) {
  const t = ui(lang).rankTable;
  return {
    key: 'part-time-share',
    label: lang === 'nl' ? 'Deeltijdwerk' : 'Part-time work',
    path: '/working-hours/',
    hue: workingHours.hue,
    unit: lang === 'nl' ? 'procentpunt' : 'percentage points',
    unitOne: lang === 'nl' ? 'procentpunt' : 'percentage point',
    unitShort: '%',
    decimals: 1,
    lenses: [
      { key: 'total', label: t.everyone },
      { key: 'men', label: t.men },
      { key: 'women', label: t.women },
    ],
  };
}

/**
 * De werkelijk gewerkte uren, Eurostat `lfsa_ewhais` (26 december 2026): de zusterreeks van de
 * gebruikelijke werkweek. Staat in de tweede tabel op /working-hours/ en in het artikel over de
 * voltijdweek.
 */
function actualHours(lang) {
  const nl = lang === 'nl';
  const t = ui(lang).rankTable;
  return {
    key: 'working-hours-actual',
    label: nl ? 'Werkelijk gewerkte uren' : 'Hours actually worked',
    path: '/working-hours/',
    hue: workingHours.hue,
    unit: nl ? 'uur' : 'hours',
    unitOne: nl ? 'uur' : 'hour',
    unitShort: '',
    decimals: 1,
    lenses: [
      { key: 'total', label: t.everyone },
      { key: 'men', label: t.men },
      { key: 'women', label: t.women },
    ],
  };
}

/**
 * Kamers per persoon, Eurostat `ilc_lvho04` (5 december 2026). Net als het deeltijdaandeel
 * een eigen dataset zonder eigen pagina: het staat in het artikel over woninggrootte, onder
 * en boven de armoedegrens. Het blok wijst naar /dwelling-size/, want het artikel is alleen
 * Engels. De oppervlakte per inkomensvijfde heeft geen eigen blok: dat is `ilc_lvho32`, met
 * dezelfde definitie, dekking en uitgave als het blok van de woninggrootte.
 */
function roomsPerPerson(lang) {
  const nl = lang === 'nl';
  return {
    key: 'rooms-per-person',
    label: nl ? 'Kamers per persoon' : 'Rooms per person',
    path: '/dwelling-size/',
    hue: dwellingSize.hue,
    unit: nl ? 'kamers' : 'rooms',
    unitOne: nl ? 'kamer' : 'room',
    unitShort: '',
    decimals: 1,
    lenses: [
      { key: 'total', label: ui(lang).rankTable.everyone },
      { key: 'poor', label: nl ? 'Onder de armoedegrens' : 'Below the poverty line' },
      { key: 'rest', label: nl ? 'Erboven' : 'Above it' },
    ],
  };
}

/**
 * Vermogen heeft geen `source`-blok met velden: de ECB-pipeline schrijft er een
 * enkele regel. Wat hier staat komt uit de index en uit de poort; de vaste teksten
 * (uitgever, API) zijn namen, geen cijfers.
 */
function wealth(lang) {
  return {
    key: 'wealth',
    label: 'Wealth',
    path: '/wealth/',
    hue: STAGES.money,

    publisher: 'European Central Bank',
    dataset: 'DWA (Distributional Wealth Accounts)',
    doi: null,
    metadata: 'https://www.ecb.europa.eu/stats/ecb_statistics/governance_and_quality_framework/html/usage_policy.en.html',
    api: 'https://data-api.ecb.europa.eu/service/data/DWA',

    sourceLabel: String(wealthData.source ?? 'Distributional Wealth Accounts'),
    /**
     * Geen definitie. De pipeline haalt er geen op bij de ECB, en de pagina belooft
     * dat wat er staat een citaat van de uitgever is. Een samenvatting van mijzelf
     * onder dat kopje zetten zou die belofte breken.
     */
    definition: null,

    unit: 'euro',
    decimals: 0,
    lenses: ['Median', 'Mean', 'Homeowners', 'Renters'],

    countries: wealthCheck.countries,
    year: formatPeriod(wealthData.latestPeriod),
    firstYear: null,
    lastYear: null,
    /** De ECB publiceert geen reeksbreuken bij deze rekeningen. */
    comparability: { kind: 'none' },
    stale: [],

    quarters: wealthCheck.quarters,
    published: null,
    fetched: day(wealthData.generated),
    checked: wealthCheck.checkedOn,
  };
}

/**
 * De ECB-enquête onder /wealth/by-age/. Dezelfde uitgever als de rekeningen hierboven
 * en toch een eigen regel, want het is **een andere meting**, met een eigen veldwerk per
 * land. Dat verschil is op de site de reden dat
 * de leeftijdscijfers in een eigen paneel staan, en het hoort dus ook hier te staan en
 * niet als voetnoot bij vermogen.
 */
function wealthAge(lang) {
  const maanden = wealthAgeData.countries.flatMap((c) => [c.fieldwork.from, c.fieldwork.to]).sort();

  return {
    key: 'wealth-age',
    label: ui(lang).wealthTop.ageLink,
    path: '/wealth/by-age/',
    hue: STAGES.money,

    publisher: wealthAgeData.source.publisher,
    dataset: `${wealthAgeData.source.survey}, wave ${wealthAgeData.source.wave}`,
    doi: null,
    metadata: 'https://www.ecb.europa.eu/stats/ecb_surveys/hfcs/html/index.en.html',
    api: null,

    sourceLabel: wealthAgeData.source.tables,
    /** Woordelijk de definitie van de uitgever, want juist die wijkt af van de reeks erboven. */
    definition: wealthAgeData.source.definition,

    unit: 'euro',
    decimals: 0,
    lenses: ['Median', 'Average'],

    countries: wealthAgeData.countries.length,
    year: `wave ${wealthAgeData.source.wave}`,
    firstYear: null,
    lastYear: null,
    /**
     * Geen tijdreeks maar één golf, en het veldwerk loopt per land uiteen. Een eigen
     * geval, omdat "geen breuk" hier zou klinken als "de hele reeks is vergelijkbaar"
     * terwijl er geen reeks is.
     */
    comparability: {
      kind: 'survey-wave',
      wave: wealthAgeData.source.wave,
      from: maanden[0],
      to: maanden[maanden.length - 1],
      countries: wealthAgeData.countries.length,
    },
    stale: [],

    published: null,
    fetched: day(wealthAgeData.source.fetchedOn),
    checked: wealthAgeCheck.checkedOn,
    figuresChecked: wealthAgeCheck.figuresChecked,
  };
}

/**
 * De OECD-reeks onder /pension-age/. Geen eigen pagina, wel een eigen dataset: hij
 * heeft een eigen bron, een eigen poort en een eigen bronvermelding, dus hij hoort
 * hier te staan en niet verstopt onder de Eurostat-regel erboven.
 *
 * Deze bron heeft geen totaal, alleen mannen en vrouwen — dat staat bij "wat we per
 * land lezen", zodat het niet alleen op de pagina zelf te vinden is.
 */
function oecd(lang) {
  const source = exitAgeData.source ?? {};
  const years = exitAgeData.years ?? [];

  return {
    key: 'exit-age',
    label: lang === 'nl' ? 'Uittredingsleeftijd' : 'Exit age',
    path: '/pension-age/#exit-age',
    hue: pensionAge.hue,

    publisher: source.publisher ?? 'OECD',
    dataset: source.dataset ?? null,
    doi: null,
    metadata: source.terms ?? null,
    api: source.url ?? null,

    sourceLabel: source.name ?? null,
    definition: plain(source.description),

    unit: 'years',
    decimals: 1,
    /** Geen "Everyone": de OECD publiceert geen totaal. De namen uit ui.json, zoals de tabellen ze schrijven. */
    lenses: [ui(lang).rankTable.men, ui(lang).rankTable.women],

    countries: exitAgeData.countriesAtLatestYear,
    year: exitAgeData.latestYear,
    firstYear: years[0] ?? null,
    lastYear: years[years.length - 1] ?? null,
    /** Geen enkele waarneming is gevlagd; validate-oecd.mjs valt om zodra dat verandert. */
    comparability: { kind: 'unbroken', from: years[0] ?? null },

    stale: (exitAgeData.countries ?? [])
      .filter((country) => country.year !== exitAgeData.latestYear)
      .map((country) => ({ name: country.name, year: country.year })),

    published: null,
    fetched: day(source.fetchedOn),
  };
}

/**
 * De wettelijke pensioenleeftijd van de Europese Commissie (26 december 2026). De enige bron hier
 * die tekst levert in plaats van cijfers: de leeftijden zijn door ons gelezen, en dat staat erbij
 * omdat de licentie (CC BY 4.0) en de lezer daar allebei recht op hebben.
 */
function legalAges(lang) {
  const { source, asOf, countries } = legalData;
  const t = ui(lang).rankTable;

  return {
    key: 'legal-retirement-age',
    label: legalCopy(lang).label,
    path: '/retirement-age/',
    hue: STAGES.legal,

    publisher: source.publisher,
    dataset: 'MISSOC',
    doi: null,
    metadata: source.archive,
    api: null,
    /** Geen vraag aan een API maar één spreadsheet. */
    file: source.url,

    sourceLabel: `${source.name}: ${source.topic}`,
    definition: null,

    unit: 'years',
    decimals: 0,
    lenses: [t.men, t.women],

    countries: countries.length,
    year: asOf,
    firstYear: null,
    lastYear: null,
    /** Ongeveer twee uitgaven per jaar, en wij lezen alleen de laatste. */
    comparability: { kind: 'edition', asOf },
    stale: [],

    published: null,
    fetched: day(source.fetchedOn),
  };
}

/**
 * De normale pensioenleeftijd van de OECD (5 december 2026), het tweede paneel op
 * /retirement-age/. Een eigen blok om dezelfde reden als de uittreedleeftijd: een eigen
 * maat, een eigen poort (scripts/validate-retirement.mjs) en een eigen ophaaldatum.
 *
 * De definitie is die uit Pensions at a Glance, niet de beschrijving van de database: de
 * database beschrijft zichzelf, niet wat deze maat is. Eén jaar, dus "single-year".
 */
function oecdLegal(lang) {
  const source = retirementData.source ?? {};

  return {
    key: 'retirement-age',
    label: lang === 'nl' ? 'Pensioenleeftijd voor wie nu begint' : 'Retirement age if you start now',
    path: '/retirement-age/#start-now',
    hue: STAGES.legal,

    publisher: source.publisher ?? 'OECD',
    dataset: source.dataset ?? null,
    doi: null,
    /** Het hoofdstuk waar de definitie staat; de API zelf beschrijft deze maat niet. */
    metadata: source.definitionUrl ?? source.terms ?? null,
    api: source.url ?? null,

    sourceLabel: [source.labels?.now, source.labels?.future].filter(Boolean).join(' · ') || null,
    definition: source.definition ?? null,

    unit: 'years',
    decimals: 1,
    /** Geen "Everyone": ook deze maat bestaat alleen per geslacht. */
    lenses: [ui(lang).rankTable.men, ui(lang).rankTable.women],

    countries: retirementData.countries.length,
    year: retirementData.year,
    firstYear: null,
    lastYear: null,
    comparability: { kind: 'single-year', year: retirementData.year },
    stale: [],

    published: null,
    fetched: day(source.fetchedOn),
  };
}

/**
 * Dezelfde volgorde als het paneel in de header.
 *
 * Dit was `export const METHODOLOGY = [...]`, en dat kon per definitie geen taal kennen:
 * een moduleconstante wordt één keer bij import berekend en is tussen alle pagina's van
 * één build gedeeld. Op een Nederlandse pagina stonden hier dus Engelse metrieklabels,
 * Engelse lensnamen en Engelse maandnamen — precies dezelfde fout die `catalogue.js` en
 * `home-countries.js` eerder hadden, en om dezelfde reden niet te zien in een build die
 * slaagt.
 *
 * Eén keer per taal, niet per pagina: /method/, /notes/ en het artikel vragen alle drie
 * dezelfde lijst, en hem drie keer opbouwen leest elke dataset drie keer.
 */
const perLang = new Map();

/**
 * Loopt er een breuk door deze reeks waar de code niet overheen rekent?
 *
 * Eén vraag op één plek (26 december 2026). `/notes/` telde alles wat niet 'unbroken' of
 * 'none' was, dus ook tabellen van één jaar en een enquête per golf. Die hebben geen reeks
 * en dus geen breuk, en er stond "14 van de 17" waar het er 10 waren.
 */
export const carriesBreak = (set) => set.comparability.kind === 'since' || set.comparability.kind === 'break-at-end';

export function methodology(lang = DEFAULT_LOCALE) {
  let found = perLang.get(lang);
  if (!found) {
    found = [
      eurostat(leavingHome, leavingHomeData, lang),
      eurostat(householdSize, householdSizeData, lang),
      eurostat(dwellingSize, dwellingSizeData, lang),
      eurostat(roomsPerPerson(lang), roomsData, lang),
      eurostat(workingLife, workingLifeData, lang),
      eurostat(workingHours, workingHoursData, lang),
      eurostat(partTimeShare(lang), partTimeShareData, lang),
      eurostat(actualHours(lang), actualHoursData, lang),
      eurostat(unemployment, unemploymentData, lang),
      eurostat(unemploymentUnder25, unemploymentUnder25Data, lang),
      legalAges(lang),
      oecdLegal(lang),
      eurostat(pensionAge, pensionAgeData, lang),
      oecd(lang),
      eurostat(healthyYears, healthyYearsData, lang),
      eurostat(firstChild, firstChildData, lang),
      wealth(lang),
      wealthAge(lang),
    ];
    perLang.set(lang, found);
  }
  return found;
}
