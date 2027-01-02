/**
 * Klikt en typt op de gebouwde site zoals een bezoeker, en kijkt of er gebeurt wat er hoort.
 *
 *   npm run check:clicks                    alles, op een laptop en een telefoon
 *   npm run check:clicks -- tables maps     alleen die proeven
 *
 * Draait na `npm run build` en leest `dist/`. Bouw niet terwijl hij loopt. `npm run check` kijkt
 * of een pagina klopt zolang je er niets aan doet; dit kijkt of hij het doet als je hem gebruikt.
 *
 * | Proef | Wat |
 * |---|---|
 * | `metrics` | de kaart, het paneel, de knoppen mannen en vrouwen, het formulier, en wat bewaard blijft |
 * | `retirement` | /retirement-age/: elk land voor mannen en voor vrouwen, tegen de databestanden |
 * | `wealth` | /wealth/: elk land in het paneel tegen de databestanden, en het formulier |
 * | `tables` | elke sorteerknop van elke landentabel, twee keer |
 * | `rise` | het artikel over de pensioenleeftijd van 2027: elke rij van de tabel, en alle links |
 * | `maps` | de kopieerknop bij een kaart, ook als de browser het kopiëren weigert |
 * | `links` | de kaartjes op /notes/, de links van en naar artikelen, en het spel bovenaan de voorpagina |
 * | `game` | /game/: een verloren, een gewonnen en een in één keer geraden spel, elke hint tegen de databestanden, delen, bewaren en middernacht |
 * | `match` | /which-country/: de test met alle, met een paar en met te weinig antwoorden, het plaatje, delen en bewaren |
 *
 * Er staat hier geen cijfer van de site: wat er hoort te staan komt uit de databestanden, of uit
 * een andere plek op dezelfde pagina. Een verversing maakt deze proeven dus niet stuk.
 *
 * WAT DIT GEVONDEN HEEFT
 *
 * Op 26 december 2026 stond de kolom 2027 in de tabel van het nieuwe artikel op een telefoon half
 * buiten beeld. De paginacontrole zag het niet, want de tabel zit in een uitklapper.
 */
import { readFile } from 'node:fs/promises';
import { indexablePages, SITE } from './lib/built-pages.mjs';
import { SCREENS, inParallel, openBrowser, sleep } from './lib/browser.mjs';
import { countryNames, localise } from '../src/lib/country-names.js';
import { countryOn } from '../src/lib/game.js';
import { rank } from '../src/lib/match.js';
import { matchData } from '../src/lib/match-data.js';
import { withArticle } from '../src/lib/grammar.js';
import { legalCopy } from '../src/lib/legal-age-copy.js';
import { legalRise } from '../src/lib/legal-rise.js';
import { riseCopy } from '../src/lib/legal-rise-copy.js';
import { euro, eurostatCode } from '../src/lib/wealth.js';

const WORKERS = Number(process.env.WORKERS ?? 6);
const json = async (path) => JSON.parse(await readFile(new URL(`../data/${path}`, import.meta.url), 'utf8'));
const legal = await json('legal-retirement-age/index.json');
const legalAhead = await json('legal-retirement-age/2027.json');
const wealth = await json('wealth/index.json');

const { pages } = await indexablePages();
const having = (marker) => pages.filter(({ html }) => html.includes(marker)).map(({ path }) => path);
const langOf = (path) => (path.startsWith('/nl/') ? 'nl' : 'en');
const plain = (text) => text.replace(/\s+/g, ' ').trim();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** De tekst van een element, of null. */
const text = (selector) => `(document.querySelector(${JSON.stringify(selector)})?.textContent.trim() ?? null)`;
const MAP_COUNTRY = '[data-map-country]';
const picked = `document.querySelector('${MAP_COUNTRY}').value`;
const saved = `JSON.parse(localStorage.getItem('humanaverage:profile') ?? '{}')`;
const tooWide = 'document.documentElement.scrollWidth - innerWidth';

/** De kaart begint zonder keuze: leegmaken wat een vorige pagina bewaarde, en opnieuw laden. */
async function fresh(browser, path) {
  await browser.go(path);
  await browser.ev('localStorage.clear()');
  await browser.go(path);
}

/** Tikt op een land, op de plek waar zijn cijfer staat. */
async function tapCountry(browser, code) {
  const at = await browser.ev(`(() => {
    document.querySelector('.land path[data-c="${code}"]').scrollIntoView({ block: 'center', behavior: 'instant' });
    const label = document.querySelector('text[data-lc="${code}"]');
    const point = document.querySelector('svg.stagemap').createSVGPoint();
    point.x = Number(label.getAttribute('x')); point.y = Number(label.getAttribute('y'));
    const { x, y } = point.matrixTransform(document.querySelector('svg.stagemap').getScreenCTM());
    return { x, y };
  })()`);
  await browser.press(at.x, at.y);
  await sleep(150);
}

/* ---------- de metriekpagina's ---------- */
async function metricPage(browser, path, check) {
  const { ev, click } = browser;
  const value = text('[data-f="value"]');
  await fresh(browser, path);
  const eu = await ev(value);
  /** Een bedrag staat voluit in het antwoord, in duizenden in het paneel, en zonder teken op de kaart. */
  const money = eu.startsWith('€');
  const inThousands = (amount) => `€${Math.round(Number(amount.replace(/\D/g, '')) / 1000)}k`;
  const answer = await ev(text('.stage-answer b'));
  check(money ? inThousands(answer) === eu : answer.includes(eu), 'het antwoord en het paneel noemen hetzelfde Europese cijfer', `${answer} en ${eu}`);

  await tapCountry(browser, 'FR');
  check((await ev(picked)) === 'FR', 'een tik op Frankrijk kiest Frankrijk', await ev(picked));
  const onMap = await ev(text('text[data-lc="FR"]'));
  check((await ev(value)) === (money ? `€${onMap}k` : onMap), 'het paneel toont het cijfer van de kaart', `${await ev(value)} en ${onMap}`);
  check(await ev(`document.querySelector('[data-map-tip]').classList.contains('on')`), 'de toelichting bij het land verschijnt');
  check((await ev(`${saved}.country`)) === undefined, 'de kaart bewaart niets');

  if (await ev(`!!document.querySelector('[data-lens="men"]')`)) {
    const pressed = await click('[data-lens="men"]');
    const men = await ev(text('[data-f="men"]'));
    check(pressed === 'ok', 'de knop voor mannen is aanklikbaar', pressed);
    check((await ev(value)) === men, 'het paneel volgt de knop', await ev(value));
    check((await ev(text('text[data-lc="FR"]'))) === men, 'de kaart volgt de knop');
    check((await ev(`document.querySelector('[data-lens="men"]').getAttribute('aria-pressed')`)) === 'true', 'de knop staat aan');
    await click('[data-lens="total"]');
  }

  await browser.choose(MAP_COUNTRY, 'IT');
  check(await ev(`document.querySelector('.land path[data-c="IT"]').classList.contains('sel')`), 'de landkiezer markeert Italië op de kaart');

  const chip = await ev(`(() => { const chip = [...document.querySelectorAll('.smallchip')].filter((element) => getComputedStyle(element).display !== 'none').at(-1); if (!chip) return null; chip.id = 'laatste'; return chip.dataset.c; })()`);
  if (chip) {
    const pressed = await click('#laatste');
    check(pressed === 'ok', 'het laatste knopje onder de kaart is aanklikbaar', pressed);
    check((await ev(picked)) === chip, 'het knopje kiest zijn land', `${await ev(picked)} in plaats van ${chip}`);
  }

  if (await ev(`!!document.querySelector('[data-compare]')`)) await compareForm(browser, path, check);
  check((await ev(tooWide)) <= 0, 'niets is breder dan het scherm');
  check(browser.errors.length === 0, 'geen fouten in de browser', browser.errors.join(' | '));
}

