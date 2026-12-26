/**
 * Alles wat /retirement-age/ uitrekent, los van de taal waarin hij het verwoordt.
 *
 * De wettelijke pensioenleeftijd, uit twee bronnen die elk een andere vraag beantwoorden:
 *
 *   de pagina    de Europese Commissie (MISSOC): op welke leeftijd kan iemand in dit land dit
 *                jaar met pensioen, en welke verhoging ligt er al vast?
 *   #start-now   de OECD: op welke leeftijd krijgt iemand die op zijn 22e begon te werken een
 *                volledig pensioen, nu en voor wie nu begint?
 *
 * De twee lopen uiteen waar een lange loopbaan eerder recht geeft (Spanje, Frankrijk), en dus
 * staan ze in gescheiden panelen, elk met een eigen bronregel, en bevat geen zin een cijfer uit
 * allebei (les 5 in CLAUDE.md). Wanneer mensen hun pensioen echt krijgen staat op /pension-age/.
 *
 * HET JAAR ERNA
 *
 * De editie van de Commissie loopt achter: rond 1 januari zoekt iedereen de leeftijd van het nieuwe
 * jaar, en die editie is dan van het oude. `ahead` is dat nieuwe jaar, gelezen in de wetten van de
 * landen zelf (data/legal-retirement-age/2027.json, met een eigen poort). Het staat in een eigen
 * kolom en in eigen zinnen. Komt de Commissie met een editie van datzelfde jaar, dan is `ahead`
 * null en verdwijnt het vanzelf; het artikel erover blijft staan.
 *
 * Het stuk van de OECD stond van 5 tot 26 december 2026 op /pension-age/, onder een cijfer dat
 * iets anders meet. Wie op "retirement age" zocht, kreeg daar het verkeerde getal als eerste.
 */
import { localise } from '../country-names.js';
import { DEFAULT_LOCALE } from '../locales.js';
import { claim } from '../claim.js';
import { formatValue } from '../metric.js';
import { monthName } from '../period.js';
import { legalAgeFacts, legalCitation, months, sameForBoth } from '../legal-age.js';
import { legalCopy, legalPageCopy } from '../legal-age-copy.js';
import { age, retirementAge, retirementCitation } from '../retirement-age.js';
import { isEuMember } from '../eu.js';
import { legalRise } from '../legal-rise.js';
import { riseCopy } from '../legal-rise-copy.js';
import rawLegal from '../../../data/legal-retirement-age/index.json';
import rawRise from '../../../data/legal-retirement-age/2027.json';
import rawOecd from '../../../data/retirement-age/index.json';

const perLang = new Map();

export function retirementAgePage(lang = DEFAULT_LOCALE) {
  if (perLang.has(lang)) return perLang.get(lang);

  const copy = legalCopy(lang);
  const words = legalPageCopy(lang);
  const base = localise(rawLegal, lang);
  const rise = legalRise(localise(rawRise, lang));
  const ahead = rise.year > base.latestYear ? rise : null;
  /** `soon`: wat er in dat jaar voor dit land verandert. De zinnen per land lezen het mee. */
  const index = {
    ...base,
    countries: base.countries.map((other) => {
      const { lines = [], group } = ahead?.row(other.code) ?? {};
      return lines.length ? { ...other, soon: { year: ahead.year, lines, group } } : other;
    }),
  };
  const facts = legalAgeFacts(index);
  const row = (code) => facts.rows.find((other) => other.code === code);
  const cite = legalCitation(index);

  const [year, month, day] = index.asOf.split('-').map(Number);
  /** Dag en maand horen bij elkaar: op een telefoon brak de regel na de 1. */
  const date = `${day}\u00a0${monthName(month, { locale: lang })} ${year}`;

  /* ---------- de tabel ---------- */
  const all = facts.rows.flatMap((other) => [months(other.men), months(other.women)]);
  const [lowest, highest] = [Math.min(...all), Math.max(...all)];
  const at = (value) => (value - lowest) / (highest - lowest);
  const table = {
    scale: { low: copy.short([Math.floor(lowest / 12), lowest % 12]), high: copy.short([Math.floor(highest / 12), highest % 12]) },
    rows: facts.rows.map((other) => ({
      code: other.code,
      name: other.name,
      at: { dot: at(months(other.men)), from: at(months(other.women)), to: at(months(other.men)) },
      cells: [
        { text: copy.short(other.men), value: months(other.men) },
        { text: copy.short(other.women), value: months(other.women) },
        ...(ahead ? [{ text: other.soon ? riseCopy(lang).cell(other.soon.lines) : '—', value: other.soon ? months(other.soon.lines[0].to) : null }] : []),
        { text: other.next ? copy.nextShort(other.next) : '—', value: other.next ? months(other.next.age) : null },
      ],
    })),
  };

  /* ---------- wat er opvalt ---------- */
  /** Waar vrouwen eerder mogen en de bron geen stap naar gelijke leeftijden noemt. */
  const open = facts.womenEarlier.filter((other) => !facts.closing.includes(other));
  claim(facts.steps.length > 0 && facts.stepCount * 3 > facts.of, 'And it is rising: many countries have a higher age in their rules already');
  claim(facts.linked.length > 0, 'In some countries the age follows life expectancy');
  if (ahead) {
    const further = ahead.rising.filter((other) => row(other.code).next && row(other.code).next.year !== ahead.year);
    claim(further.length > 0, 'Some go on rising after that');
    claim(ahead.rising.some((other) => !row(other.code).next), 'Not all the same countries');
  }

  /* ---------- de OECD: wie nu begint ---------- */
  const oecdIndex = localise(rawOecd, lang);
  const oecd = retirementAge(oecdIndex);
  /** Een leeftijd zoals de OECD hem geeft, met een decimaal: "64.8". Gemiddelden houden hun nul. */
  const show = (value) => age(value, lang);
  const average = (value) => formatValue(value, { decimals: 1, locale: lang });
  const codes = new Set(index.countries.map((other) => other.code));
  /** Landen die alleen de OECD heeft: het Verenigd Koninkrijk en Türkiye. */
  const onlyOecd = oecd.countries.filter((other) => !codes.has(other.geo));
  claim(onlyOecd.length > 0, 'The OECD figures include countries the Commission table does not');
  const top = oecd.highest.future;
  const topCountry = top.hits.length === 1 ? top.hits[0].country : null;

  const questions = words
    .questions(facts, row, { year: oecd.year, of: oecd.of, up: { men: oecd.moves.men.up.length, women: oecd.moves.women.up.length }, highest: top, show }, ahead)
    .filter((item) => item.needs !== false)
    .map(({ q, a }) => ({ q, a }));

  const result = {
    copy,
    words,
    index,
    facts,
    row,
    cite,
    date,
    table,
    open,
    ahead,
    sameCount: facts.rows.filter(sameForBoth).length,
    oecd,
    oecdIndex,
    oecdCite: retirementCitation(oecdIndex),
    oecdTop: { ...top, country: topCountry },
    /** Lager voor wie nu begint, voor mannen of voor vrouwen. */
    oecdDown: oecd.countries.filter((other) => other.future.men < other.now.men || other.future.women < other.now.women),
    oecdOutsideEu: oecd.countries.filter((other) => !isEuMember(other.geo)),
    oecdByName: [...oecd.countries].sort((a, b) => a.name.localeCompare(b.name, lang)),
    onlyOecd,
    show,
    average,
    questions,
  };
  perLang.set(lang, result);
  return result;
}
