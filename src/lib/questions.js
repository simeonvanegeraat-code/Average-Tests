/**
 * De vragen die mensen over een metriek stellen, met een antwoord dat uit de data rekent.
 *
 * Waarom dit bestaat (4 december 2026, research/adsense-ready-plan.md): Search Console laat
 * zien dat de site vertoond wordt op zoekopdrachten als "longest working hours in europe" en
 * "average family size in europe", en dat geen pagina die vraag in één zin beantwoordt. De
 * kaart en de tabel bevatten het antwoord, maar een lezer moet het er zelf uithalen.
 *
 * DRIE REGELS DIE HIER IN DE CODE ZITTEN EN NIET IN DE TEKST
 *
 * 1. **Elk getal komt uit dezelfde functies als de pagina zelf** (`articleFacts` in
 *    articles.js, `unemploymentByAgePage` voor de jongeren), dus een antwoord schuift mee als
 *    de bron bijwerkt.
 * 2. **Een "ja" of "nee" rekent zichzelf uit.** "Do men work more paid hours than women?"
 *    krijgt het antwoord dat de telling geeft, niet het antwoord dat vandaag klopt. Hetzelfde
 *    voor elke richting ("later", "longer", "more").
 * 3. **Een gedeelde eerste plaats is een gedeelde eerste plaats.** Bij huishoudgrootte staan
 *    Türkiye, Albanië en Slowakije alle drie op 3,1; alleen de eerste noemen zou de
 *    sorteervolgorde een bewering maken. `end()` neemt de gelijke waarden mee.
 *
 * En de vraag die bijna elke zoeker eigenlijk stelt: welk land van de EU. De ranglijsten
 * tellen kandidaat-lidstaten en EVA-landen mee (CLAUDE.md, les 3 gaat over aggregaten, dit is
 * het spiegelbeeld). Staat er aan een uiteinde geen EU-land, dan noemt het antwoord ook het
 * EU-land dat daar staat.
 *
 * Alleen Engels. Voor een andere taal geeft `questionsFor` een lege lijst en laat de pagina
 * het blok weg: liever geen vragen dan Engelse vragen op een Nederlandse pagina.
 *
 * Alleen op de server: dit leest de databestanden.
 */
import { articleFacts, named, andList } from './articles.js';
import { withArticle } from './grammar.js';
import { isEuMember } from './eu.js';
import { currentCountries, genderGap, formatValue } from './metric.js';
import { periodLabel } from './period.js';
import { DEFAULT_LOCALE } from './locales.js';
import { unemploymentByAgePage } from './pages/unemployment-by-age.js';
import { localise } from './country-names.js';
import { retirementAge, age as legalAge } from './retirement-age.js';
import { weekFacts } from './full-time.js';
import { homeIncomeFacts } from './home-income.js';
import rawRetirement from '../../data/retirement-age/index.json';

/** "the Netherlands" midden in een zin, "The Netherlands" aan het begin. */
const W = (name) => withArticle(name);
const Cap = (name) => withArticle(name, { capitalise: true });

/** "all 34" of "33 of the 34". */
const share = (part, of) => (part === of ? `all ${of}` : `${part} of the ${of}`);

/**
 * Eén uiteinde van de ranglijst, met gelijke waarden erbij, en de drie landen daarna.
 *
 * Ook `next` loopt door over een gelijke waarde: "Spain (31.5) and Switzerland (31.3)"
 * terwijl Liechtenstein ook op 31,3 staat, laat een land weg om de lengte van een zin.
 */
function end(rows, which) {
  const sorted = [...rows].sort((a, b) => (which === 'high' ? b.total - a.total : a.total - b.total));
  if (!sorted.length) return null;
  const lead = sorted.filter((c) => c.total === sorted[0].total);
  let stop = Math.min(lead.length + 3, sorted.length);
  while (stop < sorted.length && sorted[stop].total === sorted[stop - 1].total) stop += 1;
  return { lead, value: sorted[0].total, next: sorted.slice(lead.length, stop), sorted };
}

/** "Croatia" of "Türkiye, Albania and Slovakia", met hoofdletter vooraan. */
const leadNames = (e, { capitalise = true } = {}) =>
  andList(e.lead.map((c, i) => (i === 0 && capitalise ? Cap(c.name) : W(c.name))));

/** "Croatia, at 31.5" of "Türkiye, Albania and Slovakia, each at 3.1". */
const leaders = (e, fmt, unit = '') => `${leadNames(e)}, ${e.lead.length > 1 ? 'each ' : ''}at ${fmt(e.value)}${unit}`;

/** "Next come Denmark (21.8), Estonia (22.7) and Lithuania (22.7)." */
const nextUp = (e, fmt, unit = '') =>
  e.next.length === 0 ? '' : ` Next ${e.next.length === 1 ? 'is' : 'come'} ${named(e.next, fmt, unit)}.`;

/**
 * Het EU-land aan hetzelfde uiteinde, als geen van de koplopers in de EU ligt. Leeg als er
 * wel een EU-land bij de koplopers staat: dan is het antwoord al het EU-antwoord.
 */
