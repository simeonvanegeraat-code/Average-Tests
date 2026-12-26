/**
 * De feiten achter /notes/retirement-age-2027/ en zijn Nederlandse tweeling (26 december 2026).
 *
 * Het rekenwerk staat in src/lib/legal-rise.js, de data met de letterlijke wetteksten in
 * data/legal-retirement-age/2027.json. Hier staan de landen die het artikel bij naam noemt, en de
 * claim()-controles. Die staan niet in de twee artikelen zelf, omdat ze hetzelfde beweren: een
 * controle die maar in één taal staat, laat de andere taal ongemerkt liegen.
 */
import { claim } from '../claim.js';
import { localise } from '../country-names.js';
import { legalCopy } from '../legal-age-copy.js';
import { months } from '../legal-age.js';
import { legalRise } from '../legal-rise.js';
import { DEFAULT_LOCALE } from '../locales.js';
import { monthName } from '../period.js';
import data from '../../../data/legal-retirement-age/2027.json' with { type: 'json' };

const HALF = 6;

export function retirement2027(lang = DEFAULT_LOCALE) {
  const facts = legalRise(localise(data, lang));
  const { row, year, before, rising, still, lines, groups, womenOnly, everyone, byMonth, byBirth, top, uk } = facts;
  const copy = legalCopy(lang);
  const month = (n) => monthName(n, { locale: lang });
  const names = (rows) => copy.list(rows.map((other) => other.name));
  const [malta, spain, italy, estonia, bulgaria, poland, germany, france, belgium, greece, sweden, netherlands] =
    ['MT', 'ES', 'IT', 'EE', 'BG', 'PL', 'DE', 'FR', 'BE', 'EL', 'SE', 'NL'].map(row);

  const gap = (other) => months(other.rise?.men ?? other.men) - months(other.rise?.women ?? other.women);
  const fewMonths = rising.filter((other) => other.step <= 3);
  const later = byMonth.filter((group) => group.month !== 1);
  const january = byMonth.find((group) => group.month === 1);
  /** Landen waar in één jaar twee leeftijden gelden: de vorige groep heeft zijn laatste nog in dit jaar. */
  const overlap = byBirth.filter((other) => other.last.year === year);
  const lastGerman = byBirth.find((other) => other.code === germany.code)?.last;

  // Zinnen die niet uit één getal volgen; zie claim() in src/lib/claim.js.
  claim(everyone.length + womenOnly.length === facts.count, 'In de ene groep stijgt hij voor iedereen, in de andere alleen voor vrouwen');
  claim(fewMonths.length > 0.75 * facts.count, 'Most add a few months');
  claim(groups[0].step === 12 && groups[0].lines.length === 1 && groups[0].lines[0].code === malta.code, 'Malta adds a whole year, and is the only one');
  claim(top.after.rows.length === 1 && top.after.rows[0].code === italy.code, 'Italy is alone at the top');
  claim(uk.from[0] === uk.to[0], 'In het VK verschillen de leeftijden in dit jaar alleen in maanden');
  claim(top.before.rows.length === 7 && top.before.rows.some((other) => other.code === italy.code), 'In 2026 it shared the highest age with six other countries');
  claim(months(spain.rise.men) === 67 * 12 && spain.step === 2 && months(top.before.age) === 67 * 12, 'Spain reaches 67 with a step of two months');
  claim(womenOnly.length === 4 && womenOnly.every((other) => months(other.men) === months(womenOnly[0].men)), 'In the four countries the age of men is the same');
  claim(bulgaria.lines.length === 2 && bulgaria.lines.find((line) => line.who === 'women').step === 2 && bulgaria.lines.find((line) => line.who === 'men').step === 1, 'Bulgaria raises both, women faster');
  claim(still.filter((other) => gap(other) > 0).length === 1 && facts.rows.every((other) => other === poland || gap(other) < gap(poland)), 'Poland keeps the widest gap, and does not change it');
  claim(overlap.length === 4 && overlap.every((other) => other.last.month <= HALF), 'In four countries people from an earlier birth year still reach the old age in the first half of the year');
  claim(lastGerman.year === year && germany.lines[0].when.month > lastGerman.month, 'One month of birth makes a difference of months in Germany');
  /** De laatsten in december 2025, de eersten in januari 2027: precies een jaar niemand. */
  const lastMaltese = byBirth.find((other) => other.code === malta.code).last;
  claim(lastMaltese.year === before - 1 && lastMaltese.month === 12 && malta.lines[0].when.month === 1, 'In Malta nobody reaches the legal age for a whole year');
  claim(later.every((group) => group.rows.every((other) => other.rise.born)), 'Where it starts later in the year it goes by year of birth');
  claim(lines.filter((line) => line.step === 1).some((line) => line.code === estonia.code) && estonia.linked.from === year, 'Estonia ties the age to life expectancy from this year');
  claim(italy.linked.frozenUntil === before && italy.step === 1, 'The freeze in Italy ends, and one month is added');
  claim(months(netherlands.men) === 67 * 12 && netherlands.next.year === year + 1, 'The Netherlands stays at 67, and rises the year after');
  claim([france, belgium, sweden].every((other) => other.stays && !other.rise) && greece.stated, 'France, Belgium, Sweden and Greece do not rise');

  return {
    ...facts, copy, month, names, malta, spain, italy, estonia, bulgaria, poland, germany, france, belgium, greece, sweden, netherlands,
    january, later, overlap, lastGerman,
    others: top.before.rows.filter((other) => other.code !== italy.code),
  };
}
