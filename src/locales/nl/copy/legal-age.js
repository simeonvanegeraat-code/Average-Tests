/**
 * De Nederlandse zinnen over de wettelijke pensioenleeftijd (/nl/retirement-age/).
 *
 * Zelfde functies als het Engelse bestand; validate-i18n.mjs vergelijkt ze. Wat hier staat en
 * waarom, staat daar. "In 2026" en nooit "nu" of "vandaag": de cijfers hebben een peildatum.
 */
import { grammarOf } from '../../../lib/grammar.js';
import { monthName } from '../../../lib/period.js';

const g = grammarOf('nl');
const W = (name) => g.withArticle(name);
const Cap = (name) => g.withArticle(name, { capitalise: true });
const upper = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const list = (names) => new Intl.ListFormat('nl').format(names.map(W));
const names = (rows) => list(rows.map((row) => row.name));
const month = (n) => monthName(n, { locale: 'nl' });
const maanden = (n) => `${n} ${n === 1 ? 'maand' : 'maanden'}`;
const landen = (n) => `${n} ${n === 1 ? 'land' : 'landen'}`;

/** Een leeftijd in een zin: "67", "66 jaar en 4 maanden". */
const age = ([years, extra]) => (extra ? `${years} jaar en ${maanden(extra)}` : String(years));
/** Een duur: "15 jaar", "38 jaar en 3 maanden". */
const span = ([years, extra]) => (extra ? `${years} jaar en ${maanden(extra)}` : `${years} jaar`);
/** In een tabel en op een knop: "66 j 4 mnd". */
const short = ([years, extra]) => (extra ? `${years}\u00a0j\u00a0${extra}\u00a0mnd` : String(years));

const target = (next) => {
  if (next.year) return `${age(next.age)} in ${next.year}`;
  if (next.born) return `${age(next.age)} voor wie in ${next.born} of later geboren is`;
  if (next.bornAfter) return `${age(next.age)} voor wie na ${next.bornAfter} geboren is`;
  return `${age(next.age)}, stap voor stap`;
};
const byBirth = (next) => Boolean(next.born || next.bornAfter);
const forWhom = (next) => (next.who === 'women' ? 'Voor vrouwen stijgt de leeftijd' : 'De leeftijd stijgt');
/** Hetzelfde, na een zin waarin de leeftijd al genoemd is. */
const andFor = (next) => (next.who === 'women' ? 'Voor vrouwen stijgt die' : 'Die stijgt');

const cohort = (born) => {
  if (born.childless) return `De leeftijd hangt af van je geboortejaar en van kinderen. Deze geldt voor mensen zonder kinderen die in ${month(born.month)} ${born.from} geboren zijn.`;
  if (born.after) return `Dit is de leeftijd voor mensen die tussen eind ${born.after} en eind ${born.to} geboren zijn.`;
  if (born.toMonth) return `Dit is de leeftijd voor mensen die tussen ${born.from} en ${month(born.toMonth)} ${born.to} geboren zijn.`;
  if (born.to) return `Dit is de leeftijd voor mensen die in ${born.from} geboren zijn.`;
  return `Dit is de leeftijd voor mensen die in ${born.from} of later geboren zijn.`;
};

const childRule = (children) =>
  children.least
    ? `Voor vrouwen die ${children.from === 2 ? 'twee' : children.from} of meer kinderen hebben opgevoed ligt de leeftijd lager: tot ${age(children.least)}.`
    : `Voor vrouwen die kinderen hebben opgevoed${children.loneMen ? ', en voor mannen die dat alleen deden,' : ''} ligt de leeftijd tot ${span(children.less)} lager.`;

const link = (linked) => {
  if (linked.from) return `Vanaf ${linked.from} volgt de leeftijd de levensverwachting.`;
  if (linked.after) return `Na ${linked.after} volgt de leeftijd de levensverwachting.`;
  if (linked.born) return `Voor wie in ${linked.born} of later geboren is, volgt de leeftijd de levensverwachting.`;
  return `De leeftijd volgt de levensverwachting${linked.frozenUntil ? `, maar staat stil tot eind ${linked.frozenUntil}` : ''}.`;
};

