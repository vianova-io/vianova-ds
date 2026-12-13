/**
 * A city's worth of devices, generated rather than written out.
 *
 * The product's Control screen answers one question across 3,658 vehicles --
 * how many can be rented right now, and which cannot -- so the mockup needs a
 * fleet at that scale, not a dozen hand-written rows. Twelve rows make every
 * layout look fine; 3,658 is what shows whether the counts, the colours and
 * the table hold up.
 *
 * Generated from a fixed seed, so the screen is the same on every reload and
 * in every screenshot: a mockup that reshuffles itself cannot be compared
 * against yesterday's.
 */

import type { CategoryStyle } from "@/registry/vianova/lib/category-style";
import { OPERATORS, OPERATOR_STYLES } from "@/registry/vianova/lib/sample-datasets";

import { CENTER, REGULATION_SEEDS, SPREAD, ringOf } from "../_city/bordeaux";

/**
 * Who is on the street in Bordeaux: the five the DS ships, plus Yego.
 *
 * Yego is the moped operator the product's own Bordeaux view lists and the DS
 * does not, so it is added here rather than to the registry -- a mockup is not
 * a reason to grow the shipped sample data, and the one thing it needs is a
 * colour, which the category palette already has spare.
 */
export const PROVIDERS = [...OPERATORS, "Yego"] as const;

export type Provider = (typeof PROVIDERS)[number];

/** The shipped badges, and a palette colour for the one that has none. */
export const PROVIDER_STYLES: Record<string, CategoryStyle> = {
  ...OPERATOR_STYLES,
  Yego: { color: "#0f91b2" },
};

/** Now, for every "3 minutes ago" on the screen. A Monday afternoon. */
export const NOW = new Date("2026-12-07T15:00:00Z");

/**
 * The three buckets the city is counted in, and the whole point of the
 * screen: a device is rentable, spoken for, or out.
 */
export const AVAILABILITY = ["available", "reserved", "unavailable"] as const;

export type Availability = (typeof AVAILABILITY)[number];

export const AVAILABILITY_LABEL: Record<Availability, string> = {
  available: "Available",
  reserved: "Reserved",
  unavailable: "Unavailable",
};

/**
 * The finer status, and which bucket it rolls up into.
 *
 * The rail counts three; the table filters nine. Both are true at once
 * because the rollup is written down here rather than inferred twice -- the
 * bug this shape exists to prevent is a rail that says 244 are out while the
 * table, filtered to the statuses a reader thinks mean "out", shows 180.
 */
export const STATUS_BUCKET = {
  Available: "available",
  "Reserved": "reserved",
  "On a trip": "reserved",
  "Low battery": "unavailable",
  "In maintenance": "unavailable",
  "Needs rebalancing": "unavailable",
  "Out of service": "unavailable",
  Missing: "unavailable",
} as const satisfies Record<string, Availability>;

export type DeviceStatus = keyof typeof STATUS_BUCKET;

export const STATUSES = Object.keys(STATUS_BUCKET) as DeviceStatus[];

/** How often each status comes up, out of 1,000 devices. */
const STATUS_WEIGHT: Record<DeviceStatus, number> = {
  Available: 830,
  Reserved: 62,
  "On a trip": 41,
  "Low battery": 28,
  "In maintenance": 20,
  "Needs rebalancing": 11,
  "Out of service": 5,
  Missing: 3,
};

export const DEVICE_TYPES = ["scooter", "moped", "bike", "car"] as const;

export type DeviceType = (typeof DEVICE_TYPES)[number];

const TYPE_WEIGHT: Record<DeviceType, number> = {
  scooter: 520,
  moped: 300,
  bike: 150,
  car: 30,
};

/**
 * The last thing the device did, in the feed's own words.
 *
 * Lower case with underscores, as MDS writes them and as the product shows
 * them: this column is the raw event name, not a sentence, and dressing it up
 * would hide the fact that it comes off a feed.
 */
export const EVENTS = [
  "reservation_start",
  "reservation_stop",
  "trip_start",
  "trip_end",
  "user_drop_off",
  "maintenance_pick_up",
  "battery_low",
  "rebalance_drop_off",
  "comms_lost",
] as const;

export type DeviceEvent = (typeof EVENTS)[number];

/** Which events a status can plausibly have come from. */
const EVENTS_FOR: Record<DeviceStatus, DeviceEvent[]> = {
  Available: ["user_drop_off", "trip_end", "rebalance_drop_off", "reservation_stop"],
  Reserved: ["reservation_start"],
  "On a trip": ["trip_start"],
  "Low battery": ["battery_low", "trip_end"],
  "In maintenance": ["maintenance_pick_up"],
  "Needs rebalancing": ["user_drop_off", "trip_end"],
  "Out of service": ["maintenance_pick_up", "comms_lost"],
  Missing: ["comms_lost"],
};

export type Device = {
  /** The plate, which is what an operator and a city both call it by. */
  plate: string;
  provider: string;
  type: DeviceType;
  event: DeviceEvent;
  status: DeviceStatus;
  /** Minutes since the status last changed. */
  since: number;
  position: [number, number];
};

/* -------------------------------------------------------------------------- */
/* The generator                                                                */
/* -------------------------------------------------------------------------- */

