/**
 * The city under the Control workspace's sample: Lisbon, with rules that
 * nobody has passed.
 *
 * Lisbon because it is the city every other sample in this registry is set
 * in -- the trips, the parking bays, the regulations page -- so the Control
 * workspace opens on the same streets as the workspaces beside it.
 *
 * WHAT IS REAL AND WHAT IS NOT
 *
 * The place names are real, because a zone called "Zone 14" teaches nobody
 * what a name column has to hold. Everything else is made up for the sample:
 * the shapes are rectangles, rounded patches and a few hand-drawn outlines
 * placed on those places, not any authority's geometry, and the rules, who
 * they apply to and when they are active are invented to give the screen all
 * eight rule types and a spread of sizes. Nothing here is a regulation that
 * exists, and none of it was read from a customer's data.
 *
 * Thirty-one of them: numbered bays the size of a real bay, no-go patches on
 * the gardens and at two school gates, low-speed areas on the old streets,
 * three no-parking orders including one set of road works, the districts a
 * cap is counted in, and one each of max parked, max unavailable and no
 * deployment. None covers the whole city: a rule drawn over all of it tints
 * every street, and the map under the fleet stops being neutral.
 *
 * It is a module of its own, rather than part of the fleet beside it, because
 * it is the city and not the vehicles: the fleet reads it to know where land
 * is and which ground is forbidden.
 */

import { corridorAround } from "@/registry/vianova/lib/zone-geometry";

/** A little north of the Baixa, towards Marquês de Pombal: where a fleet sits. */
export const CENTER: [number, number] = [-9.1425, 38.7275];
export const ZOOM = 12.6;

/**
 * How far the fleet spreads from the centre, in degrees.
 *
 * 0.04 of longitude is about 3.5 km at this latitude and 0.027 of latitude
 * about 3 km: from Alcântara to Beato and from the river up to Campo Grande.
 * Not the same number twice, because the city is wider than it is deep and
 * the river takes the whole of its southern side.
 */
export const SPREAD: [number, number] = [0.04, 0.027];

/**
 * The north bank of the Tagus: the furthest south a point can be and still
 * be on land, at a given longitude, west to east.
 *
 * The fleet is scattered in an ellipse, and without this several hundred
 * scooters stand in the river -- which is the first thing anybody looks at
 * and the first thing they disbelieve.
 *
 * Longitude first, sorted, and linear between the points. It is drawn a
 * street or two inland of the real quay on purpose: this is a mask for
 * scattering a sample fleet, not a coastline anybody should measure with,
 * and a vehicle on the quay wall reads as one in the water.
 */
const SHORE: [number, number][] = [
  [-9.2, 38.697],
  [-9.18, 38.7005],
  [-9.165, 38.7035],
  [-9.15, 38.7065],
  [-9.14, 38.708],
  [-9.13, 38.7095],
  [-9.122, 38.7135],
  [-9.115, 38.718],
  [-9.108, 38.725],
  [-9.104, 38.732],
  [-9.1, 38.741],
  [-9.097, 38.751],
  [-9.094, 38.761],
];

/** Whether a point is on the city's side of the water. */
export function onLand(lon: number, lat: number): boolean {
  if (lon <= SHORE[0]![0]) return lat >= SHORE[0]![1];
  /* East of the last point the bank has turned north: it is all estuary. */
  if (lon >= SHORE[SHORE.length - 1]![0]) return false;
  for (let i = 1; i < SHORE.length; i += 1) {
    const [x0, y0] = SHORE[i - 1]!;
    const [x1, y1] = SHORE[i]!;
    if (lon <= x1) return lat >= y0 + ((lon - x0) / (x1 - x0)) * (y1 - y0);
  }
  return false;
}

/**
 * The eight rule types the sample uses, in the order the product's filter
 * lists them.
 *
 * The labels are the design system's own, from `RULE_TYPES` in
 * `product/rule-type-icon`, so the legend, the table tile and the map fill
 * all name a rule the same way the product does.
 */
export const REGULATION_TYPES = [
  "Parking",
  "No parking",
  "No go",
  "Low speed",
  "Cap",
  "Max parked",
  "Max unavailable",
  "No deployment",
] as const;

export type RegulationType = (typeof REGULATION_TYPES)[number];

export type Zone =
  | { kind: "area"; ring: [number, number][] }
  | { kind: "corridor"; line: [number, number][]; width: number };

