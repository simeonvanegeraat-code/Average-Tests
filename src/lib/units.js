/**
 * Een eenheid omrekenen is geen statistiek: 1 m² is per definitie 10,7639 vierkante voet.
 * Stond tot 26 december 2026 op twee plekken, en de woningpagina had hem als derde nodig.
 */
export const SQUARE_FEET = 10.7639;

/** Een getal met zijn eenheid in een zin: "149.4 m²", maar "10.9%" zonder spatie, zoals overal op de site. */
export const withUnit = (value, unit) => (unit ? `${value}${unit === '%' ? '' : ' '}${unit}` : `${value}`);
