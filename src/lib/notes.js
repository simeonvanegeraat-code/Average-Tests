/**
 * De artikelen op /notes/.
 *
 * Eén regel per stuk. De balk, het mega menu, de voet en de overzichtspagina lezen
 * hieruit, zodat een nieuw artikel vanzelf overal verschijnt en er nooit meer een
 * pagina staat waar vanaf de rest van de site geen route naartoe loopt.
 *
 * In `teaser` staan bewust geen cijfers. Elk getal op deze site komt uit de data
 * (regel 5 in CLAUDE.md), en een samenvatting die met de hand "17,5" noemt is
 * precies het achtergebleven getal dat niemand ziet als Eurostat bijpubliceert.
 * De cijfers staan in het artikel zelf, waar ze uit `break-story.js` komen.
 *
 * Nieuw artikel toevoegen: een regel hier en een bestand in `src/pages/notes/`.
 * De nieuwste bovenaan. Geef hem drie vervolgartikelen in `next`, en zet hem zelf bij minstens
 * twee andere in dat lijstje; anders stopt de build (zie nextNotes() onderaan).
 */

import { monthName } from './period.js';
import { DEFAULT_LOCALE } from './locales.js';

/**
 * De tekst van een artikel staat per taal, want dit is redactie en geen label.
 *
 * Tot 4 november 2026 stond `NOTES` als moduleconstante met alleen Engels erin, en dat
 * stond dus ook op /nl/, in het megamenu, in de voet en op /nl/notes/. Zelfde fout als
 * CATALOGUE, METHODOLOGY en related.js hadden: wat op moduleniveau staat kan geen taal
 * kennen.
 *
 * De Nederlandse kop is geen vertaling van de Engelse. "Why you cannot compare Eurostat
 * figures across 2021" is een bewering; het Nederlands wordt sterker als het de vraag
 * stelt die de lezer zelf heeft.
 */
