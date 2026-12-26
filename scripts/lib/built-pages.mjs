/**
 * Lezen wat er in `dist/` gebouwd is: welke pagina's, en wat er voor een lezer op staat.
 *
 * Gebruikt door de sitemap en door `npm run dates`. Eén lezer, zodat de datum in de sitemap
 * en de vingerafdruk waar hij op rust niet uit elkaar kunnen lopen.
 */
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

export const SITE = 'https://www.humanaverage.com';
export const DIST = new URL('../../dist/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

/** Pagina's die wel bereikbaar moeten zijn maar niet in de index horen. */
const EXCLUDE = [/^404\.html$/, /^_astro\//];

/**
 * Een pagina die zichzelf op noindex zet, hoort niet in de sitemap.
 *
 * Dit is geen tweede lijst maar een vraag aan de pagina zelf, en dat is met opzet. Op
 * 3 november stonden de veertig Nederlandse pagina's op noindex én in de sitemap, en dat
 * levert in Search Console veertig "Submitted URL marked noindex"-fouten op — in het
 * enige meetinstrument dat deze site heeft. Een tweede lijst hier zou precies die fout
 * opnieuw mogelijk maken zodra het noindex ergens verandert.
 *
 * Zo niet: zodra BaseV2 het noindex eraf haalt, komen die URL's hier vanzelf weer in.
 */
const isNoindex = (html) => /<meta[^>]+name="robots"[^>]+content="[^"]*noindex/i.test(html);

async function walk(dir, found = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) await walk(full, found);
    else if (entry.name.endsWith('.html')) found.push(full);
  }
  return found;
}

/** Elke pagina die geïndexeerd mag worden: `{ path: '/working-hours/', html }`, op volgorde van adres. */
export async function indexablePages(dist = DIST) {
  const pages = [];
  let noindex = 0;
  for (const file of await walk(dist)) {
    const rel = relative(dist, file).split('\\').join('/');
    const html = await readFile(file, 'utf8');
    if (isNoindex(html)) noindex += 1;
    else if (!EXCLUDE.some((re) => re.test(rel))) {
      // index.html wordt de map zelf: /height/index.html -> /height/
      pages.push({ path: `/${rel.endsWith('index.html') ? rel.slice(0, -'index.html'.length) : rel}`, html });
    }
  }
  pages.sort((a, b) => (a.path < b.path ? -1 : 1));
  return { pages, noindex };
}

/**
 * De vingerafdruk van wat er voor een lezer op de pagina staat: titel, omschrijving, en
 * binnen <main> de tekst, de links en de afbeeldingen.
 *
 * Wat er niet in zit, met opzet: de balk en de voettekst (die staan op elke pagina en
 * zouden alles tegelijk "gewijzigd" noemen), scripts, opmaak, tekeningen, en de namen van
 * gebundelde bestanden. Google noemt een wijziging van de hoofdtekst of van links
 * betekenisvol, en een ander stukje in de zijbalk of voettekst uitdrukkelijk niet.
 */
export function contentOf(html) {
  const main = html.match(/<main\b[\s\S]*<\/main>/)?.[0];
  if (!main) throw new Error('contentOf: deze pagina heeft geen <main>.');
  const body = main.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, ' ').replace(/<!--[\s\S]*?-->/g, ' ');
  const linksAndImages = [...body.matchAll(/<(?:a|img)\b[^>]*?\s(?:href|src)="([^"]*)"/g)].map((match) => match[1]);
  const alts = [...body.matchAll(/<img\b[^>]*?\salt="([^"]*)"/g)].map((match) => match[1]);
  const text = body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
  const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
  return [title, description, text, ...linksAndImages, ...alts].join('\n');
}

export const fingerprint = (html) => createHash('sha256').update(contentOf(html)).digest('hex').slice(0, 12);
