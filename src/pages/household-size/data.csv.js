/**
 * /household-size/data.csv: de tabel van de pagina als bestand, gebouwd bij elke build.
 * Wat erin staat en waarom staat in src/lib/csv.js.
 */
import { localise } from '../../lib/country-names.js';
import { DEFAULT_LOCALE } from '../../lib/locales.js';
import { metricCsv, csvResponse } from '../../lib/csv.js';
import index from '../../../data/household-size/index.json';

export const GET = () => csvResponse(metricCsv(localise(index, DEFAULT_LOCALE)));
