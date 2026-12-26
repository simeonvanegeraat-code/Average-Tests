/**
 * /retirement-age/data.csv: de wettelijke pensioenleeftijd per land als bestand, met de zin uit
 * de bron erbij. Wat erin staat en waarom staat bij legalAgeCsv() in src/lib/csv.js.
 */
import { localise } from '../../lib/country-names.js';
import { DEFAULT_LOCALE } from '../../lib/locales.js';
import { legalAgeCsv, csvResponse } from '../../lib/csv.js';
import index from '../../../data/legal-retirement-age/index.json';

export const GET = () => csvResponse(legalAgeCsv(localise(index, DEFAULT_LOCALE)));
