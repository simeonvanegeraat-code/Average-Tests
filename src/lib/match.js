/**
 * "In welk Europees land pas jij?": het rekenwerk van /which-country/.
 *
 * Hoe het werkt, in één zin: bij elk antwoord kijken we waar je staat in de rij van landen van laag
 * naar hoog, en het land dat bij al je antwoorden samen het dichtst bij je staat, past het best.
 *
 * WAAROM EEN PLEK IN DE RIJ EN NIET HET VERSCHIL ZELF
 *
 * Uren, jaren en vierkante meters kun je niet optellen. En mensen lopen veel verder uiteen dan
 * landen: wie alleen woont zit onder het gemiddelde van elk land. Telt het verschil zelf mee, dan
 * bepaalt zo'n ene uitschieter de hele uitslag. Een plek in de rij loopt van 0 tot 1 en kan niet
 * verder dan het eerste of laatste land, dus elk antwoord weegt even zwaar.
 *
 * Dit is geen percentiel en de pagina zegt dat ook nergens. De rij bestaat uit landen, niet uit mensen.
 *
 * Er staat hier geen cijfer en geen zin. De pagina, de browser en de controle gebruiken dezelfde
 * functies. Welke cijfers meedoen staat in match-data.js, en dat blijft op de server.
 */

/** Met minder antwoorden dan dit komt er geen uitslag: dan passen er te veel landen even goed. */
export const LEAST = 3;

/** De plek van `value` in de rij `values`, van 0 (onder of gelijk aan het laagste land) tot 1. */
export function place(value, values) {
  const row = [...values].sort((a, b) => a - b);
  if (row.length < 2 || !row.every(Number.isFinite) || !Number.isFinite(value)) throw new Error('match: een plek in de rij heeft alleen echte cijfers nodig.');
  const last = row.length - 1;
  if (value < row[0]) return 0;
  if (value > row[last]) return 1;
  /** Landen met hetzelfde cijfer delen het midden van hun plekken. */
  const shared = (figure) => (row.indexOf(figure) + row.lastIndexOf(figure)) / 2 / last;
  const above = row.find((figure) => figure >= value);
  if (above === value) return shared(value);
  const below = row[row.indexOf(above) - 1];
  return shared(below) + ((value - below) / (above - below)) * (shared(above) - shared(below));
}

/**
 * De landen op volgorde, het best passende eerst.
 *
 * `answers` heeft per cijfer een getal, of null voor een vraag die is overgeslagen. `alike` is 1 als
 * een land bij elk antwoord op jouw plek staat. Het getal komt niet op de pagina: "87% Fins" klinkt
 * precies en is het niet.
 */
export function rank(countries, answers) {
  const used = answers.map((answer, i) => i).filter((i) => Number.isFinite(answers[i]));
  if (used.length < LEAST) return [];
  const rows = new Map(used.map((i) => [i, countries.map(({ values }) => values[i])]));
  const own = new Map(used.map((i) => [i, place(answers[i], rows.get(i))]));
  return countries
    .map((country) => {
      const apart = used.map((i) => Math.abs(own.get(i) - place(country.values[i], rows.get(i))));
      return { code: country.code, alike: 1 - apart.reduce((sum, gap) => sum + gap, 0) / used.length };
    })
    .sort((a, b) => b.alike - a.alike || a.code.localeCompare(b.code));
}

/** Het winnende land is goud, want roze op roze valt niet op, zeker niet bij een klein land. */
export const GOLD = '#ffcf33';

/** De kleur op de kaart: 5 voor de landen die het best passen, 0 voor de landen die het minst passen. */
export const shade = (at, of) => 5 - Math.min(5, Math.floor((at / of) * 6));
