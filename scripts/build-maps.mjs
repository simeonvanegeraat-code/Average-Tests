/**
 * Tekent de kaartafbeeldingen: per onderwerp en per taal één JPEG van 1600x1200 in
 * public/maps/, en per pagina één deelafbeelding van 1200x630 in public/og/.
 *
 * JPEG en geen PNG: 225 tegen 540 kB (gemeten op 26 december 2026), en elke verversing komt
 * opnieuw in de geschiedenis van de repo te staan. WebP is nog kleiner, maar dan kan niet
 * iedereen hem in een document of bericht plakken, en daar is hij voor.
 *
 *   npm run maps                     alles
 *   npm run maps -- working-hours    alleen die, in elke taal
 *   npm run maps -- --stale          alleen wat bij oudere cijfers hoort
 *
 * Wat er op een kaart staat komt uit src/lib/map-images.js, en daar staat ook waarom deze
 * afbeeldingen bestaan. Hier staat alleen hoe hij eruitziet.
 *
 * Chrome tekent ze, want er is geen beeldbibliotheek in deze repo en er komt er ook geen.
 * Vercel heeft geen Chrome; de afbeeldingen staan dus in de repo, net als de datasets. Draai
 * dit na elke verversing: vergeet je het, dan weigert de bouw (madeImage() in dezelfde lib).
 */
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAP_KEYS, MAP_WIDTH, MAP_HEIGHT, cardIsMade, cardPath, mapImageCopy, mapSpec } from '../src/lib/map-images.js';
import { rampFor, labelColors, oklchHex } from '../src/lib/hue.js';
import { LOCALES } from '../src/lib/locales.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = Number(process.env.MAPS_PORT ?? 8096);
const DEBUG = Number(process.env.MAPS_DEBUG_PORT ?? 9335);
/** Zoveel tabbladen tegelijk. Elk tekent een deel van de lijst. */
const TABS = 6;

const geo = JSON.parse(await readFile(join(ROOT, 'data/geo/europe.json'), 'utf8'));
const manifestFile = join(ROOT, 'data/map-images.json');
const manifest = JSON.parse(await readFile(manifestFile, 'utf8'));

const escape = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Donker podium, gelijk aan --stage in ha.css, met de gloed van de metriek erop. */
const STAGE = '#0b0f1c';
/** Een land dat wel in de tabel staat maar geen klasse heeft: op de kaart van een verhoging, een land zonder. */
const STILL = oklchHex(0.36, 0.035, 268);
const OUTSIDE_FILL = '#171c2d';
/** De zes kleuren van de metriek, of de eigen kleuren van een kaart die iets anders laat zien. */
const rampOf = (spec) => spec.ramp ?? rampFor(spec.hue);

/**
 * Landen waar het cijfer naast komt te staan als het er niet in past: in zee, dus zonder
 * buurland eronder. Een klein land dat hier niet staat, staat alleen in de lijst. In eenheden
 * van de kaart, vanaf het labelpunt van het land.
 */
const BESIDE = {
  CY: { dx: 0, dy: 16, anchor: 'middle' },
  MT: { dx: 9, dy: 3, anchor: 'start' },
  DK: { dx: -15, dy: -2, anchor: 'end' },
  ME: { dx: -12, dy: 18, anchor: 'end' },
};

/** Buren van Europa die op de kaart in de pagina wel als achtergrond staan. Hier zou de rand ze doorsnijden. */
const OUTSIDE = new Set(['TN', 'DZ', 'MA', 'LY', 'EG', 'SY', 'LB', 'IL', 'PS', 'JO', 'IQ', 'IR', 'SA']);

/** Breedte van een cijfer in Geist 650, als deel van de lettergrootte. Punten en spaties zijn smaller. */
const textWidth = (text, px) => px * [...text].reduce((sum, char) => sum + (/[\d€]/.test(char) ? 0.61 : /[k%/]/.test(char) ? 0.5 : 0.27), 0);