function euEnd(e, fmt, unit = '') {
  if (e.lead.some((c) => isEuMember(c.code))) return '';
  const members = e.sorted.filter((c) => isEuMember(c.code));
  if (!members.length) return '';
  const top = members.filter((c) => c.total === members[0].total);
  // Met naam, niet "none of them": daarvoor staat net de rij die erna komt, en die ligt wel in de EU.
  const outside = `${leadNames(e)} ${e.lead.length === 1 ? 'is' : 'are'} not in the EU`;
  return ` ${outside}; within the EU it is ${andList(top.map((c) => W(c.name)))}, at ${fmt(members[0].total)}${unit}.`;
}

/** "from 21.3 in Finland to 31.5 in Croatia", met gedeelde uitersten. */
const range = (low, high, fmt, unit = '') =>
  `from ${fmt(low.value)}${unit} in ${leadNames(low, { capitalise: false })} to ${fmt(high.value)}${unit} in ${leadNames(high, { capitalise: false })}`;

/**
 * Een ja-of-nee dat uit een telling volgt. `yes` landen tegen `of`: alle, bijna alle, de
 * meeste, de helft, of niet de meeste.
 */
function verdict(yes, of) {
  if (of === 0) return null;
  if (yes === of) return 'all';
  if (yes * 10 >= of * 9) return 'almost';
  if (yes * 2 > of) return 'most';
  if (yes * 2 === of) return 'half';
  return 'few';
}

function leavingHome() {
  const { idx, h, g, t, fmt } = articleFacts('leaving-home');
  const rows = currentCountries(idx);
  const low = end(rows, 'low');
  const high = end(rows, 'high');
  const out = [];

  if (h.eu) {
    out.push({
      q: 'At what age do young people leave home in Europe?',
      a: `By the age of ${fmt(h.eu.total)}, half of young people in the European Union no longer live with their parents (Eurostat, ${h.year}). That is a midpoint, not an average: the age by which half have left. Across ${h.countries} countries it runs ${range(low, high, fmt)}.`,
    });
  }
  out.push({
    q: 'In which European country do young people leave home earliest?',
    a: `${leaders(low, fmt)}: by that age half of young people have left home (${h.year}).${nextUp(low, fmt)}${euEnd(low, fmt)}`,
  });
  out.push({
    q: 'Where do young people live with their parents longest?',
    a: `${leaders(high, fmt)}: only by that age have half of young people left home (${h.year}), ${fmt(high.value - low.value)} years later than in ${leadNames(low, { capitalise: false })}.${nextUp(high, fmt)}${euEnd(high, fmt)}`,
  });

  if (g && h.eu?.women != null && h.eu?.men != null) {
    const v = verdict(g.womenLower, g.of);
    const opening = {
      all: `Yes, in all ${g.of} countries with figures for both.`,
      almost: `Yes, in ${share(g.womenLower, g.of)} countries with figures for both.`,
      most: `In most countries: ${share(g.womenLower, g.of)} with figures for both.`,
      half: `In half of the ${g.of} countries with figures for both.`,
      few: `Not in most countries: women leave earlier in ${share(g.womenLower, g.of)} with figures for both.`,
    }[v];
    const others = g.of - g.womenLower;
    const exceptions =
      v === 'almost' && others > 0 && others <= 3
        ? ` The exception${others > 1 ? 's are' : ' is'} ${andList(g.exceptions.map((c) => W(c.name)))}.`
        : '';
    out.push({
      q: 'Do young women leave home earlier than young men?',
      a: `${opening} Across the EU, half of young women have left home by ${fmt(h.eu.women)} and half of young men by ${fmt(h.eu.men)} (${h.year}).${exceptions}`,
    });
  }

  if (t && t.euThen !== null && t.euNow !== null) {
    const change = t.euNow - t.euThen;
    const opening =
      Math.abs(change) < t.minimumMove
        ? 'Not on the European figure'
        : change > 0
          ? 'Yes, on the European figure'
          : 'No: earlier, on the European figure';
    out.push({
      q: 'Are young Europeans leaving home later than they used to?',
      a: `${opening}, which went from ${fmt(t.euThen)} in ${t.since} to ${fmt(t.euNow)} in ${t.until}. Underneath, ${t.later.length} countries moved later by ${fmt(t.minimumMove)} years or more and ${t.earlier.length} moved earlier. Eurostat flags a series break in ${idx.lastBreak}, so years before ${t.since} cannot be compared with these, and the window is short.`,
    });
  }
  return out;
}

