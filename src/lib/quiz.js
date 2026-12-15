/**
 * De tien quizvragen, gerekend uit dezelfde data als de pagina's.
 *
 * Dit bestand rekent niets nieuws uit. Het roept `ranked()` aan — dezelfde functie
 * die de landentabel vult — zodat een antwoord hier niet kan afwijken van de pagina
 * waar het vandaan komt. Dat is de hele reden dat de quiz geen eigen gegevens heeft
 * en geen eigen poort nodig heeft: er is geen tweede berekening om tegen te
 * controleren.
 *
 * `ranked()` neemt alleen landen op hun eigen laatste jaar mee. Een land dat is
 * gestopt met leveren valt er dus uit en kan geen antwoord zijn — dezelfde regel die
 * CLAUDE.md als les 4 vastlegt.
 *
 * Alleen op de server. Dit importeert tien JSON-bestanden; belandt het in een
 * clientscript, dan staat de hele dataset in de browser. De pagina leest het in de
 * frontmatter en zet alleen de vragen in de HTML.
 */
import { ranked, formatValue } from './metric.js';
import { euro } from './wealth.js';
import { STAGES } from './hue.js';
import { DEFAULT_LOCALE } from './locales.js';
import { localise } from './country-names.js';
import { localiseMetric } from './metric-names.js';
import { ui } from './ui.js';

import leavingHome from './metrics/leaving-home.js';
import workingLife from './metrics/working-life.js';
import workingHours from './metrics/working-hours.js';
import householdSize from './metrics/household-size.js';
import dwellingSize from './metrics/dwelling-size.js';
import healthyYears from './metrics/healthy-years.js';
import firstChild from './metrics/first-child.js';
import pensionAge from './metrics/pension-age.js';
import unemployment from './metrics/unemployment.js';

import leavingHomeData from '../../data/leaving-home/index.json';
import workingLifeData from '../../data/working-life/index.json';
import workingHoursData from '../../data/working-hours/index.json';
import householdSizeData from '../../data/household-size/index.json';
import dwellingSizeData from '../../data/dwelling-size/index.json';
import healthyYearsData from '../../data/healthy-years/index.json';
import firstChildData from '../../data/first-child/index.json';
import pensionAgeData from '../../data/pension-age/index.json';
import unemploymentData from '../../data/unemployment/index.json';
import wealthData from '../../data/wealth/index.json';

/**
 * Welke kant van de ranglijst de vraag opgaat, per metriek.
 *
 * Dit is een redactiekeuze, geen toeval: bij vermogen is "wie heeft het meest" de
 * vraag die mensen stellen, bij werkloosheid "waar is het het hoogst", en bij
 * gezonde jaren juist "waar leven mensen het langst gezond". Door het hier vast te
 * leggen in plaats van te loten, is de quiz bij elke build dezelfde en kan de poort
 * hem nalezen.
 */
const QUESTIONS = [
  { key: 'leavingHome', metric: leavingHome, index: leavingHomeData, end: 'high' },
  { key: 'householdSize', metric: householdSize, index: householdSizeData, end: 'high' },
  { key: 'dwellingSize', metric: dwellingSize, index: dwellingSizeData, end: 'high' },
  { key: 'workingHours', metric: workingHours, index: workingHoursData, end: 'high' },
  { key: 'workingLife', metric: workingLife, index: workingLifeData, end: 'high' },
  { key: 'unemployment', metric: unemployment, index: unemploymentData, end: 'high' },
  { key: 'pensionAge', metric: pensionAge, index: pensionAgeData, end: 'low' },
  { key: 'healthyYears', metric: healthyYears, index: healthyYearsData, end: 'high' },
  { key: 'firstChild', metric: firstChild, index: firstChildData, end: 'high' },
];

/**
 * Een vaste, niet-toevallige keuze uit een lijst.
 *
 * `Math.random()` zou betekenen dat elke build een andere quiz geeft en dat de poort
 * niets kan natrekken. Deze hash hangt alleen van de sleutel af, dus dezelfde data
 * geeft altijd dezelfde afleiders — en nieuwe data geeft vanzelf nieuwe.
 */
