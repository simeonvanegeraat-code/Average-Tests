/**
 * Controleert de gebouwde site in een echte browser.
 *
 *   npm run check                      alle pagina's, breed-licht en smal-donker
 *   npm run check -- /pension-age/     alleen die pagina, alle breedtes en beide thema's
 *   npm run check -- --shots           plus een schermafdruk per combinatie in dist-shots/
 *
 * Een lange lijst gaat sneller in delen naast elkaar, elk op zijn eigen poorten. Het menu
 * is op elke pagina hetzelfde, dus dat hoeft maar één deel per taal te doen:
 *
 *   CHECK_PORT=8101 CHECK_DEBUG_PORT=9341 npm run check -- --menu wealth &
 *   CHECK_PORT=8102 CHECK_DEBUG_PORT=9342 npm run check -- --no-menu wealth &
 *   CHECK_PORT=8103 CHECK_DEBUG_PORT=9343 npm run check -- --no-menu pension-age &
 *
 * `--views=0,1,2` beperkt een deel tot die weergaven (de volgorde staat in DEEP).
 *
 * Draait na `npm run build` en leest `dist/`. Geen dependency: Node serveert de map
 * zelf en praat met een headless Chrome over het debugprotocol. Zet CHROME als je
 * browser ergens anders staat dan de standaardplek op Windows.
 *
 * **Waarom dit bestaat.** De paneelbrowser in de editor vuurt geen
 * requestAnimationFrame, dus alles wat animeert lijkt daar stuk, en naar een
 * schermafdruk kijken vindt niet wat hier gevonden moet worden. Alle vier de
 * controles hieronder hebben een echte fout op de live site gevangen:
 *
 * 1. **Onthulde blokken.** De observer achter `data-reveal` stond op drempel 0,15.
 *    Een blok hoger dan het venster gedeeld door die drempel haalt hem nooit — op
 *    een telefoon bleef zo een hele sectie op opacity 0 staan. Op een breed scherm
 *    was daar niets van te zien.
 * 2. **Echt klikken.** Het megamenu ving een dag lang geen enkele klik: `.nav-shell`
 *    zet `pointer-events: none` en `.catalogue` zette het niet terug. Kleuren,
 *    contrast en aria klopten allemaal. Alleen een echte muisklik vindt dit.
 * 3. **Rommel in de tekst.** "in  the EU Labour Force Survey was reorganized" stond
 *    er omdat het breukjaar null was. Een lege plek in een zin leest als een zin.
 * 4. **Overloop.** Alles wat buiten het venster steekt en niet in een scrollbaar
 *    gebied zit.
 * 5. **Verborgen dat er toch staat.** Een component gaf .result een eigen `display`, en
 *    die won het van het hidden-attribuut: op elke metriekpagina stond een leeg vak onder
 *    het formulier. In de HTML klopte het, op het scherm niet.
 */
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile, readdir, mkdir, writeFile, rm } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { QUIET, WITHOUT_ADS } from './lib/browser.mjs';

