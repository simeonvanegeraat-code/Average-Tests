/**
 * Vertelt zoekmachines welke pagina's op de echte site veranderd zijn (IndexNow).
 *
 *   npm run indexnow -- --dry     laat zien wat het zou melden, verstuurt niets
 *   npm run indexnow              meldt wat er sinds gisteren veranderde
 *   npm run indexnow -- 7         meldt wat er de afgelopen 7 dagen veranderde
 *
 * Gratis en zonder account. Eén melding gaat naar alle deelnemers: Bing (waar ook DuckDuckGo
 * op draait), Yandex, Seznam, Naver, Yep, Amazon en het Internet Archive. Google doet niet mee;
 * die leest de <lastmod> in de sitemap.
 *
 * Het bewijs dat de site van ons is, is een bestand in public/ met de sleutel als naam en als
 * inhoud. Die sleutel is geen geheim dat iets opent: wie hem kent, kan alleen onze eigen
 * adressen aanmelden.
 *
 * Alleen na het samenvoegen, als de pagina's live staan: het script leest de sitemap van de
 * echte site en niet wat er hier gebouwd is. En alleen wat veranderd is, want elke melding
 * telt mee in het ophaalbudget van de site (FAQ van indexnow.org).
 */
import { readdir, readFile } from 'node:fs/promises';
import { SITE } from './lib/built-pages.mjs';

const ENDPOINT = 'https://api.indexnow.org/indexnow';
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const days = Number(args.find((arg) => /^\d+$/.test(arg)) ?? 1);

const PUBLIC = new URL('../public/', import.meta.url);
const keyFile = (await readdir(PUBLIC)).find((name) => /^[0-9a-f]{32}\.txt$/.test(name));
if (!keyFile) throw new Error('Geen sleutelbestand in public/ (32 tekens, .txt).');
const key = (await readFile(new URL(keyFile, PUBLIC), 'utf8')).trim();
if (`${key}.txt` !== keyFile) throw new Error(`De inhoud van ${keyFile} is niet gelijk aan de naam.`);

const live = await fetch(`${SITE}/${keyFile}`);
if (!live.ok || (await live.text()).trim() !== key) {
  throw new Error(`Het sleutelbestand staat nog niet op de echte site (${live.status}). Eerst samenvoegen.`);
}

const sitemap = await (await fetch(`${SITE}/sitemap.xml`)).text();
const since = Date.now() - days * 24 * 60 * 60 * 1000;
const changed = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)]
  .map(([, entry]) => ({
    url: entry.match(/<loc>([^<]+)<\/loc>/)[1],
    at: Date.parse(entry.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1] ?? ''),
  }))
  .filter(({ at }) => at >= since)
  .map(({ url }) => url);

console.log(`${changed.length} pagina's veranderd in de afgelopen ${days === 1 ? 'dag' : `${days} dagen`}.`);
if (!changed.length || dry) {
  if (dry) console.log(changed.slice(0, 5).concat(changed.length > 5 ? [`… en ${changed.length - 5} andere`] : []).join('\n'));
  console.log('Niets verstuurd.');
  process.exit(0);
}

const answer = await fetch(ENDPOINT, {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: new URL(SITE).host, key, urlList: changed }),
});

/** Wat elk antwoord volgens indexnow.org/documentation betekent. */
const MEANS = {
  200: 'ontvangen',
  202: 'ontvangen, de sleutel wordt nog gecontroleerd',
  400: 'de vorm van het verzoek klopt niet',
  403: 'de sleutel klopt niet of het sleutelbestand is niet gevonden',
  422: 'een adres hoort niet bij deze site, of de sleutel heeft de verkeerde vorm',
  429: 'te vaak achter elkaar gemeld; wacht en probeer het later',
};
console.log(`IndexNow antwoordt ${answer.status}: ${MEANS[answer.status] ?? 'onbekend antwoord'}.`);
if (!answer.ok) process.exit(1);
