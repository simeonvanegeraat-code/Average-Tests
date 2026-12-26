/**
 * Haalt de nieuwste MISSOC-tabel van de Europese Commissie op, en bewaart per land de tekst
 * over de pensioenleeftijd.
 *
 *   npm run legal:fetch
 *
 * Twee bestanden:
 *
 *   data/raw/missoc/tables.xlsx            de hele spreadsheet, niet in git (2 MB)
 *   data/legal-retirement-age/source.json  de tekst van de 31 landen, wél in git
 *
 * De tekst staat in git zodat een verversing leest als een wetswijziging: `git diff` laat zien
 * welk land zijn regels heeft veranderd. Hergebruik mag (CC BY 4.0, zie data/sources.md).
 *
 * Verandert er een tekst, dan stopt `npm run legal:build` tot die opnieuw gelezen is.
 */
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { ARCHIVE_URL, LIST_URL, fileUrl, retirementTexts } from './lib/missoc.mjs';

const RAW = new URL('../data/raw/missoc/', import.meta.url);
const OUT = new URL('../data/legal-retirement-age/', import.meta.url);

const listed = await fetch(LIST_URL);
if (!listed.ok) throw new Error(`De bestandenlijst gaf HTTP ${listed.status}.`);
const { data } = await listed.json();

/** "2026-01-01_MissocTable_All_Countries_Topics_EN.xlsx": de datum in de naam is de peildatum. */
const editions = data
  .map((item) => ({ id: item.id, name: item.name, asOf: /^(\d{4}-\d{2}-\d{2})_MissocTable_All_Countries_Topics_EN\.xlsx$/.exec(item.name)?.[1] }))
  .filter((item) => item.asOf)
  .sort((a, b) => a.asOf.localeCompare(b.asOf));
if (!editions.length) throw new Error('Geen Engelse tabel gevonden in de map van MISSOC. Is de naam veranderd?');
const { id, name, asOf } = editions[editions.length - 1];

const url = fileUrl(id, name);
const response = await fetch(url);
if (!response.ok) throw new Error(`De tabel gaf HTTP ${response.status}: ${url}`);
const file = Buffer.from(await response.arrayBuffer());
/** Meteen openen: een foutpagina met status 200 hoort hier om te vallen, niet in de bouwstap. */
const texts = await retirementTexts(file);

await mkdir(RAW, { recursive: true });
await mkdir(OUT, { recursive: true });
await writeFile(new URL('tables.xlsx', RAW), file);
await writeFile(
  new URL('source.json', OUT),
  JSON.stringify(
    {
      publisher: 'European Commission',
      name: 'MISSOC Comparative Tables on Social Protection',
      topic: 'VI. Old-age, 1. Retirement age',
      asOf,
      fetchedOn: new Date().toISOString(),
      url,
      archive: ARCHIVE_URL,
      sha256: createHash('sha256').update(file).digest('hex'),
      texts,
    },
    null,
    1,
  ) + '\n',
);
console.log(`${editions.length} edities, nieuwste ${asOf}: ${Object.keys(texts).length} landen, ${(file.length / 1e6).toFixed(1)} MB`);
