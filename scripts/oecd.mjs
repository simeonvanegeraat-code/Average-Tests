/**
 * De OECD-bron, los van de scripts die hem gebruiken — net als scripts/metrics.mjs.
 *
 * Eén maat: ELMEA, "Effective labour market exit age". Dat is de leeftijd waarop
 * mensen feitelijk de arbeidsmarkt verlaten, niet de wettelijke pensioenleeftijd en
 * niet de leeftijd waarop het pensioen begint.
 *
 * De OECD publiceert ELMEA **alleen per geslacht**; er is geen totaal in de dimensie
 * SEX. Zelf middelen zou een verzonnen statistiek zijn, dus de pagina zet mannen en
 * vrouwen naast elkaar en de poort weigert een bestand waarin ze zijn samengevat.
 *
 * Hergebruik mag, ook commercieel, mét een voorgeschreven bronvermelding. De
 * voorwaarden (gelezen op 25 oktober 2026) zeggen letterlijk: "you can extract from,
 * download, copy, adapt, print, distribute, share and embed Data for any purpose,
 * even for commercial use. You must give appropriate credit to the OECD by using the
 * citation associated with the relevant Data, or, if no specific citation is
 * available, you must cite the source information using the following format: OECD
 * (year), (dataset name),(data source) DOI or URL (accessed on (date))." Die vorm
 * staat daarom op de pagina, opgebouwd uit de data in plaats van ingetypt.
 */
export const PENSION = {
  key: 'exit-age',
  dataflow: 'OECD.ELS.SPD,DSD_PAG@DF_PAG,1.0',
  measure: 'ELMEA',
  // REF_AREA.FREQ.MEASURE.UNIT_MEASURE.SEX.AGE.OPTIONALITY — leeg is "alles".
  key_: '.A.ELMEA.....',
  label: 'Effective labour market exit age',
  /** Waar een lezer dezelfde tabel zelf kan openen, en waar de voorwaarden staan. */
  explorer: 'https://data-explorer.oecd.org/vis?df[ds]=dsDisseminateFinalDMZ&df[id]=DSD_PAG%40DF_PAG',
  terms: 'https://www.oecd.org/en/about/terms-conditions.html',
};

/**
 * De tweede maat uit dezelfde dataflow: de normale pensioenleeftijd, de leeftijd die
 * mensen bedoelen als ze "retirement age in Spain" zoeken.
 *
 * Twee maten, en het verschil zit in wie er bedoeld wordt:
 *
 *   CRPLF22  "Current retirement age for a person who entered the labour force at age 22"
 *            — wie in 2024 met pensioen ging
 *   FRPLF22  "Future retirement age for a person who entered the labour force at age 22"
 *            — wie in 2024 op zijn 22e begon te werken, volgens de wet van 2024
 *
 * **Lees de definitie, niet de naam** (les 1 uit CLAUDE.md). Pensions at a Glance 2025
 * (gelezen op 4 december 2026) definieert de normale pensioenleeftijd als "the
 * eligibility age to pensions without penalty in all schemes combined after a full career
 * from age 22". Dat is dus niet altijd de leeftijd die een wet "de pensioenleeftijd"
 * noemt: waar een lange loopbaan eerder een volledig pensioen geeft, is het die lagere
 * leeftijd. En de toekomstige leeftijd is een doorrekening van de wet van 2024, inclusief
 * de koppelingen aan de levensverwachting die in de wet staan — geen voorspelling van
 * wat een volgende regering doet.
 *
 * Ook deze maat bestaat alleen per geslacht, en hier is dat geen detail: de wet maakt
 * in een deel van de landen echt onderscheid tussen mannen en vrouwen.
 */
export const RETIREMENT = {
  key: 'retirement-age',
  dataflow: PENSION.dataflow,
  measures: { now: 'CRPLF22', future: 'FRPLF22' },
  key_: '.A.CRPLF22+FRPLF22.....',
  /**
   * De woorden van de OECD zelf, uit Pensions at a Glance 2025 (gelezen op 4 december
   * 2026). Ze staan niet in de API, dus hier, zodat /method/ ze citeert in plaats van
   * samenvat — zoals bij elke andere bron.
   */
  definition:
    'The normal retirement age (NRA) is the eligibility age to pensions without penalty in all schemes combined after a full career from age 22.',
  /** Waar die zin staat. /method/ linkt hier als "metadata van de uitgever". */
  definitionUrl:
    'https://www.oecd.org/en/publications/pensions-at-a-glance-2025_e40274c1-en/full-report/current-retirement-ages_0f63b747.html',
  explorer: PENSION.explorer,
  terms: PENSION.terms,
};

/**
 * De Europese landen in deze bron, met de Eurostat-code die de rest van de site gebruikt.
 *
 * Verwijzingsgegevens, geen statistiek. De 27 lidstaten, de drie EVA-landen die de OECD
 * dekt, Türkiye en het Verenigd Koninkrijk: de landen die ook in de Eurostat-tabellen van
 * deze site staan, plus het VK. Dat staat bij Eurostat op de lijst met uitgesloten landen
 * om de licentie van Eurostat (data/sources.md, "Uitgesloten landen"); de OECD-voorwaarden
 * staan hergebruik voor elk land toe, en de exit-age-tabel toont het VK al.
 *
 * Rusland staat in het antwoord maar niet hier: de OECD geeft voor Rusland één van de vier
 * cijfers, en de site toont het land nergens. De poort noemt het bij naam.
 */
export const EUROPE = {
  AUT: 'AT', BEL: 'BE', BGR: 'BG', HRV: 'HR', CYP: 'CY', CZE: 'CZ', DNK: 'DK', EST: 'EE',
  FIN: 'FI', FRA: 'FR', DEU: 'DE', GRC: 'EL', HUN: 'HU', IRL: 'IE', ITA: 'IT', LVA: 'LV',
  LTU: 'LT', LUX: 'LU', MLT: 'MT', NLD: 'NL', POL: 'PL', PRT: 'PT', ROU: 'RO', SVK: 'SK',
  SVN: 'SI', ESP: 'ES', SWE: 'SE',
  ISL: 'IS', NOR: 'NO', CHE: 'CH', TUR: 'TR', GBR: 'UK',
};
