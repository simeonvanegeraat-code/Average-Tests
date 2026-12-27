/**
 * /wealth/data.csv: de tabel van de pagina als bestand, gebouwd bij elke build.
 * Wat erin staat en waarom staat bij wealthCsv() in src/lib/csv.js.
 */
import { DEFAULT_LOCALE } from '../../lib/locales.js';
import { wealthCsv, csvResponse } from '../../lib/csv.js';
import { wealthIndexPage } from '../../lib/pages/wealth-index.js';

export const GET = () => {
  const { stage } = wealthIndexPage(DEFAULT_LOCALE);
  return csvResponse(wealthCsv(stage.index.countries, stage.index.aggregates[0]));
};
