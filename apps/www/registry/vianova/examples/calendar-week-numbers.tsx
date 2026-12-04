"use client";

import * as React from "react";
import { enGB } from "date-fns/locale";
import type { DateRange } from "react-day-picker";

import { Calendar } from "@/registry/vianova/ui/calendar";

const MONTH = new Date(2024, 4, 1);
const NAV_START = new Date(2017, 0, 1);
const NAV_END = new Date(2027, 11, 31);

// Starts on a Monday deliberately. With a week-number column the first day of
// a row is the SECOND cell, not the first, so the left rounding comes from a
// different rule -- and a range that began mid-week would never show it.
const RANGE: DateRange = {
  from: new Date(2024, 4, 6),
  to: new Date(2024, 4, 17),
};

/**
 * `showWeekNumber` adds an ISO week column.
 *
 * `ISOWeek` is passed with it rather than `weekStartsOn`: the two are not
 * independent -- ISO weeks always begin on Monday and the prop is ignored
 * beside them. `enGB` already starts the week on Monday, so the grid does not
 * move; only the numbering becomes ISO.
 */
export default function CalendarWeekNumbers() {
  const [range, setRange] = React.useState<DateRange | undefined>(RANGE);
  return (
    <Calendar
      mode="range"
      showWeekNumber
      ISOWeek
      locale={enGB}
      defaultMonth={MONTH}
      startMonth={NAV_START}
      endMonth={NAV_END}
      selected={range}
      onSelect={setRange}
      className="rounded-lg border border-border"
    />
  );
}
