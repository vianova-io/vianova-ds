import { createLucideIcon, type LucideIcon } from "lucide-react";

/**
 * Candidate icons for the control workspace: the shapes Lucide does not have,
 * drawn the way the DS already draws the ones it had to invent.
 *
 * `registry/vianova/product/regulation-type-icons.tsx` set the method -- take
 * production's glyph, redraw it on Lucide's grid (24x24 box, 2px round-capped
 * stroke, no fill, `currentColor`), wrap it in `createLucideIcon` so `size`,
 * `strokeWidth` and `className` behave as they do on a stock icon. These follow
 * it, from the same source: the Vianova Design System 1.1 Figma library, whose
 * 206 `icon/*` components cover the whole shared fleet.
 *
 * Nothing here duplicates an icon Lucide already ships well. `Bike` and `Car`
 * are Lucide's own, re-exported so the fleet is one import, and the three
 * two-wheelers share Lucide's `bike` wheels exactly -- r 3.5 at cy 17.5, cx 5.5
 * and 18.5 -- so a fleet filter does not change ride height as you read down it.
 */

type Node = Parameters<typeof createLucideIcon>[1];

const p = (d: string, key: string): Node[number] => ["path", { d, key }];
/**
 * A wheel on the road, which is y 21 for every vehicle in the set because it is
 * y 21 in Lucide's own `bike` and `car`. The road is the invariant, not the
 * axle: a kick scooter's wheels really are half a moped's, and at 14px that
 * difference is the only thing that tells the two apart at a glance.
 *
 * The road sets the bottom of the drawing; the bar height sets the top, and it
 * is chosen so the ink box lands where Lucide's own vehicles put theirs -- 0.5
 * to 1.15 below the box centre (`bike` and `truck` 0.5, `bus` and `caravan`
 * 1.0, `car` 1.15). Anchoring to the road alone pushed these to 1.75 and 2.5,
 * which read as sinking in a row beside `Bike`.
 */
const wheel = (cx: number, r: number, key: string): Node[number] => [
  "circle",
  { cx: String(cx), cy: String(21 - r), r: String(r), key },
];

/** Big wheels, as Lucide's `bike` has them. */
const BIG = [wheel(5.5, 3.5, "rear"), wheel(18.5, 3.5, "front")];
/** Little ones, for the deck-and-stem machines. */
const SMALL = [wheel(4.5, 2.5, "rear"), wheel(19.5, 2.5, "front")];

/** Raw geometry, for anything that needs the SVG rather than a component. */
export const FLEET_ICON_NODES = {
  /*
   * A kick scooter: little wheels, a deck slung between them and a stem raked
   * forward over the front one. The small wheels do the work -- they are what
   * stops this reading as a bicycle in a 14px table cell.
   */
  scooter: [
    ...SMALL,
    p("M7 18.5h8.5", "deck"),
    p("m15.5 18.5 3.5-14", "stem"),
    p("M16.5 4.5h5", "bar"),
  ],
  /*
   * The same machine with a saddle on it -- a seated e-scooter. The saddle sits
   * over the deck's back half on a post, which is the one silhouette a kick
   * scooter never has.
   */
  "scooter-seated": [
    ...SMALL,
    p("M7 18.5h8.5", "deck"),
    p("m15.5 18.5 3.5-14", "stem"),
    p("M16.5 4.5h5", "bar"),
    p("M12 13.5H8.5v5", "seat"),
  ],
  /*
   * A moped: big wheels, the seat back over the rear one, and a leg shield that
   * CURVES up to the bars where the scooter's stem runs straight. Mass at the
   * back and a curve at the front -- the profile reads before the parts do.
   */
  moped: [
    ...BIG,
    p("M3.5 12.5h6", "seat"),
    p("M9.5 12.5v5h4c0-6 1.3-10 3.5-12.5", "frame"),
    p("M14.5 5h5", "bar"),
  ],
} satisfies Record<string, Node>;

export type FleetIconName = keyof typeof FLEET_ICON_NODES;

const icon = (name: FleetIconName) =>
  createLucideIcon(`fleet-${name}`, FLEET_ICON_NODES[name]);

export const Scooter: LucideIcon = icon("scooter");
export const ScooterSeated: LucideIcon = icon("scooter-seated");
export const Moped: LucideIcon = icon("moped");

/**
 * A solid silhouette per stream, for the one place a stroke cannot go: the
 * glyph inside a map dot.
 *
 * `Mark` gives it a 16px disc with 3px of padding, so the drawing lands at
 * about 10px -- where a 24-grid 2px stroke thins to 0.8px and disappears. The
 * outlines are Lucide's own geometry, filled: `flag` and `triangle-alert`
 * verbatim, and the scooter above thickened into bars. Same picture in the
 * legend, the tray and on the map, which is the whole point of a glyph instead
 * of a third shade of red.
 */
export const STREAM_SOLID = {
  // Lucide's `flag` wave, filled, widened to the triangle's footprint and set
  // on a squared 2-wide pole. Drawn from x 2.6 to 21.4 and y 2 to 22, so the
  // ink box is centred on the grid rather than sitting left of it.
  reports: {
    d:
      "M4.6 15.4s1.1-1.1 4.2-1.1 5.2 2.1 8.4 2.1 4.2-1.1 4.2-1.1V3.2" +
      "s-1.1 1.1-4.2 1.1-5.2-2.1-8.4-2.1-4.2 1.1-4.2 1.1z" +
      "M2.6 2h2v20h-2z",
  },
  // Lucide's `triangle-alert`, filled, with the bar and the dot punched OUT so
  // the disc's own colour reads through them whatever colour it is.
  infringements: {
    d:
      "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3z" +
      "M10.9 9h2.2v5h-2.2z" +
      "M12 16.1a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6z",
    evenOdd: true,
  },
  // The scooter above, every stroke turned into a bar of the same weight.
  vehicles: {
    d:
      "M2 18.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0" +
      "M17 18.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0" +
      "M6 17h10.2v3H6z" +
      "M14.6 20 17.9 5.4h2.2L16.8 20z" +
      "M16.2 4.4h5.6v2.2h-5.6z",
  },
} satisfies Record<string, { d: string; evenOdd?: true }>;

/** A standalone SVG file's text, as Lucide publishes its own. */
export function fleetIconSvg(name: FleetIconName): string {
  const body = FLEET_ICON_NODES[name]
    .map(([tag, attrs]) => {
      const a = Object.entries(attrs)
        .filter(([k]) => k !== "key")
        .map(([k, v]) => `${k}="${String(v)}"`)
        .join(" ");
      return `  <${String(tag)} ${a} />`;
    })
    .join("\n");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">\n${body}\n</svg>\n`;
}
