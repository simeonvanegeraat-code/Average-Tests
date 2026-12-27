/**
 * Wie deze site is, in structured data, op één plek.
 *
 * Drie pagina's beschrijven dezelfde twee dingen: de site en de organisatie erachter.
 * De voordeur zegt het als `WebSite` met een `publisher`, het artikel als `author` en
 * `publisher`, en `/about/` als `isPartOf` plus een `mainEntity` met e-mailadres en
 * oprichter. Zonder `@id` zijn dat **vijf losse knopen** die toevallig dezelfde naam
 * dragen, en een zoekmachine mag er vijf organisaties in lezen.
 *
 * Dat was ook precies zo: de review van PR #37 vond dat de `WebSite` van de voordeur
 * en de `WebSite` in `isPartOf` van `/about/` beide naamloos waren. Met één `@id` zijn
 * ze één knoop, en vult elke pagina er een stukje van in.
 *
 * TWEE DINGEN DIE HIER GEEN TOEVAL ZIJN
 *
 * **De oorsprong komt uit `Astro.site`** (`astro.config.mjs`), die als tweede argument
 * meekomt. Een lib kan `Astro` niet lezen, en de URL intypen zou een tweede waarheid
 * naast die config zetten — dat is hoe de drie blokken hierboven aan hun hardgecodeerde
 * `https://www.humanaverage.com/` kwamen.
 *
 * **De `@id` draagt het taalvoorvoegsel.** Elke taalversie is dus zijn eigen `WebSite`:
 * `…/#website` en `…/nl/#website`. Dat is met opzet, want een `WebSite` draagt een
 * `inLanguage`, en één knoop voor beide talen zou over de ene taal liegen. De pagina's
 * van een taal verwijzen onderling naar dezelfde knoop; dát is wat er één hoort te zijn.
 */
import { prefixOf } from './locales.js';

/**
 * De URL van een pagina in de taal van die pagina.
 *
 * Dezelfde berekening die `BaseV2.astro` voor de canonical doet. Een pagina die zijn
 * eigen URL in structured data nodig heeft, hoort hem niet anders uit te rekenen dan
 * de canonical in zijn eigen `<head>` — dat zijn twee beweringen over één pagina.
 */
export const pageUrl = (path, lang, site) => new URL(`${prefixOf(lang)}${path}`, site).href;

/**
 * De download bij een dataset. Zonder taalvoorvoegsel: het bestand bestaat één keer, in het
 * Engels, en de Nederlandse pagina linkt ernaar. Tot 27 december 2026 kreeg het hier wel een
 * voorvoegsel, en stonden er op /nl/retirement-age/ twee adressen die 404 gaven.
 */
