"use client";

/**
 * Rearview Mirror: how the last day went on a road with toll lanes.
 *
 * Read in the morning by an operations manager, from a link, in two minutes.
 * Did the express lanes beat the GP lanes, by how much, where did it go wrong,
 * and was that unusual?
 *
 * 1. It opens on the last complete day, at the time with the widest gap, so
 *    most mornings nobody has to touch anything.
 * 2. Two views, switched in the top bar. The map is the quick check: four
 *    questions, answered on the road itself. The dashboard has every chart.
 *    Both follow the same day, time and direction.
 * 3. Those three are words of one sentence, changed where they stand. On the
 *    map it is over the timeline, which draws the question that was picked.
 * 4. On a phone, two arrows go from question to question over the map, and a
 *    tray at the bottom has the timeline, then the answer. On the dashboard
 *    the tray has the filters.
 * 5. Red means slower than usual, and nothing else. Dark gray is under 35 mph
 *    where that is usual. Blue is the express lanes and what they save.
 * 6. An incident is "reported near" a slowdown, never its cause.
 * 7. The primary colour is blue here, and only here. See `BluePrimary`.
 *
 * Every travel time and incident is invented: see `sample-corridor-debrief`.
 */

import {
  ArrowDownLeft,
  ArrowDownRight,
  ArrowLeft,
  ArrowUpLeft,
  ArrowUpRight,
  CarFront,
  ChevronLeft,
  ChevronRight,
  Construction,
  Pause,
  Play,
  RotateCcw,
  TrafficCone,
  TriangleAlert,
  type LucideIcon,
  Minus,
  Plus,
  ChevronDown,
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Clock,
  Gauge,
  Milestone,
  Timer,
  X,
  Equal,
  ArrowUpDown,
  Calendar as CalendarIcon,
  ListFilter,
  ChevronUp,
  CalendarRange,
  Car,
  ChartColumn,
  ChartLine,
  ChartNoAxesColumn,
  Database,
  Grid3x3,
  CircleHelp,
  LayoutDashboard,
  Map as MapIcon,
  Maximize,
  Minimize,
} from "lucide-react";
import {
  LngLatBounds,
  type LngLat,
  Marker,
  type GeoJSONSource,
  type Map as MapLibreMap,
  type MapMouseEvent,
} from "maplibre-gl";
import * as React from "react";
import { createPortal } from "react-dom";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceDot,
  ReferenceLine,
  XAxis,
  YAxis,
  Bar,
  BarChart,
} from "recharts";
import {
  DEFAULT_BASEMAP_ID,
  type BasemapId,
} from "@/registry/vianova/lib/basemaps";
import { resolveCssColor } from "@/registry/vianova/lib/css-color";
import {
  EXITS,
  SLOTS,
  STRETCHES,
  isWeekend,
  readDay,
  isSerious,
  isSlow,
  sampleDebrief,
  tripTime,
  type Direction,
  type DirectionDay,
  type Incident,
  ACCESS,
  ALL_DAY,
  bestHour,
  overlaps,
  slowMinutes,
  type Access,
  type DebriefDay,
  type HourGap,
  type IncidentType,
  type Lane,
  type SlowPeriod,
  type Span,
  ROAD,
  exitPoint,
  stretchOf,
  TRIP_MILES,
} from "@/registry/vianova/lib/sample-corridor-debrief";
import { cn } from "@/registry/vianova/lib/utils";
import { ToolBand, ToolBandTitle } from "@/registry/vianova/patterns/tool-band";
import { BasemapSwitcher } from "@/registry/vianova/product/basemap-switcher";
import {
  FacetFilter,
  FacetFilterBar,
} from "@/registry/vianova/product/facet-filter";
import { MapCanvas } from "@/registry/vianova/product/map-canvas";
import { MapControls } from "@/registry/vianova/product/map-controls";
import { SegmentedControl } from "@/registry/vianova/product/segmented-control";
import { Button } from "@/registry/vianova/ui/button";
import { Calendar, CalendarDayButton } from "@/registry/vianova/ui/calendar";
import { ChartContainer, ChartTooltip } from "@/registry/vianova/ui/chart";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/registry/vianova/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/registry/vianova/ui/dropdown-menu";
import { Input } from "@/registry/vianova/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/registry/vianova/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectGroup,
  SelectLabel,
} from "@/registry/vianova/ui/select";
import { Slider } from "@/registry/vianova/ui/slider";

// --- debrief ---

/** Fixed, as the sample is. The real page counts back from today. */
const YESTERDAY = new Date(2026, 11, 28);
const FIRST_DAY = new Date(2026, 10, 13);
const addDays = (day: Date, n: number) =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate() + n);

/** Every day with data, oldest first. */
const DAYS = Array.from(
  { length: Math.round((+YESTERDAY - +FIRST_DAY) / 86_400_000) + 1 },
  (_, i) => addDays(FIRST_DAY, i),
);
const DEBRIEF = sampleDebrief(DAYS.length);

const isoOf = (day: Date) =>
  `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
const dayOf = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y!, m! - 1, d!);
};
const BY_DATE = new Map(DEBRIEF.map((day) => [day.date, day]));
const debriefOf = (day: Date) => BY_DATE.get(isoOf(day));

/** Minutes the express lanes save over the whole trip, at a time of day. */
function savedAt(own: DirectionDay, time: number) {
  const at = (slot: number) =>
    (tripTime(own.times.gp, slot) - tripTime(own.times.express, slot)) / 60;
  const slot = Math.min(SLOTS - 1, Math.floor(time / 10));
  const next = Math.min(SLOTS - 1, slot + 1);
  // Measured every 10 minutes; between two of them, along a straight line.
  return at(slot) + (at(next) - at(slot)) * ((time % 10) / 10);
}

/** The time with the most minutes saved, between two hours. */
function bestTime(own: DirectionDay, from = 0, to = 24) {
  let best = from * 60;
  for (let t = from * 60; t < to * 60; t += 10)
    if (savedAt(own, t) > savedAt(own, best)) best = t;
  return best;
}

/** The whole minutes of the two trips, so the gap is always their difference. */
function tripsAt(own: DirectionDay, time: number) {
  const slot = Math.min(SLOTS - 1, Math.floor(time / 10));
  const express = Math.round(tripTime(own.times.express, slot) / 60);
  const gp = express + Math.round(savedAt(own, time));
  return { express, gp, saved: gp - express };
}

const cache = new Map<string, number | null>();
/** The most minutes saved in a day. Null when the trip was not measured. */
function minutesSaved(day: Date, direction: string) {
  const key = `${isoOf(day)}-${direction}`;
  if (!cache.has(key)) {
    const data = debriefOf(day);
    const own = data?.[direction as Direction];
    cache.set(
      key,
      data?.tripMeasured && own
        ? Math.round(savedAt(own, bestTime(own)))
        : null,
    );
  }
  return cache.get(key)!;
}

type Moment = { name: string; time: number };
/** The moments people ask about, by name. */
function momentsOf(own: DirectionDay): Moment[] {
  const best = bestTime(own);
  return [
    { name: "Biggest saving", time: best },
    best < 12 * 60
      ? { name: "Evening peak", time: bestTime(own, 15, 20) }
      : { name: "Morning peak", time: bestTime(own, 6, 10) },
    { name: "Midday", time: 12 * 60 },
    { name: "Late evening", time: 21 * 60 },
  ];
}

/** The road in the nine pieces that fit on a chart, south to north. */
const PIECES = [
  [11, 13],
  [13, 16],
  [16, 19],
  [19, 23],
  [23, 25],
  [25, 28],
  [28, 31],
  [31, 33],
  [33, 36],
] as const;
const exitName = (exit: number) => EXITS.find((e) => e.exit === exit)!.name;
/** Under this the GP lanes count as slow, also when that is usual. */
const SLOW_MPH = 35;

/** Whole miles an hour over a part of the road, with its time in seconds. */
const speed = (miles: number, seconds: number) =>
  Math.round((miles / seconds) * 3600);

type Piece = {
  from: number;
  to: number;
  name: string;
  /** Whole minutes. Over the road they add up to the trip's. */
  saved: number;
  /** Under 35 mph, or late. */
  slow: boolean;
  /** Slower than on 9 days out of 10 at that hour: the one meaning of red. */
  late: boolean;
  /** Seconds in each kind of lane, and the speed that makes. */
  seconds: { gp: number; express: number };
  mph: { gp: number; express: number };
  /** Minutes the GP lanes took over their usual. Negative is faster. */
  over: number;
};

const REPORTED: Record<Incident["type"], string> = {
  crash: "a crash",
  closure: "a lane closure",
  stalled: "a stalled vehicle",
  construction: "roadworks",
};
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** The same weekday before, and the day itself. Holidays are another kind of day. */
const sameDaysOf = (day: Date) =>
  Array.from({ length: 7 }, (_, i) => addDays(day, (i - 6) * 7)).flatMap(
    (d) => {
      const data = debriefOf(d);
      return data?.tripMeasured && (!data.note || +d === +day)
        ? [{ day: d, data }]
        : [];
    },
  );

/** Seconds from one exit to another, in the 10 minutes of a slot. */
const secondsOver = (
  rows: number[][],
  from: number,
  to: number,
  slot: number,
) =>
  STRETCHES.reduce(
    (s, x, i) =>
      x.bottom.exit >= from && x.top.exit <= to ? s + rows[i]![slot]! : s,
    0,
  );

/**
 * How the GP lanes did on one part of the road, in the 10 minutes of a slot.
 * The answers, the road, the timeline and the panels all ask here, so they
 * cannot disagree. Late needs a whole minute, because minutes are what we show.
 */
function gpAt(own: DirectionDay, from: number, to: number, slot: number) {
  const seconds = secondsOver(own.times.gp, from, to, slot);
  const usual = secondsOver(own.usual.gp, from, to, slot);
  const over = Math.round((seconds - usual) / 60);
  const late = over > 0 && isSlow(seconds, usual);
  const under = ((to - from) / seconds) * 3600 < SLOW_MPH;
  return { over, late, slow: late || under };
}

/** The speed of the GP lanes over several parts in a row. */
const gpSpeed = (list: Piece[]) =>
  speed(
    list.reduce((s, p) => s + p.to - p.from, 0),
    list.reduce((s, p) => s + p.seconds.gp, 0),
  );

/** Everything the page says about one day, time and direction. */
function viewOf(day: Date, direction: Direction, time: number) {
  const data = debriefOf(day)!;
  const own = data[direction];
  const slot = Math.min(SLOTS - 1, Math.floor(time / 10));
  const trips = tripsAt(own, time);
  const between = (a: number, b: number) =>
    direction === "north"
      ? `${exitName(a)} to ${exitName(b)}`
      : `${exitName(b)} to ${exitName(a)}`;

  const raw = PIECES.map(([from, to]) => {
    const sum = (rows: number[][]) => secondsOver(rows, from, to, slot);
    const gp = sum(own.times.gp);
    const express = sum(own.times.express);
    return {
      from,
      to,
      name: between(from, to),
      gain: Math.max(0, (gp - express) / 60),
      ...gpAt(own, from, to, slot),
      seconds: { gp, express },
      mph: { gp: speed(to - from, gp), express: speed(to - from, express) },
    };
  });
  // Rounded so that the pieces add up to the trip: the largest rests go up.
  const total = Math.max(0, trips.saved);
  const scale = total / (raw.reduce((s, p) => s + p.gain, 0) || 1);
  const whole = raw.map((p) => Math.floor(p.gain * scale));
  let left = total - whole.reduce((s, n) => s + n, 0);
  raw
    .map((p, i) => ({ i, rest: (p.gain * scale) % 1 }))
    .sort((a, b) => b.rest - a.rest)
    .forEach(({ i }) => {
      if (left-- > 0) whole[i]!++;
    });
  const pieces: Piece[] = raw.map(({ gain: _, ...p }, i) => ({
    ...p,
    saved: whole[i]!,
  }));

  // The slow part: the unbroken run of slow pieces that costs the most.
  let run: Piece[] = [];
  let best: Piece[] = [];
  const cost = (list: Piece[]) => list.reduce((s, p) => s + p.saved, 0);
  for (const piece of pieces) {
    run = piece.slow ? [...run, piece] : [];
    if (run.length && cost(run) >= cost(best)) best = run;
  }
  const slowPart = best.length
    ? {
        name: between(best[0]!.from, best.at(-1)!.to),
        saved: cost(best),
        mph: gpSpeed(best),
        late: best.some((p) => p.late),
      }
    : null;

  // Why: what was already reported beside a slow period going on now.
  // A report can come minutes before the slowdown it sits beside shows in the
  // measured times, and it counts from the minute it was made.
  const { periods: all } = readDay(own);
  const periods = all.filter((p) => p.lane === "gp" && slot < p.to);
  const period =
    periods.find((p) => slot >= p.from) ??
    periods.find((p) => p.incidents.some((i) => i.from <= time));
  const incident =
    period?.incidents
      .filter((i) => i.from <= time)
      .sort((a, b) => Number(isSerious(b)) - Number(isSerious(a)))[0] ?? null;
  const usualTrip = tripTime(own.usual.gp, slot);
  const rush = usualTrip > tripTime(own.usual.gp, 12) * 1.2;
  const reported = incident ? REPORTED[incident.type] : null;
  const causes = [rush ? "rush hour" : null, reported].filter(Boolean);
  // The same rule as "where", so the two answers cannot disagree.
  const wasSlow = Boolean(slowPart);
  // Every incident going on now, also where nothing slowed down, so the map
  // shows what the timeline does. The one in the answer comes first.
  const reports = own.incidents
    .filter((i) => i === incident || (i.from <= time && time <= i.to))
    .map((i) => ({
      incident: i,
      text: REPORTED[i.type],
      period: all.find((p) => p.incidents.includes(i)) ?? null,
      // Beside a part that was slower than usual.
      besideLate: pieces.some((p) => p.late) && i === incident,
    }))
    .sort(
      (a, b) =>
        Number(b.incident === incident) - Number(a.incident === incident),
    );

  const sameDays = sameDaysOf(day).map((d) => ({
    day: d.day,
    saved: Math.max(0, tripsAt(d.data[direction], time).saved),
    chosen: d.data.date === data.date,
  }));

  return {
    day,
    data,
    own,
    direction,
    time,
    slot,
    trips,
    measured: data.tripMeasured,
    pieces,
    slowPart,
    wasSlow,
    rush,
    period: period ?? null,
    incident,
    reports,
    cause: causes.length
      ? capital(causes.join(" and "))
      : "Nothing was reported",
    sameDays,
    weekday: day.toLocaleDateString("en-US", { weekday: "long" }),
  };
}
type View = ReturnType<typeof viewOf>;

/** The unbroken slow part of the road around one piece, or null. */
function slowRunAt({ pieces, direction }: View, exit: number) {
  const at = pieces.findIndex((p) => p.from === exit);
  if (!pieces[at]?.slow) return null;
  let first = at;
  let last = at;
  while (pieces[first - 1]?.slow) first--;
  while (pieces[last + 1]?.slow) last++;
  const { from } = pieces[first]!;
  const { to } = pieces[last]!;
  const ends = [exitName(from), exitName(to)];
  return {
    from,
    to,
    name: (direction === "north" ? ends : ends.reverse()).join(" to "),
    saved: pieces.slice(first, last + 1).reduce((s, p) => s + p.saved, 0),
    mph: gpSpeed(pieces.slice(first, last + 1)),
    slow: true,
    late: pieces.slice(first, last + 1).some((p) => p.late),
    /** Minutes over the usual, on its late parts. */
    over: pieces
      .slice(first, last + 1)
      .reduce((s, p) => (p.late ? s + p.over : s), 0),
  };
}

/** The unbroken parts of the road that were slower than usual, worst first. */
function lateRuns({ pieces, direction }: View) {
  const runs: Piece[][] = [];
  pieces.forEach((piece, i) => {
    if (!piece.late) return;
    if (pieces[i - 1]?.late) runs.at(-1)!.push(piece);
    else runs.push([piece]);
  });
  return runs
    .map((run) => {
      const ends = [exitName(run[0]!.from), exitName(run.at(-1)!.to)];
      return {
        name: (direction === "north" ? ends : ends.reverse()).join(" to "),
        over: run.reduce((s, p) => s + p.over, 0),
      };
    })
    .sort((a, b) => b.over - a.over);
}

/**
 * The rush hour of a normal day like this one, and how the trip splits: what a
 * quiet road takes, what rush hour always adds, and what came on top that day.
 */
function rushOf({ own, slot, trips }: View) {
  const usual = (s: number) => tripTime(own.usual.gp, s) / 60;
  const quiet = usual(12);
  const busy = (s: number) => usual(s) > quiet * 1.2;
  let from = slot;
  let to = slot;
  while (from > 0 && busy(from - 1)) from--;
  while (to < SLOTS - 1 && busy(to + 1)) to++;
  let peak = from;
  for (let s = from; s <= to; s++) if (usual(s) > usual(peak)) peak = s;
  const base = Math.round(quiet);
  const normal = Math.round(usual(slot));
  // The same whole minutes as everywhere else.
  const trip = trips.gp;
  return {
    from: from * 10,
    to: (to + 1) * 10,
    peak: peak * 10,
    quiet: base,
    added: normal - base,
    extra: trip - normal,
    trip,
  };
}

/** Counts arrive about four days late, so the newest days have none yet. */
const LAST_COUNTED = addDays(YESTERDAY, -4);

/** Invented vehicles in one hour. More of them pay when the gap is wide. */
function countsAt(
  view: Pick<View, "own" | "data" | "direction">,
  hour: number,
) {
  const { own, data, direction } = view;
  const gap = Math.max(0, savedAt(own, hour * 60 + 30));
  const busy = (at: number, width: number) =>
    Math.exp(-(((hour - at) / width) ** 2));
  const north = direction === "north";
  const level = isWeekend(data.date)
    ? 0.15 + 0.6 * busy(14, 4.5)
    : 0.12 +
      0.75 * busy(8, 2.2) * (north ? 0.6 : 1) +
      0.85 * busy(16.8, 3) * (north ? 1 : 0.7) +
      0.4 * busy(12, 3);
  const all = 5200 * level;
  const share = Math.min(0.42, 0.09 + gap * 0.014);
  return { all, share, express: all * share, gp: all * (1 - share) };
}
// --- blue ramp ---
/**
 * Minutes saved, from few to many: the one blue scale of the tool, for the
 * road, the calendar and the days of the dashboard. On a dark page the strong
 * end is the light one. The steps are about equally far apart, and each has the
 * ink that is readable on it.
 *
 * Only the colours are shared. A part of the road saves fewer minutes than a
 * whole trip, so each place says where its own steps start.
 *
 * The classes are written out in full, because Tailwind only makes the ones it
 * can read.
 */
const BLUES = [
  {
    light: "#95b6fa",
    dark: "#2f4a96",
    swatch: "bg-[#95b6fa] dark:bg-[#2f4a96]",
    ink: "text-zinc-950 dark:text-white",
    day: "bg-[#95b6fa]! dark:bg-[#2f4a96]! text-zinc-950! dark:text-white!",
  },
  {
    light: "#4f83f1",
    dark: "#4b74f0",
    swatch: "bg-[#4f83f1] dark:bg-[#4b74f0]",
    ink: "text-zinc-950 dark:text-zinc-950",
    day: "bg-[#4f83f1]! dark:bg-[#4b74f0]! text-zinc-950! dark:text-zinc-950!",
  },
  {
    light: "#1d45c4",
    dark: "#8fb1ff",
    swatch: "bg-[#1d45c4] dark:bg-[#8fb1ff]",
    ink: "text-white dark:text-zinc-950",
    day: "bg-[#1d45c4]! dark:bg-[#8fb1ff]! text-white! dark:text-zinc-950!",
  },
  {
    light: "#0f1f57",
    dark: "#dbe6ff",
    swatch: "bg-[#0f1f57] dark:bg-[#dbe6ff]",
    ink: "text-white dark:text-zinc-950",
    day: "bg-[#0f1f57]! dark:bg-[#dbe6ff]! text-white! dark:text-zinc-950!",
  },
] as const;

/**
 * The most minutes saved in a day, for the calendar and the dashboard. Working
 * days mostly save 15 to 19, so two steps meet there, or they would all look the
 * same. To set again on the real figures.
 */
const DAY_STEPS = [
  { from: 0, name: "Under 10", ...BLUES[0] },
  { from: 10, name: "10 to 14", ...BLUES[1] },
  { from: 15, name: "15 to 17", ...BLUES[2] },
  { from: 18, name: "18 or more", ...BLUES[3] },
];

/** The minutes saved on one part of the road. */
const PART_STEPS = [
  { from: 0, name: "0 to 1 min", ...BLUES[0] },
  { from: 2, name: "2 to 3", ...BLUES[1] },
  { from: 4, name: "4 to 7", ...BLUES[2] },
  { from: 8, name: "8 or more", ...BLUES[3] },
];

/** The step a number of minutes falls in. */
const stepOf = <T extends { from: number }>(steps: T[], minutes: number): T =>
  steps.filter(({ from }) => minutes >= from).at(-1) ?? steps[0]!;
// --- grid and incidents ---

/* --------------------------------- Wording -------------------------------- */

/** One name per kind of lane, everywhere on the page. */
const LANES: Record<Lane, string> = {
  express: "Express lanes",
  gp: "GP lanes",
};
const INCIDENTS: Record<IncidentType, { label: string; icon: LucideIcon }> = {
  crash: { label: "Crash", icon: TriangleAlert },
  closure: { label: "Lane closure", icon: TrafficCone },
  stalled: { label: "Stalled vehicle", icon: CarFront },
  construction: { label: "Construction", icon: Construction },
};

/** Minutes after midnight, as "5:40 PM". */
function clock(minutes: number) {
  const m = ((minutes % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const rest = String(m % 60).padStart(2, "0");
  return `${h % 12 || 12}:${rest}\u00a0${h < 12 ? "AM" : "PM"}`;
}
const slotClock = (slot: number) => clock(slot * 10);
const hourName = (hour: number) =>
  `${hour % 12 || 12}\u00a0${hour % 24 < 12 ? "AM" : "PM"}`;

const minutesText = (minutes: number) => {
  const m = Math.round(minutes);
  const h = Math.floor(Math.abs(m) / 60);
  return h
    ? `${Math.trunc(m / 60)}\u00a0h${m % 60 ? ` ${Math.abs(m % 60)}\u00a0min` : ""}`
    : `${m}\u00a0min`;
};
/** Seconds as "+6 min 40 s". The sign says it is on top of the usual. */
const addedText = (seconds: number) => {
  const s = Math.round(seconds / 10) * 10;
  const m = Math.floor(s / 60);
  return `+${m ? `${m}\u00a0min` : ""}${m && s % 60 ? " " : ""}${s % 60 ? `${s % 60}\u00a0s` : ""}`;
};
const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;

/** "NC 73 to Catawba Ave", in the order the traffic meets them. */
function placeText(top: number, bottom: number, direction: Direction) {
  const north = STRETCHES[top]!.top.name;
  const south = STRETCHES[bottom]!.bottom.name;
  return direction === "north"
    ? `${south} to ${north}`
    : `${north} to ${south}`;
}

/* --------------------------------- Colour --------------------------------- */

/** Three steps of one red: under a minute over the usual, one to two, more. */
const SLOW_STEPS = [
  { label: "Under 1 min", className: "bg-destructive/40", max: 60 },
  { label: "1 to 2 min", className: "bg-destructive/70", max: 120 },
  { label: "Over 2 min", className: "bg-destructive", max: Infinity },
];
const slowStep = (added: number) => SLOW_STEPS.find((s) => added < s.max)!;

/** 44px for a finger, the house 36px for a mouse. */
const TOUCH = "h-11 @5xl:h-9 pointer-coarse:h-11";

function IncidentMark({
  incident,
  className,
}: {
  incident: Incident;
  className?: string;
}) {
  const Icon = INCIDENTS[incident.type].icon;
  return (
    <span
      aria-hidden
      className={cn(
        "bg-card grid size-5 shrink-0 place-items-center rounded-full border shadow-xs",
        isSerious(incident)
          ? "border-foreground text-foreground"
          : "text-muted-foreground",
        className,
      )}
    >
      <Icon className="size-3" />
    </span>
  );
}

type DayRow = {
  day: DebriefDay;
  /** Null when the whole trip was not measured that day. */
  gap: HourGap | null;
  gpSlow: number;
  expressSlow: number;
  incidents: number;
  serious: number;
  /** More serious incidents than most days of the same kind. */
  unusual: boolean;
};

/**
 * The grid's only scale: where each stretch starts, and the heights of its two
 * lanes, in px. A longer stretch is taller, but every one keeps a base height,
 * or a one-mile stretch would be too thin to read or tap.
 */
const ROWS = STRETCHES.reduce<
  { top: number; height: number; gp: number; express: number }[]
>((rows, { miles }) => {
  const last = rows.at(-1);
  const height = 18 + 7 * miles;
  const gp = Math.round(height * 0.6);
  return [
    ...rows,
    {
      top: last ? last.top + last.height : 0,
      height,
      gp,
      express: height - gp,
    },
  ];
}, []);
const GRID_H = ROWS.at(-1)!.top + ROWS.at(-1)!.height;
/** The line of exit `i`. The last exit closes the last stretch. */
const exitTop = (i: number) => ROWS[i]?.top ?? GRID_H;
const laneTop = (stretch: number, lane: Lane) =>
  ROWS[stretch]!.top + (lane === "gp" ? 0 : ROWS[stretch]!.gp);
/** A milepost on that same scale. */
function mileTop(mile: number) {
  const i = STRETCHES.findIndex((s) => mile >= s.bottom.exit);
  const { top, miles } = STRETCHES[i]!;
  return ROWS[i]!.top + ((top.exit - mile) / miles) * ROWS[i]!.height;
}

/** The road's cross-section, in px from the central barrier outwards. */
const ROAD_W = 52;
const LANE_W = 8;
const crossSection = (lanes: number) => {
  const edge = 4 + lanes * (LANE_W + 1);
  return { posts: edge + 1, gp: edge + 5, gpWidth: 25 };
};

const ACCESS_TEXT: Record<Access["kind"], string> = {
  enter: "Way in to the express lanes",
  leave: "Way out of the express lanes",
};
/**
 * Points the way the car moves: up the page going north, down it going south.
 * A way in is filled with the express lanes' teal, a way out is not.
 */
function AccessArrow({
  kind,
  direction,
  className,
}: {
  kind: Access["kind"];
  direction: Direction;
  className?: string;
}) {
  const Icon =
    direction === "north"
      ? kind === "enter"
        ? ArrowUpLeft
        : ArrowUpRight
      : kind === "enter"
        ? ArrowDownRight
        : ArrowDownLeft;
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-3.5 items-center justify-center rounded-[3px] border",
        kind === "enter"
          ? "border-card bg-primary text-primary-foreground"
          : "border-foreground/60 bg-card text-foreground",
        className,
      )}
    >
      <Icon strokeWidth={3} className="size-2.5" />
    </span>
  );
}

/**
 * The road and the day, on the same rows.
 *
 * Left, the road at the replayed moment. Right, the whole day: one column per
 * 10 minutes, coloured only where a stretch was slower than usual.
 */
function RoadGrid({
  day,
  direction,
  periods,
  incidents,
  span,
  hour,
  cursor,
  onCursor,
  selected,
  onSelect,
}: {
  day: DirectionDay;
  direction: Direction;
  periods: SlowPeriod[];
  incidents: Incident[];
  span: Span;
  hour: number | null;
  cursor: number;
  onCursor: (slot: number) => void;
  selected: string | null;
  onSelect: (period: SlowPeriod) => void;
}) {
  const [playing, setPlaying] = React.useState(false);
  const slots = span.to - span.from;
  const x = (slot: number) => `${((slot - span.from) / slots) * 100}%`;
  const width = (n: number) => `${(n / slots) * 100}%`;

  React.useEffect(() => {
    if (!playing) return;
    const id = setTimeout(
      () => {
        if (cursor + 1 >= span.to) setPlaying(false);
        else onCursor(cursor + 1);
      },
      slots > 40 ? 110 : 450,
    );
    return () => clearTimeout(id);
  }, [playing, cursor, onCursor, span.to, slots]);

  const tick = slots > 40 ? 18 : 3;
  const ticks: number[] = [];
  for (let t = Math.ceil(span.from / tick) * tick; t < span.to; t += tick)
    ticks.push(t);

  const now = cursor * 10;
  const active = incidents.filter((i) => i.from < now + 10 && i.to > now);
  const speed = (lane: Lane) => {
    const miles = STRETCHES.reduce((s, r) => s + r.miles, 0);
    return Math.round((miles / tripTime(day.times[lane], cursor)) * 3600);
  };

  // Label column, road, grid. The names give way to the numbers on a phone.
  const columns =
    "grid grid-cols-[2rem_4.5rem_minmax(0,1fr)] @3xl:grid-cols-[9.5rem_6.75rem_minmax(0,1fr)]";

  // Traffic keeps right, so the barrier is on its left: the left of the drawing
  // going north, and the right of it going south.
  const barrier = direction === "north" ? "left" : "right";
  const fromBarrier = (px: number): React.CSSProperties => ({
    [barrier]: `calc(50% - ${ROAD_W / 2}px + ${px}px)`,
  });

  return (
    <div>
      <div
        className={cn(
          columns,
          "text-muted-foreground mb-3 text-[11px] leading-4",
        )}
      >
        <span className="text-right">North</span>
        <span
          className={cn(
            "flex justify-center gap-1.5",
            direction === "north" && "flex-row-reverse",
          )}
        >
          <span>GP</span>
          <span className="text-primary-ink font-medium">Exp</span>
        </span>
        <div className="relative h-4">
          {ticks.map((t) => (
            <span
              key={t}
              className={cn(
                "absolute whitespace-nowrap",
                t !== span.from && "-translate-x-1/2",
                // Every other label has no room on a phone.
                (t / tick) % 2 !== 0 && "hidden @3xl:inline",
              )}
              style={{ left: x(t) }}
            >
              {slots > 40 ? hourName(t / 6) : slotClock(t)}
            </span>
          ))}
        </div>
      </div>

      <div className={columns} style={{ height: GRID_H }}>
        <ol className="relative">
          {EXITS.map((e, i) => (
            <li
              key={e.exit}
              className="absolute right-0 flex -translate-y-1/2 items-baseline gap-1.5 text-xs leading-4 whitespace-nowrap"
              style={{ top: exitTop(i) }}
            >
              <span className="text-muted-foreground hidden @3xl:inline">
                {e.name}
              </span>
              <span className="font-medium tabular-nums">{e.exit}</span>
            </li>
          ))}
        </ol>

        {/* The road at the replayed moment. */}
        <div
          className="relative"
          role="img"
          aria-label={`The road at ${slotClock(cursor)}: ${
            periods
              .filter((p) => cursor >= p.from && cursor < p.to)
              .map(
                (p) =>
                  `${LANES[p.lane]} slow, ${placeText(p.top, p.bottom, direction)}`,
              )
              .join("; ") || "nothing slower than usual"
          }`}
        >
          {EXITS.map((e, i) => (
            <span
              key={e.exit}
              className="bg-border absolute inset-x-1.5 h-px"
              style={{ top: exitTop(i) }}
            />
          ))}
          <span
            className="bg-foreground absolute inset-y-0 w-0.5"
            style={fromBarrier(0)}
          />
          {STRETCHES.map(({ expressLanes }, i) => {
            const { top, height } = ROWS[i]!;
            const across = crossSection(expressLanes);
            const slow = (lane: Lane) =>
              isSlow(
                day.times[lane][i]![cursor]!,
                day.usual[lane][i]![cursor]!,
              );
            return (
              <React.Fragment key={i}>
                {Array.from({ length: expressLanes }, (_, n) => (
                  <span
                    key={n}
                    className={cn(
                      "absolute",
                      slow("express") ? "bg-destructive" : "bg-primary",
                    )}
                    style={{
                      top,
                      height,
                      width: LANE_W,
                      ...fromBarrier(4 + n * (LANE_W + 1)),
                    }}
                  />
                ))}
                <span
                  className="border-foreground/60 absolute border-l-2 border-dotted"
                  style={{ top, height, ...fromBarrier(across.posts) }}
                />
                <span
                  className={cn(
                    "absolute",
                    slow("gp") ? "bg-destructive" : "bg-muted-foreground/35",
                  )}
                  style={{
                    top,
                    height,
                    width: across.gpWidth,
                    ...fromBarrier(across.gp),
                  }}
                />
              </React.Fragment>
            );
          })}
          {ACCESS[direction].map(({ mile, kind }) => {
            const { expressLanes } = STRETCHES.find(
              (s) => mile >= s.bottom.exit,
            )!;
            return (
              <span
                key={`${kind}-${mile}`}
                title={ACCESS_TEXT[kind]}
                className="absolute -translate-y-1/2"
                // Two columns, because a way in and a way out can be close together.
                style={{
                  top: mileTop(mile),
                  ...fromBarrier(
                    crossSection(expressLanes).posts +
                      (kind === "enter" ? 0 : 14),
                  ),
                }}
              >
                <AccessArrow kind={kind} direction={direction} />
              </span>
            );
          })}
          {active.map((i) => (
            <span
              key={i.id}
              className={cn(
                "absolute -translate-y-1/2",
                // Outside its own lanes: beyond the barrier, or on the shoulder.
                (i.lane === "express") === (barrier === "left")
                  ? "left-0"
                  : "right-0",
              )}
              style={{
                top: ROWS[i.stretch]!.top + ROWS[i.stretch]!.height / 2,
              }}
            >
              <IncidentMark incident={i} />
            </span>
          ))}
        </div>

        {/* The day. */}
        <div className="bg-card relative overflow-hidden rounded-sm border-x">
          {STRETCHES.map((_, i) => (
            <React.Fragment key={i}>
              <span
                className="bg-primary/8 absolute inset-x-0"
                style={{ top: laneTop(i, "express"), height: ROWS[i]!.express }}
              />
              <span
                className="bg-border absolute inset-x-0 h-px"
                style={{ top: exitTop(i) }}
              />
            </React.Fragment>
          ))}
          {ticks.map((t) => (
            <span
              key={t}
              className="bg-border/70 absolute inset-y-0 w-px"
              style={{ left: x(t) }}
            />
          ))}
          {hour !== null ? (
            <span
              className="border-foreground/50 bg-foreground/4 absolute inset-y-0 border-x border-dashed"
              style={{ left: x(hour * 6), width: width(6) }}
            />
          ) : null}

          {periods.flatMap((p) =>
            p.runs
              .filter((r) => overlaps(r, span))
              .map((r) => {
                const from = Math.max(r.from, span.from);
                const to = Math.min(r.to, span.to);
                return (
                  <button
                    key={`${p.id}-${r.stretch}-${r.from}`}
                    type="button"
                    // The list holds the same periods, one stop each. A second
                    // set of tab stops over the grid would only be in the way.
                    tabIndex={-1}
                    aria-hidden
                    title={`${LANES[p.lane]}, ${placeText(r.stretch, r.stretch, direction)}, ${slotClock(r.from)} to ${slotClock(r.to)}`}
                    onClick={() => onSelect(p)}
                    className={cn(
                      "absolute z-10 flex overflow-hidden rounded-[2px]",
                      selected === p.id
                        ? "ring-foreground z-20 ring-2"
                        : "hover:ring-foreground/60 hover:ring-2",
                    )}
                    style={{
                      left: x(from),
                      width: width(to - from),
                      top: laneTop(r.stretch, p.lane) + 1,
                      height: ROWS[r.stretch]![p.lane] - 2,
                    }}
                  >
                    {Array.from({ length: to - from }, (_, k) => {
                      const t = from + k;
                      const added =
                        day.times[p.lane][r.stretch]![t]! -
                        day.usual[p.lane][r.stretch]![t]!;
                      return (
                        <span
                          key={t}
                          className={cn(
                            "h-full flex-1",
                            slowStep(added).className,
                          )}
                        />
                      );
                    })}
                  </button>
                );
              }),
          )}

          {incidents
            .filter((i) => i.from >= span.from * 10 && i.from < span.to * 10)
            .map((i) => (
              <span
                key={i.id}
                title={`${INCIDENTS[i.type].label}, ${clock(i.from)}`}
                className="pointer-events-none absolute z-20 -translate-x-full -translate-y-1/2"
                style={{
                  left: x(i.from / 10),
                  top:
                    laneTop(i.stretch, i.lane) + ROWS[i.stretch]![i.lane] / 2,
                }}
              >
                <IncidentMark incident={i} />
              </span>
            ))}

          <span
            className="bg-foreground pointer-events-none absolute inset-y-0 z-30 w-0.5 -translate-x-1/2"
            style={{ left: x(cursor + 0.5) }}
          />
        </div>
      </div>

      {/* The replay, under the hours it replays. */}
      <div className={cn(columns, "mt-3 items-center")}>
        <div className="col-span-2 flex justify-end pr-3">
          <Button
            variant="outline"
            onClick={() => {
              if (!playing && cursor >= span.to - 1) onCursor(span.from);
              setPlaying(!playing);
            }}
            aria-label={playing ? "Pause replay" : "Replay the day"}
            className={cn(TOUCH, "@max-3xl:w-11 @max-3xl:px-0")}
          >
            {playing ? (
              <Pause data-icon="inline-start" />
            ) : (
              <Play data-icon="inline-start" />
            )}
            <span className="hidden @3xl:inline">
              {playing ? "Pause" : "Replay"}
            </span>
          </Button>
        </div>
        <Slider
          value={[cursor]}
          min={span.from}
          max={span.to - 1}
          onValueChange={(v) => {
            setPlaying(false);
            onCursor(Array.isArray(v) ? v[0]! : (v as number));
          }}
          getAriaLabel={() => "Time of day"}
          getAriaValueText={(_, v) => slotClock(v)}
          className="[&_[data-slot=slider-thumb]]:size-4 pointer-coarse:[&_[data-slot=slider-thumb]]:after:-inset-3.5"
        />
      </div>
      <p className="mt-2 text-right text-xs tabular-nums">
        <span className="font-semibold">{slotClock(cursor)}</span>
        <span className="text-muted-foreground"> · whole trip · </span>
        Express lanes {speed("express")} mph, GP lanes {speed("gp")} mph
      </p>
    </div>
  );
}

function Key({
  swatch,
  children,
}: {
  swatch: string;
  children: React.ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className={cn("h-3 w-3.5 rounded-[2px]", swatch)} />
      {children}
    </span>
  );
}

function incidentText(i: Incident) {
  return `${INCIDENTS[i.type].label}, ${clock(i.from)}`;
}

/** How the first report sits against the start of the slowdown. */
function reportTiming(incident: Incident, period: SlowPeriod) {
  const after = incident.from - period.from * 10;
  if (after === 0) return "As it slowed down";
  return `${minutesText(Math.abs(after))} ${after > 0 ? "after" : "before"} it slowed down`;
}

/**
 * Everything known about one reported incident. "Reported near" and never
 * "caused by": the reports come from drivers and say nothing about the cause.
 */
function IncidentFacts({
  incident: i,
  period,
  direction,
  withSlowdown = true,
  className,
}: {
  incident: Incident;
  /** The slow period it sits beside, or null when nothing slowed down. */
  period: SlowPeriod | null;
  direction: Direction;
  /** Off where the slow period's own figures are already on screen. */
  withSlowdown?: boolean;
  className?: string;
}) {
  const facts: [string, string][] = [
    ["First reported", clock(i.from)],
    ...(period ? [["", reportTiming(i, period)] as [string, string]] : []),
    ["Last seen", clock(i.to)],
    ["Driver reports", String(i.reports)],
    ...(!withSlowdown
      ? []
      : period
        ? ([
            [
              "Slower than usual",
              `${slotClock(period.from)} to ${slotClock(period.to)}`,
            ],
            [
              "At its worst",
              `${addedText(period.worst)} at ${slotClock(period.worstSlot)}`,
            ],
          ] as [string, string][])
        : ([["Slower than usual", "No"]] as [string, string][])),
  ];
  return (
    <div className={className}>
      <p className="flex items-start gap-2 text-sm">
        <IncidentMark incident={i} />
        <span>
          <span className="font-medium">{INCIDENTS[i.type].label}</span>
          <span className="text-muted-foreground block text-xs">
            {LANES[i.lane]}, {placeText(i.stretch, i.stretch, direction)}
          </span>
        </span>
      </p>
      <dl className="mt-2 space-y-1 pl-7 text-xs">
        {facts.map(([name, value]) => (
          <div key={name || value} className="flex justify-between gap-3">
            <dt className="text-muted-foreground">
              {name || <span className="sr-only">Timing</span>}
            </dt>
            <dd
              className={cn(
                "text-right tabular-nums",
                !name && "text-muted-foreground",
              )}
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Slow periods, worst first; then what was reported and slowed nothing. */
function PeriodList({
  periods,
  quiet,
  direction,
  emptyText,
  onSelect,
}: {
  periods: SlowPeriod[];
  quiet: Incident[];
  direction: Direction;
  emptyText: string;
  onSelect: (period: SlowPeriod) => void;
}) {
  return (
    <>
      <h3 className="text-sm font-semibold">
        {periods.length
          ? `${plural(periods.length, "slow period")}${periods.length > 1 ? ", worst first" : ""}`
          : "No slow periods"}
      </h3>
      {periods.length ? (
        <ul className="-mx-2 mt-2">
          {periods.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => onSelect(p)}
                className="hover:bg-muted focus-visible:ring-ring/50 w-full rounded-md px-2 py-2.5 text-left outline-none focus-visible:ring-3"
              >
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-medium">
                    {placeText(p.top, p.bottom, direction)}
                  </span>
                  <span className="text-destructive-ink shrink-0 text-sm font-medium tabular-nums">
                    {addedText(p.worst)}
                  </span>
                </span>
                <span className="text-muted-foreground mt-0.5 block text-xs">
                  {LANES[p.lane]} · {slotClock(p.from)} to {slotClock(p.to)}
                </span>
                {p.incidents.map((i) => (
                  <span
                    key={i.id}
                    className="mt-1.5 flex items-center gap-1.5 text-xs"
                  >
                    <IncidentMark incident={i} />
                    {incidentText(i)}
                  </span>
                ))}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground mt-1 text-sm">{emptyText}</p>
      )}
      {quiet.length ? (
        <div className="mt-3 border-t pt-3">
          <h4 className="text-muted-foreground text-xs font-medium">
            Reported, but nothing slowed down
          </h4>
          <ul className="mt-1">
            {quiet.map((i) => (
              <li key={i.id}>
                <details className="group">
                  <summary className="hover:bg-muted focus-visible:ring-ring/50 -mx-2 flex cursor-pointer list-none items-start gap-1.5 rounded-md px-2 py-1.5 text-xs outline-none focus-visible:ring-3 pointer-coarse:min-h-11 [&::-webkit-details-marker]:hidden">
                    <IncidentMark incident={i} />
                    <span className="flex-1 pt-0.5">
                      {incidentText(i)}
                      <span className="text-muted-foreground group-open:hidden">
                        {" "}
                        · {LANES[i.lane]},{" "}
                        {placeText(i.stretch, i.stretch, direction)}
                      </span>
                    </span>
                    <ChevronRight
                      aria-hidden
                      className="text-muted-foreground mt-0.5 size-4 shrink-0 transition-transform group-open:rotate-90"
                    />
                  </summary>
                  <IncidentFacts
                    incident={i}
                    period={null}
                    direction={direction}
                    className="pt-1 pb-3"
                  />
                </details>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  );
}

function TimeTooltip({
  active,
  label,
  payload,
  names,
}: {
  active?: boolean;
  label?: number;
  payload?: { payload?: Record<string, number | number[]> }[];
  names: [string, string][];
}) {
  const row = payload?.[0]?.payload;
  if (!active || !row || label === undefined) return null;
  return (
    <div className="bg-popover text-popover-foreground grid gap-1 rounded-lg border px-3 py-2 text-xs shadow-md">
      <span className="font-medium">{slotClock(Number(label))}</span>
      {names.map(([key, name]) => (
        <span key={key} className="flex justify-between gap-4 tabular-nums">
          <span className="text-muted-foreground">{name}</span>
          {(row[key] as number).toFixed(1)} min
        </span>
      ))}
    </div>
  );
}

function PeriodDetail({
  period: p,
  day,
  direction,
  onBack,
}: {
  period: SlowPeriod;
  day: DirectionDay;
  direction: Direction;
  onBack: () => void;
}) {
  const from = Math.max(0, p.from - 12);
  const to = Math.min(SLOTS, p.to + 12);
  const over = (rows: number[][], slot: number) => {
    let s = 0;
    for (let i = p.top; i <= p.bottom; i++) s += rows[i]![slot]!;
    return s / 60;
  };
  const data = Array.from({ length: to - from }, (_, k) => ({
    t: from + k,
    time: over(day.times[p.lane], from + k),
    usual: over(day.usual[p.lane], from + k),
  }));
  const other: Lane = p.lane === "gp" ? "express" : "gp";
  const beside = over(day.times[other], p.worstSlot);
  const besideUsual = over(day.usual[other], p.worstSlot);
  const heading = React.useRef<HTMLHeadingElement>(null);
  React.useEffect(
    () => heading.current?.focus({ preventScroll: true }),
    [p.id],
  );

  return (
    <>
      <Button variant="ghost" onClick={onBack} className={cn(TOUCH, "-ml-2")}>
        <ArrowLeft data-icon="inline-start" />
        All slow periods
      </Button>
      <h3
        ref={heading}
        tabIndex={-1}
        className="mt-2 text-base font-semibold outline-none"
      >
        {placeText(p.top, p.bottom, direction)}
      </h3>
      <p className="text-muted-foreground text-xs">
        {LANES[p.lane]} · {slotClock(p.from)} to {slotClock(p.to)}
      </p>

      <p className="text-muted-foreground mt-4 text-xs">Minutes to drive it</p>
      <ChartContainer
        config={{ time: { label: "That day" }, usual: { label: "Usual" } }}
        className="mt-1 aspect-auto h-36 w-full"
      >
        <ComposedChart
          data={data}
          margin={{ left: 0, right: 4, top: 4, bottom: 0 }}
        >
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="t"
            type="number"
            domain={[from, to - 1]}
            ticks={[p.from, p.to]}
            tickFormatter={slotClock}
            tickLine={false}
            axisLine={false}
          />
          <YAxis width={24} tickLine={false} axisLine={false} tickCount={4} />
          <ReferenceArea
            x1={p.from}
            x2={p.to - 1}
            fill="var(--destructive)"
            fillOpacity={0.1}
          />
          <ChartTooltip
            content={
              <TimeTooltip
                names={[
                  ["time", "That day"],
                  ["usual", "Usual"],
                ]}
              />
            }
          />
          <Line
            dataKey="usual"
            stroke="var(--muted-foreground)"
            strokeDasharray="4 3"
            strokeWidth={1.5}
            dot={false}
            isAnimationActive={false}
          />
          <Line
            dataKey="time"
            stroke="var(--destructive)"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ChartContainer>
      <p className="text-muted-foreground mt-1 flex gap-4 text-xs">
        <Key swatch="bg-destructive h-0.5">That day</Key>
        <Key swatch="border-muted-foreground h-0 rounded-none border-t-2 border-dashed">
          Usual
        </Key>
      </p>

      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-t pt-3 text-sm">
        <dt className="text-muted-foreground">At its worst</dt>
        <dd className="text-right tabular-nums">
          {addedText(p.worst)} at {slotClock(p.worstSlot)}
        </dd>
        <dt className="text-muted-foreground">Lasted</dt>
        <dd className="text-right tabular-nums">
          {minutesText((p.to - p.from) * 10)}
        </dd>
        <dt className="text-muted-foreground">{LANES[other]} beside it</dt>
        <dd className="text-right tabular-nums">
          {beside > besideUsual * 1.15 ? "Also slower" : "As usual"},{" "}
          {beside.toFixed(1)} min
        </dd>
      </dl>

      <h4 className="mt-4 border-t pt-3 text-sm font-medium">
        Reported nearby
      </h4>
      {p.incidents.length ? (
        <ul className="mt-2 space-y-4">
          {p.incidents.map((i) => (
            <li key={i.id}>
              <IncidentFacts
                incident={i}
                period={p}
                direction={direction}
                withSlowdown={false}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground mt-1 text-sm">
          No incident was reported nearby.
        </p>
      )}
    </>
  );
}
// --- time panels ---

type TimePanelProps = {
  /** Minutes after midnight. */
  time: number;
  onPick: (time: number) => void;
  /** After a choice that is final, so a dropdown can close. Sliding is not. */
  onDone?: () => void;
};

const STEP = 5;
const LAST = 24 * 60 - STEP;
const WIDEST_GAP = 17 * 60 + 10;

/** Minutes after midnight, as "5:10 PM". */
const timePanelsClock = (minutes: number) => {
  const hour = Math.floor(minutes / 60);
  return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, "0")}\u00a0${hour < 12 ? "AM" : "PM"}`;
};

