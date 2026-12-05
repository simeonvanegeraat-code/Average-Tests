/**
 * Elke Eurostat-metriek in één regel per stuk. scripts/lib/metric-build.mjs doet
 * het werk; hier staat alleen wat per dataset verschilt.
 *
 * `params` gaat mee in het verzoek en houdt het antwoord klein — bij `lfsa_ewhuis`
 * is dat geen luxe: ongefilterd verbreekt die de verbinding.
 *
 * `fixed` pint de dimensies die wél in het antwoord zitten maar waarvan we één
 * categorie willen. Staat een dimensie er niet in, dan neemt de bouwer de eerste.
 *
 * `split` zegt hoe mannen en vrouwen eruit komen. Meestal is dat de dimensie `sex`
 * met T/M/F, maar niet altijd — zie de trouwleeftijd onderaan.
 *
 * `plausible` is een bereik waarbuiten een waarde een fout moet zijn, niet een
 * verrassing. Het is een vangnet tegen schaal- en dimensiefouten, geen oordeel over
 * de data.
 */

const SEX = { dim: 'sex', total: 'T', men: 'M', women: 'F' };

/**
 * Een aandeel in procenten. Nul en honderd kunnen allebei (een land zonder huishoudens van
 * zes of meer), dus de grens van het onmogelijke ligt er net buiten; de standaardgrens van
 * de bouwer sluit nul uit.
 */
const SHARE = { min: -1, max: 101 };

/**
 * Huishoudens naar aantal personen (`ilc_lvph03`), één sleutel per grootte. Eurostat
 * publiceert zes groepen, de laatste "6 persons or more"; ze worden niet samengevoegd, want
 * een som van afgeronde aandelen is geen gepubliceerd cijfer (schrijfregel 28).
 */
const bySize = (key, size, plausible) => ({
  key,
  code: 'ilc_lvph03',
  params: { unit: 'PC', n_person: size },
  fixed: { unit: 'PC', n_person: size },
  split: null,
  expect: 'Distribution of households by household size',
  absurd: SHARE,
  plausible,
});

/**
 * Mensen naar het type huishouden waarin ze wonen (`ilc_lvps02`), alleen de alleenwonenden:
 * `hhcomp` A1 is "One adult", zonder kinderen ten laste (die heten A1_DCH), dus één persoon.
 * Per persoon, niet per huishouden, en optioneel onder of boven de armoedegrens.
 */
const alone = (key, hhcomp, rskpovth, plausible) => ({
  key,
  code: 'ilc_lvps02',
  params: { unit: 'PC', hhcomp, rskpovth },
  fixed: { unit: 'PC', hhcomp, rskpovth },
  split: null,
  expect: 'Distribution of population by household type and income group',
  absurd: SHARE,
  plausible,
});

