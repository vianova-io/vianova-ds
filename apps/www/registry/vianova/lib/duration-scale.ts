/**
 * Stops, formatting and parsing for a duration column.
 *
 * A duration is a number, and filtering it as one works right up to the moment
 * someone has to read it: `240` is four hours, but nobody sees that, and a
 * track spaced in true minutes squeezes everything under an hour into about 4%
 * of its width on a day of data and about 1% on a month of it. So the slider
 * stays linear and integer, and this module supplies the values those integers
 * index -- coarser as the numbers grow, the way people already talk about time.
 *
 * Nothing here imports React: the same stops format a saved view on the server.
 */

/** The unit a column's raw values are stored in. */
export type DurationUnit = "s" | "min" | "h";

/** Minutes per unit. Minutes are the internal currency everywhere below. */
const PER_UNIT: Record<DurationUnit, number> = { s: 1 / 60, min: 1, h: 60 };

export const toMinutes = (value: number, unit: DurationUnit = "min") => value * PER_UNIT[unit];
export const fromMinutes = (minutes: number, unit: DurationUnit = "min") => minutes / PER_UNIT[unit];

const HOUR = 60;
const DAY = 24 * HOUR;

/**
 * How far apart two stops are at a given magnitude.
 *
 * Quarter-hours below an hour, hours below a day, days above it. The jumps are
 * where the unit a reader would say out loud changes, which is also where the
 * track draws a tick -- the two have to agree or the ticks look arbitrary.
 */
function stepAt(minutes: number): number {
  if (minutes < HOUR) return 15;
  if (minutes < DAY) return HOUR;
  return DAY;
}

/** The largest stop at or below `minutes`. */
const snapDown = (minutes: number) => {
  const step = stepAt(minutes);
  return Math.floor(minutes / step) * step;
};

/**
 * Every value the slider can land on, in minutes, ascending.
 *
 * Starts at the stop below `min` and runs until one stop is at or past `max`,
 * so both ends of the data are always reachable. On a staging range of 0-338
 * minutes that is ten stops: 0 15 30 45 1h 2h 3h 4h 5h 6h.
 */
export function durationStops(min: number, max: number): number[] {
  const lo = snapDown(Math.max(0, Math.min(min, max)));
  const hi = Math.max(lo, max);

  const stops: number[] = [];
  let value = lo;
  // A guard rather than a `while (true)`: a NaN bound would otherwise spin
  // forever inside a render.
  for (let i = 0; i < 2000; i += 1) {
    stops.push(value);
    if (value >= hi) break;
    value += stepAt(value);
  }
  return stops;
}

/** Indices where the step size changes, plus both ends -- where ticks go. */
export function zoneBreaks(stops: number[]): number[] {
  if (stops.length === 0) return [];
  const breaks = [0];
  for (let i = 1; i < stops.length; i += 1) {
    if (stepAt(stops[i]!) !== stepAt(stops[i - 1]!)) breaks.push(i);
  }
  const last = stops.length - 1;
  if (breaks[breaks.length - 1] !== last) breaks.push(last);
  return breaks;
}

/** The thresholds worth a one-tap shortcut, in the order they are offered. */
const PRESET_CANDIDATES = [30, HOUR, 4 * HOUR, DAY, 7 * DAY];

/**
 * Up to four presets, chosen from the stops rather than invented.
 *
 * A preset the slider cannot represent would move the thumb somewhere the pill
 * does not claim, so membership in `stops` is the test, not range.
 */
export function durationPresets(stops: number[]): number[] {
  const available = new Set(stops);
  return PRESET_CANDIDATES.filter((value) => available.has(value)).slice(0, 4);
}

/**
 * A duration as a reader would say it: `50min`, `1h32`, `4h`, `1d2h`, `2d`.
 *
 * Never `0h50`, and never minutes once the value is past a day -- at that size
 * the minutes are noise, and carrying them makes two labels differ by digits
 * nobody is choosing between.
 */
export function formatDuration(minutes: number): string {
  const total = Math.round(minutes);
  if (!Number.isFinite(total) || total <= 0) return "0";
  if (total < HOUR) return `${total}min`;

  if (total < DAY) {
    const hours = Math.floor(total / HOUR);
    const rest = total % HOUR;
    return rest === 0 ? `${hours}h` : `${hours}h${String(rest).padStart(2, "0")}`;
  }

  let days = Math.floor(total / DAY);
  let hours = Math.round((total - days * DAY) / HOUR);
  if (hours === 24) {
    days += 1;
    hours = 0;
  }
  return hours === 0 ? `${days}d` : `${days}d${hours}h`;
}

