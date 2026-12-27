/**
 * De tabel van een metriekpagina als CSV-bestand (4 december 2026).
 *
 * Waarom: een journalist, student of analist die de tabel wil gebruiken, moest hem tot nu
 * toe overtikken of de Eurostat-API leren. En `Dataset`-schema zonder downloadbaar bestand
 * is een belofte zonder inhoud. Dit is dezelfde tabel als op de pagina, niets meer.
 *
 * WAT ER WÉL IN STAAT, OMDAT HET ANDERS FOUT GAAT
 *
 * - **Elk land met zijn eigen periode** (CLAUDE.md, les 4). Een land dat achterloopt staat
 *   erin met zijn laatste jaar, en de kolom `period` zegt welk.
 * - **De breukvlag van die periode** (les 2). Wie een oudere download van Eurostat naast
 *   deze legt, moet kunnen zien dat het jaar met een `b` niet met het jaar ervoor te
 *   vergelijken is.
 * - **Aggregaten als aggregaat** (les 3): de EU staat onderaan met `kind` = `aggregate`,
 *   zodat een sorteer- of gemiddeldeformule hem niet als land meetelt.
 *
 * Getallen staan er zoals de bron ze geeft, met een punt: een CSV is voor een programma,
 * niet voor een lezer, en een komma als decimaalteken breekt de kolommen. Dat is de reden
 * dat hier `String()` staat en niet `format.js`.
 *
 * Het bestand begint met een UTF-8-BOM. Zonder BOM opent Excel het met een dubbelklik in
 * de codetabel van Windows en staat er "TÃ¼rkiye". Wie het in code inleest en de BOM in
 * de eerste kolomnaam terugziet, leest het als `utf-8-sig`.
 *
 * Licentie: Eurostat staat hergebruik toe, ook commercieel, met bronvermelding. De landen
 * waarvoor dat niet geldt zijn al bij het bouwen uit de data gehaald (data/sources.md,
 * "Uitgesloten landen"), dus alles wat in dit bestand staat mag verder.
 */

const BOM = '﻿';