const soonLine = ({ men, women, soon: { year, lines, group } }) => {
  const [{ who, from, when }] = lines;
  const born = when.born ? `, voor wie in ${when.born[1] === 7 ? 'de tweede helft van ' : ''}${when.born[0]} geboren is` : '';
  if (group && lines.every((line) => age(line.to) === age(line.who === 'women' ? women : men))) {
    return `De eersten die op deze leeftijd met pensioen kunnen, zijn er in ${month(when.month)} ${year}. Voor wie van ${group[0]} tot en met ${group[1]} geboren is, was het ${age(from)}.`;
  }
  const to = lines.map((line) => `${age(line.to)}${lines.length > 1 ? ` voor ${line.who === 'women' ? 'vrouwen' : 'mannen'}` : ''}`).join(' en ');
  return `${who === 'women' && lines.length === 1 ? 'Voor vrouwen stijgt de leeftijd' : 'De leeftijd stijgt'} in ${year} naar ${to}${born}.`;
};

const wait = ({ from, to }) => {
  if (from === null) return null;
  if (to === 0) return 'minder dan een jaar';
  if (from === to) return `ongeveer ${from} jaar`;
  if (from === 0) return `minder dan ${to + 1} jaar`;
  return `ongeveer ${from} tot ${to} jaar`;
};

const none = (n) => (n === 0 ? 'geen' : n);