const TOKEN = /(\d+(?:[.,]\d+)?)\s*(d|h|min|m|s)?/g;

/**
 * Reads back anything `formatDuration` writes, and the shorthands people try.
 *
 * `90`, `90min`, `1h15`, `1h 15m`, `1d2h`, `45s` all work. A number with no
 * unit at all is read in the column's own unit, because that is what the
 * reader sees in the data; a number trailing an `h` or a `d` is read as the
 * next unit down, which is how `1h15` means an hour and a quarter and not an
 * hour and fifteen hours.
 *
 * Returns minutes, or null when there is nothing to read -- the caller reverts
 * the field rather than writing a filter nobody asked for.
 */
export function parseDuration(text: string, sourceUnit: DurationUnit = "min"): number | null {
  const input = text.trim().toLowerCase();
  if (!input) return null;
  // The only letters any accepted spelling uses: d, h, min, m, s.
  if (!/^[\d\s.,dhmins]+$/.test(input)) return null;

  TOKEN.lastIndex = 0;
  let total = 0;
  let found = false;
  let previous: "d" | "h" | "min" | "s" | null = null;

  for (let match = TOKEN.exec(input); match !== null; match = TOKEN.exec(input)) {
    const amount = Number(match[1]!.replace(",", "."));
    if (!Number.isFinite(amount)) return null;

    let unit = match[2] as "d" | "h" | "min" | "m" | "s" | undefined;
    if (unit === "m") unit = "min";

    let resolved: "d" | "h" | "min" | "s";
    if (unit) {
      resolved = unit;
    } else if (previous === "d") {
      resolved = "h";
    } else if (previous === "h") {
      resolved = "min";
    } else {
      resolved = sourceUnit === "s" ? "s" : sourceUnit === "h" ? "h" : "min";
    }

    total +=
      resolved === "d" ? amount * DAY : resolved === "h" ? amount * HOUR : resolved === "s" ? amount / 60 : amount;
    previous = resolved;
    found = true;
  }

  return found ? total : null;
}

/**
 * Where a value sits on the stops, as a fractional index.
 *
 * A slider driven in index space needs this rather than the nearest stop. A
 * reader who types 1h15 on a scale that steps by the hour gets 1h15 -- the
 * value is not rounded to a stop -- so the thumb has to be drawn between the
 * 1h and 2h stops, at 1.25, or it would sit on 1h and contradict the number in
 * the box beside it.
 *
 * Out of range clamps to an end, so a bound the data cannot reach is still
 * drawn somewhere real.
 */
export function stopPosition(stops: number[], value: number): number {
  const top = stops.length - 1;
  if (top < 0) return 0;
  if (value <= stops[0]!) return 0;
  if (value >= stops[top]!) return top;

  for (let i = 0; i < top; i += 1) {
    const low = stops[i]!;
    const high = stops[i + 1]!;
    if (value <= high) {
      // Two identical stops would divide by zero; there is no position
      // between them to report anyway.
      return high === low ? i : i + (value - low) / (high - low);
    }
  }
  return top;
}

/* -------------------------------------------------------------------------
 * The slot a column type fills
 * ---------------------------------------------------------------------- */

/**
 * What a column hands the slider so the slider needs to know nothing about it.
 *
 * `number` fills this with evenly spaced stops and `String`, so one code path
 * serves both and currency, distance or percent can be added later without
 * touching the control.
 */
export type ColumnScale = {
  /** Sorted, in the column's source unit. */
  stops: number[];
  format: (value: number) => string;
  /** A subset of `stops`. */
  presets: number[];
  /** Indices of `stops` that deserve a tick. */
  ticks: number[];
};

export function durationScale(min: number, max: number, unit: DurationUnit = "min"): ColumnScale {
  const stops = durationStops(toMinutes(min, unit), toMinutes(max, unit));
  return {
    stops: stops.map((minutes) => fromMinutes(minutes, unit)),
    format: (value) => formatDuration(toMinutes(value, unit)),
    presets: durationPresets(stops).map((minutes) => fromMinutes(minutes, unit)),
    ticks: zoneBreaks(stops),
  };
}
