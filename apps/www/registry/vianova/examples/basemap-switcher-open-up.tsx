"use client";

import * as React from "react";

import { BasemapSwitcher } from "@/registry/vianova/product/basemap-switcher";
import { type BasemapId } from "@/registry/vianova/lib/basemaps";

/** Upward, in a column: for a trigger with something else to its left. */
export default function BasemapSwitcherOpenUp() {
  const [basemap, setBasemap] = React.useState<BasemapId>("satellite");
  return (
    <div className="flex h-72 items-end justify-end rounded-lg bg-surface-sunken p-4">
      <BasemapSwitcher
        defaultOpen
        value={basemap}
        onValueChange={setBasemap}
        side="top"
        orientation="vertical"
      />
    </div>
  );
}