/** De kaart zelf. `small` is de deelafbeelding: daar passen alleen de grote landen. */
function mapSvg(spec, { small = false } = {}) {
  const ramp = rampOf(spec);
  const ink = labelColors(ramp);
  const fill = (row) => (row.band === null ? STILL : ramp[row.band]);
  const shapes = spec.rows
    .map((row) => ({ row, shape: geo.countries[row.code] }))
    .filter(({ shape }) => shape)
    .sort((a, b) => b.shape.area - a.shape.area);
  const context = Object.entries(geo.countries).filter(([code]) => !OUTSIDE.has(code) && !spec.rows.some((row) => row.code === code));

  /**
   * De grootste letter die in het land past. `lr` is de straal van de grootste cirkel om het
   * labelpunt; een regel tekst is laag en mag daar iets buiten steken. Past ook de kleinste
   * niet, dan geen cijfer op de kaart.
   */
  const [largest, smallest] = small ? [27, 17] : [19, 10.5];
  const size = (room, text, color) => {
    /** Donkere cijfers moeten binnen de grens blijven: op zee zijn ze onleesbaar. */
    const reach = color === '#ffffff' ? 2.45 : 2.05;
    const px = Math.min(largest, room * 1.05, (room * reach) / textWidth(text, 1));
    return px >= smallest ? px : 0;
  };

  /** Een cijfer met een kleine tweede regel: "66" met "+4 mo." eronder. Zonder tweede regel gewoon het cijfer. */
  const lines = ({ text, extra }, x) =>
    extra
      ? `<tspan x="${x}" dy="-.34em">${escape(text)}</tspan><tspan x="${x}" dy="1.36em" font-size=".56em">${escape(extra)}</tspan>`
      : escape(text);

  const labels = shapes
    .map(({ row, shape }) => {
      if (row.band === null) return '';
      if (row.label) {
        /** Op de kaart van een verhoging staat "women" onder het getal; in een klein land zou dat zes pixels hoog zijn. */
        const label = spec.steps && shape.lr * 0.92 * 0.56 < 9 ? { ...row.label, extra: '' } : row.label;
        const px = Math.min(largest, shape.lr * (label.extra ? 0.92 : 1.05));
        if (px >= smallest) return `<text x="${shape.lx}" y="${shape.ly}" font-size="${px.toFixed(1)}" fill="${ink[row.band]}">${lines(label, shape.lx)}</text>`;
        const beside = small ? null : BESIDE[row.code];
        return beside ? `<text x="${shape.lx + beside.dx}" y="${shape.ly + beside.dy}" font-size="12.5" fill="#e9ebf5" style="text-anchor:${beside.anchor}">${escape(row.label.text)}</text>` : '';
      }
      const px = size(shape.lr, row.text, ink[row.band]);
      if (px) return `<text x="${shape.lx}" y="${shape.ly}" font-size="${px.toFixed(1)}" fill="${ink[row.band]}">${escape(row.text)}</text>`;
      const beside = small ? null : BESIDE[row.code];
      if (!beside) return '';
      return `<text x="${shape.lx + beside.dx}" y="${shape.ly + beside.dy}" font-size="12.5" fill="#e9ebf5" style="text-anchor:${beside.anchor}">${escape(row.text)}</text>`;
    })
    .join('');

  return `<svg viewBox="0 0 ${geo.w} ${geo.h}" class="map">
    <defs><pattern id="old" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="${STAGE}" stroke-opacity=".55" stroke-width="2.6"/></pattern></defs>
    <g fill="${OUTSIDE_FILL}" stroke="${STAGE}" stroke-width=".8">${context.map(([, shape]) => `<path d="${shape.d}"/>`).join('')}</g>
    <g stroke="${STAGE}" stroke-width="1.1" stroke-linejoin="round">${shapes.map(({ row, shape }) => `<path d="${shape.d}" fill="${fill(row)}"/>`).join('')}</g>
    <g fill="url(#old)">${shapes.filter(({ row }) => row.older).map(({ shape }) => `<path d="${shape.d}"/>`).join('')}</g>
    <g class="labels">${labels}</g>
  </svg>`;
}

const legend = (spec) => {
  const ramp = rampOf(spec);
  return `<div class="legend"><div class="bar">${ramp.map((hex) => `<i style="background:${hex}"></i>`).join('')}</div>
    <div class="ticks">${spec.ticks.map((tick) => `<span>${escape(tick)}</span>`).join('')}<span></span></div></div>`;
};

