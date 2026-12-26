/**
 * De cijfers in de antwoordzin bovenaan een metriekpagina: het Europese cijfer en de twee
 * uitersten, opgemaakt in de taal van de pagina.
 *
 * WAAROM ELK UITERSTE EEN LIJST LANDEN IS
 *
 * "Het grootst in Turkije, met 3,1" is niet het hele verhaal als Albanië en Slowakije ook op
 * 3,1 staan: dan maakt de sorteervolgorde een bewering. Dat is op 26 december 2026 zo bij
 * huishoudgrootte en bij de werkloosheid onder jongeren. Gelijk is hier wat er op de pagina
 * gelijk uitziet, dus de opgemaakte waarde. Zelfde regel als op de kaartafbeeldingen.
 *
 * Alleen landen op het laatste jaar doen mee (CLAUDE.md, les 4).
 */
import { formatValue, headline, ranked } from './metric.js';
import { periodLabel } from './period.js';
import { withArticle } from './grammar.js';
import { andList } from './articles.js';
import { ui, fill } from './ui.js';

export function pageTop(index, metric, lang) {
  const order = ranked(index);
  const h = headline(index);
  // Zonder Europees cijfer is er geen antwoordzin. Dan liever geen pagina.
  if (!h.eu) throw new Error(`pageTop: ${metric.key} heeft geen Europees cijfer, dus geen antwoord bovenaan.`);

  const text = (value) => formatValue(value, metric);
  const end = (row) => ({
    value: text(row.total),
    names: andList(
      order
        .filter((other) => text(other.total) === text(row.total))
        .map((other) => withArticle(other.name, { lang }))
        .sort((a, b) => a.localeCompare(b, lang)),
      lang,
    ),
  });

  const period = periodLabel(index.latestYear, { locale: lang });
  return {
    /** De regel boven de kop: bron, aantal landen met een cijfer over die periode, en de periode. */
    eyebrow: fill(ui(lang).metricPage.sourceLine, { source: index.source.publisher, countries: h.countries, period }),
    eu: text(h.eu.total),
    period,
    low: end(order[0]),
    high: end(order[order.length - 1]),
  };
}
