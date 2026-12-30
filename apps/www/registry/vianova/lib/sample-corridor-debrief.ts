/**
 * The model behind the Rearview Mirror workspace, and an invented month of it.
 *
 * The exits are public geography. Every travel time, slow period and incident
 * here is made up: this repository is public and the customer's figures are
 * not. The SHAPE is the real one, from the nightly debrief: one travel time
 * per stretch every 10 minutes, a usual for that slot, and a high mark that
 * is only passed on one day in ten.
 */

export type Lane = "express" | "gp";
export type Direction = "north" | "south";
export type IncidentType = "crash" | "closure" | "stalled" | "construction";

/** 10-minute slots in a day. */
export const SLOTS = 144;

/** North at the top, as the road is drawn. NC numbers exits by the mile. */
export const EXITS = [
  { exit: 36, name: "NC 150" },
  { exit: 35, name: "Brawley School Rd" },
  { exit: 33, name: "US 21" },
  { exit: 31, name: "Langtree Rd" },
  { exit: 30, name: "Griffith St" },
  { exit: 28, name: "Catawba Ave" },
  { exit: 25, name: "NC 73" },
  { exit: 23, name: "Gilead Rd" },
  { exit: 19, name: "I-485" },
  { exit: 18, name: "Harris Blvd" },
  { exit: 16, name: "Sunset Rd" },
  { exit: 13, name: "I-85" },
  { exit: 12, name: "La Salle St" },
  { exit: 11, name: "Brookshire Fwy" },
] as const;

/** Stretch `i` runs from `EXITS[i]` to `EXITS[i + 1]`. */
export const STRETCHES = EXITS.slice(0, -1).map((top, i) => ({
  top,
  bottom: EXITS[i + 1]!,
  miles: top.exit - EXITS[i + 1]!.exit,
  /** Express lanes each way: one north of Catawba Ave, two south of it. */
  expressLanes: top.exit > 28 ? 1 : 2,
}));
export const TRIP_MILES = STRETCHES.reduce((s, x) => s + x.miles, 0);

/**
 * Where drivers can get in and out of the express lanes, in mileposts, in the
 * order the traffic meets them. Between two of these they are committed.
 *
 * APPROXIMATE: read by eye from the toll agency's public map, which is not to
 * scale. Replace with surveyed positions before a customer relies on them.
 */
export type Access = { mile: number; kind: "enter" | "leave" };
const enter = (mile: number): Access => ({ mile, kind: "enter" });
const leave = (mile: number): Access => ({ mile, kind: "leave" });
export const ACCESS: Record<Direction, Access[]> = {
  north: [
    enter(11),
    leave(12.8),
    enter(13.6),
    leave(14.7),
    enter(16.8),
    leave(17.7),
    enter(19),
    leave(20),
    enter(21.3),
    leave(22.7),
    enter(23.5),
    leave(24.4),
    enter(25.6),
    leave(27.2),
    enter(30.1),
    leave(30.5),
    enter(31.2),
    leave(32.5),
    leave(35.6),
    leave(36),
  ],
  south: [
    enter(36),
    enter(35.5),
    enter(32.5),
    leave(31.2),
    enter(30.5),
    leave(30.1),
    enter(27.2),
    leave(25.5),
    enter(24.2),
    leave(23.3),
    enter(22.4),
    leave(21.1),
    enter(19.9),
    leave(18.9),
    enter(17.8),
    leave(16.8),
    enter(14.4),
    leave(13.3),
    enter(12.5),
    leave(11),
  ],
};

/** Seconds, by lane, then stretch, then slot. */
export type LaneTimes = Record<Lane, number[][]>;

export type Incident = {
  id: string;
  type: IncidentType;
  lane: Lane;
  stretch: number;
  /** First reported and last seen, in minutes after midnight. */
  from: number;
  to: number;
  /** Driver reports of this one event. It still counts once. */
  reports: number;
};

export type DirectionDay = {
  times: LaneTimes;
  usual: LaneTimes;
  incidents: Incident[];
};

export type DebriefDay = {
  /** `2026-12-14`, the day on the road's own clock. */
  date: string;
  /** False when the whole-trip times are missing, so no gap can be stated. */
  tripMeasured: boolean;
  /** Said under the date when the day is judged in a special way. */
  note?: string;
} & Record<Direction, DirectionDay>;

