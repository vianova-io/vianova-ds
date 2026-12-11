"use client";

import * as React from "react";

import {
  newCondition,
  newGroup,
  type FilterField,
  type FilterGroup,
} from "@/registry/vianova/lib/filter-ast";
import { FilterFacets } from "@/registry/vianova/product/filter-facets";

/**
 * Two duration columns stored in different units, to show that the unit is a
 * property of the data and not of the control: both rows read in hours and
 * minutes, and both write numbers the backend already understands.
 */
const fields: FilterField[] = [
  { name: "parked", label: "Parking duration", type: "duration", sourceUnit: "min" },
  { name: "trip", label: "Trip duration", type: "duration", sourceUnit: "h" },
];

/**
 * Bounds come from the data in real use. Hard-coded here so the example is
 * deterministic -- a slider whose limits move between renders would make this
 * page's screenshot a coin toss.
 *
 * 0-338 minutes is the range on staging, and the one the stops were worked
 * out against: ten stops, quarter-hours up to an hour and then hours.
 */
const bounds = {
  parked: { min: 0, max: 338 },
  trip: { min: 0, max: 6 },
};

/** One row set and one untouched, so both states are on screen at once. */
const initial = newGroup("and", [
  { ...newCondition("parked", "between"), value: [60, 240] },
]) as FilterGroup;

export default function FilterFacetsDuration() {
  const [filter, setFilter] = React.useState<FilterGroup>(initial);

  return (
    <div className="w-full max-w-xs">
      <FilterFacets
        fields={fields}
        value={filter}
        onValueChange={setFilter}
        bounds={bounds}
      />
    </div>
  );
}
