"use client";

import * as React from "react";
import { enGB } from "date-fns/locale";

import { Calendar } from "@/registry/vianova/ui/calendar";

const MONTH = new Date(2024, 4, 1);
const NAV_START = new Date(2017, 0, 1);
const NAV_END = new Date(2027, 11, 31);

/**
 * `captionLayout="label"` -- the month and year as text rather than controls.
 *
 * The default is "dropdown", and it should stay the default: a plain caption
 * is what sent four client orgs clicking the previous-month arrow back to
 * 2020. This is for the case where that cannot happen -- a calendar bounded to
 * a month or two, where stepping is the only navigation anyone needs.
 */
export default function CalendarStaticCaption() {
  const [date, setDate] = React.useState<Date | undefined>(new Date(2024, 4, 25));
  return (
    <Calendar
      mode="single"
      captionLayout="label"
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