function householdSize() {
  const { idx, h, space, fmt } = articleFacts('household-size');
  const rows = currentCountries(idx);
  const low = end(rows, 'low');
  const high = end(rows, 'high');
  const unit = ' people per household';
  const out = [];

  if (h.eu) {
    out.push({
      q: 'What is the average household size in Europe?',
      a: `${fmt(h.eu.total)} people per household in the European Union in ${h.year}, according to Eurostat. Across ${h.countries} countries it runs ${range(low, high, fmt)}.`,
    });
  }
  out.push({
    q: 'Which European country has the largest households?',
    a: `${leaders(high, fmt, unit)} (${h.year}).${nextUp(high, fmt)}${euEnd(high, fmt)}`,
  });
  out.push({
    q: 'Which European country has the smallest households?',
    a: `${leaders(low, fmt, unit)} (${h.year}).${nextUp(low, fmt)}${euEnd(low, fmt)}`,
  });
  out.push({
    q: 'Is the average household size the same as the average family size?',
    a: 'No. Eurostat counts a household as everyone who lives in the same home and shares the costs of living there, related or not, and someone who lives alone is a household of one. The figure says how many people share a home, not how many children a family has.',
  });
  if (space?.eu) {
    out.push({
      q: 'How much living space does each person have?',
      a: `Divide the EU's average home, ${fmt(space.eu.m2)} m² in ${space.year}, by its average household in the same year, ${fmt(space.eu.people)} people, and you get about ${fmt(space.eu.per)} m² per person. That is one average divided by another, not a measured figure. Calculated the same way, the most room per person is in ${W(space.mostSpace.name)} (${fmt(space.mostSpace.per)} m²) and the least in ${W(space.leastSpace.name)} (${fmt(space.leastSpace.per)} m²).`,
    });
  }
  return out;
}

function dwellingSize() {
  const { idx, h, space, sqft, sqftPer, fmt } = articleFacts('dwelling-size');
  const rows = currentCountries(idx);
  const low = end(rows, 'low');
  const high = end(rows, 'high');
  const m2 = ' m²';
  const out = [];

  if (h.eu) {
    out.push({
      q: 'What is the average home size in Europe?',
      a: `${fmt(h.eu.total)} m², or about ${sqft(h.eu.total)} square feet, in the European Union in ${h.year}, according to Eurostat. That is an average over every kind of home: flats and houses, owned and rented. Across ${h.countries} countries it runs ${range(low, high, fmt, m2)}.`,
    });
  }
  out.push({
    q: 'Which European country has the biggest homes?',
    a: `${leaders(high, fmt, m2)} (${sqft(high.value)} sq ft) per home in ${h.year}.${nextUp(high, fmt, m2)}${euEnd(high, fmt, m2)}`,
  });
  out.push({
    q: 'Which European country has the smallest homes?',
    a: `${leaders(low, fmt, m2)} (${sqft(low.value)} sq ft) per home in ${h.year}.${nextUp(low, fmt, m2)}${euEnd(low, fmt, m2)}`,
  });

  /**
   * Inkomen (5 december 2026), uit src/lib/home-income.js: het armste en het rijkste vijfde,
   * dezelfde dataset als de pagina. Alleen "ja" als het in elk land zo is; anders telt het
   * antwoord de landen.
   */
  const hi = homeIncomeFacts('en');
  const everywhere = hi.richerBigger.length === hi.n;
  const narrow = hi.gap.low.lead[0];
  const wide = hi.gap.high.lead[0];
  out.push({
    q: 'Do richer people in Europe have bigger homes?',
    a: `${everywhere ? `Yes, in every one of the ${hi.n} countries Eurostat covers` : `In ${hi.richerBigger.length} of the ${hi.n} countries Eurostat covers, yes`}. In the European Union the richest fifth by income lived in homes of ${fmt(hi.eu.richest)} m² on average in ${hi.year}, the poorest fifth in ${fmt(hi.eu.poorest)}. The gap runs from ${fmt(narrow.gap)} m² in ${W(narrow.name)} to ${fmt(wide.gap)} in ${W(wide.name)}. Each fifth is a fifth of its own country, so the poorest fifth in one country can have bigger homes than the richest in another.`,
  });

  if (space) {
    const same = space.mostSpace.code === space.biggest.code;
    out.push({
      q: 'Do the biggest homes give people the most room?',
      a: `${same ? 'Yes, here they do' : 'Not necessarily, because more people live in some homes than in others'}. Divide each country's average home by its average household and the most room per person is in ${W(space.mostSpace.name)} (${fmt(space.mostSpace.per)} m²), the least in ${W(space.leastSpace.name)} (${fmt(space.leastSpace.per)} m²). ${space.moved} of the ${space.of} countries change place in the ranking when you do.`,
    });
  }
  if (h.eu) {
    out.push({
      q: 'How do square metres convert to square feet?',
      a: `Multiply by ${formatValue(sqftPer, { decimals: 4, locale: DEFAULT_LOCALE })}: that is how many square feet make one square metre. The EU average of ${fmt(h.eu.total)} m² is about ${sqft(h.eu.total)} sq ft. Eurostat publishes floor space in square metres only; the square feet on this site are that conversion, not a second source.`,
    });
  }
  return out;
}

