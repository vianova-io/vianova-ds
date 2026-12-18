"use client";

import * as React from "react";

import {
  FacetFilter,
  FacetFilterBar,
} from "@/registry/vianova/product/facet-filter";

const OPERATORS = ["Bolt", "Dott", "Lime", "Voi"];
const TYPES = ["Scooter", "Bicycle", "Moped"];
const STATUSES = ["Pending review", "New", "Seen", "Closed"];

/* The other mode, and the one Control runs on: a closed set, where empty is a
   real answer rather than shorthand for all. Fourteen of them, which is over
   the threshold where the menu grows a search box -- both are worth having on
   a page that is the only place either behaviour can be seen. */
const ZONES = [
  "Parking",
  "No parking",
  "No go",
  "Low speed",
  "Slow zone",
  "Drop-off",
  "Pick-up",
  "School zone",
  "Pedestrian",
  "Cycle lane",
  "Bus lane",
  "Market",
  "Event",
  "Riverside",
];

export default function FacetFilterBar_() {
  const [operators, setOperators] = React.useState<string[]>([]);
  const [types, setTypes] = React.useState<string[]>([]);
  const [statuses, setStatuses] = React.useState<string[]>(["New"]);
  const [zones, setZones] = React.useState<string[]>([...ZONES]);

  const active =
    operators.length +
    types.length +
    statuses.length +
    (zones.length === ZONES.length ? 0 : 1);

  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      {/* A Menubar underneath, which is the point: open one menu, then click
          another trigger, and the second opens on that one click instead of
          spending it closing the first. */}
      <FacetFilterBar
        active={active}
        onClear={() => {
          setOperators([]);
          setTypes([]);
          setStatuses([]);
          setZones([...ZONES]);
        }}
      >
        <FacetFilter
          label="Operator"
          scope="every table and the map"
          options={OPERATORS.map((o) => ({ value: o, label: o, count: 12 }))}
          value={operators}
          onValueChange={setOperators}
        />
        <FacetFilter
          label="Vehicle type"
          scope="every table and the map"
          options={TYPES.map((t) => ({ value: t, label: t }))}
          value={types}
          onValueChange={setTypes}
        />
        <FacetFilter
          label="Status"
          scope="reported devices"
          options={STATUSES.map((s) => ({ value: s, label: s }))}
          value={statuses}
          onValueChange={setStatuses}
        />
        <FacetFilter
          label="Regulation"
          scope="the map"
          exhaustive
          options={ZONES.map((z) => ({ value: z, label: z }))}
          value={zones}
          onValueChange={setZones}
        />
      </FacetFilterBar>
      <p className="text-muted-foreground text-sm tabular-nums">
        {active} filter{active === 1 ? "" : "s"} on
      </p>
    </div>
  );
}
