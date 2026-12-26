/**
 * Staat de advertentiecode van Google op de site? Eén schakelaar, met alles wat eraan
 * vastzit.
 *
 * WAAROM HIJ UIT STAAT (26 december 2026)
 *
 * Simeon vraagt AdSense pas aan als de site bezoekers heeft. Tot die dag levert het script
 * niets op en kost het wel iets: wie voor het eerst komt krijgt een schermvullend
 * instemmingsvenster met ruim tweehonderd advertentiepartners, op een site zonder één
 * advertentie, en laadt daarvoor ongeveer vier keer zo veel als de pagina zelf weegt.
 * Zonder script is er niets om mee in te stemmen, dus ook geen venster.
 *
 * WAT ER AAN VASTZIT
 *
 * - het script in de kop van BaseV2.astro. Dat levert ook het instemmingsvenster: het
 *   bericht staat in Privacy & messaging in het AdSense-account en blijft daar gewoon
 *   staan, dus aanzetten is genoeg om het terug te krijgen;
 * - de knop "Privacy- en cookie-instellingen" in de voet, die dat venster weer opent;
 * - de tekst op /privacy/ en /nl/privacy/. Die beloofde al eens iets anders dan de site
 *   deed; nu leest ze dezelfde schakelaar en kan ze niet achterlopen.
 *
 * TERUGZETTEN, ALS DE AANVRAAG KOMT
 *
 * Zet hem op `true` en verander de datum in src/pages/[...lang]/privacy/index.astro. Meer
 * hoeft niet. `ads.txt` staat er al en is hier los van.
 */
export const ADS_ON = false;
