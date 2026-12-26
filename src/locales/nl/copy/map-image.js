/**
 * De Nederlandse tekst op en rond de kaartafbeeldingen in public/maps/.
 *
 * Zelfde sleutels als het Engelse bestand; validate-i18n.mjs vergelijkt ze. Zie daar voor
 * waarom er in `file` geen jaartal staat.
 */
import { grammarOf } from '../../../lib/grammar.js';

const g = grammarOf('nl');
const list = (names) => new Intl.ListFormat('nl').format(names.map((name) => g.withArticle(name)));

export default {
  items: {
    'leaving-home': {
      file: 'leeftijd-huis-uit-europa',
      title: 'Leeftijd waarop jongeren het huis uit gaan',
      sub: 'De leeftijd waarop de helft van de jongeren het ouderlijk huis uit is',
    },
    'household-size': {
      file: 'gemiddelde-huishoudgrootte-europa',
      title: 'Gemiddelde huishoudgrootte in Europa',
      sub: 'Personen per huishouden',
    },
    'dwelling-size': {
      file: 'gemiddelde-woninggrootte-europa',
      title: 'Gemiddelde woninggrootte in Europa',
      sub: 'Woonoppervlak per woning in m², huizen en appartementen samen',
    },
    'working-life': {
      file: 'aantal-jaren-werken-europa',
      title: 'Hoeveel jaar mensen werken in Europa',
      sub: 'Jaren die een 15-jarige op de arbeidsmarkt kan verwachten',
    },
    'working-hours': {
      file: 'gemiddelde-werkweek-europa',
      title: 'Gemiddelde werkweek in Europa',
      sub: 'Gebruikelijke uren per week in de hoofdbaan, 20 tot en met 64 jaar',
    },
    unemployment: {
      file: 'werkloosheid-europa',
      title: 'Werkloosheid in Europa',
      sub: 'Werklozen als percentage van de beroepsbevolking, seizoensgecorrigeerd',
    },
    'unemployment-under25': {
      file: 'jeugdwerkloosheid-europa',
      title: 'Jeugdwerkloosheid in Europa',
      sub: 'Percentage van de beroepsbevolking onder de 25 dat werkloos is, seizoensgecorrigeerd',
    },
    'retirement-age': {
      file: 'pensioenleeftijd-europa',
      title: 'Pensioenleeftijd in Europa',
      sub: 'De wettelijke leeftijd in jaren en maanden, volgens de regels van {period}. De kaart toont de leeftijd voor mannen.',
      columns: ['Mannen', 'Vrouwen'],
    },
    'retirement-age-2027': {
      file: 'pensioenleeftijd-2027-europa',
      title: 'Waar de pensioenleeftijd in 2027 omhooggaat',
      sub: 'De wettelijke leeftijd voor wie hem in 2027 bereikt, tegen die van 2026. Het getal is het aantal maanden erbij.',
    },
    'pension-age': {
      file: 'leeftijd-pensioen-begint-europa',
      title: 'Wanneer het pensioen begint in Europa',
      sub: 'Gemiddelde leeftijd waarop mensen een ouderdomspensioen gingen ontvangen',
    },
    'healthy-years': {
      file: 'gezonde-levensjaren-europa',
      title: 'Gezonde levensjaren in Europa',
      sub: 'Jaren die een pasgeborene kan verwachten zonder beperkend gezondheidsprobleem',
    },
    'first-child': {
      file: 'leeftijd-eerste-kind-europa',
      title: 'Leeftijd van moeders bij hun eerste kind',
      sub: 'Gemiddelde leeftijd van de moeder bij de geboorte van haar eerste kind',
    },
    wealth: {
      file: 'vermogen-middelste-huishouden-europa',
      title: 'Vermogen van het middelste huishouden',
      sub: 'Wat het middelste huishouden bezit, na aftrek van schulden',
    },
  },

  eu: 'Europese Unie',
  euroArea: 'Eurozone',
  source: 'Bron',
  olderYear: 'Gearceerd: laatste cijfer is van een eerdere periode',
  range: ({ low, high }) => `${low} tot ${high}`,

  /** `low` en `high` dragen elk land dat op dat uiterste staat: bij een gelijke stand zijn het er meer. */
  alt: ({ title, period, count, low, high }) =>
    `Kaart: ${title}, ${period}. Van ${low.text} in ${list(low.names)} tot ${high.text} in ${list(high.names)}. ` +
    `Alle ${count} landen met hun cijfer.`,

  eyebrow: 'De kaart als afbeelding',
  heading: 'Neem deze kaart mee',
  lead: 'Alle cijfers op één afbeelding, voor een artikel, een presentatie of een bericht. Vrij te gebruiken, zolang je HumanAverage en {publisher} noemt.',
  terms: 'De voorwaarden',
  /** Hoe de uitgever in een zin heet. */
  publishers: { Eurostat: 'Eurostat', ECB: 'de ECB', 'European Commission': 'de Europese Commissie' },
  download: 'Afbeelding downloaden',
  embed: 'Kopieer code voor je website',
  copied: 'Gekopieerd. Plak het in je pagina.',
  blocked: 'Je browser hield het kopiëren tegen. Selecteer de code hieronder.',
  codeLabel: 'Code voor je website',
  credit: 'Kaart: {link}. Cijfers: {publisher}.',
};