/** Invented: a small morning jam and a large evening one. */
const saved = (time: number) =>
  0.4 +
  4 * Math.exp(-(((time - 480) / 60) ** 2)) +
  10.6 * Math.exp(-(((time - WIDEST_GAP) / 90) ** 2));

/**
 * The day D draws. The canvas gives it the chosen day and direction; the
 * comparison page leaves it on the invented curve all four share.
 */
type TimeData = {
  saved: (time: number) => number;
  moments: { name: string; time: number }[];
  /** False when the whole trip was not measured that day. */
  measured: boolean;
};
const TimeDataContext = React.createContext<TimeData | null>(null);
function useTimeData() {
  const {
    saved: at,
    moments,
    measured,
  } = React.useContext(TimeDataContext) ?? DEFAULT_DATA;
  return React.useMemo(() => {
    const all = Array.from({ length: LAST / STEP + 1 }, (_, i) => at(i * STEP));
    const most = Math.max(1, ...all);
    /** How high on the chart, in percent. */
    const high = (time: number) =>
      measured ? (Math.max(0, at(time)) / most) * 92 : 0;
    return {
      moments,
      high,
      text: (time: number) =>
        measured ? `${Math.max(0, Math.round(at(time)))} min` : "not measured",
      curve: all
        .map(
          (_, i) =>
            `${(((i * STEP) / LAST) * 100).toFixed(2)},${(100 - high(i * STEP)).toFixed(2)}`,
        )
        .join(" L"),
    };
  }, [at, moments, measured]);
}

function DayAxis() {
  return (
    <div
      aria-hidden
      className="text-muted-foreground relative mt-1.5 h-4 text-xs"
    >
      <span className="absolute left-0">12 AM</span>
      <span className="absolute left-1/4 -translate-x-1/2">6 AM</span>
      <span className="absolute left-1/2 -translate-x-1/2">12 PM</span>
      <span className="absolute left-3/4 -translate-x-1/2">6 PM</span>
    </div>
  );
}

/** The day as a curve, and the slider over it. `marks` puts a dot on each. */
function DayCurve({
  time,
  onPick,
  marks = [],
}: TimePanelProps & { marks?: number[] }) {
  const left = `${(time / LAST) * 100}%`;
  const { curve, high, text } = useTimeData();

  return (
    <>
      <div className="has-[:focus-visible]:ring-ring/50 relative mt-2 h-28 rounded-sm border-b has-[:focus-visible]:ring-3">
        <svg
          aria-hidden
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full"
        >
          <path d={`M0,100 L${curve} L100,100 Z`} className="fill-primary/20" />
          <path
            d={`M${curve}`}
            fill="none"
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
            className="stroke-primary"
          />
        </svg>
        {marks.map((mark) => (
          <div
            key={mark}
            aria-hidden
            className="bg-popover border-primary absolute size-2 -translate-x-1/2 translate-y-1/2 rounded-full border-2"
            style={{
              left: `${(mark / LAST) * 100}%`,
              bottom: `${high(mark)}%`,
            }}
          />
        ))}
        <div
          aria-hidden
          className="bg-foreground absolute inset-y-0 w-0.5 -translate-x-1/2"
          style={{ left }}
        />
        <div
          aria-hidden
          className="bg-primary ring-popover absolute size-3.5 -translate-x-1/2 translate-y-1/2 rounded-full ring-2"
          style={{ left, bottom: `${high(time)}%` }}
        />
        {/* The real control: a slider over the whole chart, with a hairline
            thumb so a click lands where the pointer is. */}
        <input
          type="range"
          aria-label="Time"
          aria-valuetext={`${timePanelsClock(time)}, express lanes saved ${text(time)}`}
          min={0}
          max={LAST}
          step={STEP}
          value={time}
          onChange={(event) => onPick(Number(event.target.value))}
          className="absolute inset-0 size-full cursor-ew-resize appearance-none opacity-0 [&::-moz-range-thumb]:w-px [&::-webkit-slider-thumb]:h-28 [&::-webkit-slider-thumb]:w-px [&::-webkit-slider-thumb]:appearance-none"
        />
      </div>
      <DayAxis />
    </>
  );
}

const MOMENTS = [
  { name: "Biggest saving", time: WIDEST_GAP },
  { name: "Morning peak", time: 8 * 60 },
  { name: "Midday", time: 12 * 60 },
  { name: "Late evening", time: 21 * 60 },
];
const DEFAULT_DATA: TimeData = { saved, moments: MOMENTS, measured: true };

/**
 * A typed time, in minutes after midnight, or null when it is not one. Takes
 * "5:10 PM", "5pm", "510 p", "17:10" and "1710". With no AM or PM, 1 to 12
 * stays in the half of the day already chosen. Rounds to the 5 minutes.
 */
function readTime(text: string, current: number) {
  const match = text
    .trim()
    .toLowerCase()
    .match(/^(\d{1,2})(?:\s*[:.h]?\s*(\d{2}))?\s*(?:([ap])\.?\s*(?:m\.?)?)?$/);
  if (!match) return null;
  const typed = Number(match[1]);
  const minute = Number(match[2] ?? 0);
  const half = match[3];
  if (minute > 59 || typed > 23 || (half && (typed < 1 || typed > 12)))
    return null;

  let hour = typed;
  const on24 = typed === 0 || typed > 12 || match[1]?.startsWith("0");
  if (half || !on24) {
    const afternoon = half ? half === "p" : current >= 12 * 60;
    hour = (typed % 12) + (afternoon ? 12 : 0);
  }
  // To the minute: zoomed in, the timeline goes minute by minute too.
  return Math.min(LAST, hour * 60 + minute);
}

/** The chosen time, which can be typed over. Enter or leaving it applies. */
function TimeField({
  time,
  onPick,
  onDone,
  bare = false,
  start,
  end,
}: TimePanelProps & {
  /** Without the minutes saved beside it. */
  bare?: boolean;
  /** Buttons inside the same box, before and after the time. */
  start?: React.ReactNode;
  end?: React.ReactNode;
}) {
  const id = React.useId();
  const { text } = useTimeData();
  // What is being typed, dropped as soon as the time changes another way.
  const [draft, setDraft] = React.useState<{
    text: string;
    over: number;
    wrong?: boolean;
  } | null>(null);
  const typing = draft?.over === time ? draft : null;
  const joined = Boolean(start || end);

  const apply = () => {
    if (!typing) return true;
    const next = readTime(typing.text, time);
    if (next === null) {
      setDraft({ ...typing, wrong: true });
      return false;
    }
    setDraft(null);
    onPick(next);
    return true;
  };

  return (
    <div>
      <div
        className={
          joined
            ? "border-input has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-ring/50 has-[[aria-invalid]]:border-destructive dark:bg-input/30 flex h-12 items-stretch overflow-hidden rounded-lg border transition-shadow has-[input:focus-visible]:ring-3"
            : "flex items-center justify-between gap-2"
        }
      >
        {start}
        <Input
          aria-label="Time"
          aria-invalid={typing?.wrong || undefined}
          aria-describedby={typing?.wrong ? id : undefined}
          autoComplete="off"
          value={typing?.text ?? timePanelsClock(time).replace("\u00a0", " ")}
          onFocus={(event) => event.target.select()}
          onChange={(event) =>
            setDraft({ text: event.target.value, over: time })
          }
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            if (apply()) onDone?.();
            // Selected again, so typing another time replaces this one.
            const field = event.currentTarget;
            requestAnimationFrame(() => field.select());
          }}
          onBlur={apply}
          className={
            joined
              ? "h-full min-w-0 flex-1 rounded-none border-0 bg-transparent! px-1 text-center text-xl! font-semibold tracking-tight tabular-nums shadow-none ring-0!"
              : "h-11 w-28 font-semibold tabular-nums md:h-8 pointer-coarse:h-11"
          }
        />
        {end}
        {bare ? null : (
          <span className="text-muted-foreground text-xs tabular-nums">
            Time saved{" "}
            <span className="text-foreground font-medium">{text(time)}</span>
          </span>
        )}
      </div>
      <p id={id} role="status" className="text-destructive-ink text-xs">
        {typing?.wrong && (
          <span className="mt-1.5 block">
            Type a time like 5:10 PM or 17:10.
          </span>
        )}
      </p>
    </div>
  );
}

/**
 * D. B's curve with C's key moments, and a time that can be typed. The typed
 * time replaces C's two lists.
 */
