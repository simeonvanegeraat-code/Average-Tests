/**
 * De generieke motor onder elke metriekpagina.
 *
 * Elke dataset in deze repo wordt door zijn buildscript naar dezelfde vorm gebracht:
 *
 *   { source, latestYear, years[], lastBreak, comparableSince,
 *     countriesAtLatestYear, aggregates[], countries[] }
 *
 * met per land `{ code, name, year, total, men, women, breaks[], series{} }`. Alles
 * hieronder werkt op die vorm en weet niets van de metriek erachter — geen eenheid,
 * geen klassegrenzen, geen zinnen. Dat zit in de beschrijving per metriek, in
 * `src/lib/metrics/`.
 *
 * Deze scheiding bestaat omdat de componenten (StageMap, RankTable en de
 * rest) eerst rechtstreeks uit `leaving-home.js` importeerden. Dat werkte voor één
 * pagina en zou bij de tweede tot kopiëren hebben geleid.
 */

import { periodNumber } from './period.js';
import { decimal } from './format.js';
import { euro } from './wealth.js';

/**
 * Lidwoord, meervoud en rangtelwoord staan in grammar.js: die hangen van de taal af,
 * niet van de metriek. Ze worden hier doorgegeven, zodat elk bestand dat ze uit
 * metric.js importeert ongewijzigd blijft.
 */
export { withArticle, count, ordinal } from './grammar.js';

/**
 * Formattering als gegevens, niet als code.
 *
 * Dat lijkt omslachtig tegenover een functie per metriek, maar het is de enige vorm
 * die de browser kan bereiken. De componenten staan op de server én draaien een
 * script in de pagina; een functie kan niet door het JSON-blok dat de client leest,
 * een `{ decimals, unit, unitOne }` wel. Zo rekenen beide kanten met dezelfde
 * configuratie in plaats van met twee lijstjes die gelijk moeten blijven.
 *
 * leaving-home: `{ decimals: 1, unit: 'years', unitOne: 'year' }`
 * huishoudgrootte: `{ decimals: 2, unit: 'people', unitOne: 'person' }`
 *
 * Diezelfde configuratie draagt sinds de taalgrens ook `locale`, en om dezelfde
 * reden: een taal die als gegeven meereist, bereikt alle aanroepen én de browser.
 * Hoe de taal bepaald wordt als hij er niet in staat, legt format.js uit.
 */
export function formatValue(value, { decimals = 1, locale, money = false } = {}) {
  /** Een bedrag in duizenden euro's: "€159k". Alleen vermogen vraagt erom, met `money` in zijn beschrijving. */
  if (money) return euro(value, { compact: true, locale });
  return decimal(value, decimals, { locale }) ?? '—';
}

/** Een hoeveelheid mét eenheid: "10.2 years", "0.4 people", met optioneel teken. */
export function formatAmount(value, { decimals = 1, unit = '', unitOne = unit, locale, money = false } = {}, { sign = false } = {}) {
  if (value === null || value === undefined) return '—';
  const magnitude = money ? euro(Math.abs(value), { compact: true, locale }) : decimal(Math.abs(value), decimals, { locale });
  if (magnitude === null) return '—';
  /**
   * Enkelvoud of meervoud komt uit het gétal, niet uit de opgemaakte tekst. Hier
   * stond `Number(rounded) === 1` op de uitkomst van `toFixed`, en dat werkt zolang
   * die tekst Engels is: `Number('1,0')` is NaN, en dan staat er in het Nederlands
   * voor altijd een meervoud. Dezelfde afronding, nu op de waarde zelf.
   */
  const word = money ? '' : Number(Math.abs(value).toFixed(decimals)) === 1 ? unitOne : unit;
  const prefix = sign && value > 0 ? '+' : sign && value < 0 ? '−' : '';
  return word ? `${prefix}${magnitude} ${word}` : `${prefix}${magnitude}`;
}

/**
 * Ondertekend getal zonder eenheid: "+1.4", "−0.6", "0.0".
 *
 * Het teken blijft een echt minteken (U+2212) en komt niet uit `Intl`, die een
 * koppelteken schrijft. Daarom gaat de absolute waarde door de grens en zet deze
 * functie het teken er zelf voor.
 */
export function signed(value, { decimals = 1, locale, money = false } = {}) {
  if (value === null || value === undefined) return '—';
  const magnitude = money ? euro(Math.abs(value), { compact: true, locale }) : decimal(Math.abs(value), decimals, { locale });
  if (magnitude === null) return '—';
  return `${value > 0 ? '+' : value < 0 ? '−' : ''}${magnitude}`;
}