/** Slower than 9 days in 10, with a 10-second floor so short stretches do not flicker. */
export const isSlow = (time: number, usual: number) =>
  time > usual * 1.15 && time - usual > 10;

export const isWeekend = (date: string) => {
  const d = new Date(`${date}T00:00:00Z`).getUTCDay();
  return d === 0 || d === 6;
};

/* ------------------------------ Invented month ----------------------------- */

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

const bell = (x: number, at: number, width: number) =>
  Math.exp(-(((x - at) / width) ** 2));

/** How jammed each stretch gets at the peak: worst around the lake crossings. */
const PLACE = [
  0.35, 0.45, 0.55, 0.65, 0.8, 1, 0.95, 0.7, 0.5, 0.5, 0.6, 0.65, 0.5,
];

function usualTimes(direction: Direction, weekend: boolean): LaneTimes {
  const load = (slot: number) => {
    const hour = slot / 6;
    if (weekend) return 0.38 * bell(hour, 14.5, 3.6);
    const am = bell(hour, 7.7, 1.3);
    const pm = bell(hour, 17, 1.8);
    return direction === "south" ? 0.95 * am + 0.5 * pm : 0.35 * am + pm;
  };
  const lane = (free: number, drop: number) =>
    STRETCHES.map((s, i) =>
      Array.from(
        { length: SLOTS },
        (_, t) => (s.miles / (free - drop * load(t) * PLACE[i]!)) * 3600,
      ),
    );
  return { gp: lane(66, 41), express: lane(69, 7) };
}

type Shock = {
  type: IncidentType | null;
  lane: Lane;
  stretch: number;
  /** Slots. */
  start: number;
  length: number;
  /** Seconds over usual at the worst. */
  peak: number;
};

/** The day the page opens on, written by hand so the demo tells one story. */
const LAST_DAY: Record<Direction, Shock[]> = {
  north: [
    { type: "crash", lane: "gp", stretch: 5, start: 105, length: 7, peak: 430 },
    { type: "stalled", lane: "gp", stretch: 6, start: 46, length: 4, peak: 62 },
    {
      type: "stalled",
      lane: "express",
      stretch: 9,
      start: 99,
      length: 3,
      peak: 48,
    },
    { type: null, lane: "gp", stretch: 10, start: 87, length: 4, peak: 95 },
    { type: "stalled", lane: "gp", stretch: 2, start: 73, length: 3, peak: 0 },
    {
      type: "construction",
      lane: "gp",
      stretch: 0,
      start: 130,
      length: 9,
      peak: 0,
    },
  ],
  south: [
    { type: "crash", lane: "gp", stretch: 6, start: 43, length: 6, peak: 260 },
    {
      type: "closure",
      lane: "gp",
      stretch: 1,
      start: 86,
      length: 8,
      peak: 110,
    },
    { type: "stalled", lane: "gp", stretch: 11, start: 62, length: 3, peak: 0 },
  ],
};

function randomShocks(rand: () => number, weekend: boolean): Shock[] {
  const count = Math.round((weekend ? 1 : 2) + rand() * (weekend ? 2 : 4));
  return Array.from({ length: count }, () => {
    const roll = rand();
    const type: Shock["type"] =
      roll < 0.34
        ? "crash"
        : roll < 0.66
          ? "stalled"
          : roll < 0.78
            ? "closure"
            : roll < 0.86
              ? "construction"
              : null;
    const serious = type === "crash" || type === "closure";
    return {
      type,
      lane: rand() < 0.14 ? "express" : "gp",
      stretch: Math.floor(rand() * STRETCHES.length),
      start: 36 + Math.floor(rand() * 84),
      length: 3 + Math.floor(rand() * (serious ? 7 : 4)),
      // Three in ten slow nothing down, and still get reported.
      peak:
        type && rand() < 0.3
          ? 0
          : (serious ? 110 : 50) + rand() * (serious ? 260 : 80),
    };
  });
}