const FONTS = ['bricolage-grotesque', 'geist', 'geist-mono']
  .map((name, i) => `@font-face{font-family:"${['Display', 'Text', 'Mono'][i]}";font-weight:100 900;src:url("/fonts/${name}-variable.woff2") format("woff2")}`)
  .join('');

const BASE = (hue) => `${FONTS}
  *{box-sizing:border-box;margin:0}
  body{background:${STAGE};color:#f2f4fb;font-family:Text,sans-serif;overflow:hidden;font-variant-numeric:tabular-nums}
  #card{position:relative;overflow:hidden;background:radial-gradient(75% 55% at 32% 0%, oklch(0.4 0.14 ${hue} / .42), transparent 75%),${STAGE}}
  .map{display:block;overflow:hidden}
  .labels text{font-family:Text;font-weight:650;text-anchor:middle;dominant-baseline:central;letter-spacing:-.01em}
  h1{font-family:Display;font-weight:750;letter-spacing:-.035em;line-height:1}
  .brand{display:flex;align-items:center;gap:.5em;font-family:Display;font-weight:700;letter-spacing:-.02em}
  .brand i{width:1.5em;height:.72em;border-radius:99px;background:linear-gradient(90deg,#7c8cff,#ff7a90 45%,#ffb25c 70%,#48d6a5)}
  .legend .bar{display:grid;grid-template-columns:repeat(6,1fr);border-radius:99px;overflow:hidden}
  .legend .ticks{display:grid;grid-template-columns:repeat(6,1fr);font-family:Mono;color:#aeb5cc}
  .legend .ticks span{text-align:right;transform:translateX(50%)}`;

/** De grote afbeelding: titel, kaart, legenda en de hele ranglijst. */
function fullCard(spec) {
  const copy = mapImageCopy(spec.lang);
  const ramp = rampOf(spec);
  /**
   * Landen met een ouder cijfer staan onder de lijn: een ranglijst over verschillende jaren is
   * geen ranglijst (CLAUDE.md, les 4), en de tabellen op de site doen hetzelfde.
   */
  const current = spec.rows.filter((row) => !row.older);
  const behind = spec.rows.filter((row) => row.older);
  const ranked = spec.reference
    ? [...current, { ...spec.reference, reference: true }].sort((a, b) => b.value - a.value || (a.reference ? -1 : b.reference ? 1 : 0))
    : current;
  const listed = [...ranked, ...behind];
  /** De lijst vult de hoogte: 21 landen krijgen grotere regels dan 39. */
  const room = spec.columns ? 890 : 940;
  const line = Math.min(34, (room - (behind.length ? 8 : 0)) / listed.length);
  const text = Math.min(spec.columns ? 20.5 : 23, line * 0.79);

  return `<style>${BASE(spec.hue)}
    #card{width:${MAP_WIDTH}px;height:${MAP_HEIGHT}px;padding:52px 60px 0}
    h1{font-size:${spec.title.length > 38 ? 58 : 66}px}
    .sub{margin-top:16px;font-size:27px;line-height:1.3;color:#c3c9dc;max-width:1480px}
    .sub b{color:#fff;font-weight:650}
    .map{position:absolute;left:22px;top:${spec.columns ? 232 : 196}px;width:${spec.columns ? 1052 : 1100}px}
    /* Boven Rusland, dat op deze kaart niet getekend wordt: de enige plek zonder land. */
    .legend{position:absolute;left:${spec.columns ? 690 : 722}px;top:226px;width:372px}
    .legend .bar{height:15px}.legend .ticks{margin-top:9px;font-size:17px}
    .old{margin-top:14px;font-size:16px;color:#aeb5cc}
    .list{position:absolute;right:60px;top:186px;width:${spec.columns ? 460 : 404}px;font-size:${text}px}
    .row{display:flex;align-items:center;gap:.6em;height:${line}px;color:#dfe3f0}
    .row i{width:.62em;height:.62em;border-radius:50%;flex:none}
    .row .n{flex:1;min-width:0;white-space:nowrap}
    .row .n small{font-size:.72em;color:#98a0b9;margin-left:.45em}
    .row b{font-weight:700;color:#fff;text-align:right}
    .row .s{text-align:right;color:#aeb5cc}
    .row b,.row .s{white-space:nowrap;flex:none;${spec.columns ? 'width:5.4em' : ''}}
    .row.ref{color:#fff;font-weight:700;background:rgba(255,255,255,.11);border-radius:7px;margin:0 -12px;padding:0 12px}
    .row.ref .s{color:#dfe3f0}
    .row.behind{border-top:1px solid rgba(255,255,255,.28);margin-top:4px;padding-top:4px;height:${line + 4}px}
    .row.head{color:#98a0b9;height:50px;align-items:end;padding-bottom:7px}
    .row.head b,.row.head .s{color:#98a0b9;font-weight:500;white-space:normal;line-height:1.2}
    .row.head span span{font-size:.8em}
    .foot{position:absolute;left:60px;right:60px;bottom:30px;display:flex;justify-content:space-between;align-items:center;font-size:19px;color:#98a0b9}
    .foot .brand{font-size:25px;color:#fff}
    .foot .brand small{font:500 19px Text;letter-spacing:0;color:#98a0b9;margin-left:.3em}
  </style>
  <div id="card">
    <h1>${escape(spec.title)}</h1>
    <p class="sub">${escape(spec.sub)}${spec.periodInSub ? '' : ` · <b>${escape(spec.period)}</b>`}</p>
    ${mapSvg(spec)}
    ${legend(spec).replace('</div></div>', `</div>${behind.length ? `<p class="old">${escape(copy.olderYear)}</p>` : ''}</div>`)}
    <div class="list">
      ${spec.columns ? `<div class="row head"><i></i><span class="n"></span>${spec.columns.map((column) => `<span class="s"><span>${escape(column)}</span></span>`).join('')}</div>` : ''}
      ${listed
        .map(
          (row, i) =>
            `<div class="row${row.reference ? ' ref' : ''}${behind.length && i === ranked.length ? ' behind' : ''}"><i style="background:${row.reference ? 'transparent' : ramp[row.band]}"></i><span class="n">${escape(row.name)}${row.older ? `<small>${escape(row.older)}</small>` : ''}</span><b>${escape(row.text)}</b>${row.second ? `<span class="s">${escape(row.second)}</span>` : ''}</div>`,
        )
        .join('')}
    </div>
    <div class="foot"><span>${escape(copy.source)}: ${escape(spec.sourceText)}</span><span class="brand"><i></i>HumanAverage<small>humanaverage.com</small></span></div>
  </div>`;
}