function workingLife() {
  const { idx, h, g, u, fmt } = articleFacts('working-life');
  const rows = currentCountries(idx);
  const low = end(rows, 'low');
  const high = end(rows, 'high');
  const yrs = ' years';
  const out = [];

  if (h.eu) {
    out.push({
      q: 'How many years does the average European work?',
      a: `A 15-year-old in the European Union can expect to spend ${fmt(h.eu.total)} years in the labour market, working or looking for work (Eurostat, ${h.year}). The figure is built the way life expectancy is: from the rates at each age today, not from careers that have ended. Across ${h.countries} countries it runs ${range(low, high, fmt, yrs)}.`,
    });
  }
  out.push({
    q: 'In which European country are working lives longest?',
    a: `${leaders(high, fmt, yrs)} (${h.year}).${nextUp(high, fmt)}${euEnd(high, fmt, yrs)}`,
  });
  out.push({
    q: 'Where are working lives shortest?',
    a: `${leaders(low, fmt, yrs)} (${h.year}).${nextUp(low, fmt)}${euEnd(low, fmt, yrs)}`,
  });

  if (g && h.eu?.women != null && h.eu?.men != null) {
    const v = verdict(g.womenLower, g.of);
    const opening = {
      all: `Yes, in all ${g.of} countries with figures for both.`,
      almost: `Yes, in ${share(g.womenLower, g.of)} countries with figures for both.`,
      most: `In most countries: ${share(g.womenLower, g.of)} with figures for both.`,
      half: `In half of the ${g.of} countries with figures for both.`,
      few: `Not in most countries: men's working lives are longer in ${share(g.womenLower, g.of)}.`,
    }[v];
    const reverse = g.womenAbove.length > 0 && g.womenAbove.length <= 3
      ? ` Women's are longer in ${andList(g.womenAbove.map((c) => W(c.name)))}.`
      : '';
    out.push({
      q: 'Do men have longer working lives than women?',
      a: `${opening} Across the EU a man can expect ${fmt(h.eu.men)} years in the labour market and a woman ${fmt(h.eu.women)} (${h.year}).${reverse}`,
    });
  }

  if (u && u.euThen !== null && u.euNow !== null) {
    const v = verdict(u.up, u.countries);
    const opening = {
      all: 'Yes, everywhere',
      almost: 'Yes, almost everywhere',
      most: 'Yes, in most countries',
      half: 'In half of the countries',
      few: 'Not in most countries',
    }[v];
    out.push({
      q: 'Are working lives getting longer?',
      a: `${opening}. Of the ${u.countries} countries with an unbroken series since ${u.from}, the expected working life is longer now in ${u.up} and shorter in ${u.down}. The EU figure went from ${fmt(u.euThen)} years in ${u.from} to ${fmt(u.euNow)} in ${u.until}.${u.excluded.length ? ` ${u.excluded.length === 1 ? 'One country is' : `${u.excluded.length} countries are`} left out because Eurostat flags a series break in ${u.excluded.length === 1 ? 'its' : 'their'} figures.` : ''}`,
    });
  }
  return out;
}

function workingHours() {
  const { idx, h, g, fmt } = articleFacts('working-hours');
  const rows = currentCountries(idx);
  const low = end(rows, 'low');
  const high = end(rows, 'high');
  const hrs = ' hours';
  /** Voltijd, deeltijd en de werkelijk gewerkte uren, uit src/lib/full-time.js. */
  const ft = weekFacts('en');
  const out = [];

  if (h.eu) {
    out.push({
      q: 'What is the average working week in Europe?',
      a: `${fmt(h.eu.total)} hours in the European Union in ${h.year}: the hours employed people aged 20 to 64 usually work in their main job, full-time and part-time together (Eurostat). Full-time workers usually work ${fmt(ft.eu.full)} hours. The hours people actually worked came to ${fmt(ft.eu.actual)}, the figure Eurostat puts in its news. Across ${h.countries} countries the usual week runs ${range(low, high, fmt, hrs)}.`,
    });
  }
  out.push({
    q: 'Which country in Europe works the longest hours?',
    a: `${leaders(high, fmt, hrs)} a week (${h.year}).${nextUp(high, fmt)}${euEnd(high, fmt, hrs)}`,
  });
  out.push({
    q: 'Which European country has the shortest working week?',
    a: `${leaders(low, fmt, hrs)} a week (${h.year}).${nextUp(low, fmt)}${euEnd(low, fmt, hrs)} Part-time jobs are counted in these averages.`,
  });

  /**
   * Deeltijd (5 december 2026): het antwoord op "waarom is die week zo kort", uit
   * src/lib/full-time.js. Eurostats eigen aandeel, en de voltijd- en deeltijdweek uit
   * dezelfde dataset als de pagina. Hier wijst ook het methodeblok van `lfsa_eppga` heen.
   */
  const asTotal = (key) => ft.rows.map((row) => ({ code: row.code, name: row.name, total: row[key] }));
  const shareLow = end(asTotal('share'), 'low');
  const shareHigh = end(asTotal('share'), 'high');
  out.push({
    q: 'How many people in Europe work part-time?',
    a: `${fmt(ft.eu.share)}% of people in work aged 20 to 64 in the European Union (${ft.year}): ${fmt(ft.eu.shareWomen)}% of women and ${fmt(ft.eu.shareMen)}% of men, according to Eurostat. Across ${ft.n} countries it runs ${range(shareLow, shareHigh, fmt, '%')}.${euEnd(shareHigh, fmt, '%')} Full-time workers in the EU usually work ${fmt(ft.eu.full)} hours a week, part-time workers ${fmt(ft.eu.part)}.`,
  });

  if (g && h.eu?.women != null && h.eu?.men != null) {
    const v = verdict(g.womenLower, g.of);
    const opening = {
      all: `Yes, in all ${g.of} countries with figures for both, without exception.`,
      almost: `Yes, in ${share(g.womenLower, g.of)} countries with figures for both.`,
      most: `In most countries: ${share(g.womenLower, g.of)} with figures for both.`,
      half: `In half of the ${g.of} countries with figures for both.`,
      few: `Not in most countries: men work longer weeks in ${share(g.womenLower, g.of)}.`,
    }[v];
    out.push({
      q: 'Do men work more paid hours than women?',
      a: `${opening} Across the EU men usually work ${fmt(h.eu.men)} hours a week in their main job and women ${fmt(h.eu.women)} (${h.year}). The widest gap is in ${W(g.widest.name)}, at ${fmt(Math.abs(g.widestGap))} hours. Unpaid work, such as housework and care, is not counted at all.`,
    });
  }
  out.push({
    q: 'Does the figure include second jobs and unpaid work?',
    a: `No. It counts the hours someone usually works in their main job, and paid work only. Second jobs are left out, and so is unpaid work at home. It is also the usual week. The hours people actually worked in the week of the survey were ${ft.eu.actual < ft.eu.all ? 'lower' : 'not lower'}: ${fmt(ft.eu.actual)} on average in the EU.`,
  });
  return out;
}

