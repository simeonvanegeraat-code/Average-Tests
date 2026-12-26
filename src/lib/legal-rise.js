/**
 * Waar de wettelijke pensioenleeftijd in een komend jaar omhooggaat: het rekenwerk achter
 * /notes/retirement-age-2027/ en zijn kaart (26 december 2026).
 *
 * De tabellen van de Commissie beschrijven de regels op 1 januari 2026 en noemen de leeftijd van
 * 2027 maar voor een deel van de landen. Daarom is die per land gelezen in de wet of bij het
 * pensioeninstituut, met de letterlijke tekst erbij: `data/legal-retirement-age/2027.json`.
 *
 * WAT "OMHOOG" BETEKENT
 *
 * De leeftijd van de laatste mensen die hem in dat jaar bereiken, tegen die van de laatsten
 * daarvoor. Zo zijn twee soorten regels te vergelijken: landen die elk kalenderjaar een leeftijd
 * vaststellen (Portugal), en landen die hem aan het geboortejaar hangen (Duitsland). Bij die tweede
 * soort zegt `when.month` wanneer de eersten de nieuwe leeftijd bereiken, en dat is vaak pas in de
 * zomer: wie in januari 1961 geboren is, wordt in juli 2027 66 jaar en 6 maanden.
 *
 * Zuivere functies zonder data, zoals legal-age.js.
 */
import { WHO, fromMonths, months } from './legal-age.js';

/** Het jaar en de maand waarin iemand die in `[jaar, maand]` geboren is deze leeftijd bereikt. */
export function reachedIn([year, month], age) {
  const at = year * 12 + month - 1 + months(age);
  return [Math.floor(at / 12), (at % 12) + 1];
}

/** Een verhoging in stukken binnen hetzelfde jaar (Roemenië), of null. */
function stepsOf({ steps }, from) {
  if (!steps) return null;
  return steps.map((step, i) => ({ month: step.month, size: months(step.women) - months(i ? steps[i - 1].women : from) }));
}

/** De verhogingen van één land: één regel als mannen en vrouwen gelijk opgaan, anders een per groep. */
function linesOf(row, year) {
  const { rise } = row;
  if (!rise) return [];
  const sides = WHO.filter((who) => rise[who]);
  const same = sides.length === 2 && months(row.men) === months(row.women) && months(rise.men) === months(rise.women);

  return (same ? ['both'] : sides).map((who) => {
    const [from, to] = who === 'both' ? [row.men, rise.men] : [row[who], rise[who]];
    const read = rise.read.find((item) => item.who === who || item.who === 'both');
    if (!read) throw new Error(`legalRise: ${row.code} ${who} heeft geen gelezen tekst.`);
    const [reachedYear, month] = rise.born ? reachedIn(rise.born, to) : [year, 1];
    if (reachedYear !== year) throw new Error(`legalRise: ${row.code} bereikt ${to} pas in ${reachedYear}.`);
    return {
      code: row.code,
      name: row.name,
      who,
      from,
      to,
      step: months(to) - months(from),
      when: { month, born: rise.born ?? null, steps: stepsOf(rise, from) },
      source: { ...rise.source, url: read.url },
    };
  });
}

/**
 * Bij een leeftijd die aan het geboortejaar hangt: de maand waarin de laatsten van de vorige groep
 * de oude leeftijd bereiken. Die groep is een maand voor de nieuwe geboren.
 */
function lastBefore({ rise, men, women }) {
  const [year, month] = rise.born;
  const [y, m] = reachedIn(month === 1 ? [year - 1, 12] : [year, month - 1], rise.men ? men : women);
  return { year: y, month: m };
}

function top(rows, age) {
  const value = Math.max(...rows.map((row) => months(age(row))));
  return { age: fromMonths(value), rows: rows.filter((row) => months(age(row)) === value) };
}

export function legalRise(data) {
  const byName = (a, b) => a.name.localeCompare(b.name);
  const rows = data.countries
    .map((row) => {
      const lines = linesOf(row, data.year);
      return { ...row, lines, step: Math.max(0, ...lines.map((line) => line.step)) };
    })
    .sort(byName);
  const rising = rows.filter((row) => row.lines.length > 0);
  const lines = rising.flatMap((row) => row.lines);
  if (lines.some((line) => !(line.step > 0))) throw new Error('legalRise: een verhoging die niet omhooggaat.');

  const sizes = [...new Set(lines.map((line) => line.step))].sort((a, b) => b - a);
  /** Per land de maand waarin de eersten de nieuwe leeftijd bereiken. */
  const monthsUsed = [...new Set(rising.map((row) => row.lines[0].when.month))].sort((a, b) => a - b);

  return {
    year: data.year,
    before: data.year - 1,
    readOn: data.readOn,
    asOf: data.base.asOf,
    of: rows.length,
    count: rising.length,
    rows,
    rising,
    lines,
    still: rows.filter((row) => row.lines.length === 0),
    /** Van groot naar klein, zoals de grafiek ze laat zien. */
    groups: sizes.map((step) => ({ step, lines: lines.filter((line) => line.step === step).sort(byName) })),
    everyone: rising.filter((row) => row.rise.men && row.rise.women),
    womenOnly: rising.filter((row) => !row.rise.men).sort((a, b) => a.rise.equal - b.rise.equal),
    byMonth: monthsUsed.map((month) => ({ month, rows: rising.filter((row) => row.lines[0].when.month === month) })),
    /** Aan het geboortejaar gebonden. `last` is de maand waarin de vorige groep zijn laatste heeft. */
    byBirth: rising.filter((row) => row.rise.born).map((row) => ({ ...row, last: lastBefore(row) })),
    top: { before: top(rows, (row) => row.men), after: top(rows, (row) => row.rise?.men ?? row.men) },
    uk: data.uk,
    row: (code) => rows.find((row) => row.code === code),
  };
}