const ENTRIES = [
  {
    /*
     * Het eerste artikel over een jaar dat nog moet beginnen (26 december 2026). Rond 1 januari
     * zoekt iedereen wat er verandert, en een overzicht van de pensioenleeftijden van 2027 bestond
     * nog niet. Het is met de hand gelezen in veertien wetten; zie data/sources.md.
     */
    slug: 'retirement-age-2027',
    path: '/notes/retirement-age-2027/',
    next: ['pension-age-europe', 'pension-later-working-life-longer', 'healthy-life-years-europe-gap'],
    metric: 'retirement-age',
    /** Een eigen kaart op het overzicht, in plaats van die van de metriek. */
    map: 'retirement-age-2027',
    hue: 80,
    published: '2026-12-26',
    langs: ['en', 'nl'],
    text: {
      en: {
        title: 'Where the retirement age goes up in 2027',
        card: 'Retirement age: what changes in 2027',
        teaser: 'Country by country: the old age and the new one, for whom it counts and from when. Most countries add a few months, one adds a whole year, and each age links to the law it comes from.',
      },
      nl: {
        title: 'Waar de pensioenleeftijd in 2027 omhooggaat',
        card: 'Pensioenleeftijd: wat er in 2027 verandert',
        teaser:
          'Per land de oude en de nieuwe leeftijd, voor wie die geldt en vanaf wanneer. De meeste ' +
          'landen doen er een paar maanden bij, één land een heel jaar, en bij elke leeftijd staat ' +
          'de wet waar hij uit komt.',
      },
    },
  },
  {
    /*
     * Het derde artikel over twee metrieken (15 december 2026). Van alle paren met
     * minstens twintig landen heeft dit de hoogste r (0,79), en het is een van de vijf die
     * elke controle van regel 22 met minstens 0,5 doorstaan. De y-as is niet de wettelijke
     * pensioenleeftijd maar de leeftijd waarop mensen zeggen een pensioen te zijn gaan
     * ontvangen; dat staat in de tekst, want het is precies wat een lezer verkeerd leest.
     */
    slug: 'pension-later-working-life-longer',
    path: '/notes/pension-later-working-life-longer/',
    next: ['retirement-age-2027', 'pension-age-europe', 'working-life-longer-europe'],
    pair: ['working-life', 'pension-age'],
    hue: 280,
    published: '2026-12-15',
    langs: ['en', 'nl'],
    text: {
      en: {
        title: 'Where working lives are longest, pensions start latest',
        card: 'Long careers, late pensions',
        teaser: 'Put the length of the working life next to the age people began drawing a pension, and most countries line up the same way. Which ones really break the pattern, which only just do, and why the two figures are not one thing.',
      },
      nl: {
        title: 'Waar het werkzame leven het langst is, begint het pensioen het laatst',
        card: 'Lange loopbanen, late pensioenen',
        teaser:
          'Zet de duur van het werkzame leven naast de leeftijd waarop mensen een pensioen ' +
          'gingen ontvangen, en de meeste landen ordenen zich dezelfde kant op. Welke landen ' +
          'het patroon echt breken, welke maar net, en waarom de twee cijfers niet één ding zijn.',
      },
    },
  },
  /*
   * Het eerste artikel over twee metrieken, 5 december 2026. Geen `metric` maar `pair`:
   * beide metriekpagina's tonen er een kaartje naar (pairNotesFor hieronder), en
   * noteForMetric() vindt het niet, zodat het artikel over de metriek zelf zijn plek houdt.
   */
  {
    slug: 'leaving-home-early-longer-working-life',
    path: '/notes/leaving-home-early-longer-working-life/',
    next: ['leaving-home-europe-converging', 'pension-later-working-life-longer', 'first-child-mothers-older'],
    pair: ['leaving-home', 'working-life'],
    hue: 262,
    published: '2026-12-05',
    langs: ['en', 'nl'],
    text: {
      en: {
        title: 'Where young Europeans leave home earliest, working lives are longest',
        card: 'Leaving home and working life',
        teaser: 'Put the age young people leave home next to the length of the working life, and most countries line up the same way, inside the EU as well as outside it. Who fits the pattern, who breaks it, and what it cannot tell you.',
      },
      nl: {
        title: 'Waar Europese jongeren het vroegst het huis uit gaan, duurt het werkzame leven het langst',
        card: 'Het huis uit en het werkzame leven',
        teaser:
          'Zet de leeftijd waarop jongeren het huis uit gaan naast de duur van het werkzame ' +
          'leven, en de meeste landen ordenen zich dezelfde kant op, binnen de EU en erbuiten. ' +
          'Wie past, wie breekt, en wat het niet zegt.',
      },
    },
  },
  {
    slug: 'shorter-working-week-longer-working-life',
    path: '/notes/shorter-working-week-longer-working-life/',
    next: ['working-week-usual-actual-hours', 'leaving-home-early-longer-working-life', 'working-life-longer-europe'],
    pair: ['working-hours', 'working-life'],
    hue: 310,
    published: '2026-12-05',
    langs: ['en', 'nl'],
    text: {
      en: {
        title: "Europe's shortest working weeks come with the longest working lives",
        card: 'Short weeks, long careers',
        teaser: 'Put the working week next to the working life and the countries line up the opposite way to what you might expect. Who fits the pattern, who breaks it, and what it cannot tell you.',
      },
      nl: {
        title: 'De kortste werkweken van Europa gaan samen met het langste werkzame leven',
        card: 'De werkweek en het werkzame leven',
        teaser:
          'Landen met korte werkweken werken niet minder over een hele loopbaan — ze brengen ' +
          'juist meer jaren op de arbeidsmarkt door. Wie in het patroon past, wie niet, en ' +
          'waarom de twee niet te vermenigvuldigen zijn.',
      },
    },
  },
  /*
   * Tien artikelen per metriek, 21 november 2026: elk bespreekt de nieuwste cijfers van één
   * metriek en linkt ernaar. Schrijfregels in research/writing-rules.md, cijfers uit
   * src/lib/articles.js. Ze staan in de volgorde van de levenslijn.
   */
  {
    slug: 'leaving-home-europe-converging',
    path: '/notes/leaving-home-europe-converging/',
    next: ['eurostat-2021-series-break', 'leaving-home-early-longer-working-life', 'household-size-europe'],
    /** De metriek waar het over gaat; de metriekpagina toont er een kaartje naar. */
    metric: 'leaving-home',
    hue: 262,
    published: '2026-11-21',
    /** Engels en Nederlands; zie availableIn() hieronder. */
    langs: ['en', 'nl'],
    text: {
      en: {
        title: "Europe's leaving-home age is flat. Its countries are not",
        card: "Leaving home: countries converge",
        teaser: "The European figure has barely moved since the survey was rebuilt, but the distance between the earliest and the latest country has shrunk. Who moved, and what the figures cannot tell you.",
      },
      nl: {
        title: 'Het Europese cijfer staat stil. De landen erachter niet',
        card: 'Landen kruipen naar elkaar toe',
        teaser:
          'Het Europese cijfer voor het huis uit gaan beweegt al jaren nauwelijks. Daarachter ' +
          'komen de landen juist naar elkaar toe: wie laat vertrekt gaat eerder, wie vroeg ' +
          'vertrekt gaat later.',
      },
    },
  },
  {
    slug: 'household-size-europe',
    path: '/notes/household-size-europe/',
    next: ['home-size-europe-square-feet', 'leaving-home-europe-converging', 'first-child-mothers-older'],
    /** De metriek waar het over gaat; de metriekpagina toont er een kaartje naar. */
    metric: 'household-size',
    hue: 25,
    published: '2026-11-21',
    /** Engels en Nederlands; zie availableIn() hieronder. */
    langs: ['en', 'nl'],
    text: {
      en: {
        title: "Europe's households, from the smallest to the largest",
        card: "How big is a household?",
        teaser: "Average household size in every European country, and what is left once you divide a home by the people living in it.",
      },
      nl: {
        title: 'De huishoudens van Europa, en de ruimte die ieder mens overhoudt',
        card: 'Hoe groot een huishouden is',
        teaser:
          'Het gemiddelde huishouden verschilt per land maar een fractie van een persoon, en ' +
          'toch verandert dat alles: minder huishoudens voor dezelfde bevolking, en minder ' +
          'vierkante meter per mens.',
      },
    },
  },
  {
    slug: 'home-size-europe-square-feet',
    path: '/notes/home-size-europe-square-feet/',
    next: ['household-size-europe', 'household-wealth-growth-europe', 'first-child-mothers-older'],
    /** De metriek waar het over gaat; de metriekpagina toont er een kaartje naar. */
    metric: 'dwelling-size',
    hue: 350,
    published: '2026-11-21',
    /** Engels en Nederlands; zie availableIn() hieronder. */
    langs: ['en', 'nl'],
    text: {
      en: {
        title: "How much bigger the homes of Europe's richest fifth are",
        card: "Home size by income",
        teaser: "In every European country the richest fifth have the bigger homes, but by very different margins. In square metres and square feet, plus what a second Eurostat table says about room per person.",
      },
      nl: {
        title: 'Het rijkste vijfde woont groter, in elk Europees land',
        card: 'Woninggrootte en inkomen',
        teaser:
          'In elk land van de tabel woont het rijkste vijfde groter dan het armste. Wat ' +
          'verschilt is hoevéél groter — en het verschil tussen landen is nog groter dan dat ' +
          'binnen één land.',
      },
    },
  },
  {
    slug: 'working-life-longer-europe',
    path: '/notes/working-life-longer-europe/',
    next: ['pension-later-working-life-longer', 'healthy-life-years-europe-gap', 'shorter-working-week-longer-working-life'],
    /** De metriek waar het over gaat; de metriekpagina toont er een kaartje naar. */
    metric: 'working-life',
    hue: 145,
    published: '2026-11-21',
    /** Engels en Nederlands; zie availableIn() hieronder. */
    langs: ['en', 'nl'],
    text: {
      en: {
        title: "Working lives are longer in almost every European country",
        card: "Working lives keep growing",
        teaser: "One of the few European series without a single break shows working life growing almost everywhere. Where it grew most, and where women work longer than men.",
      },
      nl: {
        title: 'Het werkzame leven werd langer in bijna elk Europees land',
        card: 'Het werkzame leven werd langer',
        teaser:
          'Weinig Europese cijfers bewegen zo eensgezind: een reeks zonder één enkele breuk, en ' +
          'in vrijwel elk land dezelfde richting. Waar het het meest opschoof, en wat het ' +
          'cijfer niet is.',
      },
    },
  },
  {
    slug: 'working-week-usual-actual-hours',
    path: '/notes/working-week-usual-actual-hours/',
    next: ['shorter-working-week-longer-working-life', 'unemployment-highest-rate-europe', 'eurostat-2021-series-break'],
    /** De metriek waar het over gaat; de metriekpagina toont er een kaartje naar. */
    metric: 'working-hours',
    hue: 310,
    published: '2026-11-21',
    /** Engels en Nederlands; zie availableIn() hieronder. */
    langs: ['en', 'nl'],
    text: {
      en: {
        title: "Europe's full-time week varies far less than its average",
        card: 'The full-time week',
        teaser: "The shortest average working weeks in Europe are not short full-time weeks. What part-time work does to the averages, who works part-time, and how Eurostat counts it.",
      },
      nl: {
        title: 'De voltijdweek verschilt nauwelijks; deeltijdwerk maakt het gat',
        card: 'Voltijd, deeltijd en de werkweek',
        teaser:
          'Binnen de EU scheelt een voltijdweek maar een paar uur. Het gemiddelde over iedereen ' +
          'die werkt verschilt meer dan twee keer zoveel, en dat verschil is deeltijdwerk. ' +
          'Plus: gebruikelijke tegen werkelijke uren.',
      },
    },
  },
  {
    slug: 'unemployment-highest-rate-europe',
    path: '/notes/unemployment-highest-rate-europe/',
    next: ['working-week-usual-actual-hours', 'working-life-longer-europe', 'household-wealth-growth-europe'],
    /** De metriek waar het over gaat; de metriekpagina toont er een kaartje naar. */
    metric: 'unemployment',
    hue: 175,
    published: '2026-11-21',
    /** Engels en Nederlands; zie availableIn() hieronder. */
    langs: ['en', 'nl'],
    text: {
      en: {
        // Finland en Spanje staan hier met de hand. De eerste claim() in het artikel bewaakt ze.
        title: "Finland now has the highest unemployment rate in the EU",
        card: "Finland has passed Spain",
        teaser: "Spain was at the top of the EU's unemployment list for years. Finland has gone past it, though not among people aged 25 and over. The two countries month by month.",
      },
      nl: {
        title: 'Finland heeft nu de hoogste werkloosheid van de EU',
        card: 'Finland is Spanje voorbij',
        teaser:
          'Spanje stond jarenlang bovenaan. Finland is er nu voorbij, al geldt dat niet voor ' +
          'mensen vanaf 25 jaar. De twee landen maand na maand, en waar Nederland staat.',
      },
    },
  },
  {
    slug: 'pension-age-europe',
    path: '/notes/pension-age-europe/',
    next: ['retirement-age-2027', 'pension-later-working-life-longer', 'healthy-life-years-europe-gap'],
    /** De metriek waar het over gaat; de metriekpagina toont er een kaartje naar. */
    metric: 'pension-age',
    /** Ook bij de wettelijke leeftijd: dit artikel zegt juist wat daar het verschil mee is. */
    alsoOn: ['retirement-age'],
    hue: 280,
    published: '2026-11-21',
    /** Engels en Nederlands; zie availableIn() hieronder. */
    langs: ['en', 'nl'],
    text: {
      en: {
        title: "The age Europeans actually start drawing a pension",
        card: "The real pension age",
        teaser: "Not the age in the law, but the age people say they started receiving an old-age pension, in every country, and what that figure can and cannot tell you.",
      },
      nl: {
        title: 'Wanneer Europeanen werkelijk een pensioen gingen ontvangen',
        card: 'Niet de wettelijke pensioenleeftijd',
        teaser:
          'Discussies gaan over de leeftijd die de wet noemt. Dit cijfer is iets anders: de ' +
          'leeftijd waarop mensen hun ouderdomspensioen daadwerkelijk gingen ontvangen, met ' +
          'vervroegd pensioen erin.',
      },
    },
  },
  {
    slug: 'healthy-life-years-europe-gap',
    path: '/notes/healthy-life-years-europe-gap/',
    next: ['pension-age-europe', 'working-life-longer-europe', 'first-child-mothers-older'],
    /** De metriek waar het over gaat; de metriekpagina toont er een kaartje naar. */
    metric: 'healthy-years',
    hue: 205,
    published: '2026-11-21',
    /** Engels en Nederlands; zie availableIn() hieronder. */
    langs: ['en', 'nl'],
    text: {
      en: {
        title: "Healthy life years: the gap between European countries",
        card: "The gap in healthy years",
        teaser: "How many years without a limiting health problem a newborn can expect, country by country, and where that figure moved over the last year.",
      },
      nl: {
        title: 'Het gat in gezonde levensjaren binnen Europa',
        card: 'Het gat in gezonde jaren',
        teaser:
          'Tussen het hoogste en het laagste land in Europa zit meer verschil in gezonde ' +
          'levensjaren dan in levensverwachting. Wat er in het Europese cijfer gebeurde, en ' +
          'waarom de data niet zegt waarom.',
      },
    },
  },
  {
    slug: 'first-child-mothers-older',
    path: '/notes/first-child-mothers-older/',
    next: ['leaving-home-europe-converging', 'household-size-europe', 'healthy-life-years-europe-gap'],
    /** De metriek waar het over gaat; de metriekpagina toont er een kaartje naar. */
    metric: 'first-child',
    hue: 50,
    published: '2026-11-21',
    /** Engels en Nederlands; zie availableIn() hieronder. */
    langs: ['en', 'nl'],
    text: {
      en: {
        title: "First-time mothers got older across Europe",
        card: "Mothers are older at their first child",
        teaser: "The average age of mothers at their first child rose in almost every country in a single year. Where it rose most, and why this note compares one year rather than ten.",
      },
      nl: {
        title: 'Moeders kregen hun eerste kind later, in heel Europa',
        card: 'Moeders zijn ouder bij hun eerste kind',
        teaser:
          'De leeftijd van moeders bij hun eerste kind ging in bijna elk land omhoog, in één ' +
          'jaar. Waar hij het hardst steeg, en waarom dit artikel één jaar vergelijkt en geen ' +
          'tien.',
      },
    },
  },
  {
    slug: 'household-wealth-growth-europe',
    path: '/notes/household-wealth-growth-europe/',
    next: ['home-size-europe-square-feet', 'unemployment-highest-rate-europe', 'pension-age-europe'],
    /** De metriek waar het over gaat; de metriekpagina toont er een kaartje naar. */
    metric: 'wealth',
    hue: 110,
    published: '2026-11-21',
    /** Engels en Nederlands; zie availableIn() hieronder. */
    langs: ['en', 'nl'],
    text: {
      en: {
        title: "Where the middle household got richer fastest",
        card: "Wealth: who got richer",
        teaser: "How the wealth of the middle household changed in each country the ECB covers, over the same quarters, in nominal euros, and why growth and level tell different stories.",
      },
      nl: {
        title: 'Waar het middelste huishouden het snelst rijker werd',
        card: 'Groei van het huishoudvermogen',
        teaser:
          'Het vermogen van het middelste huishouden ging in de meeste landen omhoog, maar niet ' +
          'overal even hard. Groei en niveau lopen bovendien niet gelijk op, en in nominale ' +
          'euro’s zit ook inflatie.',
      },
    },
  },
  {
    slug: 'eurostat-2021-series-break',
    path: '/notes/eurostat-2021-series-break/',
    next: ['leaving-home-europe-converging', 'working-week-usual-actual-hours', 'unemployment-highest-rate-europe'],
    /** De tint van de metriek waar het artikel over gaat, uit STAGES in hue.js. */
    hue: 262,
    published: '2026-10-25',
    text: {
      en: {
        /** De volledige kop, voor de overzichtspagina en de voet. */
        title: 'Why you cannot compare Eurostat figures across 2021',
        /** Kort genoeg voor een kaart in het mega menu. */
        card: 'Why 2021 breaks the series',
        teaser:
          'The European Labour Force Survey was rebuilt in 2021, and almost every series ' +
          'breaks there. Eurostat flags it, but a flag does not stop anyone drawing a line ' +
          'straight through it. What that does to a chart, and why a footnote was not enough.',
      },
      nl: {
        title: 'Waarom je Eurostat-cijfers niet over 2021 heen kunt vergelijken',
        card: 'Waarom 2021 de reeks breekt',
        teaser:
          'De Europese arbeidskrachtenenquête is in 2021 opnieuw opgebouwd, en vrijwel elke ' +
          'reeks breekt daar. Eurostat markeert dat, maar een markering houdt niemand tegen ' +
          'die er een lijn door trekt. Wat dat met een grafiek doet, en waarom een voetnoot ' +
          'niet genoeg was.',
      },
    },
  },
];

