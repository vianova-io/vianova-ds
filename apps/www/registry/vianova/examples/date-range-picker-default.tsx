"use client";

import { enGB } from "date-fns/locale";

import { DateRangePicker } from "@/registry/vianova/patterns/date-range-picker";

// Fixed dates, and an explicit locale, defaultMonth and year bounds: anything
// derived from "today" or the runtime locale renders differently on the server
// and the client, which React reports as a hydration mismatch. The bounds are
// the newest of the three -- left to default they are computed from today, so
// the year dropdown's options would drift from whenever the site was built.
const FROM = new Date(2026, 2, 2);
const TO = new Date(2026, 2, 29);
const NAV_START = new Date(2017, 0, 1);
const NAV_END = new Date(2027, 11, 31);

export default function DateRangePickerDefault() {
  return (
    <DateRangePicker
      locale={enGB}
      defaultMonth={FROM}
      startMonth={NAV_START}
      endMonth={NAV_END}
      defaultValue={{ from: FROM, to: TO }}
      presets={[
        { label: "March 2026", range: () => ({ from: FROM, to: TO }) },
        { label: "First week", range: () => ({ from: FROM, to: new Date(2026, 2, 8) }) },
        { label: "Last week", range: () => ({ from: new Date(2026, 2, 23), to: TO }) },
      ]}
    />
  );
}
