"use client";

import * as React from "react";
import { enGB } from "date-fns/locale";

import { Calendar } from "@/registry/vianova/ui/calendar";

const MONTH = new Date(2024, 4, 1);
const NAV_START = new Date(2017, 0, 1);
const NAV_END = new Date(2027, 11, 31);

// `before` takes a date, so it has to be a module constant: written inline as
// `new Date()` it would mean "before whenever this rendered", which differs
// between the build and the browser.
const OPENS = new Date(2024, 4, 6);
const CLOSED = new Date(2024, 4, 22);

// Three matchers at once, because that is how a real availability calendar is
// written: a recurring rule, a boundary, and the one-off exception.
const UNAVAILABLE = [{ dayOfWeek: [0, 6] }, { before: OPENS }, CLOSED];

export default function CalendarUnavailableDays() {
  const [date, setDate] = React.useState<Date | undefined>(new Date(2024, 4, 15));
  return (
    <Calendar
      mode="single"
      disabled={UNAVAILABLE}
      locale={enGB}
      defaultMonth={MONTH}
      startMonth={NAV_START}
      endMonth={NAV_END}
      selected={date}
      onSelect={setDate}
      className="rounded-lg border border-border"
    />
  );
}
