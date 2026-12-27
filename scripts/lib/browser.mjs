/**
 * Een Chrome zonder venster die de gebouwde site bedient zoals een bezoeker: met echte muisklikken
 * op echte plekken. Geen dependency: Node serveert de map en praat over het debugprotocol.
 *
 * Elke browser krijgt eigen poorten en een eigen profielmap, dus er kunnen er veel naast elkaar.
 * Zet CHROME als je browser ergens anders staat dan de standaardplek op Windows.
 *
 * **Waarom echt klikken.** `element.click()` werkt ook op een knop die onder iets anders ligt. Het
 * menu ving in oktober 2026 een dag lang geen enkele klik terwijl kleuren, contrast en aria klopten.
 */
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { DIST } from './built-pages.mjs';

const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.ico': 'image/x-icon',
  '.csv': 'text/csv', '.xml': 'application/xml', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json',
};

/** Breekt een proef halverwege af, dan blijft er geen Chrome achter. */
const running = new Set();
process.on('exit', () => running.forEach((chrome) => chrome.kill()));

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** De twee schermen waarop elke klikproef draait: een laptop en een telefoon. */
export const SCREENS = [{ width: 1280, height: 900 }, { width: 390, height: 844 }];

/**
 * Een proefbrowser haalt geen onderdelen van Chrome zelf op. Zonder deze vlaggen downloadt elke
 * verse browser er zo'n 25 MB van naar de tijdelijke map, en die blijven liggen als hij stopt. Op
 * 27 december 2026 was dat 17 GB en stond de schijf vol.
 */
export const QUIET = ['--disable-component-update', '--disable-background-networking', '--disable-sync', '--disable-default-apps'];

/**
 * Laat Google's advertentieserver niet weten dat er een proef loopt. De pagina's dragen het echte
 * advertentienummer, en duizenden keren laden vanaf één computer is geen bezoek. Geldt voor elke
 * proef behalve `check:consent`, die het cookiescherm van Google juist nodig heeft.
 */
export const WITHOUT_ADS = '--host-resolver-rules=MAP pagead2.googlesyndication.com ~NOTFOUND';