/** Alleen de landen die écht op het laatste jaar staan. */
export function currentCountries(index) {
  return index.countries.filter((country) => country.year === index.latestYear);
}

export function staleCountries(index) {
  return index.countries
    .filter((country) => country.year !== index.latestYear)
    .sort((a, b) => b.year.localeCompare(a.year));
}

export function euAggregate(index, code = 'EU27_2020') {
  return index.aggregates.find((aggregate) => aggregate.code === code) ?? null;
}

export function ranked(index) {
  return [...currentCountries(index)].sort((a, b) => a.total - b.total);
}

/**
 * De landen aan één uiteinde van de ranglijst, met gelijke waarden erbij.
 *
 * "De vijf vroegste zijn A, B, C, D en E" laat een land weg als het zesde precies gelijk is
 * aan het vijfde, en dan maakt de sorteervolgorde een bewering. Op /pension-age/ stond Polen
 * bij de vijf vroegste en Slowakije, ook op 60,0, niet. Hier loopt de groep door tot de
 * waarde verandert, dus het kunnen er meer zijn dan `n`. Vanaf het hoge uiteinde komen ze
 * van hoog naar laag.
 */
export function edge(index, n, side = 'low') {
  const order = side === 'high' ? [...ranked(index)].reverse() : ranked(index);
  if (order.length <= n) return order;
  const cut = order[n - 1].total;
  return order.filter((country, i) => i < n || country.total === cut);
}

/**
 * Een vaste groep landen, van laag naar hoog, en welk deel van de afstand tussen het laagste
 * en het hoogste land ze samen beslaan.
 *
 * Voor zinnen over "de grote economieën". Op zes pagina's stond tot 20 december 2026 dat die
 * dicht bij elkaar in het midden zaten; op vijf ervan besloegen ze 58 tot 67% van de lijst.
 * Met `share` kan een zin daarover zichzelf controleren.
 */
export function group(index, codes) {
  const order = ranked(index);
  const rows = order.filter((country) => codes.includes(country.code));
  if (rows.length < 2) return null;
  const range = order[order.length - 1].total - order[0].total;
  const first = rows[0];
  const last = rows[rows.length - 1];
  return { rows, first, last, share: range > 0 ? (last.total - first.total) / range : 0 };
}

/**
 * De kerncijfers voor de kop: het EU-cijfer en de twee uitersten, berekend over
 * één jaar zodat de kloof een echte vergelijking is.
 *
 * `earliest` en `latest` zijn laag en hoog, niet vroeg en laat — bij een metriek
 * zonder tijdsbetekenis (huishoudgrootte) leest dat als kleinste en grootste.
 */
export function headline(index) {
  const current = ranked(index);
  const earliest = current[0];
  const latest = current[current.length - 1];

  return {
    eu: euAggregate(index),
    earliest,
    latest,
    gap: latest.total - earliest.total,
    countries: current.length,
    year: index.latestYear,
  };
}

/**
 * Waar het Europese cijfer ligt tussen het laagste en het hoogste land, als
 * percentage van die afstand. Bedoeld voor een balkje dat de positie toont zonder
 * de hele verdeling te beloven: het zegt alleen iets over de twee uitersten en het
 * aggregaat, en dat zijn alle drie gepubliceerde cijfers.
 *
 * Geeft null zodra één van de drie ontbreekt, of als alle landen gelijk zijn — dan
 * is er geen afstand om een positie in uit te drukken en zou elke waarde liegen.
 */
export function spread(index) {
  const { eu, earliest, latest } = headline(index);
  if (!eu || !earliest || !latest) return null;

  const distance = latest.total - earliest.total;
  if (distance <= 0) return null;

  return {
    low: earliest,
    high: latest,
    at: ((eu.total - earliest.total) / distance) * 100,
  };
}

/**
 * De uitsplitsing naar geslacht, waar de dataset die heeft. Geeft null als er geen
 * enkel land een splitsing levert, zodat een pagina de sectie gewoon weglaat in
 * plaats van lege cellen te tonen.
 *
 * De richting is niet ingebakken: `lower` telt de landen waar vrouwen het laagste
 * cijfer hebben. Of dat "eerder" of "minder" betekent, bepaalt de pagina.
 */
