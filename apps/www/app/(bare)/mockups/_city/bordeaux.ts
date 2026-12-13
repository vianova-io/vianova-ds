/**
 * Bordeaux, as the Control mockup draws it.
 *
 * The screen it is rebuilding is the product's own Bordeaux Control view, so
 * the city under the dots is Bordeaux rather than the Brussels every earlier
 * mockup in this folder used: a fleet whose counts match the product but whose
 * map is somewhere else is a mockup you cannot hold up next to the real thing.
 *
 * Fourteen regulations across the product's four types: three parking zones
 * that are whole districts, four no-parking squares and streets, five no-go
 * areas -- the parks, the big squares and the station forecourt -- and two
 * low-speed corridors. The squares and parks are rings; the streets are lines
 * widened by `corridorAround`, which is also what the no-go test reads, so the
 * shape the map fills and the shape a device is judged against are the same
 * one.
 *
 * Every place sits on OpenStreetMap's own centre and bounding box for it
 * rather than on a coordinate read off the basemap by eye. That is worth the
 * lookup: a park two streets from where the label says it is reads as a bug in
 * the map, and the infringement count is drawn from these shapes, so a zone in
 * the wrong place quietly makes the headline number wrong too.
 *
 * It lives here rather than inside the mockup because it is the city, not the
 * screen.
 */

import { circleAround, corridorAround } from "@/registry/vianova/lib/zone-geometry";

/** The left bank just west of the Garonne, where the product opens. */
export const CENTER: [number, number] = [-0.5786, 44.8418];
export const ZOOM = 12.6;

/**
 * How far the fleet spreads from the centre, in degrees.
 *
 * Bordeaux is taller than it is wide once you leave the quays, so the two are
 * not the same number: 0.05 of longitude is about 4 km here and 0.034 of
 * latitude about 3.8 km, which lands the fleet between the ring road and the
 * river without pretending to model demand.
 */
export const SPREAD: [number, number] = [0.05, 0.034];

export const REGULATION_TYPES = [
  "Parking",
  "No parking",
  "No go",
  "Low speed",
] as const;

export type RegulationType = (typeof REGULATION_TYPES)[number];

export type Zone =
  | { kind: "area"; ring: [number, number][] }
  | { kind: "corridor"; line: [number, number][]; width: number };

export type RegulationSeed = {
  name: string;
  /** The product's four, as its Regulation type filter lists them. */
  type: RegulationType;
  zone: string;
  applies: string;
  active: string;
  /** Whether it is in force at 7 Dec 2026, 15:00 -- a Monday afternoon. */
  on: boolean;
  geometry: Zone;
};

/**
 * A park or square as a ring, from its middle and how far across it is.
 *
 * `circleAround` closes its ring and `ringOf` closes it again, so the last
 * point comes off here: a ring with its first point twice over draws the same
 * but reads as a mistake.
 */
const around = (
  centre: [number, number],
  radius: number,
): [number, number][] =>
  circleAround(centre, radius).slice(0, -1) as [number, number][];

