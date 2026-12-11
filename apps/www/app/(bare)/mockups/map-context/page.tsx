"use client";

import * as React from "react";

import { asset } from "@/lib/asset";
import { cn } from "@/registry/vianova/lib/utils";

/**
 * The harness for clicking the map: pick a width, pick a behaviour, click a
 * road.
 *
 * One iframe at a time rather than two side by side, for the reason the size
 * harness gives. Each frame is a whole map workspace -- MapLibre, a style,
 * 1.4k flows and two panels -- and the question here is what happens after a
 * click, which is a question you answer by clicking, not by comparing two
 * screenshots of a map nobody has touched.
 *
 * The widths matter more than usual to this one. The pick is read in the
 * right dock, which is 340px from lg up and the bottom tray below it, and
 * whether a road's name and six facts fit there is a question you can only
 * answer at a width: at 1024 the two 340px columns take 712px of 728.
 *
 * TEMPORARY. Deleted with app/(bare)/mockups/map-context/ once the behaviour
 * lands in production.
 */

const WIDTHS = [
  { id: 390, label: "Phone", note: "390 — the panel takes the bottom slot" },
  { id: 900, label: "md", note: "900 — still the bottom slot, with room beside it" },
  { id: 1024, label: "lg", note: "1024 — docked right, and the tightest it gets" },
  { id: 1500, label: "xl", note: "1500 — docked right, with canvas to spare" },
] as const;

const VARIANTS = [
  {
    id: "shipped",
    label: "Prod",
    note: "What ships. Clicking a road, a dot or a cell does nothing at all — no cursor change, no selection, no panel. Fourteen icon-only controls have an aria-label and nothing a pointer user can read.",
  },
  {
    id: "tabs",
    label: "Tabs in the dock",
    note: "The selection arrives as a second TAB in the Widgets panel — Widgets | Segment — and the dock turns to it. Inside: the road’s name and type, its volume read against the layer around it (“the busiest of the 7,205 segments drawn”), four more facts, and the two things you would do next — filter the layer to this road, or fly to it. A pick gets a picture at the head of its tab: for a dot, the photograph the row carries, Street View where it carries none, and a control between them when it has both; for a road, the panorama alone, since nobody photographs a road segment. Not for a cell, which is 300 m of city picked by a grid nobody drew. A click on bare map lets go of it, as does the × on the tab row; a click on a cluster zooms into it instead of averaging thirty roads; a grid cell gets its own shorter read, since a cell has no road name and no speed limit. Switching back to Widgets keeps the selection. The dock’s left edge is draggable, 300 to 640, and the reset in its header puts it back to 340. Its collapse button is gone: the Widgets button in the bar already opens and shuts it, and the data panel never had one.",
  },
] as const;

type Variant = (typeof VARIANTS)[number]["id"];

function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
        {label}
      </span>
      <div className="border-border bg-card flex items-center gap-1 rounded-lg border p-1">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={value === option.id}
            onClick={() => onChange(option.id)}
            className={cn(
              "h-8 rounded-md px-3 text-sm font-medium transition-colors",
              "focus-visible:ring-ring/50 focus-visible:ring-[3px] focus-visible:outline-none",
              value === option.id
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function MapContextHarness() {
  const [width, setWidth] = React.useState<number>(1500);
  const [variant, setVariant] = React.useState<Variant>("tabs");

  const height = width < 768 ? 844 : 780;
  const src = asset(`/mockups/map-context/${variant}/`);
  const active = VARIANTS.find((v) => v.id === variant)!;
  const activeWidth = WIDTHS.find((w) => w.id === width)!;

  return (
    <main className="mx-auto max-w-[1600px] space-y-6 p-6">
      <header className="max-w-3xl space-y-2">
        <h1 className="text-2xl font-semibold">
          Map workspace: what you clicked
        </h1>
        <p className="text-muted-foreground text-sm">
          The same block, twice. <strong>Prod</strong> is what ships: the map is
          a picture you can pan, and a click on a road is a click on nothing.{" "}
          <strong>Tabs in the dock</strong> is the proposal — a panel, not a
          bubble on the mark, because the control workspace built the bubble
          first and took it out again: a tooltip at the mark holds a name and a
          number, which is enough to recognise what you clicked and nothing like
          enough to act on it, and it covers the one patch of city you were
          looking at. Switch the visualisation to Grid or Clusters and click
          those too. Everything is live.
        </p>
        {/* The block opens over Lisbon with the sample feeds drawn, while its
            own Vehicle Flows layer is the Zürich export and is off-camera --
            so the two things a click can land on are never on screen at the
            same time, and a reviewer who only pans Lisbon never sees a road
            panel at all. */}
        <p className="text-muted-foreground max-w-3xl text-sm">
          <strong className="text-foreground">Where to click.</strong> Two
          kinds of mark answer. The <strong>sample feeds</strong> are the dots
          the block opens on, over Lisbon: click one for the row behind it, its
          own columns under the hub&rsquo;s labels and, on an infringement, the
          photograph the case carries. The{" "}
          <strong>Vehicle Flows</strong> layer is the Z&uuml;rich export and is
          off-camera on arrival &mdash; type a street into the search
          (&ldquo;strasse&rdquo; will do) to fly to it, then click a road.
        </p>
        {/* The history, kept because the arrangement looks arbitrary without
            it: a tab row is the answer to a question two earlier builds got
            wrong, and the next person to think "why not just a column?"
            should be able to read why not. */}
        <p className="text-muted-foreground max-w-3xl text-sm">
          <strong className="text-foreground">What to watch.</strong> Select a
          road, then look at the <strong>Widgets button in the bar</strong>. It
          stays lit and keeps one label, because the pick is filed in the panel
          it names. Two earlier builds did not manage that. The first closed
          the dock outright: the button went dark though nobody had pressed it,
          pressing it again drew the charts <em>underneath</em> the new column
          with the bars bleeding out below it, and dismissing left neither on
          screen. The second covered the dock instead, which left the button
          lit for a panel you could not see.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <Segmented
          label="Behaviour"
          options={VARIANTS}
          value={variant}
          onChange={setVariant}
        />
        <Segmented
          label="Width"
          options={WIDTHS}
          value={width}
          onChange={setWidth}
        />
        <a
          href={src}
          target="_blank"
          rel="noreferrer"
          className="text-primary-ink text-sm underline underline-offset-4"
        >
          Open at this window&rsquo;s own width
        </a>
      </div>

      <p className="text-muted-foreground max-w-3xl text-sm">
        <span className="text-foreground font-medium">{active.label}:</span>{" "}
        {active.note}
      </p>

      {/* Not scaled, for the reason the other two map harnesses give: a 28px
          row judged at 0.8 is a 22px row, and a tooltip judged at 0.8 is
          unreadable. A width wider than this page scrolls sideways instead of
          shrinking. */}
      <div className="overflow-x-auto pb-4">
        <figure className="w-fit space-y-2">
          <iframe
            // Remount on either change: a reused frame keeps the previous
            // behaviour's open panel and the map camera, which reads as the new
            // behaviour having inherited them.
            key={`${variant}-${width}`}
            src={src}
            title={`${active.label} at ${width}px`}
            width={width}
            height={height}
            className="border-border bg-background block rounded-xl border shadow-sm"
          />
          <figcaption className="text-muted-foreground font-mono text-xs">
            {activeWidth.note}
          </figcaption>
        </figure>
      </div>
    </main>
  );
}