/**
 * De kaart van een verhoging: de stap in maanden op de kaart, ernaast van welke leeftijd naar welke,
 * en daaronder de landen waar geen verhoging gevonden is. Wat erop staat zit in `spec.steps`.
 */
function stepsCard(spec) {
  const copy = mapImageCopy(spec.lang);
  const ramp = rampOf(spec);
  const { steps } = spec;
  const line = Math.min(37, 560 / steps.lines.length);
  return `<style>${BASE(spec.hue)}
    #card{width:${MAP_WIDTH}px;height:${MAP_HEIGHT}px;padding:52px 60px 0}
    h1{font-size:${spec.title.length > 44 ? 58 : 66}px}
    .sub{margin-top:16px;font-size:27px;line-height:1.3;color:#c3c9dc;max-width:1480px}
    .map{position:absolute;left:6px;top:226px;width:980px}
    .legend{position:absolute;left:606px;top:236px;width:330px}
    .legend b{display:block;margin-bottom:10px;font-size:18px;font-weight:600}
    .legend .bar{height:15px;grid-template-columns:repeat(${steps.legendSizes.length},1fr)}
    .legend .ticks{margin-top:8px;font-size:18px;color:#dfe3f0;grid-template-columns:repeat(${steps.legendSizes.length},1fr)}
    .legend .ticks span{text-align:center;transform:none}
    .legend p{display:flex;align-items:center;gap:10px;margin-top:13px;font-size:17px;color:#c3c9dc}
    .legend p i{width:16px;height:16px;border-radius:4px;border:1px solid rgba(255,255,255,.2)}
    .list{position:absolute;right:60px;top:206px;width:536px;font-size:21px}
    .row{display:flex;align-items:center;gap:.55em;height:${line}px;color:#dfe3f0}
    .row i{width:.62em;height:.62em;border-radius:50%;flex:none}
    .row .n{flex:1;min-width:0;white-space:nowrap;color:#fff;font-weight:600}
    .row .n small{font-size:.8em;font-weight:400;color:#aeb5cc;margin-left:.4em}
    .row span,.row b{flex:none;white-space:nowrap}
    .row .f{width:5.7em;text-align:right;color:#aeb5cc}
    .row .t{width:5.7em;text-align:right;color:#fff;font-weight:650}
    .row b{width:2em;text-align:right;font-weight:750;color:oklch(0.85 0.13 ${spec.hue})}
    .row.head{height:34px;font-size:17px;gap:.68em}
    .row.head .f,.row.head .t{color:#98a0b9;font-weight:500;width:7.04em}
    .row.head b{width:2.47em}
    .rest{margin-top:26px;padding-top:20px;border-top:1px solid rgba(255,255,255,.2);font-size:19px;line-height:1.62;color:#aeb5cc}
    .rest b{display:block;margin-bottom:4px;color:#dfe3f0;font-weight:600}
    .rest span{white-space:nowrap}
    .rest em{font-style:normal;color:#fff;font-weight:600}
    .foot{position:absolute;left:60px;right:60px;bottom:30px;display:flex;justify-content:space-between;align-items:center;font-size:19px;color:#98a0b9}
    .foot .brand{font-size:25px;color:#fff}
    .foot .brand small{font:500 19px Text;letter-spacing:0;color:#98a0b9;margin-left:.3em}
  </style>
  <div id="card">
    <h1>${escape(spec.title)}</h1>
    <p class="sub">${escape(spec.sub)}</p>
    ${mapSvg(spec)}
    <div class="legend"><b>${escape(steps.legend)}</b>
      <div class="bar">${steps.legendSizes.map(({ band }) => `<i style="background:${ramp[band]}"></i>`).join('')}</div>
      <div class="ticks">${steps.legendSizes.map(({ size }) => `<span>+${size}</span>`).join('')}</div>
      <p><i style="background:${STILL}"></i>${escape(steps.still)}</p>
      <p><i style="background:${OUTSIDE_FILL}"></i>${escape(steps.outside)}</p>
    </div>
    <div class="list">
      <div class="row head"><i></i><span class="n"></span><span class="f">${escape(steps.head.from)}</span><span class="t">${escape(steps.head.to)}</span><b></b></div>
      ${steps.lines
        .map(
          (row) =>
            `<div class="row"><i style="background:${ramp[row.band]}"></i><span class="n">${escape(row.name)}${row.who ? `<small>${escape(row.who)}</small>` : ''}</span><span class="f">${escape(row.from)}</span><span class="t">${escape(row.to)}</span><b>${escape(row.step)}</b></div>`,
        )
        .join('')}
      <div class="rest"><b>${escape(steps.restTitle)}</b>${steps.rest.map((row) => `<span>${escape(row.name)} <em>${escape(row.age)}</em></span>`).join(' · ')}</div>
    </div>
    <div class="foot"><span>${escape(copy.source)}: ${escape(spec.sourceText)}</span><span class="brand"><i></i>HumanAverage<small>humanaverage.com</small></span></div>
  </div>`;
}

