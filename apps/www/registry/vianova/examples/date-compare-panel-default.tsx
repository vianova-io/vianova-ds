"use client";

import * as React from "react";

import { DateComparePanel } from "@/registry/vianova/product/date-compare-panel";
import {
  periodFromDates,
  type TemporalFilter,
} from "@/registry/vianova/lib/compare";

/**
 * Dates are pinned rather than read off the clock, as in
 * `examples/calendar-default.tsx` and for the same reason: the docs site is a
 * static export, so anything derived from `new Date()` is baked at build time
 * on the build box and then recomputed in the visitor's browser. That is a
 * hydration mismatch, and a visual baseline that rots overnight. `today` is a
 * prop on this panel precisely so an example can pin it.
 */
const TODAY = new Date(2024, 4, 25);

const INITIAL: TemporalFilter = {
  period: periodFromDates(new Date(2024, 4, 6), new Date(2024, 4, 19)),
  days: [1, 2, 3, 4, 5],
  hours: { start: 7, end: 10 },
};

export default function DateComparePanelDefault() {
  const [filter, setFilter] = React.useState<TemporalFilter>(INITIAL);
  const [comparing, setComparing] = React.useState(false);
  const [compareFilter, setCompareFilter] = React.useState<TemporalFilter>();

  return (
    <DateComparePanel
      today={TODAY}
      filter={filter}
      onFilterChange={setFilter}
      comparing={comparing}
      onComparingChange={setComparing}
      compareFilter={compareFilter}
      onCompareFilterChange={setCompareFilter}
      noun="trips"
    />
  );
}
