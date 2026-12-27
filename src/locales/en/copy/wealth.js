/**
 * De Engelse zinnen van het vergelijkingsformulier op /wealth/.
 *
 * Deze zinnen draaien **in de browser**: de bezoeker vult een bedrag in en de hele
 * vergelijking over 21 landen gebeurt daar, zonder server. Tot 9 november 2026 stonden ze
 * uitgeschreven in het paginabestand, en sinds elke pagina per taal bestaat zou dat twee
 * keer zijn — twee versies van 350 regels gedrag die uiteen kunnen lopen.
 *
 * `src/components/WealthCompare.astro` kiest de taal uit `<html lang>` en geeft elke
 * functie alleen opgemaakte tekst: bedragen zijn al door `euro()` gegaan, verhoudingen
 * door `multiple()`. Zo kan de notatie van een getal hier niet meer afwijken van de
 * notatie op de pagina eromheen.
 *
 * TWEE BRONNEN, TWEE GROEPEN ZINNEN
 *
 * `country` hangt aan de kwartaalrekeningen, `age` aan de enquête: twee metingen die niet
 * hetzelfde meten (research/wealth-country-pages-plan.md §2b). Geen zin hier zet een cijfer uit de
 * ene groep in een zin van de andere. Les 5 uit CLAUDE.md, en op deze pagina staat het
 * verschil zelf ook uitgelegd.
 */
export default {
  errors: {
    countryMissing: 'Choose your country first.',
    amountMissing: 'Enter a figure for what your household is worth.',
    amountRange: 'Enter an amount between −€5 million and €100 million.',
    ageRange: 'Enter an age between 16 and 110, or leave that field empty.',
  },

  country: {
    /** Drie gevallen en niet twee: precies op de mediaan is niet "boven" met €0 verschil. */
    headline: ({ name, exact, above, g }) =>
      exact
        ? `Exactly the median household in ${g.withArticle(name)}`
        : above
          ? `Above the median household in ${g.withArticle(name)}`
          : `Below the median household in ${g.withArticle(name)}`,

    /**
     * De openingszin: eerst het eigen land, dan de andere. Alle uitersten hebben een eigen
     * vorm, want "nog steeds boven de mediaan in 0 van de landen" is onzin en dat is precies
     * wat er uit één sjabloonzin rolt. `others` telt het eigen land niet mee; tot 27 december
     * 2026 stond er "3 of the other 21 countries", en dat zijn er 20.
     */
    lead: ({ times, exact, aboveIn, others }) => {
      const there = exact
        ? 'Half of the households there have more, half have less.'
        : times
          ? `That is ${times} what the median household there has.`
          : 'That is less than the median household there has.';
      const elsewhere =
        aboveIn === 0
          ? `below the median in each of the other ${others} countries`
          : aboveIn === others
            ? `above the median in all ${others} other countries`
            : `above the median in ${aboveIn} of the other ${others} countries`;
      return `${there} The same amount is ${elsewhere}.`;
    },

    /** Alleen uitspraken die de data draagt: tussen welke twee groepsgemiddelden val je. */
    bracket: ({ beyond, belowLabel, belowValue, aboveLabel, aboveValue, name, g }) => {
      if (beyond) {
        return `Your amount is above the average of the top 20% of households in ${g.withArticle(name)} (${belowValue}). Beyond that point the published groups stop telling us anything useful — the top fifth stretches a very long way.`;
      }
      if (belowLabel && aboveLabel) {
        return `It sits between what the ${belowLabel} of households own on average (${belowValue}) and what the ${aboveLabel} own (${aboveValue}).`;
      }
      if (aboveLabel) {
        return `It sits below what the ${aboveLabel} of households own on average (${aboveValue}) — the bottom fifth of households in several countries owes more than it owns.`;
      }
      return '';
    },

    caption: ({ period }) =>
      `Net wealth of the median household per country, ${period}. White line: your amount. Colored bars: countries where it is above the median.`,
    chartTitle: 'Median household net wealth by country, with your amount marked',
  },

  age: {
    /** "75 and over" is in een paneelkop te lang; "75+" niet. */
    label: ({ band, name, g }) =>
      `Compared with ${band.replace(' and over', '+')} in ${g.withArticle(name)}`,
    headline: ({ above }) =>
      above ? 'Above the middle for your age group' : 'Below the middle for your age group',

    /** Wat de enquête over jouw groep zegt: het middelpunt, en het gemiddelde erboven. */
    lead: ({ name, band, median, times, aboveMean, mean, margin, g }) => {
      const half =
        `Half of households in ${g.withArticle(name)} whose reference person is ${band} ` +
        `are worth less than ${median}, half more.`;
      /** Zonder verhouding (nul of schuld) verwijst "It" nergens naar. */
      const where = times === null ? ' Your amount' : ` Your amount is ${times} that middle. It`;
      const average = aboveMean
        ? ` is above the average for the group too (${mean}) — a higher bar, because a handful of large fortunes pull every average up.`
        : ` is still below the average for that group (${mean}), which sits well above the middle because a handful of large fortunes pull it up.`;
      const give = margin ? ` The survey puts the middle at ${median} give or take ${margin}.` : '';
      return half + where + average + give;
    },

    /** De vorm van de curve in dit land, en of er wel een curve is om over te schrijven. */
    curve: ({ flat, name, peakLabel, peakValue, climb, youngestLabel, youngestValue, falls, oldestLabel, oldestValue, g }) => {
      if (flat) {
        return (
          `Age barely moves this figure in ${g.withArticle(name)}: the highest group ` +
          `(${peakLabel}) sits at ${peakValue}, only ${climb} the ` +
          `${youngestLabel} group. In most countries here that step is much larger.`
        );
      }
      const rise =
        `In ${g.withArticle(name)} the middle climbs from ${youngestValue} at ` +
        `${youngestLabel} to ${peakValue} at ${peakLabel} — ${climb} as much.`;
      const after = falls
        ? ` After that it falls back to ${oldestValue} by ${oldestLabel}.`
        : ' It is still climbing in the oldest group, which is unusual: in most countries here it has already turned down.';
      return rise + after;
    },

    /** Waar dit vandaan komt, en waarom het niet naast het paneel erboven mag liggen. */
    source: ({ wave, name, fieldwork, g }) =>
      `ECB Household Finance and Consumption Survey, wave ${wave}. Fieldwork in ` +
      `${g.withArticle(name)} ran ${fieldwork}. The survey is measured differently and at a different ` +
      'moment from the quarterly accounts in the panel below, so these figures sit at a different level ' +
      '— the two are not comparable with each other.',

    caption: ({ name, g }) =>
      `Net wealth in ${g.withArticle(name)} by age of the reference person. Bar: the middle household. ` +
      'Dashed line: the average. White line: your amount.',
    chartTitle: 'Net wealth by age of the reference person, with your amount marked',
  },

  /** Het woord bij de markering van je eigen bedrag in beide grafieken. */
  you: 'you',

  tryExample: ({ name, amount, g }) =>
    `Try the median household in ${g.withArticle(name)} (${amount}).`,

  share: {
    lines: ({ aboveIn, total, name, median, url, g }) => [
      `My household would sit above the median in ${aboveIn} of ${total} European countries.`,
      `In ${g.withArticle(name)} the median household is worth ${median}.`,
      url,
    ],
    copied: 'Copied',
    prompt: 'Copy your result:',
  },
};
