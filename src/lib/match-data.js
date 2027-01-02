/**
 * De zes vragen van /which-country/, en de landen die meedoen.
 *
 * Alleen op de server en in de controles: dit leest zes databestanden. Het rekenwerk staat in
 * match.js, en dat bestand gaat wel mee naar de browser.
 *
 * Een land doet mee als het bij alle zes een cijfer voor het laatste jaar heeft. Anders zou een land
 * met een gat op minder vragen worden beoordeeld dan de rest. De lijst komt uit de data.
 */
import { currentCountries } from './metric.js';
import { countryNames } from './country-names.js';
import { localiseMetric } from './metric-names.js';
import { withArticle } from './grammar.js';
import { DEFAULT_LOCALE } from './locales.js';

import leavingHome from './metrics/leaving-home.js';
import householdSize from './metrics/household-size.js';
import dwellingSize from './metrics/dwelling-size.js';
import workingHours from './metrics/working-hours.js';
import firstChild from './metrics/first-child.js';
import pensionAge from './metrics/pension-age.js';

/** Met `with { type: 'json' }`, zodat de controles dit zonder Astro kunnen lezen. Zie country-names.js. */
import leavingHomeData from '../../data/leaving-home/index.json' with { type: 'json' };
import householdSizeData from '../../data/household-size/index.json' with { type: 'json' };
import dwellingSizeData from '../../data/dwelling-size/index.json' with { type: 'json' };
import workingHoursData from '../../data/working-hours/index.json' with { type: 'json' };
import firstChildData from '../../data/first-child/index.json' with { type: 'json' };
import pensionAgeData from '../../data/pension-age/index.json' with { type: 'json' };

/**
 * De vragen op volgorde, met de grenzen van de schuif. Die grenzen gaan over wat iemand kan invullen,
 * niet over landen: ze liggen ruim buiten het laagste en hoogste land.
 */
const QUESTIONS = [
  [leavingHome, leavingHomeData, { min: 14, max: 45, step: 1 }],
  [householdSize, householdSizeData, { min: 1, max: 8, step: 1 }],
  [dwellingSize, dwellingSizeData, { min: 15, max: 300, step: 5 }],
  [workingHours, workingHoursData, { min: 4, max: 70, step: 1 }],
  [firstChild, firstChildData, { min: 15, max: 50, step: 1 }],
  [pensionAge, pensionAgeData, { min: 45, max: 75, step: 1 }],
];

/** Per vraag de landen op het laatste jaar. */
const latest = QUESTIONS.map(([, index]) => new Map(currentCountries(index).map((country) => [country.code, country.total])));
const everyCode = [...new Set(QUESTIONS.flatMap(([, index]) => index.countries.map((country) => country.code)))].sort();
const inEvery = (code) => latest.every((figure) => Number.isFinite(figure.get(code)));

/** De landen die meedoen, en de landen die in minstens één bestand staan maar niet meedoen. */
export const MATCHING = everyCode.filter(inEvery);
const ABSENT = everyCode.filter((code) => !inEvery(code));

/** Waar de schuif begint: bij het middelste land, op een stand die de schuif heeft. */
function middle(figure, { min, step }) {
  const row = MATCHING.map((code) => figure.get(code)).sort((a, b) => a - b);
  return min + Math.round((row[Math.floor(row.length / 2)] - min) / step) * step;
}

/** Alles wat de pagina nodig heeft, in de taal van die pagina. */
export function matchData(lang = DEFAULT_LOCALE) {
  const names = countryNames(lang);
  const byName = (codes) => codes.map((code) => ({ code, name: names[code] })).sort((a, b) => a.name.localeCompare(b.name, lang));

  return {
    questions: QUESTIONS.map(([config, index, slider], i) => {
      const metric = localiseMetric(config, lang);
      return {
        key: metric.key,
        label: metric.label,
        unit: metric.unitShort ?? metric.unit,
        unitOne: metric.unitShort ?? metric.unitOne ?? metric.unit,
        decimals: metric.decimals,
        year: index.latestYear,
        source: metric.sourceName,
        path: metric.path,
        hue: metric.hue,
        ...slider,
        start: middle(latest[i], slider),
      };
    }),
    countries: byName(MATCHING).map(({ code, name }) => ({
      code,
      name,
      /** De naam zoals hij in een zin staat: "the Netherlands". */
      inSentence: withArticle(name, { lang }),
      values: latest.map((figure) => figure.get(code)),
    })),
    absent: byName(ABSENT).map(({ name }) => withArticle(name, { lang })),
  };
}