export const REGULATION_SEEDS: RegulationSeed[] = [
  /* ---- Parking: three districts ---------------------------------------- */
  {
    name: "RPZ (regulated parking zone) — Bordeaux Centre",
    type: "Parking",
    zone: "Bordeaux Centre",
    applies: "All operators",
    active: "Mon–Sat, 09:00–21:00",
    on: true,
    geometry: {
      kind: "area",
      ring: [
        [-0.582, 44.84],
        [-0.5812, 44.844],
        [-0.579, 44.8462],
        [-0.5745, 44.8475],
        [-0.57, 44.8468],
        [-0.5681, 44.844],
        [-0.5676, 44.841],
        [-0.569, 44.8382],
        [-0.572, 44.8368],
        [-0.576, 44.8362],
        [-0.5795, 44.8372],
      ],
    },
  },
  {
    name: "RPZ (regulated parking zone) — Saint-Michel",
    type: "Parking",
    zone: "Saint-Michel",
    applies: "All operators",
    active: "Mon–Sat, 09:00–19:00",
    on: true,
    geometry: {
      kind: "area",
      ring: [
        [-0.579, 44.8362],
        [-0.5755, 44.8368],
        [-0.5712, 44.8368],
        [-0.5678, 44.8378],
        [-0.566, 44.835],
        [-0.5668, 44.8318],
        [-0.57, 44.8295],
        [-0.5745, 44.829],
        [-0.578, 44.8302],
        [-0.5795, 44.833],
      ],
    },
  },
  {
    name: "RPZ (regulated parking zone) — La Bastide",
    type: "Parking",
    zone: "La Bastide",
    applies: "All operators",
    active: "Mon–Fri, 18:00–08:00",
    on: false,
    geometry: {
      kind: "area",
      ring: [
        [-0.56, 44.847],
        [-0.554, 44.8482],
        [-0.549, 44.846],
        [-0.5478, 44.842],
        [-0.55, 44.8385],
        [-0.5545, 44.8365],
        [-0.559, 44.8375],
        [-0.559, 44.8405],
        [-0.5585, 44.844],
      ],
    },
  },

  /* ---- No parking: the pedestrian streets and two squares -------------- */
  {
    name: "No parking — Rue Sainte-Catherine",
    type: "No parking",
    zone: "Bordeaux Centre",
    applies: "All operators",
    active: "Always",
    on: true,
    geometry: {
      kind: "corridor",
      line: [
        [-0.57417, 44.842],
        [-0.574, 44.84],
        [-0.57393, 44.83842],
        [-0.5735, 44.836],
        [-0.573, 44.8335],
        [-0.5725, 44.8315],
      ],
      width: 20,
    },
  },
  {
    name: "No parking — Place de la Bourse",
    type: "No parking",
    zone: "Bordeaux Centre",
    applies: "All operators",
    active: "Always",
    on: true,
    geometry: { kind: "area", ring: around([-0.57038, 44.84146], 60) },
  },
  {
    name: "No parking — Place de la Victoire",
    type: "No parking",
    zone: "Saint-Michel",
    applies: "All operators",
    active: "Always",
    on: true,
    geometry: { kind: "area", ring: around([-0.57233, 44.83099], 75) },
  },
  {
    name: "No parking — Quai des Chartrons",
    type: "No parking",
    zone: "Chartrons",
    applies: "All operators",
    active: "Sat–Sun, 10:00–20:00",
    on: false,
    geometry: {
      kind: "corridor",
      line: [
        [-0.5698, 44.8495],
        [-0.56840, 44.8515],
        [-0.56667, 44.85335],
        [-0.5652, 44.8552],
      ],
      width: 26,
    },
  },

  /* ---- No go: the parks, the squares, the station ----------------------- */
  {
    name: "No go — Place des Quinconces",
    type: "No go",
    zone: "Bordeaux Centre",
    applies: "All operators",
    active: "Always",
    on: true,
    geometry: {
      kind: "area",
      ring: [
        [-0.57745, 44.8477],
        [-0.57375, 44.84784],
        [-0.57365, 44.8437],
        [-0.5773, 44.84354],
      ],
    },
  },
  {
    name: "No go — Jardin Public",
    type: "No go",
    zone: "Chartrons",
    applies: "All operators",
    active: "Always",
    on: true,
    geometry: {
      kind: "area",
      ring: [
        [-0.5817, 44.8476],
        [-0.58135, 44.8501],
        [-0.5764, 44.85055],
        [-0.57551, 44.8493],
        [-0.57615, 44.8473],
      ],
    },
  },
  {
    name: "No go — Parc Bordelais",
    type: "No go",
    zone: "Caudéran",
    applies: "All operators",
    active: "Always",
    on: true,
    geometry: { kind: "area", ring: around([-0.60373, 44.85266], 300) },
  },
  {
    name: "No go — Place Pey-Berland",
    type: "No go",
    zone: "Bordeaux Centre",
    applies: "All operators",
    active: "Always",
    on: true,
    geometry: { kind: "area", ring: around([-0.57855, 44.83773], 85) },
  },
  {
    name: "No go — Parvis Saint-Jean",
    type: "No go",
    zone: "Saint-Jean",
    applies: "All operators",
    active: "Always",
    on: true,
    geometry: { kind: "area", ring: around([-0.55607, 44.82582], 95) },
  },

  /* ---- Low speed: the bridge and the shopping street ------------------- */
  {
    name: "Low speed — Pont de Pierre",
    type: "Low speed",
    zone: "Bordeaux Centre",
    applies: "Scooters, Mopeds",
    active: "Always",
    on: true,
    geometry: {
      kind: "corridor",
      line: [
        [-0.56528, 44.837],
        [-0.5637, 44.83795],
        [-0.562, 44.839],
        [-0.56042, 44.83985],
      ],
      width: 24,
    },
  },
  {
    name: "Low speed — Cours de l'Intendance",
    type: "Low speed",
    zone: "Bordeaux Centre",
    applies: "Scooters, Bikes",
    active: "Always",
    on: true,
    geometry: {
      kind: "corridor",
      line: [
        [-0.57453, 44.84166],
        [-0.5765, 44.8419],
        [-0.5782, 44.84205],
        [-0.57977, 44.84216],
      ],
      width: 22,
    },
  },
];

/** Where each zone is drawn, by regulation name. */
export const REGULATION_ZONE: Record<string, Zone> = Object.fromEntries(
  REGULATION_SEEDS.map((seed) => [seed.name, seed.geometry]),
);

/** A regulation's rule type as the DS names it, for `ruleTypeColor`. */
export const RULE_TYPE_KEY: Record<
  string,
  "parking" | "no_parking" | "no_go" | "low_speed"
> = {
  Parking: "parking",
  "No parking": "no_parking",
  "No go": "no_go",
  "Low speed": "low_speed",
};

/** A zone as a closed ring MapLibre can fill, corridors widened into one. */
export function ringOf(zone: Zone): [number, number][] {
  return zone.kind === "area"
    ? [...zone.ring, zone.ring[0]!]
    : (corridorAround(zone.line, zone.width / 2) as [number, number][]);
}
