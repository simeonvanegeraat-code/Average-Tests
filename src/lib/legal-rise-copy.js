/**
 * De zinnen bij de verhoging van de pensioenleeftijd in één jaar, per taal: de grafiek in het
 * artikel en de tekst op de kaart. Het artikel zelf staat per taal in zijn eigen bestand.
 *
 * Los van legal-age-copy.js, want dat gaat mee naar de browser en dit niet. Een taal erbij is de
 * import hieronder en een sleutel; validate-i18n.mjs vergelijkt de sleutels met LOCALES.
 */
import { DEFAULT_LOCALE } from './locales.js';
import en from '../locales/en/copy/legal-rise.js';
import nl from '../locales/nl/copy/legal-rise.js';

const COPY = { en, nl };
export const riseCopy = (lang) => COPY[lang] ?? COPY[DEFAULT_LOCALE];

/** Welke talen hier zinnen hebben. Alleen voor de poort. */
export const COPY_LANGUAGES = Object.keys(COPY);
