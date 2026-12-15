import { pairFacts } from '../lib/pairs.js';
export function GET() {
  const f = pairFacts('working-life', 'pension-age', 'en');
  const slim = (rows) => (rows ?? []).map((p) => ({ c: p.code, naam: p.name, jaren: p.x, leeftijd: p.y, eu: p.eu, off: p.off }));
  return new Response(JSON.stringify({
    jaar: f.year, n: f.n, euX: f.euX, euY: f.euY,
    laagsteJaren: slim([f.lowX])[0], hoogsteJaren: slim([f.highX])[0],
    laagsteLeeftijd: slim([f.lowY])[0], hoogsteLeeftijd: slim([f.highY])[0],
    vakken: { kortVroeg: slim(f.quadrants.lowXlowY), kortLaat: slim(f.quadrants.lowXhighY),
              langVroeg: slim(f.quadrants.highXlowY), langLaat: slim(f.quadrants.highXhighY),
              opDeLijn: slim(f.quadrants.onALine) },
    derden: f.thirds, checks: f.checks, eu: { n: f.euMembers.n, r: f.euMembers.checks.r, rho: f.euMembers.checks.rho },
    boven: slim(f.above).slice(0, 5), onder: slim(f.below).slice(0, 5),
    alleenX: f.onlyX, alleenY: f.onlyY, breuken: f.breaks,
    bronnen: f.sources, heeftSekse: !!f.bySex,
  }, null, 1));
}
