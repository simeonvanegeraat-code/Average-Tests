/**
 * Het rekenwerk achter /updates/, gedeeld door de Engelse en de Nederlandse pagina.
 *
 * Alles komt uit data/updates.json, dat scripts/build-updates.mjs uit de git-historie
 * schrijft en scripts/validate-updates.mjs regel voor regel terugrekent naar git. Reken
 * hier niets bij en typ hier niets in: dan staat er een getal op de pagina dat de poort
 * niet kan controleren.
 */
import log from '../../../data/updates.json';

/** Hoeveel dagen geleden is dit? Null als de datum onbruikbaar is. */
function daysSince(date, today = new Date()) {
  const then = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(then)) return null;
  const now = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return Math.round((now - then) / 86_400_000);
}

export function updatesPage({ today = new Date() } = {}) {
  // Per dag groeperen: een logboek leest als dagen met werk, niet als losse regels.
  const byDay = new Map();
  for (const entry of log.entries) {
    if (!byDay.has(entry.date)) byDay.set(entry.date, []);
    byDay.get(entry.date).push(entry);
  }
  const days = [...byDay.entries()].map(([date, entries]) => ({ date, entries }));

  // De ECB staat onder twee namen in de data, en dat blijft zo: CLAUDE.md les 5 zegt dat
  // de kwartaalrekening en de enquête twee verschillende metingen zijn. Ze samenvoegen tot
  // één regel zou precies het onderscheid wegpoetsen dat die les beschermt.
  const sources = log.sources.map((s) => ({
    ...s,
    daysAgo: daysSince(s.refreshed, today),
  }));

  const newest = sources.reduce(
    (best, s) => (best === null || s.refreshed > best.refreshed ? s : best),
    null,
  );

  return {
    days,
    sources,
    newest,
    entries: log.entries,
    counts: log.counts,
    activeDays: log.activeDays,
    firstDay: log.firstDay,
    lastDay: log.lastDay,
    total: log.entries.length,
    sinceLast: daysSince(log.lastDay, today),
  };
}

/** De vier soorten verandering, in de volgorde waarin ze op de pagina staan. */
export const KINDS = ['data', 'article', 'page', 'correction'];
