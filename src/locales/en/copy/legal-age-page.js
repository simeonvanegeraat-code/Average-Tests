/**
 * De Engelse zinnen van /retirement-age/ die alleen de server nodig heeft: de vragen, en hoe een
 * leeftijd van de OECD in een zin staat.
 *
 * Los van legal-age.js, want dat bestand gaat mee naar de browser. In `questions` komt `f` uit
 * legalAgeFacts(), geeft `row` een land op code en is `later` de uitkomst van de OECD voor wie
 * nu begint te werken. Klopt een vraag niet meer bij de cijfers (`needs`), dan valt hij weg; dat
 * regelt retirementAgePage(). Geen antwoord bevat een cijfer van de Commissie én een van de OECD.
 */
import { grammarOf } from '../../../lib/grammar.js';
import { monthName } from '../../../lib/period.js';
import copy from './legal-age.js';
import riseCopy from './legal-rise.js';

const g = grammarOf('en');
const W = (name) => g.withArticle(name);
const Cap = (name) => g.withArticle(name, { capitalise: true });
const { age, target, list, upper, short } = copy;
const names = (rows) => list(rows.map((row) => row.name));
const month = (n) => monthName(n, { locale: 'en' });

/** "65" als mannen en vrouwen gelijk zijn, anders "65 for men and 63.5 for women". */
const pair = (p, show) => (p.men === p.women ? show(p.men) : `${show(p.men)} for men and ${show(p.women)} for women`);

/** Waar een uiterste valt, en voor wie: "in Denmark and Iceland", "for women in Türkiye". */
const where = (hits) => {
  const group = (who, prefix) => {
    const found = hits.filter((hit) => hit.who === who).map((hit) => hit.country.name);
    return found.length ? `${prefix} ${list(found)}` : null;
  };
  return [group('both', 'in'), group('women', 'for women in'), group('men', 'for men in')].filter(Boolean).join(' and ');
};

const questions = (f, row, later, ahead) => {
  const [nl, de, fr, dk] = ['NL', 'DE', 'FR', 'DK'].map(row);
  const flexible = f.high.men.rows
    .filter((r) => r.flexible)
    .map((r) => (r.flexible.kind === 'none' ? `In ${W(r.name)} it is not a fixed age: a pension can start from ${age(r.flexible.from)} under conditions.` : `In ${W(r.name)} it is a target, not an obligation.`));
  const [widest] = f.womenEarlier;
  const rise = (r) => (r.next ? `${W(r.name)} to ${target(r.next)}` : null);
  const rises = [nl, de, fr].map(rise).filter(Boolean);
  return [
    {
      q: 'What is the retirement age in Europe?',
      a: `There is no single European age: each country sets its own. In ${f.year} the most common legal age is ${age(f.common.age)}, which ${f.common.men} of the ${f.of} countries have for men and ${f.common.both} for men and women alike. For men it runs from ${age(f.low.men.age)} in ${names(f.low.men.rows)} to ${age(f.high.men.age)} in ${names(f.high.men.rows)}.`,
    },
    {
      q: 'Which European country has the lowest retirement age?',
      a: `For women ${names(f.low.women.rows)}, at ${age(f.low.women.age)}. For men ${names(f.low.men.rows)}, at ${age(f.low.men.age)}, and that age depends on the year of birth: it goes up to ${target(fr.next)}.`,
      needs: f.low.men.rows.length === 1 && f.low.men.rows[0].code === 'FR' && Boolean(fr.next),
    },
    {
      q: 'Which European country has the highest retirement age?',
      a: `${upper(names(f.high.men.rows))} share the highest age, ${age(f.high.men.age)}. ${flexible.join(' ')}`.trim(),
      needs: f.high.men.rows.length > 1,
    },
    {
      q: 'Is the retirement age going up in Europe?',
      a: `Yes. In ${f.stepCount} of the ${f.of} countries a rise is already part of the rules, and in ${f.linked.length} the age follows life expectancy or will do so. ${dk.next ? `${Cap(dk.name)} goes to ${target(dk.next)}.` : ''}`.trim(),
    },
    {
      q: `Where does the retirement age go up in ${ahead?.year}?`,
      a: ahead && `In ${ahead.count} of the ${ahead.of} countries, according to their own laws and pension authorities: ${riseCopy.sentence(ahead)}. In ${names(ahead.womenOnly)} it rises only for women.`,
      needs: Boolean(ahead),
    },
    {
      q: 'Do women retire earlier than men?',
      a: `By law in ${f.womenEarlier.length} of the ${f.of} countries: ${names(f.womenEarlier)}. The widest gap is in ${W(widest.name)}, where it is ${age(widest.women)} for women and ${age(widest.men)} for men. In ${f.closing.length} of the ${f.womenEarlier.length} the age for women is on its way to that of men.`,
    },
    {
      q: 'What is the retirement age in the Netherlands, Germany and France?',
      a: `In ${f.year} it is ${age(nl.men)} in the Netherlands, ${age(de.men)} in Germany for people born in ${de.born?.from}, and ${age(fr.men)} in France for people born between ${fr.born?.from} and ${month(fr.born?.toMonth)} ${fr.born?.to}. It is going up in ${rises.length === 3 ? 'all three' : `${rises.length} of them`}: ${new Intl.ListFormat('en-GB').format(rises)}.`,
      needs: Boolean(de.born?.from && fr.born?.toMonth) && rises.length > 0,
    },
    {
      q: 'What will the retirement age be for people who start work now?',
      a: `The OECD worked that out for ${later.of} countries, under the law of ${later.year}. Someone who started work at 22 that year gets a full pension later than people who retired that year in ${later.up.men} of those countries for men, and in ${later.up.women} for women. The highest age is ${later.show(later.highest.value)}, ${where(later.highest.hits)}. These ages assume that the links to life expectancy in the law are applied.`,
    },
  ];
};

/** Het menu en de voordeur: de leeftijd die het vaakst voorkomt, en de laagste en hoogste van allemaal. */
const card = {
  unit: 'most common',
  end: ({ age: value, rows, women }) => `${rows.length === 1 ? `${rows[0].name} ${short(value)}` : `${short(value)} in ${rows.length} countries`}${women ? ' (women)' : ''}`,
  /** Op de voordeur, zonder land: wat de 65 is, en hoe ver de landen uiteenlopen. */
  europe: (f) => `the most common age, from ${short(f.lowest.age)} ${f.lowest.women ? 'for women ' : ''}in ${names(f.lowest.rows)} to ${short(f.high.men.age)}`,
  /** Op de voordeur, met een land. */
  country: ({ men, women, next }) => `${age(men) === age(women) ? 'for men and women' : 'men / women'}${next ? `, going up to ${short(next.age)}` : ''}`,
};

/** De tekst op en bij de kaartafbeelding die niet uit copy/map-image.js kan komen. */
const map = {
  unit: 'the most common age',
  caption: (f) => `${f.of} countries · ${f.year}`,
  alt: (f) =>
    `Map: the legal retirement age in Europe in ${f.year}, for men and women. For men it runs from ${age(f.low.men.age)} in ${names(f.low.men.rows)} ` +
    `to ${age(f.high.men.age)} in ${names(f.high.men.rows)}. All ${f.of} countries with their figure.`,
};

export default { questions, pair, where, card, map };