function unemployment() {
  const { idx, h, fmt } = articleFacts('unemployment');
  const { eu: pair, fmt: fmtAge } = unemploymentByAgePage(DEFAULT_LOCALE);
  const month = periodLabel(h.year, { locale: DEFAULT_LOCALE });
  const rows = currentCountries(idx);
  const low = end(rows, 'low');
  const high = end(rows, 'high');
  const pct = '%';
  const g = genderGap(idx);
  const out = [];

  if (h.eu) {
    out.push({
      q: 'What is the unemployment rate in the EU?',
      a: `${fmt(h.eu.total)}% in ${month}, seasonally adjusted, according to Eurostat. That is the share of the labour force, everyone working or looking for work, that is unemployed. Across ${h.countries} countries it runs ${range(low, high, fmt, pct)}.`,
    });
  }
  out.push({
    q: 'Which European country has the highest unemployment rate?',
    a: `${leaders(high, fmt, pct)} in ${month}.${nextUp(high, fmt, pct)}${euEnd(high, fmt, pct)}`,
  });
  out.push({
    q: 'Which European country has the lowest unemployment rate?',
    a: `${leaders(low, fmt, pct)} in ${month}.${nextUp(low, fmt, pct)}${euEnd(low, fmt, pct)}`,
  });

  if (g && h.eu?.women != null && h.eu?.men != null) {
    const opening =
      h.eu.women > h.eu.men ? 'For women, on the EU figure' : h.eu.women < h.eu.men ? 'For men, on the EU figure' : 'Neither, on the EU figure';
    const higherForWomen = g.womenAbove.length;
    out.push({
      q: 'Is unemployment higher for women or for men?',
      a: `${opening}: ${fmt(h.eu.women)}% for women against ${fmt(h.eu.men)}% for men in ${month}. Country by country it goes both ways. Of the ${g.of} countries with figures for both, the rate for women is higher in ${higherForWomen}, lower in ${g.womenLower}${g.tied ? ` and the same in ${g.tied}` : ''}.`,
    });
  }
  if (pair && pair.ratio !== null) {
    out.push({
      q: 'How does youth unemployment compare?',
      a: `For people under 25 the EU rate is ${fmtAge(pair.youth)}%, against ${fmtAge(pair.older)}% for people aged 25 to 74 (${periodLabel(pair.period, { locale: DEFAULT_LOCALE })}): ${fmtAge(pair.ratio)} times as high. Each country, and how the ranking changes, is on the youth unemployment page.`,
    });
  }
  out.push({
    q: 'How is unemployment measured?',
    a: 'Eurostat follows the definition of the International Labour Organization: someone aged 15 to 74 is unemployed if they had no work in the reference week, actively looked for work in the past four weeks and could start within two weeks. That is why these figures differ from national counts of people registered as unemployed or claiming benefits.',
  });
  return out;
}

