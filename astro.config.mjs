// @ts-check
import { defineConfig } from 'astro/config';

/**
 * Eén bestand voor het script dat op elke pagina staat, samen met de hulpjes die de andere
 * scripts eruit gebruiken.
 *
 * Zonder dit maakt de bundelaar van elk hulpje een eigen bestand. Een artikel vroeg er zo
 * vier op, /leaving-home/ twaalf, de meeste kleiner dan 1 KB. Elk bestand is een apart
 * verzoek, ook voor Google: in de 90 dagen tot 25 december 2026 ging 42% van zijn ruim
 * duizend verzoeken naar scripts en 35% naar pagina's, terwijl dertien pagina's nog nooit
 * waren opgehaald. Google zelf: hoe minder bestanden een pagina nodig heeft, hoe minder van
 * het budget eraan opgaat (Search Central, 3 december 2024).
 *
 * Alleen hulpjes die op veel pagina's nodig zijn. De zinnenmakers van één pagina
 * (leaving-home-copy, legal-age-copy) blijven apart, anders draagt elke pagina ze mee. En
 * alleen het script van BaseV2 mag erbij: een script van een onderdeel zou dan ook draaien
 * op pagina's waar dat onderdeel niet staat.
 */
const SHARED = /\/src\/(?:layouts\/BaseV2\.astro\?.*type=script|lib\/(?:analytics|countup|format|grammar|metric|period|profile)\.js$)/;

/** @type {import('astro').AstroIntegration} */
const oneSharedScript = {
  name: 'one-shared-script',
  hooks: {
    'astro:build:setup': ({ target, updateConfig }) => {
      if (target !== 'client') return;
      updateConfig({
        build: {
          rollupOptions: {
            output: { manualChunks: (id) => (SHARED.test(id.replaceAll('\\', '/')) ? 'site' : undefined) },
          },
        },
      });
    },
  },
};

export default defineConfig({
  site: 'https://www.humanaverage.com',

  // Statische output: elke pagina is een echt HTML-bestand. Geen server in de
  // keten, en zoekmachines krijgen de volledige inhoud bij het eerste verzoek.
  output: 'static',

  // Genereert /height/index.html, dus de URL is /height/ — hetzelfde patroon als
  // het bestaande Nederlandse cluster in public/.
  build: { format: 'directory' },

  // public/ bevat het bevroren Nederlandse cluster en wordt ongewijzigd
  // meegekopieerd. Maak hier geen pagina's aan die met die paden botsen.
  publicDir: 'public',

  integrations: [oneSharedScript],
});