export default {
  age,
  span,
  short,
  list,
  upper,
  target,
  mapMonths: (extra) => `+${extra} mnd`,
  bigUnit: (extra) => (extra ? `jaar en ${maanden(extra)}` : 'jaar'),
  label: 'Pensioenleeftijd',

  nextShort: (next) => {
    const to = short(next.age);
    if (next.year) return `${to} in ${next.year}${next.who === 'women' ? ' (vrouwen)' : ''}`;
    if (next.born) return `${to} bij geboorte in ${next.born} of later`;
    if (next.bornAfter) return `${to} bij geboorte na ${next.bornAfter}`;
    return `${to}, stap voor stap`;
  },

  stepGroup: ({ kind, year }) => (kind === 'year' ? `In ${year}` : kind === 'born' ? 'Per geboortejaar' : 'Stap voor stap'),
  stepLine: ({ name, men, women, next }) => {
    const now = next.who === 'women' ? women : men;
    if (byBirth(next)) return { name, text: `${age(now)}, en ${target(next)}` };
    if (next.who === 'women') return { name, text: `van ${age(now)} naar ${age(next.age)} voor vrouwen` };
    if (age(men) !== age(women)) return { name, text: `van ${age(men)} voor mannen en ${age(women)} voor vrouwen naar ${age(next.age)} voor allebei` };
    return { name, text: `van ${age(now)} naar ${age(next.age)}` };
  },

  notes: (row) => {
    const { born, insurance, earlier, children, flexible, next, linked, soon } = row;
    const out = [];
    const add = (kind, text) => out.push({ kind, text });
    if (flexible?.kind === 'none') add('flexible', `Er is geen vaste leeftijd. Onder voorwaarden kan een pensioen ingaan vanaf ${age(flexible.from)}, en vanaf ${age(row.men)} heeft iedereen er recht op.`);
    if (flexible?.kind === 'recommended') add('flexible', `Dit is een richtleeftijd, vastgesteld tot en met ${flexible.until}. Hij is niet verplicht.`);
    if (born) add('born', cohort(born));
    if (insurance?.both) add('insurance', `Je moet minstens ${span(insurance.both)} verzekerd zijn geweest.`);
    else if (insurance) add('insurance', `Mannen moeten ${span(insurance.men)} verzekerd zijn geweest, vrouwen ${span(insurance.women)}.`);
    if (earlier) add('earlier', `Met ${span(earlier.after)} premie of meer is het ${age(earlier.age)}.`);
    if (children) add('children', childRule(children));
    if (soon) add('soon', soonLine(row));
    if (next && !(soon && next.year === soon.year)) add('next', byBirth(next) ? `Het is ${target(next)}.` : `${forWhom(next)} naar ${target(next)}.`);
    if (linked) add('linked', link(linked));
    return out;
  },

  mapSummary: ({ who, year, low, high }) =>
    `Kaart van Europa: de wettelijke pensioenleeftijd voor ${who === 'men' ? 'mannen' : 'vrouwen'} in ${year}. ` +
    `Die loopt van ${age(low.age)} in ${names(low.rows)} tot ${age(high.age)} in ${names(high.rows)}. Elk cijfer staat ook in de tabel onder de kaart.`,

  answer: (p, notes) => {
    const where = W(p.row.name);
    const [man, woman] = [wait(p.men), wait(p.women)];
    const { next } = p.row;
    const moving = p.men.between || p.women.between;
    /** Oostenrijk, 30 jaar: nu nog verschillend, maar voor deze persoon niet meer. */
    const levelled = p.same && p.women.later && !p.men.later;
    const nowSame = age(p.men.now) === age(p.women.now);

    let title;
    if (man === null) title = `Je hebt de pensioenleeftijd van ${where} bereikt`;
    else if (p.same) title = `Nog ${man} te gaan in ${where}`;
    else if (woman === null) title = `Nog ${man} te gaan voor een man in ${where}, en een vrouw is er al`;
    else title = `Nog ${man} te gaan voor een man in ${where}, ${woman} voor een vrouw`;

    const lines = [];
    if (p.men.later && p.same) lines.push(`Voor iemand van jouw leeftijd is het daar ${age(p.men.hi)}, volgens de regels van ${p.year}.`);
    else {
      lines.push(
        `In ${p.year} is de leeftijd daar ${nowSame ? age(p.men.now) : `${age(p.men.now)} voor mannen en ${age(p.women.now)} voor vrouwen`}.` +
          (moving ? ` ${andFor(next)} naar ${target(next)}, dus ${next.who === 'women' ? 'een vrouw van jouw leeftijd valt' : 'die van jou valt'} ergens tussenin.` : '') +
          (levelled ? ` ${andFor(next)} naar ${target(next)}, dus voor iemand van jouw leeftijd is het in beide gevallen ${age(p.men.hi)}.` : ''),
      );
    }
    lines.push(...notes.filter(({ kind }) => !['born', 'soon', 'next'].includes(kind)).map(({ text }) => text));

    const { men, women } = p.lower;
    const than = `van de andere ${p.others} landen`;
    lines.push(
      men === women
        ? `In ${p.year} is de leeftijd lager in ${none(men)} ${than}.`
        : `In ${p.year} is de leeftijd voor mannen lager in ${none(men)} ${than}, en voor vrouwen in ${none(women)}.`,
    );
    if (man !== null && p.reached.women > 0) {
      lines.push(
        p.reached.men === p.reached.women
          ? `Met ${p.own} jaar zou je er in ${landen(p.reached.men)} al zijn.`
          : `Met ${p.own} jaar zou een vrouw er in ${p.reached.women} van de ${p.of} landen al zijn, een man ${p.reached.men ? `in ${p.reached.men}` : 'nergens'}.`,
      );
    }
    return { title, lines };
  },

  /* ---------- kaart en paneel ---------- */
  legend: 'Wettelijke pensioenleeftijd',
  europe: 'Europa',
  start: ({ common, of }) => ({
    who: `de meest voorkomende leeftijd. In ${common.men} van de ${of} landen geldt die voor mannen, in ${common.both} voor mannen en vrouwen.`,
    notes: ['Een Europese pensioenleeftijd bestaat niet: elk land bepaalt zijn eigen.'],
  }),
  whoLine: ({ men, women }, who) => {
    if (age(men) === age(women)) return 'voor mannen en vrouwen';
    return who === 'men' ? `voor mannen. Voor vrouwen is het ${age(women)}.` : `voor vrouwen. Voor mannen is het ${age(men)}.`;
  },
  placeLine: ({ lower, higher, others }) =>
    lower === 0
      ? higher === others ? 'De laagste leeftijd van allemaal.' : 'Geen land heeft een lagere leeftijd.'
      : higher === 0
        ? `Geen land heeft een hogere leeftijd, en ${lower} van de andere ${others} een lagere.`
        : `Lager in ${lower} van de andere ${others} landen, hoger in ${higher}.`,
  caption: ({ date, missing }) =>
    `Wettelijke pensioenleeftijd voor mannen en vrouwen op ${date}. Donkere landen staan niet in deze tabel, waaronder ${missing}.`,

  /* ---------- het invulveld ---------- */
  input: { before: 'en ik ben', after: 'jaar.', noun: 'je leeftijd', min: 15, max: 80, step: 1, button: 'Hoe lang nog?' },
};
