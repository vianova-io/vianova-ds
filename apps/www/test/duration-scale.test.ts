import { test } from "node:test";
import assert from "node:assert/strict";

import {
  durationPresets,
  durationScale,
  durationStops,
  formatDuration,
  fromMinutes,
  parseDuration,
  stopPosition,
  toMinutes,
  zoneBreaks,
} from "../registry/vianova/lib/duration-scale.ts";

test("stops coarsen where the unit a reader says out loud changes", () => {
  // The staging range in the proposal: ten stops, quarter-hours then hours.
  assert.deepEqual(durationStops(0, 338), [0, 15, 30, 45, 60, 120, 180, 240, 300, 360]);
  assert.deepEqual(durationStops(0, 3000).slice(-3), [1440, 2880, 4320]);
});

test("the low bound snaps down to its own zone's step", () => {
  assert.deepEqual(durationStops(70, 200), [60, 120, 180, 240]);
  assert.deepEqual(durationStops(20, 50), [15, 30, 45, 60]);
});

test("a degenerate range collapses rather than inventing a span", () => {
  // Fewer than two stops is how DurationFacet knows to render nothing: there
  // is no range to pick, and a track with one stop is a control that lies.
  assert.deepEqual(durationStops(0, 0), [0]);
  assert.deepEqual(durationStops(90, 30), [30]);
  assert.deepEqual(durationStops(-50, 10), [0, 15]);
});

test("ticks mark both ends and every change of step", () => {
  assert.deepEqual(zoneBreaks(durationStops(0, 338)), [0, 4, 9]);
  assert.deepEqual(zoneBreaks(durationStops(0, 45)), [0, 3]);
});

test("presets are drawn from the stops, never invented", () => {
  assert.deepEqual(durationPresets(durationStops(0, 338)), [30, 60, 240]);
  assert.deepEqual(durationPresets(durationStops(0, 3000)), [30, 60, 240, 1440]);
  // Snapped to 1h, so the half-hour is below the scale and goes unoffered.
  assert.deepEqual(durationPresets(durationStops(70, 500)), [60, 240]);
  assert.ok(durationPresets(durationStops(0, 20000)).length <= 4);
});

test("formatting reads the way the value is spoken", () => {
  assert.equal(formatDuration(0), "0");
  assert.equal(formatDuration(50), "50min");
  assert.equal(formatDuration(92), "1h32");
  assert.equal(formatDuration(240), "4h");
  assert.equal(formatDuration(1530), "1d2h");
  assert.equal(formatDuration(2880), "2d");
});

test("never 0h50, and never minutes once past a day", () => {
  assert.equal(formatDuration(50).includes("h"), false);
  assert.equal(formatDuration(1439), "23h59");
  assert.equal(formatDuration(1470), "1d1h");
  // 23h40 past the day rounds up rather than reporting 24 hours.
  assert.equal(formatDuration(1440 + 1420), "2d");
});

test("parsing accepts what formatting writes, and the shorthands people try", () => {
  assert.equal(parseDuration("90"), 90);
  assert.equal(parseDuration("90min"), 90);
  assert.equal(parseDuration("90m"), 90);
  assert.equal(parseDuration("1h15"), 75);
  assert.equal(parseDuration("1h 15m"), 75);
  assert.equal(parseDuration("1d2h"), 1560);
  assert.equal(parseDuration("2d"), 2880);
  assert.equal(parseDuration("45s"), 0.75);
  assert.equal(parseDuration("1,5h"), 90);
});

test("a bare number is read in the column's own unit", () => {
  assert.equal(parseDuration("4", "h"), 240);
  assert.equal(parseDuration("120", "s"), 2);
  assert.equal(parseDuration("4"), 4);
  // An explicit unit still wins over the column's.
  assert.equal(parseDuration("4h", "s"), 240);
});

test("nothing readable returns null rather than a filter nobody asked for", () => {
  assert.equal(parseDuration(""), null);
  assert.equal(parseDuration("   "), null);
  assert.equal(parseDuration("abc"), null);
  assert.equal(parseDuration("4 hours"), null);
});

test("every stop survives a round trip through its own label", () => {
  for (const minutes of durationStops(0, 1400)) {
    assert.equal(parseDuration(formatDuration(minutes)), minutes, `round trip at ${minutes}`);
  }
});

test("unit conversion is symmetric", () => {
  assert.equal(toMinutes(4, "h"), 240);
  assert.equal(toMinutes(120, "s"), 2);
  assert.equal(fromMinutes(240, "h"), 4);
  assert.equal(fromMinutes(toMinutes(7.5, "h"), "h"), 7.5);
});

test("a value between two stops is drawn between them", () => {
  const stops = durationStops(0, 338);
  // [0, 15, 30, 45, 60, 120, 180, 240, 300, 360]
  assert.equal(stopPosition(stops, 0), 0);
  assert.equal(stopPosition(stops, 60), 4, "a stop lands exactly on its index");
  // 1h15 is a quarter of the way from the 1h stop to the 2h one -- not 1h.
  assert.equal(stopPosition(stops, 75), 4.25);
  assert.equal(stopPosition(stops, 90), 4.5);
  // Out of range clamps rather than running off the track.
  assert.equal(stopPosition(stops, -10), 0);
  assert.equal(stopPosition(stops, 1000), stops.length - 1);
  assert.equal(stopPosition([], 5), 0);
});

test("every stop is drawn on its own index, whatever the unit", () => {
  const stops = durationScale(0, 6, "h").stops;
  stops.forEach((value, index) => {
    assert.equal(stopPosition(stops, value), index, `${value}h`);
  });
});

test("a scale in hours speaks hours but still reads as duration", () => {
  const scale = durationScale(0, 6, "h");
  assert.deepEqual(scale.stops, [0, 0.25, 0.5, 0.75, 1, 2, 3, 4, 5, 6]);
  assert.equal(scale.format(4), "4h");
  assert.equal(scale.format(0.5), "30min");
  assert.deepEqual(scale.presets, [0.5, 1, 4]);
  assert.deepEqual(scale.ticks, [0, 4, 9]);
});
