/**
 * Eén cijfer van bron tot kaart, voor elk land: de gegevens achter MethodWalk.astro.
 *
 * Alle zinnen per land worden hier op de server gemaakt. Het script in de browser kiest
 * alleen een rij en zet tekst neer, zodat server en browser niet uiteen kunnen lopen.
 */
import { decimal } from '../format.js';
import { localise } from '../country-names.js';
import { BANDS, band } from '../leaving-home.js';
import { fill, ui } from '../ui.js';
import rawLeaving from '../../../data/leaving-home/index.json';

/** Het land dat er staat voor de bezoeker iets kiest. */
export const FIRST = 'NL';

/** De vraag aan Eurostat voor precies dit ene cijfer: de query van de pipeline, met land, jaar en iedereen erbij. */
function queryFor(code, year) {
  const url = new URL(rawLeaving.source.url);
  url.searchParams.set('sex', 'T');
  url.searchParams.set('geo', code);
  url.searchParams.set('time', year);
  return url.href;
}

export function methodWalk(lang) {
  const t = ui(lang).method;
  const index = localise(rawLeaving, lang);

  const colour = (value) => {
    const at = band(value);
    if (at === 0) return fill(t.walkUnder, { to: BANDS[0].until });
    if (at === BANDS.length - 1) return fill(t.walkOver, { from: BANDS[at - 1].until });
    return fill(t.walkBetween, { from: BANDS[at - 1].until, to: BANDS[at].until });
  };

  const rows = index.countries
    .map((country) => ({
      code: country.code,
      name: country.name,
      year: country.year,
      /** Zoals het in het antwoord van Eurostat staat, met een punt. */
      raw: String(country.total),
      /** Zoals het op de site staat, in de taal van de pagina. */
      shown: decimal(country.total, 1, { locale: lang }),
      band: band(country.total),
      href: queryFor(country.code, country.year),
      breaks: country.breaks.length
        ? fill(t.walkBreaks, { years: country.breaks.join(', ') })
        : t.walkNoBreaks,
      colour: colour(country.total),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, lang));

  return { rows, first: rows.find((row) => row.code === FIRST), source: index.source };
}
