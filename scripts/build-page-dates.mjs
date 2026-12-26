/**
 * Houdt per pagina bij wanneer haar inhoud voor het laatst veranderde.
 *
 *   npm run build && npm run dates
 *
 * De sitemap leest data/page-dates.json en zet er een <lastmod> van. Google gebruikt die
 * datum om te bepalen wanneer het een pagina ophaalt die het al kende, maar alleen als hij
 * klopt: "if your page changed 7 years ago, but you're telling us that it changed yesterday,
 * eventually we're not going to believe you anymore" (Search Central, 26 juni 2023). Tot
 * 15 november 2026 stond er het moment van de build, op alle veertig pagina's dezelfde dag.
 * Daarna niets. Dit is de datum die wel waar is.
 *
 * Hoe hij waar blijft: naast de datum staat de vingerafdruk van de inhoud (lib/built-pages.mjs).
 * Wijkt die af van wat er gebouwd is, dan is de pagina veranderd en krijgt ze de tijd van nu.
 * Vergeet iemand dit script te draaien, dan past de vingerafdruk niet en laat de sitemap de
 * datum van die pagina weg. Een lege plek in plaats van een datum die niet waar is.
 *
 * Draai het vlak voor het samenvoegen: de tijd hoort in de buurt te liggen van het moment
 * waarop de pagina live gaat.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { indexablePages, fingerprint } from './lib/built-pages.mjs';

const FILE = new URL('../data/page-dates.json', import.meta.url);
const known = JSON.parse(await readFile(FILE, 'utf8'));
const now = `${new Date().toISOString().slice(0, 16)}:00+00:00`;

const { pages } = await indexablePages();
if (!pages.length) throw new Error('Geen gebouwde pagina\'s gevonden. Draai eerst npm run build.');

const next = {};
const changed = [];
for (const { path, html } of pages) {
  const content = fingerprint(html);
  const same = known[path]?.content === content;
  next[path] = { content, changed: same ? known[path].changed : now };
  if (!same) changed.push(path);
}
const gone = Object.keys(known).filter((path) => !next[path]);

const lines = Object.entries(next).map(([path, entry]) => `  ${JSON.stringify(path)}: ${JSON.stringify(entry)}`);
await writeFile(FILE, `{\n${lines.join(',\n')}\n}\n`);

console.log(`page-dates.json: ${pages.length} pagina's, ${changed.length} veranderd${gone.length ? `, ${gone.length} verdwenen` : ''}`);
if (changed.length && changed.length < 40) console.log(changed.map((path) => `  ${path}`).join('\n'));
if (gone.length) console.log(gone.map((path) => `  weg: ${path}`).join('\n'));
