/**
 * Staat het cookiescherm van Google op de site, en doet het wat het moet doen?
 *
 *   npm run check:consent             de gebouwde site, vóór publicatie
 *   npm run check:consent -- --live   de site zoals die nu online staat
 *
 * Het scherm zit niet in deze repo. Google levert het met de advertentiecode (src/lib/ads.js),
 * uit Privacy en berichten in het AdSense-account, en alleen op het echte adres. De andere proeven
 * draaien op localhost en zien het dus nooit. Zo verdween het twee keer zonder dat een proef het
 * zei; Simeon merkte het beide keren zelf (14 en 27 december 2026).
 *
 * Wat hij doet, in twee talen op een laptop en een telefoon, elke keer als nieuwe bezoeker:
 * het scherm verschijnt en past, er staat nog geen advertentiecookie, weigeren sluit het, op de
 * volgende pagina blijft het weg, en de knop onderaan haalt het terug.
 */
import { SITE } from './lib/built-pages.mjs';
import { SCREENS, openBrowser, sleep } from './lib/browser.mjs';

const live = process.argv.includes('--live');
const VISITORS = [{ language: 'en-GB', path: '/', next: '/unemployment/' }, { language: 'nl-NL', path: '/nl/', next: '/nl/unemployment/' }];

/** Hierin bewaart Google de keuze zelf. Elke andere cookie vóór die keuze is er een te veel. */
const REMEMBERS_THE_CHOICE = /^(FCCDCF|FCNEC)$/;
const visible = (selector) => `(() => { const e = document.querySelector('${selector}'); return Boolean(e && e.getClientRects().length); })()`;
const CONSENT = '.fc-consent-root .fc-cta-consent';

const problems = [];
let good = 0;

async function visit({ language, path, next }, screen) {
  const page = await openBrowser({ ...screen, language, at: SITE, ...(live ? { dist: null } : {}) });
  const check = (name, holds, found = '') => {
    if (holds) good += 1;
    else problems.push(`${path} op ${screen.width}px: ${name}${found === '' ? '' : ` (${found})`}`);
    return holds;
  };
  try {
    await page.go(path);
    await page.until(visible(CONSENT));
    if (!check('het cookiescherm verschijnt niet', await page.ev(visible(CONSENT)))) return;

    const { cookies } = await page.send('Storage.getCookies');
    const early = cookies.map(({ name }) => name).filter((name) => !REMEMBERS_THE_CHOICE.test(name));
    check('er staat al een cookie vóór de keuze', early.length === 0, early.join(', '));

    const box = await page.ev(`(() => { const { left, right } = document.querySelector('.fc-consent-root .fc-dialog').getBoundingClientRect(); return [left, right]; })()`);
    check('het scherm valt buiten beeld', box[0] >= 0 && box[1] <= screen.width, box.join(' tot '));

    /** Weigeren: met de eigen knop als het bericht die heeft, anders via de opties met alles uit. */
    const refuse = '.fc-consent-root .fc-cta-do-not-consent';
    if (await page.ev(visible(refuse))) await page.click(refuse);
    else {
      await page.click('.fc-consent-root .fc-cta-manage-options');
      await page.until(visible('.fc-consent-root .fc-confirm-choices'));
      check('de knop om je keuze te bevestigen doet het niet', (await page.click('.fc-consent-root .fc-confirm-choices')) === 'ok');
    }
    await sleep(1200);
    check('het scherm blijft staan na weigeren', !(await page.ev(visible('.fc-consent-root .fc-dialog'))));

    await page.go(next);
    await page.until(visible('#consent-link'));
    check('het scherm komt op de volgende pagina terug', !(await page.ev(visible(CONSENT))));
    if (check('de knop onderaan ontbreekt', await page.ev(visible('#consent-link')))) {
      check('de knop onderaan is niet aan te klikken', (await page.click('#consent-link')) === 'ok');
      await page.until(visible('.fc-consent-root .fc-dialog'));
      check('de knop onderaan opent het scherm niet', await page.ev(visible('.fc-consent-root .fc-dialog')));
    }
  } finally {
    await page.stop();
  }
}

await Promise.all(VISITORS.flatMap((visitor) => SCREENS.map((screen) => visit(visitor, screen))));

console.log(`${live ? SITE : 'dist/'}: ${good} goed, ${problems.length} fout`);
for (const problem of problems) console.error(`  - ${problem}`);
if (problems.length) process.exitCode = 1;
else console.log('Het cookiescherm staat er en werkt.');
