/**
 * De deelafbeeldingen: één PNG van 1200x630 per pagina, in public/og/.
 *
 * Waarom dit bestaat: geen enkele pagina had een og:image, dus een link naar deze site
 * verscheen op Reddit, WhatsApp of X als een kale regel tekst. Op de plekken waar de
 * kaarten van deze site thuishoren (r/MapPorn, r/europe) is dat het verschil tussen een
 * bericht dat gezien wordt en een bericht dat wegzakt — en externe links zijn volgens
 * research/seo-audit.md de enige rem die niet met code op te lossen is.
 *
 * De kaart wordt niet apart ontworpen maar uit de pagina zelf gelezen: het kopje, de
 * kop en de eenheidsregel, precies zoals ze in de HTML staan. Daarmee kan de afbeelding
 * per definitie niet afwijken van de pagina, en hoeft hier geen enkel cijfer te staan.
 *
 * De PNG's gaan in de repo, net als de datasets. Vercel heeft geen Chrome, dus ze
 * worden lokaal gemaakt en meegecommit; draai dit opnieuw nadat een bron is ververst.
 *
 * De server, het starten van Chrome en de debugprotocol-client staan hier bewust los
 * van scripts/check-pages.mjs, waar dezelfde drie dingen staan. Dat is dubbel, maar
 * check-pages.mjs is een poort die moet blijven werken, en CLAUDE.md verbiedt een
 * refactor die niet gevraagd is. Werkt dit, dan kan een volgende sessie ze samenvoegen.
 */
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { readFile, readdir, mkdir, writeFile, rm } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cardPath } from '../src/lib/map-images.js';
import { EXAMPLE } from '../src/lib/game-data.js';
import { MATCHING } from '../src/lib/match-data.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const OUT = join(ROOT, 'public', 'og');
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = Number(process.env.OG_PORT ?? 8097);
const DEBUG = Number(process.env.OG_DEBUG ?? 9331);
/**
 * Een eigen profielmap per run. Blijft er een Chrome hangen van een afgebroken run,
 * dan houdt die het lockfile vast en kan de volgende run de map niet opruimen. Met een
 * unieke naam loopt dat nooit vast, en hoeft niemand browserprocessen af te schieten.
 */
const PROFILE = join(ROOT, `.og-profile-${process.pid}`);

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.csv': 'text/csv', '.xml': 'application/xml',
};

/** De map serveren zoals Vercel dat doet: /pad/ wordt /pad/index.html. */
function serve() {
  const server = createServer(async (request, response) => {
    let path = decodeURIComponent(request.url.split('?')[0]);
    if (path.endsWith('/')) path += 'index.html';
    try {
      const body = await readFile(join(DIST, path));
      response.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' });
      response.end(body);
    } catch {
      response.writeHead(404, { 'content-type': 'text/plain' });
      response.end('404');
    }
  });
  return new Promise((done) => server.listen(PORT, '127.0.0.1', () => done(server)));
}

async function browser() {
  await rm(PROFILE, { recursive: true, force: true });
  await mkdir(PROFILE, { recursive: true });
  const chrome = spawn(CHROME, [
    '--headless=new', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${PROFILE}`,
    '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', 'about:blank',
  ], { stdio: 'ignore' });

  chrome.on('error', (error) => {
    console.error(`Chrome start niet (${CHROME}): ${error.message}\nZet CHROME= naar het pad van je browser.`);
    process.exit(1);
  });

  for (let i = 0; i < 80; i += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${DEBUG}/json/new?about:blank`, { method: 'PUT' });
      if (response.ok) return { chrome, url: (await response.json()).webSocketDebuggerUrl };
    } catch {}
    await new Promise((done) => setTimeout(done, 250));
  }
  throw new Error(`Chrome luistert niet op poort ${DEBUG}.`);
}

async function connect(url) {
  const socket = new WebSocket(url);
  await new Promise((done, fail) => {
    socket.onopen = done;
    socket.onerror = () => fail(new Error('Verbinding met Chrome mislukt.'));
  });

  let next = 1;
  const pending = new Map();
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { done, fail } = pending.get(message.id);
      pending.delete(message.id);
      message.error ? fail(new Error(JSON.stringify(message.error))) : done(message.result);
    }
  };

  const send = (method, params = {}) =>
    new Promise((done, fail) => {
      const id = next++;
      pending.set(id, { done, fail });
      socket.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (pending.delete(id)) fail(new Error(`${method} gaf geen antwoord binnen 20s.`));
      }, 20000);
    });

  return { send, close: () => socket.close() };
}

/** Elke indexeerbare pagina in dist. */
async function pages() {
  const found = [];
  const walk = async (dir, path) => {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.name.startsWith('_')) continue;
      if (entry.isDirectory()) await walk(join(dir, entry.name), `${path}/${entry.name}`);
      else if (entry.name === 'index.html') {
        const html = await readFile(join(dir, entry.name), 'utf8');
        if (!/name="robots"[^>]*noindex/.test(html)) found.push(`${path}/`);
      }
    }
  };
  await walk(DIST, '');
  return found.sort();
}

