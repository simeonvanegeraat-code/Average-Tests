/**
 * Meet hoe de artikelen op /notes/ geschreven zijn, naast de richtwaarden uit
 * research/writing-rules.md.
 *
 *   npm run build && npm run notes:measure
 *   npm run notes:measure -- pension-age-europe
 *
 * Waarom dit bestaat. De schrijfregels waren tot 18 december 2026 een lijst die niemand
 * narekende. Toen dat wel gebeurde bleek een regel over de lengte ("900 tot 1.400 woorden")
 * voor acht van de veertien artikelen niet te kloppen, en stonden er twee keer zoveel
 * getallen in als in een cijferbericht van BNR. Een regel die je kunt meten, hoort een
 * meting te hebben.
 *
 * Dit is een spiegel en geen poort: het script faalt nooit. Een zin van dertig woorden kan
 * de goede zijn. Wat buiten de richtwaarde valt krijgt een sterretje, en dan kijk je.
 *
 * De definities zijn letterlijk die van de BNR-meting van 19 december 2026 (zie "Wat BNR
 * werkelijk doet" in de schrijfregels); verander je er hier een, dan zijn de twee kolommen
 * niet meer vergelijkbaar. Wat meetelt is de lopende tekst: inleiding, alinea's en
 * opsommingen. Grafieken, tabellen, de regel met auteur en datum en de kaartjes onderaan
 * tellen niet mee.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

/**
 * De richtwaarden. `max` en `min` krijgen een sterretje als een artikel erbuiten valt; een
 * maat zonder grens staat er om te kunnen vergelijken. De onderbouwing per regel staat in
 * research/writing-rules.md.
 */
const MEASURES = [
  { key: 'title', head: 'kop', max: 70 },
  { key: 'words', head: 'woorden' },
  { key: 'sentence', head: 'w/zin', max: 17, decimals: 1 },
  { key: 'long', head: '>25w', max: 10, suffix: '%' },
  { key: 'paragraph', head: 'w/alinea', max: 60 },
  { key: 'perHeading', head: 'w/kopje', min: 110 },
  { key: 'numbers', head: 'getal/100', max: 5, decimals: 1 },
  { key: 'self', head: 'zelf', max: 0 },
];

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'", '#38': '&' };
const plain = (html) =>
  html.replace(/<[^>]+>/g, '').replace(/&(#?\w+);/g, (match, name) => ENTITIES[name] ?? match).replace(/\s+/g, ' ').trim();

/** Een zin eindigt ook op een aanhalingsteken: zonder dat plakken twee zinnen aan elkaar. */
const sentences = (text) =>
  text.split(/(?<=[.!?…][’'"”)]?)\s+(?=[‘'"“(]?[A-ZÀ-Ý0-9])/).map((part) => part.trim()).filter(Boolean);
/** Een los streepje is geen woord. */
const words = (text) => text.split(/\s+/).filter((part) => /[\p{L}\p{N}]/u.test(part)).length;
const mean = (list) => list.reduce((sum, value) => sum + value, 0) / (list.length || 1);
const median = (list) => {
  const sorted = [...list].sort((a, b) => a - b);
  const half = sorted.length / 2;
  return sorted.length % 2 ? sorted[Math.floor(half)] : (sorted[half - 1] + sorted[half]) / 2;
};

function read(file) {
  let html = readFileSync(file, 'utf8');
  html = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  // Alles na de tekst: de kaartjes naar de metriek en de bronregel.
  const next = html.indexOf('aria-labelledby="art-next"');
  if (next > 0) html = html.slice(0, next);
  html = html.replace(/<(script|style|svg|figure|table|details)\b[\s\S]*?<\/\1>/g, ' ');

  const title = plain(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '');
  const blocks = [...html.matchAll(/<(p|li|h2|h3)\b([^>]*)>([\s\S]*?)<\/\1>/g)]
    .filter(([, , attributes]) => !/class="[^"]*\b(eyebrow|unit|art-byline)\b/.test(attributes))
    .map(([, tag, , inner]) => ({ tag, text: plain(inner) }))
    .filter((block) => block.text);
  return { title, blocks };
}

function measure({ title, blocks }) {
  const paragraphs = blocks.filter((block) => !block.tag.startsWith('h')).map((block) => block.text);
  const headings = blocks.filter((block) => block.tag.startsWith('h')).length;
  const text = paragraphs.join(' ');
  const lengths = paragraphs.flatMap(sentences).map(words);
  const total = words(text);
  return {
    title: title.length,
    words: total,
    sentence: mean(lengths),
    long: (lengths.filter((length) => length > 25).length / lengths.length) * 100,
    paragraph: total / paragraphs.length,
    perHeading: total / (headings + 1),
    numbers: ((text.match(/\d[\d.,]*/g) ?? []).length / total) * 100,
    self: (text.match(/\b(this note|this article|dit artikel|dit stuk)\b/gi) ?? []).length,
  };
}

const wanted = process.argv.slice(2);
if (!existsSync(join(DIST, 'notes'))) {
  console.error('Geen dist/notes/. Draai eerst npm run build.');
  process.exit(1);
}

for (const [lang, dir] of [['en', 'notes'], ['nl', join('nl', 'notes')]]) {
  const slugs = readdirSync(join(DIST, dir), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && (!wanted.length || wanted.includes(entry.name)))
    .map((entry) => entry.name);
  if (!slugs.length) continue;

  const rows = slugs.map((slug) => ({ slug, ...measure(read(join(DIST, dir, slug, 'index.html'))) }));
  const cell = (row, { key, max, min, suffix = '', decimals = 0 }) => {
    const value = Number(row[key].toFixed(decimals));
    const off = (max !== undefined && value > max) || (min !== undefined && value < min);
    return value.toFixed(decimals) + suffix + (off ? '*' : ' ');
  };
  const line = (name, row) =>
    name.slice(0, 41).padEnd(42) + MEASURES.map((m) => cell(row, m).padStart(Math.max(m.head.length, 7) + 2)).join('');

  console.log(`\n${lang}`.padEnd(43) + MEASURES.map((m) => `${m.head} `.padStart(Math.max(m.head.length, 7) + 2)).join(''));
  for (const row of rows) console.log(line(row.slug, row));
  if (rows.length > 1) {
    const middle = Object.fromEntries(MEASURES.map(({ key }) => [key, median(rows.map((row) => row[key]))]));
    console.log(line('mediaan', middle));
  }
}

const limits = MEASURES.filter((m) => m.max !== undefined || m.min !== undefined)
  .map((m) => `${m.head} ${m.max !== undefined ? `hoogstens ${m.max}` : `minstens ${m.min}`}${m.suffix ?? ''}`);
console.log(`\nRichtwaarden: ${limits.join(', ')}. Een * valt erbuiten.`);
