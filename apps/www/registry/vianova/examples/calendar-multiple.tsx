"use client";

import * as React from "react";
import { enGB } from "date-fns/locale";

import { Calendar } from "@/registry/vianova/ui/calendar";

// Pinned for the same reasons as calendar-default: a static export renders
// once on the build box and again in the browser, so anything read off the
// clock hydration-mismatches and rots the visual baseline.
const MONTH = new Date(2024, 4, 1);
const NAV_START = new Date(2017, 0, 1);
const NAV_END = new Date(2027, 11, 31);

// Four dates chosen to exercise the styling, not to look plausible:
//
//   14 + 15  adjacent, to prove two separately selected days stay two round
//            chips rather than collapsing into range styling
//   20       first cell of its row, where the left rounding comes from
//            :first-child
//   2 Jun    an outside day, so the selected-and-outside branch paints
const SELECTED = [
  new Date(2024, 4, 14),
  new Date(2024, 4, 15),
  new Date(2024, 4, 20),
  new Date(2024, 5, 2),
];

export default function CalendarMultiple() {
  const [dates, setDates] = React.useState<Date[] | undefined>(SELECTED);
  return (
    <Calendar
      mode="multiple"
      locale={enGB}
      defaultMonth={MONTH}
      startMonth={NAV_START}
      endMonth={NAV_END}
      selected={dates}
      onSelect={setDates}
      className="rounded-lg border border-border"
    />
  );
}
