/**
 * De Nederlandse zinnen van /nl/retirement-age/ die alleen de server nodig heeft. Wat hier staat en
 * waarom, staat in het Engelse bestand. Niet precies dezelfde vragen: wie in het Nederlands zoekt,
 * wil België weten en niet Frankrijk.
 */
import { grammarOf } from '../../../lib/grammar.js';
import copy from './legal-age.js';
import riseCopy from './legal-rise.js';

const g = grammarOf('nl');
const W = (name) => g.withArticle(name);
const Cap = (name) => g.withArticle(name, { capitalise: true });
const { age, target, list, upper, short } = copy;
const names = (rows) => list(rows.map((row) => row.name));

const pair = (p, show) => (p.men === p.women ? show(p.men) : `${show(p.men)} voor mannen en ${show(p.women)} voor vrouwen`);

const where = (hits) => {
  const group = (who, prefix) => {
    const found = hits.filter((hit) => hit.who === who).map((hit) => hit.country.name);
    return found.length ? `${prefix} ${list(found)}` : null;
  };
  return [group('both', 'in'), group('women', 'voor vrouwen in'), group('men', 'voor mannen in')].filter(Boolean).join(' en ');
};

const questions = (f, row, later, ahead) => {
  const [nl, be, de, dk, fr] = ['NL', 'BE', 'DE', 'DK', 'FR'].map(row);
  const flexible = f.high.men.rows
    .filter((r) => r.flexible)
    .map((r) => (r.flexible.kind === 'none' ? `In ${W(r.name)} is dat geen vaste leeftijd: een pensioen kan daar onder voorwaarden ingaan vanaf ${age(r.flexible.from)}.` : `In ${W(r.name)} is het een richtleeftijd, geen verplichting.`));
  const [widest] = f.womenEarlier;
  const rises = [nl, be, de].filter((r) => r.next).map((r) => `in ${W(r.name)} naar ${target(r.next)}`);
  return [
    {
      q: 'Wat is de pensioenleeftijd in Europa?',
      a: `Er is geen Europese pensioenleeftijd: elk land bepaalt zijn eigen. In ${f.year} is ${age(f.common.age)} de meest voorkomende wettelijke leeftijd. Die geldt in ${f.common.men} van de ${f.of} landen voor mannen, en in ${f.common.both} voor mannen en vrouwen. Voor mannen loopt hij van ${age(f.low.men.age)} in ${names(f.low.men.rows)} tot ${age(f.high.men.age)} in ${names(f.high.men.rows)}.`,
    },
    {
      q: 'Welk land in Europa heeft de laagste pensioenleeftijd?',
      a: `Voor vrouwen ${names(f.low.women.rows)}, met ${age(f.low.women.age)}. Voor mannen ${names(f.low.men.rows)}, met ${age(f.low.men.age)}, en die leeftijd hangt af van het geboortejaar: hij stijgt naar ${target(fr.next)}.`,
      needs: f.low.men.rows.length === 1 && f.low.men.rows[0].code === 'FR' && Boolean(fr.next),
    },
    {
      q: 'Welk land in Europa heeft de hoogste pensioenleeftijd?',
      a: `${upper(names(f.high.men.rows))} delen de hoogste leeftijd, ${age(f.high.men.age)}. ${flexible.join(' ')}`.trim(),
      needs: f.high.men.rows.length > 1,
    },
    {
      q: 'Gaat de pensioenleeftijd in Europa omhoog?',
      a: `Ja. In ${f.stepCount} van de ${f.of} landen staat een verhoging al in de regels, en in ${f.linked.length} volgt de leeftijd de levensverwachting, nu al of straks. ${dk.next ? `${Cap(dk.name)} gaat naar ${target(dk.next)}.` : ''}`.trim(),
    },
    {
      q: `Waar gaat de pensioenleeftijd in ${ahead?.year} omhoog?`,
      a: ahead && `In ${ahead.count} van de ${ahead.of} landen, volgens hun eigen wetten en pensioeninstituten: ${riseCopy.sentence(ahead)}. In ${names(ahead.womenOnly)} stijgt hij alleen voor vrouwen.`,
      needs: Boolean(ahead),
    },
    {
      q: 'Mogen vrouwen eerder met pensioen dan mannen?',
      a: `Volgens de wet in ${f.womenEarlier.length} van de ${f.of} landen: ${names(f.womenEarlier)}. Het grootste verschil zit in ${W(widest.name)}: ${age(widest.women)} voor vrouwen en ${age(widest.men)} voor mannen. In ${f.closing.length} van die ${f.womenEarlier.length} is de leeftijd van vrouwen op weg naar die van mannen.`,
    },
    {
      q: 'Wat is de pensioenleeftijd in Nederland, België en Duitsland?',
      a: `In ${f.year} is het ${age(nl.men)} in Nederland (de AOW-leeftijd), ${age(be.men)} in België, en ${age(de.men)} in Duitsland voor wie in ${de.born?.from} geboren is. De leeftijd stijgt in ${rises.length === 3 ? 'alle drie' : `${rises.length} van de drie`}: ${new Intl.ListFormat('nl').format(rises)}.`,
      needs: Boolean(de.born?.from) && rises.length > 0,
    },
    {
      q: 'Wat wordt de pensioenleeftijd voor wie nu begint te werken?',
      a: `De OECD rekende dat uit voor ${later.of} landen, volgens de wet van ${later.year}. Wie dat jaar op zijn 22e begon te werken, krijgt later een volledig pensioen dan wie dat jaar met pensioen ging: in ${later.up.men} van die landen voor mannen, en in ${later.up.women} voor vrouwen. De hoogste leeftijd is ${later.show(later.highest.value)}, ${where(later.highest.hits)}. Daarbij gaat de OECD ervan uit dat de koppelingen aan de levensverwachting in de wet worden toegepast.`,
    },
  ];
};

const card = {
  unit: 'meest voorkomend',
  end: ({ age: value, rows, women }) => `${rows.length === 1 ? `${rows[0].name} ${short(value)}` : `${short(value)} in ${rows.length} landen`}${women ? ' (vrouwen)' : ''}`,
  europe: (f) => `de meest voorkomende leeftijd, van ${short(f.lowest.age)} ${f.lowest.women ? 'voor vrouwen ' : ''}in ${names(f.lowest.rows)} tot ${short(f.high.men.age)}`,
  country: ({ men, women, next }) => `${age(men) === age(women) ? 'voor mannen en vrouwen' : 'mannen / vrouwen'}${next ? `, stijgt naar ${short(next.age)}` : ''}`,
};

const map = {
  unit: 'komt het vaakst voor',
  caption: (f) => `${f.of} landen · ${f.year}`,
  alt: (f) =>
    `Kaart: de wettelijke pensioenleeftijd in Europa in ${f.year}, voor mannen en vrouwen. Voor mannen loopt hij van ${age(f.low.men.age)} in ${names(f.low.men.rows)} ` +
    `tot ${age(f.high.men.age)} in ${names(f.high.men.rows)}. Alle ${f.of} landen met hun cijfer.`,
};

export default { questions, pair, where, card, map };
