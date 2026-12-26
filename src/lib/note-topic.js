/**
 * Waar een artikel over gaat, als kort label in de taal van de pagina: "Working life",
 * "Working life × Pension start". Het artikel over de reeksbreuk gaat niet over een cijfer maar
 * over hoe je cijfers leest, en krijgt het woord dat het menu voor die pagina gebruikt.
 *
 * Los van notes.js: de namen van de metrieken komen uit de woordenbestanden, en notes.js zelf
 * moet licht blijven.
 */
import { legalCopy } from './legal-age-copy.js';
import { metricWords } from './metric-names.js';
import { noteMetrics } from './notes.js';
import { ui } from './ui.js';

export function noteTopic(note, lang) {
  const words = metricWords(lang);
  /** Vermogen en de wettelijke leeftijd hebben een eigen model, en dus een eigen plek voor hun naam. */
  const own = { wealth: ui(lang).wealthCard.label, 'retirement-age': legalCopy(lang).label };
  const labels = noteMetrics(note).map((key) => own[key] ?? words[key]?.label);
  if (labels.some((label) => !label)) throw new Error(`Geen naam voor een metriek van "${note.slug}" in het ${lang}.`);
  return labels.length ? labels.join(' × ') : ui(lang).shell.method;
}
