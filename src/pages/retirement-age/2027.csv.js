/**
 * /retirement-age/2027.csv: de pensioenleeftijd van 2026 en 2027 voor alle 31 landen, met de link
 * naar de wet en de letterlijke tekst. Wat erin staat staat bij legalRiseCsv() in src/lib/csv.js.
 */
import { localise } from '../../lib/country-names.js';
import { DEFAULT_LOCALE } from '../../lib/locales.js';
import { legalRiseCsv, csvResponse } from '../../lib/csv.js';
import { legalRise } from '../../lib/legal-rise.js';
import data from '../../../data/legal-retirement-age/2027.json';

export const GET = () => csvResponse(legalRiseCsv(legalRise(localise(data, DEFAULT_LOCALE))));
