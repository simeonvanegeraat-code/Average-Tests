/**
 * De poort op het land van de dag (/game/).
 *
 *   npm run game:validate
 *
 * Draait mee met `npm run metrics`, want na een verversing kan een land erbij komen of wegvallen.
 * Leest alleen bestanden die in de repo staan, dus `data/raw/` is niet nodig.
 *
 *   1. de landen die meedoen zijn precies de landen met een cijfer voor het laatste jaar in alle
 *      zes, hier opnieuw geteld uit data/<metriek>/index.json;
 *   2. het zijn er genoeg om een land 20 dagen weg te laten blijven;
 *   3. elk land heeft in elke taal een naam, en zes cijfers die gelijk zijn aan die in de bestanden;
 *   4. geen twee landen hebben zes gelijke cijfers, want dan is er geen verschil om op te raden, en
 *      het eerste cijfer is dat waarin het land het meest opvalt;
 *   5. koud, warm en heet kloppen voor elk tweetal landen: de afstand wordt hier op een andere manier
 *      nagemeten, en de schaal van de kaart volgt uit twee bekende punten;
 *   6. wat er na een gok overblijft bevat altijd het geheime land, en nooit een geraden land;
 *   7. het spel is niet te makkelijk en niet te moeilijk: de kans voor wie alleen gokt uit wat er nog
 *      aan staat, precies uitgerekend;
 *   8. de dagen op rij tellen goed;
 *   9. elke dag van het komende jaar heeft een land dat meedoet, geen land komt binnen 20 dagen
 *      terug, en elk land komt een keer aan de beurt.
 */
import { readFile } from 'node:fs/promises';
import { PLAYING, gameData, nearby } from '../src/lib/game-data.js';
import { FIRST_DAY, GUESSES, REST, clueOrder, countryOn, dateOf, dayOf, heat, nextStreak, possible, runningStreak } from '../src/lib/game.js';
import { HOT, KM, WARM, kilometres, outline } from '../src/lib/game-map.js';
import { LOCALES } from '../src/lib/locales.js';

const YEAR = 366;
const faults = [];
const fault = (ok, what) => ok || faults.push(what);
const list = (items) => [...items].sort().join(' ');

/** De cijfers uit de bestanden zelf, in de volgorde van de kolommen. */
const { figures } = gameData();
const files = await Promise.all(
  figures.map(async ({ path }) => JSON.parse(await readFile(new URL(`../data${path}index.json`, import.meta.url), 'utf8'))),
);
const figureOf = files.map(({ countries, latestYear }) => new Map(countries.filter(({ year, total }) => year === String(latestYear) && Number.isFinite(total)).map(({ code, total }) => [code, total])));
const counted = [...figureOf[0].keys()].filter((code) => figureOf.every((figure) => figure.has(code)));

fault(figures.length === 6 && new Set(figures.map(({ path }) => path)).size === 6, `er zijn ${figures.length} cijfers in plaats van zes verschillende`);
fault(list(counted) === list(PLAYING), `de landen die meedoen kloppen niet met de bestanden: ${list(PLAYING)} in plaats van ${list(counted)}`);
fault(PLAYING.length > REST, `${PLAYING.length} landen is te weinig om een land ${REST} dagen weg te laten blijven. Welk cijfer mist er landen? ${figures.map(({ key }, i) => `${key}: ${figureOf[i].size}`).join(', ')}`);

for (const lang of LOCALES) {
  const { countries, figures: localised } = gameData(lang);
  fault(list(countries.map(({ code }) => code)) === list(counted), `${lang}: niet elk land staat in de lijst`);
  localised.forEach(({ key, year, label, meaning, unit, source }, i) => {
    fault(String(year) === String(files[i].latestYear), `${lang}, ${key}: het jaar is ${year}, in het bestand ${files[i].latestYear}`);
    fault(label && meaning && unit && source, `${lang}, ${key}: naam, uitleg, eenheid of bron ontbreekt`);
  });
  for (const { code, name, inSentence, values } of countries) {
    fault(name && name !== code && inSentence?.includes(name), `${lang}, ${code}: geen naam`);
    fault(values.length === 6 && values.every((value, i) => value === figureOf[i].get(code)), `${lang}, ${code}: de cijfers wijken af van de bestanden`);
  }
}

