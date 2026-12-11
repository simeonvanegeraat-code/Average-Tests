/**
 * Poort voor data/updates.json. Moet slagen voordat /updates/ gepubliceerd wordt.
 *
 *   node scripts/validate-updates.mjs
 *
 * De kern: elke regel wordt teruggerekend naar git. Een logboek dat beweert dat de site
 * onderhouden wordt, is waardeloos zodra er één regel in staat die niemand kan nagaan —
 * en het is precies het soort bestand waar een verzonnen regel onzichtbaar in verdwijnt.
 * Daarom controleert deze poort niet of het bestand er goed uitziet, maar of elke commit
 * bestaat en of datum en onderwerp letterlijk kloppen.
 */
import { execFileSync } from 'node:child_process';
import { readFile, readdir } from 'node:fs/promises';

const failures = [];
const check = (ok, label, detail) => {
  console.log(`  ${ok ? 'OK  ' : 'FOUT'}  ${label}${detail ? `  ${detail}` : ''}`);
  if (!ok) failures.push(label);
};

const log = JSON.parse(await readFile(new URL('../data/updates.json', import.meta.url), 'utf8'));
const RAW = new URL('../data/raw/', import.meta.url);

console.log(`\nGecontroleerd: ${log.entries.length} regels, ${log.activeDays} dagen`);

/* --- 1. bestaat elke commit, en klopt wat we erover zeggen? ----------------- */
console.log('\n1. Elke regel terug naar git');

const wrong = [];
const missing = [];
for (const entry of log.entries) {
  let actual;
  try {
    actual = execFileSync('git', ['show', '-s', '--date=short', '--format=%ad|%s', entry.sha], {
      encoding: 'utf8',
    }).trim();
  } catch {
    missing.push(entry.sha);
    continue;
  }
  const [date, ...rest] = actual.split('|');
  const subject = rest.join('|');
  if (date !== entry.date || subject !== entry.subject) {
    wrong.push(`${entry.sha} (${entry.date} "${entry.subject}" vs ${date} "${subject}")`);
  }
}

check(missing.length === 0, 'elke commit bestaat', missing.length ? missing.join(' ') : `${log.entries.length} commits`);
check(wrong.length === 0, 'datum en onderwerp komen letterlijk overeen',
  wrong.length ? wrong.slice(0, 3).join(' · ') : 'alle regels');

/* --- 2. zitten de commits op main? ----------------------------------------- */
// Een regel over werk dat nooit gepubliceerd is, is een belofte en geen logboek.
console.log('\n2. Alles staat op main');
const notOnMain = log.entries.filter((entry) => {
  try {
    const branches = execFileSync('git', ['branch', '--contains', entry.sha, '--format=%(refname:short)'], {
      encoding: 'utf8',
    });
    return !branches.split('\n').some((b) => b.trim() === 'main');
  } catch {
    return true;
  }
});
check(notOnMain.length === 0, 'elke commit zit in main',
  notOnMain.length ? notOnMain.map((e) => e.sha).join(' ') : `${log.entries.length} commits`);

/* --- 3. datums ------------------------------------------------------------- */
console.log('\n3. Datums');
const today = new Date().toISOString().slice(0, 10);
const future = log.entries.filter((e) => e.date > today);
check(future.length === 0, 'geen datum in de toekomst',
  future.length ? future.map((e) => `${e.sha}=${e.date}`).join(' ') : `tot en met ${log.lastDay}`);

const dates = log.entries.map((e) => e.date);
const sorted = [...dates].sort().reverse();
check(dates.every((d, i) => d === sorted[i]), 'nieuwste regel staat bovenaan');

/* --- 4. de ophaaldatums per bron ------------------------------------------- */
// Deze staan op de pagina als "voor het laatst opgehaald"; ze moeten uit de fetch-log
// komen die de pipeline zelf schreef, niet uit dit bestand.
console.log('\n4. Ophaaldatum per bron tegen de fetch-log');
const mismatched = [];
for (const source of log.sources) {
  try {
    const raw = JSON.parse(await readFile(new URL(`${source.key}/fetch-log.json`, RAW), 'utf8'));
    if (String(raw.fetchedOn).slice(0, 10) !== source.fetchedOn) {
      mismatched.push(`${source.key}: ${source.fetchedOn} vs ${String(raw.fetchedOn).slice(0, 10)}`);
    }
  } catch {
    mismatched.push(`${source.key}: geen fetch-log meer`);
  }
}
check(mismatched.length === 0, 'elke ophaaldatum komt uit de fetch-log',
  mismatched.length ? mismatched.join(' · ') : `${log.sources.length} bronnen`);

/* --- 5. het filter doet nog iets ------------------------------------------- */
// Zakt dit onder de ondergrens, dan is het filter stuk of is er maanden niets gebeurd.
// Allebei is nieuws dat je wilt zien voordat de pagina live gaat.
console.log('\n5. Dekking');
check(log.entries.length >= 15, 'minstens 15 regels', `${log.entries.length}`);
check(log.activeDays >= 5, 'minstens 5 dagen met werk', `${log.activeDays}`);
const kinds = Object.keys(log.counts);
check(kinds.length >= 3, 'minstens drie soorten verandering', kinds.join(', '));

console.log(failures.length === 0
  ? '\nAlle controles geslaagd.'
  : `\n${failures.length} controle(s) gefaald: ${failures.join(', ')}`);
process.exit(failures.length === 0 ? 0 : 1);
