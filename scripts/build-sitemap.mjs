/**
 * Genereert dist/sitemap.xml uit wat er daadwerkelijk gebouwd is.
 *
 * Draait na `astro build` (zie het build-script in package.json). Handmatig
 * bijhouden werd onhoudbaar zodra de drempelpagina's erbij kwamen, en een sitemap
 * die achterloopt op de site is erger dan geen.
 *
 * Bewust geen @astrojs/sitemap: die kent de afbeeldingen en de datums hieronder niet.
 * Welke pagina's erin horen, beslist indexablePages() in lib/built-pages.mjs.
 */
import { writeFile, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DIST, SITE, deadAddresses, fingerprint, indexablePages } from './lib/built-pages.mjs';

const { pages, noindex } = await indexablePages();

/**
 * De datum waarop een pagina voor het laatst veranderde, uit data/page-dates.json, en alleen
 * als de vingerafdruk ernaast past bij wat er net gebouwd is. Past hij niet, dan is de pagina
 * veranderd zonder dat iemand `npm run dates` draaide en blijft de plek leeg.
 *
 * Hier stond tot 15 november 2026 de wijzigingstijd van het gebouwde bestand. Op Vercel is
 * dat voor elk bestand het moment van de build, dus alle 40 pagina's droegen de datum van
 * die dag. Google gebruikt het veld alleen als het klopt.
 */
const dates = JSON.parse(await readFile(new URL('../data/page-dates.json', import.meta.url), 'utf8'));
const behind = pages.filter(({ path, html }) => dates[path]?.content !== fingerprint(html)).map(({ path }) => path);
const changedAt = (path) => (behind.includes(path) ? null : dates[path].changed);

/**
 * De kaartafbeeldingen, gelezen uit de pagina's zelf: elke `<img>` onder /maps/. Zo vindt
 * Google Afbeeldingen ze zonder eerst de hele pagina te hoeven tekenen, en kan de sitemap
 * geen afbeelding noemen die er niet staat.
 */
const imagesOf = (html) => [...new Set([...html.matchAll(/<img[^>]+src="(\/maps\/[^"]+)"/g)].map((match) => `${SITE}${match[1]}`))];

let images = 0;
let dated = 0;
const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
  ...pages.map(({ path, html }) => {
    const found = imagesOf(html);
    const changed = changedAt(path);
    images += found.length;
    if (changed) dated += 1;
    return [
      '  <url>',
      `    <loc>${SITE}${path}</loc>`,
      ...(changed ? [`    <lastmod>${changed}</lastmod>`] : []),
      ...found.map((image) => `    <image:image><image:loc>${image}</image:loc></image:image>`),
      '  </url>',
    ].join('\n');
  }),
  '</urlset>',
  '',
].join('\n');

await writeFile(join(DIST, 'sitemap.xml'), xml);

console.log(
  `sitemap.xml: ${pages.length} URL's, ${images} afbeeldingen, ${dated} met wijzigingsdatum` +
    (noindex ? `, ${noindex} overgeslagen wegens noindex` : ''),
);
if (behind.length) console.log(`sitemap.xml: ${behind.length} pagina's zijn veranderd sinds data/page-dates.json. Draai npm run dates.`);

/** Een verwijzing naar een adres dat niet bestaat houdt de build tegen, ook op Vercel. */
const dead = await deadAddresses();
if (dead.length) {
  console.error(`\n${dead.length} verwijzing(en) naar een adres op deze site dat niet bestaat:`);
  for (const { page, path } of dead.slice(0, 20)) console.error(`  - ${page} -> ${path}`);
  process.exit(1);
}