function youthUnemployment() {
  const { youthIndex, eu: pair, rank, gaps, fmt } = unemploymentByAgePage(DEFAULT_LOCALE);
  const rows = currentCountries(youthIndex);
  if (!rows.length) return [];
  const month = periodLabel(youthIndex.latestYear, { locale: DEFAULT_LOCALE });
  const low = end(rows, 'low');
  const high = end(rows, 'high');
  const pct = '%';
  const out = [];

  if (pair) {
    out.push({
      q: 'What is the youth unemployment rate in Europe?',
      a: `${fmt(pair.youth)}% for people under 25 in the European Union in ${periodLabel(pair.period, { locale: DEFAULT_LOCALE })}, seasonally adjusted, according to Eurostat. Across ${rows.length} countries it runs ${range(low, high, fmt, pct)}.`,
    });
  }
  out.push({
    q: 'Which European country has the highest youth unemployment?',
    a: `${leaders(high, fmt, pct)} in ${month}.${nextUp(high, fmt, pct)}${euEnd(high, fmt, pct)}`,
  });
  out.push({
    q: 'Which country has the lowest youth unemployment?',
    a: `${leaders(low, fmt, pct)} in ${month}.${nextUp(low, fmt, pct)}${euEnd(low, fmt, pct)}`,
  });
  if (pair) {
    out.push({
      q: `Does a youth unemployment rate of ${fmt(pair.youth)}% mean ${fmt(pair.youth)}% of young people are out of work?`,
      a: 'No. The rate is a share of the young people in the labour force: those who are working or looking for work. Students who are not looking for a job are left out of the calculation altogether, so the share of all young people who are unemployed is lower than the rate.',
    });
  }
  if (pair && pair.ratio !== null) {
    out.push({
      q: 'How much higher is youth unemployment than unemployment among older workers?',
      a: `In the EU the rate for under-25s is ${fmt(pair.youth)}% against ${fmt(pair.older)}% for people aged 25 to 74 (${periodLabel(pair.period, { locale: DEFAULT_LOCALE })}): ${fmt(pair.ratio)} times as high.${gaps ? ` Country by country it runs from ${fmt(gaps.narrowest.ratio)} times as high in ${W(gaps.narrowest.name)} to ${fmt(gaps.widest.ratio)} times in ${W(gaps.widest.name)}.` : ''}`,
    });
  }
  if (rank && rank.of > 1) {
    const moved = rank.of - rank.unchanged;
    const biggest = rank.movers[0];
    out.push({
      q: 'Is the country with the highest unemployment also the worst for young people?',
      a: moved === 0
        ? `Yes: rank the ${rank.of} countries by overall unemployment and then by the under-25 rate, and every country keeps its place.`
        : `Not necessarily. Rank the ${rank.of} countries by overall unemployment and then by the under-25 rate, and ${moved === rank.of ? 'not one of them keeps its place' : `${moved} of them change place`}.${biggest && biggest.shift !== 0 ? ` The biggest move is ${W(biggest.name)}, ${Math.abs(biggest.shift)} places ${biggest.shift > 0 ? 'worse' : 'better'} for young people than overall.` : ''}`,
    });
  }
  return out;
}

/** Waar een uiterste van de wettelijke leeftijd valt, en voor wie: "in Denmark", "for women in Türkiye". */
function whereLegal(hits) {
  const group = (who) => hits.filter((hit) => hit.who === who).map((hit) => W(hit.country.name));
  return [
    group('both').length ? `in ${andList(group('both'))}` : null,
    group('women').length ? `for women in ${andList(group('women'))}` : null,
    group('men').length ? `for men in ${andList(group('men'))}` : null,
  ]
    .filter(Boolean)
    .join(' and ');
}

/**
 * De wettelijke leeftijd, uit de OECD (src/lib/retirement-age.js). Eigen vragen met een
 * eigen bron in de zin: les 5 geldt ook hier, dus geen antwoord bevat een cijfer van
 * Eurostat én een van de OECD.
 */
