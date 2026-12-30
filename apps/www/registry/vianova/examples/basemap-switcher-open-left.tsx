"use client";

import * as React from "react";

import { BasemapSwitcher } from "@/registry/vianova/product/basemap-switcher";
import { type BasemapId } from "@/registry/vianova/lib/basemaps";

/** Leftward, in a row: one band with the trigger, along the bottom of a map. */
export default function BasemapSwitcherOpenLeft() {
  const [basemap, setBasemap] = React.useState<BasemapId>("satellite");
  return (
    <div className="flex h-40 min-w-72 items-end justify-end rounded-lg bg-surface-sunken p-4">
      <BasemapSwitcher defaultOpen value={basemap} onValueChange={setBasemap} side="left" />
    </div>
  );
}
