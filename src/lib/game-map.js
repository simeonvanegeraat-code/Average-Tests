/**
 * De kaart van het land van de dag: hoe ver twee landen van elkaar liggen, en het kader.
 *
 * Alleen op de server en in de controles, want dit rekent op alle grenzen in data/geo/europe.json.
 * De browser krijgt per land een lijstje met wat heet en wat warm is.
 *
 * **Van grens tot grens, niet van midden tot midden.** Het midden van Noorwegen ligt ver van dat van
 * Finland, en toch zijn het buren. Op de kaart zie je of twee landen elkaar raken, dus daar moet
 * "heet" bij kloppen.
 */
import geo from '../../data/geo/europe.json' with { type: 'json' };

/**
 * Hoeveel kilometer één stap op de kaart is. Nagerekend op 1 januari 2027 met de projectie uit
 * scripts/build-geo.mjs: van Cabo da Roca naar de oostpunt van Cyprus is 3.881 kilometer in het
 * platte vlak en 806,8 stappen. Ander kader in build-geo.mjs, dan verandert dit mee;
 * `npm run game:validate` rekent het na.
 */
export const KM = 4.81;

/** Hooguit zoveel kilometer van grens tot grens. Heet is een buurland, of net over het water. */
export const HOT = 100;
export const WARM = 700;

/** De hoekpunten van een land, per stuk. De paden beginnen met M en gaan verder in stapjes (l). */
export function outline(code) {
  return geo.countries[code].d.split('M').filter(Boolean).map((piece) => {
    const steps = piece.match(/-?[\d.]+/g).map(Number);
    const points = [[steps[0], steps[1]]];
    for (let i = 2; i < steps.length; i += 2) {
      const [x, y] = points.at(-1);
      points.push([x + steps[i], y + steps[i + 1]]);
    }
    return points;
  });
}

/** De afstand van een punt tot het lijnstuk van a naar b. */
function toLine([x, y], [ax, ay], [bx, by]) {
  const [dx, dy] = [bx - ax, by - ay];
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}

/** Het vak om een rij punten: links, boven, rechts, onder. */
const edges = (points) => [0, 1].map((axis) => points.map((point) => point[axis])).flatMap((all) => [Math.min(...all), Math.max(...all)]);

/** De kleinste afstand van de punten van het ene land tot de grens van het andere, als die onder `least` ligt. */
const oneWay = (from, to, least) => {
  const [left, right, top, bottom] = edges(to.flat());
  for (const point of from.flat()) {
    /** Ligt het hele andere land al verder dan het beste tot nu toe, dan kan dit punt niet winnen. */
    if (Math.hypot(Math.max(left - point[0], 0, point[0] - right), Math.max(top - point[1], 0, point[1] - bottom)) >= least) continue;
    for (const piece of to) {
      for (let i = 0; i < piece.length; i++) least = Math.min(least, toLine(point, piece[i], piece[(i + 1) % piece.length]));
    }
  }
  return least;
};

/** Hoeveel kilometer er tussen de grenzen van twee landen zit. Buurlanden: 0. */
export function kilometres(a, b) {
  const [one, other] = [outline(a), outline(b)];
  return oneWay(other, one, oneWay(one, other, Infinity)) * KM;
}

/** Per land welke andere landen heet zijn en welke warm. De rest is koud. */
export function neighbours(codes) {
  const near = Object.fromEntries(codes.map((code) => [code, { hot: [], warm: [] }]));
  codes.forEach((a, i) => {
    for (const b of codes.slice(i + 1)) {
      const far = kilometres(a, b);
      const level = far <= HOT ? 'hot' : far <= WARM ? 'warm' : null;
      if (!level) continue;
      near[a][level].push(b);
      near[b][level].push(a);
    }
  });
  return near;
}

/** Het kader om de landen die meedoen. Turkije en IJsland vallen erbuiten, zodat de rest groter wordt. */
export function frame(codes, margin = 12) {
  const points = codes.flatMap((code) => outline(code).flat());
  const [xs, ys] = [0, 1].map((axis) => points.map((point) => point[axis]));
  const [x, y] = [Math.floor(Math.min(...xs) - margin), Math.floor(Math.min(...ys) - margin)];
  return { x, y, w: Math.ceil(Math.max(...xs) + margin - x), h: Math.ceil(Math.max(...ys) + margin - y) };
}

/** De vormen: eerst de landen die meedoen, groot naar klein, zodat een kleine buur bovenop ligt. */
export function shapes(codes) {
  const all = Object.entries(geo.countries).map(([code, { d, lx, ly, lr, area }]) => ({ code, d, x: lx, y: ly, r: lr, area }));
  return {
    playing: all.filter(({ code }) => codes.includes(code)).sort((a, b) => b.area - a.area),
    around: all.filter(({ code }) => !codes.includes(code)),
  };
}