async function compareForm(browser, path, check) {
  const { ev, click } = browser;
  const country = '[data-compare-country]', age = '[data-compare-age]', button = '[data-compare] .btn';
  const result = `(() => { const result = document.querySelector('[data-metric-result], [data-compare-result]'); return result.hidden ? '' : result.innerText.trim(); })()`;
  const warned = (selector) => ev(`!document.querySelector('[data-compare-error]').hidden && document.activeElement === document.querySelector('${selector}')`);
  check((await ev(`document.querySelector('${country}').value`)) === '', 'er is geen land vooraf gekozen');
  const pressed = await click(button);
  check(pressed === 'ok', 'de knop van het formulier is aanklikbaar', pressed);
  check(await warned(country), 'zonder land komt er een melding, met de cursor bij het land');
  await browser.choose(country, 'BE');
  check((await ev(picked)) === 'BE', 'de kaart volgt het formulier');
  await click(button);
  check(await warned(age), 'zonder getal komt er een melding, met de cursor bij het getal');
  const middle = await ev(`(() => { const { min, max, step } = document.querySelector('${age}'); const by = Number(step) || 1; return Math.round((Number(min) + Number(max)) / 2 / by) * by; })()`);
  await browser.type(age, middle);
  await browser.enter();
  if (!(await ev(result))) await click(button);
  check((await ev(result)).length > 30, 'de uitslag verschijnt', await ev(result));

  await browser.go(path);
  check((await ev(`document.querySelector('${country}').value`)) === 'BE' && (await ev(picked)) === 'BE', 'na terugkomen staat het land er weer, in het formulier en op de kaart');
  check((await ev(result)).length > 30, 'na terugkomen staat de uitslag er weer');
  await ev(`localStorage.setItem('humanaverage:profile', JSON.stringify({ country: 'XX' }))`);
  await browser.go(path);
  check((await ev(`document.querySelector('${country}').selectedIndex`)) === 0, 'een onbekend land laat de keuze open');
}