/**
 * De kaart, opgebouwd uit wat er al op de pagina staat.
 *
 * Draait in de pagina zelf, dus met de lettertypen en de kleurvariabelen die daar al
 * geladen zijn. Leest het kopje, de kop en de eenheidsregel; vindt hij geen kop, dan
 * valt hij terug op de titel van het document.
 *
 * De test over jouw land krijgt de kaart erbij, in kleuren die niets zeggen: een uitslag is het niet.
 *
 * Alleen het spel krijgt er verder een tekening bij: het voorbeeldbord in gekleurde vakjes. Zo ziet
 * een gedeelde link eruit als een spel, en er staat geen land in.
 */
const CARD = `(() => {
  const board = document.querySelector('[data-gm-row]') ? ${JSON.stringify(EXAMPLE.flat())} : [];
  const map = document.querySelector('[data-wc-map]');
  const text = (sel) => (document.querySelector(sel)?.textContent ?? '').replace(/\\s+/g, ' ').trim();
  const eyebrow = text('.hero .eyebrow');
  const heading = text('.hero h1') || document.title.split('|')[0].trim();
  const unit = text('.hero .unit');
  const giant = text('.hero .giant');
  const lead = heading.replace(giant, '').replace(/\\s+/g, ' ').trim();

  document.documentElement.style.colorScheme = 'light';
  document.body.innerHTML = \`
    <div id="og-card" class="\${map ? 'og-with-map' : ''}">
      \${map ? '<svg class="og-map" viewBox="10 20 850 800">' + map.innerHTML + '</svg>' : ''}
      <div class="og-top">
        <span class="og-dot"></span>
        <span class="og-brand">HumanAverage</span>
      </div>
      <div class="og-body">
        \${eyebrow ? '<p class="og-eyebrow">' + eyebrow + '</p>' : ''}
        <p class="og-head">\${lead}</p>
        \${giant ? '<p class="og-giant">' + giant + '</p>' : ''}
        \${unit ? '<p class="og-unit">' + unit + '</p>' : ''}
        \${board.length ? '<p class="og-board">' + board.map((hint) => '<i class="og-' + hint + '"></i>').join('') + '</p>' : ''}
      </div>
      <p class="og-foot">humanaverage.com</p>
    </div>\`;

  const style = document.createElement('style');
  style.textContent = \`
    html, body { margin:0; padding:0; background:#fff; }
    #og-card {
      width:1200px; height:630px; box-sizing:border-box; padding:70px 80px;
      display:flex; flex-direction:column; justify-content:space-between;
      background:linear-gradient(135deg,#fbfbfd 0%,#f2f1f8 55%,#eceaf6 100%);
      color:#15141a;
    }
    .og-top { display:flex; align-items:center; gap:14px; }
    .og-dot { width:30px; height:30px; border-radius:50%;
      background:conic-gradient(from 210deg,#f5a524,#e5484d,#8e4ec6,#0090ff,#30a46c,#f5a524); }
    .og-brand { font-size:27px; font-weight:700; letter-spacing:-0.01em; }
    .og-body { display:flex; flex-direction:column; gap:6px; }
    .og-eyebrow { margin:0 0 10px; font-size:21px; letter-spacing:0.14em; text-transform:uppercase; color:#6b6878; }
    .og-head { margin:0; font-size:60px; line-height:1.08; font-weight:800; letter-spacing:-0.025em; max-width:17ch; }
    .og-giant { margin:12px 0 0; font-size:96px; line-height:1; font-weight:800; letter-spacing:-0.04em; }
    .og-unit { margin:10px 0 0; font-size:26px; color:#4a4756; }
    .og-foot { margin:0; font-size:23px; color:#6b6878; }
    .og-board { display:grid; grid-template-columns:repeat(6,64px); gap:10px; margin:26px 0 0; }
    .og-board i { height:64px; border-radius:14px; }
    #og-card.og-with-map { position:relative; color:#fff; background:linear-gradient(120deg,#0d1020 30%,#3a1746 100%); }
    .og-with-map .og-head { max-width:9.5ch; font-size:76px; } .og-with-map :is(.og-eyebrow, .og-foot) { color:#cfd3e6; }
    .og-map { position:absolute; right:0; top:0; height:630px; width:670px; }
    .og-map path { stroke:#0d1020; stroke-width:1.4; fill:#343a54; }
    \${map ? [...map.children].map((path) => path.dataset.c).filter((code) => ${JSON.stringify(MATCHING)}.includes(code)).map((code, i) => '.og-map [data-c=' + code + '] { fill: var(--r' + (i * 5 % 6) + '); }').join(' ') : ''}
    .og-higher { background:oklch(0.66 0.17 48); } .og-lower { background:oklch(0.58 0.16 255); } .og-same { background:oklch(0.58 0.15 148); }
  \`;
  document.head.appendChild(style);
  return JSON.stringify({ heading: heading.slice(0, 80), giant });
})()`;

