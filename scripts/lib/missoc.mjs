/**
 * Lezen uit MISSOC, het stelsel van de Europese Commissie over sociale zekerheid.
 *
 * Elk halfjaar zet de Commissie één spreadsheet neer met alle onderwerpen in rijen en alle
 * 31 landen in kolommen. Wat erin staat is tekst die de landen zelf aanleveren, geen cijfers:
 * "64 years and 9 months for persons born in 1961". Dit bestand haalt daar per land de tekst
 * van de rij "Retirement age" uit, en controleert of een citaat erin voorkomt.
 *
 * De lezing zelf (welke leeftijd is het) staat in scripts/legal-ages.mjs, met per getal het
 * citaat waar het uit komt. Zie ook research/legal-retirement-age-source.md.
 */
import { createHash } from 'node:crypto';
import { openWorkbook, readSheet } from './xlsx.mjs';

/** De openbare map waar de site van de Commissie zelf zijn bestandenlijst uit haalt. */
export const LIST_URL =
  'https://webgate.ec.europa.eu/circabc-ewpp/service/circabc/spaces/1a77b08d-d27c-4ea3-a4c5-d07d14083441/children?language=en&guest=true&limit=-1&page=1&order=issue_date_ASC';
export const fileUrl = (id, name) => `https://webgate.ec.europa.eu/circabc-ewpp/sd/a/${id}/${encodeURIComponent(name)}`;

export const ARCHIVE_URL =
  'https://employment-social-affairs.ec.europa.eu/policies-and-activities/moving-working-europe/eu-social-security-coordination/eu-mutual-information-system-social-protection-missoc/archive-and-historical-data-social-security_en';

/** Hoe MISSOC een land noemt, en de code die de rest van de site gebruikt (Eurostat: Griekenland is EL). */
export const COUNTRIES = {
  Austria: 'AT', Belgium: 'BE', Bulgaria: 'BG', Croatia: 'HR', Cyprus: 'CY', 'Czech Republic': 'CZ',
  Denmark: 'DK', Estonia: 'EE', Finland: 'FI', France: 'FR', Germany: 'DE', Greece: 'EL', Hungary: 'HU',
  Iceland: 'IS', Ireland: 'IE', Italy: 'IT', Latvia: 'LV', Liechtenstein: 'LI', Lithuania: 'LT',
  Luxembourg: 'LU', Malta: 'MT', Norway: 'NO', Poland: 'PL', Portugal: 'PT', Romania: 'RO',
  Slovakia: 'SK', Slovenia: 'SI', Spain: 'ES', Sweden: 'SE', Switzerland: 'CH', 'The Netherlands': 'NL',
};

/** Regeleinden, harde spaties en dubbele witruimte zijn opmaak van de spreadsheet, geen inhoud. */
export const tidy = (text) =>
  text
    .replace(/\u00a0/g, ' ')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');

/** Voor vergelijken: alles op één regel, zodat een citaat over een regeleinde heen mag lopen. */
export const flat = (text) => tidy(text).replace(/\s+/g, ' ');

/** De vingerafdruk van een tekst. Verandert hij, dan moet iemand hem opnieuw lezen. */
export const fingerprint = (text) => createHash('sha256').update(flat(text)).digest('hex').slice(0, 12);

/**
 * De tekst van "1. Retirement age" onder "VI. Old-age", per land.
 *
 * Een land dat er een tabel bij heeft krijgt in de rij alleen "Click here to see information and
 * table"; de inhoud staat dan in een eigen blad. In januari 2026 is dat er één: Oostenrijk, in
 * `VI-06_AT`. Komt er een land met zo'n verwijzing bij zonder bekend blad, dan stopt dit.
 */
const OWN_SHEET = { AT: 'VI-06_AT' };

export async function retirementTexts(file) {
  const book = await openWorkbook(file);
  const sheet = (name) => {
    const found = book.sheets.find((s) => s.naam === name);
    if (!found) throw new Error(`MISSOC: blad "${name}" bestaat niet. Aanwezig: ${book.sheets.map((s) => s.naam).join(', ')}`);
    return readSheet(book, found.pad);
  };

  const main = sheet('Worksheet');
  const headerRow = main.findIndex((row) => row.filter((cell) => cell.trim() in COUNTRIES).length === Object.keys(COUNTRIES).length);
  if (headerRow < 0) throw new Error('MISSOC: geen rij gevonden met alle 31 landen als kop.');
  const chapter = main.findIndex((row) => /^VI\.\s*Old-age$/i.test(row[0].trim()));
  if (chapter < 0) throw new Error('MISSOC: hoofdstuk "VI. Old-age" niet gevonden.');
  const row = main.findIndex((cells, i) => i > chapter && /^1\.\s*Retirement age$/i.test(cells[0].trim()));
  if (row < 0 || row - chapter > 30) throw new Error('MISSOC: rij "1. Retirement age" niet gevonden onder "VI. Old-age".');

  const texts = {};
  main[headerRow].forEach((cell, column) => {
    const code = COUNTRIES[cell.trim()];
    if (!code) return;
    let text = tidy(main[row][column]);
    if (/^Click here to see/i.test(text)) {
      if (!OWN_SHEET[code]) throw new Error(`MISSOC: ${cell.trim()} verwijst naar een eigen blad, en dat staat niet in OWN_SHEET.`);
      text = tidy(sheet(OWN_SHEET[code]).map((cells) => cells.filter(Boolean).join('\n')).join('\n'));
    }
    if (!text) throw new Error(`MISSOC: geen tekst voor ${cell.trim()}.`);
    texts[code] = text;
  });
  return texts;
}

const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11 };

/**
 * Alle tijdsduren die een citaat noemt, los van de lezing gelezen: "64 years of age and 9 month",
 * "66 years and four months", "61.5 years", "67". Als "jaren-maanden", bijvoorbeeld "66-4".
 *
 * Een getal van twee cijfers dat deel is van een langer getal (het jaartal 1963) telt niet mee.
 * Een dagnummer ("31 December") wel; de poort vraagt alleen of de gelezen leeftijd erbij zit.
 */
export function agesIn(quote) {
  const found = new Set();
  const pattern = /(?<!\d)(\d{2})(?:\.(\d))?(?!\d)(?:\s*years?)?(?:\s*of age)?(?:\s*and\s*(\d{1,2}|[a-z]+)\s*months?)?/gi;
  for (const [, years, decimal, months] of quote.matchAll(pattern)) {
    const extra = months ? (WORDS[months.toLowerCase()] ?? Number(months)) : decimal ? Math.round(Number(`0.${decimal}`) * 12) : 0;
    if (Number.isInteger(extra)) found.add(`${Number(years)}-${extra}`);
  }
  /** Slowakije schrijft de aftrek voor kinderen uit. */
  if (/\ba year and a half\b/i.test(quote)) found.add('1-6');
  return found;
}
