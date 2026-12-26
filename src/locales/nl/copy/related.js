/**
 * De Nederlandse zinnen van "Waar dit cijfer aan vastzit".
 *
 * Tegenhanger van `src/locales/en/copy/related.js`, met dezelfde sleutels en dezelfde
 * gereedschapskist. Geen vertaling regel voor regel: een paar van deze zinnen loopt in
 * het Nederlands anders omdat de Engelse constructie hier niet werkt. "Where people
 * leave latest, households are fullest" is een parallelle vorm die het Nederlands niet
 * kent; daar staat nu een zin die hetzelfde zegt en wél Nederlands is.
 *
 * Elk cijfer komt door `show()` en staat dus met een komma.
 *
 * Zegt een zin dat twee cijfers samen op- of juist tegen elkaar in lopen, dan staat die
 * richting in DIRECTION in src/lib/related.js; zie het Engelse bestand.
 */
import { claim } from '../../../lib/claim.js';

export default {
  'leaving-home': {
    'household-size': ({ e, show, g }) =>
      `Waar jongeren later vertrekken, zijn de huishoudens meestal groter: in ${g.withArticle(e.high.name)} ligt dat punt op ${show('leaving-home', e.high.from)} ` +
      `en wonen er ${show('household-size', e.high.to)} mensen per huishouden, tegen ${show('household-size', e.low.to)} in ` +
      `${e.low.name}, waar de helft al op ${show('leaving-home', e.low.from)} weg is.`,

    'working-life': ({ e, show, g }) =>
      `Waar jongeren vroeg het huis uit gaan, is het werkzame leven meestal langer: ${g.withArticle(e.low.name, { capitalise: true })} combineert het vroegste vertrek uit huis ` +
      `(${show('leaving-home', e.low.from)}) met ${show('working-life', e.low.to)} jaar op de arbeidsmarkt, terwijl ` +
      `${e.high.name} ${show('leaving-home', e.high.from)} koppelt aan ${show('working-life', e.high.to)}.`,
  },

  'household-size': {
    'dwelling-size': ({ e, show }) =>
      `Een huishouden van ${show('household-size', e.high.from)} in ${e.high.name} heeft ${show('dwelling-size', e.high.to)} m² ` +
      `te delen; een van ${show('household-size', e.low.from)} in ${e.low.name} heeft ${show('dwelling-size', e.low.to)} m². ` +
      `Die pagina deelt het een door het ander.`,

    'leaving-home': ({ e, show }) =>
      `Grote huishoudens en laat vertrekken gaan samen: ${e.high.name} heeft ${show('household-size', e.high.from)} ` +
      `mensen per huishouden, en de helft van de jongeren woont er tot ${show('leaving-home', e.high.to)} nog thuis.`,
  },

  'dwelling-size': {
    'household-size': ({ e, show }) =>
      `Woonoppervlak zegt weinig zolang je niet weet met hoeveel mensen je het deelt: ${e.high.name} heeft de grootste woningen met ` +
      `${show('dwelling-size', e.high.from)} m², en er wonen ${show('household-size', e.high.to)} mensen in.`,

    wealth: ({ e, show }) =>
      `Waar de woningen groter zijn, bezitten huishoudens meestal meer: ${e.high.name} koppelt ` +
      `${show('dwelling-size', e.high.from)} m² aan een mediaan huishouden van ${show('wealth', e.high.to)}, tegen ` +
      `${show('dwelling-size', e.low.from)} m² en ${show('wealth', e.low.to)} in ${e.low.name}.`,

    'first-child': ({ e, show }) =>
      `Grotere woningen en latere eerste kinderen gaan meestal samen: ${e.high.name} zit op gemiddeld ` +
      `${show('dwelling-size', e.high.from)} m² met een eerste kind op ${show('first-child', e.high.to)}, tegen ` +
      `${show('dwelling-size', e.low.from)} m² en ${show('first-child', e.low.to)} in ${e.low.name}.`,
  },

  'working-life': {
    'working-hours': ({ e, show, g }) =>
      `Lange loopbanen gaan meestal samen met korte weken: ${g.withArticle(e.high.name, { capitalise: true })} verwacht ${show('working-life', e.high.from)} ` +
      `jaar op de arbeidsmarkt bij een week van ${show('working-hours', e.high.to)} uur, terwijl ${g.withArticle(e.low.name)} ` +
      `${show('working-life', e.low.from)} jaar verwacht bij ${show('working-hours', e.low.to)} uur.`,

    'pension-age': ({ e, show, g }) =>
      `Een lang werkzaam leven en een laat pensioen gaan samen: ${g.withArticle(e.high.name)} heeft ${show('working-life', e.high.from)} ` +
      `jaar op de arbeidsmarkt en een pensioen dat op ${show('pension-age', e.high.to)} begint; ${e.low.name} heeft ` +
      `${show('working-life', e.low.from)} jaar en ${show('pension-age', e.low.to)}.`,

    'retirement-age': ({ law: { copy, facts } }) =>
      `De wet bepaalt waar het kan eindigen. Voor mannen loopt de wettelijke leeftijd in ${facts.year} van ${copy.age(facts.low.men.age)} in ` +
      `${copy.list(facts.low.men.rows.map((row) => row.name))} tot ${copy.age(facts.high.men.age)} in ${facts.high.men.rows.length} landen.`,
  },

  'working-hours': {
    'working-life': ({ e, show, g }) => {
      claim(e.low.to > e.high.to, 'more than the country where the week runs longest');
      return (
        `Korte weken betekenen geen korte loopbanen. ${g.withArticle(e.low.name, { capitalise: true })} werkt ${show('working-hours', e.low.from)} uur ` +
        `en verwacht alsnog ${show('working-life', e.low.to)} jaar op de arbeidsmarkt — meer dan ${g.withArticle(e.high.name)}, ` +
        `waar de week ${show('working-hours', e.high.from)} uur duurt.`
      );
    },

    'leaving-home': ({ e, show, g }) =>
      `Waar de week langer is, gaan jongeren meestal later het huis uit: ${g.withArticle(e.high.name, { capitalise: true })} koppelt ` +
      `${show('working-hours', e.high.from)} uur aan ${show('leaving-home', e.high.to)}, ${g.withArticle(e.low.name)} ` +
      `${show('working-hours', e.low.from)} aan ${show('leaving-home', e.low.to)}.`,
  },

  unemployment: {
    'leaving-home': ({ cross, show, g }) => {
      const byAge = [...cross.rows].sort((a, b) => a.b - b.b);
      const early = byAge[0];
      const late = byAge[byAge.length - 1];
      return (
        `Een moeilijke arbeidsmarkt zou jongeren thuis moeten houden, en over deze ${cross.of} ` +
        `landen is daar niets van te zien. ${g.withArticle(early.name, { capitalise: true })} heeft het ` +
        `vroegste vertrek van deze landen, ${show('leaving-home', early.b)}, bij ` +
        `${show('unemployment', early.a)}% werkloosheid; ${late.name} het laatste, ` +
        `${show('leaving-home', late.b)}, bij ${show('unemployment', late.a)}%.`
      );
    },

    'working-life': ({ cross, show, g }) => {
      const byRate = [...cross.rows].sort((a, b) => a.a - b.a);
      const middle = byRate[Math.floor(byRate.length / 2)].a;
      const above = byRate.filter((row) => row.a >= middle);
      const counter = above.reduce((top, row) => (row.b > top.b ? row : top), above[0]);
      const lowest = byRate[0];
      return (
        `Werk zoeken telt nog steeds mee als deel van de beroepsbevolking, dus een hoog cijfer hier haalt ` +
        `niets af van het werkzame leven erachter. ${g.withArticle(counter.name, { capitalise: true })} verwacht ` +
        `${show('working-life', counter.b)} jaar op de arbeidsmarkt bij ${show('unemployment', counter.a)}% ` +
        `werkloosheid; ${g.withArticle(lowest.name)}, met het laagste cijfer hier op ` +
        `${show('unemployment', lowest.a)}%, verwacht ${show('working-life', lowest.b)}.`
      );
    },
  },

  'retirement-age': {
    'pension-age': ({ only, show, g }) =>
      `De wet is één ding. Op de vraag wanneer hun ouderdomspensioen echt begon, zeiden mensen in de Europese Unie gemiddeld ${show('pension-age', only.eu)}: ` +
      `van ${show('pension-age', only.low.total)} in ${g.withArticle(only.low.name)} tot ${show('pension-age', only.high.total)} in ${g.withArticle(only.high.name)}.`,

    'working-life': ({ only, show, g }) =>
      `De leeftijd aan het eind zegt niet hoeveel jaren eraan voorafgaan. Een 15-jarige in ${g.withArticle(only.high.name)} kan ` +
      `${show('working-life', only.high.total)} jaar op de arbeidsmarkt verwachten, een in ${g.withArticle(only.low.name)} ${show('working-life', only.low.total)}.`,

    'healthy-years': ({ only, show, g }) =>
      `En hoe lang blijven mensen gezond? Een baby die in ${g.withArticle(only.high.name)} geboren wordt, kan ${show('healthy-years', only.high.total)} gezonde jaren verwachten, ` +
      `een in ${g.withArticle(only.low.name)} ${show('healthy-years', only.low.total)}.`,
  },

  'pension-age': {
    'retirement-age': ({ law: { copy, facts } }) =>
      `Wat zegt de wet? In ${facts.year} is ${copy.age(facts.common.age)} de meest voorkomende wettelijke leeftijd, en in ${facts.stepCount} van de ${facts.of} landen staat een hogere al in de regels.`,

    'healthy-years': ({ crossings, show, g }) => {
      const cross = crossings('healthy-years', 'pension-age');
      return (
        `In ${cross.under} van deze ${cross.of} landen zijn de gezonde jaren op voordat het pensioen begint. Het ` +
        `grootste verschil staat in ${g.withArticle(cross.widest.name)}: ${show('healthy-years', cross.widest.a)} gezonde jaren ` +
        `tegen een pensioen dat op ${show('pension-age', cross.widest.b)} begint.`
      );
    },

    'working-life': ({ e, show, g }) =>
      `Latere pensioenen en langere werkzame levens gaan samen: ${g.withArticle(e.high.name, { capitalise: true })} koppelt een pensioen dat op ` +
      `${show('pension-age', e.high.from)} begint aan ${show('working-life', e.high.to)} jaar op de arbeidsmarkt, ` +
      `${g.withArticle(e.low.name)} ${show('pension-age', e.low.from)} aan ${show('working-life', e.low.to)}.`,
  },

  'healthy-years': {
    'pension-age': ({ crossings, show, g }) => {
      const cross = crossings('healthy-years', 'pension-age');
      return (
        `Gezonde jaren en pensioenleeftijd bewegen niet samen. In ${cross.under} van deze ${cross.of} landen zijn de ` +
        `gezonde jaren eerder op — in ${g.withArticle(cross.widest.name)} ${show('healthy-years', Math.abs(cross.widest.gap))} jaar eerder.`
      );
    },

    'working-life': ({ e, cross, show, g }) => {
      claim(cross.rows.filter((row) => row.b < e.high.to).length < 3, 'one of the shortest working lives');
      return (
        `${g.withArticle(e.high.name, { capitalise: true })} heeft de meeste gezonde jaren (${show('healthy-years', e.high.from)}) en een van de ` +
        `kortste werkzame levens (${show('working-life', e.high.to)} jaar); ${g.withArticle(e.low.name)} heeft de minste ` +
        `(${show('healthy-years', e.low.from)}) en verwacht ${show('working-life', e.low.to)} jaar op de arbeidsmarkt.`
      );
    },
  },

  'first-child': {
    'leaving-home': ({ crossings, show, g }) => {
      const cross = crossings('first-child', 'leaving-home');
      return (
        `In ${cross.under} van deze ${cross.of} landen ligt de gemiddelde leeftijd bij een eerste kind onder de leeftijd waarop de helft van de jongeren het huis uit is. ` +
        `${g.withArticle(cross.widest.name, { capitalise: true })} gaat daarin het verst: een eerste kind op ` +
        `${show('first-child', cross.widest.a)}, en het middelpunt voor het huis uit gaan op ${show('leaving-home', cross.widest.b)}.`
      );
    },

    'dwelling-size': ({ e, show, g }) => {
      claim(e.high.to > e.low.to, 'Later first children and larger homes tend to go together');
      return (
        `Latere eerste kinderen en grotere woningen gaan meestal samen: ${g.withArticle(e.high.name, { capitalise: true })} koppelt ` +
        `${show('first-child', e.high.from)} aan ${show('dwelling-size', e.high.to)} m², ${g.withArticle(e.low.name)} ` +
        `${show('first-child', e.low.from)} aan ${show('dwelling-size', e.low.to)} m².`
      );
    },
  },

  wealth: {
    'dwelling-size': ({ e, show }) =>
      `Waar het mediane huishouden meer bezit, zijn de woningen meestal groter: ${e.high.name}, met een mediaan huishouden van ` +
      `${show('wealth', e.high.from)}, heeft gemiddeld ${show('dwelling-size', e.high.to)} m² woonoppervlak; ${e.low.name}, ` +
      `met ${show('wealth', e.low.from)}, ${show('dwelling-size', e.low.to)} m².`,

    'household-size': ({ e, show }) =>
      `Vermogen wordt per huishouden geteld, dus de grootte van dat huishouden hoort bij het antwoord: in ${e.high.name} staan ` +
      `${show('household-size', e.high.to)} mensen achter ${show('wealth', e.high.from)}, in ${e.low.name} ` +
      `${show('household-size', e.low.to)} achter ${show('wealth', e.low.from)}.`,
  },
};
