"use client";

import * as React from "react";
import { enGB } from "date-fns/locale";

import { Calendar } from "@/registry/vianova/ui/calendar";

// Two things are pinned deliberately, both to survive server rendering:
//
//   defaultMonth — otherwise it defaults to "today", and server and client can
//     land on different sides of a date boundary.
//   locale       — the day cells carry data-day={date.toLocaleDateString(locale?.code)}.
//     With no locale that resolves to the runtime default, which is en-US in
//     Node and whatever the browser is set to, so every cell hydration-
//     mismatches (4/28/2024 vs 28/04/2024).
//   startMonth /  — the caption is now two dropdowns by default, and left to
//   endMonth        default the year options are computed from today. On a
//                   static export that bakes the build date into the markup,
//                   so the options drift from it on every later visit. Pinned
//                   here, the year list is the same eleven entries forever.
const MONTH = new Date(2024, 4, 1);
const NAV_START = new Date(2017, 0, 1);
const NAV_END = new Date(2027, 11, 31);

export default function CalendarDefault() {
  const [date, setDate] = React.useState<Date | undefined>(new Date(2024, 4, 25));
  return (
    <Calendar
      mode="single"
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