export function genderGap(index) {
  const withBoth = currentCountries(index).filter((c) => c.men !== null && c.women !== null);
  if (withBoth.length === 0) return null;

  const gapOf = (country) => country.men - country.women;
  const womenLower = withBoth.filter((country) => gapOf(country) > 0);
  const exceptions = withBoth.filter((country) => gapOf(country) <= 0);

  /**
   * `exceptions` gooit "vrouwen hoger" en "precies gelijk" op één hoop. Bij de
   * jaarreeksen viel dat niet op, want een gelijkspel op twee decimalen komt daar bijna
   * niet voor. Werkloosheid heeft er twee (Nederland en IJsland staan op de tiende
   * gelijk), en dan is "in 18 landen ligt het hoger voor vrouwen" onwaar.
   */
  const tied = withBoth.filter((country) => gapOf(country) === 0);
  const womenAbove = [...withBoth].filter((country) => gapOf(country) < 0).sort((a, b) => gapOf(a) - gapOf(b));
  const mean = withBoth.reduce((sum, country) => sum + gapOf(country), 0) / withBoth.length;
  const widest = [...withBoth].sort((a, b) => gapOf(b) - gapOf(a))[0];

  return {
    of: withBoth.length,
    womenLower: womenLower.length,
    /** Oude naam uit de leaving-home-pagina; dezelfde telling. */
    womenEarlier: womenLower.length,
    exceptions,
    /** Alleen de landen waar het cijfer voor vrouwen écht hoger ligt, van breed naar smal. */
    womenAbove,
    tied: tied.length,
    mean,
    widest,
    widestGap: gapOf(widest),
    /** De breedste kloof de andere kant op, als die bestaat. */
    widestOther: womenAbove[0] ?? null,
  };
}

/**
 * De beweging door de tijd, maar alleen binnen het venster dat de bron zelf
 * vergelijkbaar maakt.
 *
 * `index.comparableSince` is het eerste jaar ná de laatste reeksbreuk. Dat veld is
 * de reden dat deze functie bestaat: bij leaving-home groeit de kloof tussen landen
 * als je vanaf 2005 rekent en krimpt hij binnen het vergelijkbare venster. Een
 * voetnoot onder zo'n grafiek is niet genoeg, dus hier wordt niets uitgerekend.
 *
 * Geeft null als het venster te smal is of als er alsnog een breuk in valt. Bij
 * verschillende datasets gebeurt dat echt: de meeste Eurostat-reeksen hebben hun
 * laatste breuk in of vlak vóór het laatste jaar, en dan hoort een pagina geen
 * trendsectie te hebben.
 */
export function trend(index, { minimumMove = 0.5 } = {}) {
  const since = index.comparableSince;
  const until = index.latestYear;
  if (!since || since >= until) return null;

  const withBoth = currentCountries(index).filter(
    (country) => country.series[since] !== undefined && country.series[until] !== undefined,
  );
  if (withBoth.length < 2) return null;

  const spansBreak = (country) => country.breaks.some((year) => year > since && year <= until);
  if (withBoth.some(spansBreak)) return null;

  const rangeIn = (year) => {
    const values = withBoth.map((country) => country.series[year]);
    return Math.max(...values) - Math.min(...values);
  };

  const eu = euAggregate(index);
  const moved = withBoth
    .map((country) => ({ ...country, change: country.series[until] - country.series[since] }))
    .sort((a, b) => a.change - b.change);

  return {
    since,
    until,
    countries: withBoth.length,
    spreadThen: rangeIn(since),
    spreadNow: rangeIn(until),
    euThen: eu?.series[since] ?? null,
    euNow: eu?.series[until] ?? null,
    earlier: moved.filter((country) => country.change <= -minimumMove),
    later: moved.filter((country) => country.change >= minimumMove).reverse(),
    stable: moved.filter((country) => Math.abs(country.change) < minimumMove).length,
    /**
     * Alle landen met hun verschuiving, van de grootste daling naar de grootste stijging.
     * `earlier` en `later` laten de middenmoot weg, en wie wil weten hoe de landen zich
     * tot het Europese cijfer verhouden heeft juist die nodig.
     */
    moved,
    minimumMove,
  };
}

/**
 * De volle reeks, maar alleen voor de landen die er zelf ononderbroken door lopen.
 *
 * `trend()` hierboven knipt het venster af bij de laatste breuk die érgens voorkomt,
 * want dat is het venster waarin alle landen onderling vergelijkbaar zijn. Bij
 * werkloosheid kost dat vier van de vijf jaar: twee van de dertig landen dragen een
 * breuk (Malta januari 2025, Denemarken oktober 2023) en de andere achtentwintig niet.
 * Dat is de juiste strengheid voor een spreiding tussen landen, en te streng voor de
 * vraag wat er ín een land gebeurd is.
 *
 * Daarvoor hoeft alleen díe ene reeks heel te zijn. Deze functie rekent dus per land
 * over het hele venster, laat de landen met een breuk erin weg, en geeft ze apart terug
 * zodat de pagina kan opschrijven wie er niet in zit. Wat hier níet uit komt is een
 * vergelijking tussen de landen: de spreiding hoort bij `trend()`, hier staat alleen de
 * beweging per land.
 */