function buildDirection(
  date: string,
  direction: Direction,
  usual: LaneTimes,
  shocks: Shock[],
  rand: () => number,
): DirectionDay {
  const mood = (rand() - 0.5) * 0.1;
  const noisy = (rows: number[][], sway: number) =>
    rows.map((row) =>
      row.map((v) => v * (1 + mood * sway + (rand() - 0.5) * 0.05)),
    );
  const times: LaneTimes = {
    gp: noisy(usual.gp, 1),
    express: noisy(usual.express, 0.3),
  };

  for (const s of shocks) {
    if (!s.peak) continue;
    // A queue grows against the traffic: down the page going north.
    const back = direction === "north" ? 1 : -1;
    [1, 0.45, 0.15].forEach((weight, step) => {
      const row = times[s.lane][s.stretch + back * step];
      if (!row) return;
      for (let k = 0; k < s.length; k++) {
        const slot = s.start + step + k;
        if (slot >= SLOTS) return;
        row[slot]! +=
          s.peak * weight * Math.sin((Math.PI * (k + 1)) / (s.length + 1));
      }
    });
  }

  const incidents = shocks.flatMap((s, i): Incident[] =>
    s.type
      ? [
          {
            id: `${date}-${direction}-${i}`,
            type: s.type,
            lane: s.lane,
            stretch: s.stretch,
            from: s.start * 10 - 4 + Math.floor(rand() * 5),
            to: (s.start + s.length) * 10 + Math.floor(rand() * 15),
            reports: 1 + Math.floor(rand() * 4),
          },
        ]
      : [],
  );
  return { times, usual, incidents };
}

const NOTES: Record<string, string> = {
  "2026-11-26": "Thanksgiving. Compared with a normal weekend day.",
  "2026-11-27": "Day after Thanksgiving. Compared with a normal weekend day.",
  "2026-12-24": "Christmas Eve. Compared with a normal weekend day.",
  "2026-12-25": "Christmas Day. Compared with a normal weekend day.",
};

/** From 13 November 2026, oldest first. The last day is the one with a story. */
export function sampleDebrief(count = 32): DebriefDay[] {
  const kinds = new Map<string, LaneTimes>();
  const usualFor = (direction: Direction, weekend: boolean) => {
    const key = `${direction}-${weekend}`;
    if (!kinds.has(key)) kinds.set(key, usualTimes(direction, weekend));
    return kinds.get(key)!;
  };
  const first = Date.UTC(2026, 10, 13);
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(first + i * 86_400_000).toISOString().slice(0, 10);
    const rand = mulberry32(7700 + i * 31);
    const weekend = isWeekend(date) || date in NOTES;
    const make = (direction: Direction) =>
      buildDirection(
        date,
        direction,
        usualFor(direction, weekend),
        i === count - 1 ? LAST_DAY[direction] : randomShocks(rand, weekend),
        rand,
      );
    return {
      date,
      // The whole-trip routes were only added on 17 November.
      tripMeasured: i >= 4,
      note: NOTES[date],
      north: make("north"),
      south: make("south"),
    };
  });
}

/* --------------------------------- Figures -------------------------------- */

/** A window of slots: from inclusive, to exclusive. */
export type Span = { from: number; to: number };
export const ALL_DAY: Span = { from: 0, to: SLOTS };

/** Seconds for the whole trip at one slot. */
export const tripTime = (rows: number[][], slot: number) =>
  rows.reduce((s, row) => s + row[slot]!, 0);

const meanTrip = (rows: number[][], span: Span) => {
  let sum = 0;
  for (let t = span.from; t < span.to; t++) sum += tripTime(rows, t);
  return sum / (span.to - span.from);
};

export type HourGap = {
  hour: number;
  /** mph the express lanes ran above the GP lanes, that day and usually. */
  mph: number;
  usualMph: number;
  /** Minutes saved over the whole trip, that day and usually. */
  minutes: number;
  usualMinutes: number;
};

export function hourGap(day: DirectionDay, hour: number): HourGap {
  const span = { from: hour * 6, to: hour * 6 + 6 };
  const gap = (t: LaneTimes) => {
    const express = meanTrip(t.express, span);
    const gp = meanTrip(t.gp, span);
    const mph = (seconds: number) => (TRIP_MILES / seconds) * 3600;
    return { mph: mph(express) - mph(gp), minutes: (gp - express) / 60 };
  };
  const own = gap(day.times);
  const usual = gap(day.usual);
  return {
    hour,
    mph: own.mph,
    minutes: own.minutes,
    usualMph: usual.mph,
    usualMinutes: usual.minutes,
  };
}