/**
 * De artikelen in één taal, met hun tekst al op zijn plek.
 *
 * Een taal zonder eigen tekst valt terug op de standaardtaal — een Engelse kop is beter
 * dan een lege, en `validate-i18n.mjs` is de plek die het gat hoort te melden.
 */
const perLang = new Map();

/**
 * In welke talen een artikel bestaat. Zonder `langs` in alle talen, zoals het eerste.
 *
 * De tien artikelen per metriek van 21 november 2026 zijn er eerst alleen in het Engels.
 * Zonder deze filter stonden ze ook op /nl/notes/ en in het Nederlandse menu, met een
 * link naar /nl/notes/<slug>/ — een pagina die niet bestaat.
 */
const availableIn = (entry, lang) => !entry.langs || entry.langs.includes(lang);

export function notes(lang = DEFAULT_LOCALE) {
  let found = perLang.get(lang);
  if (!found) {
    found = ENTRIES.filter((entry) => availableIn(entry, lang)).map(({ text, ...rest }) => ({
      ...rest,
      ...(text[lang] ?? text[DEFAULT_LOCALE]),
    }));
    perLang.set(lang, found);
  }
  return found;
}

/** Het artikel over één metriek, in deze taal, of null. Voor het kaartje op de metriekpagina. */
export function noteForMetric(key, lang = DEFAULT_LOCALE) {
  return notes(lang).find((note) => note.metric === key || note.alsoOn?.includes(key)) ?? null;
}