function seeded(key) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/**
 * Drie afleiders plus het juiste antwoord, door elkaar.
 *
 * De afleiders komen uit de acht landen die het dichtst bij het antwoord staan. Dat
 * maakt de vraag moeilijk maar eerlijk: wie de volgorde kent wint, wie gokt niet.
 * Een afleider uit de andere kant van de ranglijst zou de vraag weggeven.
 */
function optionsFor(rankedList, answer, key, id = (c) => c.code) {
  const rest = rankedList.filter((c) => id(c) !== id(answer)).slice(0, 8);
  const random = seeded(key);
  const picked = [];
  const pool = [...rest];
  while (picked.length < 3 && pool.length) {
    picked.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  }

  /*
   * Een vraag met minder dan vier antwoorden is kapot, en ze ging stil de deur uit:
   * de vermogensrijen heten `area` en niet `code`, dus het filter hierboven vergeleek
   * undefined met undefined, hield niets over, en vraag 10 toonde alleen Luxemburg.
   * Simeon vond het door de quiz uit te spelen; geen enkele controle zag het. Vandaar
   * dat dit nu de bouw breekt in plaats van een vraag met één knop op te leveren.
   */
  if (picked.length < 3) {
    throw new Error(`quiz: ${key} levert ${picked.length} afleiders in plaats van 3 — klopt de sleutel waarop gefilterd wordt?`);
  }

  const all = [answer, ...picked];
  /** Dezelfde seed schudt de volgorde, zodat het antwoord niet altijd vooraan staat. */
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all;
}

/** Eén vraag uit een Eurostat-metriek. */
function question({ key, metric: rawMetric, index, end }, lang) {
  const metric = localiseMetric(rawMetric, lang);
  const cfg = { ...metric, locale: lang };
  const list = ranked(localise(index, lang));
  if (list.length < 4) return null;

  /** `ranked()` loopt van laag naar hoog. */
  const ordered = end === 'high' ? [...list].reverse() : list;
  const answer = ordered[0];

  return {
    key,
    path: metric.path,
    hue: metric.hue,
    prompt: ui(lang).quiz.questions[key],
    options: optionsFor(ordered, answer, key + answer.code).map((c) => ({
      code: c.code,
      name: c.name,
    })),
    answer: answer.code,
    answerName: answer.name,
    value: `${formatValue(answer.total, cfg)}${metric.unitShort ?? metric.unit ? ` ${metric.unitShort ?? metric.unit}` : ''}`,
    countries: list.length,
  };
}

/**
 * Vermogen komt van de ECB en heeft geen beschrijving in src/lib/metrics: de
 * landenrijen hebben `median` in plaats van `total`, dus de rekensom staat hier één
 * keer uitgeschreven — net als in catalogue.js, en om dezelfde reden.
 */
function wealthQuestion(lang) {
  const named = localise(wealthData, lang);
  const list = named.countries
    .filter((c) => typeof c.median === 'number')
    .sort((a, b) => b.median - a.median);
  if (list.length < 4) return null;

  const answer = list[0];
  return {
    key: 'wealth',
    path: '/wealth/',
    hue: STAGES.money,
    prompt: ui(lang).quiz.questions.wealth,
    options: optionsFor(list, answer, 'wealth' + answer.area, (c) => c.area).map((c) => ({
      code: c.area,
      name: c.name,
    })),
    answer: answer.area,
    answerName: answer.name,
    value: euro(answer.median, { compact: true, locale: lang }),
    countries: list.length,
  };
}

const perLang = new Map();

/**
 * De tien vragen in de taal van de pagina, met een cache per taal.
 *
 * De cache is geen snelheidstruc maar een belofte: dezelfde taal geeft hetzelfde
 * object, zodat twee aanroepen op één pagina niet twee keer kunnen afwijken — en
 * dus niet twee verschillende quizzen kunnen opleveren.
 */
export function quiz(lang = DEFAULT_LOCALE) {
  if (perLang.has(lang)) return perLang.get(lang);
  const built = [...QUESTIONS.map((q) => question(q, lang)), wealthQuestion(lang)].filter(Boolean);
  perLang.set(lang, built);
  return built;
}