export function unbrokenRun(index, { minimumMove = 0.5 } = {}) {
  const from = index.years[0];
  const until = index.latestYear;
  if (!from || from === until) return null;

  const current = currentCountries(index);
  const broken = (country) =>
    country.series[from] === undefined ||
    country.breaks.some((period) => periodNumber(period) > periodNumber(from));

  /**
   * Onder de helft heeft het geen zin meer. Bij huishoudgrootte lopen 2 van de 31 landen
   * heel door het venster; "2 landen daalden" is dan waar en nutteloos, en het soort zin
   * dat als bevinding op een pagina belandt. Liever niets.
   */
  const whole = current.filter((country) => !broken(country));
  if (whole.length < 2 || whole.length * 2 < current.length) return null;

  const moved = whole
    .map((country) => ({
      ...country,
      began: country.series[from],
      change: country.total - country.series[from],
    }))
    .sort((a, b) => a.change - b.change);

  const eu = euAggregate(index);
  const euThen = eu?.series[from] ?? null;

  return {
    from,
    until,
    countries: whole.length,
    /** Alle landen met een hele reeks, van de grootste daling naar de grootste stijging. */
    moved,
    excluded: current.filter(broken),
    fell: moved.filter((country) => country.change <= -minimumMove),
    rose: moved.filter((country) => country.change >= minimumMove).reverse(),
    down: moved.filter((country) => country.change < 0).length,
    up: moved.filter((country) => country.change > 0).length,
    euThen,
    euNow: eu?.total ?? null,
    /**
     * Wie van richting veranderde ten opzichte van het Europese cijfer waar hij begon.
     * Daalden vooral de hoge landen en stegen vooral de lage, dan kruipen ze naar elkaar
     * toe — en dat is precies hoe een Europees gemiddelde stil kan staan terwijl er
     * onder water veel beweegt. Null als de bron geen aggregaat publiceert.
     */
    fellFromAbove: euThen === null ? null : moved.filter((c) => c.change < 0 && c.began > euThen).length,
    roseFromBelow: euThen === null ? null : moved.filter((c) => c.change > 0 && c.began < euThen).length,
    minimumMove,
  };
}

/**
 * De persoonlijke laag.
 *
 * Nooit een percentiel. Wat deze bronnen geven is één cijfer per land; daarmee kun
 * je eerlijk zeggen aan welke kant daarvan iemand valt, en bij hoeveel landen dat
 * zo is. `below` telt de landen waarvan het cijfer hóger ligt dan de ingevoerde
 * waarde — bij leeftijd betekent dat "eerder dan", bij huishoudgrootte "kleiner
 * dan". Welk woord erbij hoort, bepaalt de pagina.
 */
export function comparison(index, { code, value }) {
  const current = currentCountries(index);
  const home = index.countries.find((country) => country.code === code) ?? null;
  const below = current.filter((country) => value < country.total);
  const closest = [...current].sort(
    (a, b) => Math.abs(a.total - value) - Math.abs(b.total - value),
  )[0];

  return {
    own: value,
    home,
    difference: home ? value - home.total : null,
    below: below.length,
    /** Oude naam uit de leaving-home-pagina; dezelfde telling. */
    beforeMidpoint: below.length,
    of: current.length,
    closest,
    year: index.latestYear,
  };
}

/**
 * Zes vaste stappen in plaats van kwantielen: de legenda blijft dan hetzelfde als
 * de data bijwerkt, en een kaart waarvan de klassegrenzen elk jaar schuiven is niet
 * te vergelijken met die van vorig jaar. De grenzen zelf horen bij de metriek.
 */
export function bandOf(value, bands) {
  if (value === null || value === undefined) return -1;
  // De bovengrens van de laatste klasse is Infinity, en JSON.stringify maakt daar
  // null van. Omdat de beschrijving via een JSON-blok de browser bereikt, moet een
  // ontbrekende bovengrens hier hetzelfde betekenen als een oneindige — anders valt
  // de hoogste klasse in de client buiten elke band.
  return bands.findIndex((bucket) => bucket.until === null || bucket.until === undefined || value < bucket.until);
}
