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
 * De site en de organisatie als knopen met een `@id`.
 *
 * `website` en `organisation` zijn volledige beschrijvingen; `ref()` geeft alleen de
 * `@id`, voor een plek waar je naar de knoop wijst in plaats van hem te beschrijven
 * (een `publisher`, een `author`). Twee keer dezelfde knoop volledig beschrijven mag in
 * JSON-LD, maar dan staan er twee beschrijvingen die uiteen kunnen lopen.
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
    publisher: identity.ref('organisation'),
    isPartOf: identity.ref('website'),
    isBasedOn: source.doi ? `https://doi.org/${source.doi}` : undefined,
    citation: `${source.publisher ?? 'Eurostat'}, ${source.label} (${source.dataset})${source.doi ? `, doi:${source.doi}` : ''}`,
    variableMeasured: variable,
    temporalCoverage: first !== undefined && String(first) !== String(last) ? `${first}/${last}` : String(last),
    spatialCoverage: { '@type': 'Place', name: 'Europe' },
    dateModified: source.fetchedOn ? String(source.fetchedOn).slice(0, 10) : undefined,
    distribution: csvPath
      ? [{ '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: pageUrl(csvPath, lang, site) }]
      : undefined,
  };
}

const OECD = { '@type': 'Organization', name: 'OECD', url: 'https://www.oecd.org' };

/**
 * De normale pensioenleeftijd van de OECD als tweede `Dataset` op /pension-age/.
 *
 * Een eigen knoop, omdat het een andere maker is met andere voorwaarden: de OECD staat
 * hergebruik toe, ook commercieel, mits de voorgeschreven bronvermelding erbij staat. Die
 * staat daarom in `citation`, in dezelfde vorm als op de pagina (src/lib/retirement-age.js).
 * Het `@id` verschilt van de Eurostat-dataset op dezelfde URL, anders zijn het voor een
 * lezer van de graaf twee beschrijvingen van één ding.
 */
export function retirementDatasetNode({ path, lang, site, name, description, index, csvPath }) {
  const url = pageUrl(path, lang, site);
  const identity = siteIdentity(lang, site);
  const source = index.source ?? {};
  const day = String(source.fetchedOn ?? '').slice(0, 10);

  return {
    '@type': 'Dataset',
    '@id': `${url}#legal-age-dataset`,
    name,
    description,
    url,
    inLanguage: lang,
    isAccessibleForFree: true,
    license: source.terms,
    creator: OECD,
    publisher: identity.ref('organisation'),
    isPartOf: identity.ref('website'),
    isBasedOn: source.explorer,
    citation: `OECD (${day.slice(0, 4)}), ${source.name ?? 'Pensions at a glance'}, OECD Data Explorer, ${source.explorer} (accessed on ${day})`,
    variableMeasured: [source.labels?.now, source.labels?.future].filter(Boolean),
    temporalCoverage: String(index.year),
    spatialCoverage: { '@type': 'Place', name: 'Europe' },
    dateModified: day || undefined,
    distribution: csvPath
      ? [{ '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: pageUrl(csvPath, lang, site) }]
      : undefined,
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