function TimePanelCurveMoments({
  time,
  onPick,
  onDone,
  curve = true,
}: TimePanelProps & {
  /** False where the day is already drawn beside it. */
  curve?: boolean;
}) {
  const { moments, text } = useTimeData();

  return (
    <div className="p-3">
      <TimeField time={time} onPick={onPick} onDone={onDone} />
      {curve ? (
        <DayCurve
          time={time}
          onPick={onPick}
          marks={moments.map((moment) => moment.time)}
        />
      ) : null}
      <div
        role="group"
        aria-label="Key moments"
        className="mt-3 grid grid-cols-2 gap-1.5"
      >
        {moments.map((moment) => {
          const chosen = moment.time === time;
          return (
            <button
              key={moment.name}
              type="button"
              aria-pressed={chosen}
              onClick={() => {
                onPick(moment.time);
                onDone?.();
              }}
              className={`focus-visible:ring-ring/50 rounded-md px-2.5 py-1.5 text-left outline-none focus-visible:ring-3 ${chosen ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-accent"}`}
            >
              <span className="block text-sm font-medium">{moment.name}</span>
              <span
                className={`flex justify-between text-xs tabular-nums ${chosen ? "" : "text-muted-foreground"}`}
              >
                <span>{timePanelsClock(moment.time)}</span>
                <span>{text(moment.time)}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
// --- answer charts ---

/** The page opens here: the last complete day, at its widest gap. */
const OPENING_TIME = bestTime(debriefOf(YESTERDAY)!.north);
const ViewContext = React.createContext<View>(
  viewOf(YESTERDAY, "north", OPENING_TIME),
);
const useView = () => React.useContext(ViewContext);

const plain = (text: string) => text.replaceAll("\u00a0", " ");
const NOT_MEASURED = "The whole trip was not measured on this day.";

function Missing({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-muted-foreground rounded-md border border-dashed px-3 py-8 text-center text-sm">
      {children}
    </p>
  );
}

/** 1. The two trips, and the gap between them. */
function TripChart() {
  const { trips, measured, direction } = useView();
  if (!measured) return <Missing>{NOT_MEASURED}</Missing>;
  const longest = Math.max(trips.gp, trips.express);
  const rows = [
    { name: "GP lanes", minutes: trips.gp, bar: "bg-muted-foreground/45" },
    { name: "Express lanes", minutes: trips.express, bar: "bg-primary" },
  ];

  return (
    <div className="space-y-4">
      {rows.map(({ name, minutes, bar }) => (
        <div key={name}>
          <p className="mb-1 flex justify-between text-sm">
            <span>{name}</span>
            <span className="font-medium tabular-nums">{minutes} min</span>
          </p>
          <div className="flex h-7">
            <div
              className={`rounded-r-sm ${bar}`}
              style={{ width: `${(minutes / longest) * 100}%` }}
            />
            {/* Under a fifth of the bar the words do not fit. */}
            {(longest - minutes) / longest > 0.2 ? (
              <div className="border-primary text-foreground ml-0.5 flex flex-1 items-center justify-center rounded-sm border border-dashed text-xs font-medium whitespace-nowrap">
                {longest - minutes} min saved
              </div>
            ) : null}
          </div>
        </div>
      ))}
      <p className="text-muted-foreground text-xs">
        The whole trip,{" "}
        {direction === "north"
          ? "Charlotte to Mooresville"
          : "Mooresville to Charlotte"}
        .
      </p>
    </div>
  );
}

const FIRST_EXIT = 11;
const LAST_EXIT = 36;
const MILES = LAST_EXIT - FIRST_EXIT;

/** 2. The speed on each part of the road, south to north. */
function SpeedChart({ tall = false }: { tall?: boolean }) {
  const { pieces } = useView();
  const top = Math.max(...pieces.flatMap(({ mph }) => [mph.gp, mph.express]));
  const height = (mph: number) => `${(mph / (top * 1.06)) * 100}%`;

  return (
    <div>
      <p className="text-muted-foreground text-xs">
        Speed on each part of the road, in mph
      </p>
      <div
        role="img"
        aria-label={pieces
          .map(
            ({ name, mph }) =>
              `${name}: GP lanes ${mph.gp} mph, express lanes ${mph.express} mph`,
          )
          .join(". ")}
      >
        <div
          className={`relative mt-2 flex border-b ${tall ? "h-44" : "h-28"}`}
        >
          {pieces.map(({ from, to, name, mph, slow, late }) => (
            <div
              key={from}
              title={`${name}: GP lanes ${mph.gp} mph, express lanes ${mph.express} mph`}
              className="hover:bg-muted relative flex flex-col justify-end px-px"
              style={{ width: `${((to - from) / MILES) * 100}%` }}
            >
              <div
                className={`flex min-h-5 items-end justify-center rounded-t-sm pb-0.5 text-xs font-medium tabular-nums ${late ? "bg-destructive text-white" : slow ? "bg-muted-foreground text-card" : "bg-muted-foreground/30"}`}
                style={{ height: height(mph.gp) }}
              >
                {mph.gp}
              </div>
              <span
                aria-hidden
                className="bg-primary absolute inset-x-0 h-0.5"
                style={{ bottom: height(mph.express) }}
              />
            </div>
          ))}
        </div>
        <div className="text-muted-foreground relative mt-1.5 h-4 text-xs">
          <span className="absolute left-0">Charlotte</span>
          <span
            className="absolute -translate-x-1/2 whitespace-nowrap"
            style={{ left: `${((24 - FIRST_EXIT) / MILES) * 100}%` }}
          >
            Huntersville
          </span>
          <span className="absolute right-0">Mooresville</span>
        </div>
      </div>
      <Legend
        items={[
          ["bg-primary", "Express lanes"],
          ["bg-muted-foreground/45", "GP lanes"],
          ["bg-muted-foreground", `Under ${SLOW_MPH} mph, as usual`],
          ["bg-destructive", "Slower than usual"],
        ]}
      />
    </div>
  );
}

function Legend({ items }: { items: [string, string][] }) {
  return (
    <ul className="text-muted-foreground mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {items.map(([swatch, name]) => (
        <li key={name} className="flex items-center gap-1.5">
          <span aria-hidden className={`h-1 w-3 rounded-full ${swatch}`} />
          {name}
        </li>
      ))}
    </ul>
  );
}

/** 3. The trip in the hours around the moment, and what was reported then. */
function WhyChart({ tall = false }: { tall?: boolean }) {
  const { own, slot, time, trips, reports } = useView();
  const { incident, text: reported, besideLate } = reports[0] ?? {};
  const from = Math.min(Math.max(0, slot - 12), SLOTS - 25);
  const to = from + 24;
  const minutes = (rows: number[][], s: number) => tripTime(rows, s) / 60;
  const slots = Array.from({ length: 25 }, (_, i) => from + i);
  const gp = slots.map((s) => minutes(own.times.gp, s));
  const express = slots.map((s) => minutes(own.times.express, s));
  const low = Math.floor(Math.min(...express, ...gp) / 10) * 10;
  const high = Math.max(...gp, ...express) * 1.12;
  const x = (s: number) => ((s - from) / (to - from)) * 100;
  const y = (m: number) => 100 - ((m - low) / (high - low)) * 100;
  const path = (values: number[]) =>
    `M${values.map((m, i) => `${x(from + i).toFixed(2)},${y(m).toFixed(2)}`).join(" L")}`;
  const now = minutes(own.times.gp, slot);
  const step = high - low > 40 ? 20 : 10;
  const lines = Array.from({ length: 8 }, (_, i) => low + i * step).filter(
    (m) => m < high,
  );
  // Reported before the chart starts: the line stands at its edge.
  const seen = incident ? Math.max(from, incident.from / 10) : null;

  return (
    <div>
      <p className="text-muted-foreground text-xs">
        Trip time around then, in minutes
      </p>
      <div
        role="img"
        aria-label={`The GP lanes trip took ${trips.gp} minutes at ${plain(timePanelsClock(time))}. ${incident ? `There was ${reported}, reported at ${plain(timePanelsClock(incident.from))}.` : ""}`}
        className={`relative mt-2 mr-6 border-b ${tall ? "h-52" : "h-32"}`}
      >
        {lines.map((m) => (
          <div
            key={m}
            className="border-border/70 absolute inset-x-0 border-t"
            style={{ top: `${y(m)}%` }}
          >
            <span className="text-muted-foreground absolute -right-6 -translate-y-1/2 text-xs tabular-nums">
              {m}
            </span>
          </div>
        ))}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full"
        >
          <path
            d={path(gp)}
            fill="none"
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
            className="stroke-muted-foreground"
          />
          <path
            d={path(express)}
            fill="none"
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
            className="stroke-primary"
          />
        </svg>
        {incident && seen !== null ? (
          <div
            className={`${besideLate ? "border-destructive" : "border-foreground/60"} absolute inset-y-0 border-l border-dashed`}
            style={{ left: `${x(seen)}%` }}
          >
            <span
              className={`absolute -top-1 text-xs leading-4 font-medium ${x(seen) > 35 ? "right-1.5 text-right" : "left-1.5"} w-24`}
            >
              {reported!
                .replace(/^an? /, "")
                .replace(/^./, (c) => c.toUpperCase())}
              <br />
              {timePanelsClock(incident.from)}
            </span>
          </div>
        ) : null}
        <span
          className="bg-foreground ring-card absolute size-2.5 -translate-1/2 rounded-full ring-2"
          style={{ left: `${x(slot)}%`, top: `${y(now)}%` }}
        />
        <span
          className={`absolute text-xs font-medium whitespace-nowrap ${x(slot) > 70 ? "mr-2.5 -translate-x-full pr-2.5" : "ml-2.5"} -translate-y-full`}
          style={{ left: `${x(slot)}%`, top: `${y(now)}%` }}
        >
          {trips.gp} min, {timePanelsClock(time)}
        </span>
      </div>
      <div className="text-muted-foreground mt-1.5 mr-6 flex justify-between text-xs">
        {[from, from + 12, to].map((s) => (
          <span key={s}>{timePanelsClock((s * 10) % 1440)}</span>
        ))}
      </div>
      <Legend
        items={[
          ["bg-primary", "Express lanes"],
          ["bg-muted-foreground", "GP lanes"],
        ]}
      />
    </div>
  );
}

const monthDay = (day: Date) =>
  day.toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** 4. This weekday beside the same ones before it, at the same time. */
function UsualChart({ tall = false }: { tall?: boolean }) {
  const { sameDays, weekday, time, measured } = useView();
  if (!measured) return <Missing>{NOT_MEASURED}</Missing>;
  const most = Math.max(1, ...sameDays.map((day) => day.saved));

  return (
    <div>
      <p className="text-muted-foreground text-xs">
        Minutes saved at {timePanelsClock(time)}, {weekday}s
      </p>
      <ol className="mt-2 flex gap-1">
        {sameDays.map(({ day, saved, chosen }) => (
          <li key={+day} className="min-w-0 flex-1 text-center text-xs">
            <div
              className={`flex flex-col items-center justify-end border-b ${tall ? "h-52" : "h-32"}`}
            >
              <span
                className={`mb-1 tabular-nums ${chosen ? "font-semibold" : "text-muted-foreground"}`}
              >
                {saved}
              </span>
              <div
                className={`w-full max-w-9 rounded-t-sm ${chosen ? "bg-primary" : "bg-primary/40 dark:bg-primary/60"}`}
                style={{ height: `${(saved / most) * 82}%` }}
              />
            </div>
            <span
              className={`mt-1.5 block ${chosen ? "font-medium" : "text-muted-foreground"}`}
            >
              {monthDay(day)}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The whole trip beside the same weekdays before it. */
function tripAnswer({ own, slot, sameDays, weekday, measured, trips }: View) {
  if (!measured) return { short: "Not measured", answer: NOT_MEASURED };
  const before = sameDays.filter((day) => !day.chosen).map((day) => day.saved);
  if (before.length < 2)
    return {
      short: "Too early to say",
      answer: `There are not enough ${weekday}s before this one to compare.`,
    };
  const least = Math.min(...before);
  const most = Math.max(...before);
  const range =
    least === most ? `about ${least} minutes` : `${least} to ${most} minutes`;
  // Who was slower or faster, so that more saved never reads as good news alone.
  const over = Math.round(
    (tripTime(own.times.gp, slot) - tripTime(own.usual.gp, slot)) / 60,
  );
  const because = (word: string, rest: string) =>
    `Yes. The GP lanes were ${Math.abs(over)} ${Math.abs(over) === 1 ? "minute" : "minutes"} ${word} than usual, so ${rest}.`;
  if (trips.saved > most + 1)
    return {
      short: "Yes, more was saved",
      answer:
        over > 0
          ? because("slower", "more was saved")
          : `Yes. ${weekday}s before saved ${range} at this time.`,
    };
  if (trips.saved < least - 1)
    return {
      short: "Yes, less was saved",
      answer:
        over < 0
          ? because("faster", "less was saved")
          : `Yes. ${weekday}s before saved ${range} at this time.`,
    };
  return {
    short: `No, a normal ${weekday}`,
    answer: `No. ${weekday}s before saved ${range} at this time.`,
  };
}

/**
 * A normal trip can still have a part that was slower than usual, with its red
 * arrow on the road. Then the answer is yes, and says where.
 */
function usualAnswer(view: View) {
  const trip = tripAnswer(view);
  const runs = lateRuns(view);
  const [worst] = runs;
  if (!worst || trip.short.startsWith("Yes")) return trip;
  const minutes = `${worst.over} ${worst.over === 1 ? "minute" : "minutes"}`;
  return {
    short:
      runs.length === 1
        ? `Yes, ${worst.over} min slower in one part`
        : `Yes, slower in ${runs.length} parts`,
    answer: `Yes. The GP lanes were ${minutes} slower than usual from ${worst.name}${runs.length > 1 ? ", the most of any part" : ""}.`,
  };
}

/** The four questions, answered for one moment. */
function answersFor(view: View) {
  const { trips, measured, slowPart, wasSlow, incident, cause } = view;
  const [report] = view.reports;
  const minutes = (n: number) => `${n} ${n === 1 ? "minute" : "minutes"}`;
  return [
    {
      id: "saved",
      question: "How much time was saved?",
      short: !measured
        ? "Not measured"
        : trips.saved > 0
          ? minutes(trips.saved)
          : "None",
      answer: !measured
        ? NOT_MEASURED
        : trips.saved > 0
          ? `The express lanes saved ${minutes(trips.saved)}.`
          : "Both kinds of lane took the same time.",
      Chart: TripChart,
    },
    {
      id: "where",
      question: "Where was it slow?",
      short: slowPart?.name ?? "Nowhere",
      answer: slowPart
        ? `The GP lanes were at ${slowPart.mph} mph from ${slowPart.name}, ${slowPart.late ? "slower than usual" : "as usual"}.`
        : `No part of the GP lanes was under ${SLOW_MPH} mph or slower than usual.`,
      Chart: SpeedChart,
    },
    {
      id: "why",
      question: "Why was it slow?",
      short: wasSlow ? cause : "It was not slow",
      answer: !wasSlow
        ? report
          ? `The GP lanes were moving well. ${report.text.charAt(0).toUpperCase()}${report.text.slice(1)} ${report.incident.type === "construction" ? "were" : "was"} reported at ${plain(timePanelsClock(report.incident.from))}.`
          : "The GP lanes were moving well."
        : incident
          ? `${cause}, reported at ${plain(timePanelsClock(incident.from))}.`
          : view.rush
            ? `${cause}. No incident was reported near it.`
            : "No incident was reported near it.",
      Chart: WhyChart,
    },
    {
      id: "usual",
      question: "Was it unusual?",
      ...usualAnswer(view),
      Chart: UsualChart,
    },
  ] satisfies {
    id: string;
    question: string;
    short: string;
    answer: string;
    Chart: React.ComponentType<{ tall?: boolean }>;
  }[];
}
function useAnswers() {
  const view = useView();
  return React.useMemo(() => answersFor(view), [view]);
}
// --- day panels ---

type DayPanelProps = {
  day: Date;
  direction: string;
  onPick: (day: Date) => void;
};
const isSame = (a: Date, b: Date) => a.getTime() === b.getTime();
const shortDay = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
});

const hasData = (day: Date) => day >= FIRST_DAY && day <= YESTERDAY;
const dayLabel = (day: Date, direction: string) => {
  if (!hasData(day)) return `${shortDay.format(day)}: no data`;
  const minutes = minutesSaved(day, direction);
  return minutes === null
    ? `${shortDay.format(day)}: time saved not measured`
    : `${shortDay.format(day)}: express lanes saved up to ${minutes} min`;
};

function YesterdayRow({ day, onPick }: Pick<DayPanelProps, "day" | "onPick">) {
  return (
    <>
      {/* Always here, so it also says which date yesterday was. */}
      <div className="border-t p-1">
        <Button
          variant="ghost"
          className="h-11 w-full justify-between px-2 md:h-8 pointer-coarse:h-11"
          disabled={isSame(day, YESTERDAY)}
          onClick={() => onPick(YESTERDAY)}
        >
          Yesterday
          <span className="text-muted-foreground font-normal">
            {shortDay.format(YESTERDAY)}
          </span>
        </Button>
      </div>
    </>
  );
}

const DirectionContext = React.createContext("north");

/** A calendar day filled with the colour of its time saved. */
function ColourDay({
  className: _,
  ...props
}: React.ComponentProps<typeof CalendarDayButton>) {
  const direction = React.useContext(DirectionContext);
  const { date } = props.day;
  const minutes = hasData(date) ? minutesSaved(date, direction) : null;
  // The fill already means minutes, so the chosen day is outlined.
  // An outline, because the keyboard's focus is already a ring.
  const fill = !hasData(date)
    ? "bg-transparent!"
    : minutes === null
      ? "border-input! border! border-dashed! bg-transparent! text-muted-foreground!"
      : stepOf(DAY_STEPS, minutes).day;

  return (
    <CalendarDayButton
      {...props}
      title={props["aria-label"]}
      className={`rounded-md! tabular-nums ${fill} ${
        props.modifiers.selected
          ? "font-semibold [outline-offset:1px]! [outline:2px_solid_var(--foreground)]!"
          : "hover:ring-foreground/40 hover:ring-2"
      }`}
    />
  );
}

/** D. The whole month, each day coloured by the time saved, and the key below. */
function DayPanelMonth({ day, direction, onPick }: DayPanelProps) {
  const unmeasured = DAYS.some((d) => minutesSaved(d, direction) === null);
  return (
    <DirectionContext.Provider value={direction}>
      <Calendar
        mode="single"
        required
        selected={day}
        defaultMonth={day}
        today={addDays(YESTERDAY, 1)}
        startMonth={FIRST_DAY}
        endMonth={YESTERDAY}
        disabled={{ before: FIRST_DAY, after: YESTERDAY }}
        onSelect={onPick}
        // A day of another month would look like a day of this one.
        showOutsideDays={false}
        components={{ DayButton: ColourDay }}
        // The cells grow with the panel.
        className="w-full [&_td]:p-0.5 [&_tr]:mt-0.5"
        classNames={{ root: "w-full" }}
        labels={{ labelDayButton: (date) => dayLabel(date, direction) }}
      />
      <div className="text-muted-foreground px-3 pt-1 pb-3 text-xs">
        <p className="flex items-center justify-between gap-2">
          <span className="text-foreground font-medium">Minutes saved</span>
          {unmeasured ? (
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden
                className="border-input h-3 w-3.5 rounded-[2px] border border-dashed"
              />
              Not measured
            </span>
          ) : null}
        </p>
        <ul className="mt-2 grid grid-cols-4 gap-1">
          {DAY_STEPS.map(({ swatch, name }) => (
            <li key={name} className="whitespace-nowrap">
              <span
                aria-hidden
                className={`mb-1 block h-2 rounded-[2px] ${swatch}`}
              />
              {name}
            </li>
          ))}
        </ul>
      </div>
      <YesterdayRow day={day} onPick={onPick} />
    </DirectionContext.Provider>
  );
}
// --- exact time panels ---

function useSaved() {
  const data = React.useContext(TimeDataContext);
  return (time: number) =>
    data?.measured ? Math.max(0, Math.round(data.saved(time))) : null;
}

const SIDE =
  "text-muted-foreground hover:bg-accent hover:text-foreground active:bg-accent focus-visible:ring-ring/50 flex w-12 shrink-0 items-center justify-center outline-none focus-visible:ring-3 focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4.5";

/** A. One box: 5 minutes less, the time to type over, 5 minutes more. */
function TimePanelStepper({ time, onPick, onDone }: TimePanelProps) {
  const saved = useSaved()(time);
  const move = (by: number) => onPick(Math.min(LAST, Math.max(0, time + by)));

  return (
    <div className="p-3">
      <TimeField
        bare
        time={time}
        onPick={onPick}
        onDone={onDone}
        start={
          <button
            type="button"
            aria-label="5 minutes earlier"
            disabled={time === 0}
            onClick={() => move(-STEP)}
            className={SIDE}
          >
            <Minus />
          </button>
        }
        end={
          <button
            type="button"
            aria-label="5 minutes later"
            disabled={time === LAST}
            onClick={() => move(STEP)}
            className={SIDE}
          >
            <Plus />
          </button>
        }
      />
      <p className="text-muted-foreground mt-2.5 text-center text-sm tabular-nums">
        {saved === null ? (
          "Not measured"
        ) : (
          <>
            <span className="text-primary-ink font-semibold">{saved} min</span>{" "}
            saved
          </>
        )}
      </p>
    </div>
  );
}
// --- moment sentence ---

/** One word that can be changed, in the type of a tool's title. 44px tall for a finger. */
const WORD =
  "h-11 gap-0.5 rounded-md border-0 bg-transparent px-2 text-sm font-semibold tracking-tight whitespace-nowrap tabular-nums hover:bg-muted aria-expanded:bg-muted dark:bg-transparent @sm:gap-1 @sm:px-2.5 @sm:text-base @3xl:h-9 pointer-coarse:h-11 [&_svg]:size-3.5! @sm:[&_svg]:size-4! [&_svg]:text-muted-foreground";

/** How a word says it can be changed. */
type SentenceStyle = "arrows" | "underline" | "marker" | "colour";

/** One running sentence: no arrows, and only a space between the words. */
const RUNNING =
  "h-11 gap-0 rounded-sm border-0 bg-transparent! p-0! text-sm font-semibold tracking-tight whitespace-nowrap tabular-nums @sm:text-base @3xl:h-9 pointer-coarse:h-11";
const NO_ARROW = "[&_svg]:hidden!";
const STYLES: Record<Exclude<SentenceStyle, "arrows">, string> = {
  underline:
    "[&>[data-word]]:decoration-primary-ink [&>[data-word]]:underline [&>[data-word]]:decoration-dotted [&>[data-word]]:decoration-2 [&>[data-word]]:underline-offset-[5px] hover:[&>[data-word]]:decoration-solid aria-expanded:[&>[data-word]]:decoration-solid",
  marker:
    "[&>[data-word]]:bg-primary/12 dark:[&>[data-word]]:bg-primary/30 hover:[&>[data-word]]:bg-primary/25 aria-expanded:[&>[data-word]]:bg-primary/25 [&>[data-word]]:rounded-sm [&>[data-word]]:px-1.5 [&>[data-word]]:py-0.5",
  colour:
    "text-primary-ink! hover:[&>[data-word]]:underline aria-expanded:[&>[data-word]]:underline [&>[data-word]]:decoration-2 [&>[data-word]]:underline-offset-[5px]",
};

const DIRECTIONS = [
  { value: "north", label: "Northbound" },
  { value: "south", label: "Southbound" },
];

const NOON = 12 * 60;
const isTouch = () => window.matchMedia("(pointer: coarse)").matches;

/**
 * The time, typed over in the sentence itself. At rest it looks like the other
 * words; the field over it is only seen while it has the focus. A bar over it
 * has less, more, and AM or PM, so nobody has to type.
 */
function TimeWord({
  time,
  className,
  onPick,
}: {
  time: number;
  className: string;
  onPick: (time: number) => void;
}) {
  const id = React.useId();
  const [draft, setDraft] = React.useState<string | null>(null);
  const [wrong, setWrong] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  // On a touch screen the first touch opens the bar, and one more the keyboard,
  // which would cover the bar's own page for nothing.
  const [typing, setTyping] = React.useState(false);
  const field = React.useRef<HTMLInputElement>(null);
  const wasOn = React.useRef(false);
  const refocusing = React.useRef(false);
  const now = timePanelsClock(time).replace("\u00a0", " ");
  const drop = () => {
    setDraft(null);
    setWrong(false);
  };
  // Asked at that moment: selecting a field that was just left opens it again.
  const reselect = () =>
    requestAnimationFrame(() => {
      if (document.activeElement === field.current) field.current?.select();
    });
  // Another time, chosen here or on the timeline, replaces what was typed.
  React.useEffect(() => {
    drop();
    // Selected again, so typing goes on replacing it.
    reselect();
  }, [time]);
  const next = draft === null ? time : readTime(draft, time);
  const from = next ?? time;
  const go = (to: number) => {
    drop();
    onPick(Math.min(LAST, Math.max(0, to)));
    reselect();
  };
  const step = "bg-muted hover:bg-muted/70 size-9 pointer-coarse:size-11";

  return (
    <span
      onFocus={(event) => {
        // Coming back from the bar itself does not open it again.
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(true);
      }}
      onBlur={(event) => {
        if (refocusing.current) return;
        if (event.currentTarget.contains(event.relatedTarget)) return;
        setOpen(false);
        setTyping(false);
      }}
      className={`${className} group/time relative inline-flex items-center focus-within:mx-1.5`}
    >
      {/* Gives the field its width, and is the word itself at rest. */}
      <span
        aria-hidden
        data-word
        className="min-w-[3ch] group-focus-within/time:invisible pointer-coarse:group-focus-within/time:text-base"
      >
        {draft ?? now}
      </span>
      <input
        ref={field}
        aria-label="Time"
        aria-invalid={wrong || undefined}
        aria-describedby={id}
        autoComplete="off"
        enterKeyHint="done"
        readOnly={!typing}
        value={draft ?? now}
        onPointerDown={() => {
          wasOn.current = document.activeElement === field.current;
        }}
        onClick={() => {
          setOpen(true);
          const box = field.current;
          if (!box || typing || !wasOn.current) return;
          // A keyboard only comes up for a field that can be written in at the
          // moment it gets the focus, so it gets it again.
          refocusing.current = true;
          setTyping(true);
          box.readOnly = false;
          box.blur();
          box.focus();
          refocusing.current = false;
        }}
        onFocus={(event) => {
          event.target.select();
          if (!isTouch()) setTyping(true);
        }}
        onChange={(event) => {
          setDraft(event.target.value);
          setWrong(false);
          setOpen(true);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            drop();
            event.currentTarget.blur();
          } else if (event.key === "Enter") {
            if (next === null) {
              setWrong(true);
              // Selected, so the next try replaces it.
              return event.currentTarget.select();
            }
            go(next);
            setOpen(false);
            // On a phone this puts the keyboard away.
            if (isTouch()) event.currentTarget.blur();
          } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            event.preventDefault();
            go(from + (event.key === "ArrowUp" ? STEP : -STEP));
          }
        }}
        onBlur={() => {
          if (refocusing.current) return;
          // Left with something that is not a time, it keeps the one it had.
          if (next !== null && next !== time) onPick(next);
          drop();
        }}
        // 16px on a touch screen, or an iPhone zooms the page in.
        className="focus:bg-card focus:ring-primary-ink aria-invalid:focus:ring-destructive absolute top-1 -left-1 h-[calc(100%-0.5rem)] w-[calc(100%+0.5rem)] cursor-text rounded-md bg-transparent px-1 tracking-tight tabular-nums opacity-0 outline-none focus:opacity-100 focus:ring-2 pointer-coarse:text-base"
      />
      <span id={id} className="sr-only">
        Type a time like 5:10 PM. The up and down keys move it 5 minutes.
      </span>
      <span className="absolute bottom-full left-1/2 z-10 mb-1.5 flex -translate-x-1/2 flex-col items-center gap-1.5 font-normal tracking-normal">
        <span role="status">
          {wrong ? (
            <span className="bg-popover text-destructive-ink ring-foreground/10 block rounded-md px-2.5 py-1.5 text-xs shadow-md ring-1">
              Type a time like 5:10 PM or 17:10.
            </span>
          ) : null}
        </span>
        {open ? (
          <span
            role="group"
            aria-label="Change the time"
            // The field keeps the focus, and with it what is open.
            onMouseDown={(event) => event.preventDefault()}
            onKeyDown={(event) => {
              if (event.key !== "Escape") return;
              setOpen(false);
              field.current?.focus();
            }}
            className="bg-popover ring-foreground/10 flex items-center gap-1 rounded-xl p-1 shadow-lg ring-1"
          >
            <Button
              variant="ghost"
              size="icon"
              className={step}
              aria-label="5 minutes earlier"
              onClick={() => go(from - STEP)}
            >
              <Minus />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={step}
              aria-label="5 minutes later"
              onClick={() => go(from + STEP)}
            >
              <Plus />
            </Button>
            <span aria-hidden className="bg-border mx-1 h-6 w-px" />
            <span
              role="group"
              aria-label="Half of the day"
              className="bg-muted flex h-9 rounded-lg p-0.5 pointer-coarse:h-11"
            >
              {(["AM", "PM"] as const).map((half) => {
                const on = (half === "PM") === from >= NOON;
                return (
                  <button
                    key={half}
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      go((from % NOON) + (half === "PM" ? NOON : 0))
                    }
                    className={`focus-visible:ring-ring/50 w-11 rounded-md text-sm outline-none focus-visible:ring-3 ${on ? "bg-card dark:bg-input text-foreground font-semibold shadow-sm" : "text-muted-foreground hover:text-foreground font-medium"}`}
                  >
                    {half}
                  </button>
                );
              })}
            </span>
          </span>
        ) : null}
      </span>
    </span>
  );
}

function MomentSentence({
  look = "arrows",
  subject,
  short = false,
  onDayChange,
  onTimeChange,
  onDirectionChange,
}: {
  look?: SentenceStyle;
  /** What the timeline draws. It starts the running sentence. */
  subject?: string;
  /** "Yesterday at 5:50 PM, north": one line on a phone, with room beside it. */
  short?: boolean;
  onDayChange: (day: Date) => void;
  onTimeChange: (time: number) => void;
  onDirectionChange: (direction: Direction) => void;
}) {
  const { day, time, direction } = useView();
  const [open, setOpen] = React.useState<"day" | "time" | null>(null);
  const yesterday = isSame(day, YESTERDAY);
  const date = shortDay.format(day);
  const running = look !== "arrows";
  const plain = running ? `${RUNNING} ${STYLES[look]}` : WORD;
  const word = running ? `${plain} ${NO_ARROW}` : WORD;

  return (
    // Pulled out by the padding of the first word, so its text is on the edge.
    <div
      role="group"
      aria-label="Day, time and direction"
      className={`flex max-w-full items-center ${short ? "shrink-0" : "flex-wrap"} ${running ? "text-sm tracking-tight whitespace-pre @sm:text-base" : "-ml-2 @sm:-ml-2.5"}`}
    >
      {running && subject ? (
        <span>
          {subject} {yesterday ? "" : "on "}
        </span>
      ) : null}
      <Popover
        open={open === "day"}
        onOpenChange={(next) => setOpen(next ? "day" : null)}
      >
        <PopoverTrigger
          render={
            <Button
              variant="ghost"
              className={word}
              aria-label={`Day: ${yesterday ? "Yesterday, " : ""}${date}`}
            />
          }
        >
          <span data-word>
            {!yesterday ? date : running && subject ? "yesterday" : "Yesterday"}
          </span>
          <ChevronDown />
        </PopoverTrigger>
        <PopoverContent
          align="start"
          side="top"
          className="w-72 gap-0 p-0 pointer-coarse:w-80"
        >
          <DayPanelMonth
            day={day}
            direction={direction}
            onPick={(next) => {
              onDayChange(next);
              setOpen(null);
            }}
          />
        </PopoverContent>
      </Popover>
      {running ? (
        <span>{" at "}</span>
      ) : (
        // The narrowest phones need the room more than the word.
        <span className="text-muted-foreground mx-0.5 hidden @md:inline">
          at
        </span>
      )}
      {running ? (
        <TimeWord time={time} className={plain} onPick={onTimeChange} />
      ) : (
        <Popover
          open={open === "time"}
          onOpenChange={(next) => setOpen(next ? "time" : null)}
        >
          <PopoverTrigger
            render={
              <Button
                variant="ghost"
                className={word}
                aria-label={`Time: ${timePanelsClock(time)}`}
              />
            }
          >
            <span data-word>{timePanelsClock(time)}</span>
            <ChevronDown />
          </PopoverTrigger>
          <PopoverContent align="center" side="top" className="w-60 gap-0 p-0">
            <TimePanelStepper
              time={time}
              onPick={onTimeChange}
              onDone={() => setOpen(null)}
            />
          </PopoverContent>
        </Popover>
      )}
      {/* A word between the two, so each reads as its own choice. */}
      {running ? <span>{short ? ", " : " going "}</span> : null}
      <Select
        value={direction}
        onValueChange={(next) => next && onDirectionChange(next as Direction)}
        items={DIRECTIONS}
      >
        <SelectTrigger aria-label="Direction" className={`${word} lowercase`}>
          <span data-word>
            <SelectValue>
              {(value: Direction) => (running ? value : `${value}bound`)}
            </SelectValue>
          </span>
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false} side="top">
          {DIRECTIONS.map(({ value, label }) => (
            <SelectItem
              key={value}
              value={value}
              className="py-1.5 pl-2.5 pointer-coarse:min-h-11"
            >
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
// --- timeline ---

const SLOT_LIST = Array.from({ length: SLOTS }, (_, i) => i);

/** The part of the day in sight, in minutes after midnight. */
type Zoom = { from: number; to: number };
const WHOLE_DAY: Zoom = { from: 0, to: LAST };
/** The closest it goes: one hour. */
const CLOSEST = 60;
/** From here in, the time goes minute by minute and the details show. */
const CLOSE = 6 * 60;
const isWhole = ({ from, to }: Zoom) => to - from >= LAST;
const isClose = ({ from, to }: Zoom) => to - from <= CLOSE;
const timelineStepOf = (zoom: Zoom) => (isClose(zoom) ? 1 : STEP);

/** That many minutes from there, moved back inside the day. */
function zoomOf(from: number, span: number): Zoom {
  const wide = Math.min(LAST, Math.max(CLOSEST, span));
  const start = Math.min(LAST - wide, Math.max(0, from));
  return { from: start, to: start + wide };
}
/** Closer or wider, with the time under the pointer staying under it. */
function zoomBy(zoom: Zoom, factor: number, share: number) {
  const span = zoom.to - zoom.from;
  const wide = Math.min(LAST, Math.max(CLOSEST, span * factor));
  return zoomOf(zoom.from + share * (span - wide), wide);
}
/** Moved just enough to have a time in sight, a little in from the edge. */
function zoomShowing(zoom: Zoom, time: number) {
  const span = zoom.to - zoom.from;
  const edge = span * 0.05;
  if (time < zoom.from - span || time > zoom.to + span)
    return zoomOf(time - span / 2, span);
  if (time < zoom.from + edge) return zoomOf(time - edge, span);
  if (time > zoom.to - edge) return zoomOf(time + edge - span, span);
  return zoom;
}

const ZoomContext = React.createContext(WHOLE_DAY);
/** Across the timeline, in percent, for minutes after midnight. */
function useX() {
  const { from, to } = React.useContext(ZoomContext);
  return (time: number) => ((time - from) / (to - from)) * 100;
}
type TIMELINE_X = ReturnType<typeof useX>;

/**
 * Scroll over the timeline to go closer, sideways to move along the day. Two
 * fingers do both on a touch screen.
 */
function useZoomGestures(
  ref: React.RefObject<HTMLElement | null>,
  onZoom?: (change: (zoom: Zoom) => Zoom) => void,
) {
  const pinching = React.useRef(false);
  React.useEffect(() => {
    const box = ref.current;
    if (!box || !onZoom) return;
    const shareAt = (clientX: number) => {
      const { left, width } = box.getBoundingClientRect();
      return Math.min(1, Math.max(0, (clientX - left) / width));
    };
    const onWheel = (event: WheelEvent) => {
      // On a narrow page the scroll moves the page, as it does over the map.
      if (window.innerWidth < 768 && !event.ctrlKey) return;
      event.preventDefault();
      const unit = event.deltaMode ? 16 : 1;
      const { deltaX, deltaY, ctrlKey, clientX } = event;
      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        const share = (deltaX * unit) / box.clientWidth;
        onZoom((zoom) => {
          const span = zoom.to - zoom.from;
          return zoomOf(zoom.from + share * span, span);
        });
        return;
      }
      // A pinch on a trackpad arrives as a scroll in much smaller steps.
      const factor = Math.exp(deltaY * unit * (ctrlKey ? 0.01 : 0.0025));
      const share = shareAt(clientX);
      onZoom((zoom) => zoomBy(zoom, factor, share));
    };
    let last: { apart: number; middle: number } | null = null;
    const read = ({ touches: [a, b] }: TouchEvent) => ({
      apart: Math.max(
        20,
        Math.hypot(a!.clientX - b!.clientX, a!.clientY - b!.clientY),
      ),
      middle: (a!.clientX + b!.clientX) / 2,
    });
    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 2) return;
      event.preventDefault();
      pinching.current = true;
      last = read(event);
    };
    const onTouchMove = (event: TouchEvent) => {
      if (!last || event.touches.length !== 2) return;
      event.preventDefault();
      const now = read(event);
      const factor = last.apart / now.apart;
      const moved = (now.middle - last.middle) / box.clientWidth;
      const share = shareAt(now.middle);
      last = now;
      onZoom((zoom) => {
        const next = zoomBy(zoom, factor, share);
        const span = next.to - next.from;
        return zoomOf(next.from - moved * span, span);
      });
    };
    const onTouchEnd = (event: TouchEvent) => {
      if (event.touches.length < 2) last = null;
      // The finger that stays down does not take the time with it.
      if (!event.touches.length) pinching.current = false;
    };
    // By hand: React listens to these without being able to stop the page.
    box.addEventListener("wheel", onWheel, { passive: false });
    box.addEventListener("touchstart", onTouchStart, { passive: false });
    box.addEventListener("touchmove", onTouchMove, { passive: false });
    box.addEventListener("touchend", onTouchEnd);
    box.addEventListener("touchcancel", onTouchEnd);
    return () => {
      box.removeEventListener("wheel", onWheel);
      box.removeEventListener("touchstart", onTouchStart);
      box.removeEventListener("touchmove", onTouchMove);
      box.removeEventListener("touchend", onTouchEnd);
      box.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [ref, onZoom]);
  return pinching;
}

/** For each piece of road, south to north: whether the GP lanes were slow. */
const slowAt = (own: DirectionDay, slot: number) =>
  PIECES.map(([from, to]) => {
    const { slow, late } = gpAt(own, from, to, slot);
    return late ? "late" : slow ? "usual" : null;
  });

/** Unbroken runs of the slots that pass, as [first, last]. */
function runsOf(pass: (slot: number) => boolean) {
  const runs: [number, number][] = [];
  for (const slot of SLOT_LIST) {
    if (!pass(slot)) continue;
    const last = runs.at(-1);
    if (last && last[1] === slot - 1) last[1] = slot;
    else runs.push([slot, slot]);
  }
  return runs;
}
const topOf = ([from, to]: [number, number], value: (slot: number) => number) =>
  SLOT_LIST.slice(from, to + 1).reduce((a, b) => (value(b) > value(a) ? b : a));

type Flag = { time: number; label: string };

/** Something the timeline names when it is close: from when to when. */
type Note = {
  from: number;
  to: number;
  name: string;
  when: string;
  /** Over the drawing, where the drawing itself is low. */
  above?: boolean;
  /** Room for a symbol at its start. */
  symbol?: boolean;
};
/** "4:20 to 6:40 PM": AM or PM once when it is the same. */
function fromTo(from: number, to: number) {
  const [start, end] = [timePanelsClock(from), timePanelsClock(to % 1440)];
  return `${start.slice(-2) === end.slice(-2) ? start.slice(0, -3) : start} to ${end}`;
}

/** Everything the timeline draws for one day and direction. */
function dayLine(day: Date, direction: Direction) {
  const data = debriefOf(day)!;
  const own = data[direction];
  const saved = SLOT_LIST.map((s) => Math.max(0, savedAt(own, s * 10)));
  const trip = SLOT_LIST.map((s) => tripTime(own.times.gp, s) / 60);
  const slow = SLOT_LIST.map((s) => slowAt(own, s));
  const quiet = tripTime(own.usual.gp, 12);
  const rush = runsOf((s) => tripTime(own.usual.gp, s) > quiet * 1.2);

  const before = sameDaysOf(day).filter((d) => !isSame(d.day, day));
  const range =
    before.length < 2
      ? null
      : SLOT_LIST.map((s) => {
          const all = before.map((d) =>
            Math.max(0, savedAt(d.data[direction], s * 10)),
          );
          return [Math.min(...all), Math.max(...all)] as const;
        });
  // The same rule as the answer: more than a minute out of the range.
  const beyond = SLOT_LIST.map((s) => {
    if (!range || !data.tripMeasured) return 0;
    const now = Math.round(saved[s]!);
    const [least, most] = range[s]!.map(Math.round) as [number, number];
    return now > most + 1 ? now - most : now < least - 1 ? now - least : 0;
  });
  // Also when only a part of the road was slower than usual.
  const unusual = runsOf((s) => beyond[s] !== 0 || slow[s]!.includes("late"));

  // The worst moment of each slow spell, longest cost first.
  const spells = runsOf((s) => slow[s]!.some(Boolean))
    .map((run) => topOf(run, (s) => trip[s]!))
    .sort((a, b) => trip[b]! - trip[a]!);
  const peaks = [
    topOf([0, 71], (s) => saved[s]!),
    topOf([72, SLOTS - 1], (s) => saved[s]!),
  ].sort((a, b) => saved[b]! - saved[a]!);

  const flags: Record<string, Flag[]> = {
    saved: data.tripMeasured
      ? peaks
          .filter((s) => saved[s]! >= 1)
          .map((s, i) => ({
            time: s * 10,
            label: `${!i ? "Most saved" : s < 72 ? "Morning" : "Afternoon"}: ${Math.round(saved[s]!)} min`,
          }))
      : [],
    where: spells.map((s) => ({
      time: s * 10,
      label: viewOf(day, direction, s * 10).slowPart!.name,
    })),
    why: spells.map((s) => ({
      time: s * 10,
      label: viewOf(day, direction, s * 10).cause,
    })),
    usual: unusual
      .map((run) => topOf(run, (s) => Math.abs(beyond[s]!)))
      .sort((a, b) => Math.abs(beyond[b]!) - Math.abs(beyond[a]!))
      .map((s) => ({
        time: s * 10,
        label: beyond[s]
          ? `${Math.abs(beyond[s]!)} min ${beyond[s]! > 0 ? "more" : "less"} than usual`
          : "Part of the road slower",
      })),
  };
  // The same moments for a close look, with their exact start and end.
  const notes: Record<string, Note[]> = {
    saved: data.tripMeasured
      ? peaks
          .filter((s) => saved[s]! >= 1)
          .map((s, i) => ({
            from: s * 10,
            to: s * 10,
            name: `${!i ? "Most saved" : s < 72 ? "Morning" : "Afternoon"}: ${Math.round(saved[s]!)} min`,
            when: timePanelsClock(s * 10),
          }))
      : [],
    where: runsOf((s) => slow[s]!.some(Boolean)).map((run) => {
      const [from, to] = [run[0] * 10, (run[1] + 1) * 10];
      const worst = topOf(run, (s) => trip[s]!);
      return {
        from,
        to,
        name: viewOf(day, direction, worst * 10).slowPart!.name,
        when: fromTo(from, to),
        // On the half of the road that was not slow. North is at the top.
        above: slow[worst]!.findIndex(Boolean) < 3,
      };
    }),
    why: own.incidents.map((incident) => ({
      from: incident.from,
      to: incident.to,
      name: INCIDENTS[incident.type].label,
      when: timePanelsClock(incident.from),
      symbol: true,
    })),
    usual: unusual.map((run) => {
      const [from, to] = [run[0] * 10, (run[1] + 1) * 10];
      const most = beyond[topOf(run, (s) => Math.abs(beyond[s]!))]!;
      return {
        from,
        to,
        name: most
          ? `${Math.abs(most)} min ${most > 0 ? "more" : "less"}`
          : "Part of the road slower",
        when: fromTo(from, to),
      };
    }),
  };
  // Labels must not touch, and the first is the one to keep. A letter is about
  // 7px, and the narrowest timeline of a wide screen about 570px.
  const wide = ({ label }: Flag) => ((label.length * 7 + 28) / 570) * 1440;
  for (const [id, list] of Object.entries(flags))
    flags[id] = list
      .reduce<Flag[]>(
        (kept, flag) =>
          kept.every(
            (other) =>
              Math.abs(other.time - flag.time) >=
              (wide(other) + wide(flag)) / 2,
          )
            ? [...kept, flag]
            : kept,
        [],
      )
      .slice(0, 3);

  return {
    measured: data.tripMeasured,
    incidents: own.incidents,
    saved,
    trip,
    slow,
    rush,
    range,
    unusual,
    flags,
    notes,
  };
}

/** The start of the sentence over the timeline: what it draws. */
const SUBJECT: Record<string, string> = {
  saved: "Minutes saved",
  where: "Slow GP lanes",
  why: "GP trip time",
  usual: "Minutes saved",
};
/** What a colour means, for the timelines that need it. */
const KEY: Record<string, string | undefined> = {
  where: "Red: slower than usual. Gray: as usual",
  why: "Shaded: usual rush hour",
  usual: "Gray: the usual range",
};

const joined = (
  x: TIMELINE_X,
  values: number[],
  y: (value: number) => number,
) =>
  values.map((v, s) => `${x(s * 10).toFixed(2)},${y(v).toFixed(2)}`).join(" L");

/**
 * The names and minutes of a close look. Each one starts at a dashed line, and
 * stays at the left edge while what it names is still in sight.
 */
function Notes({ notes, inset = 0 }: { notes: Note[]; inset?: number }) {
  const x = useX();
  const ref = React.useRef<HTMLDivElement>(null);
  const [width, setWidth] = React.useState(0);
  React.useEffect(() => {
    const watch = new ResizeObserver(([entry]) =>
      setWidth(entry!.contentRect.width),
    );
    watch.observe(ref.current!);
    return () => watch.disconnect();
  }, []);
  const px = (time: number) => (x(time) / 100) * width;
  const placed = notes
    .filter(({ from, to }) => px(to) >= 0 && px(from) <= width)
    .sort((a, b) => a.from - b.from)
    .map((note) => ({
      ...note,
      start: px(note.from),
      left: Math.max(inset, px(note.from) + (note.symbol ? 14 : 4)),
    }));

  // About 6.6px a letter, and the space at the sides.
  const wide = (text: string) => text.length * 6.6 + 14;
  // How far the labels before it go.
  let taken = inset;

  return (
    <div ref={ref} className="absolute inset-0">
      {placed.map(({ from, name, when, above, symbol, start, ...at }, i) => {
        // Up to the next one, and the minutes are the part that is kept.
        const full = wide(`${name}, ${when}`);
        const end = Math.min(width, placed[i + 1]?.start ?? width) - 2;
        // Too near the right edge, it goes before its line.
        const before = start - (symbol ? 14 : 4) - full;
        const left = end - at.left < full && before >= taken ? before : at.left;
        const room = Math.min(full + 8, end - left);
        taken = left + room;
        return (
          <React.Fragment key={from}>
            {start < 0 ? null : (
              <span
                className="border-foreground/60 absolute inset-y-0 border-l border-dashed"
                style={{ left: start }}
              />
            )}
            {room < wide(when) ? null : (
              <span
                className={`bg-card/85 absolute flex rounded-sm px-1 text-xs leading-4 font-medium whitespace-nowrap ${above ? "top-0.5" : "bottom-1.5"}`}
                style={{ left, maxWidth: room }}
              >
                {room < wide(when) + 40 ? null : (
                  <>
                    <span className="truncate">{name}</span>
                    <span className="mr-1">,</span>
                  </>
                )}
                <span className="shrink-0 tabular-nums">{when}</span>
              </span>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

/** The drawing under the slider, for one question. */
function Drawing({
  question,
  line,
  most,
}: {
  question: string;
  line: ReturnType<typeof dayLine>;
  most: number;
}) {
  const x = useX();
  const close = isClose(React.useContext(ZoomContext));
  if (question === "where")
    return (
      <>
        {/* North at the top, as on the map. */}
        <div className="absolute inset-0 flex flex-col-reverse gap-px py-px">
          {PIECES.map(([from], piece) => (
            <div key={from} className="bg-muted-foreground/12 relative flex-1">
              {(["usual", "late"] as const).map((kind) =>
                runsOf((s) => line.slow[s]![piece] === kind).map(([a, b]) => (
                  <div
                    key={`${kind}-${a}`}
                    className={`${kind === "late" ? "bg-destructive" : "bg-muted-foreground/70"} absolute inset-y-0 rounded-[1px]`}
                    style={{
                      left: `${x(a * 10)}%`,
                      width: `${x((b + 1) * 10) - x(a * 10)}%`,
                    }}
                  />
                )),
              )}
            </div>
          ))}
        </div>
        <span className="text-muted-foreground absolute top-0.5 left-1 text-[11px] leading-4">
          Mooresville
        </span>
        <span className="text-muted-foreground absolute bottom-0.5 left-1 text-[11px] leading-4">
          Charlotte
        </span>
        {/* Past the names of the two ends of the road. */}
        {close ? <Notes notes={line.notes.where!} inset={76} /> : null}
      </>
    );

  if (question === "why") {
    const low = Math.min(...line.trip) * 0.85;
    const high = Math.max(...line.trip, 45) * 1.05;
    const y = (m: number) => 100 - ((m - low) / (high - low)) * 100;
    return (
      <>
        {line.rush.map(([a, b]) => (
          <div
            key={a}
            className="bg-muted-foreground/15 absolute inset-y-0"
            style={{
              left: `${x(a * 10)}%`,
              width: `${x((b + 1) * 10) - x(a * 10)}%`,
            }}
          />
        ))}
        <Curve>
          <path
            d={`M${joined(x, line.trip, y)}`}
            className="stroke-foreground/70 fill-none"
          />
        </Curve>
        {close ? (
          <Measured values={line.trip} y={y} className="bg-foreground" />
        ) : null}
        {close ? <Notes notes={line.notes.why!} /> : null}
        {line.incidents.map((incident, i) => {
          const { icon: Icon, label } = INCIDENTS[incident.type];
          const start = x(incident.from);
          return (
            <React.Fragment key={i}>
              {close ? (
                <>
                  {/* From the first report to the last one. */}
                  <span
                    className="bg-foreground/50 absolute bottom-0 h-1"
                    style={{
                      left: `${start}%`,
                      width: `${x(incident.to) - start}%`,
                    }}
                  />
                </>
              ) : null}
              <span
                title={`${label}, ${timePanelsClock(incident.from)}`}
                className="bg-card text-foreground ring-foreground/40 absolute bottom-1 flex size-5 -translate-x-1/2 items-center justify-center rounded-full ring-1"
                style={{ left: `${x(incident.from)}%` }}
              >
                <Icon className="size-3" />
              </span>
            </React.Fragment>
          );
        })}
      </>
    );
  }

  const y = (m: number) => 100 - (m / most) * 94;
  // On the side of the line that has room.
  const free = (note: Note) => ({
    ...note,
    above: y(line.saved[Math.floor(note.from / 10)]!) > 60,
  });
  if (!line.measured)
    return (
      <p className="text-muted-foreground absolute inset-0 grid place-items-center text-xs">
        The whole trip was not measured on this day.
      </p>
    );
  if (question === "usual")
    return (
      <>
        {line.unusual.map(([a, b]) => (
          <div
            key={a}
            className="bg-primary/15 absolute inset-y-0"
            style={{
              left: `${x(a * 10)}%`,
              width: `${x((b + 1) * 10) - x(a * 10)}%`,
            }}
          />
        ))}
        <Curve>
          {line.range ? (
            <path
              d={`M${joined(
                x,
                line.range.map((r) => r[1]),
                y,
              )} L${line.range
                .map((r, s) => `${x(s * 10).toFixed(2)},${y(r[0]).toFixed(2)}`)
                .reverse()
                .join(" L")} Z`}
              className="fill-muted-foreground/40"
            />
          ) : null}
          <path
            d={`M${joined(x, line.saved, y)}`}
            className="stroke-primary fill-none"
          />
        </Curve>
        {close ? (
          <>
            <Measured values={line.saved} y={y} className="bg-primary" />
            <Notes notes={line.notes.usual!.map(free)} />
          </>
        ) : null}
      </>
    );
  return (
    <>
      <Curve>
        <path
          d={`M${x(0)},100 L${joined(x, line.saved, y)} L${x(LAST)},100 Z`}
          className="fill-primary/20"
        />
        <path
          d={`M${joined(x, line.saved, y)}`}
          className="stroke-primary fill-none"
        />
      </Curve>
      {close ? (
        <>
          <Measured values={line.saved} y={y} className="bg-primary" />
          <Notes notes={line.notes.saved!.map(free)} />
        </>
      ) : null}
    </>
  );
}

/** A dot at each measurement: between two of them the line is only drawn. */
function Measured({
  values,
  y,
  className,
}: {
  values: number[];
  y: (value: number) => number;
  className: string;
}) {
  const x = useX();
  return values.map((value, slot) => {
    const left = x(slot * 10);
    return left < -2 || left > 102 ? null : (
      <span
        key={slot}
        className={`absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${className}`}
        style={{ left: `${left}%`, top: `${y(value)}%` }}
      />
    );
  });
}

function Curve({ children }: { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="absolute inset-0 size-full [&_path]:[stroke-width:2] [&_path]:[vector-effect:non-scaling-stroke]"
    >
      {children}
    </svg>
  );
}

/** A slider over a drawing: a click lands where the pointer is. */
function TimelineSlider(props: React.ComponentProps<"input">) {
  return (
    <input
      type="range"
      {...props}
      className="absolute inset-0 size-full cursor-ew-resize touch-pan-y appearance-none opacity-0 [&::-moz-range-thumb]:w-px [&::-webkit-slider-thumb]:h-24 [&::-webkit-slider-thumb]:w-px [&::-webkit-slider-thumb]:appearance-none"
    />
  );
}

/** At its place on a timeline, but never out of its ends. */
const at = (percent: number): React.CSSProperties => ({
  left: `${percent}%`,
  transform: `translateX(-${percent}%)`,
});

const PILL =
  "absolute top-0.5 rounded-full px-2 text-xs leading-5 font-semibold whitespace-nowrap tabular-nums";
const TRACK =
  "has-[:focus-visible]:ring-ring/50 relative rounded-sm border-b has-[:focus-visible]:ring-3";
const PLAYHEAD = "ring-card absolute inset-y-0 w-0.5 -translate-x-1/2 ring-1";

/** The mark at the chosen time: its line, and the pill with the hour. Red is left out: it means slower than usual. */
type PlayheadColour = "black" | "blue" | "outline" | "soft" | "gray";

const PLAYHEADS: Record<PlayheadColour, { line: string; pill: string }> = {
  black: { line: "bg-foreground", pill: "bg-foreground text-background" },
  blue: { line: "bg-primary", pill: "bg-primary text-primary-foreground" },
  outline: {
    line: "bg-primary",
    pill: "bg-card text-primary-ink ring-primary ring-1 ring-inset",
  },
  soft: {
    line: "bg-primary/60",
    pill: "bg-primary/15 dark:bg-primary/35 text-primary-ink dark:text-foreground",
  },
  gray: {
    line: "bg-muted-foreground",
    pill: "bg-muted-foreground text-background",
  },
};

/**
 * The day in five periods, with no gap between them. The limits are the same
 * every day, so one day compares with another. They are a proposal: the peaks
 * are the hours `momentsOf` already looks in.
 */
const PERIODS = [
  { name: "Night", from: 0, to: 6, at: 3, hours: "12 to 6 AM" },
  {
    name: "Morning peak",
    from: 6,
    to: 10,
    at: null,
    hours: "6 to 10 AM",
  },
  {
    name: "Midday",
    from: 10,
    to: 15,
    at: 12,
    hours: "10 AM to 3 PM",
  },
  {
    name: "Evening peak",
    from: 15,
    to: 20,
    at: null,
    hours: "3 to 8 PM",
  },
  {
    name: "Late evening",
    from: 20,
    to: 24,
    at: 21,
    hours: "8 PM to 12 AM",
  },
];

const periodAt = (time: number) =>
  PERIODS.find(({ to }) => time < to * 60) ?? PERIODS[PERIODS.length - 1]!;

const PERIOD_ITEMS = PERIODS.map(({ name }) => ({ value: name, label: name }));

const ITEM = "py-1.5 pl-2.5 pointer-coarse:min-h-11";
const ITEM_TIME = "text-muted-foreground text-xs leading-5 tabular-nums";

/**
 * Goes to a moment worth a look for the question, or to a part of the day. It
 * always names the part the time is in, so it follows the slider too. A peak
 * goes to its widest gap, and the others to one fixed hour.
 */
function PeriodSelect({
  question,
  className = "w-36",
  onTimeChange,
}: {
  question: string;
  className?: string;
  onTimeChange: (time: number) => void;
}) {
  const { day, direction, own, time } = useView();
  const moments = React.useMemo(
    () => dayLine(day, direction).flags[question] ?? [],
    [day, direction, question],
  );

  return (
    <Select
      value={periodAt(time).name}
      onValueChange={(next) => {
        const moment = moments.find((m) => String(m.time) === next);
        if (moment) return onTimeChange(moment.time);
        const period = PERIODS.find(({ name }) => name === next);
        if (!period) return;
        onTimeChange(
          period.at === null
            ? bestTime(own, period.from, period.to)
            : period.at * 60,
        );
      }}
      items={PERIOD_ITEMS}
    >
      <SelectTrigger
        aria-label="Part of the day"
        className={`${className} pointer-coarse:h-11!`}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent
        alignItemWithTrigger={false}
        side="top"
        align="end"
        className="w-72"
      >
        {moments.length ? (
          <SelectGroup>
            <SelectLabel className="pl-2.5">Key moments</SelectLabel>
            {moments.map((moment) => (
              <SelectItem
                key={moment.time}
                value={String(moment.time)}
                className={ITEM}
              >
                <span className="min-w-0 flex-1 truncate">{moment.label}</span>
                <span className={ITEM_TIME}>
                  {timePanelsClock(moment.time)}
                </span>
              </SelectItem>
            ))}
          </SelectGroup>
        ) : null}
        <SelectGroup>
          <SelectLabel className="pl-2.5">Parts of the day</SelectLabel>
          {PERIODS.map(({ name, hours }) => (
            <SelectItem key={name} value={name} className={ITEM}>
              <span className="flex-1">{name}</span>
              <span className={ITEM_TIME}>{hours}</span>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

/** How the chosen part of the day shows on the line. */
type IntervalStyle = "thread" | "spotlight" | "band" | "range";

const THREAD =
  "h-2 flex-1 border-current bg-[linear-gradient(currentColor,currentColor)] bg-[length:100%_1px] bg-center bg-no-repeat";
/** The mark glides from one part to the next. */
const GLIDE =
  "transition-[left,width] duration-300 ease-out motion-reduce:transition-none";

/** Where the part of the day the time is in starts and ends, in percent. */
function usePeriod() {
  const { time } = useView();
  const { name, from, to } = periodAt(time);
  const x = useX();
  const inside = (percent: number) => Math.min(100, Math.max(0, percent));
  return {
    name,
    from,
    to,
    start: inside(x(from * 60)),
    end: inside(x(to * 60)),
    // It glides to another part, but keeps up with the zoom.
    glide: isWhole(React.useContext(ZoomContext)) ? GLIDE : "",
  };
}

/** The row over the chart: the name of the part, and what marks its width. */
function PeriodName({ look }: { look: IntervalStyle }) {
  const { name, start, end, glide } = usePeriod();
  const place = { left: `${start}%`, width: `${end - start}%` };

  return (
    <>
      {look === "band" ? (
        <div
          aria-hidden
          style={place}
          className={`bg-primary/10 dark:bg-primary/25 absolute inset-y-0 rounded-t-md ${glide}`}
        />
      ) : null}
      <div aria-hidden className="relative h-5">
        <div
          style={place}
          className={`text-primary-ink absolute inset-y-0 flex items-center justify-center text-xs font-medium whitespace-nowrap @3xl:gap-2 ${glide}`}
        >
          {look === "thread" ? <span className={`${THREAD} border-l`} /> : null}
          {/* On a phone the thread and the band are too narrow for the name. */}
          <span
            className={
              look === "thread" || look === "band" ? "hidden @3xl:inline" : ""
            }
          >
            {end - start < 12 ? null : name}
          </span>
          {look === "thread" ? <span className={`${THREAD} border-r`} /> : null}
        </div>
      </div>
    </>
  );
}

/** What the part of the day does to the chart itself. */
function PeriodOnChart({ look }: { look: IntervalStyle }) {
  const { start, end } = usePeriod();
  if (look === "spotlight")
    return (
      <>
        {/* The rest of the day steps back. */}
        <div
          className="bg-card/75 absolute inset-y-0 left-0 transition-[width] duration-300 ease-out motion-reduce:transition-none"
          style={{ width: `${start}%` }}
        />
        <div
          className="bg-card/75 absolute inset-y-0 right-0 transition-[width] duration-300 ease-out motion-reduce:transition-none"
          style={{ width: `${100 - end}%` }}
        />
      </>
    );
  return null;
}

/** The hours of the chosen day, drawn for the question. */
function Hours(props: React.ComponentProps<typeof HoursInZoom>) {
  return (
    <ZoomContext.Provider value={props.zoom ?? WHOLE_DAY}>
      <HoursInZoom {...props} />
    </ZoomContext.Provider>
  );
}

/** Minutes between two hours written under the timeline. */
const TICKS = [5, 10, 15, 30, 60, 120, 180];

function HoursInZoom({
  question,
  height = "h-16",
  period,
  playhead = "black",
  zoom = WHOLE_DAY,
  onZoom,
  onTimeChange,
}: {
  zoom?: Zoom;
  /** Leave out for a timeline that always shows the whole day. */
  onZoom?: (change: (zoom: Zoom) => Zoom) => void;
  /** Show the part of the day the time is in, as a thread over the chart, in
   *  place of the labels. */
  period?: IntervalStyle;
  playhead?: PlayheadColour;
  question: string;
  height?: string;
  onTimeChange: (time: number) => void;
}) {
  const { day, direction, time, trips, measured } = useView();
  const line = React.useMemo(() => dayLine(day, direction), [day, direction]);
  // One scale for every day, so a quiet day looks quiet.
  const most = React.useMemo(
    () => Math.max(1, ...DAYS.map((d) => minutesSaved(d, direction) ?? 0)),
    [direction],
  );
  const flags = line.flags[question] ?? [];
  const chosen = usePeriod();
  // The range names its own two ends, in place of the hours beside them.
  const ends = period === "range" ? [chosen.from, chosen.to] : [];
  const x = useX();
  const box = React.useRef<HTMLDivElement>(null);
  const pinching = useZoomGestures(box, onZoom);
  const span = zoom.to - zoom.from;
  const whole = isWhole(zoom);
  const step = timelineStepOf(zoom);
  const tick = TICKS.find((minutes) => span / minutes <= 9) ?? 180;
  const ticks = Array.from(
    { length: Math.ceil(1440 / tick) },
    (_, i) => i * tick,
  ).filter((at) => whole || (x(at) > 4 && x(at) < 96) || (!at && x(at) >= 0));
  // Room the chosen time's own label needs, in minutes.
  const room = span * (tick < 60 ? 0.085 : 0.056);
  const seen = time >= zoom.from && time <= zoom.to;
  const move = (next: number) =>
    onTimeChange(Math.min(LAST, Math.max(0, next)));

  return (
    <div ref={box} className="min-w-0">
      {period ? null : (
        <div className="relative h-7 pointer-coarse:h-9">
          {flags.map(({ time: moment, label }, i) => (
            <button
              key={moment}
              type="button"
              aria-pressed={moment === time}
              aria-label={`${label}, ${timePanelsClock(moment)}`}
              onClick={() => onTimeChange(moment)}
              style={at(x(moment))}
              // A phone has room for one.
              className={`focus-visible:ring-ring/50 absolute top-0 h-6 max-w-64 items-center rounded-full px-2.5 text-xs font-medium whitespace-nowrap ring-1 outline-none after:absolute after:-inset-x-1 after:-inset-y-1.5 focus-visible:ring-3 pointer-coarse:h-8 ${i ? "hidden @3xl:flex" : "flex"} ${moment === time ? "bg-primary text-primary-foreground ring-primary" : "bg-card hover:bg-muted ring-foreground/20"}`}
            >
              <span className="truncate">{label}</span>
            </button>
          ))}
          {flags.length ? null : (
            <span className="text-muted-foreground text-xs leading-6">
              {question === "usual"
                ? "Nothing out of the ordinary"
                : question === "saved"
                  ? "No time saved to point at"
                  : "The GP lanes were never slow"}
            </span>
          )}
        </div>
      )}
      <div className={period ? "relative mt-2" : undefined}>
        {period ? <PeriodName look={period} /> : null}
        <div className={`${TRACK} ${height}`}>
          <div aria-hidden className="absolute inset-0 overflow-hidden">
            <Drawing question={question} line={line} most={most} />
            {period ? <PeriodOnChart look={period} /> : null}
          </div>
          {period === "range" ? (
            // On the axis itself, like the chosen part of a range slider.
            <div
              aria-hidden
              className={`bg-primary absolute -bottom-0.5 h-1 rounded-full ${chosen.glide}`}
              style={{
                left: `${chosen.start}%`,
                width: `${chosen.end - chosen.start}%`,
              }}
            />
          ) : null}
          {seen ? (
            <div
              aria-hidden
              className={`${PLAYHEAD} ${PLAYHEADS[playhead].line}`}
              style={{ left: `${x(time)}%` }}
            />
          ) : null}
          <TimelineSlider
            aria-label="Time"
            aria-valuetext={`${timePanelsClock(time)}. ${measured ? `${Math.max(0, trips.saved)} minutes saved` : "Not measured"}`}
            min={zoom.from}
            max={zoom.to}
            step="any"
            value={time}
            onChange={(event) => {
              if (pinching.current) return;
              move(Math.round(Number(event.target.value) / step) * step);
            }}
            // By hand, so the keys also go past the part in sight.
            onKeyDown={(event) => {
              const closer = { "+": 0.5, "=": 0.5, "-": 2 }[event.key];
              if (closer && onZoom && !event.metaKey && !event.ctrlKey) {
                event.preventDefault();
                const share = Math.min(1, Math.max(0, x(time) / 100));
                onZoom((was) => zoomBy(was, closer, share));
                return;
              }
              const next = {
                ArrowRight: time + step,
                ArrowUp: time + step,
                ArrowLeft: time - step,
                ArrowDown: time - step,
                PageUp: time + 60,
                PageDown: time - 60,
                Home: 0,
                End: LAST,
              }[event.key];
              if (next === undefined) return;
              event.preventDefault();
              move(next);
            }}
          />
        </div>
      </div>
      <div
        aria-hidden
        className="text-muted-foreground relative h-6 text-xs leading-6"
      >
        {ends
          .filter((hour) => hour < 24 && Math.abs(hour * 60 - time) > 80)
          .map((hour) => (
            <span
              key={`end-${hour}`}
              className={`text-foreground absolute font-semibold ${hour ? "-translate-x-1/2" : ""} ${Math.abs(hour * 60 - time) < 280 ? "hidden @3xl:block" : ""}`}
              style={{ left: `${x(hour * 60)}%` }}
            >
              {hour % 12 || 12} {hour < 12 ? "AM" : "PM"}
            </span>
          ))}
        {ticks
          .filter((at) => ends.every((end) => Math.abs(end * 60 - at) > 60))
          // The time's own label takes the place of the hour under it.
          .filter((at) => !seen || Math.abs(at - time) > room)
          .map((at) => (
            <span
              key={at}
              className={`absolute whitespace-nowrap tabular-nums ${at ? "-translate-x-1/2" : ""} ${at % (tick * 2) || (seen && Math.abs(at - time) < span * 0.195) ? "hidden @3xl:block" : ""}`}
              style={{ left: `${x(at)}%` }}
            >
              {tick < 60
                ? timePanelsClock(at)
                : `${(at / 60) % 12 || 12} ${at < 720 ? "AM" : "PM"}`}
            </span>
          ))}
        {seen ? (
          <span
            className={`${PILL} ${PLAYHEADS[playhead].pill}`}
            style={at(x(time))}
          >
            {timePanelsClock(time)}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function Timeline({
  tray = false,
  sentence = "underline",
  interval = "band",
  playhead = "blue",
  question,
  onDayChange,
  onTimeChange,
  onDirectionChange,
}: {
  /** In the tray of a phone: one row over the line, and no card of its own. */
  tray?: boolean;
  /** How the words of the floating card's sentence look. */
  sentence?: SentenceStyle;
  /** How the floating card shows the part of the day on its line. */
  interval?: IntervalStyle;
  /** The colour of the mark at the chosen time. */
  playhead?: PlayheadColour;
  question: string;
  onDayChange: (day: Date) => void;
  onTimeChange: (time: number) => void;
  onDirectionChange: (direction: Direction) => void;
}) {
  const { time } = useView();
  const [zoom, setZoom] = React.useState(WHOLE_DAY);
  // A time chosen anywhere on the page comes into sight.
  React.useEffect(() => setZoom((was) => zoomShowing(was, time)), [time]);

  const hours = (
    <Hours
      period={interval}
      playhead={playhead}
      question={question}
      height="h-12"
      zoom={zoom}
      onZoom={setZoom}
      onTimeChange={onTimeChange}
    />
  );

  if (tray)
    return (
      <section aria-label="Timeline" className="px-4 pb-1.5">
        {/* What the line draws, beside the handle of the tray. */}
        <p className="text-muted-foreground pointer-events-none absolute top-2 left-4 text-xs">
          {SUBJECT[question]}
        </p>
        <div className="mb-1 flex items-center gap-2">
          <MomentSentence
            short
            look={sentence}
            onDayChange={onDayChange}
            onTimeChange={onTimeChange}
            onDirectionChange={onDirectionChange}
          />
          <PeriodSelect
            question={question}
            onTimeChange={onTimeChange}
            className="ml-auto h-11! w-auto min-w-0 gap-1 px-2.5 *:data-[slot=select-value]:block *:data-[slot=select-value]:truncate"
          />
          {isWhole(zoom) ? null : (
            <Button
              variant="outline"
              size="icon"
              className="size-11 shrink-0"
              aria-label="Reset zoom"
              onClick={() => setZoom(WHOLE_DAY)}
            >
              <RotateCcw />
            </Button>
          )}
        </div>
        {hours}
      </section>
    );

  return (
    <section
      aria-label="Timeline"
      className="bg-card border-t px-4 pt-3 pb-1.5 @3xl:rounded-xl @3xl:border @3xl:shadow-md"
    >
      {/* What is chosen on top, then the day from one end to the other. */}
      <div className="mb-1 flex flex-wrap items-center gap-x-4 gap-y-1">
        <MomentSentence
          look={sentence}
          subject={SUBJECT[question]}
          onDayChange={onDayChange}
          onTimeChange={onTimeChange}
          onDirectionChange={onDirectionChange}
        />
        <p
          className={`text-muted-foreground ml-auto hidden text-xs ${isWhole(zoom) ? "@3xl:block" : "@7xl:block"}`}
        >
          {KEY[question]}
        </p>
        <div
          className={`flex items-center gap-2 ${isWhole(zoom) ? "" : "@3xl:ml-auto @7xl:ml-0"}`}
        >
          {/* Only when there is a zoom to undo. */}
          {isWhole(zoom) ? null : (
            <Button
              variant="outline"
              className="h-9 pointer-coarse:h-11"
              onClick={() => setZoom(WHOLE_DAY)}
            >
              <RotateCcw />
              Reset zoom
            </Button>
          )}
          <PeriodSelect question={question} onTimeChange={onTimeChange} />
        </div>
      </div>
      {hours}
    </section>
  );
}
// --- map panels ---

const CARD = "bg-card ring-foreground/10 rounded-xl p-4 ring-1 @3xl:shadow-md";

/**
 * What is open: the whole trip, rush hour, a part of the road or a slow part by
 * its southern exit, or an incident by its id.
 */
type MapPanelsPick =
  "trip" | "rush" | `part:${number}` | `slow:${number}` | (string & {});

const exitOf = (pick: MapPanelsPick, kind: "part" | "slow") =>
  pick.startsWith(`${kind}:`) ? Number(pick.slice(5)) : null;

/** The part of the road a pick is about, or null when it is about none. */
function rangeOf(view: View, pick: MapPanelsPick | null) {
  if (!pick) return null;
  const part = exitOf(pick, "part");
  if (part !== null) return view.pieces.find((p) => p.from === part) ?? null;
  const slow = exitOf(pick, "slow");
  return slow === null ? null : slowRunAt(view, slow);
}

/** Whether a question still has a pick to show, at another moment. */
function isThere(view: View, question: string, pick: MapPanelsPick) {
  if (pick === "trip") return question === "saved" && view.measured;
  if (pick === "rush") return question === "why" && view.wasSlow && view.rush;
  if (exitOf(pick, "part") !== null)
    return question === "usual" || (question === "saved" && view.measured);
  if (exitOf(pick, "slow") !== null)
    return question === "where" && rangeOf(view, pick) !== null;
  return (
    question === "why" &&
    view.reports.some(({ incident }) => incident.id === pick)
  );
}

type Facts = {
  Icon: LucideIcon;
  title: string;
  note: string;
  /** Name and value. The last one is what they add up to. */
  rows: [string, string][];
};

const miles = (from: number, to: number) => `${to - from} miles of the road`;

/** What was reported between two exits and still going on. */
const reportedIn = (view: View, from: number, to: number) =>
  view.reports
    .filter(({ incident }) => {
      const { bottom, top } = STRETCHES[incident.stretch]!;
      return bottom.exit >= from && top.exit <= to;
    })
    .map(({ incident }): [string, string] => [
      "Reported here",
      `${INCIDENTS[incident.type].label}, ${timePanelsClock(incident.from)}`,
    ]);

const ofAll = (view: View, saved: number) =>
  view.measured
    ? `${saved} of ${Math.max(view.trips.saved, saved)} min`
    : `${saved} min`;

function tripFacts(view: View): Facts {
  const { own, slot, trips, time } = view;
  const usual = Math.round(
    (tripTime(own.usual.gp, slot) - tripTime(own.usual.express, slot)) / 60,
  );
  const best = bestTime(own);
  return {
    Icon: Timer,
    title: "The whole trip",
    note:
      view.direction === "north"
        ? "Charlotte to Mooresville"
        : "Mooresville to Charlotte",
    rows: [
      ["GP lanes", `${trips.gp} min`],
      ["Express lanes", `${trips.express} min`],
      ["Usually saved at this time", `${Math.max(0, usual)} min`],
      [
        "Most saved this day",
        `${Math.round(savedAt(own, best))} min, at ${timePanelsClock(best)}`,
      ],
      [`Saved at ${timePanelsClock(time)}`, `${Math.max(0, trips.saved)} min`],
    ],
  };
}

function partFacts(view: View, exit: number, question: string): Facts {
  const { from, to, name, saved, seconds, mph, over, late } = view.pieces.find(
    (p) => p.from === exit,
  )!;
  // Whole minutes that agree with each other, as for the trip.
  const express = Math.round(seconds.express / 60);
  const gp =
    question === "saved" ? express + saved : Math.round(seconds.gp / 60);
  const trips: [string, string][] = [
    ["GP lanes", `${gp} min, at ${mph.gp} mph`],
    ["Express lanes", `${express} min, at ${mph.express} mph`],
  ];
  return {
    Icon: Milestone,
    title: name,
    note: miles(from, to),
    rows:
      question === "saved"
        ? [
            ...trips,
            ...reportedIn(view, from, to),
            ["Saved here", ofAll(view, saved)],
          ]
        : [
            ["GP lanes now", `${gp} min, at ${mph.gp} mph`],
            ["GP lanes usually", `${gp - over} min`],
            ...reportedIn(view, from, to),
            [
              "Compared with usual",
              over
                ? `${Math.abs(over)} min ${over < 0 ? "faster" : late ? "slower" : "slower, not unusual"}`
                : "The same",
            ],
          ],
  };
}

function slowFacts(view: View, exit: number): Facts {
  const { own, slot } = view;
  const { from, to, name, saved, mph, late, over } = slowRunAt(view, exit)!;
  const at = (rows: number[][], s: number) =>
    speed(to - from, secondsOver(rows, from, to, s));
  // The slots in a row, around this one: with a part of it slower than usual,
  // or, for a jam that comes every day, with the whole of it slow.
  const isSlow = (s: number) =>
    late
      ? PIECES.some(([a, b]) => a >= from && b <= to && gpAt(own, a, b, s).late)
      : at(own.times.gp, s) < SLOW_MPH;
  let first = slot;
  let last = slot;
  while (first > 0 && isSlow(first - 1)) first--;
  while (last < SLOTS - 1 && isSlow(last + 1)) last++;
  let worst = first;
  for (let s = first; s <= last; s++)
    if (at(own.times.gp, s) < at(own.times.gp, worst)) worst = s;
  return {
    Icon: Gauge,
    title: name,
    note: `GP lanes, ${miles(from, to)}`,
    rows: [
      ["Usual speed at this time", `${at(own.usual.gp, slot)} mph`],
      ["Express lanes", `${at(own.times.express, slot)} mph`],
      [
        late ? "Slower than usual" : `Under ${SLOW_MPH} mph`,
        `${timePanelsClock(first * 10)} to ${timePanelsClock(((last + 1) * 10) % 1440)}`,
      ],
      ["Compared with usual", late ? `${over} min slower` : "The same"],
      [
        "Slowest",
        `${at(own.times.gp, worst)} mph, at ${timePanelsClock(worst * 10)}`,
      ],
      ...reportedIn(view, from, to),
      ["Saved here", ofAll(view, saved)],
      [`GP lanes at ${timePanelsClock(view.time)}`, `${mph} mph`],
    ],
  };
}

function rushFacts(view: View): Facts {
  const rush = rushOf(view);
  return {
    Icon: Clock,
    title: "Rush hour",
    note: "GP lanes, the whole trip",
    rows: [
      [
        "Usual rush hour",
        `${timePanelsClock(rush.from)} to ${timePanelsClock(rush.to % 1440)}`,
      ],
      ["Usually busiest", timePanelsClock(rush.peak)],
      ["Trip on a quiet road", `${rush.quiet} min`],
      ["Rush hour usually adds", `+${rush.added} min`],
      [
        "On top of that, this day",
        `${rush.extra < 0 ? "\u2212" : "+"}${Math.abs(rush.extra)} min`,
      ],
      [`Trip at ${timePanelsClock(view.time)}`, `${rush.trip} min`],
    ],
  };
}

function factsOf(view: View, pick: MapPanelsPick, question: string): Facts {
  const part = exitOf(pick, "part");
  if (part !== null) return partFacts(view, part, question);
  const slow = exitOf(pick, "slow");
  if (slow !== null) return slowFacts(view, slow);
  return pick === "trip" ? tripFacts(view) : rushFacts(view);
}

/** Its own panel for what was clicked on the map. */
function DetailPanel({
  pick,
  question,
  onClose,
}: {
  pick: MapPanelsPick;
  question: string;
  onClose: () => void;
}) {
  const view = useView();
  const ref = React.useRef<HTMLElement>(null);
  // The column it is in may be scrolled.
  React.useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    ref.current?.scrollIntoView({ block: "nearest" });
  }, [pick]);
  const report = view.reports.find(({ incident }) => incident.id === pick);
  const facts = report ? null : factsOf(view, pick, question);

  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-label={facts?.title ?? "Reported incident"}
      onKeyDown={(event) => event.key === "Escape" && onClose()}
      // On a phone it comes first in the tray, over the chart.
      className={`${CARD} relative order-first scroll-my-4 outline-none @3xl:order-none`}
    >
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Close"
        className="absolute top-2.5 right-2.5 pointer-coarse:size-11"
        onClick={onClose}
      >
        <X />
      </Button>
      {report ? (
        <>
          <h3 className="text-muted-foreground mb-3 text-xs">
            Reported incident
          </h3>
          <IncidentFacts
            incident={report.incident}
            period={report.period}
            direction={view.direction}
          />
        </>
      ) : facts ? (
        <>
          <h3 className="flex items-center gap-2 pr-8 text-sm font-medium">
            <facts.Icon aria-hidden className="size-4 shrink-0" />
            {facts.title}
          </h3>
          <p className="text-muted-foreground mt-0.5 pl-6 text-xs">
            {facts.note}
          </p>
          <dl className="mt-3 space-y-1 pl-6 text-xs">
            {facts.rows.map(([name, value], i) => {
              const end = i === facts.rows.length - 1;
              return (
                <div
                  key={`${name} ${value}`}
                  className={`flex justify-between gap-3 ${end ? "mt-2 border-t pt-2 font-medium" : ""}`}
                >
                  <dt className={end ? "" : "text-muted-foreground"}>{name}</dt>
                  <dd className="text-right tabular-nums">{value}</dd>
                </div>
              );
            })}
          </dl>
        </>
      ) : null}
    </section>
  );
}
// --- answer layouts ---

const BLOCK = "bg-card ring-foreground/10 rounded-xl ring-1";
const FOCUS = "focus-visible:ring-ring/50 outline-none focus-visible:ring-3";

/** The four questions with their short answers. One is always chosen. */
function QuestionList({
  id: chosen,
  onPick,
  className = "",
}: {
  id: string;
  onPick: (id: string) => void;
  className?: string;
}) {
  const answers = useAnswers();

  return (
    <div className={`${BLOCK} p-1.5 ${className}`}>
      {answers.map((answer) => {
        const on = answer.id === chosen;
        return (
          <button
            key={answer.id}
            type="button"
            aria-pressed={on}
            onClick={() => onPick(answer.id)}
            className={`${FOCUS} flex w-full items-center gap-2 rounded-lg px-3 py-3 text-left ${on ? "bg-muted" : "hover:bg-muted/60"}`}
          >
            <span className="min-w-0 flex-1">
              <span className="text-muted-foreground block text-sm">
                {answer.question}
              </span>
              <span className="block text-base font-semibold">
                {answer.short}
              </span>
            </span>
            <ChevronRight
              aria-hidden
              className={`size-4 shrink-0 ${on ? "" : "text-muted-foreground/60"}`}
            />
          </button>
        );
      })}
    </div>
  );
}
// --- phone map ---

/** Narrower than this, the cards do not fit over the map. The `@3xl` of the page. */
const PHONE = 768;

/** Whether the page has the width of a phone. Kept while it is hidden. */
function usePhone(ref: React.RefObject<HTMLElement | null>) {
  const [phone, setPhone] = React.useState(false);
  React.useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const look = () => box.clientWidth && setPhone(box.clientWidth < PHONE);
    look();
    const watch = new ResizeObserver(look);
    watch.observe(box);
    return () => watch.disconnect();
  }, [ref]);
  return phone;
}

/** One question at a time. Touching it lists all four with their answers. */
function QuestionStepper({
  id,
  onPick,
}: {
  id: string;
  onPick: (id: string) => void;
}) {
  const answers = useAnswers();
  const [open, setOpen] = React.useState(false);
  const now = answers.findIndex((answer) => answer.id === id);
  const chosen = answers[now]!;
  // After the last one comes the first again.
  const beside = (by: number) =>
    answers[(now + by + answers.length) % answers.length]!;
  const arrow = (by: number, name: string, Icon: typeof ChevronLeft) => (
    <Button
      variant="ghost"
      size="icon"
      className="size-11 shrink-0"
      aria-label={`${name}: ${beside(by).question}`}
      onClick={() => onPick(beside(by).id)}
    >
      <Icon className="size-5" />
    </Button>
  );

  return (
    <div className="bg-card relative z-10 flex h-18 shrink-0 items-center border-b px-1.5 @3xl:hidden">
      {arrow(-1, "Previous question", ChevronLeft)}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <button
              type="button"
              className="focus-visible:ring-ring/50 flex h-15 min-w-0 flex-1 flex-col items-center justify-center rounded-lg text-center outline-none focus-visible:ring-3"
            />
          }
        >
          <span className="text-muted-foreground flex items-center gap-1 text-sm leading-[1.125rem]">
            {chosen.question}
            <ChevronDown aria-hidden className="size-3.5" />
          </span>
          <span className="max-w-full truncate text-base leading-[1.375rem] font-semibold">
            {chosen.short}
          </span>
          <span aria-hidden className="mt-1 flex gap-1">
            {answers.map((answer) => (
              <span
                key={answer.id}
                className={`h-1 rounded-full ${answer.id === id ? "bg-foreground w-4" : "bg-muted-foreground/40 w-1"}`}
              />
            ))}
          </span>
        </PopoverTrigger>
        <PopoverContent
          aria-label="Questions"
          className="w-[min(22rem,calc(100vw-1.5rem))] p-0"
        >
          <QuestionList
            id={id}
            onPick={(next) => {
              onPick(next);
              setOpen(false);
            }}
            className="ring-0"
          />
        </PopoverContent>
      </Popover>
      {arrow(1, "Next question", ChevronRight)}
      <p role="status" className="sr-only">
        {chosen.question} {chosen.short}
      </p>
    </div>
  );
}

/** How far a finger moves the tray before it goes to its other height. */
const PULL = 36;

/** What a tray is pulled by. Pressed, it goes to its other height too. */
function TrayHandle({
  raised,
  onRaisedChange,
  onPull,
  ...props
}: {
  raised: boolean;
  onRaisedChange: (raised: boolean) => void;
  /** How far the finger is from where it started, in px. Null once let go. */
  onPull: (by: number | null) => void;
} & React.ComponentProps<"button">) {
  const drag = React.useRef<{ from: number; by: number } | null>(null);
  // A drag ends in a click too, and that one is not a press.
  const dragged = React.useRef(false);
  const end = (moved: number) => {
    drag.current = null;
    onPull(null);
    if (moved < -PULL) onRaisedChange(true);
    else if (moved > PULL) onRaisedChange(false);
  };

  return (
    <button
      type="button"
      aria-expanded={raised}
      onPointerDown={(event) => {
        dragged.current = false;
        drag.current = { from: event.clientY, by: 0 };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (!drag.current) return;
        const moved = event.clientY - drag.current.from;
        if (!dragged.current && Math.abs(moved) < 6) return;
        dragged.current = true;
        drag.current.by = moved;
        onPull(moved);
      }}
      onPointerUp={() => end(drag.current?.by ?? 0)}
      onPointerCancel={() => end(0)}
      onClick={() => {
        if (!dragged.current) onRaisedChange(!raised);
        dragged.current = false;
      }}
      // Its touch area goes a little over the page, to be 44px tall.
      className="focus-visible:ring-ring/50 relative flex h-7 w-full cursor-grab touch-none items-start justify-center rounded-t-2xl pt-2 outline-none after:absolute after:inset-x-0 after:-top-4 after:bottom-0 focus-visible:ring-3 focus-visible:ring-inset active:cursor-grabbing"
      {...props}
    >
      <span className="bg-muted-foreground/40 h-1 w-9 rounded-full" />
    </button>
  );
}

/** At the bottom of the map. Low it shows its top part, raised all of it. */
function Tray({
  raised,
  onRaisedChange,
  low,
  onLowChange,
  top,
  children,
}: {
  raised: boolean;
  onRaisedChange: (raised: boolean) => void;
  /** Height of the part that always shows, in px. Measured here. */
  low: number;
  onLowChange: (low: number) => void;
  top: React.ReactNode;
  children: React.ReactNode;
}) {
  const id = React.useId();
  const head = React.useRef<HTMLDivElement>(null);
  const [by, setBy] = React.useState<number | null>(null);

  React.useLayoutEffect(() => {
    const element = head.current;
    if (!element) return;
    const look = () =>
      element.offsetHeight && onLowChange(element.offsetHeight);
    look();
    const watch = new ResizeObserver(look);
    watch.observe(element);
    return () => watch.disconnect();
  }, [onLowChange]);

  const rest = raised ? "0px" : `calc(100% - ${low}px)`;

  return (
    // Clipped, not hidden: a hidden one can still be scrolled by the focus.
    <div className="pointer-events-none absolute inset-0 z-20 overflow-clip">
      <div
        style={{
          transform: `translateY(${by === null ? rest : `clamp(0px, ${rest} + ${by}px, 100% - ${low}px)`})`,
        }}
        className={`bg-card pointer-events-auto absolute inset-x-0 bottom-0 flex h-[max(calc(100%-10rem),20rem)] flex-col rounded-t-2xl shadow-[0_-4px_20px_rgb(0_0_0/0.12)] dark:border-t ${by === null ? "transition-transform duration-300 ease-out motion-reduce:transition-none" : ""}`}
      >
        <div ref={head} className="shrink-0">
          <TrayHandle
            raised={raised}
            onRaisedChange={onRaisedChange}
            onPull={setBy}
            aria-label={raised ? "Hide the chart" : "Show the chart"}
            aria-controls={id}
          />
          {top}
        </div>
        <div
          id={id}
          // Out of sight, so out of reach too.
          inert={!raised}
          className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain border-t p-4"
        >
          {children}
        </div>
      </div>
    </div>
  );
}
// --- map layout ---

const PART_LEGEND = PART_STEPS.map(({ swatch, name }): [string, string] => [
  swatch,
  name,
]);

/** The GP lanes where they were not slow, as gray as their bar in the card. */
const QUIET = { light: "#a9a9ae", dark: "#5c5c64" };
const toneNow = () =>
  document.documentElement.classList.contains("dark") ? "dark" : "light";

/** What a slow part says about itself: red on the road, or dark gray. */
const howSlow = ({ late, over }: { late: boolean; over: number }) =>
  late
    ? `GP lanes ${over} min slower than usual`
    : `GP lanes under ${SLOW_MPH} mph, as usual`;

/** The pieces of road of a view, each with its line and its middle. */
const placesOf = (view: View) =>
  view.pieces.map((piece) => ({
    ...piece,
    ...stretchOf(piece.from, piece.to),
  }));

/** Something drawn in React at a point of the map. */
function Mark({
  map,
  at: [lng, lat],
  anchor = "center",
  offset,
  front = false,
  children,
}: {
  map: MapLibreMap;
  at: [number, number];
  anchor?: "center" | "left" | "right";
  offset?: [number, number];
  /** Over the other marks. */
  front?: boolean;
  children: React.ReactNode;
}) {
  const [box, setBox] = React.useState<HTMLElement | null>(null);
  const [dx, dy] = offset ?? [0, 0];
  React.useEffect(() => {
    const element = document.createElement("div");
    element.style.pointerEvents = "none";
    if (front) element.style.zIndex = "1";
    const marker = new Marker({ element, anchor, offset: [dx, dy] })
      .setLngLat([lng, lat])
      .addTo(map);
    setBox(element);
    return () => {
      marker.remove();
    };
  }, [map, lng, lat, anchor, dx, dy, front]);
  return box ? createPortal(children, box) : null;
}

const LABEL =
  "bg-card text-card-foreground ring-foreground/15 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap shadow-sm ring-1";
const DISC =
  "flex items-center justify-center rounded-full font-semibold tabular-nums shadow-sm";

/** A symbol that opens its detail: the pointer, the focus, and a ring while open. */
const PRESS =
  "pointer-events-auto relative cursor-pointer outline-none after:absolute hover:ring-2 hover:ring-foreground/60 focus-visible:ring-4 focus-visible:ring-ring aria-pressed:ring-2 aria-pressed:ring-foreground";

/** The answer to one question, as symbols on the road. */
function Symbols({
  map,
  id,
  picked,
  onPick,
}: {
  map: MapLibreMap;
  id: string;
  picked: MapPanelsPick | null;
  onPick: (pick: MapPanelsPick) => void;
}) {
  const view = useView();
  const places = placesOf(view);
  const north = view.direction === "north";

  if (id === "saved")
    return (
      <>
        {/* The total where the trip ends, and what each part adds to it. */}
        {view.measured
          ? places
              .filter(({ saved }) => saved > 0)
              .map(({ from, middle, saved, name }) => (
                <Mark
                  key={from}
                  map={map}
                  at={middle}
                  anchor="right"
                  offset={[north ? -10 : -16, 0]}
                >
                  <button
                    type="button"
                    aria-label={`${name}: ${saved} min saved. Show details`}
                    aria-pressed={picked === `part:${from}`}
                    onClick={() => onPick(`part:${from}`)}
                    className={`${LABEL} ${PRESS} tabular-nums after:-inset-x-2 after:-inset-y-1 ${saved >= PART_STEPS[2]!.from ? "text-sm font-semibold" : ""}`}
                  >
                    {saved} min
                  </button>
                </Mark>
              ))
          : null}
        {[
          {
            at: exitPoint(north ? 11 : 36),
            name: "Trip starts",
            total: false,
          },
          {
            at: exitPoint(north ? 36 : 11),
            name: "Trip ends",
            total: view.measured,
          },
        ].map(({ at, name, total }) => (
          <React.Fragment key={name}>
            <Mark map={map} at={at}>
              <span
                className={`${DISC} bg-foreground ring-card block size-3.5 ring-2`}
              />
            </Mark>
            <Mark map={map} at={at} anchor="left" offset={[16, 0]}>
              {total ? (
                <button
                  type="button"
                  aria-label={`${Math.max(0, view.trips.saved)} min saved in all. Show details`}
                  aria-pressed={picked === "trip"}
                  onClick={() => onPick("trip")}
                  className={`${DISC} ${PRESS} bg-primary text-primary-foreground ring-card h-8 px-3 text-sm whitespace-nowrap ring-2 after:-inset-1.5`}
                >
                  {Math.max(0, view.trips.saved)} min saved in all
                </button>
              ) : (
                <span className={LABEL}>{name}</span>
              )}
            </Mark>
          </React.Fragment>
        ))}
      </>
    );

  // Only the slow part of the road and its speed, which `PartDetail` writes.
  if (id === "where") return null;

  if (id === "why") {
    const { incident, reports, rush, wasSlow } = view;
    const reported = incident ? STRETCHES[incident.stretch]! : null;
    // Rush hour is everywhere: it goes on the worst part the incident left free.
    const worst = places
      .filter(
        ({ slow, from, to }) =>
          slow &&
          !(
            reported &&
            reported.bottom.exit >= from &&
            reported.top.exit <= to
          ),
      )
      .sort((a, b) => b.saved - a.saved)[0];
    const marks = [
      ...reports.map(
        ({ incident: { id, stretch, type, from }, besideLate }) => {
          const { bottom, top } = STRETCHES[stretch]!;
          return {
            cause: id,
            at: stretchOf(bottom.exit, top.exit).middle,
            Icon: INCIDENTS[type].icon,
            name: `${INCIDENTS[type].label}, ${timePanelsClock(from)}`,
            // Red is for what sits beside a red part of the road.
            look: besideLate ? "late" : "plain",
          };
        },
      ),
      ...(wasSlow && rush && worst
        ? [
            {
              cause: "rush",
              // It comes every day, so it is as gray as the road there.
              look: "usual",
              at: worst.middle,
              Icon: Clock,
              name: "Rush hour",
            },
          ]
        : []),
    ];
    return marks.map(({ cause, at, Icon, name, look }) => (
      <React.Fragment key={cause}>
        <Mark map={map} at={at}>
          <button
            type="button"
            aria-label={`${name}. Show details`}
            aria-pressed={picked === cause}
            onClick={() => onPick(cause)}
            className={`${DISC} ${look === "late" ? "bg-destructive text-white" : look === "usual" ? "bg-muted-foreground text-card" : "bg-card text-card-foreground"} focus-visible:ring-ring pointer-events-auto relative size-9 cursor-pointer ring-2 outline-none after:absolute after:-inset-1.5 focus-visible:ring-4 ${picked === cause ? "ring-foreground" : look !== "plain" ? "ring-card hover:ring-foreground/60" : "ring-foreground/50 hover:ring-foreground"}`}
          >
            <Icon className="size-4.5" />
          </button>
        </Mark>
        <Mark map={map} at={at} anchor="left" offset={[26, 0]}>
          {/* The same press for a mouse; the symbol is the one tab stop. */}
          <button
            type="button"
            tabIndex={-1}
            aria-hidden
            onClick={() => onPick(cause)}
            className={`${LABEL} pointer-events-auto cursor-pointer`}
          >
            {name}
          </button>
        </Mark>
      </React.Fragment>
    ));
  }

  // A minute more that still comes most weeks is as usual.
  const marked = places.map(({ over, late, ...place }) => ({
    ...place,
    over: over > 0 && !late ? 0 : over,
  }));
  const same = marked.findIndex(({ over }) => over === 0);
  return marked.map(({ from, middle, over, name }, i) => {
    const Icon = over > 0 ? ArrowUp : over < 0 ? ArrowDown : Equal;
    const words = over
      ? `GP lanes ${Math.abs(over)} min ${over > 0 ? "slower" : "faster"} than usual`
      : "As usual";
    const pick = () => onPick(`part:${from}`);
    return (
      <React.Fragment key={from}>
        <Mark map={map} at={middle}>
          <button
            type="button"
            aria-label={`${name}: ${words}. Show details`}
            aria-pressed={picked === `part:${from}`}
            onClick={pick}
            className={`${DISC} ${PRESS} ${over ? "after:-inset-1" : "after:-inset-2"} ${over > 0 ? "bg-destructive ring-card size-9 text-white ring-2" : over < 0 ? "bg-primary text-primary-foreground ring-card size-9 ring-2" : "bg-card text-card-foreground ring-foreground/50 size-6 ring-1"}`}
          >
            <Icon className={over ? "size-4.5" : "size-3.5"} />
          </button>
        </Mark>
        {over || i === same ? (
          <Mark
            map={map}
            at={middle}
            anchor="left"
            offset={[over ? 26 : 20, 0]}
          >
            {/* The same press for a mouse; the symbol is the one tab stop. */}
            <button
              type="button"
              tabIndex={-1}
              aria-hidden
              onClick={pick}
              className={`${LABEL} pointer-events-auto cursor-pointer`}
            >
              {words.replace(" than usual", "")}
              {/* A phone has no room for it, and the question says it. */}
              {over ? (
                <span className="hidden @3xl:inline"> than usual</span>
              ) : null}
            </button>
          </Mark>
        ) : null}
      </React.Fragment>
    );
  });
}

/** A few words beside a part of the road. */
function PartNote({
  map,
  from,
  to,
  title,
  children,
  live = false,
  pressed,
  onPress,
}: {
  map: MapLibreMap;
  from: number;
  to: number;
  title: string;
  children: React.ReactNode;
  live?: boolean;
  pressed?: boolean;
  /** Opens its detail. Without it the note is only words. */
  onPress?: () => void;
}) {
  const look =
    "bg-popover text-popover-foreground ring-foreground/15 rounded-lg px-3 py-2 whitespace-nowrap shadow-md ring-1";
  const words = (
    <>
      <span className="block text-sm font-semibold tabular-nums">{title}</span>
      <span className="block text-xs tabular-nums">{children}</span>
    </>
  );
  return (
    <Mark
      front
      map={map}
      at={stretchOf(from, to).middle}
      anchor="left"
      offset={[26, 0]}
    >
      {onPress ? (
        <button
          type="button"
          aria-pressed={pressed}
          onClick={onPress}
          className={`${look} ${PRESS} text-left`}
        >
          {words}
          <span className="sr-only">. Show details</span>
        </button>
      ) : (
        <div role={live ? "status" : undefined} className={look}>
          {words}
        </div>
      )}
    </Mark>
  );
}

/**
 * What the part of the road under the pointer says: its minutes or its speeds,
 * where the question is about each part, and else the minutes of the whole slow
 * part. A tap does the same. With nothing under the pointer, "Where was it
 * slow?" names its slow parts.
 */
function PartDetail({
  map,
  id,
  styles,
  picked,
  still,
  onPick,
}: {
  map: MapLibreMap;
  id: string;
  /** Counts the styles the map has had: each one draws the road anew. */
  styles: number;
  picked: MapPanelsPick | null;
  /** Only what is open. A strip of map has no room for the part under a finger. */
  still: boolean;
  onPick: (pick: MapPanelsPick) => void;
}) {
  const view = useView();
  const minutes = id === "saved";
  const speeds = id === "where";
  const each = minutes || speeds;
  const [exit, setExit] = React.useState<number | null>(null);
  const piece = each ? view.pieces.find((p) => p.from === exit) : null;
  const run =
    exit === null || still
      ? null
      : each
        ? (piece ?? null)
        : slowRunAt(view, exit);
  // Without a pointer on the road, what is open in the panel.
  const { from, to } = run ?? rangeOf(view, picked) ?? {};
  // The minutes are on the express lanes, and what was slow on the GP lanes.
  const layer = minutes ? "express" : "gp";
  const latest = React.useRef({ view, onPick });
  latest.current = { view, onPick };

  React.useEffect(() => {
    const look = ({ point: { x, y } }: MapMouseEvent) => {
      if (!map.getLayer("gp") || !map.getLayer("express")) return;
      // The line is thin, so a little beside it counts.
      const near = map
        .queryRenderedFeatures(
          [
            [x - 9, y - 9],
            [x + 9, y + 9],
          ],
          { layers: minutes ? ["express", "gp"] : ["gp"] },
        )
        .find(({ properties }) =>
          each ? properties.from !== undefined : properties.slow,
        );
      setExit(near ? Number(near.properties.from) : null);
    };
    // A finger covers more than a label. On the minutes it opens the nearest
    // part: on the road or beside it, up to halfway to the next label.
    const tap = (event: MapMouseEvent) => {
      const { target } = event.originalEvent;
      // The labels are inside the map, and have already answered.
      if (target instanceof Element && target.closest("button")) return;
      const finger = window.matchMedia("(pointer: coarse)").matches;
      if (!minutes || !finger) return look(event);
      const [near] = placesOf(latest.current.view)
        .filter(({ saved }) => saved > 0)
        .map(({ from, middle }) => {
          const at = map.project(middle);
          return { from, dx: event.point.x - at.x, dy: event.point.y - at.y };
        })
        .filter(({ dx, dy }) => dx > -84 && dx < 40 && Math.abs(dy) < 40)
        .sort((a, b) => Math.abs(a.dy) - Math.abs(b.dy));
      if (near) latest.current.onPick(`part:${near.from}`);
    };
    const leave = () => setExit(null);
    map.on("mousemove", look);
    map.on("click", tap);
    map.on("mouseout", leave);
    return () => {
      map.off("mousemove", look);
      map.off("click", tap);
      map.off("mouseout", leave);
    };
  }, [map, each, minutes]);

  // The whole part it speaks of gets thicker.
  React.useEffect(() => {
    if (from === undefined || to === undefined || !map.getLayer(layer)) return;
    map.setPaintProperty(layer, "line-width", [
      "case",
      ["all", [">=", ["get", "from"], from], ["<", ["get", "from"], to]],
      8,
      4.5,
    ]);
    return () => {
      if (map.getLayer(layer)) map.setPaintProperty(layer, "line-width", 4.5);
    };
  }, [map, layer, from, to, styles]);

  if (!run) {
    if (!speeds) return null;
    // One for each unbroken slow part: its first piece stands for it.
    return view.pieces
      .filter((p, i) => p.slow && !view.pieces[i - 1]?.slow)
      .map((p) => {
        const slow = slowRunAt(view, p.from)!;
        return (
          <PartNote
            key={`${slow.from}-${slow.to}`}
            map={map}
            from={slow.from}
            to={slow.to}
            title={`GP lanes at ${slow.mph} mph${slow.late ? "" : ", as usual"}`}
            pressed={picked === `slow:${slow.from}`}
            onPress={() => onPick(`slow:${slow.from}`)}
          >
            {slow.name}
            {slow.late ? (
              <span className="text-muted-foreground block">
                {slow.over} min slower than usual
              </span>
            ) : null}
          </PartNote>
        );
      });
  }
  if (speeds && piece)
    return (
      <PartNote
        key={run.from}
        live
        map={map}
        from={run.from}
        to={run.to}
        title={`GP lanes at ${piece.mph.gp} mph`}
      >
        <span className="block">{run.name}</span>
        <span className="text-muted-foreground block">
          Express lanes at {piece.mph.express} mph
        </span>
        {piece.slow ? (
          <span className="text-muted-foreground block">{howSlow(piece)}</span>
        ) : null}
      </PartNote>
    );
  const total = Math.max(view.trips.saved, run.saved);
  return (
    <PartNote
      key={run.from}
      live
      map={map}
      from={run.from}
      to={run.to}
      title={
        view.measured
          ? `${run.saved} of ${total} min saved here`
          : `${run.saved} min saved here`
      }
    >
      <span className="block">{run.name}</span>
      {run.slow ? (
        <span className="text-muted-foreground block">{howSlow(run)}</span>
      ) : null}
    </PartNote>
  );
}

const line = (
  coordinates: [number, number][],
  properties: {
    slow?: boolean;
    late?: boolean;
    from?: number;
    color?: string;
  } = {},
) => ({
  type: "Feature" as const,
  properties,
  geometry: { type: "LineString" as const, coordinates },
});

/**
 * The two kinds of lane. The GP lanes are red where they were slower than usual,
 * and dark gray in a jam that comes every day. For the
 * minutes saved, the express lanes come in parts, each in the blue of its
 * minutes, and the GP lanes step back to gray.
 */
function roadLines(view: View, each: boolean) {
  const parts = each && view.measured;
  const tone = toneNow();
  return {
    gp: placesOf(view).map(({ line: path, slow, late, from }) =>
      line(path, parts ? { from, color: QUIET[tone] } : { slow, late, from }),
    ),
    express: parts
      ? view.pieces.map(({ from, to, saved }) =>
          line(stretchOf(from, to, 0.0012).line, {
            from,
            color: stepOf(PART_STEPS, saved)[tone],
          }),
        )
      : [line(ROAD)],
  };
}

/** The two kinds of lane side by side. Again after each change of theme. */
function drawRoad(map: MapLibreMap, view: View, each: boolean) {
  const sources = {
    road: [line(ROAD)],
    ...roadLines(view, each),
  };
  for (const [id, features] of Object.entries(sources)) {
    const data = { type: "FeatureCollection" as const, features };
    const drawn = map.getSource<GeoJSONSource>(id);
    if (drawn) drawn.setData(data);
    else map.addSource(id, { type: "geojson", data });
  }
  const color = (token: string) => resolveCssColor(token) ?? "#0f766e";
  // The primary is this workspace's own, so it is read inside it.
  const inBlock = (token: string) =>
    getComputedStyle(map.getContainer()).getPropertyValue(token).trim() ||
    color(token);
  const add = (
    id: string,
    source: string,
    width: number,
    offset: number,
    paint: Parameters<MapLibreMap["setPaintProperty"]>[2],
  ) => {
    // The part that is open stays thicker.
    const now = map.getLayer(id) && map.getPaintProperty(id, "line-width");
    if (map.getLayer(id)) map.removeLayer(id);
    map.addLayer({
      id,
      source,
      type: "line",
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-width": (now as number | undefined) ?? width,
        "line-offset": offset,
        "line-color": paint as string,
      },
    });
  };
  // The GP lanes are on the driver's right, outside the express lanes. The line
  // is drawn north, so going south that is its left.
  const right = view.direction === "north" ? 1 : -1;
  add("road-edge", "road", 15, 3 * right, color("--card"));
  add("gp", "gp", 4.5, 6 * right, [
    "case",
    ["has", "color"],
    ["get", "color"],
    ["get", "late"],
    color("--destructive"),
    ["get", "slow"],
    color("--muted-foreground"),
    QUIET[toneNow()],
  ]);
  add("express", "express", 4.5, 0, [
    "case",
    ["has", "color"],
    ["get", "color"],
    inBlock("--primary"),
  ]);
}

/**
 * The map's credits start closed, behind their "i". MapLibre opens them when
 * they first arrive and has no option for this, so they are closed at that
 * moment, before they are painted. After that they are the reader's to open.
 */
function useClosedCredits() {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const closed = new WeakSet<Element>();
    const close = () => {
      const credits = box.querySelector(".maplibregl-compact-show");
      if (!credits || closed.has(credits)) return;
      closed.add(credits);
      credits.classList.remove("maplibregl-compact-show");
    };
    close();
    const watch = new MutationObserver(close);
    watch.observe(box, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => watch.disconnect();
  }, []);
  return ref;
}

/**
 * The other direction's best moment of the same day, one click away. The page
 * opens going north, and on many days the bigger saving was going south.
 */
function OtherWay({
  onGo,
}: {
  onGo: (direction: Direction, time: number) => void;
}) {
  const { day, data, direction } = useView();
  const other = direction === "north" ? "south" : "north";
  const saved = minutesSaved(day, other);
  if (!saved) return null;
  const time = bestTime(data[other]);
  return (
    <div className="mt-3 border-t pt-1.5">
      <button
        type="button"
        onClick={() => onGo(other, time)}
        className="hover:bg-muted focus-visible:ring-ring/50 -mx-2 -mb-2 flex min-h-9 w-[calc(100%+1rem)] items-center gap-2 rounded-md px-2 text-left text-sm outline-none focus-visible:ring-3 pointer-coarse:min-h-11"
      >
        <span className="text-muted-foreground flex-1">
          Going {other},{" "}
          <span className="text-foreground font-medium tabular-nums">
            {saved} min saved at {timePanelsClock(time)}
          </span>
        </span>
        <ChevronRight aria-hidden className="size-4 shrink-0" />
      </button>
    </div>
  );
}

/** Where the cards are: at both sides, both at the left, or off the map. */
const sizeOf = (map: MapLibreMap) => {
  const { clientWidth } = map.getContainer();
  return clientWidth >= 1024
    ? "wide"
    : clientWidth >= 768
      ? "upright"
      : "phone";
};

/** The whole road in the part of the map the cards leave free. */
function showRoad(map: MapLibreMap, under: number) {
  const bounds = new LngLatBounds(ROAD[0], ROAD[0]);
  for (const point of ROAD) bounds.extend(point);
  const size = sizeOf(map);
  map.fitBounds(bounds, {
    padding:
      size === "wide"
        ? { top: 48, bottom: 48 + under, left: 340, right: 400 }
        : size === "upright"
          ? // The labels are at the right of the road.
            { top: 48, bottom: 48 + under, left: 340, right: 180 }
          : // The minutes are at the left of the road, and the names at the right.
            { top: 28, bottom: 28 + LIP, left: 72, right: 120 },
    animate: false,
  });
}

/**
 * What the question is about, for the strip of map over a raised tray: what was
 * opened, or else the slow part, or where most was saved.
 */
function focusOf(view: View, id: string, picked: MapPanelsPick | null) {
  const report = view.reports.find(({ incident }) => incident.id === picked);
  if (report) {
    const { bottom, top } = STRETCHES[report.incident.stretch]!;
    return stretchOf(bottom.exit, top.exit).middle;
  }
  const most = view.pieces.reduce((a, b) => (b.saved > a.saved ? b : a));
  const slow =
    id === "saved"
      ? undefined
      : (view.pieces.find((p) => p.late) ?? view.pieces.find((p) => p.slow));
  const { from, to } =
    rangeOf(view, picked) ?? (slow && slowRunAt(view, slow.from)) ?? most;
  return stretchOf(from, to).middle;
}

/**
 * Where the map's worker is served from. The path is this site's; an application
 * serves its own copy.
 */
declare const process: { env: Record<string, string | undefined> };
const WORKER_URL = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/maplibre/maplibre-gl-worker.mjs`;

/** How far the tray of a phone goes over the map, so its corners are on it. */
const LIP = 16;

type MapTimeline = {
  /** Under the map, or over its lower part. */
  place: "docked" | "floating";
  render: (question: string, tray: boolean) => React.ReactNode;
};

/** Room a floating timeline takes from the map, in px. */
const FLOATING = 206;

function MapLayout({
  shown = true,
  timeline,
  onGo,
}: {
  shown?: boolean;
  timeline?: MapTimeline;
  /** Goes to a moment in the other direction. Without it, none is offered. */
  onGo?: (direction: Direction, time: number) => void;
}) {
  // The timeline starts from the first question, as the reader does.
  const [id, setId] = React.useState(timeline ? "saved" : "where");
  const floating = timeline?.place === "floating";
  const under = floating ? FLOATING : 0;
  const [picked, setPicked] = React.useState<MapPanelsPick | null>(null);
  const [map, setMap] = React.useState<MapLibreMap | null>(null);
  const mapBox = useClosedCredits();
  const [styles, setStyles] = React.useState(0);
  const [basemap, setBasemap] = React.useState<BasemapId>(DEFAULT_BASEMAP_ID);
  const view = useView();
  const chosen = useAnswers().find((answer) => answer.id === id)!;
  // Another moment may not have what was open.
  const open = picked && isThere(view, id, picked) ? picked : null;
  const root = React.useRef<HTMLDivElement>(null);
  const phone = usePhone(root);
  const [raised, setRaised] = React.useState(false);
  const [low, setLow] = React.useState(178);
  const toggle = (next: MapPanelsPick) => {
    setPicked(next === open ? null : next);
    // What it says is in the tray.
    if (next !== open) setRaised(true);
  };
  const pickQuestion = (next: string) => {
    setId(next);
    setPicked(null);
  };
  // A new style asks for the road again, whatever is chosen by then.
  const each = id === "saved";
  const latest = React.useRef<[View, boolean]>([view, each]);
  latest.current = [view, each];
  const drawnFor = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (!map) return;
    // Only the colours of the road change from one time to the next, so sliding
    // along the day does not draw its layers again.
    const gp = map.getSource<GeoJSONSource>("gp");
    const express = map.getSource<GeoJSONSource>("express");
    if (gp && express && drawnFor.current === view.direction) {
      const lines = roadLines(view, each);
      gp.setData({ type: "FeatureCollection", features: lines.gp });
      express.setData({ type: "FeatureCollection", features: lines.express });
    } else if (map.isStyleLoaded()) drawRoad(map, view, each);
    else map.once("idle", () => drawRoad(map, ...latest.current));
    drawnFor.current = view.direction;
  }, [map, view, each]);
  // Loaded behind the dashboard it had no size, so the road is framed the first
  // time it is seen. After that the reader's own view is kept.
  const framed = React.useRef(false);
  React.useEffect(() => {
    if (!map || !shown || framed.current) return;
    framed.current = true;
    map.resize();
    showRoad(map, under);
  }, [map, shown, under]);
  // Turning a tablet moves the cards, so the road is framed again.
  React.useEffect(() => {
    if (!map) return;
    let size = sizeOf(map);
    const onResize = () => {
      if (!map.getContainer().clientWidth || sizeOf(map) === size) return;
      size = sizeOf(map);
      showRoad(map, under);
    };
    map.on("resize", onResize);
    return () => {
      map.off("resize", onResize);
    };
  }, [map, under]);
  // A raised tray leaves a strip of map. It goes to what the answer is about,
  // and back to where the reader was when the tray comes down.
  const before = React.useRef<{ center: LngLat; zoom: number } | null>(null);
  const over = phone && raised;
  React.useEffect(() => {
    if (!map || !map.getContainer().clientWidth) return;
    if (!over) {
      if (before.current && phone)
        map.easeTo({ ...before.current, duration: 300 });
      before.current = null;
      return;
    }
    before.current ??= { center: map.getCenter(), zoom: map.getZoom() };
    const area = root.current!.querySelector("[data-map-area]")!;
    const strip = Math.min(160, Math.max(0, area.clientHeight - 320));
    map.easeTo({
      center: focusOf(latest.current[0], id, picked),
      zoom: Math.max(10.6, before.current.zoom),
      offset: [-40, (strip - map.getContainer().clientHeight) / 2],
      duration: 300,
    });
  }, [map, over, phone, id, picked]);
  // Another proposal leaves the map another size.
  const place = timeline?.place;
  React.useEffect(() => {
    if (!map || !framed.current || !map.getContainer().clientWidth) return;
    map.resize();
    showRoad(map, under);
  }, [map, place, under]);

  const answer = (
    <>
      <section
        aria-live={phone ? "off" : "polite"}
        className={phone ? "" : CARD}
      >
        <h2 className="mb-4 text-base font-semibold tracking-tight text-balance">
          {chosen.answer}
        </h2>
        <chosen.Chart />
        {each && view.measured ? (
          <div className="mt-4 border-t pt-3">
            <p className="text-xs font-medium">
              Minutes saved on each part of the road
            </p>
            <div className="-mt-1">
              <Legend items={PART_LEGEND} />
            </div>
          </div>
        ) : null}
        {each && onGo ? <OtherWay onGo={onGo} /> : null}
      </section>
      {open ? (
        <DetailPanel
          pick={open}
          question={id}
          onClose={() => setPicked(null)}
        />
      ) : null}
    </>
  );

  return (
    // A phone lying down is lower than this, so there the page scrolls.
    <div
      ref={root}
      className="relative flex min-h-[30rem] flex-1 flex-col @3xl:min-h-0"
    >
      <QuestionStepper id={id} onPick={pickQuestion} />
      <div data-map-area className="relative flex-1">
        {/* The cards start and end where the buttons of the top bar do: one at
            each side, or on a tablet held upright both at the left, so the road
            has the rest. On a phone they are in the tray: see `Tray`. */}
        <div
          style={{ "--under": `${under}px` } as React.CSSProperties}
          className="hidden @3xl:absolute @3xl:top-0 @3xl:left-0 @3xl:z-10 @3xl:flex @3xl:max-h-[calc(100%-var(--under))] @3xl:w-84 @3xl:flex-col @3xl:gap-3 @3xl:overflow-y-auto @3xl:px-6 @3xl:py-4 @5xl:contents"
        >
          <QuestionList
            id={id}
            onPick={pickQuestion}
            className="z-10 @3xl:shrink-0 @3xl:shadow-md @5xl:absolute @5xl:top-4 @5xl:left-6 @5xl:w-72"
          />
          {/* One column: the answer, then whatever was opened from the map. */}
          <div className="z-10 flex flex-col gap-3 @3xl:shrink-0 @5xl:absolute @5xl:top-0 @5xl:right-0 @5xl:max-h-[calc(100%-var(--under))] @5xl:w-100 @5xl:overflow-y-auto @5xl:px-6 @5xl:py-4">
            {phone ? null : answer}
          </div>
        </div>
        <div
          ref={mapBox}
          style={{ "--low": `${low - LIP}px` } as React.CSSProperties}
          className="absolute inset-x-0 top-0 bottom-(--low) overflow-hidden @3xl:bottom-0 [&_.maplibregl-ctrl-bottom-right]:bottom-4 @3xl:[&_.maplibregl-ctrl-bottom-right]:bottom-0"
        >
          <MapCanvas
            role="group"
            aria-label={`Map of I-77. ${chosen.answer}`}
            workerUrl={WORKER_URL}
            center={[-80.86, 35.42]}
            zoom={10}
            basemap={basemap}
            onStyleReady={(ready) => {
              drawRoad(ready, ...latest.current);
              setMap(ready);
              setStyles((n) => n + 1);
            }}
          />
          {map ? (
            <>
              <Symbols map={map} id={id} picked={open} onPick={toggle} />
              <PartDetail
                styles={styles}
                map={map}
                id={id}
                picked={open}
                still={over}
                onPick={toggle}
              />
            </>
          ) : (
            <p
              role="status"
              className="text-muted-foreground absolute inset-0 grid place-items-center text-sm"
            >
              Loading map
            </p>
          )}
          {/* Two fingers zoom on a phone, so there only the basemap, over the
              credits. */}
          <BasemapSwitcher
            value={basemap}
            onValueChange={setBasemap}
            orientation="vertical"
            className="absolute right-3 bottom-16 @3xl:hidden"
          />
          {/* In the corner beside the timeline, where no card reaches them. The
              timeline leaves them 10.25rem: these buttons, and about 32px
              between. On a tablet held upright the timeline is wider, so over
              it. */}
          <div
            style={{ "--under": `${under}px` } as React.CSSProperties}
            className="absolute right-6 bottom-[calc(40px+var(--under))] hidden @3xl:block @5xl:bottom-9"
          >
            {/* The zoom buttons come 67px tall, beside a base map of 64. */}
            <MapControls
              className="[&>div:last-child]:h-16 [&>div:last-child>button]:h-auto [&>div:last-child>button]:min-h-0 [&>div:last-child>button]:flex-1"
              basemap={
                <BasemapSwitcher
                  value={basemap}
                  onValueChange={setBasemap}
                  // Upwards: a row to the left would cover the timeline.
                  orientation="vertical"
                />
              }
              onZoomIn={() => map?.zoomIn()}
              onZoomOut={() => map?.zoomOut()}
            />
          </div>
        </div>
        {phone ? (
          <Tray
            raised={raised}
            onRaisedChange={setRaised}
            low={low}
            onLowChange={setLow}
            top={
              timeline?.render(id, true) ?? (
                <p className="px-4 pb-3 text-sm font-medium">{chosen.answer}</p>
              )
            }
          >
            {answer}
          </Tray>
        ) : null}
      </div>
      {timeline && !phone ? (
        <div
          className={`sticky bottom-0 z-20 ${floating ? "@3xl:absolute @3xl:inset-x-6 @5xl:inset-x-[max(10%,10.25rem)] @3xl:bottom-9" : ""}`}
        >
          {timeline.render(id, false)}
        </div>
      ) : null}
    </div>
  );
}
// --- filter bar ---

/** Empty means all, as in every filter of the design system. */
type Narrowing = { lanes: Lane[]; types: IncidentType[] };
const EVERYTHING: Narrowing = { lanes: [], types: [] };

const keepsLane = ({ lanes }: Narrowing, lane: Lane) =>
  !lanes.length || lanes.includes(lane);
const keepsIncident = (narrowing: Narrowing, incident: Incident) =>
  keepsLane(narrowing, incident.lane) &&
  (!narrowing.types.length || narrowing.types.includes(incident.type));

type FilterField = "time" | "direction" | "lanes" | "types";
const NarrowingContext = React.createContext<Narrowing>(EVERYTHING);

/**
 * The filters one card is under, as a card of the Dashboard workspace says it:
 * one label per filter, in the colour of a changed filter in the bar, and the full
 * list on click. A card names only the filters that change what IT shows, and
 * nothing while all of them are as the page opens. The day is left out, because
 * every card already carries its date.
 */
function CardFilters({ card, uses }: { card: string; uses: FilterField[] }) {
  const { day, time, direction } = useView();
  const { lanes, types } = React.useContext(NarrowingContext);
  const rows = (
    [
      {
        field: "time",
        label: "Time",
        value: timePanelsClock(time),
        changed: time !== OPENING_TIME,
      },
      {
        field: "direction",
        label: "Direction",
        value: direction === "north" ? "Northbound" : "Southbound",
        changed: direction !== "north",
      },
      {
        field: "lanes",
        label: "Lanes",
        value: lanes.map((lane) => LANE_NAMES[lane]).join(", ") || "All",
        changed: lanes.length > 0,
      },
      {
        field: "types",
        label: "Incidents",
        value: types.map((type) => INCIDENTS[type].label).join(", ") || "All",
        changed: types.length > 0,
      },
    ] as const
  ).filter((row) => uses.includes(row.field));
  const changed = rows.filter((row) => row.changed);
  if (!changed.length) return null;

  return (
    <Popover>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={`Filters on ${card}: ${changed.map((row) => `${row.label}, ${row.value}`).join("; ")}`}
            title="Filters on this chart"
            className="group/filters focus-visible:ring-ring relative mt-2 flex max-w-full flex-wrap gap-1 rounded-md text-left outline-none after:absolute after:-inset-1 focus-visible:ring-2 pointer-coarse:after:-inset-y-2.5"
          />
        }
      >
        {changed.map(({ field, label, value }, i) => {
          const [first, ...more] = value.split(", ");
          return (
            <span
              key={field}
              className="bg-primary/10 border-primary/40 group-hover/filters:bg-primary/20 inline-flex h-6 max-w-full items-center gap-1 rounded-md border px-1.5 text-xs whitespace-nowrap"
            >
              {/* Once is enough, and two labels then fit on one line. */}
              {i === 0 ? (
                <ListFilter
                  aria-hidden
                  className="text-primary-ink size-3 shrink-0"
                />
              ) : null}
              <span className="text-muted-foreground">{label}:</span>
              <span className="truncate font-medium">{first}</span>
              {more.length ? (
                <span className="font-medium tabular-nums">+{more.length}</span>
              ) : null}
            </span>
          );
        })}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 gap-2 p-3">
        <p className="text-sm font-medium">Filters on this chart</p>
        <dl className="space-y-1.5 text-xs">
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground shrink-0">Day</dt>
            <dd className="text-right font-medium">{shortDay.format(day)}</dd>
          </div>
          {rows.map(({ field, label, value }) => (
            <div key={field} className="flex justify-between gap-3">
              <dt className="text-muted-foreground shrink-0">{label}</dt>
              <dd className="min-w-0 text-right font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </PopoverContent>
    </Popover>
  );
}

const LANE_NAMES: Record<Lane, string> = {
  express: "Express lanes",
  gp: "GP lanes",
};

/** The button of `FacetFilter`, for a field that holds one value. */
function FilterButton({
  icon: Icon,
  label,
  value,
  changed,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "value"> & {
  icon: React.ElementType;
  label: string;
  value: string;
  changed: boolean;
}) {
  return (
    <Button
      variant="outline"
      size="sm"
      className="pointer-coarse:h-11"
      aria-label={`${label}: ${value}`}
      {...props}
    >
      <Icon data-icon="inline-start" />
      {label}
      <span
        className={
          changed
            ? "bg-primary text-primary-foreground rounded-full px-1.5 text-xs tabular-nums"
            : "text-muted-foreground tabular-nums"
        }
      >
        {value}
      </span>
      <ChevronDown data-icon="inline-end" className="text-muted-foreground" />
    </Button>
  );
}

type FilterBarProps = {
  day: Date;
  time: number;
  direction: Direction;
  narrowing: Narrowing;
  /** All of the day's incidents, for the counts in the menus. */
  incidents: Incident[];
  onDayChange: (day: Date) => void;
  onTimeChange: (time: number) => void;
  onDirectionChange: (direction: Direction) => void;
  onNarrowingChange: (narrowing: Narrowing) => void;
};

function FilterBar({
  day,
  time,
  direction,
  narrowing,
  incidents,
  onDayChange,
  onTimeChange,
  onDirectionChange,
  onNarrowingChange,
}: FilterBarProps) {
  const [open, setOpen] = React.useState<"day" | "time" | null>(null);
  const changed = {
    day: !isSame(day, YESTERDAY),
    time: time !== OPENING_TIME,
    direction: direction !== "north",
  };
  const active =
    Object.values(changed).filter(Boolean).length +
    narrowing.lanes.length +
    narrowing.types.length;

  return (
    <div
      role="group"
      aria-label="Dashboard filters"
      className="flex flex-wrap items-center gap-1.5"
    >
      <Popover
        open={open === "day"}
        onOpenChange={(next) => setOpen(next ? "day" : null)}
      >
        <PopoverTrigger
          render={
            <FilterButton
              icon={CalendarIcon}
              label="Day"
              value={changed.day ? shortDay.format(day) : "Yesterday"}
              changed={changed.day}
            />
          }
        />
        <PopoverContent
          align="start"
          className="w-72 gap-0 p-0 pointer-coarse:w-80"
        >
          <DayPanelMonth
            day={day}
            direction={direction}
            onPick={(next) => {
              onDayChange(next);
              setOpen(null);
            }}
          />
        </PopoverContent>
      </Popover>
      <Popover
        open={open === "time"}
        onOpenChange={(next) => setOpen(next ? "time" : null)}
      >
        <PopoverTrigger
          render={
            <FilterButton
              icon={Clock}
              label="Time"
              value={timePanelsClock(time)}
              changed={changed.time}
            />
          }
        />
        <PopoverContent align="start" className="w-80 gap-0 p-0">
          <TimePanelCurveMoments
            time={time}
            onPick={onTimeChange}
            onDone={() => setOpen(null)}
          />
        </PopoverContent>
      </Popover>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <FilterButton
              icon={ArrowUpDown}
              label="Direction"
              value={direction === "north" ? "Northbound" : "Southbound"}
              changed={changed.direction}
            />
          }
        />
        <DropdownMenuContent align="start" className="w-44">
          <DropdownMenuRadioGroup
            value={direction}
            onValueChange={(next) => onDirectionChange(next as Direction)}
          >
            <DropdownMenuRadioItem
              value="north"
              className="pointer-coarse:min-h-11"
            >
              Northbound
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem
              value="south"
              className="pointer-coarse:min-h-11"
            >
              Southbound
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <FacetFilterBar
        active={active}
        clearLabel="Clear filters"
        onClear={() => {
          onDayChange(YESTERDAY);
          onTimeChange(OPENING_TIME);
          onDirectionChange("north");
          onNarrowingChange(EVERYTHING);
        }}
      >
        <FacetFilter
          label="Lanes"
          icon={Milestone}
          options={[
            { value: "express", label: "Express lanes" },
            { value: "gp", label: "GP lanes" },
          ]}
          value={narrowing.lanes}
          onValueChange={(lanes) =>
            onNarrowingChange({ ...narrowing, lanes: lanes as Lane[] })
          }
        />
        <FacetFilter
          label="Incidents"
          icon={TriangleAlert}
          scope="slow periods and incidents"
          options={(Object.keys(INCIDENTS) as IncidentType[]).map((type) => ({
            value: type,
            label: INCIDENTS[type].label,
            count: incidents.filter((i) => i.type === type).length,
          }))}
          value={narrowing.types}
          onValueChange={(types) =>
            onNarrowingChange({ ...narrowing, types: types as IncidentType[] })
          }
        />
      </FacetFilterBar>
    </div>
  );
}
// --- filter tray ---

/** One filter: any of its options, or none of them, which is "All". */
function Choices<T extends string>({
  name,
  options,
  value,
  onValueChange,
}: {
  name: string;
  options: [T, string][];
  value: T[];
  onValueChange: (value: T[]) => void;
}) {
  const id = React.useId();
  const choice = (key: string, label: string, on: boolean, next: T[]) => (
    <Button
      key={key}
      variant="outline"
      aria-pressed={on}
      onClick={() => onValueChange(next)}
      className={`h-11 px-3 ${on ? "border-primary! bg-primary/10! text-primary-ink!" : ""}`}
    >
      {label}
    </Button>
  );
  return (
    <div role="group" aria-labelledby={id}>
      <p id={id} className="mb-2 text-sm font-medium">
        {name}
      </p>
      <div className="flex flex-wrap gap-2">
        {choice("all", "All", !value.length, [])}
        {options.map(([key, label]) => {
          const on = value.includes(key);
          const next = on ? value.filter((v) => v !== key) : [...value, key];
          // Every one of them is the same as all.
          return choice(
            key,
            label,
            on,
            next.length === options.length ? [] : next,
          );
        })}
      </div>
    </div>
  );
}

function FilterTray({
  narrowing,
  onDayChange,
  onTimeChange,
  onDirectionChange,
  onNarrowingChange,
}: FilterBarProps) {
  const id = React.useId();
  const [raised, setRaised] = React.useState(false);
  const [by, setBy] = React.useState<number | null>(null);
  const inner = React.useRef<HTMLDivElement>(null);
  const [full, setFull] = React.useState(0);
  React.useLayoutEffect(() => {
    const element = inner.current;
    if (!element) return;
    const watch = new ResizeObserver(() => setFull(element.offsetHeight));
    watch.observe(element);
    return () => watch.disconnect();
  }, []);
  const active = narrowing.lanes.length + narrowing.types.length;
  const height = Math.min(full, Math.max(0, (raised ? full : 0) - (by ?? 0)));

  return (
    // At the end of the page and stuck to the bottom of the screen, so the last
    // card can always be scrolled out from under it.
    <section
      aria-label="Dashboard filters"
      className="bg-card sticky bottom-0 z-20 shrink-0 rounded-t-2xl shadow-[0_-4px_20px_rgb(0_0_0/0.12)] dark:border-t"
    >
      {/* For a finger only: the button does the same and says more. */}
      <TrayHandle
        raised={raised}
        onRaisedChange={setRaised}
        onPull={setBy}
        tabIndex={-1}
        aria-hidden
      />
      <div className="flex flex-wrap items-center justify-between gap-x-2 px-4 pb-3">
        <MomentSentence
          short
          look="underline"
          onDayChange={onDayChange}
          onTimeChange={onTimeChange}
          onDirectionChange={onDirectionChange}
        />
        <Button
          variant="outline"
          aria-expanded={raised}
          aria-controls={id}
          aria-label={`Filters, ${active || "none"} applied`}
          onClick={() => setRaised(!raised)}
          className="ml-auto h-11 gap-1.5 px-3"
        >
          Filters
          {active ? (
            <span className="bg-primary text-primary-foreground min-w-5 rounded-full px-1.5 text-xs leading-5 tabular-nums">
              {active}
            </span>
          ) : null}
          {/* A long date needs its room on a narrow phone. */}
          <ChevronUp
            className={`text-muted-foreground transition-transform motion-reduce:transition-none @max-[23rem]:hidden ${raised ? "rotate-180" : ""}`}
          />
        </Button>
      </div>
      <div
        id={id}
        inert={!raised}
        style={{ height }}
        className={`overflow-clip ${by === null ? "transition-[height] duration-300 ease-out motion-reduce:transition-none" : ""}`}
      >
        <div
          ref={inner}
          className="max-h-[calc(100dvh-13rem)] space-y-4 overflow-y-auto overscroll-contain border-t px-4 pt-1 pb-4"
        >
          <div className="mb-2 flex h-11 items-center justify-between gap-2 text-sm">
            <p role="status" className="text-muted-foreground">
              {active
                ? `${active} ${active === 1 ? "filter" : "filters"} applied`
                : "No filters applied"}
            </p>
            {/* Always here. With nothing to clear it only looks off, so the
                focus is not lost at the press that clears. */}
            <Button
              variant="ghost"
              aria-disabled={!active}
              onClick={() => active && onNarrowingChange(EVERYTHING)}
              className={`-mr-3 h-11 px-3 ${active ? "text-primary-ink" : "text-muted-foreground cursor-default opacity-60 hover:bg-transparent"}`}
            >
              Clear filters
            </Button>
          </div>
          <Choices
            name="Lanes"
            options={Object.entries(LANE_NAMES) as [Lane, string][]}
            value={narrowing.lanes}
            onValueChange={(lanes) =>
              onNarrowingChange({ ...narrowing, lanes })
            }
          />
          <Choices
            name="Incidents"
            options={(Object.keys(INCIDENTS) as IncidentType[]).map((type) => [
              type,
              INCIDENTS[type].label,
            ])}
            value={narrowing.types}
            onValueChange={(types) =>
              onNarrowingChange({ ...narrowing, types })
            }
          />
        </div>
      </div>
    </section>
  );
}
// --- day strip ---

const letter = new Intl.DateTimeFormat("en-US", { weekday: "narrow" });
const longDay = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
});

function DayStrip({
  rows,
  selected,
  onSelect,
}: {
  rows: DayRow[];
  selected: string;
  onSelect: (date: string) => void;
}) {
  const offset = dayOf(rows[0]!.day.date).getDay();
  return (
    <div className="grid grid-cols-7 gap-1 @3xl:auto-cols-fr @3xl:grid-flow-col @3xl:grid-cols-none">
      {rows.map(({ day: { date }, gap, unusual, serious }, i) => {
        const day = dayOf(date);
        const active = date === selected;
        const value = gap
          ? `${minutesText(gap.minutes)} saved`
          : "time saved not measured";
        const step = gap ? stepOf(DAY_STEPS, gap.minutes) : null;
        return (
          <button
            key={date}
            type="button"
            aria-pressed={active}
            aria-label={`${longDay.format(day)}, ${value}${unusual ? `, ${plural(serious, "serious incident")}, more than usual` : ""}`}
            title={`${shortDay.format(day)}: ${value}`}
            onClick={() => onSelect(date)}
            style={
              i === 0
                ? ({ "--start": offset + 1 } as React.CSSProperties)
                : undefined
            }
            className={`group focus-visible:ring-ring/50 relative grid justify-items-center gap-1 rounded-md pb-1 outline-none focus-visible:ring-3 ${i === 0 ? "col-start-(--start) @3xl:col-start-auto" : ""}`}
          >
            <span
              className={`text-[11px] leading-4 ${isWeekend(date) ? "text-muted-foreground" : "text-foreground"}`}
            >
              {letter.format(day)}
            </span>
            <span
              className={`grid h-11 w-full place-items-center rounded-md text-xs tabular-nums @3xl:h-9 pointer-coarse:h-11 ${
                step
                  ? `${step.swatch} ${step.ink}`
                  : "text-muted-foreground border border-dashed"
              } ${
                active
                  ? "ring-foreground ring-offset-card font-semibold ring-2 ring-offset-1"
                  : "group-hover:ring-foreground/40 group-hover:ring-2"
              }`}
            >
              {day.getDate()}
            </span>
            <span
              aria-hidden
              className={`size-1.5 rounded-full ${unusual ? "bg-foreground" : ""}`}
            />
          </button>
        );
      })}
    </div>
  );
}
// --- dashboard ---

/** The numbers of the axes in the gray of the legends. The chart's own is too
 * faint on a dark card. */
const AXIS_INK = { fill: "var(--muted-foreground)" };

/** A card of the Dashboard workspace: icon and title, then source and period. */
function Widget({
  icon: Icon,
  title,
  source = "Google travel times",
  period,
  note,
  actions,
  uses = [],
  className,
  children,
}: {
  icon: LucideIcon;
  title: string;
  source?: string;
  /** What the card covers, when it is not the chosen day. */
  period?: string;
  note?: string;
  actions?: React.ReactNode;
  /** The filters that change this card, besides the day and direction. */
  uses?: FilterField[];
  className?: string;
  children: React.ReactNode;
}) {
  const { day } = useView();
  return (
    <section
      aria-label={title}
      className={`bg-card text-card-foreground flex min-w-0 flex-col rounded-xl border ${className ?? ""}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-3 pt-3">
        <div className="min-w-0">
          <h3 className="flex gap-2 text-sm font-medium">
            {/* With the first line, where a title needs two. */}
            <Icon
              aria-hidden
              className="text-muted-foreground mt-0.5 size-4 shrink-0"
            />
            {title}
          </h3>
          <p className="text-muted-foreground mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
            <span className="flex items-center gap-1.5">
              <Database aria-hidden className="size-3.5 shrink-0" />
              {source}
            </span>
            <span className="flex items-center gap-1.5">
              <CalendarRange aria-hidden className="size-3.5 shrink-0" />
              {period ?? shortDay.format(day)}
            </span>
            {note ? <span>{note}</span> : null}
          </p>
          <CardFilters card={title} uses={["direction", ...uses]} />
        </div>
        {actions}
      </div>
      <div className="flex min-h-0 flex-1 flex-col p-3">{children}</div>
    </section>
  );
}

/** One number, how it compares, and its last month as a line. */
function KeyFigure({
  icon,
  title,
  source,
  period,
  uses,
  value,
  label,
  delta,
  good,
  trend,
}: {
  icon: LucideIcon;
  title: string;
  source?: string;
  period?: string;
  uses?: FilterField[];
  value: string;
  label: string;
  /** In words, "+8 min vs usual". */
  delta?: string;
  good?: boolean;
  trend: (number | null)[];
}) {
  const known = trend.filter((v) => v !== null);
  const low = Math.min(...known);
  const high = Math.max(...known);
  const points = trend.flatMap((v, i) =>
    v === null
      ? []
      : [
          `${((i / (trend.length - 1 || 1)) * 100).toFixed(1)},${(36 - ((v - low) / (high - low || 1)) * 32).toFixed(1)}`,
        ],
  );
  return (
    <Widget
      icon={icon}
      title={title}
      source={source}
      period={period}
      uses={uses}
    >
      {/* The number is beside its line, so the card stays low. Three in a row on
          a tablet, or in half of a wide screen, are too narrow for that. */}
      <div className="flex flex-1 items-center justify-between gap-4 @3xl:flex-col @3xl:items-start @3xl:gap-2 @5xl:flex-row @5xl:items-center @5xl:gap-4 @7xl:flex-col @7xl:items-start @7xl:gap-2">
        <div className="flex min-w-0 flex-col items-start gap-1">
          <p
            className={
              value.length > 9
                ? "text-muted-foreground py-1.5 text-base font-medium @5xl:text-lg"
                : "text-primary-ink text-3xl font-semibold tracking-tight tabular-nums"
            }
          >
            {value}
          </p>
          <p className="text-muted-foreground text-xs">{label}</p>
          {delta ? (
            <p
              className={`rounded-full px-1.5 py-0.5 text-xs font-medium tabular-nums ${good === undefined ? "bg-muted text-muted-foreground" : good ? "bg-success-ink/5 text-success-ink dark:bg-success-ink/10" : "bg-destructive-ink/3 text-destructive-ink dark:bg-destructive-ink/10"}`}
            >
              {delta}
            </p>
          ) : null}
        </div>
        <div className="w-2/5 shrink-0 text-center @3xl:w-full @5xl:w-2/5 @7xl:w-full">
          <svg
            aria-hidden
            viewBox="0 0 100 38"
            preserveAspectRatio="none"
            className="mt-1 h-10 w-full"
          >
            <polyline
              points={points.join(" ")}
              fill="none"
              strokeWidth={1.5}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              className="stroke-primary"
            />
          </svg>
          <p className="text-muted-foreground text-xs">
            Last {trend.length} days
          </p>
        </div>
      </div>
    </Widget>
  );
}

const NAMES = {
  gp: { label: "GP lanes" },
  express: { label: "Express lanes" },
};
/** Only the lanes the filter left in the chart. */
const LaneKeys = ({ narrowing }: { narrowing: Narrowing }) => (
  <div className="text-muted-foreground flex gap-4 text-xs">
    {keepsLane(narrowing, "gp") ? (
      <Key swatch="bg-muted-foreground h-0.5">GP lanes</Key>
    ) : null}
    {keepsLane(narrowing, "express") ? (
      <Key swatch="bg-primary h-0.5">Express lanes</Key>
    ) : null}
  </div>
);
const count = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

type Row = Record<string, number | number[]>;
/** What a chart says under the pointer: a time, then one line per series. */
function Reading({
  active,
  payload,
  title,
  lines,
}: {
  active?: boolean;
  payload?: { payload?: Row }[];
  title: (row: Row) => string;
  lines: (row: Row) => [string, string][];
}) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  return (
    <div className="bg-popover text-popover-foreground grid gap-1 rounded-lg border px-3 py-2 text-xs shadow-md">
      <span className="font-medium">{title(row)}</span>
      {lines(row).map(([name, value]) => (
        <span key={name} className="flex justify-between gap-4 tabular-nums">
          <span className="text-muted-foreground">{name}</span>
          {value}
        </span>
      ))}
    </div>
  );
}

/** Slots along the bottom, a label every three hours. */
const timeAxis = (
  <XAxis
    tick={AXIS_INK}
    dataKey="t"
    type="number"
    domain={[0, SLOTS - 1]}
    ticks={[0, 36, 72, 108]}
    tickFormatter={(t: number) => hourName(t / 6)}
    tickLine={false}
    axisLine={false}
  />
);

/** The day in both kinds of lane, as a speed or as a trip time. */
function LanesChart({
  value,
  unit,
  gapName,
  narrowing,
}: {
  value: (rows: number[][], slot: number) => number;
  unit: string;
  gapName: string;
  narrowing: Narrowing;
}) {
  const lanes = (["gp", "express"] as Lane[]).filter((lane) =>
    keepsLane(narrowing, lane),
  );
  const both = lanes.length === 2;
  const { own, slot } = useView();
  const data = React.useMemo(
    () =>
      Array.from({ length: SLOTS }, (_, t) => {
        const gp = value(own.times.gp, t);
        const express = value(own.times.express, t);
        return { t, gp, express, band: [express, gp] };
      }),
    [own, value],
  );
  return (
    <ChartContainer config={NAMES} className="aspect-auto h-56 w-full">
      <ComposedChart
        data={data}
        margin={{ left: 0, right: 8, top: 8, bottom: 0 }}
      >
        <CartesianGrid vertical={false} />
        {timeAxis}
        <YAxis
          tick={AXIS_INK}
          width={28}
          tickLine={false}
          axisLine={false}
          domain={[0, "auto"]}
        />
        <ChartTooltip
          content={
            <Reading
              title={(row) => timePanelsClock(Number(row.t) * 10)}
              lines={(row) => {
                const gp = Math.round(Number(row.gp));
                const express = Math.round(Number(row.express));
                const line = { gp, express };
                return [
                  ...lanes.map((lane): [string, string] => [
                    NAMES[lane].label,
                    `${line[lane]} ${unit}`,
                  ]),
                  ...(both
                    ? ([[gapName, `${Math.abs(express - gp)} ${unit}`]] as [
                        string,
                        string,
                      ][])
                    : []),
                ];
              }}
            />
          }
        />
        {both ? (
          <Area
            dataKey="band"
            stroke="none"
            fill="var(--primary)"
            fillOpacity={0.14}
            isAnimationActive={false}
            activeDot={false}
          />
        ) : null}
        {lanes.map((lane) => (
          <Line
            key={lane}
            dataKey={lane}
            stroke={
              lane === "gp" ? "var(--muted-foreground)" : "var(--primary)"
            }
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        ))}
        <ReferenceLine x={slot} stroke="var(--foreground)" />
      </ComposedChart>
    </ChartContainer>
  );
}

const speedOf = (rows: number[][], slot: number) =>
  (TRIP_MILES / tripTime(rows, slot)) * 3600;
const tripOf = (rows: number[][], slot: number) => tripTime(rows, slot) / 60;

/** The top of the trip chart, in minutes. The longest trips take under 50, so
 * the days share one scale, and the label over the line is clear of the curve. */
const TRIP_TOP = 60;

/** The day's trip times, with the gap of the chosen time drawn on them. */
function TripDayChart({ narrowing }: { narrowing: Narrowing }) {
  const { own, slot, trips } = useView();
  const gp = keepsLane(narrowing, "gp");
  const express = keepsLane(narrowing, "express");
  const both = gp && express;
  const data = React.useMemo(
    () =>
      Array.from({ length: SLOTS }, (_, t) => {
        const gp = tripOf(own.times.gp, t);
        const express = tripOf(own.times.express, t);
        return { t, gp, express, band: [express, gp] };
      }),
    [own],
  );
  const now = data[slot]!;
  const top = Math.max(TRIP_TOP, Math.ceil(now.gp / 15) * 15);
  // Beside the line, on the side with more room.
  const late = slot > SLOTS / 2;
  const label = (value: string, dy: number) => ({
    value,
    position: (late ? "left" : "right") as "left" | "right",
    offset: 8,
    dy,
    fill: "var(--foreground)",
    className: "text-xs font-semibold tabular-nums",
    stroke: "var(--card)",
    strokeWidth: 4,
    style: { paintOrder: "stroke" },
  });
  const dot = { x: slot, r: 0, stroke: "none", fill: "none" };

  return (
    <ChartContainer
      config={NAMES}
      // On a wide screen it is as tall as the cards beside it leave it.
      className="aspect-auto h-52 w-full @3xl:h-72 @7xl:absolute @7xl:inset-0 @7xl:h-auto"
    >
      <ComposedChart
        data={data}
        margin={{ left: 0, right: 8, top: 12, bottom: 0 }}
      >
        <CartesianGrid vertical={false} />
        {timeAxis}
        <YAxis
          tick={AXIS_INK}
          width={28}
          tickLine={false}
          axisLine={false}
          domain={[0, top]}
          ticks={Array.from({ length: top / 15 + 1 }, (_, i) => i * 15)}
        />
        <ChartTooltip
          content={
            <Reading
              title={(row) => timePanelsClock(Number(row.t) * 10)}
              // The same whole minutes as the large number.
              lines={(row) => {
                const at = tripsAt(own, Number(row.t) * 10);
                return [
                  ...(gp ? [["GP lanes", `${at.gp} min`]] : []),
                  ...(express ? [["Express lanes", `${at.express} min`]] : []),
                  ...(both ? [["Saved", `${Math.max(0, at.saved)} min`]] : []),
                ] as [string, string][];
              }}
            />
          }
        />
        {both ? (
          <Area
            dataKey="band"
            stroke="none"
            fill="var(--primary)"
            fillOpacity={0.14}
            isAnimationActive={false}
            activeDot={false}
          />
        ) : null}
        {gp ? (
          <Line
            dataKey="gp"
            stroke="var(--muted-foreground)"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        ) : null}
        {express ? (
          <Line
            dataKey="express"
            stroke="var(--primary)"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        ) : null}
        <ReferenceLine x={slot} stroke="var(--foreground)" />
        {both && trips.saved > 0 ? (
          <ReferenceLine
            segment={[
              { x: slot, y: now.express },
              { x: slot, y: now.gp },
            ]}
            stroke="var(--primary)"
            strokeWidth={6}
            strokeLinecap="round"
          />
        ) : null}
        {gp ? (
          <ReferenceDot
            {...dot}
            y={top}
            label={label(`GP lanes ${trips.gp} min`, 4)}
          />
        ) : null}
        {express ? (
          <ReferenceDot
            {...dot}
            y={now.express}
            label={label(`Express lanes ${trips.express} min`, 18)}
          />
        ) : null}
      </ComposedChart>
    </ChartContainer>
  );
}

/** The answer, large, then where and why in the same words as the map. Beside
 * it, the day it comes from. */
function AnswerCard({ narrowing }: { narrowing: Narrowing }) {
  const answers = useAnswers();
  const { own, slot, trips, measured, data, day, time, direction } = useView();
  const say = (id: string) => answers.find((a) => a.id === id)!.answer;
  const saved = Math.max(0, trips.saved);
  const usual = Math.round(
    (tripTime(own.usual.gp, slot) - tripTime(own.usual.express, slot)) / 60,
  );
  const more = saved - usual;
  return (
    <Widget
      icon={Timer}
      title="Time saved"
      uses={["time", "lanes"]}
      note="Trip time in min, whole trip"
      actions={measured ? <LaneKeys narrowing={narrowing} /> : null}
    >
      <div className="flex flex-1 flex-col gap-5 @3xl:flex-row @3xl:items-center @3xl:gap-6 @7xl:flex-col @7xl:items-stretch @7xl:gap-4">
        <div
          aria-live="polite"
          className="@3xl:w-64 @3xl:shrink-0 @5xl:w-80 @5xl:pl-2 @7xl:grid @7xl:w-auto @7xl:grid-cols-[auto_minmax(0,1fr)] @7xl:items-center @7xl:gap-7"
        >
          <div>
            {measured ? (
              <>
                <h2 className="text-base font-semibold tracking-tight">
                  The express lanes saved{" "}
                  <span className="text-primary-ink block text-6xl leading-[1.1] font-semibold tracking-tighter whitespace-nowrap tabular-nums @5xl:text-[5rem] @7xl:text-6xl">
                    {saved} min
                  </span>
                </h2>
                {/* Less saved is gray: red is only for slower than usual. */}
                <p
                  className={`mt-2 inline-block rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${more > 0 ? "bg-success-ink/5 text-success-ink dark:bg-success-ink/10" : "bg-muted text-muted-foreground"}`}
                >
                  {more === 0 ? "As usual" : `${signed(more, " min")} vs usual`}
                </p>
              </>
            ) : (
              <h2 className="text-muted-foreground text-2xl font-semibold tracking-tight">
                Not measured
              </h2>
            )}
          </div>
          <p className="mt-3 text-sm text-pretty @7xl:mt-0">
            {isSame(day, YESTERDAY) ? "Yesterday" : shortDay.format(day)} at{" "}
            {timePanelsClock(time)},{" "}
            {direction === "north" ? "northbound" : "southbound"}.{" "}
            {measured ? `${say("where")} ` : ""}
            {say("why")} {data.note ?? ""}
          </p>
        </div>
        <div className="min-w-0 @3xl:flex-1 @7xl:relative @7xl:min-h-72 @7xl:*:h-full @7xl:*:content-center">
          {measured ? (
            <TripDayChart narrowing={narrowing} />
          ) : (
            <Missing>{NOT_MEASURED}</Missing>
          )}
        </div>
      </div>
    </Widget>
  );
}

const mean = (values: number[]) =>
  values.reduce((s, v) => s + v, 0) / (values.length || 1);
const signed = (n: number, unit: string) =>
  `${n > 0 ? "+" : n < 0 ? "\u2212" : ""}${Math.abs(n)}${unit}`;

/** The other numbers for the chosen moment, each beside its usual. */
function KeyFigures({ narrowing }: { narrowing: Narrowing }) {
  const { own, data, time, slot, measured, direction } = useView();
  const days = DEBRIEF.slice(-SHOWN_DAYS);

  const faster = (d: View["own"], of: "times" | "usual") =>
    Math.round(speedOf(d[of].express, slot) - speedOf(d[of].gp, slot));
  const incidents = (d: View["own"]) =>
    d.incidents.filter((i) => keepsIncident(narrowing, i)).length;
  const usualIncidents = mean(days.map((d) => incidents(d[direction])));
  const hour = Math.floor(time / 60);
  const share = (d: (typeof days)[number]) =>
    dayOf(d.date) > LAST_COUNTED
      ? null
      : Math.round(
          countsAt({ own: d[direction], data: d, direction }, hour).share * 100,
        );
  const shares = days.map(share);
  const usualShare = Math.round(mean(shares.filter((n) => n !== null)));
  const now = share(data);
  const quicker = faster(own, "times");
  const count = incidents(own);

  return (
    <div className="grid gap-3 @3xl:grid-cols-3 @3xl:gap-4 @7xl:gap-3">
      <KeyFigure
        icon={Gauge}
        title="Express lanes faster by"
        uses={["time"]}
        value={measured ? `${quicker} mph` : "Not measured"}
        label={`Whole trip, at ${timePanelsClock(time)}`}
        delta={
          measured
            ? `${signed(quicker - faster(own, "usual"), " mph")} vs usual`
            : undefined
        }
        good={
          quicker === faster(own, "usual")
            ? undefined
            : quicker > faster(own, "usual")
        }
        trend={days.map((d) =>
          d.tripMeasured ? faster(d[direction], "times") : null,
        )}
      />
      <KeyFigure
        icon={TriangleAlert}
        title="Incidents reported"
        uses={["lanes", "types"]}
        source="Driver reports"
        value={String(count)}
        label="All day"
        delta={`${signed(Math.round((count - usualIncidents) * 10) / 10, "")} vs average`}
        good={count > usualIncidents + 1 ? false : undefined}
        trend={days.map((d) => incidents(d[direction]))}
      />
      <KeyFigure
        icon={Car}
        title="Share in express lanes"
        uses={["time"]}
        source="Google vehicle counts"
        value={now === null ? "Not counted yet" : `${now}%`}
        label={`Of all vehicles, ${hourName(hour)} to ${hourName(hour + 1)}`}
        delta={
          now === null
            ? `${usualShare}% on an average day`
            : `${signed(now - usualShare, " points")} vs average`
        }
        trend={shares}
      />
    </div>
  );
}

const SHOWN_DAYS = 31;

function DaysPanel({ onDayChange }: { onDayChange: (day: Date) => void }) {
  const { data, direction } = useView();
  const all = React.useMemo<DayRow[]>(() => {
    const read = DEBRIEF.map((d) => {
      const own = d[direction];
      const { periods } = readDay(own);
      const minutes = minutesSaved(dayOf(d.date), direction);
      return {
        day: d,
        // The same minutes as the bars in the title's day dropdown.
        gap: minutes === null ? null : { ...bestHour(own), minutes },
        gpSlow: slowMinutes(periods, "gp", ALL_DAY),
        expressSlow: slowMinutes(periods, "express", ALL_DAY),
        incidents: own.incidents.length,
        serious: own.incidents.filter(isSerious).length,
      };
    });
    return read.map((r) => {
      const same = read.filter(
        (o) => isWeekend(o.day.date) === isWeekend(r.day.date),
      );
      const below = same.filter((o) => o.serious < r.serious).length;
      return {
        ...r,
        unusual: r.serious > 1 && below / same.length >= 0.8,
      };
    });
  }, [direction]);

  // The newest month, or the oldest one when the chosen day is before it.
  const recent = all.slice(-SHOWN_DAYS);
  const rows = recent.some((r) => r.day.date === data.date)
    ? recent
    : all.slice(0, SHOWN_DAYS);
  return (
    <Widget
      icon={CalendarDays}
      title="Every day"
      period={`${shortDay.format(dayOf(rows[0]!.day.date))} to ${shortDay.format(dayOf(rows.at(-1)!.day.date))}`}
      note="Most minutes saved each day"
      actions={
        <div className="text-muted-foreground flex flex-wrap gap-x-3 gap-y-1 text-xs">
          {DAY_STEPS.map(({ swatch, name }) => (
            <Key key={name} swatch={swatch}>
              {name}
            </Key>
          ))}
          <Key swatch="border border-dashed">Not measured</Key>
          <Key swatch="bg-foreground size-1.5 rounded-full">
            More serious incidents than usual
          </Key>
        </div>
      }
    >
      <DayStrip
        rows={rows}
        selected={data.date}
        onSelect={(date) => onDayChange(dayOf(date))}
      />
    </Widget>
  );
}

function SlowPanel({
  narrowing,
  onTimeChange,
}: {
  narrowing: Narrowing;
  onTimeChange: (time: number) => void;
}) {
  const { own, direction, slot } = useView();
  const { periods, quiet, incidents } = React.useMemo(() => {
    const day = readDay(own);
    const keep = (list: typeof own.incidents) =>
      list.filter((i) => keepsIncident(narrowing, i));
    return {
      // Narrowed to a kind of incident, only the slow periods beside one stay.
      periods: day.periods
        .filter((p) => keepsLane(narrowing, p.lane))
        .map((p) => ({ ...p, incidents: keep(p.incidents) }))
        .filter((p) => !narrowing.types.length || p.incidents.length),
      quiet: keep(day.quiet),
      incidents: keep(own.incidents),
    };
  }, [own, narrowing]);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const selected = periods.find((p) => p.id === selectedId) ?? null;
  const panel = React.useRef<HTMLDivElement>(null);
  const toSlot = React.useCallback(
    (next: number) => onTimeChange(next * 10),
    [onTimeChange],
  );
  const open = (period: SlowPeriod) => {
    setSelectedId(period.id);
    toSlot(period.worstSlot);
    // Below the grid on a narrow screen, the detail would open out of sight.
    if (
      panel.current &&
      panel.current.getBoundingClientRect().top > window.innerHeight * 0.8
    )
      panel.current.scrollIntoView({ block: "start" });
  };

  return (
    <Widget
      icon={Grid3x3}
      title="Where it was slower than usual"
      uses={["lanes", "types"]}
      note="A jam that happens every day stays blank"
      // Isolated, so its layers stay under the bars.
      className="isolate"
    >
      <div className="-mx-3 -mb-3 grid border-t @5xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 p-3 pt-4">
          <RoadGrid
            day={own}
            direction={direction}
            periods={periods}
            incidents={incidents}
            span={ALL_DAY}
            hour={null}
            cursor={slot}
            onCursor={toSlot}
            selected={selectedId}
            onSelect={open}
          />
          <div className="text-muted-foreground mt-3 flex flex-wrap gap-x-4 gap-y-1.5 border-t pt-3 text-xs">
            <span>Over the usual:</span>
            {SLOW_STEPS.map((s) => (
              <Key key={s.label} swatch={s.className}>
                {s.label}
              </Key>
            ))}
            <Key swatch="bg-card border">GP lanes</Key>
            <Key swatch="bg-primary/15">Express lanes</Key>
            {(["enter", "leave"] as const).map((kind) => (
              <span key={kind} className="inline-flex items-center gap-1.5">
                <AccessArrow kind={kind} direction={direction} />
                {ACCESS_TEXT[kind]}
              </span>
            ))}
          </div>
        </div>
        <div
          ref={panel}
          className="relative min-w-0 scroll-mt-28 border-t @5xl:border-t-0 @5xl:border-l"
        >
          {/* As tall as the road, and no taller: a long list scrolls. */}
          <div className="p-4 @5xl:absolute @5xl:inset-0 @5xl:overflow-y-auto">
            {selected ? (
              <PeriodDetail
                period={selected}
                day={own}
                direction={direction}
                onBack={() => setSelectedId(null)}
              />
            ) : (
              <PeriodList
                periods={periods}
                quiet={quiet}
                direction={direction}
                onSelect={open}
                emptyText={
                  narrowing.lanes.length || narrowing.types.length
                    ? "No slow period matches these filters."
                    : "Every stretch ran as usual all day."
                }
              />
            )}
          </div>
        </div>
      </div>
    </Widget>
  );
}

/** Invented: how busy each piece of road is, south to north. */
const BUSY = [0.86, 0.95, 1, 0.97, 0.93, 0.85, 0.72, 0.62, 0.5];

function VehiclesPanels({ onDayChange }: { onDayChange: (day: Date) => void }) {
  const view = useView();
  if (view.day > LAST_COUNTED)
    return (
      <Widget icon={Car} title="Vehicles" source="Google vehicle counts">
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <p className="text-muted-foreground max-w-md text-sm">
            Vehicle counts arrive about four days late, so{" "}
            {shortDay.format(view.day)} has none yet.
          </p>
          <Button
            variant="outline"
            className="pointer-coarse:h-11"
            onClick={() => onDayChange(LAST_COUNTED)}
          >
            Go to {shortDay.format(LAST_COUNTED)}
          </Button>
        </div>
      </Widget>
    );
  return <Vehicles view={view} />;
}

function Vehicles({ view }: { view: View }) {
  const now = Math.floor(view.time / 60);
  const hours = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    share: countsAt(view, hour).share * 100,
  }));
  const at = countsAt(view, now);
  // North at the top, as in the road above.
  const pieces = view.pieces
    .map((piece, i) => ({
      name: piece.name,
      express: at.express * BUSY[i]!,
      gp: at.gp * BUSY[i]!,
    }))
    .reverse();
  const most = Math.max(...pieces.map((p) => p.express + p.gp));

  return (
    <div className="grid gap-4 @4xl:grid-cols-2">
      <Widget
        icon={ChartColumn}
        title="Share of vehicles in the express lanes"
        source="Google vehicle counts"
      >
        <ChartContainer
          config={{ share: { label: "Express lanes" } }}
          className="aspect-auto h-64 w-full"
        >
          <BarChart
            data={hours}
            margin={{ left: 0, right: 0, top: 8, bottom: 0 }}
          >
            <CartesianGrid vertical={false} />
            <XAxis
              tick={AXIS_INK}
              dataKey="hour"
              ticks={[0, 6, 12, 18]}
              tickFormatter={hourName}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              tick={AXIS_INK}
              width={36}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v: number) => `${v}%`}
            />
            <ChartTooltip
              cursor={{ fill: "var(--muted)" }}
              content={
                <Reading
                  title={(row) =>
                    `${hourName(Number(row.hour))} to ${hourName(Number(row.hour) + 1)}`
                  }
                  lines={(row) => [
                    ["Express lanes", `${Math.round(Number(row.share))}%`],
                  ]}
                />
              }
            />
            <Bar
              dataKey="share"
              isAnimationActive={false}
              shape={(bar: {
                x?: number;
                y?: number;
                width?: number;
                height?: number;
                payload?: { hour: number };
              }) => (
                <rect
                  x={bar.x}
                  y={bar.y}
                  width={bar.width}
                  height={bar.height}
                  rx={2}
                  fill="var(--primary)"
                  fillOpacity={bar.payload?.hour === now ? 1 : 0.5}
                />
              )}
            />
          </BarChart>
        </ChartContainer>
      </Widget>
      <Widget
        icon={ChartNoAxesColumn}
        title="Estimated vehicles by stretch"
        uses={["time"]}
        source="Google vehicle counts"
        note={`${hourName(now)} to ${hourName(now + 1)}`}
        actions={
          <div className="text-muted-foreground flex gap-4 text-xs">
            <Key swatch="bg-primary">Express lanes</Key>
            <Key swatch="bg-muted-foreground/45">GP lanes</Key>
          </div>
        }
      >
        <ul className="space-y-1.5 text-xs">
          {pieces.map(({ name, express, gp }) => (
            <li
              key={name}
              title={`${name}: ${count.format(express)} in the express lanes, ${count.format(gp)} in the GP lanes`}
              className="grid grid-cols-[8.5rem_minmax(0,1fr)_2.75rem] items-center gap-2 @xl:grid-cols-[13rem_minmax(0,1fr)_2.75rem]"
            >
              <span className="truncate">{name}</span>
              <span className="flex h-5 gap-0.5">
                <span
                  className="bg-primary rounded-l-[2px]"
                  style={{ width: `${(express / most) * 100}%` }}
                />
                <span
                  className="bg-muted-foreground/45 rounded-r-[2px]"
                  style={{ width: `${(gp / most) * 100}%` }}
                />
              </span>
              <span className="text-right font-medium tabular-nums">
                {count.format(express + gp)}
                <span className="sr-only">
                  {" "}
                  vehicles, {count.format(express)} in the express lanes
                </span>
              </span>
            </li>
          ))}
        </ul>
      </Widget>
    </div>
  );
}

function Dashboard(props: FilterBarProps) {
  const { narrowing, onDayChange, onTimeChange } = props;
  const { data, direction, measured } = useView();
  const root = React.useRef<HTMLDivElement>(null);
  const phone = usePhone(root);
  return (
    <NarrowingContext.Provider value={narrowing}>
      {/* Stays in reach at the top. On a phone, in a tray at the bottom. */}
      {phone ? null : (
        <div className="bg-muted dark:bg-background sticky top-14 z-20 px-6 pt-4 pb-3">
          <FilterBar {...props} />
        </div>
      )}
      <div
        ref={root}
        className="flex-1 space-y-4 px-4 pt-4 pb-4 @3xl:pt-0 @3xl:px-6 @3xl:pb-6"
      >
        {/* Two halves on a wide screen. Narrower, one under the other. */}
        <div className="grid gap-4 @7xl:grid-cols-2">
          <AnswerCard narrowing={narrowing} />
          <div className="flex min-w-0 flex-col gap-4">
            <KeyFigures narrowing={narrowing} />
            <Widget
              icon={ChartLine}
              title="Speed through the day"
              className="flex-1"
              uses={["lanes"]}
              note="mph, whole trip"
              actions={<LaneKeys narrowing={narrowing} />}
            >
              {measured ? (
                <LanesChart
                  value={speedOf}
                  unit="mph"
                  gapName="Difference"
                  narrowing={narrowing}
                />
              ) : (
                <Missing>{NOT_MEASURED}</Missing>
              )}
            </Widget>
          </div>
        </div>
        <DaysPanel onDayChange={onDayChange} />
        <SlowPanel
          // Another day is another replay, with nothing chosen in it.
          key={`${data.date}-${direction}`}
          narrowing={narrowing}
          onTimeChange={onTimeChange}
        />
        <VehiclesPanels onDayChange={onDayChange} />
      </div>
      {phone ? <FilterTray {...props} /> : null}
    </NarrowingContext.Provider>
  );
}
// --- address ---

type AddressMoment = { day: Date; time: number; direction: Direction };

/** Only what the address says and the page has. The rest stays as it opens. */
function readAddress(): Partial<AddressMoment> {
  const asked = new URLSearchParams(window.location.search);
  const moment: Partial<AddressMoment> = {};
  const day = asked.get("day") ?? "";
  if (/^\d{4}-\d\d-\d\d$/.test(day) && debriefOf(dayOf(day)))
    moment.day = dayOf(day);
  const [, hour, minute] =
    /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(asked.get("time") ?? "") ?? [];
  if (hour && minute) moment.time = Number(hour) * 60 + Number(minute);
  const direction = asked.get("direction");
  if (direction === "north" || direction === "south")
    moment.direction = direction;
  return moment;
}

const two = (n: number) => String(n).padStart(2, "0");

function useMomentInAddress(
  { day, time, direction }: AddressMoment,
  onRead: (moment: Partial<AddressMoment>) => void,
  on: boolean,
) {
  const read = React.useRef(onRead);
  read.current = onRead;
  // Before the first paint, so another moment does not flash by.
  React.useLayoutEffect(() => {
    if (on) read.current(readAddress());
  }, [on]);

  // The day is always written, also when it is yesterday: tomorrow the same
  // address must still open today's moment. It replaces the entry, so Back
  // leaves the page, and waits for the slider to rest, because browsers refuse
  // many changes in a row.
  React.useEffect(() => {
    if (!on) return;
    const wait = setTimeout(() => {
      const url = new URL(window.location.href);
      url.searchParams.set("day", isoOf(day));
      url.searchParams.set("direction", direction);
      url.searchParams.delete("time");
      // By hand: the colon needs no code in an address, and reads better.
      url.search += `&time=${two(Math.floor(time / 60))}:${two(time % 60)}`;
      window.history.replaceState(window.history.state, "", url);
    }, 250);
    return () => clearTimeout(wait);
  }, [day, time, direction, on]);
}
// --- blue primary ---
/**
 * Blue in place of the brand's teal, in this workspace only. The design system
 * has no blue theme, so these are its own blue ramp at the steps the teal has
 * today. One exception: in the dark the fill is 600 and not 700, because lines
 * and bars in 700 are too faint on the dark card.
 *
 * Dropdowns and dialogs are drawn at the end of the page, outside the
 * workspace, so they are named here too. Nothing else on the page changes.
 */
const CSS = `
[data-slot=rearview-mirror-workspace],
body:has([data-slot=rearview-mirror-workspace]) > [data-base-ui-portal] {
  --primary: #1d4ed8;
  --primary-ink: #1d4ed8;
  --selected: #1d4ed8;
  --sidebar-primary: #1d4ed8;
  --sidebar-primary-ink: #1d4ed8;
  --chart-1: #2563eb;
  --chart-2: #1d4ed8;
  --chart-3: #1e40af;
  --chart-4: #1e3a8a;
  --chart-5: #172554;
}
.dark [data-slot=rearview-mirror-workspace],
.dark body:has([data-slot=rearview-mirror-workspace]) > [data-base-ui-portal] {
  --primary: #2563eb;
  --primary-ink: #60a5fa;
  --selected: #2563eb;
  --sidebar-primary: #2563eb;
  --sidebar-primary-ink: #60a5fa;
  --chart-1: #bfdbfe;
  --chart-2: #93c5fd;
  --chart-3: #60a5fa;
  --chart-4: #3b82f6;
  --chart-5: #2563eb;
}`;

function BluePrimary() {
  return <style data-blue-primary="">{CSS}</style>;
}
// --- workspace ---

const inBar = (Icon: typeof MapIcon, name: string) => (
  <span aria-hidden className="flex items-center gap-1.5">
    <Icon className="size-4" />
    {/* The words need the room only a wide bar has. */}
    <span className="hidden @5xl:inline">{name}</span>
  </span>
);
const MODES = [
  { value: "map", label: "Map", icon: inBar(MapIcon, "Map") },
  {
    value: "dashboard",
    label: "Dashboard",
    icon: inBar(LayoutDashboard, "Dashboard"),
  },
];

/**
 * The whole screen for the tool, and back.
 *
 * The page itself goes full screen, not the tool's element: menus and dialogs
 * are drawn at the end of the page, and the browser would hide them. The tool
 * then covers the page. Where the browser has no full screen, as on an iPhone,
 * covering the page is all that happens.
 */
function useFullScreen(root: React.RefObject<HTMLElement | null>) {
  const [full, setFull] = React.useState(false);
  // Where the page was: without the tool in it, it is shorter and moves.
  const scrolled = React.useRef(0);

  React.useLayoutEffect(() => {
    const element = root.current;
    if (!full || !element) return;

    // The covered page keeps still, and out of reach of the keyboard.
    const covered: HTMLElement[] = [];
    for (
      let at: HTMLElement = element;
      at.parentElement && at !== document.body;
      at = at.parentElement
    )
      for (const other of at.parentElement.children)
        if (other !== at && other instanceof HTMLElement && !other.inert) {
          other.inert = true;
          covered.push(other);
        }
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = "hidden";

    const onChange = () => {
      if (!document.fullscreenElement) setFull(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) setFull(false);
    };
    document.addEventListener("fullscreenchange", onChange);
    element.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      element.removeEventListener("keydown", onKey);
      covered.forEach((other) => (other.inert = false));
      document.documentElement.style.overflow = overflow;
      if (document.fullscreenElement) void document.exitFullscreen();
      requestAnimationFrame(() =>
        window.scrollTo({ top: scrolled.current, behavior: "instant" }),
      );
    };
  }, [full, root]);

  const toggle = () => {
    if (full) return setFull(false);
    scrolled.current = window.scrollY;
    setFull(true);
    // Refused or missing: the tool still covers the page.
    document.documentElement.requestFullscreen?.().catch(() => {});
  };
  return [full, toggle] as const;
}

/** Explains only what is on the page. Each new piece adds its own entry. */
function HowItWorks({ shares }: { shares: boolean }) {
  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            variant="outline"
            size="icon"
            className="pointer-coarse:size-11"
            aria-label="How it works"
            title="How it works"
          />
        }
      >
        <CircleHelp />
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>How it works</DialogTitle>
          <DialogDescription>
            Rearview Mirror looks back at one moment on the I-77 Express Lanes.
          </DialogDescription>
        </DialogHeader>
        <dl className="[&_dd]:text-muted-foreground space-y-4 text-sm [&_dd]:mt-1 [&_dt]:font-medium">
          <div>
            <dt>The two kinds of lane</dt>
            <dd>
              Drivers pay a toll to use the express lanes, beside the central
              barrier. The GP (general purpose) lanes are the regular ones
              outside them, and they are free.
            </dd>
          </div>
          <div>
            <dt>Where the times come from</dt>
            <dd>
              Google travel times, measured every 10 minutes. All times are
              local to the road.
            </dd>
          </div>
          <div>
            <dt>What you see first</dt>
            <dd>
              Yesterday going north, at the time when the express lanes were
              furthest ahead of the GP lanes. Under the answer is the best
              moment of the other direction: click it to go there. Change the
              day, time or direction on the timeline.
            </dd>
          </div>
          {shares ? (
            <div>
              <dt>Sharing a moment</dt>
              <dd>
                The address of the page keeps the day, time and direction. Copy
                it from your browser to send someone what you see.
              </dd>
            </div>
          ) : null}
          <div>
            <dt>Map and dashboard</dt>
            <dd>
              The map is the quick check: one question at a time, answered on
              the road. The dashboard is the advanced view, with every chart.
              Both show the same day, time and direction. Choose them on the
              timeline under the map, and in the filters on the dashboard.
            </dd>
          </div>
          <div className="md:hidden">
            <dt>On a phone</dt>
            <dd>
              The arrows at the top go from one question to the next. Touch the
              question to see all four. Pull up the panel at the bottom for the
              chart, and touch anything on the road to read more about it there.
              On the dashboard, that panel has the filters.
            </dd>
          </div>
          <div>
            <dt>The colours on the road</dt>
            <dd>
              Blue is the express lanes. For the time saved, each part of them
              has its own minutes, and the blue gets stronger with them.
              Rounded, they add up to the total. Gray is the GP lanes. For the
              other questions they are red where they were slower than usual by
              a minute or more: slower than on 9 days out of 10 at that hour.
              They are dark gray where they were under 35 mph, but that is
              usual.
            </dd>
          </div>
          <div>
            <dt>More detail on the map</dt>
            <dd>
              Click a symbol or a label on the road to read more about it in its
              own panel. Rush hour is what a normal day like this one already
              adds to the trip. Incidents are reported by drivers, so one near a
              slowdown did not always cause it.
            </dd>
          </div>
          <div>
            <dt>The colours when you pick a day</dt>
            <dd>
              The stronger the colour, the more time the express lanes saved
              over the GP lanes that day, in the chosen direction. It counts the
              best moment of the day.
            </dd>
          </div>
          <div>
            <dt>The timeline</dt>
            <dd>
              The whole day, from midnight to midnight, drawn for the question
              you picked. Slide along it and the map follows. The list at its
              top right goes to a key moment or a part of the day, and a band
              shows where that part starts and ends. Scroll on it, or pinch, to
              see less of the day in more detail, down to the minute an incident
              was first reported. The dots are the measured times.
            </dd>
          </div>
        </dl>
      </DialogContent>
    </Dialog>
  );
}

export function RearviewMirrorWorkspace({
  className,
  navSlot,
  keepInAddress = false,
}: {
  className?: string;
  /** Where the application puts its menu button, before the tool's name. */
  navSlot?: React.ReactNode;
  /**
   * Keeps the day, time, direction and view in the page's address, so a link
   * opens the same moment. Off by default: the address belongs to the page.
   */
  keepInAddress?: boolean;
}) {
  const [day, setDay] = React.useState(YESTERDAY);
  const [time, setTime] = React.useState(OPENING_TIME);
  const [direction, setDirection] = React.useState<Direction>("north");
  const [mode, setMode] = React.useState("map");
  // In the address, so a link can open either one.
  React.useEffect(() => {
    if (keepInAddress && window.location.hash === "#dashboard")
      setMode("dashboard");
  }, [keepInAddress]);
  useMomentInAddress(
    { day, time, direction },
    (moment) => {
      if (moment.day) setDay(moment.day);
      if (moment.time !== undefined) setTime(moment.time);
      if (moment.direction) setDirection(moment.direction);
    },
    keepInAddress,
  );
  const [narrowing, setNarrowing] = React.useState<Narrowing>(EVERYTHING);
  const root = React.useRef<HTMLDivElement>(null);
  const [full, toggleFull] = useFullScreen(root);
  const main = React.useRef<HTMLElement>(null);
  const switchMode = (next: string) => {
    setMode(next);
    if (keepInAddress) window.history.replaceState(null, "", `#${next}`);
    main.current?.scrollTo(0, 0);
  };
  const view = React.useMemo(
    () => viewOf(day, direction, time),
    [day, direction, time],
  );
  const { own, measured } = view;
  const timeData = React.useMemo(
    () => ({
      saved: (at: number) => savedAt(own, at),
      moments: momentsOf(own),
      measured,
    }),
    [own, measured],
  );
  return (
    <div
      ref={root}
      data-slot="rearview-mirror-workspace"
      className={cn(
        "bg-background border-border relative isolate flex h-[max(480px,75svh)] w-full overflow-hidden rounded-xl border md:h-[700px] lg:h-[760px]",
        className,
        full && "fixed inset-0 z-50 h-dvh! w-full! rounded-none! border-0!",
      )}
    >
      <BluePrimary />
      <ViewContext.Provider value={view}>
        {/* `relative` keeps the texts for screen readers, which are placed on
            their own, inside what scrolls. Without it they made the page itself
            taller than the window, with nothing drawn in the rest. */}
        <main
          ref={main}
          className="bg-muted dark:bg-background @container relative flex min-w-0 flex-1 flex-col overflow-y-auto"
        >
          <ToolBand
            // Equal sides keep the title in the true centre. Without the room for
            // one row, it takes a second one inside the same white block.
            className="bg-card border-border sticky top-0 z-30 grid h-auto shrink-0 grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-0 @[23rem]:gap-x-4 py-1.5 @3xl:h-14 @3xl:grid-cols-[minmax(max-content,1fr)_auto_minmax(max-content,1fr)] @3xl:py-0"
            nav={
              <div className="flex h-10 min-w-0 items-center gap-2">
                {navSlot}
                <ToolBandTitle>Rearview Mirror</ToolBandTitle>
              </div>
            }
            actions={
              <div className="flex items-center gap-1 @[23rem]:gap-2">
                <SegmentedControl
                  aria-label="Mode"
                  items={MODES}
                  value={mode}
                  onValueChange={switchMode}
                  className="h-9 w-auto pointer-coarse:h-11 [&>label]:h-full [&>label]:flex-auto [&>label]:px-1.5 [&>label]:py-0 @[23rem]:[&>label]:px-2.5"
                />
                <HowItWorks shares={keepInAddress} />
                <Button
                  variant="outline"
                  size="icon"
                  className="pointer-coarse:size-11"
                  aria-label={full ? "Exit full screen" : "Full screen"}
                  title={full ? "Exit full screen" : "Full screen"}
                  onClick={toggleFull}
                >
                  {full ? <Minimize /> : <Maximize />}
                </Button>
              </div>
            }
          >
            <span aria-hidden className="hidden @3xl:block" />
          </ToolBand>
          {/* Kept behind the dashboard: a map takes seconds to load again. */}
          <div className={mode === "map" ? "flex flex-1 flex-col" : "hidden"}>
            <TimeDataContext.Provider value={timeData}>
              <MapLayout
                shown={mode === "map"}
                onGo={(to, at) => {
                  setDirection(to);
                  setTime(at);
                }}
                timeline={{
                  place: "floating",
                  render: (question, tray) => (
                    <Timeline
                      tray={tray}
                      question={question}
                      onDayChange={setDay}
                      onTimeChange={setTime}
                      onDirectionChange={setDirection}
                    />
                  ),
                }}
              />
            </TimeDataContext.Provider>
          </div>
          {mode === "dashboard" ? (
            <TimeDataContext.Provider value={timeData}>
              <Dashboard
                day={day}
                time={time}
                direction={direction}
                narrowing={narrowing}
                incidents={own.incidents}
                onDayChange={setDay}
                onTimeChange={setTime}
                onDirectionChange={setDirection}
                onNarrowingChange={setNarrowing}
              />
            </TimeDataContext.Provider>
          ) : null}
        </main>
      </ViewContext.Provider>
    </div>
  );
}

export default RearviewMirrorWorkspace;
