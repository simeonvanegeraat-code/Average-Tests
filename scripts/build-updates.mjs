/**
 * Bouwt data/updates.json: het logboek achter /updates/.
 *
 *   node scripts/build-updates.mjs
 *
 * Waarom dit bestaat: AdSense eist dat een site "doorlopend wordt beheerd en structureel
 * onderhouden" (eis 2, zie research/adsense-ready-plan.md). De git-historie bewijst dat al
 * — 22 actieve dagen tussen 20 oktober en 5 december — maar een bezoeker en een
 * beoordelaar zien die historie niet. Deze pagina maakt hem zichtbaar.
 *
 * De regel uit CLAUDE.md geldt onverkort: geen enkel getal en geen enkele regel staat met
 * de hand in de pagina. Elke regel hieronder is een echte commit met zijn eigen datum, en
 * de onderwerpsregel is de omschrijving. Verzin hier nooit een entry bij.
 *
 * Wat er NIET in komt: refactors, onderzoeksnotities, stijlwijzigingen en gereedschap.
 * Een logboek van alles is ruis; dit filtert op wat een bezoeker ziet of wat de cijfers
 * verandert.
 */
import { execFileSync } from 'node:child_process';
import { readFile, writeFile, readdir } from 'node:fs/promises';

const SINCE = '2026-10-01';   // de dag dat de huidige site begon
const SEP = '\u0001';
const OUT = new URL('../data/updates.json', import.meta.url);
const RAW = new URL('../data/raw/', import.meta.url);

/* --- 1. de commits ---------------------------------------------------------- */

