/**
 * Het deelplaatje van /which-country/: je land, de kaart zoals hij er nu uitziet, en de vraag aan wie
 * het ziet. Getekend in de browser van de bezoeker, dus er gaat niets naar een server.
 *
 * Er staat geen antwoord op, alleen het land en de twee daarna. Staand, 4 bij 5: dat past in een
 * berichtje en op Instagram zonder dat er iets af gaat.
 */
const WIDTH = 1080;
const HEIGHT = 1350;
const DISPLAY = '"Bricolage Grotesque", system-ui, sans-serif';
const TEXT = 'Geist, system-ui, sans-serif';

/** Zet tekst neer, zo groot als past. */
function line(context, words, y, { size, weight = 600, family = TEXT, color = '#fff' }) {
  let fitting = size;
  do context.font = `${weight} ${fitting}px ${family}`;
  while (context.measureText(words).width > WIDTH - 140 && (fitting -= 2) > 20);
  context.fillStyle = color;
  context.fillText(words, 70, y);
}

/** Geeft een PNG. `shapes` zijn de landen met hun kleur; een land zonder kleur doet niet mee. */
export async function matchPicture({ shapes, country, top, next, ask, address }) {
  await Promise.all([document.fonts.load(`800 100px ${DISPLAY}`), document.fonts.load(`600 40px ${TEXT}`)]);
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d');

  context.fillStyle = '#0d1020';
  context.fillRect(0, 0, WIDTH, HEIGHT);
  const glow = context.createRadialGradient(860, 200, 0, 860, 200, 900);
  glow.addColorStop(0, 'rgba(196, 60, 190, .42)');
  glow.addColorStop(1, 'rgba(196, 60, 190, 0)');
  context.fillStyle = glow;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  /** De kaart staat in een vlak van 850 bij 800, vanaf (10, 20). Zie het viewBox in MatchBoard.astro. */
  const scale = 1.06;
  context.save();
  context.beginPath();
  context.rect(0, 330, WIDTH, 800 * scale);
  context.clip();
  context.translate(70 - 10 * scale, 330 - 20 * scale);
  context.scale(scale, scale);
  context.lineJoin = 'round';
  for (const { d, color, won } of [...shapes].sort((a, b) => a.won - b.won)) {
    const path = new Path2D(d);
    context.fillStyle = color || '#262b40';
    context.fill(path);
    context.strokeStyle = won ? '#fff' : '#0d1020';
    context.lineWidth = won ? 3 : 1.4;
    context.stroke(path);
  }
  context.restore();

  context.textBaseline = 'alphabetic';
  line(context, top, 120, { size: 46, color: '#cfd3e6' });
  line(context, country, 252, { size: 132, weight: 800, family: DISPLAY });
  line(context, next, 312, { size: 34, weight: 500, color: '#cfd3e6' });
  line(context, ask, 1248, { size: 50, weight: 800, family: DISPLAY });
  line(context, address, 1302, { size: 32, weight: 500, color: '#cfd3e6' });

  return new Promise((done, fail) => canvas.toBlob((blob) => (blob ? done(blob) : fail(new Error('Geen plaatje.'))), 'image/png'));
}