const shownAs = (code) => figures.map(({ decimals }, i) => figureOf[i].get(code).toFixed(decimals)).join(' ');
counted.forEach((a, i) => {
  for (const b of counted.slice(i + 1)) fault(shownAs(a) !== shownAs(b), `${a} en ${b} hebben dezelfde zes cijfers`);
});

/** Waarin een land het meest opvalt, hier met plaatsen in een gesorteerde rij in plaats van met tellen. */
const middle = (counted.length - 1) / 2;
for (const code of counted) {
  const out = figureOf.map((figure) => {
    const row = counted.map((other) => figure.get(other)).sort((x, y) => x - y);
    return Math.abs((row.indexOf(figure.get(code)) + row.lastIndexOf(figure.get(code))) / 2 - middle);
  });
  const order = clueOrder(figureOf.map((figure) => Object.fromEntries(counted.map((other) => [other, figure.get(other)]))), code);
  fault(list(order) === '0 1 2 3 4 5' && order.every((i, n) => !n || out[order[n - 1]] >= out[i]), `${code}: de cijfers komen in de volgorde ${order}, met afstanden ${out}`);
}

/** De schaal: twee uiterste punten, geprojecteerd zoals in build-geo.mjs, tegenover hun plek op de kaart. */
const project = (lon, lat) => {
  const [l, f, f0] = [lon - 10, lat, 52].map((degrees) => (degrees * Math.PI) / 180);
  const k = Math.sqrt(2 / (1 + Math.sin(f0) * Math.sin(f) + Math.cos(f0) * Math.cos(f) * Math.cos(l)));
  return k * Math.cos(f) * Math.sin(l) * 6371;
};
const west = Math.min(...outline('PT').flat().map(([x]) => x));
const east = Math.max(...outline('CY').flat().map(([x]) => x));
/** Cabo da Roca, en de oostpunt van Cyprus. */
const scale = (project(34.59, 35.69) - project(-9.5, 38.78)) / (east - west);
fault(Math.abs(scale / KM - 1) < 0.01, `een stap op de kaart is ${scale.toFixed(3)} kilometer, in game-map.js staat ${KM}`);

/** De grens als punten met hooguit één stap ertussen. De kortste afstand tussen twee punten is dan op een halve stap na de afstand. */
const dots = new Map(counted.map((code) => [code, outline(code).flatMap((piece) => piece.flatMap(([x, y], i) => {
  const [nx, ny] = piece[(i + 1) % piece.length];
  const parts = Math.ceil(Math.hypot(nx - x, ny - y)) || 1;
  return Array.from({ length: parts }, (_, k) => [x + ((nx - x) * k) / parts, y + ((ny - y) * k) / parts]);
}))]));
const edges = new Map([...dots].map(([code, points]) => {
  const [xs, ys] = [0, 1].map((axis) => points.map((point) => point[axis]));
  return [code, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]];
}));
const near = nearby();
let pairs = 0;
counted.forEach((a, i) => {
  fault(heat(near, a, a) === 'found', `${a}: het goede land is niet gevonden`);
  for (const b of counted.slice(i + 1)) {
    /** Eerst grof, met elk twintigste punt; daarna valt bijna alles af wat ver weg ligt. */
    const rough = [a, b].map((code) => dots.get(code).filter((_, n) => n % 20 === 0));
    let least = Math.min(...rough[0].map(([x, y]) => Math.min(...rough[1].map(([p, q]) => (x - p) ** 2 + (y - q) ** 2)))) + 1e-9;
    /** Een punt dat verder van het vak om het andere land ligt dan het beste tot nu toe, kan niet winnen. */
    const within = (code, other) => {
      const [left, top, right, bottom] = edges.get(other);
      return dots.get(code).filter(([x, y]) => Math.max(left - x, 0, x - right) ** 2 + Math.max(top - y, 0, y - bottom) ** 2 <= least);
    };
    const [ours, theirs] = [within(a, b), within(b, a).sort(([x], [p]) => x - p)];
    for (const [x, y] of ours) {
      for (const [p, q] of theirs) {
        if (p - x > 0 && (p - x) ** 2 > least) break;
        least = Math.min(least, (x - p) ** 2 + (y - q) ** 2);
      }
    }
    const far = Math.sqrt(least) * KM;
    const said = kilometres(a, b);
    fault(far - said > -0.01 && far - said < KM, `${a} en ${b}: ${said.toFixed(0)} kilometer, nagemeten ${far.toFixed(0)}`);
    const level = said <= HOT ? 'hot' : said <= WARM ? 'warm' : 'cold';
    fault(heat(near, a, b) === level && heat(near, b, a) === level, `${a} en ${b} (${said.toFixed(0)} kilometer): ${heat(near, a, b)} en ${heat(near, b, a)} in plaats van ${level}`);
    pairs += 1;
  }
});