/* ---------- de wettelijke pensioenleeftijd ---------- */
async function retirementPage(browser, path, check) {
  const { ev, click } = browser;
  const lang = langOf(path);
  const copy = legalCopy(lang);
  const words = riseCopy(lang);
  const rise = legalRise(localise(legalAhead, lang));
  const ahead = rise.year > legal.latestYear ? rise : null;
  /** Dezelfde rijen als op de pagina: de Commissie, met erbij wat er het jaar erna verandert. */
  const rows = localise(legal, lang).countries.map((row) => {
    const { lines = [], group } = ahead?.row(row.code) ?? {};
    return lines.length ? { ...row, soon: { year: ahead.year, lines, group } } : row;
  });
  const panel = `[${['years', 'unit', 'who'].map((field) => text(`[data-f="${field}"]`)).join(', ')}]`;

  await fresh(browser, path);
  const start = await ev(panel);
  await tapCountry(browser, 'FR');
  check((await ev(picked)) === 'FR', 'een tik op Frankrijk kiest Frankrijk', await ev(picked));

  for (const who of ['men', 'women']) {
    const pressed = await click(`[data-lens="${who}"]`);
    check(pressed === 'ok', `de knop ${who} is aanklikbaar`, pressed);
    const shown = await ev(`(() => {
      const select = document.querySelector('${MAP_COUNTRY}');
      return Object.fromEntries([...select.options].filter((option) => option.value).map(({ value }) => {
        select.value = value;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        return [value, {
          panel: ${panel},
          notes: [...document.querySelectorAll('[data-f="notes"] li')].map((item) => item.textContent),
          map: ${"document.querySelector(`text[data-lc=\"${value}\"]`)?.textContent"},
          chip: ${"document.querySelector(`.smallchip[data-c=\"${value}\"] [data-chip-value]`)?.textContent"},
        }];
      }));
    })()`);
    for (const row of rows) {
      const got = shown[row.code];
      const [years, extra] = row[who];
      check(got && same(got.panel, [String(years), copy.bigUnit(extra).trim(), copy.whoLine(row, who).trim()]), `${row.name}, ${who}: het paneel`, JSON.stringify(got?.panel));
      if (got?.map) check(got.map === `${years}${extra ? copy.mapMonths(extra) : ''}`, `${row.name}, ${who}: het cijfer op de kaart`, got.map);
      if (got?.chip) check(got.chip === copy.short(row[who]), `${row.name}, ${who}: het knopje`, got.chip);
      /** Het paneel sluit af met een regel over de andere landen; die staat niet bij het land zelf. */
      check(got && same(got.notes.slice(0, -1), copy.notes(row).map((note) => note.text)), `${row.name}: de regels eronder`, JSON.stringify(got?.notes));
    }
  }
  await click('[data-lens="men"]');
  await browser.choose(MAP_COUNTRY, '');
  check(same(await ev(panel), start), 'terug naar Europa geeft het begin', JSON.stringify(await ev(panel)));

  if (ahead) {
    const column = await ev(`(() => {
      const table = document.querySelector('[data-country-table]');
      const at = [...table.querySelectorAll('thead th')].findIndex((head) => head.textContent.includes('${ahead.year}'));
      return { at, visible: at > 0 && getComputedStyle(table.querySelectorAll('thead th')[at]).display !== 'none', cells: Object.fromEntries([...table.querySelectorAll('tbody tr')].map((row) => [row.dataset.code, row.cells[at]?.textContent.trim()])) };
    })()`);
    check(column.visible === browser.width >= 1000, `de kolom ${ahead.year} staat er alleen op een breed scherm`);
    for (const row of ahead.rows) check(column.cells[row.code] === (row.lines.length ? words.cell(row.lines) : '—'), `${row.name}: de kolom ${ahead.year}`, column.cells[row.code]);
  }

  /* het formulier */
  const country = '[data-compare-country]', age = '[data-compare-age]', button = '[data-compare] .btn';
  const answer = `(() => { const answer = document.querySelector('[data-legal-answer]'); return answer.hidden ? '' : answer.innerText.trim(); })()`;
  await fresh(browser, path);
  await click(button);
  check(await ev(`!document.querySelector('[data-compare-error]').hidden && document.activeElement === document.querySelector('${country}')`), 'zonder land komt er een melding');
  for (const [code, years] of [['DE', 30], ['NL', 45], ['FR', 61], ['PL', 62], ['AT', 50], ['NO', 40], ['DK', 70], ['CZ', 63]]) {
    await browser.choose(country, code);
    await browser.type(age, years);
    await click(button);
    const said = await ev(answer);
    check(said.length > 30 && !/undefined|NaN|null/.test(said), `een antwoord voor ${code}, ${years} jaar`, said);
  }
  await browser.go(path);
  check(same(await ev(`[document.querySelector('${country}').value, document.querySelector('${age}').value, ${picked}]`), ['CZ', '63', 'CZ']) && (await ev(answer)).length > 30, 'na terugkomen staat alles er weer');
  check(await ev(`(() => { const all = [...document.querySelectorAll('#countries details')]; all.forEach((item) => (item.open = true)); return all.length > 0 && !/undefined|NaN|\\[object/.test(all.map((item) => item.innerText).join(' ')); })()`), 'de landenlijst klapt open');
  check((await ev(tooWide)) <= 0, 'niets is breder dan het scherm');
  check(browser.errors.length === 0, 'geen fouten in de browser', browser.errors.join(' | '));
}

/* ---------- vermogen: elk land in het paneel, en het formulier ---------- */
async function wealthPage(browser, path, check) {
  const { ev, click } = browser;
  const lang = langOf(path);
  const prefix = lang === 'nl' ? '/nl' : '';
  const { countries } = localise(wealth, lang);
  const short = (value) => euro(value, { compact: true, locale: lang });

  await fresh(browser, path);
  for (const country of countries) {
    await browser.choose(MAP_COUNTRY, eurostatCode(country.area));
    const now = await ev(`({ cells: ['value', 'mean', 'homeowners', 'renters'].map((name) => document.querySelector('.inspect [data-f="' + name + '"]').textContent.trim()), href: document.querySelector('[data-f-link]').getAttribute('href'), text: document.querySelector('[data-f-link]').textContent })`);
    check(same(now.cells, [country.median, country.mean, country.homeowners, country.renters].map(short)), `${country.name}: het paneel toont de cijfers van de ECB`, now.cells.join(' '));
    check(now.href === `${prefix}/wealth/${country.area.toLowerCase()}/` && now.text.includes(country.name), `${country.name}: de link gaat naar de eigen pagina`, `${now.text} naar ${now.href}`);
  }

  /* het formulier */
  const field = (id) => ev(`document.getElementById('${id}').value`);
  const shown = (id) => ev(`!document.getElementById('${id}').hidden && document.getElementById('${id}').getBoundingClientRect().height > 100`);
  const warned = (id) => ev(`!document.getElementById('form-error').hidden && document.activeElement === document.getElementById('${id}')`);
  const button = '#wealth-form .btn';
  await fresh(browser, path);
  check((await field('country')) === '', 'er is geen land vooraf gekozen', await field('country'));
  const names = await ev(`[...document.getElementById('country').options].slice(1).map((option) => option.textContent)`);
  check(names.length === countries.length && same(names, [...names].sort((a, b) => a.localeCompare(b, lang))), 'de landen staan op alfabet', names.join(', '));
  const pressed = await click(button);
  check(pressed === 'ok', 'de knop van het formulier is aanklikbaar', pressed);
  check(await warned('country'), 'zonder land komt er een melding, met de cursor bij het land');

  /** Griekenland heet bij de ECB anders dan op de kaart. Gaat dit goed, dan gaat elk land goed. */
  const greece = countries.find((country) => country.area === 'GR');
  await browser.choose('#country', 'GR');
  check((await ev(picked)) === 'EL', 'de kaart volgt het formulier', await ev(picked));
  check(await ev(`(() => { const mine = document.querySelectorAll('[data-country-table] tr.mine'); return mine.length === 1 && mine[0].dataset.code === 'EL'; })()`), 'de tabel licht op bij hetzelfde land');
  await click(button);
  check(await warned('amount'), 'zonder bedrag komt er een melding, met de cursor bij het bedrag');
  await browser.type('#amount', 200000);
  await click(button);
  check((await shown('result')) && !(await shown('age-result')), 'zonder leeftijd verschijnt alleen de vergelijking met het land');
  await browser.type('#age', 7);
  await click(button);
  check(await warned('age'), 'een leeftijd die de enquête niet heeft, geeft een melding');
  await browser.type('#age', 40);
  await click(button);
  check((await shown('result')) && (await shown('age-result')), 'met leeftijd verschijnen beide vergelijkingen');
  await sleep(700);
  const seen = await ev(`(() => { const box = document.getElementById('age-result').getBoundingClientRect(); return { top: Math.round(box.top), focus: document.activeElement.id }; })()`);
  check(seen.top > 60 && seen.top < browser.height - 200 && seen.focus === 'age-result', 'de uitslag komt in beeld, met de cursor erop', JSON.stringify(seen));
  for (const id of ['age-chart', 'country-chart']) {
    const chart = await ev(`(() => {
      const svg = document.getElementById('${id}'), frame = svg.getBoundingClientRect();
      const boxes = [...svg.querySelectorAll('text')].map((label) => label.getBoundingClientRect());
      return {
        scale: frame.width / svg.viewBox.baseVal.width,
        out: boxes.filter((box) => box.left < frame.left - 1 || box.right > frame.right + 1 || box.bottom > frame.bottom + 1).length,
        crossed: boxes.filter((box) => [...svg.querySelectorAll('line')].some((line) => { const at = line.getBoundingClientRect(); return at.left > box.left && at.right < box.right && at.top < box.bottom - 2 && at.bottom > box.top + 2; })).length,
      };
    })()`);
    check(Math.abs(chart.scale - 1) < 0.02 && chart.out === 0 && chart.crossed === 0, `${id}: letters op ware grootte, binnen beeld, geen lijn erdoor`, JSON.stringify(chart));
  }
  const squeezed = await ev(`[...document.querySelectorAll('#compare .btn')].filter((button) => button.scrollWidth > button.clientWidth + 1).map((button) => button.textContent.trim())`);
  check(squeezed.length === 0, 'elke knop is breed genoeg voor zijn tekst', squeezed.join(', '));
  check((await ev(text('#lead-line'))).includes(String(countries.length - 1)), 'de zin telt het eigen land niet bij de andere landen', await ev(text('#lead-line')));
  await browser.clipboard(true);
  await click('#share');
  const shared = await ev('navigator.clipboard.readText()');
  check(shared.endsWith(`${browser.origin}${path}`), 'de gekopieerde uitslag verwijst naar deze pagina, in deze taal', shared);
  check((await ev(text('#headline'))).includes(greece.name), 'de uitslag noemt het gekozen land', await ev(text('#headline')));
  const said = await ev(`document.getElementById('compare').innerText`);
  check(!/undefined|NaN|null|\[object/.test(said), 'nergens een gat in de tekst', said.match(/.{0,40}(undefined|NaN|null|\[object).{0,40}/)?.[0]);
  const link = await ev(`document.getElementById('see-country').getAttribute('href')`);
  check(link === `${prefix}/wealth/gr/` && (await fetch(`${browser.origin}${link}`)).ok, 'de knop naar het land blijft in dezelfde taal', link);
  check(same(await ev(saved), { country: 'EL', 'wealth-age': 40 }), 'land en leeftijd worden bewaard, het bedrag niet', JSON.stringify(await ev(saved)));

  await browser.go(path);
  check((await field('country')) === 'GR' && (await field('age')) === '40' && (await ev(picked)) === 'EL', 'na terugkomen staat het land er weer, in het formulier en op de kaart', `${await field('country')} ${await field('age')} ${await ev(picked)}`);
  check((await field('amount')) === '', 'het bedrag komt niet terug');
  const example = await click('#try-example');
  check(example === 'ok' && (await ev(text('#stat-gap'))) === '€0', 'het voorbeeld vult het middelste huishouden in', `${example} ${await ev(text('#stat-gap'))}`);
  check((await ev(tooWide)) <= 0, 'niets is breder dan het scherm');
  check(browser.errors.length === 0, 'geen fouten in de browser', browser.errors.join(' | '));
}

/* ---------- de landentabellen ---------- */
async function tables(browser, path, check) {
  const { ev, press } = browser;
  await browser.go(path);
  const table = (i) => `document.querySelectorAll('[data-country-table]')[${i}]`;
  const total = await ev(`document.querySelectorAll('[data-country-table]').length`);
  for (let i = 0; i < total; i++) {
    /** De EU staat in een eigen tbody bovenaan en mag niet verhuizen. */
    const first = await ev(`(() => { const [body] = ${table(i)}.tBodies; return body.hasAttribute('data-rows') ? null : body.rows[0].cells[0].textContent.trim(); })()`);
    const count = await ev(`${table(i)}.querySelector('tbody[data-rows]').rows.length`);
    const buttons = await ev(`[...${table(i)}.querySelectorAll('th button[data-sort]')].map((button) => button.offsetParent !== null)`);
    for (const [k, visible] of buttons.entries()) {
      if (!visible) continue;
      for (const turn of [1, 2]) {
        const at = await ev(`(() => {
          const button = ${table(i)}.querySelectorAll('th button[data-sort]')[${k}];
          button.scrollIntoView({ block: 'center', behavior: 'instant' });
          const box = button.getBoundingClientRect();
          const x = box.x + box.width / 2, y = box.y + box.height / 2;
          return { x, y, free: button.contains(document.elementFromPoint(x, y)) };
        })()`);
        await press(at.x, at.y);
        const now = await ev(`(() => {
          const table = ${table(i)}, button = table.querySelectorAll('th button[data-sort]')[${k}], head = button.closest('th');
          const rows = [...table.querySelector('tbody[data-rows]').rows], key = button.dataset.sort;
          return {
            key, label: head.textContent.trim(), direction: head.getAttribute('aria-sort'),
            others: [...table.querySelectorAll('th[aria-sort]')].filter((other) => other !== head && other.getAttribute('aria-sort') !== 'none').length,
            values: key === 'name' ? rows.map((row) => (row.cells[0].querySelector('a') ?? row.cells[0].firstChild).textContent.trim()) : rows.map((row) => row.dataset.s.split('|')[Number(key)]),
            first: table.tBodies[0].rows[0].cells[0].textContent.trim(),
          };
        })()`);
        const sign = now.direction === 'ascending' ? 1 : -1;
        /** Een leeg vakje hoort onderaan, welke kant je ook op sorteert. */
        const filled = now.values.filter((value) => value !== '');
        const order = now.key === 'name' ? (a, b) => a.localeCompare(b, langOf(path)) : (a, b) => Number(a) - Number(b);
        const sorted = filled.every((value, at) => at === 0 || sign * order(filled[at - 1], value) <= 0) && now.values.slice(filled.length).every((value) => value === '');
        const where = `tabel ${i + 1}, kolom ${now.label}, klik ${turn}`;
        check(at.free, `${where}: de knop is aanklikbaar`);
        check(['ascending', 'descending'].includes(now.direction) && now.others === 0, `${where}: de kop zegt hoe er gesorteerd is`, now.direction);
        check(sorted, `${where}: de volgorde klopt`, now.values.join(' '));
        check(now.values.length === count && (first === null || now.first === first), `${where}: geen rij kwijt, en de EU blijft bovenaan`, now.first);
      }
    }
  }
  check(await ev(`(async () => {
    document.dispatchEvent(new CustomEvent('ha:country', { detail: { code: 'NL' } }));
    await new Promise((resolve) => setTimeout(resolve, 60));
    return [...document.querySelectorAll('[data-country-table]')].every((table) => { const mine = table.querySelectorAll('tr.mine'); return mine.length === 1 && mine[0].dataset.code === 'NL'; });
  })()`), 'het gekozen land licht op');
  check(browser.errors.length === 0, 'geen fouten in de browser', browser.errors.join(' | '));
}

/* ---------- het artikel over 2027 ---------- */
async function rise(browser, path, check) {
  const { ev } = browser;
  const lang = langOf(path);
  const words = riseCopy(lang);
  const facts = legalRise(localise(legalAhead, lang));
  await browser.go(path);
  const opened = await browser.click('.rs-all > summary');
  check(opened === 'ok' && (await ev(`document.querySelector('.rs-all').open`)), 'de tabel met alle landen klapt open', opened);
  const cells = await ev(`Object.fromEntries([...document.querySelectorAll('.rs-all tbody tr')].map((row) => [row.cells[0].textContent.trim(), [row.cells[1].textContent, row.cells[2].textContent]]))`);
  for (const row of facts.rows) {
    const want = [words.pair(row.men, row.women), words.pair(row.rise?.men ?? row.men, row.rise?.women ?? row.women)];
    check(same(cells[row.name]?.map(plain), want.map(plain)), `${row.name}: de rij in de tabel`, JSON.stringify(cells[row.name]));
  }
  check(await ev(`[...document.querySelectorAll('.rs-all td, .rs-all th')].every((cell) => { const { left, right } = cell.getBoundingClientRect(); return left >= -1 && right <= innerWidth + 1; })`), 'geen cel van de tabel valt buiten het scherm');
  const links = await ev(`[...new Set([...document.querySelectorAll('article a[href]')].map((link) => link.href))]`);
  for (const link of links) {
    if (!link.startsWith(browser.origin)) check(link.startsWith('https://'), `de link naar ${link} is veilig`);
    else check((await fetch(link)).ok, `de link naar ${link.slice(browser.origin.length)} bestaat`);
  }
}

/* ---------- de kopieerknop bij een kaart ---------- */
async function maps(browser, path, check) {
  const { ev } = browser;
  const status = `(() => { const { textContent, dataset } = document.querySelector('.mapimg-status'); return [textContent, dataset.done, dataset.blocked]; })()`;
  await browser.clipboard(true);
  await browser.go(path);
  const pressed = await browser.click('[data-mapimg-copy]');
  await sleep(200);
  check(pressed === 'ok', 'de kopieerknop is aanklikbaar', pressed);
  const [said, done] = await ev(status);
  check(said && said === done, 'de pagina zegt dat het gekopieerd is', said);
  const copied = await ev('navigator.clipboard.readText()');
  check(copied.startsWith(`<a href="${SITE}/${langOf(path) === 'nl' ? 'nl/' : ''}`) && copied.includes(`<img src="${SITE}/maps/`) && copied.includes('>HumanAverage</a>'), 'de code verwijst naar deze site en noemt haar', copied.slice(0, 160));

  await browser.clipboard(false);
  await browser.go(path);
  await browser.click('[data-mapimg-copy]');
  await sleep(200);
  check(await ev(`(() => { const code = document.querySelector('.mapimg-code'); return !code.hidden && document.activeElement === code && code.selectionStart === 0 && code.selectionEnd === code.value.length; })()`), 'mag het niet van de browser, dan staat de code geselecteerd in beeld');
  await browser.clipboard(true);
}

/* ---------- links van en naar artikelen ---------- */
async function links(browser, path, check) {
  const targets = /\/notes\/$/.test(path)
    ? [0, 3, 10, 13].flatMap((i) => [[0.5, 0.2], [0.5, 0.9]].map((spot) => [`document.querySelectorAll('.ncard')[${i}]`, spot]))
    : path.includes('/notes/')
      ? [0, 2].map((i) => [`document.querySelectorAll('.mn a')[${i}]`, [0.5, 0.5]])
      : path === '/' || path === '/nl/'
        ? [0.3, 0.85].map((x) => [`document.querySelector('main a[href$="/game/"]')`, [x, 0.5]])
        : [[`document.querySelector('.nstrip a')`, [0.4, 0.5]]];
  for (const [element, spot] of targets) {
    await browser.go(path);
    const href = await browser.ev(`(() => { const element = ${element}; if (!element) return null; element.id = 'klik-hier'; return new URL((element.matches('a') ? element : element.querySelector('a[href]')).href).pathname; })()`);
    if (!href) { check(false, `${element} bestaat niet`); continue; }
    const at = await browser.follow('#klik-hier', spot);
    check(at === href && langOf(at) === langOf(path) && (await browser.ev(`!!document.querySelector('h1')`)), `een klik op ${element} opent ${href}`, at);
  }
}

/* ---------- het land van de dag ---------- */
async function game(browser, path, check) {
  const { ev, click, send } = browser;
  const lang = langOf(path);
  const words = JSON.parse(await readFile(new URL(`../src/locales/${lang}/ui.json`, import.meta.url), 'utf8')).game;
  const names = countryNames(lang);
  const PICK = '[data-gm-pick]', GUESS = '[data-gm-form] .btn', SHARE = '[data-gm-share]';
  const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => values[key]);
  const shows = (name) => ev(`(() => { const part = document.querySelector('[data-gm-${name}]'); return part && part.getClientRects().length ? part.innerText.trim() : null; })()`);
  const say = (name) => ev(text(`[data-gm-${name}]`));
  const focused = (name) => ev(`document.activeElement === document.querySelector('[data-gm-${name}]')`);

  /**
   * De klok staat in de hand van de proef, zodat morgen en middernacht te proberen zijn. En een
   * telefoon heeft een deelmenu; dat bestaat zonder venster niet, dus krijgt de proef een namaakmenu.
   */
  const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
    const now = Date.now;
    Date.now = () => now() + 864e5 * Number(sessionStorage.getItem('dagen') ?? 0);
    if (sessionStorage.getItem('deelmenu')) Navigator.prototype.share = async (what) => {
      if (window.dicht) throw new DOMException('dicht', 'AbortError');
      window.gedeeld = what;
    };
  })()` });
  const later = (days) => ev(`sessionStorage.setItem('dagen', ${days})`);

  await fresh(browser, path);
  await ev('sessionStorage.clear()');
  await browser.go(path);
  const today = await ev('Math.floor(Date.now() / 864e5)');

  /** Welk cijfer in welke kolom staat zegt de pagina zelf, met de links onder het spel. De waarden komen uit de bestanden. */
  const hrefs = await ev(`[...document.querySelectorAll('[data-gm-tile]')].map((tile) => tile.getAttribute('href'))`);
  const files = await Promise.all(hrefs.map((href) => json(`${href.replace(/^\/nl|\//g, '')}/index.json`)));
  const keys = hrefs.map((href) => href.replace(/^\/nl|\//g, ''));
  const [feet, units] = await ev(`['.gm-tile-foot', '.gm-tile-value span'].map((part) => [...document.querySelectorAll('[data-gm-tile] ' + part)].map((found) => found.textContent))`);
  check(hrefs.length === 6 && feet.length === 6 && feet.every((foot, i) => foot.includes(files[i].latestYear)), 'bij elk cijfer staat zijn jaar', feet.join(' | '));
  const values = files.map(({ countries, latestYear }) => new Map(countries.filter(({ year }) => year === String(latestYear)).map(({ code, total }) => [code, total])));
  const playing = [...values[0].keys()].filter((code) => values.every((figure) => figure.has(code)));
  const options = await ev(`[...document.querySelector('${PICK}').options].slice(1).map(({ value, text }) => [value, text])`);
  check(same(options.map(([code]) => code).sort(), [...playing].sort()), 'je kunt elk land kiezen dat meedoet, en geen ander');
  check(same(options.map(([, name]) => name), playing.map((code) => names[code]).sort((a, b) => a.localeCompare(b, lang))), 'de landen staan op alfabet');

  /** De spellen hieronder raden maar een paar landen, dus de rest wordt hier vergeleken. */
  const sent = await ev(`Object.fromEntries(JSON.parse(document.getElementById('gm-data').textContent).countries.map(({ code, values }) => [code, values]))`);
  for (const code of playing) check(same(sent[code], values.map((figure) => figure.get(code))), `${names[code]}: het spel rekent met de cijfers uit de databestanden`, JSON.stringify(sent[code]));

  const number = (value) => new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value);
  const hintsFor = (secret, code) => values.map((figure) => (figure.get(secret) > figure.get(code) ? 'higher' : figure.get(secret) < figure.get(code) ? 'lower' : 'same'));
  const inSentence = (code) => withArticle(names[code], { lang });
  /** Wat er getekend is, uit de stijl zelf: een pijl omhoog, een pijl omlaag of een is-teken. */
  const drawn = `((part) => { const mark = getComputedStyle(part.querySelector('.gm-icon'), '::before'); return mark.maskImage.includes('h14') ? 'same' : mark.rotate === '180deg' ? 'lower' : 'higher'; })`;
  const seen = `(selector, within = document) => [...within.querySelectorAll(selector)].filter((part) => part.getClientRects().length)`;
  /** De pogingen die er staan: het land, met per cijfer de hint en het teken. */
  const rows = `(${seen})('[data-gm-row]').map((row) => [row.querySelector('[data-gm-who]').textContent, [...row.querySelectorAll('[data-gm-mark]')].map((mark) => [mark.dataset.gm, ${drawn}(mark)])])`;
  const rowsFor = (secret, codes) => codes.map((code) => [names[code], hintsFor(secret, code).map((hint) => [hint, hint])]);
  /** Wat er over het geheime land staat: per cijfer de hint, het teken en de zin. */
  const known = `(${seen})('[data-gm-figure]').map((figure) => [figure.querySelector('dt').textContent, (${seen})('[data-gm-bound]', figure).map((bound) => [bound.dataset.gm, ${drawn}(bound), bound.innerText.replace(/\\s+/g, ' ').trim()])])`;
  const sentence = (i, hint, code) => fill(words.life[keys[i]][hint], { country: inSentence(code) });
  const amount = (i, code) => `${number(values[i].get(code))}${keys[i] === 'household-size' ? '' : ` ${units[i]}`}`;
  /** Hetzelfde, hier uitgerekend: van alle landen eronder het hoogste, van alle landen erboven het laagste. */
  const knownFor = (secret, codes) =>
    values.map((figure, i) => {
      const goal = figure.get(secret);
      const nearest = (list) => list.sort((a, b) => Math.abs(figure.get(a) - goal) - Math.abs(figure.get(b) - goal))[0];
      const equal = codes.find((code) => figure.get(code) === goal);
      const bounds = equal ? [['same', equal]] : [['higher', nearest(codes.filter((code) => figure.get(code) < goal))], ['lower', nearest(codes.filter((code) => figure.get(code) > goal))]];
      return [words.life[keys[i]].what, bounds.filter(([, code]) => code).map(([hint, code]) => [hint, hint, `${sentence(i, hint, code)} (${amount(i, code)})`])];
    });
  /** De landen die bij alle hints passen. */
  const possible = (secret, codes) => playing.filter((code) => codes.every((guess) => same(hintsFor(code, guess), hintsFor(secret, guess))));
  const howToPlay = () => ev(`(${seen})('[data-gm-steps] li').length === 3 && !(${seen})('[data-gm-hints], [data-gm-guesses]').length`);

  /** Hoe het bord eruit hoort te zien zolang er nog geraden wordt. */
  const playingOn = async (secret, codes) => {
    const found = await ev(known);
    check(same(found, knownFor(secret, codes)), `na ${codes.map((code) => names[code]).join(', ')}: de hints kloppen met de databestanden`, JSON.stringify(found));
    const left = possible(secret, codes);
    check(left.includes(secret) && !codes.some((code) => left.includes(code)), 'het geheime land blijft altijd mogelijk, een geraden land nooit', left.join(' '));
    const [no, still] = [await say('wrong'), await say('left')];
    check(no === fill(words.wrong, { country: inSentence(codes.at(-1)) }) && still === (left.length === 1 ? words.fitOne : fill(words.fit, { n: left.length })), 'er staat welk land het niet is en hoeveel er nog kunnen', `${no} ${still}`);
    check((await say('count')) === fill(words.guessOf, { n: codes.length + 1, total: 6 }), 'er staat bij de hoeveelste poging je bent', await say('count'));
    const again = await ev(`[...document.querySelector('${PICK}').options].filter((option) => option.disabled).map((option) => option.value)`);
    check(same([...again].sort(), [...codes].sort()) && (await ev(`document.querySelector('${PICK}').value === ''`)), 'een geraden land kan niet nog eens', again.join(' '));
    check(await ev(`!(${seen})('[data-gm-steps]').length`), 'de uitleg heeft plaatsgemaakt voor de hints');
  };

  /** Raadt het laatste land van de lijst, en legt alles wat er dan staat naast de bestanden. */
  const guess = async (secret, codes, how = 'muis') => {
    const code = codes.at(-1);
    if (how === 'muis') {
      await browser.choose(PICK, code);
      const pressed = await click(GUESS);
      check(pressed === 'ok', 'de knop is aanklikbaar', pressed);
    }
    const shown = await ev(rows);
    check(same(shown, rowsFor(secret, codes)), `${names[code]}: elke poging staat er met zijn zes hints`, JSON.stringify(shown.at(-1)));
    if (code !== secret && codes.length < 6) {
      await playingOn(secret, codes);
      const heard = await say('say');
      check(heard.includes(inSentence(code)) && hintsFor(secret, code).every((hint, i) => heard.includes(`${words.life[keys[i]].what} ${sentence(i, hint, code)}, ${amount(i, code)}`)), `${names[code]}: een schermlezer hoort alle zes`, heard);
    }
    check((await ev(tooWide)) <= 0, 'niets is breder dan het scherm');
  };

  /** Alles wat er na het laatste land hoort te staan, en de tekst die je deelt. */
  const finished = async (secret, codes, day) => {
    const won = codes.at(-1) === secret;
    const verdict = await shows('verdict');
    const wanted = !won ? words.lost : codes.length === 1 ? words.wonAtOnce : words.won;
    check(verdict?.includes(names[secret]) && fill(wanted, { country: '', n: codes.length }).split(/\s+/).every((word) => verdict.includes(word)), 'de uitslag noemt het land', verdict);
    check((await shows('form')) === null && (await shows('name')) === names[secret], 'het land staat op de plek van het formulier', await shows('name'));
    const hints = codes.map((code) => hintsFor(secret, code));
    const signs = await ev(`[...document.querySelectorAll('[data-gm-mark]')].filter((mark) => mark.getClientRects().length).map((mark) => [mark.dataset.gm, getComputedStyle(mark.querySelector('.gm-icon')).backgroundColor])`);
    check(same(signs.map(([hint]) => hint), hints.flat()) && new Set(signs.map(([, color]) => color)).size === new Set(hints.flat()).size, 'een teken per hint, elke soort in zijn eigen kleur', JSON.stringify(signs));
    check(await ev(`!(${seen})('[data-gm-hints], [data-gm-steps], [data-gm-intro]').length`), 'de hints en de uitleg zijn weg');
    const tiles = await ev(`[...document.querySelectorAll('[data-gm-tile]')].map((tile) => ({ text: tile.innerText.replace(/\\s+/g, ' '), value: tile.querySelector('[data-gm-tile-value]').innerText.trim(), rank: tile.querySelector('[data-gm-tile-rank]').innerText.trim() }))`);
    check(tiles.every(({ value, rank, text: whole }, i) => value === number(values[i].get(secret)) && /\d/.test(rank) && whole.includes(files[i].latestYear)), 'onder het spel staan de zes cijfers van het land, met rang en jaar', JSON.stringify(tiles));
    check(hrefs.every((href) => langOf(href) === lang) && (await Promise.all(hrefs.map((href) => fetch(`${browser.origin}${href}`)))).every((response) => response.ok), 'elk cijfer heeft een link naar zijn eigen pagina, in deze taal', hrefs.join(' '));
    const next = await shows('next');
    const left = Math.ceil((864e5 - (Date.now() % 864e5)) / 6e4);
    check([left, left + 1].some((minutes) => next === fill(minutes < 60 ? words.nextSoon : words.next, { hours: Math.floor(minutes / 60), minutes: minutes % 60 })), 'er staat hoe lang het nog duurt tot middernacht UTC', next);
    const date = new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : lang, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(day * 864e5);
    return [
      `${words.title}, ${date}: ${won ? codes.length : 'X'}/6`, '',
      ...hints.map((row) => row.map((hint) => ({ higher: '🟧', lower: '🟦', same: '🟩' })[hint]).join('')), '',
      `${SITE}${path}`,
    ].join('\n');
  };
  const silent = (shared) => !playing.some((code) => shared.includes(names[code]));
  const kept = () => ev(`${saved}.game`);

  /* een lege keuze */
  let secret = countryOn(today, playing);
  check((await howToPlay()) && (await say('count')) === fill(words.guessOf, { n: 1, total: 6 }), 'voor de eerste poging staat er hoe het werkt');
  const pressed = await click(GUESS);
  check(pressed === 'ok' && (await say('count')) === words.pickFirst && (await focused('pick')), 'zonder land komt er een melding, met de cursor bij het land', await say('count'));
  check((await kept()) === undefined, 'er is nog niets bewaard');

  /* een verloren spel */
  const wrong = playing.filter((code) => code !== secret);
  const six = Array.from({ length: 6 }, (_, i) => wrong[Math.floor((i * wrong.length) / 6)]);
  for (let n = 1; n <= 6; n++) {
    await guess(secret, six.slice(0, n));
    if (n !== 3) continue;
    /* halverwege weg en weer terug */
    await browser.go(path);
    check(same(await ev(rows), rowsFor(secret, six.slice(0, 3))), 'wie halverwege terugkomt, ziet zijn pogingen');
    await playingOn(secret, six.slice(0, 3));
  }
  await sleep(150);
  check(await focused('verdict'), 'na de laatste poging staat de cursor op de uitslag');
  const lost = await finished(secret, six, today);
  await browser.clipboard(true);
  await click(SHARE);
  const shared = await ev('navigator.clipboard.readText()');
  check(shared.replace(/\r/g, '') === lost && silent(shared), 'de gedeelde uitslag klopt en verklapt geen land', shared);
  check((await shows('status')) === words.copied, 'de pagina zegt dat het gekopieerd is', await shows('status'));
  check(same(await ev(saved), { game: { day: today, answer: secret, guesses: six } }), 'alleen het spel van vandaag is bewaard', JSON.stringify(await ev(saved)));

  /* terugkomen, met een browser die kopiëren weigert */
  await browser.clipboard(false);
  await browser.go(path);
  check(same(await ev(rows), rowsFor(secret, six)) && !(await focused('verdict')), 'na terugkomen staat het hele spel er weer');
  await finished(secret, six, today);
  await click(SHARE);
  check((await ev(`(() => { const field = document.querySelector('[data-gm-text]'); return !field.hidden && document.activeElement === field && field.value.slice(field.selectionStart, field.selectionEnd); })()`)) === lost, 'mag kopiëren niet, dan staat de tekst geselecteerd in beeld');
  await browser.clipboard(true);

  /* middernacht, met de pagina open */
  await later(1);
  await ev(`document.dispatchEvent(new Event('visibilitychange'))`);
  check((await shows('next')) === words.newDay && (await shows('verdict')) !== null, 'om middernacht blijft de uitslag staan en komt er een nieuw land bij', await shows('next'));
  const again = await click('[data-gm-new]');
  check(again === 'ok' && (await howToPlay()) && (await focused('pick')) && (await shows('verdict')) === null, 'de knop begint het nieuwe land', again);
  check((await kept()) === undefined, 'het spel van gisteren is weg');
  const before = await shows('date');
  await later(2);
  await ev(`document.dispatchEvent(new Event('visibilitychange'))`);
  check((await shows('date')) !== before, 'wie nog niets geraden heeft, krijgt om middernacht vanzelf het nieuwe land', await shows('date'));

  /* een gewonnen spel, de eerste poging alleen met het toetsenbord */
  secret = countryOn(today + 2, playing);
  const key = async (name, code) => {
    for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: name, code: name, windowsVirtualKeyCode: code, ...(name === 'Enter' && type === 'keyDown' ? { text: '\r' } : {}) });
    await sleep(80);
  };
  await ev(`document.querySelector('${PICK}').focus()`);
  await key('ArrowDown', 40);
  if ((await ev(`document.querySelector('${PICK}').value`)) === secret) await key('ArrowDown', 40);
  const typed = await ev(`document.querySelector('${PICK}').value`);
  await key('Tab', 9);
  await key('Enter', 13);
  check(playing.includes(typed) && typed !== secret, 'een land kiezen gaat met de pijltjestoetsen', typed);
  await guess(secret, [typed], 'toetsen');
  const other = playing.find((code) => ![typed, secret].includes(code));
  await guess(secret, [typed, other]);
  await guess(secret, [typed, other, secret]);
  await sleep(150);
  const won = await finished(secret, [typed, other, secret], today + 2);
  await click(SHARE);
  const wonText = await ev('navigator.clipboard.readText()');
  check(wonText.replace(/\r/g, '') === won && silent(wonText), 'de gedeelde uitslag van een gewonnen spel klopt', wonText);

  /* een dag later in één keer goed, en delen met het menu van een telefoon */
  await later(3);
  await ev(`sessionStorage.setItem('deelmenu', 1)`);
  await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await browser.go(path);
  check((await kept()) === undefined && (await howToPlay()), 'een bewaard spel van een andere dag telt niet meer');
  secret = countryOn(today + 3, playing);
  await guess(secret, [secret]);
  await sleep(150);
  const once = await finished(secret, [secret], today + 3);
  check((await say('share')) === words.shareSheet, 'op een telefoon heet de knop delen', await say('share'));
  await ev('window.dicht = true');
  await click(SHARE);
  check((await shows('status')) === null && (await shows('text')) === null, 'het deelmenu sluiten geeft geen melding');
  await ev('window.dicht = false');
  await click(SHARE);
  check((await ev('window.gedeeld?.text')) === once, 'het deelmenu krijgt dezelfde tekst', await ev('window.gedeeld?.text'));

  check(browser.errors.length === 0, 'geen fouten in de browser', browser.errors.join(' | '));
  await ev('sessionStorage.clear()');
  await send('Emulation.setTouchEmulationEnabled', { enabled: false });
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
}

