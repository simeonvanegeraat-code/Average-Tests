/**
 * Staat de advertentiecode van Google op de site? Eén schakelaar, met alles wat eraan
 * vastzit.
 *
 * ZET HEM NIET UIT ZONDER HET SIMEON TE VRAGEN
 *
 * Simeon wil dat bezoekers het cookiescherm zien, en dat scherm komt van Google mee met dit
 * script. Het verdween twee keer: op 27 juli 2026 per ongeluk bij een verbouwing, en op
 * 26 december omdat een sessie vond dat het zonder advertenties alleen bezoekers kostte.
 * Beide keren merkte Simeon het zelf en vroeg het terug (14 en 27 december).
 *
 * Wat het kost is bekend: wie voor het eerst komt krijgt een schermvullend venster, en laadt
 * daarvoor ongeveer vier keer zo veel als de pagina zelf weegt.
 *
 * WAT ER AAN VASTZIT
 *
 * - het script in de kop van BaseV2.astro. Dat levert ook het cookiescherm: het bericht staat
 *   in Privacy en berichten in het AdSense-account en blijft daar gewoon staan;
 * - de knop "Privacy- en cookie-instellingen" in de voet, die dat scherm weer opent;
 * - de tekst op /privacy/ en /nl/privacy/, die dezelfde schakelaar leest.
 *
 * `npm run check:consent` kijkt of het scherm er staat, vóór publicatie en op de echte site.
 * De andere controles kunnen dat niet: op localhost toont Google het niet.
 *
 * WAT GOOGLE ERVAN VRAAGT (gelezen op 27 december 2026)
 *
 * Voor de aanvraag zelf is het scherm niet verplicht. Het eigendom van de site is bevestigd
 * met `ads.txt`, en Google noemt het kiezen van een toestemmingsscherm een stap ná "Request
 * review" (support.google.com/adsense/answer/7584263). Een andere hulppagina vraagt bij een
 * nieuwe aanvraag wel of de code op de site staat (answer/12176698). Aan is dus de veilige stand.
 */
export const ADS_ON = true;