const DIST = new URL('../dist/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const SHOT_DIR = new URL('../dist-shots/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = Number(process.env.CHECK_PORT ?? 8099);
const DEBUG = Number(process.env.CHECK_DEBUG_PORT ?? 9333);
/** Een profielmap per debugpoort, zodat meerdere controles naast elkaar kunnen draaien. */
const PROFILE = new URL(`../dist-shots/.chrome-${DEBUG}/`, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.ico': 'image/x-icon', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.xml': 'application/xml', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json',
};

const args = process.argv.slice(2);
const shots = args.includes('--shots');
/** `--menu`: alleen het menu, `--no-menu`: alles behalve het menu. Zonder vlag allebei. */
const onlyMenu = args.includes('--menu');
const skipMenu = args.includes('--no-menu');
/** `--views=0,2,4`: alleen die weergaven uit de lijst hieronder. Zonder vlag allemaal. */
const onlyViews = args.find((arg) => arg.startsWith('--views='))?.slice(8).split(',').map(Number);

/**
 * Een pagina noem je zonder schuine strepen: `npm run check -- pension-age`.
 *
 * Dat is geen smaak. Git Bash op Windows maakt van een argument dat met / begint
 * een echt pad — `/pension-age/` werd `C:/Program Files/Git/pension-age/`, de
 * filter vond niets, en het script controleerde zwijgend de hele site. Een
 * onbekende naam valt nu om met de lijst erbij in plaats van alles te draaien.
 */
const wanted = args
  .filter((arg) => !arg.startsWith('--'))
  .map((arg) => `/${arg.replace(/^[A-Za-z]:/, '').replace(/^\/+|\/+$/g, '')}/`.replace(/^\/\/$/, '/'));

/**
 * Zonder argumenten: elke pagina, breed in het licht en smal in het donker. Dat is
 * de combinatie waarin de fouten hierboven zaten, en het blijft onder de paar
 * minuten. Met een pagina als argument gaat die pagina door alle breedtes en beide
 * thema's.
 */
const BROAD = [
  { width: 1280, height: 900, dark: false },
  { width: 390, height: 780, dark: true },
];
const DEEP = [
  /*
   * 1536 staat hier sinds 14 december 2026. Deze lijst stopte bij 1280 en daardoor
   * bleef de quizpagina goedgekeurd terwijl vraag 1 op een gewoon laptopscherm 400px
   * onder de vouw stond. Simeon zag het meteen, de poort nooit: 1280 is smal genoeg
   * dat de lege ruimte er nog acceptabel uitzag.
   *
   * 1536 is het venster van een scherm van 1920 op 125% systeemschaling — de meest
   * alledaagse Windows-opstelling die er is, en breder dan alles wat we testten.
   */
  { width: 1536, height: 864, dark: false },
  { width: 1280, height: 900, dark: false },
  { width: 1280, height: 900, dark: true },
  { width: 820, height: 900, dark: false },
  { width: 390, height: 780, dark: false },
  { width: 390, height: 780, dark: true },
  // De gewone breedte van een Android-telefoon. Op 20 december 2026 stak de
  // licht/donker-knop daar op elke Nederlandse pagina uit de balk.
  { width: 360, height: 740, dark: false },
];

async function pages() {
  const found = [];
  const walk = async (dir, prefix) => {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('_') || entry.name.startsWith('.')) continue;
      if (entry.isDirectory()) await walk(join(dir, entry.name), `${prefix}${entry.name}/`);
      else if (entry.name === 'index.html') found.push(prefix);
    }
  };
  await walk(DIST, '/');
  found.sort();

  if (!wanted.length) return found;

  const unknown = wanted.filter((page) => !found.includes(page));
  if (unknown.length) {
    console.error(`Niet gebouwd: ${unknown.join(', ')}\nBedoelde je een van deze?\n  ${found.join('\n  ')}`);
    process.exit(1);
  }
  return wanted;
}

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