/* ---------- in welk land pas jij ---------- */
async function match(browser, path, check) {
  const { ev, click, send } = browser;
  const lang = langOf(path);
  const words = JSON.parse(await readFile(new URL(`../src/locales/${lang}/ui.json`, import.meta.url), 'utf8')).match;
  const { questions, countries } = matchData(lang);
  const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => values[key]);
  const shows = (name) => ev(`(() => { const part = document.querySelector('[data-wc-${name}]'); return part && part.getClientRects().length ? part.innerText.trim() : null; })()`);
  const NOW = '[data-wc-question]:not([hidden])';
  const set = (value) => ev(`(() => { const range = document.querySelector('${NOW} input'); range.value = ${value}; range.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  const lit = () => ev(`[...document.querySelectorAll('[data-wc-map] path')].filter((path) => path.style.fill).length`);
  /** Beantwoordt alle vragen; null slaat er een over. */
  const play = async (answers) => {
    for (const [i, value] of answers.entries()) {
      check((await shows('count')).toLowerCase() === fill(words.of, { n: i + 1, total: questions.length }).toLowerCase(), `vraag ${i + 1} staat er`, await shows('count'));
      if (value !== null) await set(value);
      const clicked = await click(value === null ? `${NOW} [data-wc-skip]` : '[data-wc-next]');
      check(clicked === 'ok', `vraag ${i + 1} is te beantwoorden`, clicked);
    }
  };
  const result = async (answers, what) => {
    const sorted = rank(countries, answers).map(({ code }) => countries.find((country) => country.code === code));
    check((await shows('best')) === sorted[0].inSentence, `${what}: het goede land wint`, `${await shows('best')} in plaats van ${sorted[0].inSentence}`);
    check((await shows('far')) === fill(words.far, { country: sorted.at(-1).inSentence }), `${what}: het land dat het minst lijkt klopt`, await shows('far'));
    check((await lit()) === countries.length, `${what}: elk land dat meedoet heeft een kleur`, await lit());
    check((await ev(`document.querySelector('.wc-won')?.dataset.c`)) === sorted[0].code, `${what}: de kaart wijst het land aan`);
    return sorted;
  };

  await browser.clipboard(true);
  await fresh(browser, path);
  check((await shows('result')) === null && (await shows('compare')) === null, 'je begint zonder uitslag');
  const start = await ev(`Number(document.querySelector('${NOW} input').value)`);
  await click(`${NOW} [data-wc-step="1"]`);
  await click(`${NOW} [data-wc-step="1"]`);
  await click(`${NOW} [data-wc-step="-1"]`);
  check((await shows('number')) === String(start + questions[0].step), 'de knoppen min en plus doen het', await shows('number'));
  const track = await ev(`(() => { const range = document.querySelector('${NOW} input'); range.scrollIntoView({ block: 'center', behavior: 'instant' }); const box = range.getBoundingClientRect(); return { x: box.x + box.width * 0.9, y: box.y + box.height / 2 }; })()`);
  await browser.press(track.x, track.y);
  check(Number(await ev(`document.querySelector('${NOW} input').value`)) > start + 5, 'de schuif volgt een tik');

  /* de cijfers van een land invullen geeft dat land; afgerond op wat de schuif kan */
  const near = (code) => countries.find((country) => country.code === code).values.map((value, i) => questions[i].min + Math.round((value - questions[i].min) / questions[i].step) * questions[i].step);
  const answers = near('FI');
  for (const [i, value] of answers.entries()) {
    await set(value);
    check((await lit()) === (i >= 3 ? countries.length : 0), `na ${i} antwoorden klopt de kaart`, await lit());
    await click('[data-wc-next]');
  }
  const sorted = await result(answers, 'alles ingevuld');
  check((await ev('document.activeElement === document.querySelector("[data-wc-verdict]")')) === true, 'de uitslag krijgt de aandacht');
  check((await ev(`(() => { const { top } = document.querySelector('[data-wc-best]').getBoundingClientRect(); return top > 60 && top < innerHeight - 60; })()`)) === true, 'het land staat in beeld');
  const rows = await ev(`[...document.querySelectorAll('[data-wc-row]')].map((row) => row.innerText)`);
  check(rows.length === 6 && !/undefined|NaN|null/.test(rows.join()), 'de zes vergelijkingen hebben geen gat', rows.join(' | '));
  const profile = await ev(saved);
  check(questions.every(({ key }, i) => profile[key] === answers[i]), 'de antwoorden staan in het profiel', JSON.stringify(profile));

  for (const code of [sorted[0].code, sorted[9].code]) {
    await browser.choose('[data-wc-home]', code);
    const n = sorted.findIndex((country) => country.code === code) + 1;
    const said = await shows('rank');
    check(n === 1 ? said === words.homeBest : said.includes(sorted[n - 1].name) && said.includes(String(n)), `de plek van je eigen land klopt: ${n}`, said);
  }

  await browser.until(`!document.querySelector('[data-wc-picture]').hidden`);
  const picture = await ev(`(() => { const image = document.querySelector('[data-wc-picture]'); return [image.naturalWidth, image.naturalHeight, image.alt]; })()`);
  check(picture[0] === 1080 && picture[1] === 1350 && picture[2].includes(sorted[0].name), 'het plaatje is gemaakt', picture.join());
  await ev(`window.bewaard = null; HTMLAnchorElement.prototype.click = function () { window.bewaard = this.download; }`);
  await click('[data-wc-share]');
  check((await ev('window.bewaard')) === `humanaverage-${sorted[0].code.toLowerCase()}.png` && (await shows('status')) === words.saved, 'het plaatje is te bewaren', await ev('window.bewaard'));
  await click('[data-wc-copy]');
  const message = await ev('navigator.clipboard.readText()');
  check(message === `${fill(words.message, { country: sorted[0].inSentence, of: countries.length })} ${SITE}${path}`, 'het berichtje klopt', message);
  await browser.clipboard(false);
  await click('[data-wc-copy]');
  check((await shows('status')) === words.blocked && (await ev(`document.activeElement.value`)) === message, 'weigert de browser kopiëren, dan staat de tekst klaar');
  await browser.clipboard(true);

  /* delen met het menu van een telefoon */
  await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await ev(`navigator.canShare = () => true; navigator.share = async (what) => { window.gedeeld = [what.files[0].type, what.text]; }`);
  await click('[data-wc-share]');
  check(same(await ev('window.gedeeld'), ['image/png', message]), 'het deelmenu krijgt het plaatje en de tekst', JSON.stringify(await ev('window.gedeeld')));
  await send('Emulation.setTouchEmulationEnabled', { enabled: false });

  /* antwoorden aanpassen, vragen overslaan, en te weinig antwoorden */
  await click('[data-wc-result] [data-wc-again]');
  check((await ev(`Number(document.querySelector('${NOW} input').value)`)) === answers[0], 'je antwoorden staan er nog');
  const some = near('ES').map((value, i) => (i === 3 || i === 4 ? null : value));
  await play(some);
  await result(some, 'twee overgeslagen');
  check((await ev(`document.querySelectorAll('.wc-skipped').length`)) === 2, 'overgeslagen vragen staan er zo bij');
  await click('[data-wc-result] [data-wc-again]');
  await play([null, 3, null, null, null, 65]);
  check((await shows('few')) !== null && (await shows('result')) === null, 'met twee antwoorden komt er geen uitslag');
  await click('[data-wc-few] [data-wc-again]');
  await click('[data-wc-next]');
  await click('[data-wc-back]');
  check((await shows('count')).includes('1'), 'je kunt een vraag terug');

  await browser.go(path);
  check((await ev(`Number(document.querySelector('${NOW} input').value)`)) === some[0], 'na herladen staat je laatste antwoord klaar');
  check((await ev(tooWide)) <= 0, 'niets steekt buiten beeld', await ev(tooWide));
  check(browser.errors.length === 0, 'geen fouten in de browser', browser.errors.join(' | '));
}

/** Bij de links en de kopieerknop is één pagina per soort genoeg; ze komen uit hetzelfde onderdeel. */
const both = (...paths) => paths.flatMap((path) => [path, `/nl${path}`]);
const TESTS = {
  metrics: [metricPage, having('data-f="value"')],
  retirement: [retirementPage, having('data-legal-answer')],
  wealth: [wealthPage, having('id="wealth-form"')],
  tables: [tables, having('data-country-table')],
  rise: [rise, having('class="rs-all"')],
  maps: [maps, both('/working-hours/', '/retirement-age/', '/wealth/', '/notes/retirement-age-2027/', '/notes/pension-age-europe/')],
  links: [links, both('/', '/notes/', '/working-hours/', '/retirement-age/', '/unemployment/by-age/', '/wealth/', '/wealth/nl/', '/notes/pension-age-europe/', '/notes/eurostat-2021-series-break/')],
  game: [game, having('id="gm-data"')],
  match: [match, having('id="wc-data"')],
};

const wanted = process.argv.slice(2);
const unknown = wanted.filter((name) => !TESTS[name]);
if (unknown.length) {
  console.error(`Onbekende proef: ${unknown.join(', ')}. Kies uit ${Object.keys(TESTS).join(', ')}.`);
  process.exit(1);
}
const names = wanted.length ? wanted : Object.keys(TESTS);
for (const name of names) if (!TESTS[name][1].length) throw new Error(`Geen gebouwde pagina voor de proef ${name}. Draai eerst npm run build.`);

const totals = Object.fromEntries(names.map((name) => [name, { good: 0, bad: 0, pages: TESTS[name][1].length }]));
const failures = [];
await Promise.all(
  SCREENS.map(async (screen) => {
    const jobs = names.flatMap((name) => TESTS[name][1].map((path) => ({ name, path, run: TESTS[name][0] })));
    const browsers = await Promise.all(Array.from({ length: Math.min(WORKERS, jobs.length) }, () => openBrowser(screen)));
    const idle = [...browsers];
    await inParallel(
      jobs.map(({ name, path, run }) => async () => {
        const browser = idle.pop();
        const check = (ok, what, detail = '') => {
          totals[name][ok ? 'good' : 'bad'] += 1;
          if (!ok) failures.push(`${name} ${path} op ${screen.width}px: ${what}${detail ? ` (${String(detail).slice(0, 220)})` : ''}`);
        };
        try {
          await run(browser, path, check);
        } catch (error) {
          check(false, 'de proef liep vast', error.message);
        }
        idle.push(browser);
      }),
      browsers.length,
    );
    await Promise.all(browsers.map((browser) => browser.stop()));
  }),
);

for (const [name, { good, bad, pages: count }] of Object.entries(totals)) console.log(`  ${name.padEnd(11)} ${String(good).padStart(5)} goed  ${String(bad).padStart(3)} fout  ${count} pagina's op ${SCREENS.length} schermen`);
if (failures.length) {
  console.log(`\n${failures.length} fout(en):\n`);
  for (const failure of failures) console.log(`  - ${failure}`);
  process.exit(1);
}
console.log('\nAlles in orde.');
