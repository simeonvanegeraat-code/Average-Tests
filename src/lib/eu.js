/**
 * Welke landen lid zijn van de Europese Unie, in de codes van Eurostat.
 *
 * Een feit, geen statistiek: de 27 lidstaten sinds 1 februari 2020. Eurostat schrijft
 * Griekenland als `EL`, niet als `GR` (ISO); de ECB-bestanden gebruiken kleine letters
 * en `gr`, dus vergelijk via `isEuMember()`, die beide leest.
 *
 * Waarom dit nodig is: de ranglijsten op de site tellen ook kandidaat-lidstaten en
 * EVA-landen mee (Türkiye, Servië, Noorwegen). Een lezer die vraagt "welk land in de EU
 * werkt het langst" krijgt dan Türkiye, en dat is geen EU-land. Een antwoord op die
 * vraag moet de twee kunnen scheiden.
 */
export const EU_MEMBERS = Object.freeze([
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'EL', 'HU', 'IE',
  'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
]);

/** De vijf Noordse landen, ook een feit en geen statistiek. Niet allemaal EU-lid. */
export const NORDIC = Object.freeze(['DK', 'FI', 'IS', 'NO', 'SE']);

/** De lidstaten met een kust aan de Middellandse Zee (de Adriatische Zee hoort daarbij). Een feit, geen statistiek. */
export const MEDITERRANEAN = Object.freeze(['HR', 'CY', 'FR', 'EL', 'IT', 'MT', 'SI', 'ES']);

const SET = new Set(EU_MEMBERS);

export function isEuMember(code) {
  const upper = String(code ?? '').toUpperCase();
  return SET.has(upper === 'GR' ? 'EL' : upper);
}