const download = (csvPath, site) =>
  csvPath ? [{ '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: new URL(csvPath, site).href }] : undefined;

/**
 * De site en de organisatie als knopen met een `@id`.
 *
 * `website` en `organisation` zijn volledige beschrijvingen; `ref()` geeft alleen de
 * `@id`, voor een plek waar je naar de knoop wijst in plaats van hem te beschrijven.
 * Twee keer dezelfde knoop volledig beschrijven mag in JSON-LD, maar dan staan er twee
 * beschrijvingen die uiteen kunnen lopen.
 *
 * De uitgever van een dataset is de uitzondering: Google leest daar het type van het
 * object en volgt de verwijzing niet. Met alleen een `@id` meldde Search Console op alle
 * negen metriekpagina's "ongeldig objecttype voor publisher" (26 december 2026).
 */
/**
 * Eurostat zelf, als maker van de data. Geen statistiek maar een adres: de licentietekst
 * staat in data/sources.md, gelezen bij de bron op 24 oktober 2026.
 */
const EUROSTAT = { '@type': 'Organization', name: 'Eurostat', url: 'https://ec.europa.eu/eurostat' };
const EUROSTAT_LICENCE = 'https://ec.europa.eu/eurostat/en/help/copyright-notice';

/**
 * Een metriekpagina als `Dataset` (4 december 2026).
 *
 * Google Dataset Search leest dit, en het zegt in één knoop wat de pagina is: wiens
 * cijfers, over welke periode, onder welke licentie, en waar het bestand staat. Op 4
 * december droeg geen enkele metriekpagina structured data.
 *
 * **De maker is Eurostat, de uitgever van deze pagina zijn wij.** Dat onderscheid is de
 * reden dat `creator` en `publisher` hier allebei staan: de site rekent niets bij wat
 * Eurostat publiceert (zie de methodesectie van elke pagina) en mag zich dus geen maker
 * noemen.
 *
 * `temporalCoverage` is de reeks die de bron levert, van het eerste tot het laatste jaar
 * of de laatste maand: "1983/2025", "2021-10/2026-09".
 */
export function datasetNode({ path, lang, site, name, description, variable, index, csvPath }) {
  const url = pageUrl(path, lang, site);
  const identity = siteIdentity(lang, site);
  const source = index.source ?? {};
  const first = index.years?.[0];
  const last = index.latestYear;

  return {
    '@type': 'Dataset',
    '@id': `${url}#dataset`,
    name,
    description,
    url,
    inLanguage: lang,
    isAccessibleForFree: true,
    license: EUROSTAT_LICENCE,
    creator: EUROSTAT,
    publisher: identity.organisation,
    isPartOf: identity.ref('website'),
    isBasedOn: source.doi ? `https://doi.org/${source.doi}` : undefined,
    citation: `${source.publisher ?? 'Eurostat'}, ${source.label} (${source.dataset})${source.doi ? `, doi:${source.doi}` : ''}`,
    variableMeasured: variable,
    temporalCoverage: first !== undefined && String(first) !== String(last) ? `${first}/${last}` : String(last),
    spatialCoverage: { '@type': 'Place', name: 'Europe' },
    dateModified: source.fetchedOn ? String(source.fetchedOn).slice(0, 10) : undefined,
    distribution: download(csvPath, site),
  };
}

/**
 * De bron waar een artikel over gaat.
 *
 * Een `CreativeWork` en geen `Dataset`, want het artikel ís geen dataset en biedt er ook
 * geen aan: het wijst naar die van Eurostat of de ECB. Tot 26 december 2026 stond hier
 * `Dataset`, en Search Console telde elk artikel daarom als een ongeldige dataset: Google
 * verlangt dan een omschrijving en een licentie, en die horen bij de pagina van de
 * uitgever, niet bij een artikel erover.
 */
export const sourceNode = ({ publisher, name, dataset }) => ({
  '@type': 'CreativeWork',
  name: name ?? `${publisher}, ${dataset}`,
  identifier: dataset,
  creator: { '@type': 'Organization', name: publisher },
});

const OECD = { '@type': 'Organization', name: 'OECD', url: 'https://www.oecd.org' };

const ECB = {
  '@type': 'Organization',
  name: 'European Central Bank',
  url: 'https://www.ecb.europa.eu',
};

/**
 * De gebruiksvoorwaarden van het ESCB, gelezen bij de bron op 24 oktober 2026 en
 * vastgelegd in data/sources.md: vrij hergebruik, uitdrukkelijk ook commercieel, mits de
 * bron genoemd wordt en de statistieken niet gewijzigd worden.
 *
 * Dit is een adres, geen statistiek. Maar het is wél een bewering tegenover iedereen die
 * de graaf leest, dus hij mag niet van Eurostat geleend worden — die heeft andere
 * voorwaarden. Dat is precies waarom datasetNode() hieronder niet voor de ECB bruikbaar is.
 */
const ECB_LICENCE =
  'https://www.ecb.europa.eu/stats/ecb_statistics/governance_and_quality_framework/html/usage_policy.en.html';

/**
 * De vermogensdata van de ECB als `Dataset`.
 *
 * Een eigen knoop en niet datasetNode(): die zet licentie, maker en bronvermelding hard op
 * Eurostat, en dat zou hier een onjuiste licentieclaim in gestructureerde data zetten.
 *
 * `coverage` is het bereik dat de pagina zelf toont — voor een landpagina de reeks van dat
 * land, voor de hub die van de eurozone. Niet het bereik van de download: wat niet op de
 * pagina staat, beschrijft deze knoop niet.
 */
export function wealthDatasetNode({
  path, lang, site, name, description, variable, coverage, dateModified, csvPath, id = 'dataset',
  /**
   * De bronvermelding. Standaard de kwartaalrekening, want dat is wat het grootste deel
   * van /wealth/ toont. `/wealth/by-age/` geeft hier zijn eigen door: dat is de enquête,
   * een andere meting van dezelfde uitgever (CLAUDE.md les 5). Eén citatie voor allebei
   * zou precies dat onderscheid wegpoetsen.
   */
  citation = 'European Central Bank, Distributional Wealth Accounts',
}) {
  const url = pageUrl(path, lang, site);
  const identity = siteIdentity(lang, site);

  return {
    '@type': 'Dataset',
    '@id': `${url}#${id}`,
    name,
    description,
    url,
    inLanguage: lang,
    isAccessibleForFree: true,
    license: ECB_LICENCE,
    creator: ECB,
    publisher: identity.organisation,
    isPartOf: identity.ref('website'),
    citation,
    variableMeasured: variable,
    temporalCoverage: coverage,
    spatialCoverage: { '@type': 'Place', name: 'Europe' },
    dateModified,
    distribution: download(csvPath, site),
  };
}

/**
 * De wettelijke pensioenleeftijd van de Europese Commissie als `Dataset` (/retirement-age/).
 *
 * De Commissie is de maker van de tekst, wij hebben er getallen van gemaakt. CC BY 4.0 vraagt om
 * dat erbij te zeggen, dus het staat in `citation`, net als op de pagina.
 */
export function legalAgeDatasetNode({ path, lang, site, name, description, variable, index, csvPath }) {
  const url = pageUrl(path, lang, site);
  const identity = siteIdentity(lang, site);
  const { source } = index;
  const day = String(source.fetchedOn).slice(0, 10);

  return {
    '@type': 'Dataset',
    '@id': `${url}#dataset`,
    name,
    description,
    url,
    inLanguage: lang,
    isAccessibleForFree: true,
    license: source.licenceUrl,
    creator: { '@type': 'Organization', name: source.publisher, url: 'https://commission.europa.eu' },
    publisher: identity.organisation,
    isPartOf: identity.ref('website'),
    isBasedOn: source.archive,
    citation: `${source.publisher}, ${source.name}, ${source.topic}, situation on ${source.asOf} (retrieved ${day}). Ages read from the text by HumanAverage.`,
    variableMeasured: variable,
    temporalCoverage: index.asOf,
    spatialCoverage: { '@type': 'Place', name: 'Europe' },
    dateModified: day,
    distribution: download(csvPath, site),
  };
}

/**
 * De normale pensioenleeftijd van de OECD als tweede `Dataset` op /retirement-age/.
 *
 * Een eigen knoop, omdat het een andere maker is met andere voorwaarden: de OECD staat
 * hergebruik toe, ook commercieel, mits de voorgeschreven bronvermelding erbij staat. Die
 * staat daarom in `citation`, in dezelfde vorm als op de pagina (src/lib/retirement-age.js).
 * Het `@id` verschilt van de dataset van de Commissie op dezelfde URL, anders zijn het voor een
 * lezer van de graaf twee beschrijvingen van één ding.
 */
export function retirementDatasetNode({ path, lang, site, name, description, index, csvPath }) {
  const url = pageUrl(path, lang, site);
  const identity = siteIdentity(lang, site);
  const source = index.source ?? {};
  const day = String(source.fetchedOn ?? '').slice(0, 10);

  return {
    '@type': 'Dataset',
    '@id': `${url}#oecd-dataset`,
    name,
    description,
    url,
    inLanguage: lang,
    isAccessibleForFree: true,
    license: source.terms,
    creator: OECD,
    publisher: identity.organisation,
    isPartOf: identity.ref('website'),
    isBasedOn: source.explorer,
    citation: `OECD (${day.slice(0, 4)}), ${source.name ?? 'Pensions at a glance'}, OECD Data Explorer, ${source.explorer} (accessed on ${day})`,
    variableMeasured: [source.labels?.now, source.labels?.future].filter(Boolean),
    temporalCoverage: String(index.year),
    spatialCoverage: { '@type': 'Place', name: 'Europe' },
    dateModified: day || undefined,
    distribution: download(csvPath, site),
  };
}

/**
 * Een kaartafbeelding (src/lib/map-images.js) als `ImageObject`.
 *
 * Google Afbeeldingen leest hier wie genoemd moet worden en waar de voorwaarden staan, en
 * zet dan "Licentieerbaar" bij de afbeelding. De voorwaarden staan op /method/#maps, in
 * gewone taal: vrij te gebruiken, met bronvermelding.
 */
export function mapImageNode({ key, page, lang, site, path, width, height, caption, publisher }) {
  const identity = siteIdentity(lang, site);
  const terms = `${pageUrl('/method/', lang, site)}#maps`;
  return {
    '@type': 'ImageObject',
    '@id': `${pageUrl(page, lang, site)}#map-${key}`,
    contentUrl: new URL(path, site).href,
    url: pageUrl(page, lang, site),
    width,
    height,
    caption,
    inLanguage: lang,
    encodingFormat: 'image/jpeg',
    creator: identity.organisation,
    copyrightNotice: identity.organisation.name,
    creditText: `${identity.organisation.name}, ${publisher}`,
    license: terms,
    acquireLicensePage: terms,
  };
}

/**
 * Het kruimelpad van een pagina: de voordeur, dan elke stap tot de pagina zelf.
 * `trail` is een lijst van `{ name, path }`, zonder de voordeur.
 */
export function breadcrumbNode(trail, lang, site) {
  const steps = [{ name: 'HumanAverage', path: '/' }, ...trail];
  return {
    '@type': 'BreadcrumbList',
    itemListElement: steps.map((step, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: step.name,
      item: pageUrl(step.path, lang, site),
    })),
  };
}

export function siteIdentity(lang, site) {
  const url = new URL(`${prefixOf(lang)}/`, site).href;

  return {
    url,
    website: {
      '@type': 'WebSite',
      '@id': `${url}#website`,
      name: 'HumanAverage',
      url,
      inLanguage: lang,
    },
    organisation: {
      '@type': 'Organization',
      '@id': `${url}#organisation`,
      name: 'HumanAverage',
      url,
    },
    ref: (what) => ({ '@id': `${url}#${what}` }),
  };
}