function legalRetirement() {
  const r = retirementAge(localise(rawRetirement, DEFAULT_LOCALE));
  const a = (value) => legalAge(value, DEFAULT_LOCALE);
  const avg = (value) => formatValue(value, { decimals: 1, locale: DEFAULT_LOCALE });
  const pair = (p) => (p.men === p.women ? a(p.men) : `${a(p.men)} for men and ${a(p.women)} for women`);
  const y = r.year;
  const out = [];

  if (r.eu) {
    const low = r.lowest.now;
    const euLow = r.euLowest.now;
    const lowInEu = low.hits.some((hit) => isEuMember(hit.country.geo));
    out.push({
      q: 'What is the legal retirement age in Europe?',
      a: `It depends on the country, and on when you started work. For people who retired in ${y}, the OECD's average across the ${r.members} EU member states, each counting once, is ${avg(r.eu.now.men)} for men and ${avg(r.eu.now.women)} for women. Across the ${r.of} countries on this page it runs from ${a(low.value)} ${whereLegal(low.hits)} to ${a(r.highest.now.value)} ${whereLegal(r.highest.now.hits)}.${lowInEu ? '' : ` Within the EU the lowest is ${a(euLow.value)}, ${whereLegal(euLow.hits)}.`} For someone who started work at 22 in ${y}, the EU average is ${avg(r.eu.future.men)} for men and ${avg(r.eu.future.women)} for women.`,
    });
  }

  const next = r.nextFuture;
  out.push({
    q: 'Which country has the highest retirement age in Europe?',
    a: `For people who retired in ${y} it is highest ${whereLegal(r.highest.now.hits)}, at ${a(r.highest.now.value)}, according to the OECD. For someone who started work at 22 in ${y} it is highest ${whereLegal(r.highest.future.hits)}, at ${a(r.highest.future.value)}${next ? `, ahead of ${andList(next.countries.map((c) => W(c.name)))} at ${a(next.value)}` : ''}.`,
  });

  const men = r.moves.men;
  const women = r.moves.women;
  const opening = {
    all: 'Yes, in every country on this page.',
    almost: 'For people starting work now, in almost every country.',
    most: 'For people starting work now, in most countries.',
    half: 'In half of the countries on this page.',
    few: 'Not in most countries.',
  }[verdict(men.up.length, r.of)];
  const top = r.biggestStep;
  const both = r.steps.some((step) => step.country === top.country && step.who !== top.who && step.step === top.step);
  const down = r.countries.filter((c) => c.future.men < c.now.men || c.future.women < c.now.women);
  const downText =
    down.length === 0
      ? ' In no country is it lower.'
      : down.length === 1
        ? ` Only in ${W(down[0].name)} is it lower: people starting work there get a full pension at ${pair(down[0].future)}, people who retired in ${y} at ${pair(down[0].now)}.`
        : ` It is lower in ${andList(down.map((c) => W(c.name)))}.`;
  out.push({
    q: 'Is the retirement age going up in Europe?',
    a: `${opening} Under the law of ${y}, someone who started work at 22 that year gets a full pension later than people who retired that year in ${men.up.length} of the ${r.of} countries for men and ${women.up.length} for women, according to the OECD. The biggest step is ${both ? '' : `for ${top.who} `}in ${W(top.country.name)}, from ${a(top.country.now[top.who])} to ${a(top.country.future[top.who])}.${downText} These future ages assume that the links to life expectancy written into the law are applied.`,
  });

  const earlier = r.womenEarlier;
  if (earlier.now.length) {
    const widest = earlier.now[0];
    const later = r.womenLater.now.length + r.womenLater.future.length;
    out.push({
      q: 'Is the legal retirement age lower for women?',
      a: `In ${earlier.now.length} of the ${r.of} countries, for people who retired in ${y}: ${andList(earlier.now.map((c) => W(c.name)))}. The widest gap is in ${W(widest.name)}: ${a(widest.now.women)} for women against ${a(widest.now.men)} for men. For people who started work in ${y} it is down to ${earlier.future.length}${earlier.future.length ? `: ${andList(earlier.future.map((c) => W(c.name)))}` : ''}.${later === 0 ? ' In no country is it higher for women.' : ''}`,
    });
  }
  return out;
}

function pensionAge() {
  const { idx, h, g, fmt } = articleFacts('pension-age');
  const rows = currentCountries(idx);
  const low = end(rows, 'low');
  const high = end(rows, 'high');
  const out = legalRetirement();

  if (h.eu) {
    out.push({
      q: 'At what age do people in Europe start receiving a pension?',
      a: `At ${fmt(h.eu.total)} on average in the European Union, according to a Eurostat survey from ${h.year} that asked people receiving an old-age pension how old they were when it started. Across ${h.countries} countries it runs ${range(low, high, fmt)}.`,
    });
  }
  out.push({
    q: 'Where in Europe do people start drawing a pension earliest?',
    a: `${leaders(low, fmt)} (${h.year}).${nextUp(low, fmt)}${euEnd(low, fmt)}`,
  });
  out.push({
    q: 'Where do people start drawing a pension latest?',
    a: `${leaders(high, fmt)} (${h.year}).${nextUp(high, fmt)}${euEnd(high, fmt)}`,
  });
  out.push({
    q: 'Is the age people start drawing a pension the same as the legal retirement age?',
    a: "No. The legal, or statutory, age is the age at which the law lets a full pension start, and the OECD's figures for it have their own section on this page. The Eurostat figure is the age at which people who now receive an old-age pension say it started, so early retirement, special schemes and the rules of the year they retired are all part of it.",
  });
  if (g && h.eu?.women != null && h.eu?.men != null) {
    const earlier = h.eu.men - h.eu.women;
    const opening =
      earlier > 0
        ? earlier < 1 ? 'Slightly, on the EU figure' : 'Yes, on the EU figure'
        : earlier < 0 ? 'No, on the EU figure' : 'Not on the EU figure';
    out.push({
      q: 'Do women start drawing a pension earlier than men?',
      a: `${opening}: ${fmt(h.eu.women)} for women against ${fmt(h.eu.men)} for men (${h.year}). Country by country it goes both ways. Women started drawing their pension earlier than men in ${g.womenLower} of the ${g.of} countries, and later in ${g.womenAbove.length}${g.tied ? `; in ${g.tied} the two are the same` : ''}.`,
    });
  }
  return out;
}

