/**
 * De wettelijke pensioenleeftijd per land, gelezen uit de tekst van MISSOC.
 *
 * MISSOC geeft geen getallen maar zinnen. Dit bestand is de lezing: per land de leeftijd voor
 * mannen en vrouwen, en wat er in dezelfde tekst bij staat. **Elk getal draagt het letterlijke
 * citaat waar het uit komt.** `validate-missoc.mjs` zoekt dat citaat terug in de brontekst en
 * leest de leeftijd er zelf nog eens uit, dus een tikfout hier houdt de publicatie tegen.
 *
 * `hash` is de vingerafdruk van de tekst toen hij gelezen werd. Komt er een nieuwe editie met
 * een andere tekst voor een land, dan stopt de bouw met de naam van dat land, en is het aan
 * iemand om hem opnieuw te lezen. Nooit alleen de hash bijwerken.
 *
 * WAT ER GELEZEN WORDT
 *
 *   men, women   [jaren, maanden, citaat]: de gewone wettelijke leeftijd in 2026
 *   born         voor wie die leeftijd geldt, als de tekst per geboortejaar gaat
 *   earlier      een lagere gewone leeftijd na genoeg jaren premie: { age, after, quote }
 *   insurance    de jaren premie die bij de leeftijd horen: { men, women, quote }
 *   children     de leeftijd hangt af van opgevoede kinderen: { from, least | less, loneMen?, quote }
 *   flexible     er is geen vaste leeftijd ('none') of alleen een aanbevolen ('recommended')
 *   next         een verhoging die al vastligt: { who, age, year | born | bornAfter | steps, quote }
 *   linked       de leeftijd volgt de levensverwachting: { from?, after?, born?, frozenUntil?, quote }
 *
 * Elk getal en elk jaartal staat letterlijk in het citaat ernaast. Daarom `bornAfter: 1963` en
 * niet `born: 1964`: het eerste staat er, het tweede is een omrekening. Eén uitzondering:
 * Oostenrijk noemt voor vrouwen "the same retirement age as for men", en dan staat er `asMen`.
 *
 * WAT ER NIET IN STAAT, EN DUS OOK NIET OP DE PAGINA KOMT
 *
 * Uitzonderingen per beroep (mijnwerkers, piloten), aanvullende pensioenen, en vervroegd pensioen
 * tegen een korting. En: geen `next` betekent dat déze tekst er geen noemt, niet dat er niets
 * verandert. Slovenië heeft in 2025 een verhoging aangenomen die MISSOC nog niet noemt.
 *
 * NAGELOPEN OP 26 DECEMBER 2026 tegen de lijst van het Finse pensioeninstituut (etk.fi, "current
 * general retirement age 2026"): 27 van de 29 landen die beide noemen zijn gelijk. De twee
 * andere: Bulgarije (Finland noemt 67, dat is de leeftijd met 15 jaar premie) en Malta (Finland
 * noemt 64, de leeftijd van wie vóór 1962 geboren is; MISSOC noemt alleen de groep daarna).
 * Oostenrijk staat bij MISSOC onder het kopje "2025", maar 61,5 is de leeftijd van 2026, ook
 * volgens de Finse lijst.
 */
