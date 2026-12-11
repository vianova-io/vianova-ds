"use client";

import * as React from "react";

import { FacetFilter } from "@/registry/vianova/product/facet-filter";

const RULES = [
  "Parking",
  "No parking",
  "No go",
  "Low speed",
  "Cap",
  "Floor",
  "Fees and subsidies",
  "Max parked",
];

export default function FacetFilterDefault() {
  const [chosen, setChosen] = React.useState<string[]>([]);

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <FacetFilter
        label="Regulation type"
        scope="the table"
        options={RULES.map((rule) => ({ value: rule, label: rule }))}
        value={chosen}
        onValueChange={setChosen}
      />
      {/* Empty means all, so "keep only parking" is one tick rather than
          seven unticks. The sentence under the control is what the table
          would be showing. */}
      <p className="text-muted-foreground text-sm">
        Showing{" "}
        {chosen.length === 0
          ? `all ${RULES.length} regulation types`
          : chosen.join(", ")}
      </p>
    </div>
  );
}