/** The hour the express lanes beat the GP lanes by most. */
export function bestHour(day: DirectionDay): HourGap {
  let best = hourGap(day, 0);
  for (let h = 1; h < 24; h++) {
    const g = hourGap(day, h);
    if (g.mph > best.mph) best = g;
  }
  return best;
}

/** One unbroken run of slow slots on one stretch: what the grid draws. */
export type SlowRun = { stretch: number; from: number; to: number };

/**
 * One slowdown as a driver meets it: neighbouring stretches of the same lanes,
 * slow at overlapping times, are one slow period and count once.
 */
export type SlowPeriod = {
  id: string;
  lane: Lane;
  runs: SlowRun[];
  from: number;
  to: number;
  /** First and last stretch, from the north. */
  top: number;
  bottom: number;
  /** The most it added to a trip through it, in seconds, and when. */
  worst: number;
  worstSlot: number;
  incidents: Incident[];
};

const lanes: Lane[] = ["gp", "express"];

/**
 * Every slow period of a day, and the incidents that sit beside none.
 *
 * The page's only source for counting either: the tiles, the list, the grid,
 * the strip and the table all read this, so they cannot disagree.
 */
export function readDay(day: DirectionDay): {
  periods: SlowPeriod[];
  quiet: Incident[];
} {
  const periods: SlowPeriod[] = [];
  for (const lane of lanes) {
    const runs: SlowRun[] = [];
    STRETCHES.forEach((_, stretch) => {
      let from = -1;
      for (let t = 0; t <= SLOTS; t++) {
        const slow =
          t < SLOTS &&
          isSlow(day.times[lane][stretch]![t]!, day.usual[lane][stretch]![t]!);
        if (slow && from < 0) from = t;
        if (!slow && from >= 0) {
          runs.push({ stretch, from, to: t });
          from = -1;
        }
      }
    });
    const left = new Set(runs);
    for (const seed of runs) {
      if (!left.delete(seed)) continue;
      const group = [seed];
      for (let i = 0; i < group.length; i++) {
        const a = group[i]!;
        for (const b of left) {
          if (
            Math.abs(a.stretch - b.stretch) <= 1 &&
            a.from < b.to &&
            b.from < a.to
          ) {
            left.delete(b);
            group.push(b);
          }
        }
      }
      const from = Math.min(...group.map((r) => r.from));
      const to = Math.max(...group.map((r) => r.to));
      let worst = 0;
      let worstSlot = from;
      for (let t = from; t < to; t++) {
        const added = group.reduce(
          (s, r) =>
            t >= r.from && t < r.to
              ? s +
                day.times[lane][r.stretch]![t]! -
                day.usual[lane][r.stretch]![t]!
              : s,
          0,
        );
        if (added > worst) {
          worst = added;
          worstSlot = t;
        }
      }
      periods.push({
        id: `${lane}-${seed.stretch}-${seed.from}`,
        lane,
        runs: group,
        from,
        to,
        top: Math.min(...group.map((r) => r.stretch)),
        bottom: Math.max(...group.map((r) => r.stretch)),
        worst,
        worstSlot,
        incidents: [],
      });
    }
  }
  periods.sort((a, b) => b.worst - a.worst);

  const quiet: Incident[] = [];
  for (const incident of day.incidents) {
    // Beside: the same lanes, at most one stretch away, within half an hour.
    const beside = periods.find(
      (p) =>
        p.lane === incident.lane &&
        incident.stretch >= p.top - 1 &&
        incident.stretch <= p.bottom + 1 &&
        incident.from < p.to * 10 + 30 &&
        incident.to > p.from * 10 - 30,
    );
    if (beside) beside.incidents.push(incident);
    else quiet.push(incident);
  }
  return { periods, quiet };
}

export const overlaps = (p: { from: number; to: number }, span: Span) =>
  p.from < span.to && p.to > span.from;

/** Minutes in the span with at least one slow stretch in these lanes. */
export function slowMinutes(periods: SlowPeriod[], lane: Lane, span: Span) {
  let slots = 0;
  for (let t = span.from; t < span.to; t++) {
    if (periods.some((p) => p.lane === lane && t >= p.from && t < p.to))
      slots++;
  }
  return slots * 10;
}