export const READINGS = {
  AT: {
    hash: '33c550d851a7', men: [65, 0, '65 years'], women: [61, 6, '61.5 years'],
    insurance: { both: [15, 0], quote: 'you must have at least 180 months of insurance (= 15 years)' },
    next: { who: 'women', asMen: true, year: 2033, quote: 'the same retirement age as for men will have been reached by 2033' },
  },
  BE: {
    hash: '4a4ce5384181', men: [66, 0, '66 for those born between 31 December 1959 and 31 December 1963'], women: [66, 0, '66 for those born between 31 December 1959 and 31 December 1963'],
    born: { after: 1959, to: 1963, quote: '66 for those born between 31 December 1959 and 31 December 1963' },
    next: { who: 'both', age: [67, 0], bornAfter: 1963, quote: '67 for those born after 31 December 1963' },
  },
  BG: {
    hash: 'ebe8ff99af1d', men: [64, 9, 'Men: 64 years of age and 9 month'], women: [62, 6, 'Women: 62 years and 6 months of age'],
    insurance: { men: [39, 10], women: [36, 10], quote: '39 years and 10 months of insurance; * Women: 62 years and 6 months of age and 36 years and 10 months of insurance' },
    next: { who: 'both', age: [65, 0], steps: true, quote: 'by 3 months from 1/1/2030 until it reaches 65; * for men: by 1 month until it reaches 65' },
    linked: { after: 2037, quote: 'After 31/12/2037 the retirement age will be linked to life expectancy' },
  },
  HR: {
    hash: '64b06bc173f1', men: [65, 0, 'Men: 65 years'], women: [64, 0, 'Women: 64 years in 2026'],
    earlier: { age: [60, 0], after: [41, 0], quote: 'long-insured persons with 41 years of insurance or more: 60 years' },
    next: { who: 'women', age: [65, 0], year: 2030, quote: 'increased by 3 months per calendar year to reach 65 in 2030' },
    linked: { quote: 'The retirement age is linked to changes in life expectancy' },
  },
  CY: {
    hash: '3aa09e6f7e1d', men: [65, 0, '65 years for men and women'], women: [65, 0, '65 years for men and women'],
    linked: { quote: 'Pensionable age will be revised every 5 years, starting from 2024 according to the change in life expectancy' },
  },
  CZ: {
    hash: 'd44b107309db', men: [64, 6, 'Men: 64 years and 6 months'], women: [64, 6, 'no children: 64 years and 6 months'],
    children: { from: 2, least: [61, 8], quote: '5 or more children: 61 years and 8 months' },
    next: { who: 'both', age: [67, 0], steps: true, quote: 'by 1 month per year until it has reached 67 years' },
  },
  DK: {
    hash: '6eace4f1b305', men: [67, 0, 'the pensionable age is 67'], women: [67, 0, 'the pensionable age is 67'],
    next: { who: 'both', age: [69, 0], year: 2035, quote: 'The pensionable age is gradually increased to 69 in 2035' },
    linked: { quote: 'The pensionable age is linked to developments in life-expectancy' },
  },
  EE: {
    hash: '67f1df20ec47', men: [65, 0, 'Men and women: 65 years'], women: [65, 0, 'Men and women: 65 years'],
    linked: { from: 2027, quote: 'From 2027, the pensionable age is linked to changes in life expectancy' },
  },
  FI: {
    hash: '8a37b24837f6', men: [64, 9, '64 years and 9 months for persons born in 1961'], women: [64, 9, '64 years and 9 months for persons born in 1961'],
    born: { from: 1961, to: 1961, quote: '64 years and 9 months for persons born in 1961' },
    next: { who: 'both', age: [65, 0], year: 2027, quote: 'raised by 3 months annually until it will reach 65 years in 2027' },
    linked: { born: 1965, quote: 'The retirement age of people born in 1965 and later will be linked to life expectancy' },
  },
  FR: {
    hash: '2c5e960b9244', men: [62, 9, 'people born between 1963 and March 1965: 62 years and 9 months'], women: [62, 9, 'people born between 1963 and March 1965: 62 years and 9 months'],
    born: { from: 1963, to: 1965, toMonth: 3, quote: 'people born between 1963 and March 1965' },
    next: { who: 'both', age: [64, 0], born: 1969, quote: 'until it reaches 64 years for people born in 1969 or later' },
  },
  DE: {
    hash: '6068c0206fbf', men: [66, 4, 'the age limit will rise to 66 years and four months'], women: [66, 4, 'the age limit will rise to 66 years and four months'],
    born: { from: 1960, to: 1960, quote: 'born in 1960 or 1961, the age limit will rise to 66 years and four months and 66 years and six months, respectively, in 2026' },
    next: { who: 'both', age: [67, 0], born: 1964, quote: '67 years (standard retirement age) for persons born 1964 onwards' },
  },
  EL: {
    hash: 'dab430995e72', men: [67, 0, '67 years (if 15 years of insurance)'], women: [67, 0, '67 years (if 15 years of insurance)'],
    insurance: { both: [15, 0], quote: '67 years (if 15 years of insurance)' },
    earlier: { age: [62, 0], after: [40, 0], quote: '62 years (if 40 years of insurance)' },
    linked: { quote: 'adjusted in line with changes in life expectancy every three years' },
  },
  HU: {
    hash: '9632ab732477', men: [65, 0, 'can retire at age 65'], women: [65, 0, 'can retire at age 65'],
  },
  IS: {
    hash: '2b23356a74d9', men: [67, 0, 'General retirement age is 67 years for men and women'], women: [67, 0, 'General retirement age is 67 years for men and women'],
  },
  IE: {
    hash: 'cce49dd7ef02', men: [66, 0, '66 years for all persons'], women: [66, 0, '66 years for all persons'],
  },
  IT: {
    hash: 'ced77fa0c0fa', men: [67, 0, 'The standard legal retirement age is 67 years for both men and women'], women: [67, 0, 'The standard legal retirement age is 67 years for both men and women'],
    linked: { frozenUntil: 2026, quote: 'The gradual increase in retirement age, based on life expectancy, has been frozen up to December 2026' },
  },
  LV: {
    hash: '89fa9c1d5727', men: [65, 0, '65 years'], women: [65, 0, '65 years'],
  },
  LI: {
    hash: '77fa50e55b27', men: [65, 0, 'Women and men reach official retirement age when they turn 65 years old'], women: [65, 0, 'Women and men reach official retirement age when they turn 65 years old'],
  },
  LT: {
    hash: 'ee4e5efec3a2', men: [65, 0, 'The retirement age is 65 years for both women and men'], women: [65, 0, 'The retirement age is 65 years for both women and men'],
  },
  LU: {
    hash: 'b61856390094', men: [65, 0, 'The legal retirement pension age is 65 years'], women: [65, 0, 'The legal retirement pension age is 65 years'],
  },
  MT: {
    hash: 'b085959c55d3', men: [65, 0, 'subsequent years: 65 years'], women: [65, 0, 'subsequent years: 65 years'],
    born: { from: 1962, quote: 'For men and women born between 1962 and subsequent years: 65 years' },
  },
  NO: {
    hash: '1ddd7ec25f53', men: [67, 0, 'entitled to old-age pension from the age of 67'], women: [67, 0, 'entitled to old-age pension from the age of 67'],
    flexible: { kind: 'none', from: [62, 0], quote: 'There is no longer a fixed retirement age, but it is not possible to claim an old-age pension before the age of 62' },
  },
  PL: {
    hash: '6475df81e7cc', men: [65, 0, '65 years for men'], women: [60, 0, '60 years for women'],
  },
  PT: {
    hash: 'bcf08d0eebdc', men: [66, 9, '66 years and 9 months for men and women in 2026'], women: [66, 9, '66 years and 9 months for men and women in 2026'],
    linked: { quote: 'varies depending on the average life expectancy at the age of 65' },
  },
  RO: {
    hash: 'f20f833b7f88', men: [65, 0, 'Men: 65 years'], women: [62, 6, 'Women: 62 years and 6 months'],
    next: { who: 'women', age: [65, 0], year: 2035, quote: 'gradually increasing to 65 years by 1 January 2035' },
    linked: { from: 2035, quote: 'From January 2035, the standard retirement age will be increased every three years by half of the gain in life expectancy' },
  },
  SK: {
    hash: '0da48ce9c161', men: [63, 6, 'born in March 1963 is 63 years and 6 months'], women: [63, 6, 'born in March 1963 is 63 years and 6 months'],
    born: { from: 1963, to: 1963, month: 3, childless: true, quote: 'retirement age for men and women without children born in March 1963 is 63 years and 6 months' },
    children: { from: 1, less: [1, 6], loneMen: true, quote: 'For women who have raised children (or for men who have raised children alone), the retirement age is reduced by: * half a year for 1 child; * a year for 2 children and; * a year and a half for 3 or more children' },
    next: { who: 'both', age: [64, 0], steps: true, quote: 'with a maximum retirement age of 64 for both men and women without children' },
    linked: { born: 1967, quote: 'linked to the average life expectancy for insured persons born in 1967 and later' },
  },
  SI: {
    hash: 'bf46eec03390', men: [65, 0, 'Legal retirement age is 65 years for both women and men'], women: [65, 0, 'Legal retirement age is 65 years for both women and men'],
    insurance: { both: [15, 0], quote: 'if they have completed an insurance period of at least 15 years' },
  },
  ES: {
    hash: '5e2e23ffe7e8', men: [66, 10, '66 years and 10 months (with less than 38 years and 3 months of contributions)'], women: [66, 10, '66 years and 10 months (with less than 38 years and 3 months of contributions)'],
    earlier: { age: [65, 0], after: [38, 3], quote: '65 years (with at least 38 years and 3 months of contributions)' },
    next: { who: 'both', age: [67, 0], year: 2027, quote: 'Progressive increase until 2027 in order to reach 65 years (with 38 years and 6 months of contributions); or 67 years' },
  },
  SE: {
    hash: '8542c01cb46f', men: [67, 0, 'the target retirement age is 67 years'], women: [67, 0, 'the target retirement age is 67 years'],
    flexible: { kind: 'recommended', until: 2031, quote: 'the target retirement age is 67 years, applicable for the years 2026-2031' },
    linked: { quote: 'calculated every year based on average life expectancy' },
  },
  CH: {
    hash: 'edfdf3f33503', men: [65, 0, 'Men: 65 years'], women: [64, 6, 'Women: 64 years and 6 months'],
    next: { who: 'women', age: [65, 0], year: 2028, quote: 'increases by 3 months per year, reaching 65 in 2028' },
  },
  NL: {
    hash: '37a9d0f6b3b5', men: [67, 0, '2026 is 67 years'], women: [67, 0, '2026 is 67 years'],
    next: { who: 'both', age: [67, 3], year: 2028, quote: '2028 is 67 years and 3 months' },
    linked: { quote: 'The legal retirement age is linked to the remaining life expectancy' },
  },
};