/**
 * De artikelen die deze metriek naast een andere zetten, in deze taal. Voor het kaartje op
 * beide metriekpagina's; een artikel over één metriek heeft `metric`, een over twee `pair`.
 *
 * Een artikel met deze metriek in `alsoOn` hoort er ook bij, zodra een ander artikel de eerste plek
 * heeft: op /retirement-age/ staat dat over 2027 bovenaan, en het artikel over wanneer pensioenen
 * echt ingaan zou daar anders verdwijnen.
 */
export function pairNotesFor(key, lang = DEFAULT_LOCALE) {
  const first = noteForMetric(key, lang);
  return notes(lang).filter((note) => note.pair?.includes(key) || (note !== first && note.alsoOn?.includes(key)));
}

/**
 * Drie artikelen om hierna te lezen, in de taal van de pagina (26 december 2026).
 *
 * Tot dan eindigde elk artikel zonder weg naar een volgend artikel. De keuze is met de hand
 * gemaakt (`next`): welk stuk een goed vervolg is, weet een redacteur beter dan een formule. De
 * controle hieronder bewaakt wat een mens vergeet: een naam die niet bestaat, een artikel dat
 * naar zichzelf wijst, en een artikel waar bijna niemand naar wijst.
 */
export function nextNotes(path, lang = DEFAULT_LOCALE) {
  const here = ENTRIES.find((entry) => entry.path === path);
  const all = notes(lang);
  return (here?.next ?? []).map((slug) => all.find((note) => note.slug === slug)).filter(Boolean);
}