/** Een verse profielmap per run, anders lekt localStorage (thema, gekozen land) tussen runs. */
async function browser() {
  await rm(PROFILE, { recursive: true, force: true });
  await mkdir(PROFILE, { recursive: true });

  const chrome = spawn(CHROME, [
    '--headless=new', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${PROFILE}`,
    '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', ...QUIET, WITHOUT_ADS, 'about:blank',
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

/** Een kleine client voor het debugprotocol: Node 24 heeft WebSocket al aan boord. */
async function connect(url) {
  const socket = new WebSocket(url);
  await new Promise((done, fail) => {
    socket.onopen = done;
    socket.onerror = () => fail(new Error('Verbinding met Chrome mislukt.'));
  });

  let next = 1;
  const pending = new Map();
  const noise = [];

  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { done, fail } = pending.get(message.id);
      pending.delete(message.id);
      message.error ? fail(new Error(JSON.stringify(message.error))) : done(message.result);
      return;
    }
    if (message.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(message.params.type)) {
      noise.push(`${message.params.type}: ${message.params.args.map((a) => a.value ?? a.description ?? a.type).join(' ')}`);
    }
    if (message.method === 'Runtime.exceptionThrown') {
      noise.push(`exception: ${message.params.exceptionDetails.text}`);
    }
  };

  /**
   * Elke vraag krijgt een deadline. Zonder die deadline hangt het script stil als
   * Chrome een antwoord kwijtraakt — dat gebeurde, en een script dat niets zegt en
   * niet stopt is erger dan een script dat faalt.
   */
  const send = (method, params = {}, ms = 20000) =>
    new Promise((done, fail) => {
      const id = next++;
      const timer = setTimeout(() => {
        pending.delete(id);
        fail(new Error(`${method} gaf geen antwoord binnen ${ms / 1000}s`));
      }, ms);
      pending.set(id, {
        done: (value) => { clearTimeout(timer); done(value); },
        fail: (error) => { clearTimeout(timer); fail(error); },
      });
      socket.send(JSON.stringify({ id, method, params }));
    });

  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression, awaitPromise: true, returnByValue: true,
    });
    if (exceptionDetails) throw new Error(exceptionDetails.text);
    return result.value;
  };

  await send('Page.enable');
  await send('Runtime.enable');
  return { socket, send, evaluate, noise };
}

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/**
 * Wat er in de pagina zelf gemeten wordt. Eén blok, zodat het in één keer naar de
 * browser gaat en er geen staat tussen de metingen door kan veranderen.
 */
const MEASURE = `(() => {
  const width = document.documentElement.clientWidth;

  const naam = (element) =>
    element.tagName.toLowerCase() +
    (typeof element.className === 'string' && element.className ? '.' + element.className.trim().split(/\\s+/)[0] : '');

  const overflow = [];
  /**
   * Wie de pagina daadwerkelijk breder maakt. Dit kijkt zonder uitzonderingen, want
   * als de pagina schuift helpt "een tabel mag uitsteken" niet meer: dan is er iets
   * dat niet geklemd wordt. Zonder deze regel zei de melding alleen dát hij schoof.
   */
  let widest = null;

  for (const element of document.querySelectorAll('body *')) {
    const box = element.getBoundingClientRect();
    if (box.width === 0 || (box.right <= width + 1 && box.left >= -1)) continue;

    if (!widest || box.right > widest.right) widest = { naam: naam(element), right: Math.round(box.right), w: Math.round(box.width) };

    // Een tabel die breder is dan het venster is goed zolang hij in een scrollbaar
    // gebied zit; de kaart is een vaste viewBox en steekt per ontwerp uit.
    if (element.closest('.tablewrap, [role="region"][tabindex]') || element.closest('svg, .stage')) continue;
    // De knopjes onder de kaart zijn op een telefoon één rij die je opzij schuift. Alleen
    // zolang die rij echt schuift; op een brede kaart breekt hij af en hoort hij te passen.
    // De rij zelf valt hier niet onder, dus die moet altijd binnen het venster blijven.
    const strook = element.parentElement.closest('.smallchips');
    if (strook && getComputedStyle(strook).overflowX === 'auto') continue;
    overflow.push(naam(element));
  }

  const hidden = [...document.querySelectorAll('[data-reveal]')]
    .filter((element) => Number(getComputedStyle(element).opacity) < 0.95)
    .map((element) => (element.id || element.tagName.toLowerCase() + '.' + (typeof element.className === 'string' ? element.className.split(' ')[0] : '')) + ' @' + Math.round(element.getBoundingClientRect().top + window.scrollY));

  /** Een element met het hidden-attribuut hoort geen plek in te nemen. */
  const lek = [...document.querySelectorAll('body [hidden]')]
    .filter((element) => element.getBoundingClientRect().height > 0)
    .map(naam);

  const text = document.body.innerText;
  const rot = [
    ...(text.match(/NaN|undefined|Infinity|\\[object \\w+\\]/g) ?? []),
    // Een lege plaatshouder in een zin: "in  the survey was", "( )", "x , y".
    // Lege haakjes tellen alleen als er geen woord voor staat, anders vangt dit
    // elke functienaam in de methodetekst: trend() is geen gat maar een naam.
    ...(text.match(/\\w  +\\w|(?<![A-Za-z0-9_])\\(\\s*\\)|\\w  +[.,]| [.,] /g) ?? []).map((hit) => JSON.stringify(hit)),
  ];

  return {
    overflow: [...new Set(overflow)].slice(0, 8),
    /**
     * Twee vragen, en ze vangen verschillende fouten.
     *
     * scrollWidth: hoe breed maakt de inhoud de pagina? Deze controle deed er eerst
     * niets mee, omdat hij op /working-hours/ 611 meldde in een venster van 390 "terwijl er
     * niets te schuiven viel". Dat was geen meetfout maar de fout: onzichtbare tekst
     * (.vh) glipte uit .tablewrap, een telefoon kon de pagina daardoor uitzoomen tot 611
     * breed, en klikken kwamen naast het doel. Sinds 20 december 2026 is elke pagina
     * precies zo breed als het venster, dus elk verschil is een fout.
     *
     * scrolls: kan een bezoeker echt opzij? Naar rechts duwen en kijken waar we uitkomen.
     * De positie gaat daarna terug, zodat de volgende meting niet scheef staat.
     */
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: width,
    scrolls: (() => {
      const was = window.scrollX;
      window.scrollTo(width * 2, window.scrollY);
      const kon = window.scrollX;
      window.scrollTo(was, window.scrollY);
      return kon > 1;
    })(),
    widest,
    /** Wat steekt er uit de zwevende balk? Op een smal scherm is dat het eerste wat knelt. */
    balk: (() => {
      const rand = document.querySelector('.nav')?.getBoundingClientRect().right;
      if (!rand) return [];
      return [...document.querySelectorAll('.nav > *')]
        .filter((element) => element.getBoundingClientRect().width && element.getBoundingClientRect().right > rand - 2)
        .map(naam);
    })(),
    hidden,
    lek: [...new Set(lek)],
    rot: [...new Set(rot)].slice(0, 8),
    title: document.title,
    h1: document.querySelector('h1')?.textContent.trim() ?? null,
    og: document.querySelector('meta[property="og:image"]')?.content ?? null,
  };
})()`;

/**
 * De voorpagina, zoals hij opent: staan het spel en de landkeuze helemaal in het eerste scherm, en
 * raakt een klik op het midden ze ook?
 *
 * Tot 27 december 2026 stond het spel er alleen onderaan, op een telefoon 5.700 pixels naar beneden,
 * en daar past de link ook niet in de balk. Simeon wilde dat het makkelijk te vinden is. De landkeuze
 * staat erbij omdat elke regel erboven hem naar beneden duwt.
 */
const FIRST_SCREEN = `(() => {
  const wrong = [];
  const look = (what, element) => {
    if (!element) { wrong.push(what + ' ontbreekt'); return; }
    const box = element.getBoundingClientRect();
    if (box.top < 0 || box.bottom > innerHeight) wrong.push(what + ' staat van ' + Math.round(box.top) + ' tot ' + Math.round(box.bottom) + ' in een venster van ' + innerHeight + ' hoog');
    else if (box.height < 44) wrong.push(what + ' is maar ' + Math.round(box.height) + ' pixels hoog');
    else if (!element.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2))) wrong.push(what + ' ligt onder iets anders');
  };
  look('de link naar het spel', [...document.querySelectorAll('main a')].find((link) => link.pathname.endsWith('/game/')));
  look('de landkeuze', document.querySelector('[data-pick-country]'));
  return wrong;
})()`;

/**
 * Wacht tot de browser de pagina op deze plek getekend heeft.
 *
 * De observer achter `data-reveal` kijkt alleen als er een beeld getekend wordt. Hier stond een vaste
 * pauze van 90 ms per stap, en met veel Chromes tegelijk kwam er in die tijd soms geen beeld. Een blok
 * dat maar bij één stap in zicht is werd dan overgeslagen, en de controle noemde het "blijft
 * onzichtbaar": elke keer een ander blok, op pagina's waar niets mis mee was (1 januari 2027). Een
 * bezoeker heeft daar geen last van, want een overgeslagen blok verschijnt zodra het wel in beeld komt.
 *
 * Twee beelden: in het eerste kijkt de observer, en voor het tweede is zijn antwoord verwerkt. Komt er
 * tien seconden geen beeld, dan gaat hij door; een blok dat daardoor wegblijft wordt gewoon gemeld.
 */
const DRAWN = `Promise.race([
  new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 0)))),
  new Promise((done) => setTimeout(done, 10000)),
]).then(() => true)`;

/** Elke link die vanaf de kop zichtbaar is, balk en paneel samen. */
const REACH = `(() => {
  const seen = (element) => {
    const box = element.getBoundingClientRect();
    return box.width > 0 && box.height > 0 && getComputedStyle(element).visibility !== 'hidden';
  };
  const links = new Set();
  const collect = (root) => {
    for (const link of root?.querySelectorAll('a') ?? []) if (seen(link)) links.add(link.getAttribute('href'));
  };
  collect(document.querySelector('.nav-shell') ?? document.querySelector('header'));
  document.querySelector('.cat-btn')?.click();
  collect(document.querySelector('#metrics-menu'));
  return [...links];
})()`;

/**
 * De klik waar het menu een dag lang op stukging: niet of het element er staat,
 * maar of een muisklik op dat punt het ook werkelijk raakt.
 */
/**
 * Wachten tot iets waar is, in plaats van een vast aantal milliseconden.
 *
 * Deze poort sliep overal 800 ms. Dat werkte zolang de machine snel was en viel om
 * zodra hij dat niet was: op 14 december 2026 ging een build van 4,5 naar 12,8
 * seconden en toen faalde de controle op /method/ — de zwaarste pagina van de site —
 * met "klikken bracht ons op /". De klik was aangekomen, de navigatie was alleen nog
 * niet klaar. Dezelfde trage middag gaf ook "geen ingang voor Notes" op onveranderde
 * code, want de pagina stond er nog niet toen we gingen zoeken.
 *
 * Allebei dezelfde fout in de poort: een vaste pauze meet de machine, niet de site.
 * Een valse alarmbel is duur, want hij leert je de poort te wantrouwen.
 */
const until = async (evaluate, expression, { tries = 40, every = 150 } = {}) => {
  for (let i = 0; i < tries; i += 1) {
    if (await evaluate(expression)) return true;
    await sleep(every);
  }
  return false;
};

const AIM = (label, { panel }) => `(() => {
  ${panel ? "document.querySelector('.cat-btn')?.click();" : ''}
  const scope = ${panel ? "document.querySelector('#metrics-menu')" : "document.querySelector('.nav')"};
  // Het land van de dag staat twee keer in het paneel, en één ervan is verborgen. Zie GameNote.astro.
  const cards = [...(scope?.querySelectorAll('a') ?? [])].filter((link) => link.textContent.includes(${JSON.stringify(label)}));
  const card = cards.find((link) => link.getClientRects().length) ?? cards[0];
  if (!card) return null;
  // Het paneel schuift: een kaart onder de vouw moet eerst in beeld, anders meet je
  // een punt buiten het venster en lijkt elke kaart afgevangen.
  card.scrollIntoView({ block: 'center', behavior: 'instant' });
  const box = card.getBoundingClientRect();
  if (box.width === 0 || box.height === 0) return { href: card.getAttribute('href'), blocked: 'niet zichtbaar' };
  const x = Math.round(box.left + box.width / 2);
  const y = Math.round(box.top + box.height / 2);
  const hit = document.elementFromPoint(x, y);
  return {
    x, y,
    href: card.getAttribute('href'),
    blocked: card.contains(hit) || card === hit ? null : (hit ? hit.tagName.toLowerCase() + '.' + (typeof hit.className === 'string' ? hit.className.split(' ')[0] : '') : 'niets'),
  };
})()`;

async function main() {
  const list = await pages();
  if (!list.length) {
    console.error('Geen pagina\'s in dist/. Draai eerst npm run build.');
    process.exit(1);
  }

  const server = await serve();
  const { chrome, url } = await browser();
  const { socket, send, evaluate, noise } = await connect(url);
  if (shots) await mkdir(SHOT_DIR, { recursive: true });

  const views = (wanted.length ? DEEP : BROAD).filter((_, i) => !onlyViews || onlyViews.includes(i));
  const problems = [];
  let checked = 0;

  /**
   * Wachten tot de nieuwe pagina er staat, met haar lettertypen. Hier stond een vaste pauze van
   * 850 ms, en op 26 december 2026 was dat met veertien Chromes tegelijk te kort: het script las
   * `document.body` voordat die bestond en brak af op een pagina waar niets mis mee was.
   */
  const loaded = async (path) => {
    for (let i = 0; i < 200; i += 1) {
      try {
        const there = await evaluate(`location.pathname === ${JSON.stringify(path)} && document.readyState === 'complete' && !!document.body`);
        if (there) {
          await evaluate('document.fonts.ready.then(() => true)');
          return;
        }
      } catch {
        // De vorige pagina verdwijnt net; de volgende ronde kijkt opnieuw.
      }
      await sleep(50);
    }
    throw new Error(`${path} is na 10 seconden nog niet geladen`);
  };

  console.log(`${list.length} pagina('s) × ${views.length} weergave(n) op poort ${PORT}`);

  for (const path of onlyMenu ? [] : list) {
    for (const view of views) {
      noise.length = 0;
      const where = `${path} ${view.width}px ${view.dark ? 'donker' : 'licht'}`;

      await send('Emulation.setDeviceMetricsOverride', {
        width: view.width, height: view.height, deviceScaleFactor: 1, mobile: view.width < 768,
      });
      await send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-color-scheme', value: view.dark ? 'dark' : 'light' }],
      });
      await send('Page.navigate', { url: `http://127.0.0.1:${PORT}${path}` });
      await loaded(path);
      await sleep(300);

      /**
       * In stappen naar beneden, zoals een lezer: anders onthult de observer niets. Met
       * `instant`, want de site scrolt vloeiend, en elke stap wachtte op die animatie: een
       * halve seconde per stap, 25 seconden voor de langste pagina.
       *
       * Na elke stap wacht hij tot er getekend is, en niet een vaste tijd. Zie DRAWN.
       */
      const height = await evaluate('document.body.scrollHeight');
      for (let y = 0; y <= height; y += Math.round(view.height * 0.8)) {
        await evaluate(`window.scrollTo({ top: ${y}, behavior: 'instant' })`);
        await evaluate(DRAWN);
      }
      await sleep(400);
      await evaluate(`window.scrollTo({ top: 0, behavior: 'instant' })`);

      /**
       * Nog één keer kijken zolang er iets onzichtbaar is.
       *
       * De onthulling is een CSS-overgang die een IntersectionObserver aanzet, en die
       * is op een trage machine later klaar dan de meting. Op 14 december 2026 meldde
       * deze controle blokken als onzichtbaar op /leaving-home/ — een pagina waar die
       * dag niets aan veranderd was. Een vaste pauze meet de machine, niet de site.
       *
       * Een blok dat écht nooit verschijnt, zakt nog steeds door de poort: na deze
       * seconden staat het er nog net zo onzichtbaar bij.
       */
      let seen = await evaluate(MEASURE);
      for (let i = 0; i < 12 && seen.hidden.length; i += 1) {
        await sleep(150);
        seen = await evaluate(MEASURE);
      }
      checked += 1;
      process.stdout.write(`  ${where}\n`);

      if (seen.hidden.length) problems.push(`${where}: ${seen.hidden.length} blok(ken) blijven onzichtbaar — ${seen.hidden.join(', ')}`);
      if (seen.lek.length) problems.push(`${where}: hoort verborgen te zijn maar neemt ruimte in — ${seen.lek.join(', ')}`);
      if (seen.overflow.length) problems.push(`${where}: steekt buiten het venster — ${seen.overflow.join(', ')}`);
      if (seen.scrolls) problems.push(`${where}: de pagina zelf schuift horizontaal (${seen.scrollWidth} in een venster van ${seen.clientWidth})${seen.widest ? ` — breedste: ${seen.widest.naam} tot ${seen.widest.right}` : ''}`);
      if (!seen.scrolls && seen.scrollWidth > seen.clientWidth + 1) {
        problems.push(`${where}: onzichtbare inhoud maakt de pagina ${seen.scrollWidth} breed in een venster van ${seen.clientWidth}${seen.widest ? ` — breedste: ${seen.widest.naam} tot ${seen.widest.right}` : ''}`);
      }
      if (seen.balk.length) problems.push(`${where}: steekt uit de balk — ${seen.balk.join(', ')}`);
      if (seen.rot.length) problems.push(`${where}: rommel in de tekst — ${seen.rot.join(', ')}`);
      if (!seen.h1) problems.push(`${where}: geen h1`);
      if (path === '/' || path === '/nl/') for (const wrong of await evaluate(FIRST_SCREEN)) problems.push(`${where}: eerste scherm: ${wrong}`);
      /**
       * Een deelplaatje dat niet bestaat ziet niemand op de pagina zelf; de link
       * verschijnt dan kaal op WhatsApp en Reddit. Het artikel van 15 december 2026 stond
       * er zo vier dagen bij, want `npm run og` is een losse stap die je kunt vergeten.
       */
      if (!seen.og || !existsSync(join(DIST, new URL(seen.og).pathname))) {
        problems.push(`${where}: deelplaatje ontbreekt — ${seen.og ?? 'geen og:image'} (npm run og)`);
      }
      for (const line of noise) problems.push(`${where}: console — ${line}`);

      if (shots) {
        const name = `${path.replaceAll('/', '_') || '_home'}${view.width}-${view.dark ? 'dark' : 'light'}.png`;
        const { data } = await send('Page.captureScreenshot', { format: 'png' });
        await writeFile(join(SHOT_DIR, name), Buffer.from(data, 'base64'));
      }
    }
  }

  /**
   * Het menu, per breedte: raakt een echte muisklik de ingang, en komt hij uit waar
   * de link belooft? Twee ingangen uit het paneel, twee uit de balk zelf — het
   * paneel ving ooit geen enkele klik, en de balk miste ooit de weg naar Notes.
   */
  if (!skipMenu) console.log('  het menu, met een echte muisklik');
  /*
   * De labels en de paden hangen van de taal van de pagina af. Ze stonden hier in het
   * Engels hard ingebakken, en daardoor faalde deze controle op elke /nl/-pagina op alle
   * vijf de ingangen — niet omdat het menu stuk was, maar omdat de poort Nederlands niet
   * kende. Een controle die altijd faalt, controleert niets.
   *
   * De labels komen nu uit dezelfde taalbestanden die de pagina's zelf gebruiken, dus
   * verandert er een label, dan verandert deze controle mee.
   */
  const lang = /^\/nl\//.test(list[0]) ? 'nl' : 'en';
  const prefix = lang === 'en' ? '' : '/nl';
  const readJson = async (p) =>
    JSON.parse(await readFile(new URL(`../${p}`, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), 'utf8'));
  const { shell: uiText, game: gameText } = await readJson(`src/locales/${lang}/ui.json`);
  const metricText = await readJson(`src/locales/${lang}/metrics.json`);
  const targets = [
    { label: metricText['leaving-home'].label, panel: true },
    { label: metricText['pension-age'].label, panel: true },
    { label: uiText.howWeReadIt, panel: true },
    { label: uiText.notes, panel: false },
    { label: uiText.method, panel: false },
    { label: uiText.quiz, panel: false },
    { label: gameText.title, panel: true },
    /** De vierde link past pas vanaf 860px in de balk. Zie .nav-game in ha.css. */
    { label: uiText.game, panel: false, from: 860 },
  ];
  for (const view of skipMenu ? [] : views) {
    await send('Emulation.setDeviceMetricsOverride', {
      width: view.width, height: view.height, deviceScaleFactor: 1, mobile: view.width < 768,
    });

    /**
     * Wat is er vanaf de kop bereikbaar op deze breedte? Smal verdwijnen er links
     * uit de balk, en dan moet het paneel ze dragen. Dat ging al een keer mis: de
     * weg naar de artikelen stond in de balk en die balk is op een telefoon weg.
     *
     * /quiz/ staat hier sinds 14 december 2026 om precies die reden: hij hing alleen
     * in de voettekst en was daardoor onvindbaar. Een link in de balk alleen lost dat
     * niet op, want onder 760px verbergt de balk zijn losse links — dus deze controle
     * eist dat hij op élke breedte vanaf de kop te bereiken is, via balk of paneel. Voor
     * /game/ geldt sinds 27 december 2026 hetzelfde.
     */
    await send('Page.navigate', { url: `http://127.0.0.1:${PORT}${list[0]}` });
    await until(evaluate, `document.readyState === 'complete' && !!document.querySelector('.nav')`);
    const reach = await evaluate(REACH);
    for (const must of [`${prefix}/`, `${prefix}/method/`, `${prefix}/notes/`, `${prefix}/quiz/`, `${prefix}/game/`, `${prefix}/which-country/`]) {
      if (!reach.includes(must)) problems.push(`kop ${view.width}px: ${must} is nergens vanaf de kop te bereiken`);
    }
    checked += 1;

    for (const { label, panel, from = 768 } of targets) {
      // Links die de balk op deze breedte opbergt, test je in het paneel.
      if (!panel && view.width < from) continue;
      await send('Page.navigate', { url: `http://127.0.0.1:${PORT}${list[0]}` });
      await until(evaluate, `document.readyState === 'complete' && !!document.querySelector('.nav')`);
      const where = panel ? 'paneel' : 'balk';
      const aim = await evaluate(AIM(label, { panel }));
      if (!aim) { problems.push(`${where} ${view.width}px: geen ingang voor "${label}"`); continue; }
      if (aim.blocked) { problems.push(`${where} ${view.width}px: "${label}" wordt afgevangen door ${aim.blocked}`); continue; }

      for (const type of ['mousePressed', 'mouseReleased']) {
        await send('Input.dispatchMouseEvent', {
          type, x: aim.x, y: aim.y, button: 'left', clickCount: 1, buttons: type === 'mousePressed' ? 1 : 0,
        });
      }
      await until(evaluate, `location.pathname === ${JSON.stringify(aim.href)}`);
      const landed = await evaluate('location.pathname');
      if (landed !== aim.href) problems.push(`${where} ${view.width}px: "${label}" wijst naar ${aim.href} maar klikken bracht ons op ${landed}`);
      checked += 1;
    }
  }

  socket.close();
  server.close();
  /**
   * De browsermap opruimen. Elke poort heeft zijn eigen map van zo'n 30 MB, en `check:all` gebruikt
   * er 150. Die bleven staan tot de schijf op 27 december 2026 vol was en niets meer werkte.
   */
  const gone = new Promise((done) => chrome.once('exit', done));
  chrome.kill();
  await Promise.race([gone, new Promise((done) => setTimeout(done, 3000))]);
  await rm(PROFILE, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});

  console.log(`\n${list.length} pagina('s), ${views.length} weergave(n), ${checked} controles${shots ? `, afdrukken in dist-shots/` : ''}`);
  if (problems.length) {
    console.error(`\n${problems.length} probleem(en):`);
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exit(1);
  }
  console.log('\nAlles in orde.\n');
}

await main();
