/**
 * Loopt de hele site na in zeven weergaven, met veel controles tegelijk.
 *
 *   npm run check:all                     elke pagina
 *   npm run check:all -- home nl/notes    alleen die pagina's; `home` is de voordeur
 *
 * Draait na `npm run build` en leest `dist/`. Bouw niet terwijl hij loopt: een nieuwe build haalt de
 * bestanden weg onder een pagina die net geladen wordt, en dan meldt hij "geen h1".
 *
 * Het echte werk zit in `check-pages.mjs`. Dit knipt het op en draait de delen naast elkaar: elke
 * pagina in twee delen, en het menu in drie delen per taal, want dat is overal hetzelfde. Een deel
 * dat na twee minuten niet klaar is, krijgt één nieuwe kans.
 *
 * Van de landpagina's onder /wealth/ gaat er één per taal mee. Ze komen uit één sjabloon, en
 * `npm run check:country` kijkt of ze genoeg van elkaar verschillen.
 */
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { indexablePages } from './lib/built-pages.mjs';
import { inParallel } from './lib/browser.mjs';

const LIMIT = Number(process.env.MAX ?? Math.min(16, Math.max(4, availableParallelism() - 2)));
const PATIENCE = 120_000;
/** Telt op bij alle poorten. Nodig als een andere sessie op dezelfde computer ook controleert. */
const FROM = Number(process.env.FROM ?? 0);
const script = new URL('./check-pages.mjs', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

/** Git Bash maakt van een losse schuine streep een pad op je schijf, vandaar `home`. */
const wanted = process.argv.slice(2).map((name) => (name === 'home' ? '/' : name));
const { pages } = await indexablePages();
/** `check-pages.mjs` wil namen zonder schuine strepen; de voordeur is daar "/". */
const all = pages
  .map(({ path }) => path.replace(/^\/|\/$/g, '') || '/')
  .filter((name) => !/^(nl\/)?wealth\/[a-z]{2}$/.test(name) || name.endsWith('/nl'));
const names = wanted.length ? wanted : all;

const parts = [
  ...['working-hours', 'nl/working-hours'].flatMap((name) => ['0,1', '2,3', '4,5,6'].map((views) => ['--menu', `--views=${views}`, name])),
  ...names.flatMap((name) => ['0,1,2,3', '4,5,6'].map((views) => ['--no-menu', `--views=${views}`, name])),
];

/** Eén deel, op eigen poorten. Geeft wat het zei, en of het op tijd klaar was. */
const run = (args, at) =>
  new Promise((resolve) => {
    const child = spawn(process.execPath, [script, ...args], { env: { ...process.env, CHECK_PORT: String(8101 + FROM + at), CHECK_DEBUG_PORT: String(9341 + FROM + at) } });
    let said = '';
    child.stdout.on('data', (chunk) => (said += chunk));
    child.stderr.on('data', (chunk) => (said += chunk));
    const timer = setTimeout(() => child.kill(), PATIENCE);
    child.on('exit', (code) => {
      clearTimeout(timer);
      resolve({ code, said, stuck: code === null });
    });
  });

const start = Date.now();
const failures = [];
let checks = 0;
await inParallel(
  parts.map((args, at) => async () => {
    let result = await run(args, at);
    if (result.stuck) result = await run(args, at);
    checks += Number(result.said.match(/(\d+) controles/)?.[1] ?? 0);
    if (result.code !== 0) failures.push([args.join(' '), result.stuck ? 'liep twee keer vast' : result.said.trim().split('\n').slice(-12).join('\n')]);
  }),
  LIMIT,
);

for (const [what, said] of failures) console.log(`\n--- ${what}\n${said}`);
console.log(`\n${names.length} pagina's, ${parts.length - failures.length} van ${parts.length} delen in orde, ${checks} controles, ${Math.round((Date.now() - start) / 1000)} seconden.`);
process.exit(failures.length ? 1 : 0);
