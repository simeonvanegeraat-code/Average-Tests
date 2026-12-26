/**
 * De Engelse zinnen over de wettelijke pensioenleeftijd (/retirement-age/).
 *
 * `src/lib/legal-age.js` rekent, dit bestand verwoordt. Elke zin over een land is een sjabloon op
 * de velden uit scripts/legal-ages.mjs, en die dragen allemaal een citaat uit de bron. Zo staat er
 * over Spanje niets wat MISSOC niet over Spanje zegt.
 *
 * "In 2026" en nooit "now" of "today": de cijfers hebben een peildatum, en die loopt achter
 * zodra het jaar omslaat.
 *
 * Draait ook in de browser (het antwoord op "hoe lang nog"), dus klein houden.
 */
import { grammarOf } from '../../../lib/grammar.js';
import { monthName } from '../../../lib/period.js';

const g = grammarOf('en');
const W = (name) => g.withArticle(name);
const Cap = (name) => g.withArticle(name, { capitalise: true });
const upper = (text) => text.charAt(0).toUpperCase() + text.slice(1);
/** 'en-GB' en niet 'en': zonder komma voor "and", zoals overal op de site. */
const list = (names) => new Intl.ListFormat('en-GB').format(names.map(W));
const names = (rows) => list(rows.map((row) => row.name));
const month = (n) => monthName(n, { locale: 'en' });
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Een leeftijd in een zin: "67", "66 years and 4 months". */
const age = ([years, extra]) => (extra ? `${years} years and ${count(extra, 'month')}` : String(years));
/** Een duur: "15 years", "38 years and 3 months". */
const span = ([years, extra]) => (extra ? `${count(years, 'year')} and ${count(extra, 'month')}` : count(years, 'year'));
/** In een tabel en op een knop: "66y 4m". */
const short = ([years, extra]) => (extra ? `${years}y\u00a0${extra}m` : String(years));

/** De stap die al vastligt, als bepaling: "69 by 2035". */
const target = (next) => {
  if (next.year) return `${age(next.age)} by ${next.year}`;
  if (next.born) return `${age(next.age)} for people born in ${next.born} or later`;
  if (next.bornAfter) return `${age(next.age)} for people born after ${next.bornAfter}`;
  return `${age(next.age)}, step by step`;
};
const byBirth = (next) => Boolean(next.born || next.bornAfter);
const forWhom = (next) => (next.who === 'women' ? 'For women it' : 'It');

/** Voor wie de leeftijd van dit jaar geldt. */
const cohort = (born) => {
  if (born.childless) return `The age depends on your year of birth and on children. This one is for people without children born in ${month(born.month)} ${born.from}.`;
  if (born.after) return `This is the age for people born between the end of ${born.after} and the end of ${born.to}.`;
  if (born.toMonth) return `This is the age for people born between ${born.from} and ${month(born.toMonth)} ${born.to}.`;
  if (born.to) return `This is the age for people born in ${born.from}.`;
  return `This is the age for people born in ${born.from} or later.`;
};

const childRule = (children) =>
  children.least
    ? `For women who raised ${children.from === 2 ? 'two' : children.from} or more children it is lower, down to ${age(children.least)}.`
    : `It is lower for women who raised children${children.loneMen ? ', and for men who did so alone' : ''}, by up to ${span(children.less)}.`;

const link = (linked) => {
  if (linked.from) return `From ${linked.from} it follows life expectancy.`;
  if (linked.after) return `After ${linked.after} it follows life expectancy.`;
  if (linked.born) return `For people born in ${linked.born} or later it follows life expectancy.`;
  return `The age follows life expectancy${linked.frozenUntil ? `, but it is frozen until the end of ${linked.frozenUntil}` : ''}.`;
};

/**
 * Wat er het jaar erna verandert, gelezen in de wet van het land zelf (`soon` op de rij). Is de
 * nieuwe leeftijd al die van de Commissie, zoals op Malta, dan is het nieuws wie hem als eerste haalt.
 */
