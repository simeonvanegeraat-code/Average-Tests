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
 * De ophaaldatum per bron, uit de fetch-logs die elke pipeline zelf wegschrijft. Dit is
 * het cijfer dat een beoordelaar zoekt: niet "wij onderhouden dit", maar wanneer de data
 * voor het laatst bij de uitgever is opgehaald.
 */
async function sources() {
  const out = [];
  for (const dir of await readdir(RAW, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    try {
      const log = JSON.parse(await readFile(new URL(`${dir.name}/fetch-log.json`, RAW), 'utf8'));
      if (!log.fetchedOn) continue;
      out.push({ key: dir.name, fetchedOn: String(log.fetchedOn).slice(0, 10) });
    } catch {
      // Geen fetch-log: die bron schrijft er geen. Liever overslaan dan een datum verzinnen.
    }
  }
  return out.sort((a, b) => (a.fetchedOn < b.fetchedOn ? 1 : -1));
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