const slug = (path) => (path === '/' ? 'home' : path.replace(/^\/|\/$/g, '').replace(/\//g, '-'));

async function main() {
  const server = await serve();
  const { chrome, url } = await browser();
  const { send, close } = await connect(url);
  await mkdir(OUT, { recursive: true });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1200, height: 630, deviceScaleFactor: 1, mobile: false,
  });

  /**
   * Zonder deze regel staat er een verkeerd cijfer op de kaart.
   *
   * De kopcijfers tellen omhoog bij het laden (src/lib/countup.js). Een foto halverwege
   * die animatie legt een getal vast dat nooit heeft bestaan: de eerste run zette 20,2
   * op de kaart van /leaving-home/ terwijl het cijfer 26,3 is. countup.js slaat de
   * animatie over bij prefers-reduced-motion, dus zetten we die aan. Daarmee hangt de
   * foto niet langer van timing af.
   */
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });

  /**
   * Niet de pagina's met een kaartafbeelding: die krijgen hun deelafbeelding van
   * scripts/build-maps.mjs, in elke taal. En niet /nl/: een Nederlandse pagina zonder kaart
   * wijst naar de Engelse afbeelding (BaseV2.astro), dus die bestanden gebruikte niemand. De
   * test over jouw land is de uitzondering. Met namen erachter maakt dit alleen die pagina's:
   * `npm run og -- which-country nl-which-country`.
   */
  const only = process.argv.slice(2);
  const list = (await pages()).filter((path) => (!path.startsWith('/nl/') || path === '/nl/which-country/') && !cardPath(path, 'en') && (!only.length || only.includes(slug(path))));
  let made = 0;

  for (const path of list) {
    await send('Page.navigate', { url: `http://127.0.0.1:${PORT}${path}` });
    await new Promise((done) => setTimeout(done, 450));
    const { result } = await send('Runtime.evaluate', { expression: CARD, returnByValue: true });
    if (!result.value) {
      console.error(`  geen kop gevonden: ${path}`);
      continue;
    }

    /**
     * De poort van dit script: het cijfer op de kaart moet letterlijk het cijfer uit de
     * gebouwde pagina zijn. Wijkt het af, dan is de animatie toch gelopen en zou er een
     * getal gedeeld worden dat nergens staat. Dan stoppen we — een foute deelafbeelding
     * is erger dan geen deelafbeelding, want hij gaat rond zonder dat iemand hem naast
     * de pagina legt.
     */
    const { heading, giant } = JSON.parse(result.value);
    if (giant) {
      const html = await readFile(join(DIST, path, 'index.html'), 'utf8');
      const source = html.match(/<span class="giant[^"]*"[^>]*>([^<]*)<\/span>/)?.[1]?.trim();
      if (source && source !== giant) {
        throw new Error(
          `${path}: de kaart toont ${giant} maar de pagina zegt ${source}. ` +
            'De omhoogtellende animatie is toch gelopen; de foto is niet te vertrouwen.',
        );
      }
    }
    if (!heading) {
      console.error(`  geen kop gevonden: ${path}`);
      continue;
    }
    await new Promise((done) => setTimeout(done, 160));
    /**
     * JPEG, niet PNG. De kaart heeft een verloop als achtergrond en dat comprimeert
     * slecht als PNG: 230 kB per stuk, 14 MB per set, en die hele set verandert bij
     * elke dataverversing. Als JPEG op kwaliteit 88 is het ongeveer een vijfde, en
     * op een deelkaart is dat verschil niet te zien.
     */
    const { data } = await send('Page.captureScreenshot', {
      format: 'jpeg',
      quality: 88,
      clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 },
      captureBeyondViewport: true,
    });
    await writeFile(join(OUT, `${slug(path)}.jpg`), Buffer.from(data, 'base64'));
    made += 1;
  }

  close();
  chrome.kill();
  server.close();

  /**
   * Opruimen mag mislukken. Windows laat het lockfile van Chrome pas los als het
   * proces echt weg is, en dat duurt soms langer dan deze regel. De afbeeldingen staan
   * er dan al, dus een foutmelding hier zou het script laten omvallen op iets dat niets
   * met het resultaat te maken heeft.
   */
  for (let i = 0; i < 20; i += 1) {
    try {
      await rm(PROFILE, { recursive: true, force: true });
      break;
    } catch {
      await new Promise((done) => setTimeout(done, 250));
    }
  }

  console.log(`${made} deelafbeeldingen geschreven naar public/og/`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