const soonLine = ({ men, women, soon: { year, lines, group } }) => {
  const [{ who, from, when }] = lines;
  const born = when.born ? `, for those born in ${when.born[1] === 7 ? 'the second half of ' : ''}${when.born[0]}` : '';
  if (group && lines.every((line) => age(line.to) === age(line.who === 'women' ? women : men))) {
    return `The first people to reach it at this age do so in ${month(when.month)} ${year}. For those born from ${group[0]} to ${group[1]} it was ${age(from)}.`;
  }
  const to = lines.map((line) => `${age(line.to)}${lines.length > 1 ? ` for ${line.who}` : ''}`).join(' and ');
  return `${who === 'women' && lines.length === 1 ? 'For women it' : 'It'} goes up to ${to} in ${year}${born}.`;
};

/** Eén kant van het antwoord: "about 22 years", "about 10 to 12 years", "less than 3 years". */
const wait = ({ from, to }) => {
  if (from === null) return null;
  if (to === 0) return 'less than a year';
  if (from === to) return `about ${count(from, 'year')}`;
  if (from === 0) return `less than ${to + 1} years`;
  return `about ${from} to ${to} years`;
};

const none = (n) => (n === 0 ? 'none' : n);

export default {
  age,
  span,
  short,
  list,
  upper,
  target,
  /** De kleine tweede regel onder het getal op de kaart. */
  mapMonths: (extra) => `+${extra} mo.`,
  /** Het grote getal in het paneel: "66" met daarachter "years and 4 months". */
  bigUnit: (extra) => (extra ? `years and ${count(extra, 'month')}` : 'years'),
  /** Hoe de pagina heet in het menu, op /method/ en op een kaartje. */
  label: 'Retirement age',

  /** De kolom "Goes up to" in de tabel: de hogere leeftijd die de Commissie zelf noemt. */
  nextShort: (next) => {
    const to = short(next.age);
    if (next.year) return `${to} by ${next.year}${next.who === 'women' ? ' (women)' : ''}`;
    if (next.born) return `${to} if born in ${next.born} or later`;
    if (next.bornAfter) return `${to} if born after ${next.bornAfter}`;
    return `${to}, step by step`;
  },

  /** De lijst met stappen die al vastliggen: de kop per groep, en één regel per land. */
  stepGroup: ({ kind, year }) => (kind === 'year' ? `By ${year}` : kind === 'born' ? 'By year of birth' : 'Step by step'),
  stepLine: ({ name, men, women, next }) => {
    const now = next.who === 'women' ? women : men;
    if (byBirth(next)) return { name, text: `${age(now)}, and ${target(next)}` };
    if (next.who === 'women') return { name, text: `from ${age(now)} to ${age(next.age)} for women` };
    if (age(men) !== age(women)) return { name, text: `from ${age(men)} for men and ${age(women)} for women, to ${age(next.age)} for both` };
    return { name, text: `from ${age(now)} to ${age(next.age)}` };
  },

  /** Alles wat de bron over één land zegt, in een vaste volgorde. `kind` laat het antwoord kiezen. */
  notes: (row) => {
    const { born, insurance, earlier, children, flexible, next, linked, soon } = row;
    const out = [];
    const add = (kind, text) => out.push({ kind, text });
    if (flexible?.kind === 'none') add('flexible', `There is no fixed age. A pension can start from ${age(flexible.from)} under conditions, and everyone is entitled to one from ${age(row.men)}.`);
    if (flexible?.kind === 'recommended') add('flexible', `This is a target age, set until ${flexible.until}. It is not mandatory.`);
    if (born) add('born', cohort(born));
    if (insurance?.both) add('insurance', `You need at least ${span(insurance.both)} of insurance.`);
    else if (insurance) add('insurance', `Men need ${span(insurance.men)} of insurance, women ${span(insurance.women)}.`);
    if (earlier) add('earlier', `With ${span(earlier.after)} of contributions or more it is ${age(earlier.age)}.`);
    if (children) add('children', childRule(children));
    if (soon) add('soon', soonLine(row));
    /** Finland en Spanje: de stap van de Commissie is die van het jaar erna, en staat er dan al. */
    if (next && !(soon && next.year === soon.year)) add('next', byBirth(next) ? `It is ${target(next)}.` : `${forWhom(next)} goes up to ${target(next)}.`);
    if (linked) add('linked', link(linked));
    return out;
  },

  /** De samenvatting van de kaart voor een schermlezer. */
  mapSummary: ({ who, year, low, high }) =>
    `Map of Europe: the legal retirement age for ${who === 'men' ? 'men' : 'women'} in ${year}. ` +
    `It runs from ${age(low.age)} in ${names(low.rows)} to ${age(high.age)} in ${names(high.rows)}. Every figure is also in the table below the map.`,

  /** Het antwoord op "hoe lang nog", uit personal() in src/lib/legal-age.js. */
  answer: (p, notes) => {
    const where = W(p.row.name);
    const [man, woman] = [wait(p.men), wait(p.women)];
    const { next } = p.row;
    const moving = p.men.between || p.women.between;
    /** Oostenrijk, 30 jaar: nu nog verschillend, maar voor deze persoon niet meer. */
    const levelled = p.same && p.women.later && !p.men.later;
    const nowSame = age(p.men.now) === age(p.women.now);

    let title;
    if (man === null) title = `You have reached the legal retirement age in ${where}`;
    else if (p.same) title = `${upper(man)} to go in ${where}`;
    else if (woman === null) title = `${upper(man)} to go for a man in ${where}, and a woman is already there`;
    else title = `${upper(man)} to go for a man in ${where}, ${woman} for a woman`;

    const lines = [];
    if (p.men.later && p.same) lines.push(`For someone your age it is ${age(p.men.hi)} there, under the rules of ${p.year}.`);
    else {
      lines.push(
        `In ${p.year} the age there is ${nowSame ? age(p.men.now) : `${age(p.men.now)} for men and ${age(p.women.now)} for women`}.` +
          (moving ? ` ${forWhom(next)} goes up to ${target(next)}, so ${next.who === 'women' ? 'for a woman your age it' : 'yours'} will be somewhere in between.` : '') +
          (levelled ? ` ${forWhom(next)} goes up to ${target(next)}, so for someone your age it is ${age(p.men.hi)} either way.` : ''),
      );
    }
    lines.push(...notes.filter(({ kind }) => !['born', 'soon', 'next'].includes(kind)).map(({ text }) => text));

    const { men, women } = p.lower;
    const than = `of the other ${p.others} countries`;
    lines.push(
      men === women
        ? `In ${p.year} the age is lower in ${none(men)} ${than}.`
        : `In ${p.year} the age is lower for men in ${none(men)} ${than}, and for women in ${none(women)}.`,
    );
    if (man !== null && p.reached.women > 0) {
      lines.push(
        p.reached.men === p.reached.women
          ? `At ${p.own} you would already have reached it in ${count(p.reached.men, 'country', 'countries')}.`
          : `At ${p.own} a woman would already have reached it in ${p.reached.women} of the ${p.of} countries, a man in ${none(p.reached.men)}.`,
      );
    }
    return { title, lines };
  },

  /* ---------- kaart en paneel ---------- */
  legend: 'Legal retirement age',
  europe: 'Europe',
  /** Het paneel voor er een land gekozen is: de leeftijd die het vaakst voorkomt. */
  start: ({ common, of }) => ({
    who: `the most common age. ${common.men} of the ${of} countries have it for men, ${common.both} for men and women alike.`,
    notes: ['There is no European retirement age: each country sets its own.'],
  }),
  /** Bij het grote getal van een land: voor wie het geldt. */
  whoLine: ({ men, women }, who) => {
    if (age(men) === age(women)) return 'for men and women alike';
    return who === 'men' ? `for men. For women it is ${age(women)}.` : `for women. For men it is ${age(men)}.`;
  },
  /** Waar het land staat tussen de andere, voor de gekozen groep. */
  placeLine: ({ lower, higher, others }) =>
    lower === 0
      ? higher === others ? 'The lowest age of all.' : 'No country has a lower age.'
      : higher === 0
        ? `No country has a higher age, and ${lower} of the other ${others} have a lower one.`
        : `Lower in ${lower} of the other ${others} countries, higher in ${higher}.`,
  caption: ({ date, missing }) =>
    `Legal retirement age for men and women on ${date}. Dark countries are not in this table, among them ${missing}.`,

  /* ---------- het invulveld ---------- */
  input: { before: 'and I am', after: 'years old.', noun: 'your age', min: 15, max: 80, step: 1, button: 'How long to go?' },
};