function healthyYears() {
  const { idx, h, g, fmt } = articleFacts('healthy-years');
  const rows = currentCountries(idx);
  const low = end(rows, 'low');
  const high = end(rows, 'high');
  const yrs = ' years';
  const out = [];

  if (h.eu) {
    out.push({
      q: 'How many healthy years can Europeans expect?',
      a: `A baby born in the European Union in ${h.year} can expect ${fmt(h.eu.total)} years without a long-standing limitation in daily activities, according to Eurostat. Across ${h.countries} countries it runs ${range(low, high, fmt, yrs)}.`,
    });
  }
  out.push({
    q: 'Which European country has the most healthy life years?',
    a: `${leaders(high, fmt, yrs)} at birth (${h.year}).${nextUp(high, fmt)}${euEnd(high, fmt, yrs)}`,
  });
  out.push({
    q: 'Which European country has the fewest healthy life years?',
    a: `${leaders(low, fmt, yrs)} at birth (${h.year}), ${fmt(high.value - low.value)} fewer than in ${leadNames(high, { capitalise: false })}.${nextUp(low, fmt)}${euEnd(low, fmt, yrs)}`,
  });
  out.push({
    q: 'What counts as a healthy year?',
    a: "A year lived without a long-standing limitation in the activities people usually do. People report this themselves in the EU's survey on income and living conditions (EU-SILC), and Eurostat combines their answers with life tables. It is not life expectancy, and it is not a medical diagnosis.",
  });
  if (g && h.eu?.women != null && h.eu?.men != null) {
    const opening =
      h.eu.women > h.eu.men ? 'Yes, on the EU figure' : h.eu.women < h.eu.men ? 'No, on the EU figure' : 'They are level on the EU figure';
    out.push({
      q: 'Do women have more healthy years than men?',
      a: `${opening}: ${fmt(h.eu.women)} healthy years at birth for women against ${fmt(h.eu.men)} for men (${h.year}). Country by country it goes both ways: women can expect more healthy years than men in ${g.womenAbove.length} of the ${g.of} countries, and fewer in ${g.womenLower}${g.tied ? `; in ${g.tied} the two are the same` : ''}.`,
    });
  }
  return out;
}

function firstChild() {
  const { idx, h, y, fmt } = articleFacts('first-child');
  const rows = currentCountries(idx);
  const low = end(rows, 'low');
  const high = end(rows, 'high');
  const out = [];

  if (h.eu) {
    out.push({
      q: 'What is the average age of first-time mothers in Europe?',
      a: `${fmt(h.eu.total)} in the European Union in ${h.year}: the mean age of women at the birth of their first child, according to Eurostat. Across ${h.countries} countries it runs ${range(low, high, fmt)}.`,
    });
  }
  out.push({
    q: 'Where in Europe are first-time mothers oldest?',
    a: `${leaders(high, fmt)} (${h.year}).${nextUp(high, fmt)}${euEnd(high, fmt)}`,
  });
  out.push({
    q: 'Where are first-time mothers youngest?',
    a: `${leaders(low, fmt)} (${h.year}).${nextUp(low, fmt)}${euEnd(low, fmt)}`,
  });
  if (y && y.rows.length) {
    const v = verdict(y.up.length, y.rows.length);
    const opening = {
      all: 'Yes, in every country that can be compared',
      almost: 'Yes, in almost every country that can be compared',
      most: 'Yes, in most countries',
      half: 'In half of the countries',
      few: 'Not in most countries',
    }[v];
    out.push({
      q: 'Are first-time mothers getting older?',
      a: `${opening}. From ${y.prev} to ${h.year} the age rose in ${y.up.length} of the ${y.rows.length} countries that can be compared, fell in ${y.down.length}${y.same.length ? ` and stayed the same in ${y.same.length}` : ''}. Countries with a series break in ${y.prev} or ${h.year} are left out.${y.euPrev !== null && h.eu ? ` The EU figure went from ${fmt(y.euPrev)} to ${fmt(h.eu.total)}.` : ''}`,
    });
  }
  out.push({
    q: 'Is there a figure for first-time fathers?',
    a: 'Not here. The figure is the mean age of women at the birth of their first child, and Eurostat publishes no matching figure for fathers in this dataset, so this site has no comparable age for fathers.',
  });
  return out;
}

const BUILDERS = {
  'leaving-home': leavingHome,
  'household-size': householdSize,
  'dwelling-size': dwellingSize,
  'working-life': workingLife,
  'working-hours': workingHours,
  unemployment,
  'unemployment-by-age': youthUnemployment,
  'pension-age': pensionAge,
  'healthy-years': healthyYears,
  'first-child': firstChild,
};

/**
 * De vragen voor één metriekpagina. Lege lijst voor een taal zonder vragen of een
 * onbekende sleutel, zodat een pagina het blok alleen toont als er iets in staat.
 */
export function questionsFor(key, lang = DEFAULT_LOCALE) {
  if (lang !== DEFAULT_LOCALE) return [];
  const build = BUILDERS[key];
  if (!build) return [];
  return build().filter((item) => item && item.q && item.a);
}

export const QUESTION_KEYS = Object.keys(BUILDERS);