export const isSerious = (i: Incident) =>
  i.type === "crash" || i.type === "closure";

/**
 * The middle of I-77, exit 11 to exit 36, south to north. Shape and exits from
 * OpenStreetMap contributors (ODbL), simplified. Public geography, not data.
 */
export const ROAD: [number, number][] = [
  [-80.8465, 35.246],
  [-80.8413, 35.258],
  [-80.8408, 35.2595],
  [-80.8408, 35.261],
  [-80.8414, 35.2625],
  [-80.8447, 35.267],
  [-80.8455, 35.2685],
  [-80.8459, 35.27],
  [-80.8454, 35.276],
  [-80.8457, 35.2775],
  [-80.8462, 35.279],
  [-80.8503, 35.288],
  [-80.8511, 35.291],
  [-80.8512, 35.294],
  [-80.8507, 35.297],
  [-80.8479, 35.309],
  [-80.8475, 35.312],
  [-80.8474, 35.315],
  [-80.8487, 35.339],
  [-80.8485, 35.3435],
  [-80.848, 35.3465],
  [-80.8472, 35.3495],
  [-80.8461, 35.3525],
  [-80.8435, 35.3585],
  [-80.8425, 35.3615],
  [-80.8423, 35.363],
  [-80.8424, 35.366],
  [-80.8427, 35.3675],
  [-80.8439, 35.3705],
  [-80.8482, 35.378],
  [-80.8489, 35.3795],
  [-80.8496, 35.3825],
  [-80.8499, 35.387],
  [-80.8503, 35.3885],
  [-80.8509, 35.39],
  [-80.8545, 35.396],
  [-80.8558, 35.399],
  [-80.8565, 35.402],
  [-80.8583, 35.4125],
  [-80.8592, 35.4155],
  [-80.8614, 35.42],
  [-80.8665, 35.429],
  [-80.8683, 35.4335],
  [-80.8689, 35.4365],
  [-80.8689, 35.444],
  [-80.8692, 35.447],
  [-80.8696, 35.4485],
  [-80.8706, 35.4515],
  [-80.8749, 35.4605],
  [-80.8754, 35.462],
  [-80.8757, 35.465],
  [-80.8749, 35.474],
  [-80.8748, 35.4845],
  [-80.8746, 35.486],
  [-80.8741, 35.4875],
  [-80.8667, 35.5025],
  [-80.8664, 35.504],
  [-80.8652, 35.5175],
  [-80.858, 35.5505],
  [-80.8578, 35.5535],
  [-80.8587, 35.561],
  [-80.8587, 35.5625],
  [-80.8585, 35.564],
  [-80.8561, 35.573],
  [-80.8557, 35.576],
  [-80.8561, 35.579],
  [-80.8599, 35.594],
];

/** How far north each exit is. The road only ever goes north, so it is enough. */
const EXIT_LAT: Record<number, number> = {
  11: 35.246,
  12: 35.261,
  13: 35.273,
  16: 35.307,
  18: 35.348,
  19: 35.365,
  23: 35.409,
  25: 35.442,
  28: 35.483,
  30: 35.504,
  31: 35.53,
  33: 35.554,
  35: 35.58,
  36: 35.5935,
};

/** The point of the road at a latitude. */
function pointAt(lat: number): [number, number] {
  const i = Math.max(
    1,
    ROAD.findIndex((point) => point[1] >= lat),
  );
  const [ax, ay] = ROAD[i - 1]!;
  const [bx, by] = ROAD[i]!;
  const t = Math.min(1, Math.max(0, (lat - ay) / (by - ay)));
  return [ax + (bx - ax) * t, ay + (by - ay) * t];
}

/** The road between two exits, and the point halfway along it. A gap, in
 *  degrees, keeps it apart from the next one. */
export function stretchOf(from: number, to: number, gap = 0) {
  const south = EXIT_LAT[from]! + gap;
  const north = EXIT_LAT[to]! - gap;
  return {
    line: [
      pointAt(south),
      ...ROAD.filter(([, lat]) => lat > south && lat < north),
      pointAt(north),
    ],
    middle: pointAt((south + north) / 2),
  };
}

export const exitPoint = (exit: number) => pointAt(EXIT_LAT[exit]!);
