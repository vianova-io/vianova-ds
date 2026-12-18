/**
 * A city's worth of devices, generated rather than written out.
 *
 * The Control workspace answers one question across a whole fleet -- how many
 * vehicles can be rented right now, and which cannot -- so its sample needs a
 * fleet at that scale, not a dozen hand-written rows. Twelve rows make every
 * layout look fine; three thousand is what shows whether the counts, the
 * colours and the table hold up.
 *
 * All of it is invented. The operators are the five the registry's other
 * samples already use, with the badges `sample-datasets` ships for them; how
 * many vehicles each runs, every plate, every status, where each one is
 * standing and when it last moved are made up, and stand for no operator's
 * real fleet in any city.
 *
 * Generated from a fixed seed, so the screen is the same on every reload and
 * in every screenshot: a sample that reshuffles itself cannot be compared
 * against yesterday's.
 */

import type { CategoryStyle } from "@/registry/vianova/lib/category-style";
import {
  OPERATORS,
  OPERATOR_STYLES,
} from "@/registry/vianova/lib/sample-datasets";
import {
  CENTER,
  REGULATION_SEEDS,
  SPREAD,
  onLand,
  ringOf,
} from "@/registry/vianova/lib/sample-control-city";

/**
 * Who is on the street: the registry's own five sample operators.
 *
 * The same list `sample-datasets` exports, so an operator is the same
 * operator -- same name, same colour, same badge -- here, in the trips file
 * and in the fleet-cap rule.
 */
export const PROVIDERS = OPERATORS;

export type Provider = (typeof PROVIDERS)[number];

/**
 * The badges: `sample-datasets`' own, untouched.
 *
 * Widened to a string key because the screen looks a style up by whatever
 * name a row carries, and a row may one day carry an operator this list has
 * not met.
 */
export const PROVIDER_STYLES: Record<string, CategoryStyle> = OPERATOR_STYLES;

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
  Reserved: "reserved",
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

/**
 * Two types: the two a shared fleet is mostly made of.
 *
 * Mopeds and cars exist and are left out. Each would put a row in the Vehicle
 * filter and a glyph in the table for a handful of devices, and the sample is
 * here to show the screen at scale, not every vehicle there is.
 */
export const DEVICE_TYPES = ["scooter", "bike"] as const;

export type DeviceType = (typeof DEVICE_TYPES)[number];

/**
 * The fleet, by operator and type.
 *
 * Operator and vehicle type are drawn together rather than one after the
 * other, because in a real city they are not independent: one operator runs
 * scooters only, another bicycles only. Drawing them separately would give
 * every operator the same mix, which no city has.
 *
 * The numbers are invented and deliberately uneven -- a legend whose rows are
 * all the same length shows nothing about how the bars behave -- and they add
 * up to FLEET_SIZE.
 */
const FLEET_MIX: { provider: Provider; type: DeviceType; count: number }[] = [
  { provider: "Bolt", type: "scooter", count: 620 },
  { provider: "Bolt", type: "bike", count: 180 },
  { provider: "Dott", type: "scooter", count: 430 },
  { provider: "Dott", type: "bike", count: 190 },
  { provider: "Gira", type: "bike", count: 360 },
  { provider: "Lime", type: "scooter", count: 540 },
  { provider: "Lime", type: "bike", count: 310 },
  { provider: "Voi", type: "scooter", count: 570 },
];

/**
 * The last thing the device did, in the feed's own words.
 *
 * Lower case with underscores, as MDS writes them. This is the value a
 * device carries, and what it is sorted and filtered by; it is no longer
 * what the column prints. `EVENT_LABEL` in the screen turns it into a
 * sentence, because the column is read down by somebody choosing where to
 * send a van, and `rebalance_drop_off` makes them translate every row.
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
  Available: [
    "user_drop_off",
    "trip_end",
    "rebalance_drop_off",
    "reservation_stop",
  ],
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
function pick<T extends string>(roll: number, weights: Record<T, number>): T {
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
 *
 * The city is on a river, so a draw that lands in the water is thrown away
 * and taken again rather than nudged ashore: nudging piles vehicles along the
 * waterline, which is a worse lie than the one it fixes. Ten tries, because
 * few draws are in the water and ten failures in a row is a number the
 * generator will not reach -- the cap is there so a mistake in `onLand`
 * cannot hang the page, and the tenth draw is kept rather than discarded so
 * the fleet keeps its exact size.
 */