/** De deelafbeelding: titel en Europees cijfer links, de kaart rechts. Geen Europees cijfer, dan de uitersten. */
function shareCard(spec) {
  const copy = mapImageCopy(spec.lang);
  const figure = spec.figure
    ? { text: spec.figure.text, unit: spec.figure.unit, caption: spec.figure.caption ?? `${spec.reference.name} · ${spec.period}` }
    : {
        text: `${spec.low.text} – ${spec.high.text}`,
        unit: '',
        caption: `${copy.range({ low: spec.low.names[0], high: spec.high.names[0] })} · ${spec.period}`,
      };
  const long = figure.text.length > 6;
  return `<style>${BASE(spec.hue)}
    #card{width:1200px;height:630px;padding:56px 0 0 60px;background:radial-gradient(70% 80% at 72% 20%, oklch(0.42 0.15 ${spec.hue} / .5), transparent 75%),${STAGE}}
    h1{font-size:${spec.title.length > 38 ? 56 : 62}px;max-width:480px;text-wrap:balance}
    .fig{margin-top:30px;font:750 ${long ? 66 : 104}px/1 Display;letter-spacing:-.025em;color:oklch(0.85 0.13 ${spec.hue});white-space:nowrap}
    .fig small{font:600 ${long ? 25 : 34}px Text;letter-spacing:-.01em;margin-left:.3em;color:#fff}
    .cap{margin-top:12px;font-size:25px;color:#c3c9dc}
    .map{position:absolute;right:-18px;top:36px;width:690px}
    .brand{position:absolute;left:60px;bottom:42px;font-size:27px}
  </style>
  <div id="card">
    <h1>${escape(spec.title)}</h1>
    <p class="fig">${escape(figure.text)}${figure.unit ? `<small>${escape(figure.unit)}</small>` : ''}</p><p class="cap">${escape(figure.caption)}</p>
    ${mapSvg(spec, { small: true })}
    <span class="brand"><i></i>HumanAverage</span>
  </div>`;
}

