/**
 * De poort op de kaartafbeeldingen in public/maps/ en hun deelafbeeldingen in public/og/.
 *
 *   npm run maps:validate
 *
 * De cijfers op de afbeelding komen uit dezelfde index.json als de pagina, en die heeft een
 * eigen poort. Wat hier gecontroleerd wordt is of het plaatje er nog bij hoort: een
 * afbeelding is een kopie, en die veroudert zonder dat iemand het ziet.
 *
 *   1. elke kaart is in elke taal getekend met de cijfers van nu (de vingerafdruk);
 *   2. het bestand bestaat, is een JPEG van de juiste maat, en is niet leeg; de deelafbeelding van
 *      een pagina is die van haar eerste kaart;
 *   3. geen twee kaarten schrijven hetzelfde bestand;
 *   4. er staat niets in public/maps/ dat geen pagina meer gebruikt;
 *   5. elke taal heeft tekst voor elke kaart.
 */
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAP_KEYS, MAP_WIDTH, MAP_HEIGHT, COPY_LANGUAGES, cardIsMade, cardPath, madeImage, mapImageCopy, mapSpec } from '../src/lib/map-images.js';
import { LOCALES } from '../src/lib/locales.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const manifest = JSON.parse(await readFile(join(ROOT, 'data/map-images.json'), 'utf8'));
const faults = [];
const seen = new Map();

/** Breedte en hoogte uit de kop van een JPEG: het eerste SOF-blok. */
function jpegSize(bytes) {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let at = 2;
  while (at < bytes.length) {
    const marker = bytes[at + 1];
    if (marker >= 0xc0 && marker <= 0xc3) return { height: bytes.readUInt16BE(at + 5), width: bytes.readUInt16BE(at + 7) };
    at += 2 + bytes.readUInt16BE(at + 2);
  }
  return null;
}

async function check(path, width, height) {
  let bytes;
  try {
    bytes = await readFile(join(ROOT, 'public', path));
  } catch {
    faults.push(`${path} ontbreekt`);
    return null;
  }
  const size = jpegSize(bytes);
  if (!size) faults.push(`${path} is geen JPEG`);
  else if (size.width !== width || size.height !== height) faults.push(`${path} is ${size.width}x${size.height}, niet ${width}x${height}`);
  return bytes;
}

for (const lang of LOCALES) {
  if (!COPY_LANGUAGES.includes(lang)) faults.push(`geen kaarttekst voor "${lang}"`);
  for (const key of MAP_KEYS) {
    if (!mapImageCopy(lang).items[key]) {
      faults.push(`${lang}: geen tekst voor "${key}"`);
      continue;
    }
    const spec = mapSpec(key, lang);
    if (seen.has(spec.file)) faults.push(`${spec.file} wordt door ${seen.get(spec.file)} én ${lang}/${key} geschreven`);
    seen.set(spec.file, `${lang}/${key}`);
    try {
      const image = madeImage(spec);
      const bytes = await check(image.path, MAP_WIDTH, MAP_HEIGHT);
      if (bytes && bytes.length !== image.bytes) faults.push(`${image.path} is na het tekenen veranderd (${bytes.length} in plaats van ${image.bytes} bytes)`);
    } catch (error) {
      faults.push(error.message);
    }
    const card = cardPath(spec.page, lang);
    if (!cardIsMade(spec)) faults.push(`${lang}/${key}: de deelafbeelding hoort bij een andere kaart of pagina. Draai npm run maps -- ${key}`);
    if (card.key === key) {
      const bytes = await check(card.path, 1200, 630);
      const drawn = manifest.images[`${lang}/${key}`]?.card?.bytes;
      if (bytes && bytes.length !== drawn) faults.push(`${card.path} is niet het plaatje dat bij ${lang}/${key} getekend is`);
    }
  }
}

for (const file of await readdir(join(ROOT, 'public/maps'))) {
  if (!seen.has(file)) faults.push(`public/maps/${file} hoort bij geen enkele kaart meer`);
}

if (faults.length) {
  console.error(`Kaartafbeeldingen: ${faults.length} fout(en)\n${faults.map((line) => `  - ${line}`).join('\n')}`);
  process.exit(1);
}
console.log(`Kaartafbeeldingen in orde: ${seen.size} kaarten in ${LOCALES.length} talen, elk met de cijfers van nu.`);