for (const { slug, next = [] } of ENTRIES) {
  const unknown = next.filter((to) => to === slug || !ENTRIES.some((entry) => entry.slug === to));
  const linkedFrom = ENTRIES.filter((entry) => entry.next?.includes(slug)).length;
  if (next.length !== 3 || unknown.length > 0 || linkedFrom < 2) {
    throw new Error(
      `src/lib/notes.js, "${slug}": drie vervolgartikelen nodig (nu ${next.length}), onbekend of zichzelf: ` +
        `${unknown.join(', ') || 'geen'}, en minstens twee andere artikelen moeten hierheen wijzen (nu ${linkedFrom}).`,
    );
  }
}

/** Waar een artikel over gaat, als labels: één metriek, twee, of geen (dan gaat het over de methode). */
export const noteMetrics = (note) => note.pair ?? (note.metric ? [note.metric] : []);

/** De kaartjes bij een artikel op het overzicht: zijn eigen kaart, of die van zijn metrieken. */
export const noteMaps = (note) => (note.map ? [note.map] : noteMetrics(note));

/** De talen waarin het artikel op dit pad bestaat, voor de taalkiezer en hreflang. */
export function noteLanguages(path) {
  return ENTRIES.find((entry) => entry.path === path)?.langs ?? null;
}

/** Waar "Notes" in de balk en in het paneel heen wijst. */
export const NOTES_LINK = '/notes/';

/** "2026-10-25" wordt "25 October 2026". */
export function noteDate(iso, { locale } = {}) {
  const [year, month, day] = String(iso).split('-').map(Number);
  if (!year || !month || !day) return iso;
  return `${day} ${monthName(month, { locale })} ${year}`;
}
