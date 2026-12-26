/**
 * Bouwt data/legal-retirement-age/index.json uit de brontekst en de lezing.
 *
 *   npm run legal:build
 *
 * De brontekst (source.json) komt van de Commissie, de lezing (scripts/legal-ages.mjs) van ons.
 * Hier komen ze bij elkaar, en alleen als ze bij elkaar horen: is de tekst van een land
 * veranderd sinds hij gelezen werd, dan stopt de bouw en noemt hij het land en de nieuwe tekst.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fingerprint } from './lib/missoc.mjs';
import { READINGS } from './legal-ages.mjs';
import { countryNames } from '../src/lib/country-names.js';

const DIR = new URL('../data/legal-retirement-age/', import.meta.url);
const source = JSON.parse(await readFile(new URL('source.json', DIR), 'utf8'));
const names = countryNames('en');

const codes = Object.keys(source.texts);
const unread = codes.filter((code) => READINGS[code]?.hash !== fingerprint(source.texts[code]));
if (unread.length) {
  for (const code of unread) console.error(`\n--- ${code} (${names[code]}), vingerafdruk ${fingerprint(source.texts[code])}\n${source.texts[code]}`);
  throw new Error(`De tekst van ${unread.join(', ')} is nieuw of veranderd. Lees hem en werk scripts/legal-ages.mjs bij.`);
}

/** Zonder de citaten: die horen bij de controle en bij de CSV, niet in elke pagina. */
const plain = (detail) => {
  if (!detail) return undefined;
  const { quote, ...rest } = detail;
  return rest;
};

/** Oostenrijk noemt voor vrouwen geen getal maar "dezelfde leeftijd als mannen". */
const nextStep = (next, men) => {
  if (!next?.asMen) return plain(next);
  const { asMen, quote, who, ...rest } = next;
  return { who, age: men.slice(0, 2), ...rest };
};

const countries = codes
  .map((code) => {
    const { men, women, born, earlier, insurance, children, flexible, next, linked } = READINGS[code];
    return {
      code,
      name: names[code],
      men: men.slice(0, 2),
      women: women.slice(0, 2),
      born: plain(born),
      earlier: plain(earlier),
      insurance: plain(insurance),
      children: plain(children),
      flexible: plain(flexible),
      next: nextStep(next, men),
      linked: plain(linked),
      quotes: { men: men[2], women: women[2] },
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name, 'en'));

const { texts, ...file } = source;
await writeFile(
  new URL('index.json', DIR),
  JSON.stringify({
    source: {
      ...file,
      licence: 'CC BY 4.0',
      licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
      terms: 'https://commission.europa.eu/legal-notice_en',
    },
    asOf: source.asOf,
    latestYear: source.asOf.slice(0, 4),
    countries,
  }) + '\n',
);
console.log(`data/legal-retirement-age/index.json: ${countries.length} landen, peildatum ${source.asOf}`);
