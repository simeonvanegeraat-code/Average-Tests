/**
 * De Engelse zinnen bij de verhoging van de pensioenleeftijd in één jaar
 * (/notes/retirement-age-2027/): de grafiek in het artikel en de tekst op de kaart.
 *
 * `facts` is de uitkomst van legalRise(). Er staat hier geen leeftijd en geen landnaam met de hand.
 */
import { monthName } from '../../../lib/period.js';
import copy from './legal-age.js';

const { list, short } = copy;
const month = (n) => monthName(n, { locale: 'en' });
const names = (rows) => list(rows.map((row) => row.name));
const months = (n) => `${n} ${n === 1 ? 'month' : 'months'}`;
const upper = (text) => text.charAt(0).toUpperCase() + text.slice(1);

export default {
  months,
  who: { men: 'men', women: 'women' },

  /**
   * Vanaf wanneer, en voor wie. Oostenrijk is het enige land waar de groep halverwege een jaar
   * begint; zijn tabel loopt daar van 1 juli tot en met 31 december.
   */
  when: ({ month: from, born, steps }) => {
    if (steps) return `${steps.map((step, i) => `${i ? step.size : upper(months(step.size))} in ${month(step.month)}`).join(', ')}.`;
    if (!born) return 'From 1 January.';
    return `For people born in ${born[1] === 7 ? 'the second half of ' : ''}${born[0]}, from ${month(from)}.`;
  },

  chart: {
    title: (facts) => `Months added to the legal retirement age in ${facts.year}`,
    key: 'Each block is one month.',
    to: 'to',
    source: 'Source:',
    note: (facts) =>
      `The age for ${facts.before} is that of the last people to reach it before ${facts.year}. In ${names(facts.rising.filter((row) => row.rise.childless))} ` +
      `it is the age for men and for women without children; raising children can lower it for women.`,
    all: (facts) => `All ${facts.of} countries, ${facts.before} and ${facts.year}`,
    allNote: 'Two ages: men / women. The same age twice: no rise found.',
    csv: 'Download with link and legal text (CSV)',
  },

  map: {
    caption: (facts) => `Where the legal retirement age goes up in ${facts.year}`,
    figure: (facts) => ({ text: String(facts.count), unit: `of ${facts.of} countries`, caption: `Legal retirement age, ${facts.year}` }),
    source: (facts) => `European Commission (MISSOC, CC BY 4.0) and the laws and pension authorities of ${facts.count} countries`,
    legend: 'Months added',
    still: 'no rise found',
    outside: 'not in these tables',
    head: (facts) => ({ from: String(facts.before), to: String(facts.year) }),
    rest: (facts) => `No rise found for ${facts.year}`,
    alt: (facts) =>
      `Map of Europe: the legal retirement age goes up in ${facts.count} of ${facts.of} countries in ${facts.year}. ` +
      `${facts.groups.map(({ step, lines }) => `By ${months(step)} in ${list([...new Set(lines.map((line) => line.name))])}`).join('. ')}.`,
  },

  /** De kolom op /retirement-age/: "66y 6m", "62 (women)", "64y 10m / 62y 8m". */
  cell: (lines) => (lines.length === 2 ? lines.map((line) => short(line.to)).join(' / ') : `${short(lines[0].to)}${lines[0].who === 'women' ? ' (women)' : ''}`),

  /** Alle landen in één zin, de grootste stap eerst. Een land met twee stappen zegt erbij voor wie. */
  sentence: (facts) =>
    facts.groups
      .map(({ step, lines }) => `by ${step === 12 ? 'a whole year' : months(step)} in ${list(lines.map(({ name, code, who }) => (facts.row(code).lines.length > 1 ? `${name} (${who})` : name)))}`)
      .join('; '),

  /** Voor de tabel met alle landen: "65", of "65 / 60" als mannen en vrouwen verschillen. */
  pair: (men, women) => (short(men) === short(women) ? short(men) : `${short(men)} / ${short(women)}`),
};
