/**
 * Het land van de dag: de zes cijfers, en de landen die meedoen.
 *
 * Alleen op de server en in de controles. Dit leest zes databestanden; komt het in een
 * clientscript terecht, dan staan die alle zes in de browser. De regels van het spel staan in
 * game.js, en dat bestand gaat wel mee.
 *
 * Een land doet mee als het in alle zes een cijfer voor het laatste jaar heeft. Dat jaar mag per
 * cijfer verschillen, want Eurostat publiceert niet alles tegelijk. Binnen één cijfer is het voor
 * elk land hetzelfde, en daar gaat het om: de schaal onder een cijfer zet landen uit één jaar naast elkaar.
 *
 * De lijst komt dus uit de data en niet uit een opsomming. Na een verversing kan er een land
 * bijkomen of wegvallen; `npm run game:validate` zegt of er dan nog genoeg over zijn.
 */
import { currentCountries } from './metric.js';
import { countryNames } from './country-names.js';
import { localiseMetric } from './metric-names.js';
import { withArticle } from './grammar.js';
import { DEFAULT_LOCALE } from './locales.js';
import { neighbours, shapes } from './game-map.js';

import leavingHome from './metrics/leaving-home.js';
import workingHours from './metrics/working-hours.js';
import firstChild from './metrics/first-child.js';
import pensionAge from './metrics/pension-age.js';
import householdSize from './metrics/household-size.js';
import dwellingSize from './metrics/dwelling-size.js';

/** Met `with { type: 'json' }`, zodat de controles dit zonder Astro kunnen lezen. Zie country-names.js. */
import leavingHomeData from '../../data/leaving-home/index.json' with { type: 'json' };
import workingHoursData from '../../data/working-hours/index.json' with { type: 'json' };
import firstChildData from '../../data/first-child/index.json' with { type: 'json' };
import pensionAgeData from '../../data/pension-age/index.json' with { type: 'json' };
import householdSizeData from '../../data/household-size/index.json' with { type: 'json' };
import dwellingSizeData from '../../data/dwelling-size/index.json' with { type: 'json' };

/** De zes cijfers, in de volgorde van de kolommen: eerst een leven, dan een huis. */
const FIGURES = [
  [leavingHome, leavingHomeData],
  [workingHours, workingHoursData],
  [firstChild, firstChildData],
  [pensionAge, pensionAgeData],
  [householdSize, householdSizeData],
  [dwellingSize, dwellingSizeData],
];

/** Per cijfer de landen op het laatste jaar. */
const latest = FIGURES.map(([, index]) => new Map(currentCountries(index).map((country) => [country.code, country.total])));
const inEvery = (code) => latest.every((figure) => Number.isFinite(figure.get(code)));
const everyCode = [...new Set(FIGURES.flatMap(([, index]) => index.countries.map((country) => country.code)))].sort();

/** De landen die meedoen. */
export const PLAYING = everyCode.filter(inEvery);

/** De landen die in minstens één van de zes staan, maar niet meedoen. */
const ABSENT = everyCode.filter((code) => !inEvery(code));

/** Een verzonnen spel, als versiering: in het menu, op de kaart die naar het spel wijst en op de deelafbeelding. */
export const EXAMPLE = ['cold', 'warm', 'hot', 'found'];

/** Wat heet en warm is. Eén keer uitgerekend, want elke grens met elke grens duurt een seconde. */
let near;
export const nearby = () => (near ??= neighbours(PLAYING));

/** De landen op de kaart die niet meedoen, met hun naam. De kaart heet het Verenigd Koninkrijk UK, het woordenbestand GBR. */
export function bystanders(lang = DEFAULT_LOCALE) {
  const names = countryNames(lang);
  return Object.fromEntries(
    shapes(PLAYING).around.map(({ code }) => [code, names[code === 'UK' ? 'GBR' : code]]).filter(([, name]) => name).map(([code, name]) => [code, withArticle(name, { lang })]),
  );
}

/** Alles wat de pagina van het spel nodig heeft, in de taal van die pagina. */
export function gameData(lang = DEFAULT_LOCALE) {
  const names = countryNames(lang);
  const byName = (codes) =>
    codes.map((code) => ({ code, name: names[code] })).sort((a, b) => a.name.localeCompare(b.name, lang));

  return {
    figures: FIGURES.map(([config, index]) => {
      const metric = localiseMetric(config, lang);
      return {
        key: metric.key,
        label: metric.label,
        /** Wat het cijfer zegt, in een paar woorden: "Mother's age at her first child". */
        meaning: metric.words.legend,
        unit: metric.unitShort ?? metric.unit,
        decimals: metric.decimals,
        year: index.latestYear,
        source: metric.sourceName,
        path: metric.path,
        hue: metric.hue,
      };
    }),
    countries: byName(PLAYING).map(({ code, name }) => ({
      code,
      name,
      /** De naam zoals hij in een zin staat: "the Netherlands". */
      inSentence: withArticle(name, { lang }),
      values: latest.map((figure) => figure.get(code)),
    })),
    absent: byName(ABSENT).map(({ name }) => withArticle(name, { lang })),
  };
}
