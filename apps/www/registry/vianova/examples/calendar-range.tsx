"use client";

import * as React from "react";
import { enGB } from "date-fns/locale";
import type { DateRange } from "react-day-picker";

import { Calendar } from "@/registry/vianova/ui/calendar";

const MONTH = new Date(2024, 4, 1);
const NAV_START = new Date(2017, 0, 1);
const NAV_END = new Date(2027, 11, 31);

// The range crosses the month boundary on purpose. Within one month it would
// never show what happens where a selection runs off the edge of a grid and
// resumes in the next -- which is the case the `after:` bleeds on range_start
// and range_end exist for, and the only place the outside-day styling meets a
// selection.
const RANGE: DateRange = {
  from: new Date(2024, 4, 6),
  to: new Date(2024, 5, 3),
};

export default function CalendarRange() {
  const [range, setRange] = React.useState<DateRange | undefined>(RANGE);
  return (
    <Calendar
      mode="range"
      numberOfMonths={2}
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
