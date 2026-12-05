/**
 * Haalt de twee OECD-bronnen op en bewaart het ruwe antwoord.
 *
 *   exit-age        ELMEA, de feitelijke uittreedleeftijd, 1970 tot nu
 *   retirement-age  CRPLF22 en FRPLF22, de normale pensioenleeftijd nu en voor wie nu
 *                   begint te werken
 *
 * Beide komen alleen per geslacht — er is geen totaal, en zelf middelen zou een
 * verzonnen statistiek zijn. De pagina toont mannen en vrouwen daarom apart.
 *
 * Het ruwe antwoord gaat ongewijzigd naar data/raw/oecd/, zodat de poort erop kan
 * terugrekenen in plaats van het gebouwde bestand te geloven.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dataUrl, fetchJson, readObservations } from './lib/oecd.mjs';
import { PENSION, RETIREMENT } from './oecd.mjs';

const RAW = new URL('../data/raw/oecd/', import.meta.url);

async function fetchOne(source) {
  const url = dataUrl({ dataflow: source.dataflow, key: source.key_ });
  const json = await fetchJson(url);
  const { rows, times } = readObservations(json);

  await writeFile(new URL(`${source.key}.json`, RAW), JSON.stringify({ url, fetchedOn: new Date().toISOString(), json }) + '\n');

  const landen = new Set(rows.map((row) => row.REF_AREA));
  const maten = [...new Set(rows.map((row) => row.MEASURE))].sort();
  const seksen = [...new Set(rows.map((row) => row.SEX))].sort();
  console.log(
    `${source.key.padEnd(15)} ${maten.join('+').padEnd(16)} ${rows.length} waarnemingen, ` +
      `${landen.size} gebieden, ${times[0]}–${times[times.length - 1]}, geslacht ${seksen.join('/')}`,
  );
}

/**
 * Zonder argument beide bronnen; met een sleutel alleen die (`node scripts/fetch-oecd.mjs
 * retirement-age`), zodat het verversen van de ene niet ongemerkt de andere verandert.
 */
async function main() {
  const sources = [PENSION, RETIREMENT];
  const wanted = process.argv.slice(2);
  const unknown = wanted.filter((key) => !sources.some((source) => source.key === key));
  if (unknown.length) throw new Error(`Onbekende bron: ${unknown.join(', ')}. Kies uit ${sources.map((source) => source.key).join(', ')}.`);

  await mkdir(RAW, { recursive: true });
  for (const source of sources) {
    if (!wanted.length || wanted.includes(source.key)) await fetchOne(source);
  }
}

await main();
