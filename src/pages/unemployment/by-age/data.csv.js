/**
 * /unemployment/by-age/data.csv: beide leeftijdsgroepen naast elkaar, elk met zijn eigen
 * maand. Wat erin staat en waarom staat in src/lib/csv.js.
 */
import { localise } from '../../../lib/country-names.js';
import { DEFAULT_LOCALE } from '../../../lib/locales.js';
import { ageGroupsCsv, csvResponse } from '../../../lib/csv.js';
import youth from '../../../../data/unemployment-under25/index.json';
import older from '../../../../data/unemployment-25to74/index.json';

export const GET = () => csvResponse(ageGroupsCsv(localise(youth, DEFAULT_LOCALE), localise(older, DEFAULT_LOCALE)));