/** mulberry32: small, fast, and the same sequence everywhere. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One draw from a weighted table. */
function pick<T extends string>(
  roll: number,
  weights: Record<T, number>,
): T {
  const keys = Object.keys(weights) as T[];
  const total = keys.reduce((sum, key) => sum + weights[key], 0);
  let at = roll * total;
  for (const key of keys) {
    at -= weights[key];
    if (at <= 0) return key;
  }
  return keys[keys.length - 1]!;
}

/**
 * A point in the city, bunched towards the middle.
 *
 * Two uniform draws averaged give a triangular distribution, which is enough
 * of a bell for this: the fleet thins out towards the ring road the way a
 * real one does, without pretending to model demand. How far it reaches is
 * the city's own number, in `SPREAD`, not one written down twice.
 */
function spot(rand: () => number): [number, number] {
  const spread = (a: number) => (rand() + rand() - 1) * a;
  return [
    Number((CENTER[0] + spread(SPREAD[0])).toFixed(5)),
    Number((CENTER[1] + spread(SPREAD[1])).toFixed(5)),
  ];
}

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";

function plateOf(rand: () => number): string {
  const letter = () => LETTERS[Math.floor(rand() * LETTERS.length)]!;
  const digit = () => Math.floor(rand() * 10);
  return `${letter()}${letter()}${digit()}${digit()}${digit()}${letter()}${letter()}`;
}

/** How large the city's fleet is, matching the product's own Bordeaux count. */
export const FLEET_SIZE = 3658;

function build(): Device[] {
  const rand = seeded(20261207);
  const devices: Device[] = [];
  const seen = new Set<string>();
  while (devices.length < FLEET_SIZE) {
    const plate = plateOf(rand);
    if (seen.has(plate)) continue;
    seen.add(plate);
    const status = pick(rand(), STATUS_WEIGHT);
    const events = EVENTS_FOR[status];
    const type = pick(rand(), TYPE_WEIGHT);
    devices.push({
      plate,
      provider: PROVIDERS[Math.floor(rand() * PROVIDERS.length)]!,
      type,
      status,
      event: events[Math.floor(rand() * events.length)]!,
      /*
       * Skewed hard towards the recent: a fleet feed updates constantly, so
       * most devices changed state minutes ago and the long tail is the
       * handful nobody has touched since yesterday.
       */
      since: Math.round(1 + rand() ** 2.2 * 2600),
      position: spot(rand),
    });
  }
  return devices;
}

export const DEVICES: Device[] = build();

/* -------------------------------------------------------------------------- */
/* What the screen counts                                                       */
/* -------------------------------------------------------------------------- */

export const bucketOf = (device: Device): Availability =>
  STATUS_BUCKET[device.status];

/** How many devices sit in each bucket, counted once. */
export function tally(devices: readonly Device[]): Record<Availability, number> {
  const counts: Record<Availability, number> = {
    available: 0,
    reserved: 0,
    unavailable: 0,
  };
  for (const device of devices) counts[bucketOf(device)] += 1;
  return counts;
}

/**
 * The share of the fleet a rider could actually get to.
 *
 * Reserved counts as available here, which looks wrong until you ask what the
 * number is for: it answers "is the fleet working", and a reserved device is
 * one that is working so well somebody is already walking towards it. Only
 * the unavailable bucket is a device the city is not getting any use out of.
 */
export function availabilityOf(devices: readonly Device[]): number {
  if (devices.length === 0) return 0;
  const counts = tally(devices);
  return ((devices.length - counts.unavailable) / devices.length) * 100;
}

/** How long ago, in the one or two words a table cell has room for. */
export function sinceLabel(minutes: number): string {
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h`;
  return `${Math.floor(hours / 24)} d`;
}

/* -------------------------------------------------------------------------- */
/* Infringements                                                                */
/* -------------------------------------------------------------------------- */

/**
 * Whether a spot falls inside a ring, by ray casting.
 *
 * Crude -- flat coordinates, no winding rule -- and right for the job: these
 * zones are a few hundred metres across in one city, so the curvature a
 * proper test would account for is smaller than the zones were drawn to.
 */
function inside(point: [number, number], ring: [number, number][]): boolean {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!;
    const [xj, yj] = ring[j]!;
    if (
      yi > point[1] !== yj > point[1] &&
      point[0] < ((xj - xi) * (point[1] - yi)) / (yj - yi) + xi
    )
      hit = !hit;
  }
  return hit;
}

/** The rings a device is not allowed to be standing in, drawn once. */
const FORBIDDEN = REGULATION_SEEDS.filter(
  (seed) => seed.on && (seed.type === "No go" || seed.type === "No parking"),
).map((seed) => ({ name: seed.name, ring: ringOf(seed.geometry) }));

/**
 * The regulation a device is breaching, if any.
 *
 * Computed from the same geometry the map draws rather than written down
 * beside it, so the headline count and the shapes under the dots can never
 * disagree -- and so that dragging a zone in a later pass moves the number
 * with it.
 */
export function breachOf(device: Device): string | null {
  /* Only a device at rest. A moped crossing a no-go zone on a trip is
     traffic; one left standing in it is an infringement. */
  if (device.status === "On a trip") return null;
  for (const zone of FORBIDDEN)
    if (inside(device.position, zone.ring)) return zone.name;
  return null;
}

/** Every device currently standing somewhere it should not be. */
export const BREACHING: Device[] = DEVICES.filter(
  (device) => breachOf(device) !== null,
);
