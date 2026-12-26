/**
 * De Engelse tekst op en rond de kaartafbeeldingen in public/maps/.
 *
 * `file` is de bestandsnaam en dus een deel van het adres: Google leest hem mee, en wie de
 * kaart op zijn eigen site zet verwijst ernaar. Verander hem niet als er nieuwe cijfers
 * komen; daarom staat er geen jaartal in. Het jaar staat op de kaart zelf.
 *
 * Er staat hier geen getal en geen landnaam: die komen uit src/lib/map-images.js. Eén kaart gaat over
 * een jaar en niet over de laatste stand, die van 2027; daar is het jaartal het onderwerp.
 */
import { grammarOf } from '../../../lib/grammar.js';

const g = grammarOf('en');
/** 'en-GB' en niet 'en': zonder komma voor "and", zoals overal op de site. */
const list = (names) => new Intl.ListFormat('en-GB').format(names.map((name) => g.withArticle(name)));

export default {
  items: {
    'leaving-home': {
      file: 'age-leaving-home-europe',
      title: 'Age of leaving home in Europe',
      sub: 'Age by which half of young people have left the parental home',
    },
    'household-size': {
      file: 'average-household-size-europe',
      title: 'Average household size in Europe',
      sub: 'People per household',
    },
    'dwelling-size': {
      file: 'average-house-size-europe',
      title: 'Average house size in Europe',
      sub: 'Useful floor area per home, houses and apartments together',
      columns: ['m²', 'sq ft'],
    },
    'working-life': {
      file: 'working-life-years-europe',
      title: 'How many years people work in Europe',
      sub: 'Years a 15-year-old can expect to spend in the labour market',
    },
    'working-hours': {
      file: 'average-working-hours-europe',
      title: 'Average working week in Europe',
      sub: 'Usual hours a week in the main job, ages 20 to 64',
    },
    unemployment: {
      file: 'unemployment-rate-europe',
      title: 'Unemployment rate in Europe',
      sub: 'Unemployed as a percentage of the labour force, seasonally adjusted',
    },
    'unemployment-under25': {
      file: 'youth-unemployment-europe',
      title: 'Youth unemployment rate in Europe',
      sub: 'Unemployed under 25 as a percentage of the labour force of that age, seasonally adjusted',
    },
    'retirement-age': {
      file: 'retirement-age-europe',
      title: 'Retirement age in Europe',
      sub: 'The legal age in years and months, under the rules of {period}. The map shows the age for men.',
      columns: ['Men', 'Women'],
    },
    'retirement-age-2027': {
      file: 'retirement-age-2027-europe',
      title: 'Where the retirement age goes up in 2027',
      sub: 'The legal age for people who reach it in 2027, against the age in 2026. The number is the months added.',
    },
    'pension-age': {
      file: 'age-pension-starts-europe',
      title: 'When people start drawing a pension in Europe',
      sub: 'Average age at which people started receiving an old-age pension',
    },
    'healthy-years': {
      file: 'healthy-life-years-europe',
      title: 'Healthy life years in Europe',
      sub: 'Years a newborn can expect to live without a limiting health problem',
    },
    'first-child': {
      file: 'average-age-first-child-europe',
      title: 'Average age of first-time mothers in Europe',
      sub: "Mother's age at the birth of her first child",
    },
    wealth: {
      file: 'median-household-wealth-europe',
      title: 'Median household wealth in Europe',
      sub: 'What the middle household owns, after its debts',
    },
  },

  eu: 'European Union',
  euroArea: 'Euro area',
  source: 'Source',
  olderYear: 'Hatched: latest figure is from an earlier period',
  range: ({ low, high }) => `${low} to ${high}`,

  /** `low` en `high` dragen elk land dat op dat uiterste staat: bij een gelijke stand zijn het er meer. */
  alt: ({ title, period, count, low, high }) =>
    `Map: ${title}, ${period}. From ${low.text} in ${list(low.names)} to ${high.text} in ${list(high.names)}. ` +
    `All ${count} countries with their figure.`,

  eyebrow: 'The map as an image',
  heading: 'Take this map with you',
  lead: 'Every figure on one image, for an article, a presentation or a post. Free to use, as long as you name HumanAverage and {publisher}.',
  terms: 'The conditions',
  /** Hoe de uitgever in een zin heet. */
  publishers: { Eurostat: 'Eurostat', ECB: 'the ECB', 'European Commission': 'the European Commission' },
  download: 'Download the image',
  embed: 'Copy code for your website',
  copied: 'Copied. Paste it into your page.',
  blocked: 'Your browser blocked copying. Select the code below instead.',
  codeLabel: 'Code for your website',
  credit: 'Map: {link}. Data: {publisher}.',
};
