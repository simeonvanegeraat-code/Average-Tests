/**
 * /pension-age/statutory.csv: de wettelijke pensioenleeftijd van de OECD als bestand.
 * Wat erin staat en waarom staat bij retirementCsv() in src/lib/csv.js. Hergebruik mag,
 * ook commercieel, met de bronvermelding die de OECD voorschrijft; die staat op de pagina.
 */
import { localise } from '../../lib/country-names.js';
import { DEFAULT_LOCALE } from '../../lib/locales.js';
import { retirementCsv, csvResponse } from '../../lib/csv.js';
import index from '../../../data/retirement-age/index.json';

export const GET = () => csvResponse(retirementCsv(localise(index, DEFAULT_LOCALE)));
