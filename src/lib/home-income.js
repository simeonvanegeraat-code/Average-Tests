/**
 * Woninggrootte naar inkomen (5 december 2026).
 *
 * Voor het artikel /notes/home-size-europe-square-feet/. Het oude artikel zei: "Eurostat
 * also splits floor space by income and by whether people own or rent their home. This note,
 * like the home size page, uses the figure for all households together." Dit is die splitsing.
 *
 * Twee metingen uit dezelfde enquête (EU-SILC), en ze blijven gescheiden (les 5):
 *
 * - **`ilc_lvho32`**: de oppervlakte van de woning in m², voor het armste en het rijkste
 *   vijfde naar inkomen. Per woning, en een vijfde van het eigen land.
 * - **`ilc_lvho04`**: kamers per persoon, onder en boven de armoedegrens (60% van het mediane
 *   inkomen van het eigen land). Per persoon, in kamers.
 *
 * Kamers zijn geen vierkante meters en de armoedegrens is geen kwintiel, dus er bestaat geen
 * getal dat de twee verbindt. Het artikel zet ze in eigen alinea's, met elk hun bron, en geen
 * zin bevat een cijfer uit allebei.
 *
 * Wat vastligt:
 *
 * 1. **Eén jaar: 2023**, het enige jaar waarin Eurostat de oppervlakte mat. Voor de kamers is
 *    er ook een later jaar; het artikel gebruikt 2023, zodat beide tabellen over dezelfde
 *    enquêteronde gaan, en `rooms.latest` zegt of het beeld in het laatste jaar hetzelfde is.
 * 2. **Alleen landen met alle drie de m²-cijfers**, en voor de kamers alleen landen met alle
 *    drie de kamercijfers in dat jaar. Wie ontbreekt, staat in `missing`.
 * 3. **Kamers staan op één decimaal.** Een verschil van 0,1 kan een afrondingsverschil zijn,
 *    dus het artikel telt "meer", "minder" en "gelijk" op de gepubliceerde cijfers en zegt
 *    erbij dat ze afgerond zijn.
 *
 * Alleen op de server: dit leest zes databestanden.
 */
import { euAggregate, currentCountries } from './metric.js';
import { localise, countryNames } from './country-names.js';
import { isEuMember, EU_MEMBERS } from './eu.js';
import { DEFAULT_LOCALE } from './locales.js';

import totalData from '../../data/dwelling-size/index.json';
import poorestData from '../../data/dwelling-size-q1/index.json';
import richestData from '../../data/dwelling-size-q5/index.json';
import roomsData from '../../data/rooms-per-person/index.json';
import roomsPoorData from '../../data/rooms-per-person-poor/index.json';
import roomsRestData from '../../data/rooms-per-person-nonpoor/index.json';

/** Het jaar van de oppervlakte. Staat het niet meer op 2023, dan moet het artikel opnieuw gelezen worden. */
export const SURVEY_YEAR = '2023';

const round1 = (value) => Math.round(value * 10) / 10;

/** Eén uiteinde, met gelijke waarden erbij. */
function extreme(rows, key, side) {
  const sorted = [...rows].sort((a, b) => (side === 'high' ? b[key] - a[key] : a[key] - b[key]));
  const value = sorted[0]?.[key];
  return { value, lead: sorted.filter((row) => row[key] === value), sorted };
}

const sourceOf = (index) => ({
  publisher: index.source?.publisher ?? 'Eurostat',
  dataset: index.source?.dataset ?? '',
  updated: String(index.source?.eurostatUpdated ?? '').slice(0, 10),
});

/** Een land in een bepaald jaar, of null. Niet `total`: dat is het laatste jaar van het land. */
const valueIn = (country, year) => country?.series?.[year] ?? null;

/**
 * Kamers per persoon in één jaar: onder tegen boven de armoedegrens, per land, en de telling
 * van meer, minder en gelijk op de gepubliceerde cijfers.
 */
function roomsIn(year, all, poor, rest) {
  const P = new Map(poor.countries.map((country) => [country.code, country]));
  const R = new Map(rest.countries.map((country) => [country.code, country]));
  const rows = all.countries
    .map((country) => ({
      code: country.code,
      name: country.name,
      eu: isEuMember(country.code),
      total: valueIn(country, year),
      poor: valueIn(P.get(country.code), year),
      rest: valueIn(R.get(country.code), year),
    }))
    .filter((row) => row.total !== null && row.poor !== null && row.rest !== null);
  const euRow = (index) => valueIn(euAggregate(index), year);
  return {
    year,
    rows,
    n: rows.length,
    /** Onder de grens méér kamers per persoon dan erboven. */
    poorMore: rows.filter((row) => row.poor > row.rest),
    poorLess: rows.filter((row) => row.poor < row.rest),
    same: rows.filter((row) => row.poor === row.rest),
    widestReverse: extreme(rows.map((row) => ({ ...row, diff: round1(row.poor - row.rest) })), 'diff', 'high'),
    eu: { total: euRow(all), poor: euRow(poor), rest: euRow(rest) },
  };
}

