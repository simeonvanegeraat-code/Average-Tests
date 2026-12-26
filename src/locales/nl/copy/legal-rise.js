/**
 * De Nederlandse zinnen bij de verhoging van de pensioenleeftijd in één jaar
 * (/nl/notes/retirement-age-2027/). Zelfde sleutels als het Engelse bestand.
 */
import { monthName } from '../../../lib/period.js';
import copy from './legal-age.js';

const { list, short } = copy;
const month = (n) => monthName(n, { locale: 'nl' });
const names = (rows) => list(rows.map((row) => row.name));
const months = (n) => `${n} ${n === 1 ? 'maand' : 'maanden'}`;

export default {
  months,
  who: { men: 'mannen', women: 'vrouwen' },

  /** Vanaf wanneer, en voor wie. Over de tweede helft van een jaar: zie het Engelse bestand. */
  when: ({ month: from, born, steps }) => {
    if (steps) return `${steps.map((step, i) => `${i ? step.size : months(step.size)} in ${month(step.month)}`).join(', ')}.`;
    if (!born) return 'Vanaf 1 januari.';
    return `Voor wie in ${born[1] === 7 ? 'de tweede helft van ' : ''}${born[0]} geboren is, vanaf ${month(from)}.`;
  },

  chart: {
    title: (facts) => `Zoveel maanden komen er in ${facts.year} bij de wettelijke pensioenleeftijd`,
    key: 'Elk blokje is een maand.',
    to: 'naar',
    source: 'Bron:',
    note: (facts) =>
      `De leeftijd van ${facts.before} is die van de laatsten die hem vóór ${facts.year} bereiken. In ${names(facts.rising.filter((row) => row.rise.childless))} ` +
      `is het de leeftijd voor mannen en voor vrouwen zonder kinderen; voor vrouwen die kinderen opvoedden kan hij lager zijn.`,
    all: (facts) => `Alle ${facts.of} landen, ${facts.before} en ${facts.year}`,
    allNote: 'Twee leeftijden: mannen / vrouwen. Twee keer dezelfde leeftijd: geen verhoging gevonden.',
    csv: 'Download met link en wettekst (CSV, Engels)',
  },

  map: {
    caption: (facts) => `Waar de wettelijke pensioenleeftijd in ${facts.year} omhooggaat`,
    figure: (facts) => ({ text: String(facts.count), unit: `van de ${facts.of} landen`, caption: `Wettelijke pensioenleeftijd, ${facts.year}` }),
    source: (facts) => `Europese Commissie (MISSOC, CC BY 4.0) en de wetten en pensioeninstituten van ${facts.count} landen`,
    legend: 'Maanden erbij',
    still: 'geen verhoging gevonden',
    outside: 'niet in deze tabellen',
    head: (facts) => ({ from: String(facts.before), to: String(facts.year) }),
    rest: (facts) => `Geen verhoging gevonden voor ${facts.year}`,
    alt: (facts) =>
      `Kaart van Europa: de wettelijke pensioenleeftijd gaat in ${facts.year} omhoog in ${facts.count} van de ${facts.of} landen. ` +
      `${facts.groups.map(({ step, lines }) => `Met ${months(step)} in ${list([...new Set(lines.map((line) => line.name))])}`).join('. ')}.`,
  },

  /** De kolom op /nl/retirement-age/: "66 j 6 mnd", "62 (vrouwen)", "64 j 10 mnd / 62 j 8 mnd". */
  cell: (lines) => (lines.length === 2 ? lines.map((line) => short(line.to)).join(' / ') : `${short(lines[0].to)}${lines[0].who === 'women' ? ' (vrouwen)' : ''}`),

  /** Alle landen in één zin, de grootste stap eerst. Een land met twee stappen zegt erbij voor wie. */
  sentence: (facts) =>
    facts.groups
      .map(({ step, lines }) => `met ${step === 12 ? 'een heel jaar' : months(step)} in ${list(lines.map(({ name, code, who }) => (facts.row(code).lines.length > 1 ? `${name} (${who === 'women' ? 'vrouwen' : 'mannen'})` : name)))}`)
      .join('; '),

  /** Voor de tabel met alle landen: "65", of "65 / 60" als mannen en vrouwen verschillen. */
  pair: (men, women) => (short(men) === short(women) ? short(men) : `${short(men)} / ${short(women)}`),
};
