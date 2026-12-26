/**
 * Een zin die niet uit één getal volgt, op een pagina die wel uit getallen bestaat.
 *
 * "In every country measured, women work fewer paid hours than men" of "the big economies
 * are spread across the list": de getallen eromheen schuiven mee als de bron bijwerkt, zo'n
 * zin niet. Klopt hij niet meer, dan stopt de bouw hier, met de zin erbij, in plaats van dat
 * de pagina iets beweert wat de data tegenspreekt. Dan moet de zin herschreven worden; dat
 * is de bedoeling.
 *
 * Tot 20 december 2026 bestond dit alleen voor artikelen (in articles.js). De metriekpagina's
 * hadden geen slot, en bij het nalezen na de verversing van die dag bleek dat op zes pagina's
 * stond dat de grote economieën "dicht bij elkaar in het midden" zaten, terwijl ze op vijf
 * ervan 58 tot 67% van de lijst besloegen.
 */
export function claim(holds, sentence) {
  if (!holds) {
    throw new Error(`Klopt niet meer met de data: "${sentence}". Herschrijf de zin of de pagina.`);
  }
}