/**
 * Alles wat het artikel nodig heeft, met landnamen in de taal van de pagina.
 *
 * Per land in `rows`: `total` (alle huishoudens), `poorest` en `richest` (m²), `gap` (m²
 * verschil) en `ratio` (hoeveel keer zo groot).
 */
export function homeIncomeFacts(lang = DEFAULT_LOCALE) {
  const [total, poorest, richest, rooms, roomsPoor, roomsRest] = [
    totalData, poorestData, richestData, roomsData, roomsPoorData, roomsRestData,
  ].map((data) => localise(data, lang));

  for (const index of [total, poorest, richest]) {
    if (index.latestYear !== SURVEY_YEAR) {
      throw new Error(
        `homeIncomeFacts: ${index.source?.dataset} staat op ${index.latestYear}, niet op ${SURVEY_YEAR}. ` +
          'Eurostat heeft de oppervlakte opnieuw gemeten; lees het artikel na voordat het weer bouwt.',
      );
    }
  }

  const at = (index) => new Map(currentCountries(index).map((country) => [country.code, country]));
  const Q1 = at(poorest);
  const Q5 = at(richest);
  const complete = (country) => Q1.has(country.code) && Q5.has(country.code);

  const rows = currentCountries(total)
    .filter(complete)
    .map((country) => {
      const low = Q1.get(country.code).total;
      const high = Q5.get(country.code).total;
      return {
        code: country.code,
        name: country.name,
        eu: isEuMember(country.code),
        total: country.total,
        poorest: low,
        richest: high,
        gap: round1(high - low),
        ratio: high / low,
      };
    });

  const missing = currentCountries(total).filter((country) => !complete(country)).map(({ code, name }) => ({ code, name }));

  const eu = {
    total: euAggregate(total)?.total ?? null,
    poorest: euAggregate(poorest)?.total ?? null,
    richest: euAggregate(richest)?.total ?? null,
  };
  if (Object.values(eu).some((value) => typeof value !== 'number')) {
    throw new Error(`homeIncomeFacts: een EU-cijfer ontbreekt voor ${SURVEY_YEAR}; het artikel leunt op alle drie.`);
  }

  const members = rows.filter((row) => row.eu);
  /** Lidstaten zonder de drie cijfers. Op 5 december 2026 alleen Ierland: Eurostat publiceert er geen. */
  const missingMembers = EU_MEMBERS.filter((code) => !members.some((row) => row.code === code)).map((code) => ({
    code,
    name: countryNames(lang)[code] ?? code,
  }));

  /**
   * Het armste vijfde van het ene land tegen het rijkste vijfde van de andere: hoeveel
   * landen hebben een rijkste vijfde dat kleiner woont dan het armste vijfde van het land
   * met de grootste woningen voor de armsten. Een kwintiel is nationaal; dit laat zien wat
   * dat betekent.
   */
  const poorestHigh = extreme(rows, 'poorest', 'high');
  const smallerRichest = rows.filter((row) => row.richest < poorestHigh.value);

  const latestRoomsYear = rooms.latestYear;

  return {
    year: SURVEY_YEAR,
    rows,
    n: rows.length,
    members,
    euN: members.length,
    missing,
    missingMembers,
    eu: { ...eu, gap: round1(eu.richest - eu.poorest), ratio: eu.richest / eu.poorest },
    /** In hoeveel landen woont het rijkste vijfde groter dan het armste. */
    richerBigger: rows.filter((row) => row.richest > row.poorest),
    gap: { low: extreme(rows, 'gap', 'low'), high: extreme(rows, 'gap', 'high') },
    gapMembers: { low: extreme(members, 'gap', 'low'), high: extreme(members, 'gap', 'high') },
    ratio: { low: extreme(rows, 'ratio', 'low'), high: extreme(rows, 'ratio', 'high') },
    totalRange: { low: extreme(rows, 'total', 'low'), high: extreme(rows, 'total', 'high') },
    poorestHigh,
    smallerRichest,
    /** Landen waar het rijkste vijfde minstens 50 m² meer heeft, en waar minder dan 10. */
    wide: rows.filter((row) => row.gap >= 50).sort((a, b) => b.gap - a.gap),
    narrow: rows.filter((row) => row.gap < 10).sort((a, b) => a.gap - b.gap),
    rooms: {
      survey: roomsIn(SURVEY_YEAR, rooms, roomsPoor, roomsRest),
      latest: latestRoomsYear !== SURVEY_YEAR ? roomsIn(latestRoomsYear, rooms, roomsPoor, roomsRest) : null,
    },
    sources: [sourceOf(total), sourceOf(rooms)],
  };
}
