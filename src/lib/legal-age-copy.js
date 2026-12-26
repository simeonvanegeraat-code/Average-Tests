/**
 * De zinnen over de wettelijke pensioenleeftijd, per taal.
 *
 * Een eigen bestand omdat de browser ze ook nodig heeft: het paneel en het antwoord op "hoe lang
 * nog" worden daar gezet. Wat alleen de server gebruikt (`legalPageCopy`) staat er los naast,
 * zodat het niet meereist. Een taal erbij is de imports hieronder en een sleutel;
 * validate-i18n.mjs vergelijkt de sleutels met LOCALES.
 */
import { DEFAULT_LOCALE } from './locales.js';
import enCopy from '../locales/en/copy/legal-age.js';
import nlCopy from '../locales/nl/copy/legal-age.js';
import enPage from '../locales/en/copy/legal-age-page.js';
import nlPage from '../locales/nl/copy/legal-age-page.js';

const COPY = { en: enCopy, nl: nlCopy };
const PAGE = { en: enPage, nl: nlPage };

export const legalCopy = (lang) => COPY[lang] ?? COPY[DEFAULT_LOCALE];
export const legalPageCopy = (lang) => PAGE[lang] ?? PAGE[DEFAULT_LOCALE];

/** Welke talen hier zinnen hebben. Alleen voor de poort. */
export const COPY_LANGUAGES = Object.keys(COPY);
export const PAGE_COPY_LANGUAGES = Object.keys(PAGE);