export type RegulationSeed = {
  name: string;
  /** One of the product's twelve, as its Regulation type filter lists them. */
  type: RegulationType;
  /** The neighbourhood it is in, for the table's Zone column. */
  zone: string;
  applies: string;
  active: string;
  /** Whether it is in force at 7 Dec 2026, 15:00 -- a Monday afternoon. */
  on: boolean;
  geometry: Zone;
};

/* -------------------------------------------------------------------------- */
/* Drawing a shape from a place and a size                                      */
/* -------------------------------------------------------------------------- */

/** Degrees per metre here. A degree of longitude is 86.9 km at 38.7 N. */
const LAT_PER_M = 1 / 111_320;
const LON_PER_M = 1 / 86_870;

const point = (
  at: [number, number],
  east: number,
  north: number,
): [number, number] => [
  Number((at[0] + east * LON_PER_M).toFixed(5)),
  Number((at[1] + north * LAT_PER_M).toFixed(5)),
];

/**
 * A rectangle, `across` by `along` metres, turned clockwise by `turn` degrees.
 *
 * What a bay, a square or a planted avenue is, near enough. The turn is
 * there because almost nothing in a city is square to north, and a zone that
 * is reads as a placeholder.
 */
function block(
  at: [number, number],
  across: number,
  along: number,
  turn = 0,
): Zone {
  const a = (turn * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const corner = (x: number, y: number) =>
    point(at, x * cos + y * sin, y * cos - x * sin);
  return {
    kind: "area",
    ring: [
      corner(-across / 2, -along / 2),
      corner(across / 2, -along / 2),
      corner(across / 2, along / 2),
      corner(-across / 2, along / 2),
    ],
  };
}

/**
 * A rounded patch of about `radius` metres: a garden, a school's surroundings.
 *
 * Nine corners whose distance from the middle rises and falls a little, so it
 * is neither a circle nor a regular polygon -- both of which look drawn by a
 * tool rather than by somebody walking a boundary. `lean` moves where the
 * bulges fall, so two patches of one size are not the same shape twice. No
 * random numbers: the same call draws the same patch on every load.
 */
function patch(at: [number, number], radius: number, lean = 0): Zone {
  const corners = 9;
  return {
    kind: "area",
    ring: Array.from({ length: corners }, (_, i) => {
      const angle = (i / corners) * Math.PI * 2;
      const r = radius * (1 + 0.16 * Math.sin(i * 2.4 + lean));
      return point(at, Math.cos(angle) * r, Math.sin(angle) * r);
    }),
  };
}

const outline = (ring: [number, number][]): Zone => ({ kind: "area", ring });

const EVERYONE = "All operators";
const ALWAYS = "Always";

/**
 * The rules.
 *
 * Mostly areas, and two corridors: a street is a line with a width, and
 * saying so is what lets a road works order follow the street instead of
 * boxing the block it runs through.
 */
export const REGULATION_SEEDS: RegulationSeed[] = [
  /* ---- Parking: numbered bays, each about the size of a real one ----------- */
  {
    name: "Bay 01 Rossio",
    type: "Parking",
    zone: "Baixa",
    applies: EVERYONE,
    active: ALWAYS,
    on: true,
    geometry: block([-9.139, 38.7143], 24, 9, -8),
  },
  {
    name: "Bay 02 Cais do Sodré",
    type: "Parking",
    zone: "Cais do Sodré",
    applies: EVERYONE,
    active: ALWAYS,
    on: true,
    geometry: block([-9.144, 38.7072], 26, 9, 80),
  },
  {
    name: "Bay 03 Marquês de Pombal",
    type: "Parking",
    zone: "Avenida",
    applies: EVERYONE,
    active: ALWAYS,
    on: true,
    geometry: block([-9.1492, 38.7249], 22, 9, 35),
  },
  {
    name: "Bay 04 Saldanha",
    type: "Parking",
    zone: "Avenidas Novas",
    applies: EVERYONE,
    active: ALWAYS,
    on: true,
    geometry: block([-9.1448, 38.7353], 24, 10, 4),
  },
  {
    name: "Bay 05 Campo Pequeno",
    type: "Parking",
    zone: "Avenidas Novas",
    applies: EVERYONE,
    active: ALWAYS,
    on: true,
    geometry: block([-9.1447, 38.742], 28, 9, 90),
  },
  {
    name: "Bay 06 Alameda",
    type: "Parking",
    zone: "Arroios",
    applies: EVERYONE,
    active: ALWAYS,
    on: true,
    geometry: block([-9.1335, 38.7372], 24, 9, 70),
  },
  {
    name: "Bay 07 Estrela",
    type: "Parking",
    zone: "Estrela",
    applies: EVERYONE,
    active: ALWAYS,
    on: true,
    geometry: block([-9.1588, 38.7137], 22, 9, -20),
  },
  {
    name: "Bay 08 Entrecampos",
    type: "Parking",
    zone: "Alvalade",
    applies: EVERYONE,
    active: ALWAYS,
    on: true,
    geometry: block([-9.1483, 38.7473], 26, 10, 12),
  },

  /* ---- No parking: two squares, and a street that is being dug up ---------- */
  {
    name: "Praça do Comércio",
    type: "No parking",
    zone: "Baixa",
    applies: EVERYONE,
    active: ALWAYS,
    on: true,
    geometry: block([-9.1364, 38.7078], 170, 150, -8),
  },
  {
    name: "Praça da Figueira",
    type: "No parking",
    zone: "Baixa",
    applies: EVERYONE,
    active: ALWAYS,
    on: true,
    geometry: block([-9.1378, 38.7137], 95, 85, -8),
  },
  {
    name: "Road works, Almirante Reis",
    type: "No parking",
    zone: "Arroios",
    applies: EVERYONE,
    active: "Until 31 Jan 2027",
    on: true,
    geometry: {
      kind: "corridor",
      line: [
        [-9.1352, 38.722],
        [-9.1351, 38.7243],
        [-9.1349, 38.7265],
      ],
      width: 30,
    },
  },

  /* ---- No go: the gardens, the castle, and two school gates ---------------- */
  {
    name: "Jardim da Estrela",
    type: "No go",
    zone: "Estrela",
    applies: EVERYONE,
    active: ALWAYS,
    on: true,
    geometry: patch([-9.1596, 38.7143], 105, 0.4),
  },
  {
    name: "Parque Eduardo VII, upper lawn",
    type: "No go",
    zone: "Avenida",
    applies: EVERYONE,
    active: ALWAYS,
    on: true,
    geometry: patch([-9.1535, 38.73], 100, 1.7),
  },
  {
    name: "Jardim do Príncipe Real",
    type: "No go",
    zone: "Príncipe Real",
    applies: EVERYONE,
    active: ALWAYS,
    on: true,
    geometry: patch([-9.1486, 38.7166], 55, 2.9),
  },
  {
    name: "Castelo de São Jorge",
    type: "No go",
    zone: "Alfama",
    applies: EVERYONE,
    active: ALWAYS,
    on: true,
    geometry: patch([-9.1335, 38.7139], 95, 0.9),
  },
  {
    name: "Jardim Gulbenkian",
    type: "No go",
    zone: "Avenidas Novas",
    applies: EVERYONE,
    active: ALWAYS,
    on: true,
    geometry: patch([-9.154, 38.7372], 105, 2.2),
  },
  {
    name: "School gate, Arroios",
    type: "No go",
    zone: "Arroios",
    applies: EVERYONE,
    active: "Weekdays 07:30-18:00",
    on: true,
    geometry: patch([-9.1345, 38.733], 50, 3.6),
  },
  {
    name: "School gate, Campo de Ourique",
    type: "No go",
    zone: "Campo de Ourique",
    applies: EVERYONE,
    active: "Weekdays 07:30-18:00",
    on: true,
    geometry: patch([-9.1665, 38.7185], 50, 1.2),
  },
  {
    name: "Miradouro da Graça, June festival",
    type: "No go",
    zone: "Graça",
    applies: EVERYONE,
    active: "12-14 Jun",
    /* Dated to the summer, so it is on the books and not in force. */
    on: false,
    geometry: patch([-9.1313, 38.7164], 45, 0.2),
  },

  /* ---- Low speed: the old streets, and where people walk ------------------- */
  {
    name: "Baixa pedestrian streets",
    type: "Low speed",
    zone: "Baixa",
    applies: EVERYONE,
    active: ALWAYS,
    on: true,
    geometry: block([-9.1374, 38.7108], 360, 430, -8),
  },
  {
    name: "Avenida da Liberdade",
    type: "Low speed",
    zone: "Avenida",
    applies: EVERYONE,
    active: ALWAYS,
    on: true,
    geometry: {
      kind: "corridor",
      line: [
        [-9.142, 38.716],
        [-9.146, 38.7207],
        [-9.1497, 38.725],
      ],
      width: 70,
    },
  },
  {
    name: "Largo de Camões",
    type: "Low speed",
    zone: "Chiado",
    applies: EVERYONE,
    active: ALWAYS,
    on: true,
    geometry: patch([-9.1432, 38.7106], 115, 2.0),
  },
  {
    name: "Alfama lanes",
    type: "Low speed",
    zone: "Alfama",
    applies: EVERYONE,
    active: ALWAYS,
    on: true,
    geometry: patch([-9.1302, 38.7117], 190, 0.6),
  },
  {
    name: "School streets, Alvalade",
    type: "Low speed",
    zone: "Alvalade",
    applies: EVERYONE,
    active: "Weekdays 07:30-18:00",
    on: true,
    geometry: patch([-9.144, 38.7532], 150, 3.1),
  },
  {
    name: "Campo Grande garden, summer trial",
    type: "Low speed",
    zone: "Alvalade",
    applies: EVERYONE,
    active: "Jun-Sep",
    /* A trial that ended with the summer. */
    on: false,
    geometry: block([-9.1545, 38.7565], 150, 620, 6),
  },

  /* ---- Cap: the boundaries a cap is counted inside -------------------------- */
  {
    name: "Historic centre",
    type: "Cap",
    zone: "Baixa",
    applies: EVERYONE,
    active: ALWAYS,
    on: true,
    geometry: outline([
      [-9.15, 38.7082],
      [-9.128, 38.7108],
      [-9.1265, 38.7175],
      [-9.134, 38.7215],
      [-9.146, 38.7195],
      [-9.1515, 38.714],
    ]),
  },
  {
    name: "Avenidas Novas",
    type: "Cap",
    zone: "Avenidas Novas",
    applies: "Bolt, Lime",
    active: ALWAYS,
    on: true,
    geometry: outline([
      [-9.158, 38.728],
      [-9.14, 38.7275],
      [-9.137, 38.745],
      [-9.15, 38.75],
      [-9.16, 38.742],
    ]),
  },
  {
    name: "Alcântara riverside",
    type: "Cap",
    zone: "Alcântara",
    applies: "Voi",
    active: ALWAYS,
    on: true,
    geometry: outline([
      [-9.185, 38.7035],
      [-9.165, 38.7058],
      [-9.1655, 38.7102],
      [-9.186, 38.709],
    ]),
  },

  /* ---- One of each of the rest ---------------------------------------------- */
  {
    name: "Baixa and Chiado",
    type: "Max parked",
    zone: "Baixa",
    applies: EVERYONE,
    active: ALWAYS,
    on: true,
    geometry: outline([
      [-9.146, 38.7088],
      [-9.1335, 38.71],
      [-9.1335, 38.7165],
      [-9.146, 38.7165],
    ]),
  },
  {
    name: "Penha de França and Beato",
    type: "Max unavailable",
    zone: "Penha de França",
    applies: EVERYONE,
    active: ALWAYS,
    on: true,
    /*
     * A district, not the whole service area. A rule drawn over the entire
     * city tints every street on the map with its colour, and then the
     * basemap under the fleet is no longer neutral anywhere.
     */
    geometry: outline([
      [-9.128, 38.722],
      [-9.112, 38.724],
      [-9.108, 38.738],
      [-9.122, 38.741],
      [-9.13, 38.733],
    ]),
  },
  {
    name: "Parque Eduardo VII",
    type: "No deployment",
    zone: "Avenida",
    applies: EVERYONE,
    active: ALWAYS,
    on: true,
    geometry: block([-9.153, 38.7285], 300, 620, -32),
  },
];

/** Where each zone is drawn, by regulation name. */
export const REGULATION_ZONE: Record<string, Zone> = Object.fromEntries(
  REGULATION_SEEDS.map((seed) => [seed.name, seed.geometry]),
);

/** A regulation's rule type as the DS names it, for `ruleTypeColor`. */
export const RULE_TYPE_KEY: Record<
  string,
  | "parking"
  | "no_parking"
  | "no_go"
  | "low_speed"
  | "cap"
  | "max_parked"
  | "max_unavailable"
  | "operator_no_deployment"
> = {
  Parking: "parking",
  "No parking": "no_parking",
  "No go": "no_go",
  "Low speed": "low_speed",
  Cap: "cap",
  "Max parked": "max_parked",
  "Max unavailable": "max_unavailable",
  "No deployment": "operator_no_deployment",
};

/** A zone as a closed ring MapLibre can fill, corridors widened into one. */
export function ringOf(zone: Zone): [number, number][] {
  return zone.kind === "area"
    ? [...zone.ring, zone.ring[0]!]
    : (corridorAround(zone.line, zone.width / 2) as [number, number][]);
}