const log = execFileSync('git', [
  'log', 'main', `--since=${SINCE}`, '--no-merges',
  '--date=short', `--pretty=format:${SEP}%H|%ad|%s`, '--name-status',
], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

const commits = log.split(SEP).filter(Boolean).map((block) => {
  const [header, ...lines] = block.split('\n');
  const [sha, date, ...rest] = header.split('|');
  return {
    sha,
    date,
    subject: rest.join('|').trim(),
    files: lines.filter(Boolean).map((line) => {
      const [status, ...path] = line.split('\t');
      return { status: status[0], path: path.join('\t') };
    }),
  };
});

/**
 * Welke soort verandering is dit?
 *
 * Volgorde telt: een nieuw artikel is ook een nieuwe pagina, en een commit die data en een
 * pagina raakt is voor de lezer het nieuws van de pagina. De Nederlandse spiegelpagina's
 * onder src/pages/nl/ tellen niet apart — dezelfde verandering, andere taal.
 */
/**
 * Werkwoorden waarmee een commit zegt dat hij iets herstelt. Bewust een korte, expliciete
 * lijst in plaats van een slimme test: het risico mag zijn dat we een correctie missen,
 * nooit dat we er een verzinnen. Staat de lijst hier, dan is hij na te lezen.
 */
const CORRECTS = /^(Fix|Stop|Remove|Correct|Drop|Restore|Repair|Undo|Leave|Skip)\b/;

/** Raakt deze commit iets dat een bezoeker ziet, of alleen gereedschap? */
const VISIBLE = (p) => /^(src\/pages|src\/lib|src\/components|data)\//.test(p);

/**
 * Commits die het filter terecht vindt maar die op een publieke pagina niets zeggen.
 *
 * Dit is redactie, geen verzinsel: de regel "verzin nooit een entry" blijft heel, maar een
 * regel die een lezer niets vertelt hoort er ook niet. Elke uitzondering staat hier mét
 * reden, zodat ze na te lezen is.
 *
 * Groeit deze lijst voorbij een handvol, dan deugt het filter niet en moet dát veranderen,
 * niet deze lijst.
 */
const EXCLUDED = new Map([
  ['894e21d', 'raakte alleen een codecommentaar in unemployment/index.astro; de pagina zelf veranderde niet'],
]);

function classify(commit) {
  const added = commit.files.filter((f) => f.status === 'A').map((f) => f.path);
  const all = commit.files.map((f) => f.path);

  if (added.some((p) => /^src\/pages\/notes\/.+\.astro$/.test(p))) return 'article';
  if (added.some((p) => /^src\/pages\/(?!nl\/).+index\.astro$/.test(p))) return 'page';
  if (all.some((p) => /^data\/[a-z0-9-]+\/index\.json$/.test(p))) return 'data';

  // Een correctie telt alleen als hij een pagina, een lib of de data raakte. "Stop the
  // Vercel bot commenting on every pull request" is onderhoud, maar niets dat je ziet.
  if (CORRECTS.test(commit.subject) && all.some(VISIBLE)) return 'correction';
  return null;
}

const entries = commits
  .map((c) => ({ ...c, kind: classify(c) }))
  .filter((c) => c.kind && !EXCLUDED.has(c.sha.slice(0, 7)))
  .map(({ sha, date, subject, kind }) => ({ sha: sha.slice(0, 7), date, subject, kind }));

/* --- 2. hoe vers elke bron is ----------------------------------------------- */

/**
 * Hoe vers elke uitgever is, uit de gecommitte data plus git.
 *
 * Eerst stond hier de ophaaldatum uit `data/raw/<bron>/fetch-log.json`. Dat was fout om
 * een reden die pas opviel toen de vermogensdata ververst werd: `data/raw/` staat in
 * .gitignore. Die datum kon dus nooit gecontroleerd worden door iemand anders, en hij
 * loopt stil achter zodra een verversing landt zonder dat dit bestand opnieuw draait.
 *
 * Wat hier nu staat komt uit twee dingen die wél in de repo zitten: het gepubliceerde
 * dekkingsveld in data/<set>/index.json, en de datum van de laatste commit die die map
 * raakte. Allebei na te rekenen, door de poort en door een vreemde.
 */
async function sources() {
  const DATA = new URL('../data/', import.meta.url);
  const byPublisher = new Map();

  for (const dir of await readdir(DATA, { withFileTypes: true })) {
    if (!dir.isDirectory() || dir.name === 'raw' || dir.name === 'geo') continue;
    let index;
    try {
      index = JSON.parse(await readFile(new URL(`${dir.name}/index.json`, DATA), 'utf8'));
    } catch {
      continue;                               // geen index.json: geen dataset
    }

    const publisher = typeof index.source === 'string'
      ? index.source
      : index.source?.publisher ?? null;
    if (!publisher) continue;

    // De laatste commit die deze dataset raakte. Dit is de verversdatum, en anders dan
    // een fetch-log staat hij in de historie van iedereen die de repo kloont.
    const refreshed = execFileSync('git', [
      'log', '-1', '--format=%ad', '--date=short', '--', `data/${dir.name}/`,
    ], { encoding: 'utf8' }).trim();

    const coverage = index.latestPeriod ?? (index.latestYear ? String(index.latestYear) : null);

    const entry = byPublisher.get(publisher) ?? { publisher, datasets: 0, refreshed: '', coverage: null };
    entry.datasets += 1;
    if (refreshed > entry.refreshed) entry.refreshed = refreshed;
    if (coverage && (!entry.coverage || coverage > entry.coverage)) entry.coverage = coverage;
    byPublisher.set(publisher, entry);
  }

  return [...byPublisher.values()].sort((a, b) => (a.refreshed < b.refreshed ? 1 : -1));
}

/* --- 3. wegschrijven -------------------------------------------------------- */

const byKind = entries.reduce((acc, e) => ({ ...acc, [e.kind]: (acc[e.kind] ?? 0) + 1 }), {});
const days = [...new Set(entries.map((e) => e.date))];

await writeFile(OUT, JSON.stringify({
  generated: new Date().toISOString().slice(0, 10),
  since: SINCE,
  entries,
  activeDays: days.length,
  firstDay: days.at(-1) ?? null,
  lastDay: days[0] ?? null,
  counts: byKind,
  sources: await sources(),
}, null, 1) + '\n');

console.log(`${entries.length} regels -> data/updates.json`);
console.log(`  ${days.length} dagen met werk, van ${days.at(-1)} tot ${days[0]}`);
console.log(`  ${Object.entries(byKind).map(([k, n]) => `${k}=${n}`).join(', ')}`);