function spot(rand: () => number): [number, number] {
  const spread = (a: number) => (rand() + rand() - 1) * a;
  let lon = CENTER[0];
  let lat = CENTER[1];
  for (let tries = 0; tries < 10; tries += 1) {
    lon = CENTER[0] + spread(SPREAD[0]);
    lat = CENTER[1] + spread(SPREAD[1]);
    if (onLand(lon, lat)) break;
  }
  return [Number(lon.toFixed(5)), Number(lat.toFixed(5))];
}

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";

function plateOf(rand: () => number): string {
  const letter = () => LETTERS[Math.floor(rand() * LETTERS.length)]!;
  const digit = () => Math.floor(rand() * 10);
  return `${letter()}${letter()}${digit()}${digit()}${digit()}${letter()}${letter()}`;
}

/** How large the city's fleet is: the sum of `FLEET_MIX`, not a second number. */
export const FLEET_SIZE = FLEET_MIX.reduce((sum, row) => sum + row.count, 0);

function build(): Device[] {
  const rand = seeded(20261207);
  const devices: Device[] = [];
  const seen = new Set<string>();
  /*
   * One slot per vehicle, shuffled, so the table is not sorted by operator
   * before anybody asks it to be. The counts come out exact rather than
   * approximately right, which a weighted draw would have made them.
   */
  const slots = FLEET_MIX.flatMap((row) =>
    Array.from({ length: row.count }, () => row),
  );
  for (let i = slots.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [slots[i], slots[j]] = [slots[j]!, slots[i]!];
  }
  while (devices.length < FLEET_SIZE) {
    const plate = plateOf(rand);
    if (seen.has(plate)) continue;
    seen.add(plate);
    const status = pick(rand(), STATUS_WEIGHT);
    const events = EVENTS_FOR[status];
    const slot = slots[devices.length]!;
    devices.push({
      plate,
      provider: slot.provider,
      type: slot.type,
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
export function tally(
  devices: readonly Device[],
): Record<Availability, number> {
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

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/**
 * When something happened, as the product's own Last event column writes it.
 *
 * Built from UTC parts rather than `toLocaleString`, because the server and
 * the browser do not agree on a locale or a time zone and React would call
 * the difference a hydration error -- correctly: the same row would say two
 * different times depending on who rendered it.
 */
export function eventStamp(minutes: number): string {
  const at = new Date(NOW.getTime() - minutes * 60_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${at.getUTCDate()} ${MONTHS[at.getUTCMonth()]}, ${pad(
    at.getUTCHours(),
  )}:${pad(at.getUTCMinutes())}`;
}

/** How long ago, in the one or two words a table cell has room for. */
export function sinceLabel(minutes: number): string {
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h`;
  return `${Math.floor(hours / 24)} d`;
}

/**
 * The same span, said as a moment in the past.
 *
 * Every value `sinceLabel` returns is a length -- "3 h", "2 d" -- and takes
 * "ago" to become a time. One does not: "just now" is already a moment, and
 * "just now ago" is the sentence that gets written when a template is applied
 * to a vocabulary it was not read against. The exception lives here, beside
 * the words it is about, rather than in the cell that happens to print them.
 */
export function agoLabel(minutes: number): string {
  const span = sinceLabel(minutes);
  return span === "just now" ? span : `${span} ago`;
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

/* -------------------------------------------------------------------------- */
/* Battery                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Charge, drawn on a stream of its own.
 *
 * A second generator rather than another `rand()` inside `build`: the main
 * stream's order is what fixes every plate and every position, so adding a
 * draw to it would reshuffle the whole city and make yesterday's screenshot
 * incomparable -- which is the one thing the fixed seed exists to prevent.
 */
export const BATTERY: Record<string, number> = (() => {
  const rand = seeded(0x5ec0d);
  const out: Record<string, number> = {};
  for (const device of DEVICES) {
    out[device.plate] =
      device.status === "Low battery"
        ? 3 + Math.floor(rand() * 12)
        : /* Skewed high: a fleet that is mostly charged is what a working
             one looks like, and the interesting rows are the few that are
             not. */
          Math.min(100, 22 + Math.floor(rand() ** 0.55 * 79));
  }
  return out;
})();

export const batteryOf = (device: Device): number => BATTERY[device.plate] ?? 0;

/* -------------------------------------------------------------------------- */
/* Reported devices                                                             */
/* -------------------------------------------------------------------------- */

/**
 * A report is a case, not a flag on a device.
 *
 * The product's Control screen keeps them in a list of their own -- case
 * number, who raised it, how long it has been open, how it ended -- beside
 * the vehicles rather than inside them, because a case outlives the state the
 * vehicle was in when it was raised. A device can carry several over time and
 * at most one of them is open.
 */
export const REPORT_STATUSES = ["Open report", "Resolved", "Rejected"] as const;

export type ReportStatus = (typeof REPORT_STATUSES)[number];

const REPORT_STATUS_WEIGHT: Record<ReportStatus, number> = {
  "Open report": 34,
  Resolved: 56,
  Rejected: 10,
};

/** What was wrong with it, in the words the reporting form offers. */
export const REPORT_REASONS = [
  "Fallen over",
  "Bad parking",
  "Obstruction of traffic",
  "Blocking a ramp",
  "Abandoned",
  "Vandalism",
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];

const REASON_WEIGHT: Record<ReportReason, number> = {
  "Fallen over": 300,
  "Bad parking": 260,
  "Obstruction of traffic": 170,
  "Blocking a ramp": 120,
  Abandoned: 90,
  Vandalism: 60,
};

/** Who raised it. The city hears about a device three ways. */
export const REPORT_ORIGINS = [
  "Citizen app",
  "City agent",
  "Operator",
] as const;

export type ReportOrigin = (typeof REPORT_ORIGINS)[number];

const ORIGIN_WEIGHT: Record<ReportOrigin, number> = {
  "Citizen app": 640,
  "City agent": 280,
  Operator: 80,
};

/** How a closed case ended. Rejected cases end one way only. */
export const REPORT_OUTCOMES = [
  "Moved by the operator",
  "Removed by the city",
  "Nothing found on site",
  "Not an infringement",
] as const;

export type ReportOutcome = (typeof REPORT_OUTCOMES)[number];

const OUTCOME_WEIGHT: Record<ReportOutcome, number> = {
  "Moved by the operator": 620,
  "Removed by the city": 250,
  "Nothing found on site": 130,
  "Not an infringement": 0,
};

export type Report = {
  /** The case number, which is what the city and the operator both quote. */
  id: string;
  plate: string;
  provider: string;
  type: DeviceType;
  status: ReportStatus;
  reason: ReportReason;
  origin: ReportOrigin;
  /** Minutes since it was raised. */
  since: number;
  /** Minutes since it was closed, or null while it is still open. */
  closed: number | null;
  outcome: ReportOutcome | null;
  position: [number, number];
  /** What the one who raised it wrote, when they wrote anything. */
  comment?: string;
  /** The photographs filed with it, as addresses an `img` can load. */
  photos?: readonly string[];
  /** What the one who closed it wrote. */
  note?: string;
};

/** How many cases the city has on its books, open and closed together. */
export const REPORT_COUNT = 184;

function raise(): Report[] {
  const rand = seeded(0x2e0f17);
  const out: Report[] = [];
  const taken = new Set<string>();
  let n = 0;
  while (out.length < REPORT_COUNT) {
    const device = DEVICES[Math.floor(rand() * DEVICES.length)]!;
    /* One case per device. Several over a device's life is true of the
       product and says nothing extra on a screen that shows one day. */
    if (taken.has(device.plate)) continue;
    taken.add(device.plate);
    const status = pick(rand(), REPORT_STATUS_WEIGHT);
    const open = status === "Open report";
    const since = Math.round(10 + rand() ** 1.8 * 7000);
    out.push({
      id: `C-${(4100 + n++).toString()}`,
      plate: device.plate,
      provider: device.provider,
      type: device.type,
      status,
      reason: pick(rand(), REASON_WEIGHT),
      origin: pick(rand(), ORIGIN_WEIGHT),
      since,
      /* A closed case was closed somewhere between being raised and now,
         leaning towards soon after: most are dealt with the same day. */
      closed: open ? null : Math.round(rand() ** 2 * since * 0.9),
      outcome: open
        ? null
        : status === "Rejected"
          ? "Not an infringement"
          : pick(rand(), OUTCOME_WEIGHT),
      position: device.position,
    });
  }
  return out;
}

export const REPORTS: Report[] = raise();

/** The case on a device, by plate. One each, so a plain lookup. */
export const REPORT_BY_PLATE: Record<string, Report> = Object.fromEntries(
  REPORTS.map((report) => [report.plate, report]),
);

export const reportOf = (device: Device): Report | null =>
  REPORT_BY_PLATE[device.plate] ?? null;

/** The ones still waiting on somebody, which is what the headline counts. */
export const OPEN_REPORTS: Report[] = REPORTS.filter(
  (report) => report.status === "Open report",
);

/** How many cases sit in each status, counted once. */
export function tallyReports(
  reports: readonly Report[],
): Record<ReportStatus, number> {
  const counts: Record<ReportStatus, number> = {
    "Open report": 0,
    Resolved: 0,
    Rejected: 0,
  };
  for (const report of reports) counts[report.status] += 1;
  return counts;
}
