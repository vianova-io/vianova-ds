"use client";

import * as React from "react";

import { DateComparePanel } from "@/registry/vianova/product/date-compare-panel";
import {
  periodFromDates,
  type TemporalFilter,
} from "@/registry/vianova/lib/compare";

/** Pinned for the same reason as the default example. */
const TODAY = new Date(2024, 4, 25);

const INITIAL: TemporalFilter = {
  period: periodFromDates(new Date(2024, 4, 6), new Date(2024, 4, 19)),
  days: [1, 2, 3, 4, 5],
  hours: { start: 7, end: 10 },
};

/**
 * "Select a period" open on mount, after `BasemapSwitcherOpen`.
 *
 * This is the only example that puts the staged editor on screen: the
 * two-month calendar with its month and year dropdowns, the day-of-week
 * chips, and the hour range. Behind a closed popover none of it exists to
 * screenshot, audit or tab through, which is why the panel carried no
 * coverage of its largest surface until this file.
 *
 * The wrapper reserves the height the popover needs: it is portalled to the
 * body, so it contributes nothing to layout and a card sized to the panel
 * alone would have the editor hanging out of it.
 *
 * `items-start` is load-bearing. Without it the flex default stretches the
 * 320px panel to the full reserved height -- a 640px-tall date field with
 * its contents floating in the middle of it.
 */
export default function DateComparePanelOpen() {
  const [filter, setFilter] = React.useState<TemporalFilter>(INITIAL);

  return (
    <div className="flex min-h-[41rem] w-full items-start justify-center pt-2">
      <DateComparePanel
        defaultOpen
        today={TODAY}
        filter={filter}
        onFilterChange={setFilter}
        noun="trips"
      />
    </div>
  );
}
