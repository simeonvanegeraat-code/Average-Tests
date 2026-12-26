/**
 * /working-hours/full-time.csv: voltijd, deeltijd en de gewerkte uren per land, gebouwd bij
 * elke build. Wat erin staat en waarom staat in src/lib/csv.js.
 */
import { weekFacts } from '../../lib/full-time.js';
import { DEFAULT_LOCALE } from '../../lib/locales.js';
import { weekCsv, csvResponse } from '../../lib/csv.js';

export const GET = () => csvResponse(weekCsv(weekFacts(DEFAULT_LOCALE)));