export const METRICS = [
  {
    key: 'leaving-home',
    code: 'yth_demo_030',
    params: { unit: 'AVG' },
    split: SEX,
    expect: 'Estimated average age of young persons leaving the parental household',
    plausible: { min: 15, max: 40 },
  },
  {
    key: 'working-life',
    code: 'lfsi_dwl_a',
    params: {},
    split: SEX,
    expect: 'Duration of working life',
    plausible: { min: 20, max: 50 },
  },
  {
    key: 'household-size',
    code: 'ilc_lvph01',
    params: {},
    split: null,
    expect: 'Average household size',
    // Kosovo staat op 6,0 uit een enkele waarneming van 2018; zes personen per
    // huishouden is fysiek mogelijk, dus dit vangnet is er tegen schaalfouten en niet
    // tegen uitschieters. Zie de notitie bij deze metriek in data/sources.md.
    plausible: { min: 1.5, max: 7 },
  },
  /**
   * De samenstelling achter het gemiddelde (5 december 2026), voor het artikel over
   * huishoudgrootte. Het oude artikel zei: "A country with many people living alone and many
   * large families can have the same average as one where nearly every household has two or
   * three people. The figures do not show that mix." Dit is die mix.
   *
   * Twee tellingen uit dezelfde enquête (EU-SILC) als het gemiddelde op /household-size/:
   *
   * - **per huishouden**: welk deel van de huishoudens één, twee, … zes of meer personen telt;
   * - **per persoon**: welk deel van de mensen alleen woont, in totaal, onder en vanaf 65, en
   *   onder en boven de armoedegrens.
   *
   * Een derde van de huishoudens is niet een derde van de mensen; het artikel zegt waarom en
   * zet de twee tellingen in eigen alinea's. Geen eigen pagina en geen kaart.
   *
   * Eurostat telt eenpersoonshuishoudens ook in `ilc_lvph02` (huishoudtypen), en die tabel
   * wijkt tot 1,3 punt af (Polen 2025: 24,9 tegen 23,6 hier). Hij is bewust niet gebouwd: twee
   * cijfers voor hetzelfde aandeel op één pagina is precies de fout van les 5.
   */
  bySize('households-1', '1', { min: 3, max: 70 }),
  bySize('households-2', '2', { min: 10, max: 50 }),
  bySize('households-3', '3', { min: 3, max: 40 }),
  bySize('households-4', '4', { min: 2, max: 35 }),
  bySize('households-5', '5', { min: 0, max: 20 }),
  bySize('households-6plus', 'GE6', { min: 0, max: 25 }),
  alone('living-alone', 'A1', 'TOTAL', { min: 1, max: 50 }),
  alone('living-alone-under65', 'A1_LT65', 'TOTAL', { min: 0, max: 35 }),
  alone('living-alone-65plus', 'A1_GE65', 'TOTAL', { min: 0, max: 30 }),
  alone('living-alone-poor', 'A1', 'B_60', { min: 1, max: 75 }),
  alone('living-alone-nonpoor', 'A1', 'A_60', { min: 0.5, max: 50 }),
  {
    key: 'healthy-years',
    code: 'hlth_hlye',
    params: { unit: 'YR', hlth_hle: 'HLY_Y0' },
    fixed: { hlth_hle: 'HLY_Y0', unit: 'YR' },
    split: SEX,
    expect: 'Healthy life years',
    plausible: { min: 45, max: 80 },
  },
  {
    key: 'working-hours',
    code: 'lfsa_ewhuis',
    params: { unit: 'HR', age: 'Y20-64', worktime: 'TOTAL', wstatus: 'EMP', isco08: 'TOTAL' },
    fixed: { unit: 'HR', age: 'Y20-64', worktime: 'TOTAL', wstatus: 'EMP', isco08: 'TOTAL' },
    split: SEX,
    expect: 'Average usual weekly hours of work in main job',
    plausible: { min: 25, max: 50 },
  },
  /**
   * Dezelfde dataset, maar alleen voltijd- of alleen deeltijdwerkers (5 december 2026).
   * Geen eigen pagina: ze staan in het artikel over de werkweek, dat laat zien dat de
   * voltijdweek van land tot land veel minder verschilt dan het gemiddelde over iedereen.
   * Dezelfde leeftijd, status en beroepen als het totaal hierboven, zodat de drie cijfers
   * over dezelfde mensen gaan; alleen `worktime` verschilt. Wie geen antwoord gaf op
   * voltijd of deeltijd (NRP) zit wel in het totaal en in geen van beide, dus het totaal
   * is niet precies een mengsel van deze twee — het artikel rekent er dan ook niet mee.
   */
  {
    key: 'working-hours-fulltime',
    code: 'lfsa_ewhuis',
    params: { unit: 'HR', age: 'Y20-64', worktime: 'FT', wstatus: 'EMP', isco08: 'TOTAL' },
    fixed: { unit: 'HR', age: 'Y20-64', worktime: 'FT', wstatus: 'EMP', isco08: 'TOTAL' },
    split: SEX,
    expect: 'Average usual weekly hours of work in main job',
    plausible: { min: 30, max: 55 },
  },
  {
    key: 'working-hours-parttime',
    code: 'lfsa_ewhuis',
    params: { unit: 'HR', age: 'Y20-64', worktime: 'PT', wstatus: 'EMP', isco08: 'TOTAL' },
    fixed: { unit: 'HR', age: 'Y20-64', worktime: 'PT', wstatus: 'EMP', isco08: 'TOTAL' },
    split: SEX,
    expect: 'Average usual weekly hours of work in main job',
    plausible: { min: 8, max: 35 },
  },
  /**
   * Hoeveel werkenden deeltijd werken, in procenten (5 december 2026). Voor hetzelfde
   * artikel: het verschil tussen de voltijdweek en het gemiddelde over iedereen komt van
   * de deeltijdwerkers, en dit is het gepubliceerde aandeel. Het zelf terugrekenen uit de
   * drie uurcijfers zou een eigen schatting zijn (CLAUDE.md, dataregel 1), en klopt ook
   * niet precies, want wie geen antwoord gaf op voltijd of deeltijd zit wel in het totaal.
   * Dezelfde leeftijdsgroep als de uren, 20 tot 64.
   */
  {
    key: 'part-time-share',
    code: 'lfsa_eppga',
    params: { unit: 'PC', age: 'Y20-64' },
    fixed: { unit: 'PC', age: 'Y20-64' },
    split: SEX,
    expect: 'Persons in part-time employment by age - % of total employment',
    absurd: { min: 0, max: 100 },
    plausible: { min: 0.5, max: 75 },
  },
  {
    key: 'first-child',
    code: 'demo_find',
    params: { indic_de: 'AGEMOTH1' },
    fixed: { indic_de: 'AGEMOTH1' },
    split: null,
    expect: 'Fertility indicators',
    plausible: { min: 22, max: 35 },
  },
  {
    key: 'dwelling-size',
    code: 'ilc_lvho32',
    // quant_inc en tenure hebben allebei een TOTAL, dus er valt hier niets te kiezen.
    // Dat is het verschil met ilc_lvho04 (kamers per persoon): daar is de doorsnede wél
    // een redactionele keuze (zie `rooms-per-person` hieronder).
    params: { unit: 'M2', quant_inc: 'TOTAL', tenure: 'TOTAL' },
    fixed: { unit: 'M2', quant_inc: 'TOTAL', tenure: 'TOTAL' },
    split: null,
    expect: 'Average size of dwelling by income quintile and tenure status',
    // Roemenië 54,6 m² en Cyprus 149,4 m² waren de uitersten in 2023; dit vangnet staat
    // er tegen schaalfouten, niet tegen uitschieters.
    // m² is geen leeftijd, dus de globale vangrail van 120 geldt hier niet.
    absurd: { min: 0, max: 500 },
    plausible: { min: 30, max: 220 },
  },
  /**
   * Dezelfde dataset, alleen het armste en het rijkste vijfde (5 december 2026). Geen
   * eigen pagina: ze staan in het artikel over woninggrootte. Een kwintiel is dat van het
   * eigen land, dus het armste vijfde van Luxemburg is niet arm in Europese termen; het
   * artikel zegt dat. `tenure` blijft TOTAL, zoals bij het kopcijfer.
   */
  {
    key: 'dwelling-size-q1',
    code: 'ilc_lvho32',
    params: { unit: 'M2', quant_inc: 'QU1', tenure: 'TOTAL' },
    fixed: { unit: 'M2', quant_inc: 'QU1', tenure: 'TOTAL' },
    split: null,
    expect: 'Average size of dwelling by income quintile and tenure status',
    absurd: { min: 0, max: 500 },
    plausible: { min: 30, max: 220 },
  },
  {
    key: 'dwelling-size-q5',
    code: 'ilc_lvho32',
    params: { unit: 'M2', quant_inc: 'QU5', tenure: 'TOTAL' },
    fixed: { unit: 'M2', quant_inc: 'QU5', tenure: 'TOTAL' },
    split: null,
    expect: 'Average size of dwelling by income quintile and tenure status',
    absurd: { min: 0, max: 500 },
    plausible: { min: 30, max: 250 },
  },
  /**
   * Kamers per persoon (`ilc_lvho04`), voor alle huishoudens samen, en onder en boven de
   * armoedegrens van 60% van het mediane inkomen (5 december 2026). Dezelfde enquête als
   * de woninggrootte, maar een andere maat: kamers in plaats van vierkante meters, per
   * persoon in plaats van per woning, en de armoedegrens in plaats van kwintielen. Het
   * artikel over woninggrootte zet het daarom in een eigen alinea, met een eigen bron,
   * en geen zin bevat een cijfer uit allebei (les 5).
   *
   * De doorsnede is hiermee een keuze, en die stond in NOT_BUILT open: alle
   * huishoudtypen samen (`hhcomp` TOTAL), want het artikel gaat over iedereen. Een
   * metriekpagina met een kaart is het niet; daarvoor zou dezelfde keuze opnieuw moeten.
   */
  {
    key: 'rooms-per-person',
    code: 'ilc_lvho04',
    params: { unit: 'AVG', rskpovth: 'TOTAL', hhcomp: 'TOTAL' },
    fixed: { unit: 'AVG', rskpovth: 'TOTAL', hhcomp: 'TOTAL' },
    split: null,
    expect: 'Average number of rooms per person by type of household and income group from 2003',
    absurd: { min: 0, max: 10 },
    plausible: { min: 0.5, max: 3.5 },
  },
  {
    key: 'rooms-per-person-poor',
    code: 'ilc_lvho04',
    params: { unit: 'AVG', rskpovth: 'B_60', hhcomp: 'TOTAL' },
    fixed: { unit: 'AVG', rskpovth: 'B_60', hhcomp: 'TOTAL' },
    split: null,
    expect: 'Average number of rooms per person by type of household and income group from 2003',
    absurd: { min: 0, max: 10 },
    plausible: { min: 0.5, max: 3.5 },
  },
  {
    key: 'rooms-per-person-nonpoor',
    code: 'ilc_lvho04',
    params: { unit: 'AVG', rskpovth: 'A_60', hhcomp: 'TOTAL' },
    fixed: { unit: 'AVG', rskpovth: 'A_60', hhcomp: 'TOTAL' },
    split: null,
    expect: 'Average number of rooms per person by type of household and income group from 2003',
    absurd: { min: 0, max: 10 },
    plausible: { min: 0.5, max: 3.5 },
  },
  {
    key: 'unemployment',
    code: 'une_rt_m',
    /**
     * De eerste maandreeks op de site. `lastTimePeriod` houdt het venster op vijf jaar;
     * de hele reeks loopt terug tot 1983 en dat zijn 525 punten per land die niemand
     * leest. Seizoengecorrigeerd, want zonder correctie vergelijk je augustus in het
     * ene land met augustus in het andere en zie je vooral het toerisme.
     */
    params: { s_adj: 'SA', age: 'TOTAL', unit: 'PC_ACT', lastTimePeriod: 60 },
    fixed: { s_adj: 'SA', age: 'TOTAL', unit: 'PC_ACT' },
    split: SEX,
    expect: 'Unemployment by sex and age',
    /**
     * De nieuwste maand heeft bijna niemand: september 2026 telde 4 van de 38 gebieden,
     * augustus 34. Hieronder zakt het anker niet.
     */
    minCoverage: 25,
    // Een percentage van de beroepsbevolking, geen leeftijd; de globale band van 0-120
    // zou hier niets vangen.
    absurd: { min: 0, max: 60 },
    plausible: { min: 1, max: 30 },
  },

  /**
   * Dezelfde dataset, twee leeftijdsklassen, voor /unemployment/by-age/.
   *
   * Het is geen elfde en twaalfde metriek: ze staan niet in de catalogus en krijgen geen
   * eigen tint. Ze bestaan omdat de uitsplitsing die `age: 'TOTAL'` hierboven wegneemt
   * het grootste leeftijdseffect op deze site is — onder de 25 is de werkloosheid bijna
   * drie keer zo hoog — en omdat de ranglijst van landen er een andere volgorde door
   * krijgt.
   *
   * Drie dingen die per leeftijdsklasse verschillen en die de pagina moet afvangen:
   *
   *  - **De dekking.** Op 2026-08 had `TOTAL` 32 landen, `Y_LT25` 30 (Roemenië en
   *    Bosnië ontbreken) en `Y25-74` 31 (Italië ontbreekt). Een verhouding tussen de
   *    twee bestaat dus niet overal.
   *  - **De breuken.** `Y_LT25` draagt Tsjechië 2023-06 bovenop de twee die `TOTAL` ook
   *    heeft. Elke spec rekent daardoor zijn eigen vergelijkbare venster uit.
   *  - **Het anker.** `minCoverage` kiest per spec de nieuwste maand die genoeg landen
   *    haalt, en dat hoeft niet dezelfde maand te zijn.
   *
   * De grenzen hieronder zijn gemeten over het hele venster van zestig maanden en niet
   * geschat: jeugd loopt van 2,7 (Kroatië) tot 42,1 (Zweden), de groep daarboven van
   * 1,5 (Zwitserland) tot 16,5 (Zweden).
   */
  {
    key: 'unemployment-under25',
    code: 'une_rt_m',
    params: { s_adj: 'SA', age: 'Y_LT25', unit: 'PC_ACT', lastTimePeriod: 60 },
    fixed: { s_adj: 'SA', age: 'Y_LT25', unit: 'PC_ACT' },
    split: SEX,
    expect: 'Unemployment by sex and age',
    minCoverage: 25,
    absurd: { min: 0, max: 100 },
    plausible: { min: 1, max: 55 },
  },
  {
    key: 'unemployment-25to74',
    code: 'une_rt_m',
    params: { s_adj: 'SA', age: 'Y25-74', unit: 'PC_ACT', lastTimePeriod: 60 },
    fixed: { s_adj: 'SA', age: 'Y25-74', unit: 'PC_ACT' },
    split: SEX,
    expect: 'Unemployment by sex and age',
    minCoverage: 25,
    absurd: { min: 0, max: 60 },
    plausible: { min: 0.5, max: 25 },
  },
  {
    key: 'pension-age',
    code: 'lfso_23pens03',
    // De leeftijd waarop mensen daadwerkelijk een ouderdomspensioen gingen ontvangen,
    // niet de wettelijke leeftijd. Y_GE15, Y50-74 en Y_GE50 geven per land identieke
    // waarden, dus de breedste band; statinfo=AVG want MED is de mediaan.
    params: { statinfo: 'AVG', age: 'Y_GE15', unit: 'YR' },
    fixed: { statinfo: 'AVG', age: 'Y_GE15', unit: 'YR' },
    split: SEX,
    expect: 'Age at which the person started receiving an old-age pension',
    plausible: { min: 45, max: 75 },
  },
];

/**
 * Bewust niet gebouwd, met de reden erbij zodat niemand het opnieuw hoeft uit te
 * zoeken:
 *
 * - **Trouwleeftijd** (`tps00014`). Splitst via `indic_de` in `MAGEMAR1` en
 *   `FAGEMAR1`, de gemiddelde leeftijd bij het eerste huwelijk van mannen en van
 *   vrouwen. Er is geen gepubliceerd totaal. Dat zelf middelen zou een verzonnen
 *   statistiek zijn, dus de bouwer weigert een metriek zonder totaal.
 *
 * Kamers per persoon (`ilc_lvho04`) stond hier tot 5 december 2026: de dataset heeft
 * dimensies voor armoederisico en huishoudsamenstelling, en welke doorsnede de juiste is,
 * was nog niet gekozen. Voor het artikel over woninggrootte is die keuze gemaakt (zie
 * `rooms-per-person` hierboven); een metriekpagina is het niet geworden.
 */
export const NOT_BUILT = ['tps00014'];

export const metricByKey = (key) => METRICS.find((metric) => metric.key === key);