/**
 * De kans dat iemand het land vindt die elke keer blind kiest uit wat er nog aan staat. Kent hij de
 * cijfers een beetje, dan is het meer. Onder de helft voelt het als pech, boven de 85 procent als cadeau.
 */
const chance = (secret, guesses) => {
  const choices = possible(near, secret, guesses);
  fault(choices.includes(secret) && !guesses.some((code) => choices.includes(code)), `${secret} na ${guesses}: over blijft ${choices}`);
  if (guesses.length === GUESSES - 1) return 1 / choices.length;
  return choices.reduce((sum, code) => sum + (code === secret ? 1 : chance(secret, [...guesses, code])), 0) / choices.length;
};
const odds = counted.map((secret) => chance(secret, []));
const blind = odds.reduce((sum, one) => sum + one, 0) / odds.length;
fault(blind > 0.5 && blind < 0.85, `wie alleen gokt vindt het land in ${(100 * blind).toFixed(0)} van de 100 spellen; dat hoort tussen 50 en 85 te liggen`);

const streaks = [
  [undefined, 5, true, 1], [{ day: 4, days: 2 }, 5, true, 3], [{ day: 5, days: 3 }, 5, true, 3], [{ day: 3, days: 9 }, 5, true, 1],
  [{ day: 4, days: 2 }, 5, false, 0], [{ day: 4, days: 0 }, 5, true, 1], [{ day: 4, days: 'x' }, 5, true, 1],
];
for (const [saved, day, won, days] of streaks) fault(nextStreak(saved, day, won).days === days, `dagen op rij: ${JSON.stringify(saved)} op dag ${day} geeft ${nextStreak(saved, day, won).days} in plaats van ${days}`);
fault(runningStreak({ day: 4, days: 2 }, 5) === 2 && runningStreak({ day: 3, days: 2 }, 5) === 0 && runningStreak(undefined, 5) === 0, 'een rij die gisteren nog liep telt, een oudere niet');

/** Vanaf een paar weken terug, zodat ook de eerste dagen van het jaar een verleden hebben. */
const today = Math.max(dayOf(), FIRST_DAY);
const last = new Map();
const turns = new Map(counted.map((code) => [code, 0]));
let shortest = Infinity;
for (let day = Math.max(FIRST_DAY, today - REST); day < today + YEAR; day++) {
  const code = countryOn(day, PLAYING);
  const date = dateOf(day).toISOString().slice(0, 10);
  fault(counted.includes(code), `${date}: ${code} doet niet mee`);
  fault(code === countryOn(day, [...PLAYING].reverse()), `${date}: het land hangt af van de volgorde van de lijst`);
  const gap = day - (last.get(code) ?? -Infinity);
  fault(gap > REST, `${date}: ${code} komt na ${gap} dagen al terug`);
  if (gap < shortest) shortest = gap;
  last.set(code, day);
  if (day >= today) turns.set(code, (turns.get(code) ?? 0) + 1);
}
const often = [...turns.values()];
fault(Math.min(...often) > 0, `komt een heel jaar niet aan de beurt: ${[...turns].filter(([, n]) => !n).map(([code]) => code).join(' ')}`);

if (faults.length) {
  console.error(`Land van de dag: ${faults.length} fout(en)\n${faults.slice(0, 25).map((line) => `  - ${line}`).join('\n')}${faults.length > 25 ? `\n  en nog ${faults.length - 25}` : ''}`);
  process.exit(1);
}
console.log(
  `Land van de dag in orde: ${PLAYING.length} landen, ${GUESSES} kansen, ${pairs} afstanden nagemeten. Wie alleen gokt wint ${(100 * blind).toFixed(0)} van de 100 keer.\n` +
    `${YEAR} dagen vanaf ${dateOf(today).toISOString().slice(0, 10)}: elke dag een geldig land, nooit binnen ${REST} dagen terug (kortst: ${shortest}), elk land ${Math.min(...often)} tot ${Math.max(...often)} keer.`,
);