/** Wat er op een adres staat, zoals Vercel het serveert: /pad/ wordt /pad/index.html. */
async function fileAt(dist, address) {
  let path = decodeURIComponent(new URL(address, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  const type = TYPES[extname(path)] ?? 'application/octet-stream';
  return readFile(join(dist, path)).then((body) => ({ status: 200, type, body }), () => ({ status: 404, type: 'text/plain', body: Buffer.from('niet gevonden') }));
}

async function serve(dist) {
  const server = createServer(async (request, response) => {
    const { status, type, body } = await fileAt(dist, request.url);
    response.writeHead(status, { 'content-type': type });
    response.end(body);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return server;
}

/** Een vrije poort voor het debugprotocol: even openen, het nummer onthouden, weer sluiten. */
async function freePort() {
  const probe = createServer();
  await new Promise((resolve) => probe.listen(0, '127.0.0.1', resolve));
  const { port } = probe.address();
  await new Promise((resolve) => probe.close(resolve));
  return port;
}

/**
 * Standaard staat de site op localhost. Met `at` ziet de browser hem onder dat adres: met `dist`
 * is het nog steeds de gebouwde map, met `dist: null` de site die daar echt staat.
 */
export async function openBrowser({ dist = DIST, width = 1280, height = 900, at = null, language = 'en-GB' } = {}) {
  const server = at ? null : await serve(dist);
  const origin = at ?? `http://localhost:${server.address().port}`;
  const debug = await freePort();
  const profile = await mkdtemp(join(tmpdir(), 'ha-klik-'));
  const chrome = spawn(
    CHROME,
    ['--headless=new', `--remote-debugging-port=${debug}`, `--user-data-dir=${profile}`, '--disable-gpu', '--hide-scrollbars', '--no-first-run', ...QUIET, `--accept-lang=${language}`, ...(at ? [] : [WITHOUT_ADS]), 'about:blank'],
    { stdio: 'ignore' },
  );
  running.add(chrome);
  let tab;
  for (let i = 0; i < 100 && !tab; i++) {
    try {
      tab = await (await fetch(`http://127.0.0.1:${debug}/json/new?about:blank`, { method: 'PUT' })).json();
    } catch {
      await sleep(150);
    }
  }
  if (!tab) throw new Error(`Chrome start niet. Zet CHROME op het juiste pad; nu ${CHROME}.`);

  const socket = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve) => (socket.onopen = resolve));
  const waiting = new Map();
  /** Fouten in de browser sinds de laatste `go()`. */
  const errors = [];
  let last = 0;
  let loaded = () => {};
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id && waiting.has(message.id)) {
      waiting.get(message.id)(message.result ?? message);
      waiting.delete(message.id);
    }
    if (message.method === 'Page.loadEventFired') loaded();
    if (message.method === 'Fetch.requestPaused') answer(message.params);
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description?.split('\n')[0]);
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') errors.push(message.params.args.map((arg) => arg.value).join(' '));
  };
  const send = (method, params = {}) =>
    new Promise((resolve) => {
      last += 1;
      waiting.set(last, resolve);
      socket.send(JSON.stringify({ id: last, method, params }));
    });
  /** Een aanvraag voor `at`, beantwoord uit de gebouwde map. */
  const answer = async ({ requestId, request }) => {
    const { status, type, body } = await fileAt(dist, request.url);
    send('Fetch.fulfillRequest', { requestId, responseCode: status, responseHeaders: [{ name: 'content-type', value: type }], body: body.toString('base64') });
  };
  /** Voert iets uit in de pagina en geeft de waarde terug. Een fout daar is een fout hier. */
  const ev = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(`${expression.slice(0, 90)} => ${exceptionDetails.exception?.description}`);
    return result?.value;
  };

  await send('Page.enable');
  await send('Runtime.enable');
  if (at && dist) await send('Fetch.enable', { patterns: [{ urlPattern: `${at}/*` }] });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });

  /** Wacht op `load`, met een grens, en geeft de scripts daarna even de tijd. */
  const settle = (done, max) => Promise.race([done, sleep(max)]).then(() => sleep(250));
  /**
   * Wacht tot iets waar is, hooguit twintig seconden. Vlak na een build is de schijf traag, en met
   * twaalf browsers tegelijk is een pagina dan niet altijd op tijd klaar. Zonder dit klikte een
   * proef op een knop waarvan het script nog niet draaide, en meldde een fout die er niet was
   * (27 december 2026).
   */
  const until = async (condition) => {
    for (let i = 0; i < 80 && !(await ev(condition)); i++) await sleep(250);
  };
  const press = async (x, y) => {
    for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  };

  return {
    origin, width, height, errors, send, ev, press, until,

    async go(path) {
      errors.length = 0;
      const done = new Promise((resolve) => (loaded = resolve));
      await send('Page.navigate', { url: `${origin}${path}` });
      await settle(done, 8000);
      await until(`document.readyState === 'complete' && location.pathname === ${JSON.stringify(path.split(/[?#]/)[0])}`);
    },

    /**
     * Klikt op een selector, op (x, y) binnen het vak: 0 tot 1. Geeft 'ok' of wat er mis is.
     *
     * Eerst wacht hij tot de knop stilstaat. Een pagina die nog vloeiend naar een uitslag schuift, is
     * alweer verder als de klik valt, en dan raakte de proef soms niets (27 december 2026).
     */
    async click(selector, [fx, fy] = [0.5, 0.5]) {
      const at = await ev(`(async () => {
        const element = document.querySelector(${JSON.stringify(selector)});
        if (!element) return null;
        let box;
        for (let i = 0; i < 40; i++) {
          element.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
          box = element.getBoundingClientRect();
          await new Promise((resolve) => setTimeout(resolve, 50));
          const { x, y } = element.getBoundingClientRect();
          if (Math.abs(x - box.x) < 1 && Math.abs(y - box.y) < 1) break;
        }
        const x = box.x + box.width * ${fx}, y = box.y + box.height * ${fy};
        const top = document.elementFromPoint(x, y);
        return { x, y, top: element.contains(top) };
      })()`);
      if (!at) return 'bestaat niet';
      if (!at.top) return 'ligt onder iets anders';
      await press(at.x, at.y);
      await sleep(120);
      return 'ok';
    },

    /** Klikt op een link en wacht tot de volgende pagina er staat. Geeft het pad. */
    async follow(selector, spot) {
      const done = new Promise((resolve) => (loaded = resolve));
      const clicked = await this.click(selector, spot);
      if (clicked !== 'ok') return clicked;
      await settle(done, 3000);
      await until(`document.readyState === 'complete'`);
      return ev('location.pathname');
    },

    async choose(selector, value) {
      await ev(`(() => { const select = document.querySelector(${JSON.stringify(selector)}); select.value = ${JSON.stringify(value)}; select.dispatchEvent(new Event('change', { bubbles: true })); })()`);
      await sleep(80);
    },

    async type(selector, text) {
      await ev(`(() => { const input = document.querySelector(${JSON.stringify(selector)}); input.value = ''; input.scrollIntoView({ block: 'center', behavior: 'instant' }); input.focus(); })()`);
      await send('Input.insertText', { text: String(text) });
    },

    async enter() {
      for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
      await sleep(80);
    },

    async clipboard(allowed) {
      await send('Browser.setPermission', { permission: { name: 'clipboard-write' }, setting: allowed ? 'granted' : 'denied' });
      await send('Browser.setPermission', { permission: { name: 'clipboard-read' }, setting: 'granted' });
    },

    async stop() {
      socket.close();
      server?.close();
      const gone = new Promise((resolve) => chrome.once('exit', resolve));
      chrome.kill();
      running.delete(chrome);
      await Promise.race([gone, sleep(2000)]);
      await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
    },
  };
}

/** Voert taken uit met hooguit `limit` tegelijk, in volgorde van de lijst. */
export async function inParallel(tasks, limit) {
  const queue = [...tasks];
  await Promise.all(
    Array.from({ length: Math.min(limit, queue.length) }, async () => {
      for (let task; (task = queue.shift()); ) await task();
    }),
  );
}