/* === Chrome ================================================================= */

const pages = new Map();
const server = createServer(async (request, response) => {
  const path = request.url.split('?')[0];
  if (pages.has(path)) {
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    response.end(pages.get(path));
    return;
  }
  try {
    if (!/^\/fonts\/[a-z-]+\.woff2$/.test(path)) throw new Error('niet hier');
    const body = await readFile(join(ROOT, 'public', path));
    response.writeHead(200, { 'content-type': 'font/woff2' });
    response.end(body);
  } catch {
    response.writeHead(404);
    response.end();
  }
});

async function openTab() {
  for (let i = 0; i < 80; i += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${DEBUG}/json/new?about:blank`, { method: 'PUT' });
      if (response.ok) {
        const socket = new WebSocket((await response.json()).webSocketDebuggerUrl);
        await new Promise((done, fail) => {
          socket.onopen = done;
          socket.onerror = () => fail(new Error('Verbinding met Chrome mislukt.'));
        });
        let next = 1;
        const pending = new Map();
        socket.onmessage = (event) => {
          const message = JSON.parse(event.data);
          if (!pending.has(message.id)) return;
          const { done, fail } = pending.get(message.id);
          pending.delete(message.id);
          message.error ? fail(new Error(JSON.stringify(message.error))) : done(message.result);
        };
        const send = (method, params = {}) =>
          new Promise((done, fail) => {
            const id = next++;
            pending.set(id, { done, fail });
            setTimeout(() => pending.delete(id) && fail(new Error(`${method} gaf geen antwoord binnen 20s.`)), 20000).unref();
            socket.send(JSON.stringify({ id, method, params }));
          });
        await send('Page.enable');
        await send('Runtime.enable');
        return { send, close: () => socket.close() };
      }
    } catch {}
    await new Promise((done) => setTimeout(done, 200));
  }
  throw new Error(`Chrome luistert niet op poort ${DEBUG}.`);
}

async function shoot(tab, html, { width, height, format, quality }) {
  const path = `/kaart-${Math.random().toString(36).slice(2)}`;
  pages.set(path, `<!doctype html><meta charset="utf-8">${html}`);
  await tab.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await tab.send('Page.navigate', { url: `http://127.0.0.1:${PORT}${path}` });

  /**
   * Wachten tot de lettertypen er zijn, en nagaan dat er niets van de kaart af valt: een
   * titel over de rand of een lijst tot in de voet is een afbeelding die je niet wilt delen.
   */
  let state = null;
  for (let i = 0; i < 80 && !state; i += 1) {
    const { result } = await tab.send('Runtime.evaluate', {
      awaitPromise: true,
      returnByValue: true,
      expression: `(async () => {
        const card = document.querySelector('#card');
        if (location.pathname !== '${path}' || !card) return null;
        await document.fonts.ready;
        if (![...document.fonts].some((font) => font.status === 'loaded')) return null;
        const foot = document.querySelector('.foot, .brand').getBoundingClientRect().top;
        const out = [];
        const h1 = document.querySelector('h1').getBoundingClientRect();
        if (h1.right > ${width - 40}) out.push('de titel loopt over de rand');
        const list = document.querySelector('.list')?.getBoundingClientRect();
        if (list && list.bottom > foot + 1) out.push('de lijst loopt tot in de voet');
        const sub = document.querySelector('.sub')?.getBoundingClientRect();
        if (sub && list && sub.bottom > list.top) out.push('de ondertitel raakt de lijst');
        for (const row of document.querySelectorAll('.row:not(.head)')) {
          const [name, value] = [row.querySelector('.n'), row.querySelector('b')];
          if (name.scrollWidth > name.clientWidth + 1) out.push('de naam ' + name.textContent + ' past niet');
        }
        return JSON.stringify(out);
      })()`,
    });
    state = result?.value ?? null;
    if (!state) await new Promise((done) => setTimeout(done, 60));
  }
  if (!state) throw new Error('de kaart is niet op tijd getekend');
  const faults = JSON.parse(state);
  if (faults.length) throw new Error(faults.join('; '));

  const { data } = await tab.send('Page.captureScreenshot', {
    format,
    ...(quality ? { quality } : {}),
    clip: { x: 0, y: 0, width, height, scale: 1 },
  });
  pages.delete(path);
  return Buffer.from(data, 'base64');
}

/* === draaien ================================================================ */

const args = process.argv.slice(2);
const wanted = args.filter((arg) => !arg.startsWith('--'));
const unknown = wanted.filter((key) => !MAP_KEYS.includes(key));
if (unknown.length) {
  console.error(`Onbekend: ${unknown.join(', ')}. Kies uit: ${MAP_KEYS.join(', ')}.`);
  process.exit(1);
}

const jobs = LOCALES.flatMap((lang) => MAP_KEYS.map((key) => mapSpec(key, lang)))
  .filter((spec) => !wanted.length || wanted.includes(spec.key))
  .filter((spec) => !args.includes('--stale') || manifest.images[`${spec.lang}/${spec.key}`]?.signature !== spec.signature || !cardIsMade(spec, manifest.images));

if (!jobs.length) {
  console.log('Alle kaartafbeeldingen horen bij de huidige cijfers.');
  process.exit(0);
}

await mkdir(join(ROOT, 'public/maps'), { recursive: true });
await mkdir(join(ROOT, 'public/og'), { recursive: true });
await new Promise((done) => server.listen(PORT, '127.0.0.1', done));
const profile = await mkdtemp(join(tmpdir(), 'kaarten-'));
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${profile}`,
  '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' });
chrome.on('error', (error) => {
  console.error(`Chrome start niet (${CHROME}): ${error.message}\nZet CHROME= naar het pad van je browser.`);
  process.exit(1);
});

const queue = [...jobs];
const failed = [];
await Promise.all(
  Array.from({ length: Math.min(TABS, jobs.length) }, async () => {
    const tab = await openTab();
    while (queue.length) {
      const spec = queue.shift();
      const name = `${spec.lang}/${spec.key}`;
      try {
        const image = await shoot(tab, (spec.steps ? stepsCard : fullCard)(spec), { width: MAP_WIDTH, height: MAP_HEIGHT, format: 'jpeg', quality: 88 });
        await writeFile(join(ROOT, 'public/maps', spec.file), image);
        manifest.images[name] = { file: spec.file, signature: spec.signature, bytes: image.length };
        const card = cardPath(spec.page, spec.lang);
        if (card.key === spec.key) {
          const jpg = await shoot(tab, shareCard(spec), { width: 1200, height: 630, format: 'jpeg', quality: 88 });
          await writeFile(join(ROOT, 'public', card.path), jpg);
          manifest.images[name].card = { path: card.path, bytes: jpg.length };
        }
        console.log(`  ${name.padEnd(26)} ${Math.round(image.length / 1024)} kB`);
      } catch (error) {
        failed.push(`${name}: ${error.message}`);
      }
    }
    tab.close();
  }),
);

chrome.kill();
server.close();
for (let i = 0; i < 20; i += 1) {
  try {
    await rm(profile, { recursive: true, force: true });
    break;
  } catch {
    await new Promise((done) => setTimeout(done, 200));
  }
}

manifest.images = Object.fromEntries(Object.entries(manifest.images).sort(([a], [b]) => a.localeCompare(b)));
await writeFile(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`${jobs.length - failed.length} van ${jobs.length} kaartafbeeldingen geschreven.`);
if (failed.length) {
  console.error(failed.map((line) => `  - ${line}`).join('\n'));
  process.exit(1);
}
process.exit(0);