/** Eén cel: leeg voor ontbrekend, aanhalingstekens alleen waar het moet. */
function cell(value) {
  if (value === null || value === undefined) return '';
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Een kop en rijen als CSV-tekst, met CRLF zoals RFC 4180 het wil. */
export function toCsv(header, rows) {
  return BOM + [header, ...rows].map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n';
}

/** Of de periode van deze rij zelf een breuk draagt. */
const breakIn = (row) => ((row.breaks ?? []).includes(row.year) ? 'b' : '');

/**
 * De standaardtabel: één rij per land, dan de aggregaten.
 *
 * `index` is het gebouwde bestand na `localise()`, zodat de landnamen dezelfde zijn als op
 * de pagina.
 */
export function metricCsv(index) {
  const header = ['country_code', 'country', 'period', 'value', 'women', 'men', 'break_flag', 'kind'];
  const countries = [...index.countries]
    .sort((a, b) => a.name.localeCompare(b.name, 'en'))
    .map((c) => [c.code, c.name, c.year, c.total, c.women, c.men, breakIn(c), 'country']);
  const aggregates = (index.aggregates ?? []).map((a) => [a.code, a.name, a.year, a.total, a.women, a.men, breakIn(a), 'aggregate']);
  return toCsv(header, [...countries, ...aggregates]);
}

/**
 * Twee leeftijdsgroepen naast elkaar, elk met zijn eigen maand.
 *
 * Niet alleen de gepaarde landen van de pagina: een land waarvan de twee reeksen op
 * verschillende maanden staan, staat er gewoon in met beide maanden. De pagina rekent geen
 * verhouding over twee maanden, en dit bestand ook niet; dat laat het aan wie het opent.
 */
export function ageGroupsCsv(youthIndex, olderIndex) {
  const header = ['country_code', 'country', 'under_25_period', 'under_25', 'age_25_to_74_period', 'age_25_to_74', 'kind'];
  const older = new Map(olderIndex.countries.map((c) => [c.code, c]));
  const youth = new Map(youthIndex.countries.map((c) => [c.code, c]));
  const codes = [...new Set([...youth.keys(), ...older.keys()])];
  const rows = codes
    .map((code) => ({ code, young: youth.get(code), old: older.get(code) }))
    .sort((a, b) => (a.young ?? a.old).name.localeCompare((b.young ?? b.old).name, 'en'))
    .map(({ code, young, old }) => [code, (young ?? old).name, young?.year, young?.total, old?.year, old?.total, 'country']);
  const olderAggregates = new Map((olderIndex.aggregates ?? []).map((a) => [a.code, a]));
  const aggregates = (youthIndex.aggregates ?? []).map((a) => {
    const old = olderAggregates.get(a.code);
    return [a.code, a.name, a.year, a.total, old?.year, old?.total, 'aggregate'];
  });
  return toCsv(header, [...rows, ...aggregates]);
}

/**
 * De normale pensioenleeftijd van de OECD (/retirement-age/oecd.csv).
 *
 * Twee codes per land: de OECD-code waaronder de OECD het publiceert, en de Eurostat-code
 * waarmee het naast de andere bestanden van deze site te leggen is. `current` en `future`
 * volgen de namen van de OECD-maten (CRPLF22 en FRPLF22). Geen kolom met een totaal: de OECD
 * publiceert er geen, en een gemiddelde van mannen en vrouwen staat in geen enkele wet.
 */
export function retirementCsv(index) {
  const header = ['country_code', 'eurostat_code', 'country', 'year', 'current_women', 'current_men', 'future_women', 'future_men', 'kind'];
  const row = (area, kind) => [area.code, area.geo ?? '', area.name, index.year, area.now.women, area.now.men, area.future.women, area.future.men, kind];
  const countries = [...index.countries].sort((a, b) => a.name.localeCompare(b.name, 'en')).map((area) => row(area, 'country'));
  const aggregates = (index.aggregates ?? []).map((area) => row(area, 'aggregate'));
  return toCsv(header, [...countries, ...aggregates]);
}

/**
 * De wettelijke pensioenleeftijd van de Commissie (/retirement-age/data.csv).
 *
 * Jaren en maanden in eigen kolommen: "66 jaar en 4 maanden" als 66,33 geeft iemand die ermee
 * rekent een getal, en iemand die het leest de verkeerde maand. De twee laatste kolommen zijn de
 * letterlijke tekst waar de leeftijd uit komt, want de bron geeft zinnen en de lezing is van ons.
 */
export function legalAgeCsv(index) {
  const header = [
    'country_code', 'country', 'as_of', 'men_years', 'men_months', 'women_years', 'women_months',
    'next_for', 'next_years', 'next_months', 'next_by_year', 'next_for_people_born', 'follows_life_expectancy',
    'source_text_men', 'source_text_women',
  ];
  const born = (next) => (next.born ? `${next.born} or later` : next.bornAfter ? `after ${next.bornAfter}` : '');
  const rows = [...index.countries]
    .sort((a, b) => a.name.localeCompare(b.name, 'en'))
    .map(({ code, name, men, women, next, linked, quotes }) => [
      code, name, index.asOf, ...men, ...women,
      ...(next ? [next.who === 'both' ? 'men and women' : next.who, ...next.age, next.year ?? '', born(next)] : ['', '', '', '', '']),
      linked ? 'yes' : 'not mentioned', quotes.men, quotes.women,
    ]);
  return toCsv(header, rows);
}

/**
 * Voltijd, deeltijd en de gewerkte uren naast elkaar (/working-hours/full-time.csv).
 *
 * Alles in uren per week, behalve `part_time_share_pct`. `usual_all` is dezelfde kolom als
 * `value` in data.csv; hij staat erbij omdat het verschil met `actual_all` ertegen afsteekt.
 */
export function weekCsv(facts) {
  const header = ['country_code', 'country', 'period', 'full_time', 'part_time', 'part_time_share_pct', 'usual_all', 'actual_all', 'kind'];
  const row = (r, code, name, kind) => [code, name, facts.year, r.full, r.part, r.share, r.all, r.actual, kind];
  const countries = [...facts.rows].sort((a, b) => a.name.localeCompare(b.name, 'en')).map((r) => row(r, r.code, r.name, 'country'));
  return toCsv(header, [...countries, row(facts.eu, 'EU27_2020', 'European Union (27)', 'aggregate')]);
}

/**
 * Vermogen per huishouden (/wealth/data.csv), in hele euro's zoals de ECB ze geeft.
 *
 * De kolomnamen zeggen wat een mediaan is en wat een gemiddelde: in de rekeningen van de ECB is
 * alleen het middelste huishouden een mediaan, en zijn eigenaren en huurders gemiddelden.
 */
export function wealthCsv(rows, euroArea) {
  const header = ['country_code', 'country', 'period', 'median_eur', 'average_eur', 'average_owners_eur', 'average_renters_eur', 'kind'];
  const row = (r, kind) => [r.area, r.name, r.year, r.total, r.mean, r.homeowners, r.renters, kind];
  const countries = [...rows].sort((a, b) => a.name.localeCompare(b.name, 'en')).map((r) => row(r, 'country'));
  return toCsv(header, [...countries, row(euroArea, 'aggregate')]);
}

/** Het antwoord van een eindpunt. Bij statische output wordt dit een bestand op schijf. */
export const csvResponse = (body) => new Response(body, { headers: { 'Content-Type': 'text/csv; charset=utf-8' } });

/**
 * De pensioenleeftijd in twee jaren, voor alle 31 landen, met de wet waar de nieuwe leeftijd uit komt
 * (26 december 2026). `rise_found` is `no` waar we geen verhoging vonden; dan staat in de kolommen
 * van het nieuwe jaar de leeftijd van het oude. `born_from` alleen waar het geboortejaar beslist.
 */
export function legalRiseCsv(facts) {
  const { before, year } = facts;
  const header = [
    'country_code', 'country', 'rise_found',
    ...[before, year].flatMap((when) => ['men', 'women'].flatMap((who) => [`${who}_${when}_years`, `${who}_${when}_months`])),
    'months_added_men', 'months_added_women', 'first_reached', 'born_from', 'source', 'source_url', 'source_language', 'source_text_men', 'source_text_women',
  ];
  const added = (row, who) => row.lines.find((line) => line.who === who || line.who === 'both')?.step ?? 0;
  const textOf = (row, who) => row.rise?.read.find((item) => item.who === who || item.who === 'both')?.text ?? '';
  const stamp = ([y, m]) => `${y}-${String(m).padStart(2, '0')}`;
  const rows = facts.rows.map((row) => {
    const { code, name, men, women, rise, lines } = row;
    return [
      code, name, rise ? 'yes' : 'no', ...men, ...women, ...(rise?.men ?? men), ...(rise?.women ?? women),
      added(row, 'men'), added(row, 'women'),
      rise ? stamp([year, lines[0].when.month]) : '', rise?.born ? stamp(rise.born) : '',
      ...(rise ? [rise.source.name, lines[0].source.url, rise.source.lang, textOf(row, 'men'), textOf(row, 'women')] : ['', '', '', '', '']),
    ];
  });
  return toCsv(header, rows);
}
