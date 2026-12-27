/**
 * De beschrijving van het vermogen per huishouden, voor de bovenkant van /wealth/.
 *
 * Vermogen komt van de ECB en heeft in `data/wealth/` een eigen vorm (`area`, `median`,
 * `period`). `src/lib/pages/wealth-index.js` zet die om naar de vorm die StageMap kent. Hier
 * staat, net als bij de andere metrieken, alleen wat er per metriek verschilt.
 *
 * Drie dingen die de metrieken van Eurostat niet hebben:
 *
 * - `money`: een bedrag in duizenden euro's ("€159k", en op de kaart zelf "159") in plaats van een
 *   getal met decimalen en een eenheid erachter. De opmaak staat in src/lib/wealth.js.
 * - `area` en `words.euName`: het Europese cijfer is dat van de eurozone. Een cijfer voor de EU
 *   publiceert de ECB niet, en Hongarije staat wel in de lijst.
 * - `facts`: de drie vakjes in het paneel, waar andere pagina's mannen en vrouwen hebben. Het
 *   zijn gemiddelden en het grote getal erboven is de mediaan, dus dat staat in elk vakje.
 *
 * Alles hier is plat: geen functies, zodat de beschrijving door het JSON-blok naar de browser
 * kan en server en client met dezelfde configuratie rekenen.
 */
import { STAGES } from '../hue.js';

const wealth = {
  key: 'wealth',
  label: 'Wealth',
  path: '/wealth/',
  hue: STAGES.money,
  sourceName: 'the ECB',

  money: true,
  decimals: 0,
  unit: 'per household',

  area: 'EA',
  facts: ['mean', 'homeowners', 'renters'],

  /** De klassen van de kaart en van de kaartafbeelding (src/lib/map-images.js). */
  bands: [
    { until: 75000, label: 'under 75000 euros' },
    { until: 125000, label: '75000 to 125000 euros' },
    { until: 175000, label: '125000 to 175000 euros' },
    { until: 250000, label: '175000 to 250000 euros' },
    { until: 400000, label: '250000 to 400000 euros' },
    { until: Infinity, label: '400000 euros and over' },
  ],

  lenses: [{ key: 'total', label: 'Everyone', who: 'households' }],

  words: {
    legend: 'Net wealth of the median household, in thousands of euros',
    low: 'Lowest',
    high: 'Highest',
    comparative: 'lowest',
    above: 'more',
    below: 'less',
    mapSubject: 'net wealth of the median household',
    euName: 'Euro area',
    euFigure: 'the euro area figure',
    euNote: "The ECB's figure for the euro area, for the household in the middle.",
    mean: 'Average, all',
    homeowners: 'Average, owners',
    renters: 'Average, renters',
  },
};

export default wealth;
