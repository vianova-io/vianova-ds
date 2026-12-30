"use client";

import * as React from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Hash,
  Layers,
  ListFilter,
  ExternalLink,
  Minimize2,
  MoreVertical,
  Plus,
  Search,
  Map as MapIcon,
  Sparkles,
  X,
} from "lucide-react";
import type {
  DataDrivenPropertyValueSpecification,
  Map as MapLibreMap,
} from "maplibre-gl";

import { Button } from "@/registry/vianova/ui/button";
import { ButtonGroup } from "@/registry/vianova/ui/button-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/vianova/ui/dropdown-menu";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/registry/vianova/ui/chart";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/registry/vianova/ui/input-group";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/registry/vianova/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/registry/vianova/ui/select";
import { Skeleton } from "@/registry/vianova/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/registry/vianova/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/registry/vianova/ui/tooltip";
import {
  ChartCard,
  ChartCardHeader,
  ChartCardMetric,
} from "@/registry/vianova/product/chart-card";
import {
  DEFAULT_LINE_WIDTH_M,
  MapDrawBanner,
  MapDrawControl,
  useMapDraw,
  type DrawMode,
} from "@/registry/vianova/product/map-draw-control";
import { downloadFile, toCsv } from "@/registry/vianova/product/export-menu";
import {
  ColorizePanel,
  type ColorizeField,
} from "@/registry/vianova/product/colorize-panel";
import { type ColorStop } from "@/registry/vianova/product/color-stop-slider";
import { DataLayerCard } from "@/registry/vianova/product/data-layer-card";
import { DataLibraryDialog } from "@/registry/vianova/product/data-library-dialog";
import { FilterBuilder } from "@/registry/vianova/product/filter-builder";
import { FilterFacets } from "@/registry/vianova/product/filter-facets";
import {
  FloatingPanel,
  FloatingPanelActions,
  FloatingPanelBody,
  FloatingPanelHeader,
  FloatingPanelTitle,
} from "@/registry/vianova/product/floating-panel";
import { LegendCategorical } from "@/registry/vianova/product/legend-categorical";
import { LegendRamp, RAMP_STOPS } from "@/registry/vianova/product/legend-ramp";
import {
  MapCanvas,
  whenStyleReady,
} from "@/registry/vianova/product/map-canvas";
import { BasemapSwitcher } from "@/registry/vianova/product/basemap-switcher";
import { MapControls } from "@/registry/vianova/product/map-controls";
import {
  BASEMAPS,
  BASEMAP_BY_ID,
  DEFAULT_BASEMAP_ID,
  MAP_SCHEME_LABELS,
  mapSchemeFor,
  type BasemapId,
} from "@/registry/vianova/lib/basemaps";
import {
  PanelStep,
  PanelStepBody,
  PanelStepper,
} from "@/registry/vianova/product/panel-stepper";
import { PresetPicker } from "@/registry/vianova/product/preset-picker";
import { CategoryBadge } from "@/registry/vianova/product/category-badge";
import { RankedBars } from "@/registry/vianova/product/ranked-bars";
import { SampleMapLayer } from "@/registry/vianova/product/sample-map-layer";
import {
  HAS_STREET_VIEW,
  StreetView,
  panoHref,
} from "@/registry/vianova/product/street-view";
import {
  SIZE_DEFAULTS,
  SIZE_SCALE_DEFAULT,
  SizePanel,
  SizeSliderRow,
  SizeTriggerRow,
} from "@/registry/vianova/product/size-panel";
import type { VisualizationTypeId } from "@/registry/vianova/product/visualization-picker";
import { useColorScheme } from "@/registry/vianova/hooks/use-color-scheme";
import {
  BottomTray,
  type TraySnap,
} from "@/registry/vianova/patterns/bottom-tray";
import { InlineEdit } from "@/registry/vianova/patterns/inline-edit";
import {
  countConditions,
  newCondition,
  newGroup,
  type FilterField,
  type FilterGroup,
} from "@/registry/vianova/lib/filter-ast";
import {
  sizeExpression,
  sizeSummary,
  type SizeMode,
} from "@/registry/vianova/lib/size-expression";
import {
  CATEGORICAL_PALETTES,
  SEQUENTIAL_PALETTES,
  quantileEdges,
  rampFromStops,
  stopsFromRamp,
} from "@/registry/vianova/lib/color-ramp";
import {
  SAMPLE_FEEDS,
  columnLabel,
  operatorStyle,
  type ParsedSample,
  type SampleFeed,
} from "@/registry/vianova/lib/sample-datasets";
import { compileFilter } from "@/registry/vianova/lib/filter-eval";
import { badgeColor } from "@/registry/vianova/lib/category-style";
import { cn } from "@/registry/vianova/lib/utils";

/**
 * An operator's badge, at the size a line of text carries, or nothing when the
 * value is not one of the five.
 *
 * Here rather than in CategoryBadge, which knows about colours and logos and
 * deliberately nothing about which values exist: a product component that
 * imported the sample data would make every consumer of it carry Lisbon.
 */
function operatorBadge(value: string) {
  const style = operatorStyle(value);
  if (!style) return undefined;
  return (
    <CategoryBadge
      color={badgeColor(style)}
      logo={style.logo}
      logoKind={style.logoKind}
      size={18}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* Data                                                                        */
/* -------------------------------------------------------------------------- */

/**
 * Declared locally so this file compiles in a project without @types/node.
 * The expression must read `process.env.NEXT_PUBLIC_BASE_PATH` VERBATIM,
 * because Next substitutes that exact text at build time — routing it through
 * globalThis or an optional chain silently defeats the inlining.
 */
declare const process: { env: Record<string, string | undefined> };

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const WORKER_URL = `${BASE_PATH}/maplibre/maplibre-gl-worker.mjs`;

/**
 * Zürich vehicle flows, built from the network export by
 * `scripts/build-vehicle-flows.mjs`. Fetched rather than imported: it is 2MB,
 * and bundling it would put every byte in the JavaScript payload of a page
 * that has not decided to show a map yet.
 */
const DEFAULT_DATA_URL = `${BASE_PATH}/data/vehicle-flows.json`;

/**
 * The Lisbon trips the data hub ships as a sample. The map reads the colours and
 * logos someone set there, from this browser's storage, under the same dataset
 * id and column -- so these two strings are the contract between the two blocks.
 */
const TRIPS_URL = `${BASE_PATH}/data/mds-trips-lisbon.csv`;
const TRIPS_DATASET = "sample-mds-lisbon";
const TRIPS_COLUMN = "provider_name";
const LISBON: [number, number] = [-9.14, 38.735];

function frameStreet(map: MapLibreMap, { bounds }: StreetHit) {
  const [west, south, east, north] = bounds;
  map.fitBounds(
    [
      [west, south],
      [east, north],
    ],
    { padding: 96, maxZoom: 16, duration: 600 },
  );
}

/** The first vertex of a WKT LINESTRING: where the trip started. */
const FIRST_VERTEX = /\(\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/;

type FlowProperties = {
  name: string;
  road: string;
  speed: number;
  junction: boolean;
  volume: number;
  avg: number;
};

/** What the export writes, in this order. Matches FlowProperties. */
const EXPORT_COLUMNS = [
  { id: "name", label: "Name" },
  { id: "road", label: "Road type" },
  { id: "speed", label: "Speed limit" },
  { id: "junction", label: "Junction" },
  { id: "volume", label: "Volume" },
  { id: "avg", label: "Average" },
];

type FlowFeature = {
  type: "Feature";
  properties: FlowProperties;
  geometry: { type: "LineString"; coordinates: [number, number][] };
};

const ROAD_LABELS: Record<string, string> = {
  motorway: "Motorway",
  motorway_link: "Motorway link",
  trunk: "Trunk",
  trunk_link: "Trunk link",
  primary: "Primary",
  primary_link: "Primary link",
  secondary: "Secondary",
  secondary_link: "Secondary link",
  tertiary: "Tertiary",
  tertiary_link: "Tertiary link",
  residential: "Residential",
  living_street: "Living street",
  unclassified: "Unclassified",
};

/**
 * The fields the filter panel offers, matching the properties in the GeoJSON.
 *
 * Module scope, not a useMemo: FilterBuilder and the compiled predicate both
 * take this array, and a new array every render would rebuild the predicate on
 * every keystroke for no reason.
 */
const FILTER_FIELDS: FilterField[] = [
  {
    name: "road",
    label: "Road type",
    type: "enum",
    options: Object.entries(ROAD_LABELS).map(([value, label]) => ({
      value,
      label,
    })),
  },
  { name: "speed", label: "Speed limit", type: "number", unit: "km/h" },
  { name: "volume", label: "Vehicle volume", type: "number", unit: "vehicles" },
  { name: "junction", label: "At a junction", type: "boolean" },
  { name: "name", label: "Road name", type: "string" },
];

/**
 * A road network can be drawn five of the seven ways. It has no zone polygons
 * to fill and no timestamps to animate, so those two are offered greyed rather
 * than quietly doing nothing when clicked.
 */
const UNAVAILABLE: readonly VisualizationTypeId[] = ["zones", "trips"];

/**
 * What the layer can be coloured by, and which body the colorize panel shows.
 *
 * The same properties the filters offer, minus `junction`: a boolean has two
 * values and a visibility toggle already covers "show only these". `type`
 * picks the panel's body -- a string field gets a palette and one swatch per
 * value, a numeric one gets the classification ramp.
 */
const COLOR_FIELDS: ColorizeField[] = [
  { name: "road", label: "Road type", type: "string" },
  { name: "name", label: "Road name", type: "string" },
  { name: "volume", label: "Vehicle volume", type: "number" },
  { name: "speed", label: "Speed limit", type: "number" },
  { name: "avg", label: "Average volume", type: "number" },
];

/** The field the layer arrives coloured by, matching the ramp legend. */
const DEFAULT_COLOR_FIELD = "volume";

/** Everything past the top N, on the map and in the panel alike. */
const OTHER_COLOR = "#a1a1aa";

/** Matches the colorize panel's own default, so the two agree about the tail. */
const MAX_CATEGORIES = 8;

/** Every source and layer this block owns, so a redraw can clear them all. */
const SOURCES = [
  "flows-lines",
  "flows-points",
  "flows-cluster",
  "flows-grid",
] as const;
const LAYERS = [
  "flows-line",
  "flows-point",
  "flows-heat",
  "flows-cluster-circle",
  "flows-cluster-count",
  "flows-cluster-single",
  "flows-grid-fill",
] as const;

/**
 * Point along the line at half its length, for the visualisations that need a
 * position rather than a path.
 *
 * Measured, not the middle vertex: vertices cluster where a road bends, so the
 * middle one sits at the sharpest corner rather than the middle of the
 * segment. Planar maths on degrees is fine at this scale -- the error over a
 * street is far below the 5-decimal precision the coordinates carry.
 */
/**
 * Whether a point falls inside a drawn ring.
 *
 * Ray casting, counting crossings of a horizontal line to the right. Flat
 * lon/lat rather than spherical: a drawn zone spans a city at most, where the
 * error from ignoring curvature is far below the width of the road being
 * tested.
 */
function ringContains(
  ring: [number, number][],
  [x, y]: [number, number],
): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!;
    const [xj, yj] = ring[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      inside = !inside;
  }
  return inside;
}

function midpoint(coordinates: [number, number][]): [number, number] {
  if (coordinates.length < 2) return coordinates[0]!;
  const spans: number[] = [];
  let total = 0;
  for (let i = 1; i < coordinates.length; i++) {
    const d = Math.hypot(
      coordinates[i]![0] - coordinates[i - 1]![0],
      coordinates[i]![1] - coordinates[i - 1]![1],
    );
    spans.push(d);
    total += d;
  }
  if (!total) return coordinates[0]!;
  let remaining = total / 2;
  for (let i = 0; i < spans.length; i++) {
    if (remaining <= spans[i]!) {
      const t = spans[i] ? remaining / spans[i]! : 0;
      const a = coordinates[i]!;
      const b = coordinates[i + 1]!;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    remaining -= spans[i]!;
  }
  return coordinates[coordinates.length - 1]!;
}

/**
 * The one position a clicked geometry stands at, for the camera to fly to.
 *
 * Three shapes reach this, one per visualisation: a LineString off the line
 * layer, a Point off the dots and the cluster singles, and a cell Polygon off
 * the grid. A line gives the point at half its LENGTH through `midpoint`
 * rather than its middle vertex, for the reason that function gives. A cell
 * gives the centre of its ring's box, which for the rectangle `gridCells`
 * builds is its centroid.
 *
 * Typed structurally rather than as `GeoJSON.Geometry`: what arrives here has
 * been through MapLibre's tiler, the narrowing below is a runtime check
 * either way, and a geometry this does not recognise returns null rather than
 * a guess at the middle of the city.
 */
function centreOf(geometry: {
  type: string;
  coordinates?: unknown;
}): [number, number] | null {
  const isPair = (v: unknown): v is [number, number] =>
    Array.isArray(v) &&
    v.length >= 2 &&
    typeof v[0] === "number" &&
    typeof v[1] === "number";

  if (geometry.type === "Point") {
    return isPair(geometry.coordinates) ? geometry.coordinates : null;
  }

  if (geometry.type === "LineString") {
    const line = geometry.coordinates;
    if (!Array.isArray(line) || !line.every(isPair) || !line.length) return null;
    return midpoint(line as [number, number][]);
  }

  if (geometry.type === "Polygon") {
    const rings = geometry.coordinates;
    if (!Array.isArray(rings)) return null;
    const ring = rings[0];
    if (!Array.isArray(ring) || !ring.every(isPair) || !ring.length) return null;
    let minLon = Infinity;
    let maxLon = -Infinity;
    let minLat = Infinity;
    let maxLat = -Infinity;
    for (const [lon, lat] of ring as [number, number][]) {
      if (lon < minLon) minLon = lon;
      if (lon > maxLon) maxLon = lon;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
    return [(minLon + maxLon) / 2, (minLat + maxLat) / 2];
  }

  return null;
}

/** Grid cell edge in metres. ~300m reads as city blocks at this extent. */
const CELL_METRES = 300;

/**
 * Bins the segment midpoints into equal-area-ish cells and sums their volume.
 *
 * A degree of longitude is shorter than a degree of latitude everywhere except
 * the equator, so the cell's width is divided by cos(latitude) -- without that
 * the "squares" come out visibly oblong at Zürich's 47°.
 */
function gridCells(points: { position: [number, number]; volume: number }[]) {
  const latSize = CELL_METRES / 111_320;
  const cells = new Map<
    string,
    { x: number; y: number; volume: number; count: number }
  >();
  for (const { position, volume } of points) {
    const lonSize =
      latSize / Math.max(0.1, Math.cos((position[1] * Math.PI) / 180));
    const x = Math.floor(position[0] / lonSize);
    const y = Math.floor(position[1] / latSize);
    const key = `${x}:${y}`;
    const cell = cells.get(key);
    if (cell) {
      cell.volume += volume;
      cell.count += 1;
    } else {
      cells.set(key, { x, y, volume, count: 1 });
    }
  }
  return [...cells.values()].map((cell) => {
    const lat0 = cell.y * latSize;
    const lonSize =
      latSize / Math.max(0.1, Math.cos(((lat0 + latSize / 2) * Math.PI) / 180));
    const lon0 = cell.x * lonSize;
    const lon1 = lon0 + lonSize;
    const lat1 = lat0 + latSize;
    return {
      type: "Feature" as const,
      properties: { volume: cell.volume, count: cell.count },
      geometry: {
        type: "Polygon" as const,
        coordinates: [
          [
            [lon0, lat0],
            [lon1, lat0],
            [lon1, lat1],
            [lon0, lat1],
            [lon0, lat0],
          ] as [number, number][],
        ],
      },
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Scales                                                                      */
/* -------------------------------------------------------------------------- */

const compact = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const plain = new Intl.NumberFormat("en");

/**
 * Resolves --map-ramp-* to real colours.
 *
 * MapLibre paints on a canvas and cannot read a CSS custom property, so the
 * values have to be pulled out of the cascade here. Read fresh on every sync
 * rather than cached: the ramp changes with the map scheme AND with light/dark,
 * and a cached copy is how the legend and the lines end up disagreeing.
 *
 * Resolved against the block's own element, not documentElement. The scheme is
 * set as `data-map-scheme` on that element so it applies to this map alone, and
 * the document root would report whatever the page-wide default is instead.
 */
function readRamp(scope: HTMLElement | null): string[] {
  if (typeof document === "undefined") return [];
  const style = getComputedStyle(scope ?? document.documentElement);
  return RAMP_STOPS.map((stop) =>
    style.getPropertyValue(`--map-ramp-${stop}`).trim(),
  ).filter(Boolean);
}

function colorExpression(
  ramp: string[],
  edges: number[],
  /** What to colour by. Defaults to the feature's own volume. */
  input: unknown = ["get", "volume"],
): DataDrivenPropertyValueSpecification<string> {
  if (ramp.length < 2 || edges.length < 2) return ramp[0] ?? "#888";
  // Built as a tuple rather than typed piecewise: a `step` expression is a
  // heterogeneous array the spec types cannot describe element by element.
  // One colour per band, sampled across the ramp so a short edge list still
  // spans the full scheme rather than crowding into its pale end.
  const steps: unknown[] = ["step", input, ramp[0]];
  for (let i = 1; i < edges.length; i++) {
    const colour =
      ramp[Math.round(((ramp.length - 1) * i) / (edges.length - 1))] ??
      ramp.at(-1)!;
    steps.push(edges[i], colour);
  }
  return steps as DataDrivenPropertyValueSpecification<string>;
}

/**
 * One colour per category, everything else grey.
 *
 * A `match` rather than the `step` the numeric body uses: step needs an ordered
 * numeric input and these values have neither order nor number. The fallback is
 * the last element, which is what paints the long tail past the top N -- so the
 * map agrees with the panel's "Other" row without being told twice.
 */
function matchExpression(
  field: string,
  categories: { value: string; color: string }[],
  other: string,
): DataDrivenPropertyValueSpecification<string> {
  if (!categories.length) return other;
  const match: unknown[] = ["match", ["get", field]];
  for (const { value, color } of categories) match.push(value, color);
  match.push(other);
  return match as DataDrivenPropertyValueSpecification<string>;
}

/* -------------------------------------------------------------------------- */
/* Block                                                                       */
/* -------------------------------------------------------------------------- */

const VOLUME_CONFIG = {
  volume: { label: "Vehicles", color: "var(--chart-1)" },
} satisfies ChartConfig;

/**
 * The panel's two lists.
 *
 * "zones" holds the hub's `zones` AND `regulations` sections: both are areas
 * drawn on the map, and a third tab would leave two lists of four and two.
 */
type LayerTab = "data" | "zones";

const tabOf = (section: string): LayerTab =>
  section === "data" ? "data" : "zones";

/*
 * MAP_SCHEME_LABELS is imported from lib/basemaps now. The copy that lived here
 * listed only viridis and brand, which was true while the scheme was derived
 * from light/dark. The basemap picks it now, so warm and blue are reachable for
 * the first time and a two-entry record would hand the Preset row undefined.
 */

/** The one layer with data behind it, named once so the card, the colorize
 *  step's title and the chart selector cannot drift apart. */
const LAYER_NAME = "Vehicle Flows";

/**
 * The map's own layer, as a catalogue entry.
 *
 * Zurich's flows used to be furniture: always listed, never removable, and
 * absent from the library. It is a layer like the rest -- it has a legend, a
 * visualisation, filters and a colorize chain -- so it follows the same rules,
 * and the panel can be emptied completely.
 *
 * `file` is empty because its rows are not one of the hub's CSVs. Everything
 * that reads a feed's file guards on that: the library's thumbnail keeps the
 * drawn stand-in rather than fetching a directory.
 */
const FLOWS_ID = "flows";
const FLOWS_FEED: SampleFeed = {
  id: FLOWS_ID,
  file: "",
  title: LAYER_NAME,
  section: "data",
  description:
    "Vehicle volumes on every road segment in Zürich, summed over the period.",
  // Already summed, so the LAYER is a period rather than a bag of timestamped
  // rows: comparing it means loading it twice and joining on the segment id,
  // not filtering rows into two buckets.
  temporal: "aggregate",
  rowRepresents: "a road segment",
  domain: "traffic",
  uploadedAt: "2026-10-05T09:00:00Z",
};

/**
 * What a new map opens with.
 *
 * Three layers rather than the whole catalogue: enough that the panel, the
 * charts and the legend all have something to describe, few enough that the +
 * button has work to do. Trips (MDS) is deliberately not among them -- it is
 * 670KB, and a block that parses it before anyone asks is slower to first
 * paint for a layer most readers will not look at.
 */
const DEFAULT_LAYERS = [
  FLOWS_ID,
  "sample-infringements-lisbon",
  "sample-mds-vehicles-lisbon",
];

/** How many bars a breakdown shows before the tail is dropped. */
const CHART_BARS = 8;

/**
 * The widths this layer has always drawn between, at scale 1.
 *
 * Narrower at the top than SIZE_DEFAULTS.widthRange: the stepped tiers this
 * replaced topped out around 5.5px at z16, and 8 would have thickened every
 * arterial the moment the control mounted.
 */
const SHIPPED_WIDTH_RANGE: [number, number] = [1, 4.5];

/**
 * A range, multiplied.
 *
 * Scaling both ends rather than replacing them is what lets one slider serve
 * a graduated layer: at 1 the ends are the hand-tuned numbers the layer has
 * always drawn, at 2 both double, and a busy road stays heavier than a quiet
 * one the whole way up. Rounded, because 0.1 * 3 is 0.30000000000000004 and
 * that reaches the paint expression.
 */
function scaleRange(
  range: readonly [number, number],
  by: number,
): [number, number] {
  return [
    Number((range[0] * by).toFixed(2)),
    Number((range[1] * by).toFixed(2)),
  ];
}

/* -------------------------------------------------------------------------- */
/* Naming the icons                                                           */
/* -------------------------------------------------------------------------- */

/**
 * The pause before an icon says its name, and the lack of one after.
 *
 * Set here rather than in `ui/tooltip.tsx`, which defaults `delay` to 0. Base
 * UI's provider already does what Linear describes -- once one tooltip has
 * been read the next is instant -- but at a delay of 0 there is no grouping
 * left to buy: every label fires the moment a pointer crosses a button,
 * including on the way to somewhere else, and this bar has eleven of them in a
 * row. 600 makes the first one deliberate; `closeDelay: 0` makes its
 * neighbours free.
 *
 * Changing the registry default is a separate decision about every block that
 * installs it, so this block passes its own -- the same pair the map-rows
 * mockup settled on.
 */
const HINT_DELAY = 600;

/**
 * The name of an icon-only control, on hover and on focus.
 *
 * Fourteen controls on this map carried an `aria-label` and nothing a sighted
 * pointer user could read: the basemap tile, both panel toggles, both panel
 * `+` buttons and the rest were glyphs you had to press to identify. A screen
 * reader knew every one of their names and the eye knew none of them, which is
 * the cheapest craft gap in the file and the one whose absence is noticed most.
 *
 * NOT on every one of the fourteen, and the exception is the point of the
 * control-size work in this file rather than an oversight. The search button,
 * its overlay's close and the overflow are `md:hidden` -- they exist only
 * below 768px, which is a thumb, and a tooltip is a hover state no thumb can
 * reach. Eight of the fourteen live where there is a pointer; those eight get
 * a name. The rest are named by the overflow MENU, which spells its items out.
 *
 * Nor on controls that already say what they are: the chart source Select
 * prints its own value, and both search fields carry placeholders.
 */
function IconHint({
  label,
  className,
  children,
}: {
  label: string;
  /**
   * On the tooltip itself, so a control that grows a visible label at some
   * width can drop the hint at that same width -- `xl:hidden` for the one that
   * does. A tooltip repeating a label the eye can already read is noise, and a
   * CSS class is how this block makes every other width decision, for the
   * reason its `pane` docblock gives: a media-query hook reports desktop on
   * the first paint of a statically exported page.
   */
  className?: string;
  /** One element. It BECOMES the trigger; it is not wrapped in one. */
  children: React.ReactElement;
}) {
  return (
    <Tooltip>
      {/*
        `render`, so the control itself is the trigger and there is no wrapper
        element at all. Both of the obvious wrappers are wrong here, and one of
        them is wrong invisibly:

        A `display: contents` span -- which is what this was written as first,
        copied from the map-rows mockup -- generates no box, so
        `getBoundingClientRect()` on it gives zeros and Base UI anchors the
        popup at the top-left CORNER OF THE PAGE. It looks like a working
        tooltip in code review and lands on the map title in the browser.

        An `inline-flex` span fixes the anchor and breaks the bar instead.
        Several of these buttons carry their own `hidden lg:inline-flex`, and
        the toolbar's budget depends on a hidden child being `display: none`
        and so contributing no flex gap -- a wrapper that stays visible around
        a hidden button puts that gap back at exactly the widths the row has
        no pixels to spare.

        Merging onto the control avoids both: the box is the button's, the
        responsive classes stay on the button, and the `after:-inset-2` hit
        slop several of them carry is untouched.
      */}
      <TooltipTrigger render={children} />
      <TooltipContent className={className}>{label}</TooltipContent>
    </Tooltip>
  );
}

/* -------------------------------------------------------------------------- */
/* What you clicked                                                           */
/* -------------------------------------------------------------------------- */

/**
 * Half the side of the box a click is tested against, in screen pixels.
 *
 * A bare `queryRenderedFeatures(point)` is a one-pixel hit test. The lines
 * this map draws are 1.5px wide at the quiet end of the scale, so an exact
 * test misses the road under the cursor often enough to read as the map
 * ignoring you. 8 gives a 16px box, which a mouse clears comfortably and
 * which is still narrow enough that it rarely holds two roads.
 */
const HIT_PADDING = 8;

/**
 * The layers a click can land on, per visualisation.
 *
 * Read from the map rather than from `viz`, because the two can disagree for a
 * frame: `syncLayer` tears every layer down and rebuilds it, so during a
 * visualisation change the state says "grid" while the style still holds the
 * lines. Whatever is actually drawn is what the pointer hit.
 *
 * `flows-heat` is deliberately absent. A heatmap is a field, not a set of
 * marks -- there is no one segment under the cursor to describe, and MapLibre
 * returns nothing useful from a heatmap layer anyway.
 */
const PICKABLE = [
  "flows-line",
  "flows-point",
  "flows-cluster-circle",
  "flows-cluster-single",
  "flows-grid-fill",
] as const;

/**
 * What a click on the map landed on.
 *
 * A segment carries the feature's own properties, because every fact the panel
 * shows is one of them. A cell carries its two totals instead: a grid cell is
 * an aggregate of segments and has no road name, no speed limit and no single
 * road type, so handing the panel a segment's shape would mean inventing four
 * fields and labelling them as read.
 *
 * A row is a dot from one of the data hub's feeds, and it cannot have a shape
 * at all: a trip, an infringement and a vehicle have nothing in common to name
 * fields after. So it carries its fields already labelled and already read, and
 * the panel prints what it is given. That is also why a row has no number and
 * no ranking -- a feed's dots carry a category, not a measure, and there is
 * nothing on the layer to be busier than.
 */
type Pick =
  | { kind: "segment"; at: [number, number]; of: FlowProperties }
  | { kind: "cell"; at: [number, number]; volume: number; count: number }
  | {
      kind: "row";
      at: [number, number];
      /** The feed the dot belongs to, by its title. */
      source: string;
      /** The value the layer is coloured by, where it has one. */
      category: string;
      fields: { label: string; value: string }[];
      /**
       * Pictures the row carries, as URLs. Usually none: most feeds are
       * telemetry and have nothing to photograph.
       */
      photos: string[];
    };

/** Where a pick's number sits in the layer it was picked from. */
type Standing = { above: number; total: number; max: number };

/** How many of a row's columns the panel prints before it stops. */
const MAX_ROW_FIELDS = 10;

/**
 * A clicked dot's own columns, as labelled facts.
 *
 * `category` is dropped: it is already the panel's heading, and repeating it
 * as a fact spends one of ten rows saying the same thing twice. The order is
 * the file's own column order, which is the order the data hub's table shows,
 * so a reader who has seen one recognises the other.
 *
 * Capped, because a feed decides its own width: these files run to a dozen
 * columns and nothing stops the next one from having forty. Ten is about what
 * a 340px column holds without becoming a thing to scroll rather than read.
 *
 * Identifiers go last, which is the one place the file's order is overruled.
 * Every one of these feeds opens with a UUID or two, and a UUID is 36
 * characters that wrap to two lines and tell a reader nothing they could not
 * have guessed -- so in file order the panel spends its first third saying
 * which row this is before it says anything about it. They are kept rather
 * than dropped: an id is the one field somebody chasing a particular vehicle
 * through a support ticket actually needs.
 */
const isIdColumn = (name: string) => name === "id" || name.endsWith("_id");

/**
 * A column holding a picture rather than a fact.
 *
 * Decided by the VALUE, not by the column's name. A feed calls this column
 * whatever it likes -- `photo`, `image_url`, `evidence`, `media` -- and
 * matching on names means a feed with a different word for it silently loses
 * its pictures, while a `photo` column holding "yes" puts a broken image in
 * the panel. A path ending in an image extension is a picture in any feed.
 */
const IMAGE_VALUE = /^(https?:\/\/|\/)[^\s]+\.(jpe?g|png|webp|avif|gif)$/i;

function rowFields(
  properties: Record<string, unknown>,
  units?: Record<string, string>,
) {
  const facts: { label: string; value: string }[] = [];
  const ids: { label: string; value: string }[] = [];
  const photos: string[] = [];
  for (const [name, value] of Object.entries(properties)) {
    if (name === "category") continue;
    const text = String(value ?? "").trim();
    if (!text) continue;
    /* Shown as the picture at the top of the panel, so printing the URL as a
       fact as well would be the same thing said twice, the second time as 80
       characters of path. */
    if (IMAGE_VALUE.test(text)) {
      /* A feed writes a site-root path and knows nothing about where the site
         is mounted. Under a base path -- which is how this one is published --
         an unprefixed `/photos/x.jpg` is a 404, and a broken image in an
         evidence frame is worse than no frame at all. */
      photos.push(text.startsWith("/") ? `${BASE_PATH}${text}` : text);
      continue;
    }
    const unit = units?.[name];
    (isIdColumn(name) ? ids : facts).push({
      label: columnLabel(name),
      value: unit ? `${text} ${unit}` : text,
    });
  }
  return { fields: [...facts, ...ids].slice(0, MAX_ROW_FIELDS), photos };
}

/**
 * One fact, as a row of the panel's definition list.
 *
 * `dt`/`dd` rather than two spans: this is a list of labelled values, a screen
 * reader is told so, and the pairing survives a line wrap -- which a long road
 * name forces often.
 */
function Fact({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <dt className="text-muted-foreground shrink-0 text-xs">{label}</dt>
      <dd className="min-w-0 text-right text-xs font-medium tabular-nums">
        {children}
      </dd>
    </div>
  );
}

/**
 * Everything the panel says about a pick, worked out once.
 *
 * A PANEL, AND NOT A BUBBLE ON THE MARK. The control workspace built the
 * bubble first and then took it out, and the note it left is the reason this
 * was never written as one: a tooltip at the mark can hold a name, a number
 * and a line, which is enough to recognise what you clicked and nothing like
 * enough to do anything about it. It also covers the map immediately around
 * the thing it describes -- the one patch of the city you were looking at --
 * and it flips above or below the mark depending on where in the band the mark
 * sits, so it is never twice in the same place and the eye has to find it
 * again every time.
 *
 * Here rather than inside the panel because three kinds of pick render through
 * one body and the words must not drift between them. A second copy of the
 * ranking sentence is a second place for "busier than 100%" to come back.
 */
function pickCopy(pick: Pick, standing: Standing | null) {
  const segment = pick.kind === "segment" ? pick.of : null;
  const row = pick.kind === "row" ? pick : null;
  const volume = segment ? segment.volume : pick.kind === "cell" ? pick.volume : 0;

  /*
   * A row is named by the value it is COLOURED by, with the feed underneath.
   *
   * "Bolt" over "Parking infringements" is the pairing a reader can place at a
   * glance, because the colour of the dot they clicked is the thing they can
   * already see. The feed's own title is the fallback for a layer with no
   * category column, where there is nothing else to call one dot.
   */
  const name = row
    ? row.category || row.source
    : segment
      ? segment.name || "Unnamed road"
      : `${CELL_METRES} m cell`;
  const kind = row
    ? row.category
      ? row.source
      : "A single row"
    : segment
      ? [ROAD_LABELS[segment.road] ?? segment.road, `${segment.speed} km/h`]
          .filter(Boolean)
          .join(" · ")
      : `${plain.format(pick.kind === "cell" ? pick.count : 0)} segments inside it`;

  /*
   * The sentence the number alone cannot say.
   *
   * 4,200 vehicles is a fact about a road and tells you nothing about the city
   * around it. "Busier than 94% of what is drawn" is the same number read
   * against the layer it came from, which is the question somebody clicking a
   * road on a choropleth is actually asking. Measured against the FILTERED
   * layer, not the whole export: the comparison has to be with what is on
   * screen, or it describes a map nobody is looking at.
   *
   * THE TWO ENDS ARE WORDS, NOT A PERCENTAGE. The first road tried in the
   * browser was the busiest in the export, and the panel said "busier than
   * 100% of the 7,205 segments drawn" -- which is not true of any segment,
   * because nothing is busier than itself. The same arithmetic says "0%" at
   * the other end, which reads as a missing value rather than as the quietest
   * road on screen. Both ends are the interesting cases, so both get told.
   *
   * In between, the percentage is clamped to 1..99 rather than rounded freely:
   * a segment with two busier than it in seven thousand rounds to 100, and a
   * number that claims the top while the real top exists is the same lie in a
   * quieter voice.
   */
  const noun = pick.kind === "cell" ? "cells" : "segments";
  const rank = row
    ? null
    : !standing
    ? null
    : standing.total === 1
      ? `The only ${noun.slice(0, -1)} drawn`
      : standing.above === standing.total - 1
        ? `The busiest of the ${plain.format(standing.total)} ${noun} drawn`
        : standing.above === 0
          ? `The quietest of the ${plain.format(standing.total)} ${noun} drawn`
          : `Busier than ${Math.min(
              99,
              Math.max(
                1,
                Math.round((standing.above / (standing.total - 1)) * 100),
              ),
            )}% of the ${plain.format(standing.total)} ${noun} drawn`;

  const share =
    !row && standing && standing.max > 0 ? volume / standing.max : 0;

  return { segment, row, volume, name, kind, noun, rank, share };
}

/**
 * The picture at the head of a pick: what it carries, or the panorama of
 * where it is.
 *
 * **The row's own photograph leads wherever there is one.** A photograph
 * attached to an infringement is evidence of THIS device in THIS state;
 * Street View is evidence of a place, photographed by a car, possibly years
 * ago. So one frame, two sources, and a control to move between them that
 * appears only when both exist -- with no photograph, the panorama fills the
 * frame and there is nothing to toggle.
 *
 * The caveat under the panorama is not decoration. Somebody about to act on a
 * report has to be told that the picture is of the corner and not of the
 * vehicle, before they decide the scooter in it is the scooter in the row.
 */
function PickImage({
  at,
  photos,
  label,
  caveat,
}: {
  at: [number, number];
  photos: string[];
  label: string;
  /**
   * What the panorama is not, in the caller's own terms. A dot is a device
   * and the warning is that the picture is of the corner instead; a road is a
   * stretch and the warning is that the picture is of one point on it. One
   * sentence cannot be both, and the wrong one is worse than none -- it tells
   * a reader to discount the picture for a reason that does not apply.
   */
  caveat: string;
}) {
  const [source, setSource] = React.useState<"photo" | "street">(
    photos.length ? "photo" : "street",
  );
  const [index, setIndex] = React.useState(0);

  /* A different mark took the frame over: start again at its first photo, and
     back on whichever source that mark leads with. */
  const key = photos.join("|");
  React.useEffect(() => {
    setSource(key ? "photo" : "street");
    setIndex(0);
  }, [key]);

  const showPhoto = source === "photo" && photos.length > 0;
  const current = photos[Math.min(index, photos.length - 1)];
  if (!showPhoto && !HAS_STREET_VIEW) return null;

  return (
    <div className="bg-muted relative aspect-video max-h-56 w-full shrink-0 overflow-hidden">
      {showPhoto && current ? (
        /* eslint-disable-next-line @next/next/no-img-element -- the URL comes
           out of the feed, so there is nothing for the optimiser to resolve at
           build time. */
        <img
          src={current}
          alt={`Photo attached to ${label}`}
          className="size-full object-cover"
        />
      ) : (
        <StreetView at={at} label={label} />
      )}

      {/* The segmented control, over the image, and the only thing in the
          panel that says a second source exists at all. */}
      {photos.length > 0 && HAS_STREET_VIEW ? (
        <div
          role="group"
          aria-label="Image source"
          className="absolute top-2 left-2 flex rounded-full bg-black/55 p-0.5 backdrop-blur-sm"
        >
          {(
            [
              ["photo", "Photo"],
              ["street", "Street View"],
            ] as const
          ).map(([value, text]) => (
            <button
              key={value}
              type="button"
              aria-pressed={source === value}
              onClick={() => setSource(value)}
              className={cn(
                "rounded-full px-3 py-1 text-[11px] leading-none font-medium transition-colors pointer-coarse:min-h-11 pointer-coarse:px-4",
                source === value
                  ? "bg-white text-neutral-900"
                  : "text-white/85 hover:text-white",
              )}
            >
              {text}
            </button>
          ))}
        </div>
      ) : null}

      {/* Always drawn, never hover-only: this workspace is used on tablets in
          the field, where there is no hover to reveal them with. */}
      {showPhoto && photos.length > 1 ? (
        <>
          <button
            type="button"
            aria-label="Previous photo"
            onClick={() =>
              setIndex((i) => (i - 1 + photos.length) % photos.length)
            }
            className="absolute top-1/2 left-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm hover:bg-black/65 pointer-coarse:size-11"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Next photo"
            onClick={() => setIndex((i) => (i + 1) % photos.length)}
            className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm hover:bg-black/65 pointer-coarse:size-11"
          >
            <ChevronRight className="size-4" />
          </button>
          <span className="absolute top-2 right-2 rounded-full bg-black/55 px-2 py-1 text-[10px] leading-none font-semibold text-white backdrop-blur-sm">
            {index + 1} / {photos.length}
          </span>
        </>
      ) : null}

      {/* Street View's own caveat and its escape hatch: the embed is
          look-around-only, so anything more -- walking down the street,
          checking the date -- happens in Google Maps. */}
      {!showPhoto ? (
        <div className="absolute inset-x-0 bottom-0 bg-black/65 px-3 py-2 backdrop-blur-sm">
          <p className="text-[10.5px] leading-tight text-white/90">{caveat}</p>
          <a
            href={panoHref(at)}
            target="_blank"
            rel="noreferrer noopener"
            className="mt-0.5 inline-flex items-center gap-1 text-[10.5px] leading-tight font-medium text-teal-200 hover:text-teal-100"
          >
            Open in Google Maps
            <ExternalLink className="size-3" />
          </a>
        </div>
      ) : null}
    </div>
  );
}

/**
 * The content of the pick's tab: the picture, the name, the number, where it
 * stands, the facts, the actions. No surface of its own -- it is dropped into
 * the Widgets panel's body, under the pick's own tab.
 */
function ContextPanelBody({
  pick,
  standing,
  onZoom,
  onFilterToRoad,
}: {
  pick: Pick;
  standing: Standing | null;
  onZoom: () => void;
  /** Narrows the layer to this road. Absent for a cell, which has no road. */
  onFilterToRoad?: () => void;
}) {
  const { segment, row, volume, name, kind, rank, share } = pickCopy(
    pick,
    standing,
  );

  return (
    <FloatingPanelBody>
        {/*
          A picture for a dot and for a road, and none for a cell.

          A dot is a device standing somewhere and a road is somewhere, so
          both have a place worth looking at -- what the volume on this road
          is actually made of is a question the numbers cannot answer and a
          panorama often can: a tram platform, a school gate, four lanes where
          the map drew one line. A cell is 300 metres of city picked by a grid
          nobody drew, and a panorama of its centre would be read as a fact
          about the whole of it.

          Only the dot can have a photograph. A road is not reported by
          anyone, so its frame is the panorama or nothing.
        */}
        {row || segment ? (
          <PickImage
            at={pick.at}
            photos={row?.photos ?? []}
            label={name}
            caveat={
              row
                ? "The image shows the place, not the vehicle."
                : "The image shows one spot on this road, not the whole of it."
            }
          />
        ) : null}
        <div className="space-y-3 p-3">
          {/*
            The name, because the tab above says only "Segment".

            Wrapped to two lines, not truncated. These names are compounds out
            of the export -- "Weststrasse Wallisellen-Connected to
            Winterthurerstrasse" -- and at 340px a single truncated line cut
            every interesting one at the hyphen, with nowhere else in the
            panel to read the rest. The clamp is what stops the one that does
            not fit from pushing the facts off the bottom; `break-words`
            because a compound with no space in it would run past the edge
            rather than wrap.
          */}
          <div className="min-w-0">
            <p className="line-clamp-2 text-sm leading-snug font-medium break-words">
              {name}
            </p>
            <p className="text-muted-foreground truncate text-xs">{kind}</p>
          </div>
          {/* The headline number, at a size that can be read across a desk,
              with the comparison under it. A bar and not a figure beside it:
              the fraction of the busiest thing drawn is the one fact here
              that the eye reads faster than the words.

              Absent for a feed's dot, which has no measure to headline. A
              zero in that type at that size would be read as a fact about the
              thing clicked rather than as "this layer does not have one". */}
          <div className={cn("space-y-1.5", row && "hidden")}>
            <p className="text-2xl leading-none font-semibold tabular-nums">
              {plain.format(Math.round(volume))}
              <span className="text-muted-foreground ml-1.5 text-xs font-normal">
                vehicles
              </span>
            </p>
            {rank ? (
              <>
                <div
                  aria-hidden
                  className="bg-muted h-1.5 w-full overflow-hidden rounded-full"
                >
                  <div
                    className="bg-primary h-full rounded-full"
                    style={{ width: `${Math.max(2, share * 100)}%` }}
                  />
                </div>
                <p className="text-muted-foreground text-xs">{rank}</p>
              </>
            ) : null}
          </div>

          <dl className="divide-border divide-y border-t">
            {row ? (
              /* Printed, not interpreted. The panel has no idea what a feed's
                 columns mean, so it shows them in the file's own order with
                 the hub's labels, and a long value wraps rather than being
                 cut -- an id or a timestamp is useless at half its length. */
              row.fields.map((field) => (
                <Fact key={field.label} label={field.label}>
                  <span className="break-words whitespace-normal">
                    {field.value}
                  </span>
                </Fact>
              ))
            ) : segment ? (
              <>
                <Fact label="Average volume">
                  {plain.format(Math.round(segment.avg))}
                </Fact>
                <Fact label="Speed limit">{segment.speed} km/h</Fact>
                <Fact label="Road type">
                  {ROAD_LABELS[segment.road] ?? segment.road}
                </Fact>
                <Fact label="At a junction">
                  {segment.junction ? "Yes" : "No"}
                </Fact>
              </>
            ) : (
              <>
                <Fact label="Segments inside it">
                  {plain.format(pick.kind === "cell" ? pick.count : 0)}
                </Fact>
                <Fact label="Average per segment">
                  {plain.format(
                    Math.round(
                      pick.kind === "cell" && pick.count
                        ? pick.volume / pick.count
                        : 0,
                    ),
                  )}
                </Fact>
              </>
            )}
          </dl>

          {/* Two things to DO, which is what the bubble could never carry and
              the whole reason this is a column. Filtering to the road is the
              move somebody clicking it is usually one step away from: it
              narrows the layer, the charts, the legend and the export at once,
              because all four already read the filtered features. */}
          <div className="flex flex-col gap-2">
            {onFilterToRoad ? (
              <Button className="w-full" onClick={onFilterToRoad}>
                <ListFilter data-icon="inline-start" />
                Filter the layer to this road
              </Button>
            ) : null}
            <Button variant="outline" className="w-full" onClick={onZoom}>
              <Crosshair data-icon="inline-start" />
              Zoom to it
            </Button>
          </div>
        </div>
    </FloatingPanelBody>
  );
}

/** One street the search offers, with every segment of it folded together. */
type StreetHit = {
  name: string;
  segments: number;
  volume: number;
  /** [west, south, east, north], so the camera can frame the whole street. */
  bounds: [number, number, number, number];
};

/** Below this the list stays shut: one letter matches a third of Zürich. */
const MIN_STREET_QUERY = 2;
/** How many streets the list offers before it stops. */
const MAX_STREET_HITS = 8;

/**
 * The street search, with the list it was missing.
 *
 * What it replaced: a field that did nothing at all until Enter, then flew to
 * the first segment whose name contained the text, in file order, silently.
 * Nothing said Enter was wanted, nothing said anything had been found, and a
 * search with no match was indistinguishable from a search not yet run --
 * three states drawn identically. "west" matches 26 segments under 5 names
 * here, and the one you got was whichever the export happened to write first,
 * with no way to reach the others.
 *
 * So: a list, as you type. Grouped by NAME rather than by segment, because
 * the export cuts a street at every junction and nobody is looking for the
 * fourth 80-metre piece of Badenerstrasse -- 7,205 segments carry 1,574
 * names. Busiest first, which is both the useful order on a flow layer and
 * the order the rest of this panel reads things in.
 *
 * At module level, not nested in the block: a component declared inside
 * another one is a new type on every render, so React unmounts and remounts
 * it -- and a search field that loses focus on every keystroke is worse than
 * the one this replaces.
 */
function StreetSearch({
  value,
  onValueChange,
  hits,
  hidden,
  onChoose,
  onEscape,
  inputRef,
  className,
}: {
  value: string;
  onValueChange: (value: string) => void;
  hits: StreetHit[];
  /** Streets the text matches that the layer's filters are hiding. */
  hidden: number;
  onChoose: (hit: StreetHit) => void;
  /** The phone's overlay closing itself, once Escape has no list to shut. */
  onEscape?: () => void;
  inputRef?: React.Ref<HTMLInputElement>;
  className?: string;
}) {
  const listId = `${React.useId()}-streets`;
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState(0);
  const showList = open && value.trim().length >= MIN_STREET_QUERY;
  const current = hits[active] ?? hits[0];

  const take = (hit?: StreetHit) => {
    if (!hit) return;
    setOpen(false);
    onChoose(hit);
  };

  return (
    <div className={cn("relative", className)}>
      <InputGroup className="w-full bg-card/95 backdrop-blur">
        <InputGroupAddon>
          <Search />
        </InputGroupAddon>
        <InputGroupInput
          ref={inputRef}
          value={value}
          role="combobox"
          aria-expanded={showList}
          aria-controls={showList ? listId : undefined}
          aria-autocomplete="list"
          aria-activedescendant={
            showList && current ? `${listId}-${hits.indexOf(current)}` : undefined
          }
          onChange={(event) => {
            onValueChange(event.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={() => setOpen(true)}
          /* Blur rather than a listener on the document: the rows prevent
             their own mousedown, so clicking one is not a blur that closes
             the list out from under the click. */
          onBlur={() => setOpen(false)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              if (!hits.length) return;
              setOpen(true);
              setActive(
                (i) =>
                  (i + (event.key === "ArrowDown" ? 1 : hits.length - 1)) %
                  hits.length,
              );
            } else if (event.key === "Enter") {
              event.preventDefault();
              take(current);
            } else if (event.key === "Escape") {
              /* The list first, the overlay second. One Escape should undo
                 one thing, and the list is the thing in front. */
              if (showList) setOpen(false);
              else onEscape?.();
            }
          }}
          placeholder="Search streets and junctions"
          aria-label="Search streets and junctions"
        />
      </InputGroup>

      {showList ? (
        <div className="bg-popover/95 absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-lg border shadow-lg backdrop-blur">
          {hits.length ? (
            <div role="listbox" id={listId} aria-label="Streets">
              {hits.map((hit, index) => (
                <div
                  key={hit.name}
                  role="option"
                  id={`${listId}-${index}`}
                  aria-selected={hit === current}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => take(hit)}
                  className={cn(
                    "flex cursor-pointer items-baseline justify-between gap-3 px-3 py-2 pointer-coarse:min-h-11",
                    hit === current && "bg-accent text-accent-foreground",
                  )}
                >
                  {/* Wrapped to two lines, not truncated, for the reason the
                      pick's panel gives: these names are compounds out of the
                      export, and at this width a single truncated line cuts
                      them at the hyphen -- which left two DIFFERENT streets
                      in the same list reading as the same row. */}
                  <span className="min-w-0 text-sm leading-snug break-words line-clamp-2">
                    {hit.name}
                  </span>
                  {/* The volume first: on a flow layer it is why one
                      Bahnhofstrasse is the one you meant. The segment count
                      after it explains why the camera is about to frame a
                      kilometre of road rather than a block. */}
                  <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                    {plain.format(Math.round(hit.volume))} ·{" "}
                    {hit.segments === 1
                      ? "1 segment"
                      : `${hit.segments} segments`}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            /* Two different nothings. A street the filters are hiding is not
               a street that does not exist, and telling a reader the second
               when the first is true sends them looking for a typo. */
            <p className="text-muted-foreground px-3 py-2 text-xs">
              {hidden
                ? `${hidden === 1 ? "One street matches" : `${hidden} streets match`}, hidden by this layer's filters.`
                : "No street or junction matches."}
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}

/**
 * The right dock's width, from lg up, in pixels.
 *
 * 340 is what both columns were fixed at, and it is still the default: it is
 * the width the layout was tuned against and the one a reader who never
 * touches the edge gets. What changed is that it is no longer the only width.
 * The dock now holds a picked row as well as the charts, and a row is a dozen
 * labelled values out of someone else's file -- UUIDs, timestamps, a rule
 * written out in full. 340px wraps most of them, and no single number fixes
 * that, because the next feed's columns are not this one's.
 *
 * The floor is the narrowest the charts stay readable at; the ceiling stops
 * the dock from becoming the workspace, since a map you cannot see is not a
 * map workspace. Between them the reader decides, and the reset in the header
 * puts it back.
 */
const DOCK_WIDTH = 340;
const DOCK_MIN = 300;
const DOCK_MAX = 640;
/** The narrowest strip of map worth leaving beside a dragged-open dock. */
const MAP_MIN = 160;

/**
 * How wide this dock may go in the room it actually has.
 *
 * Measured rather than assumed: at the narrowest lg the block is 1024px and
 * the data column, the three insets and a strip of map take most of it, so
 * the ceiling there is nowhere near DOCK_MAX. Clamped up to DOCK_MIN so the
 * handle still works in a block too narrow for any of this -- better a dock
 * that will not grow than one that collapses to nothing.
 */
function dockRoom(panel: HTMLElement): number {
  const room =
    (panel.offsetParent as HTMLElement | null)?.clientWidth ??
    panel.ownerDocument.defaultView?.innerWidth ??
    DOCK_MAX;
  return Math.max(DOCK_MIN, Math.min(DOCK_MAX, room - DOCK_WIDTH - 48 - MAP_MIN));
}

const clampDock = (width: number, max: number) =>
  Math.round(Math.min(max, Math.max(DOCK_MIN, width)));

/**
 * The dock's left edge, as something to drag.
 *
 * A separator rather than a button, and keyboard-operable: the arrows move it
 * a step at a time and Home puts it back, so the width is not a thing only a
 * mouse can reach.
 *
 * NOTHING IS DRAWN. An earlier build painted a hairline at rest and lit it on
 * hover, on the usual argument that a handle nobody can see is a handle nobody
 * finds. In the panel it read as a border the dock did not otherwise have --
 * a second edge beside the one the background already makes, and the eye
 * takes it for a divider rather than a grip. So the cursor is the whole
 * affordance, which is what every window edge and every split pane on this
 * machine does: an 8px strip that turns the pointer to col-resize. Keyboard
 * focus still shows a mark, because a focus ring is the one case where there
 * is no cursor to carry the message.
 *
 * Only from lg up. Below that the panel is a tray the full width of the
 * block, dragged by its own grabber in the other axis, and there is no width
 * to argue about.
 */
function DockResizeHandle({
  width,
  onWidth,
}: {
  width: number;
  onWidth: (width: number) => void;
}) {
  const step = (handle: HTMLElement, by: number) => {
    const panel = handle.parentElement;
    if (!panel) return;
    onWidth(clampDock(width + by, dockRoom(panel)));
  };

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize the widgets panel"
      aria-valuenow={Math.round(width)}
      aria-valuemin={DOCK_MIN}
      aria-valuemax={DOCK_MAX}
      tabIndex={0}
      onDoubleClick={() => onWidth(DOCK_WIDTH)}
      onKeyDown={(event) => {
        /* Left widens, because the edge being dragged is the LEFT one and the
           panel grows into the map. An arrow that moved the width rather than
           the edge would disagree with the pointer on the same control. */
        const by =
          event.key === "ArrowLeft" ? 16 : event.key === "ArrowRight" ? -16 : 0;
        if (by) {
          event.preventDefault();
          step(event.currentTarget, by);
        } else if (event.key === "Home") {
          event.preventDefault();
          onWidth(DOCK_WIDTH);
        }
      }}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        const handle = event.currentTarget;
        const panel = handle.parentElement;
        if (!panel) return;
        event.preventDefault();
        const startX = event.clientX;
        const startWidth = panel.getBoundingClientRect().width;
        const max = dockRoom(panel);
        /* Capture, so a pointer that outruns the handle -- which is 8px wide
           and gets left behind the moment you drag faster than React commits
           -- keeps sending its moves here instead of to whatever it is over. */
        handle.setPointerCapture(event.pointerId);
        const move = (moved: PointerEvent) =>
          onWidth(clampDock(startWidth + (startX - moved.clientX), max));
        const done = () => {
          handle.removeEventListener("pointermove", move);
          handle.removeEventListener("pointerup", done);
          handle.removeEventListener("pointercancel", done);
        };
        handle.addEventListener("pointermove", move);
        handle.addEventListener("pointerup", done);
        handle.addEventListener("pointercancel", done);
      }}
      /* `outline-none` plus the child mark below, rather than an outline or a
         ring, and the reason is worth keeping: this handle is pinned to
         `inset-y-0 left-0` of a FloatingPanel that is `overflow-hidden` so its
         rounded corners clip. Anything painted OUTSIDE this box is cut on
         three sides at once -- which is exactly what the browser's own 1px
         outline did, and it read as clipped top, bottom and left. Neither side
         of that can give: moving the handle inboard would stop it being the
         edge you reach for, and the panel needs to clip. A Tailwind `ring` is
         no use either, being a box-shadow and so always outside. The span
         below sits inside the border box, so there is nothing left to cut. */
      className="group absolute inset-y-0 left-0 z-10 hidden w-2 touch-none cursor-col-resize outline-none lg:block pointer-coarse:w-4"
    >
      {/* Focus only. The pointer has the cursor; a keyboard has nothing else
          to go on, and an arrow key that moves an edge you cannot find is a
          control that is not there. */}
      <span
        aria-hidden
        className="bg-primary absolute inset-y-4 left-1/2 w-0.5 -translate-x-1/2 rounded-full opacity-0 transition-opacity group-focus-visible:opacity-100"
      />
    </div>
  );
}

export function MapWorkspace({
  className,
  mapboxToken,
  dataUrl = DEFAULT_DATA_URL,
  topBar = "shipped",
  sizeControl = "shipped",
}: {
  className?: string;
  /**
   * Supply to render the genuine Mapbox Dark basemap. Without it the map uses
   * a free, token-free dark style — see MapCanvas for why Mapbox is opt-in.
   */
  mapboxToken?: string;
  /** GeoJSON LineStrings carrying the properties FILTER_FIELDS names. */
  dataUrl?: string;
  /**
   * Which top-bar arrangement to draw.
   *
   * "shipped" is this bar as production builds it and as the docs show it.
   * "edges" is the proposal under review: the panel disclosures pinned to the
   * two ends of the row, on the sides their panels dock to, the middle third
   * left to the controls that act on the map, and the basemap out of the bar
   * and into the corner stack at every width.
   *
   * TEMPORARY, and the only reason this prop exists: the arrangement has to be
   * clickable before it can be chosen. When one wins the other goes, and so
   * does this.
   */
  topBar?: "shipped" | "edges";
  /**
   * Which size control the layer cards carry.
   *
   * "shipped" is production and what the docs show: one row under
   * Visualization -- a label, a slider, a number -- scaling whatever the
   * layer already draws. "panel" is the proposal under review: Size as its
   * own step beside Colorize, with Single and By value, a classification and
   * a preview of the scale.
   *
   * The word "shipped" is `topBar`'s above, on purpose -- a reader who has
   * met one knows which side of the other is production.
   *
   * TEMPORARY, for the same reason `topBar` is, and with the same ending:
   * a control has to be draggable before it can be chosen, and when one wins
   * the other goes and so does this prop.
   */
  sizeControl?: "shipped" | "panel";
}) {
  /**
   * Named for what the map opens with, not for the flows.
   *
   * DEFAULT_LAYERS switches the two Lisbon samples on and leaves the Zürich
   * flows listed but off, and an effect then flies the camera to Lisbon -- so
   * "Zürich vehicle flows" named the one layer that is not being drawn, over a
   * map showing Odivelas and Almada. The reader can rename it; the default
   * should not start out contradicting the viewport.
   */
  const [title, setTitle] = React.useState("Lisbon mobility");
  const [all, setAll] = React.useState<FlowFeature[] | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [filter, setFilter] = React.useState<FilterGroup>(() =>
    newGroup("and"),
  );
  const [visible, setVisible] = React.useState(true);
  const [viz, setViz] = React.useState<VisualizationTypeId>("lines");
  const [chartLayer, setChartLayer] = React.useState("flows");
  /**
   * Which overlay panel is showing.
   *
   * Only consulted below lg. From lg up there is room for both panels side by
   * side -- two 340px panels plus their 16px margins need 712px -- so CSS
   * forces both visible and this state has no effect. Below that they share
   * the bottom of the block, so one at a time.
   *
   * Deliberately NOT derived from a media query. useIsMobile() reports false on
   * the first paint, and this site is statically exported, so every phone
   * visitor would get a frame of the desktop layout before it snapped. Leaving
   * the decision to CSS also means neither panel ever unmounts, so the filter,
   * layer and chart state survives a rotation -- as does the uncontrolled
   * expand/collapse state inside each DataLayerCard.
   */
  const [pane, setPane] = React.useState<"data" | "widgets" | null>("data");
  /**
   * How tall the open tray is, below lg.
   *
   * One value for both panels rather than one each: they are the same tray as
   * far as a thumb is concerned -- only one is ever on screen -- and a reader
   * who dragged it to full and then switched to Widgets means the tray to stay
   * where they put it.
   */
  const [traySnap, setTraySnap] = React.useState<TraySnap>("half");

  /**
   * Panel visibility from lg up, where `pane` has nothing to say.
   *
   * Below lg the two panels are mutually exclusive and `pane` picks the one on
   * screen. From lg up both fit, so visibility is per panel and both start
   * open -- which is what the layout did unconditionally before, via a bare
   * `lg:flex` that no control could override. That is why the Data layers and
   * Widgets icons in the bar used to be decorative: there was nothing for them
   * to toggle.
   *
   * Two pieces of state rather than one because the question genuinely differs
   * by width: "which one" below lg, "which ones" above it. Collapsing them
   * would make one of the two controls lie about the other's width.
   */
  const [deskPanels, setDeskPanels] = React.useState({
    data: true,
    widgets: true,
  });

  /** How wide the right dock has been dragged. See DOCK_WIDTH. */
  const [dockWidth, setDockWidth] = React.useState(DOCK_WIDTH);

  /** Null when the pointer is a pointer; a mode while a zone is being drawn. */
  const [drawMode, setDrawMode] = React.useState<DrawMode | null>(null);
  /** How wide a corridor a drawn line filters, in metres. */
  const [lineWidth, setLineWidth] = React.useState(DEFAULT_LINE_WIDTH_M);
  /** A drawn ring, kept as a spatial filter over the flows. */
  const [selection, setSelection] = React.useState<[number, number][] | null>(
    null,
  );
  /**
   * What the last click on the map landed on, or null for a click on bare map.
   *
   * Cleared by a click that hits nothing, rather than left up with a close
   * button as the only way out: the panel covers a column of the city, so
   * dismissing it has to be possible without taking aim at a 28px target.
   * Cleared again whenever the visualisation changes -- a segment picked out
   * of the line layer is not on screen once the map is a heatmap, and a panel
   * describing a mark nobody can see is the map lying about what you clicked.
   */
  const [pick, setPick] = React.useState<Pick | null>(null);
  const [place, setPlace] = React.useState("");
  /**
   * Phone only: the field is an icon until it is asked for.
   *
   * At 390px the bar has room for the title and four icon buttons, and a
   * 220px field is not one of them -- which is why this control used to be
   * `hidden md:flex` and simply vanished below 768, taking with it the only
   * way to move the camera by name. Open, it covers the row rather than
   * squeezing it: the block root is overflow-hidden, so a field that pushed
   * its neighbours would clip them with no scrollbar and nothing on screen to
   * show it had happened.
   */
  const [searchOpen, setSearchOpen] = React.useState(false);
  const searchFieldRef = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    if (searchOpen) searchFieldRef.current?.focus();
  }, [searchOpen]);
  const mapRef = React.useRef<MapLibreMap | null>(null);
  // State as well as the ref: the ref is what the layer code reads, but a hook
  // that must re-run when the map arrives needs something React can see change.
  const [map, setMap] = React.useState<MapLibreMap | null>(null);

  // Draws onto the live map and hands back a closed ring. Same wiring as
  // regulations-workspace, which is the other block that draws zones.
  const draw = useMapDraw({
    map,
    mode: drawMode,
    lineWidthMeters: lineWidth,
    onComplete: (ring) => {
      setSelection(ring);
      setDrawMode(null);
    },
    onCancel: () => setDrawMode(null),
  });

  /* --------------------------- sample layers ---------------------------- */

  const [tab, setTab] = React.useState<LayerTab>("data");
  const [query, setQuery] = React.useState("");
  /**
   * The layers this map has, by feed id.
   *
   * Empty to begin with: the map opens with its own flows and nothing else,
   * and everything beyond that is added from the library behind the panel's +
   * button. The panel used to list the whole catalogue with every row switched
   * off, which read as a map that already had nine layers it was refusing to
   * draw -- and left the + button with nothing it could possibly add.
   */
  const [added, setAdded] = React.useState<string[]>(DEFAULT_LAYERS);
  const [libraryOpen, setLibraryOpen] = React.useState(false);
  /**
   * Feeds that came from the reader's machine rather than the catalogue.
   *
   * Kept beside it rather than merged into it: SAMPLE_FEEDS is a module
   * constant shared with the data hub, and pushing onto it would leak one
   * block's uploads into the other's list for the rest of the session.
   */
  const [uploads, setUploads] = React.useState<SampleFeed[]>([]);
  /** Which sample layers are switched on, by feed id. */
  const [layerOn, setLayerOn] = React.useState<Record<string, boolean>>(() =>
    // The layers a map opens with are drawn, not merely listed. Added and
    // switched off would be the old panel again: cards for layers the map is
    // refusing to paint.
    Object.fromEntries(
      DEFAULT_LAYERS.filter((id) => id !== FLOWS_ID).map((id) => [id, true]),
    ),
  );
  /** The rows each visible sample layer is showing, for the charts. */
  const [layerData, setLayerData] = React.useState<
    Record<string, { sample: ParsedSample; rows: Record<string, string>[] }>
  >({});

  const onSampleChange = React.useCallback(
    (
      id: string,
      state: { sample: ParsedSample; rows: Record<string, string>[] } | null,
    ) =>
      setLayerData((all) => {
        if (!state) {
          if (!(id in all)) return all;
          const { [id]: _gone, ...rest } = all;
          return rest;
        }
        // Same rows as last time means the same object: this runs on every
        // render of every layer, and a fresh map each time would re-render the
        // charts panel for nothing.
        if (all[id]?.rows === state.rows && all[id]?.sample === state.sample)
          return all;
        return { ...all, [id]: state };
      }),
    [],
  );

  const setLayerVisible = React.useCallback((id: string, on: boolean) => {
    setLayerOn((all) => ({ ...all, [id]: on }));
    // Switching a layer on points the charts at it. Otherwise the panel keeps
    // describing Zürich while the map has flown to Lisbon, which reads as the
    // charts being broken rather than as a selection waiting to be made.
    if (on) setChartLayer(id);
  }, []);

  /** The catalogue the library offers, plus anything uploaded this session. */
  const catalogue = React.useMemo(
    () => [FLOWS_FEED, ...SAMPLE_FEEDS, ...uploads],
    [uploads],
  );

  /**
   * The added feeds that SampleMapLayer draws.
   *
   * The flows are excluded although they are in the catalogue and in `added`:
   * they have their own card above this list, with their own legend and
   * colorize chain, and nothing to load from a CSV. Leaving them in rendered
   * the layer twice -- once as itself and once as a feed with no file.
   */
  const addedFeeds = React.useMemo(
    () =>
      catalogue.filter(
        (feed) => feed.id !== FLOWS_ID && added.includes(feed.id),
      ),
    [catalogue, added],
  );

  const visibleFeeds = React.useMemo(() => {
    const needle = query.trim().toLowerCase();
    return addedFeeds.filter(
      (feed) =>
        tabOf(feed.section) === tab &&
        (!needle ||
          feed.title.toLowerCase().includes(needle) ||
          feed.description.toLowerCase().includes(needle)),
    );
  }, [addedFeeds, query, tab]);

  /**
   * Adding switches a layer on as well as listing it. Adding a layer and then
   * having to find its eye to see anything would make the library's own button
   * a half-measure -- you asked for the layer, so it is drawn.
   */
  const addLayers = React.useCallback(
    (ids: string[]) => {
      setAdded((all) => [...all, ...ids.filter((id) => !all.includes(id))]);
      ids.forEach((id) => {
        // The flows keep their own visibility state: their rows do not come
        // through SampleMapLayer, so setLayerVisible would light nothing.
        if (id === FLOWS_ID) setVisible(true);
        else setLayerVisible(id, true);
      });
    },
    [setLayerVisible],
  );

  /**
   * Taking a layer off the map.
   *
   * It stops being drawn as well as listed: a removed layer that kept painting
   * would be a layer with no card to switch it off again.
   */
  const removeLayer = React.useCallback((id: string) => {
    setAdded((all) => all.filter((x) => x !== id));
    setLayerOn((all) => ({ ...all, [id]: false }));
    if (id === FLOWS_ID) setVisible(false);
  }, []);

  /**
   * An uploaded CSV becomes a feed like any other, pointed at an object URL.
   * SampleMapLayer fetches an absolute source as it stands, so the file is
   * parsed, filtered, coloured and charted by exactly the same code as the
   * catalogue's own -- no second path that could rot.
   */
  const uploadFeed = React.useCallback(
    (file: File) => {
      const id = `upload-${Date.now()}`;
      const feed: SampleFeed = {
        id,
        file: URL.createObjectURL(file),
        title: file.name.replace(/\.csv$/i, ""),
        section: "data",
        description: `Uploaded from this device, ${(file.size / 1024).toFixed(0)} KB.`,
        // Nothing is known about an uploaded file's columns until it is
        // parsed, and guessing a date column would be the sniffing this field
        // exists to avoid. Treated as a snapshot until someone says otherwise,
        // which blocks compare rather than inventing a period for it.
        temporal: "snapshot",
        rowRepresents: "a row of the uploaded file",
        domain: "upload",
        uploadedAt: new Date().toISOString(),
      };
      setUploads((all) => [...all, feed]);
      addLayers([id]);
      setTab("data");
    },
    [addLayers],
  );

  /**
   * What the charts can describe: the flows, plus every sample layer that
   * is switched on. A layer that is off has no rows loaded, so offering it
   * would only ever produce an empty panel.
   */
  const chartSources = React.useMemo(
    () => [
      { value: "flows", label: LAYER_NAME },
      ...SAMPLE_FEEDS.filter((f) => layerData[f.id]).map((f) => ({
        value: f.id,
        label: f.title,
      })),
    ],
    [layerData],
  );

  /**
   * Counts of a sample layer's own category columns.
   *
   * Generic on purpose: these files are not known in advance, and the two
   * columns worth charting are simply the first two that vary. Percentages are
   * against the commonest value rather than the total, so the longest bar is
   * always full and a long tail stays readable -- the same shape the flows
   * charts use.
   */
  const sampleCharts = React.useMemo(() => {
    const state = layerData[chartLayer];
    if (!state) return null;
    const { sample, rows } = state;
    const breakdowns = sample.columns
      .filter((c) => c.type === "category" && (c.values?.length ?? 0) > 1)
      .slice(0, 2)
      .map((column) => {
        const counts = new Map<string, number>();
        for (const row of rows) {
          const value = row[column.name] ?? "";
          if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
        }
        const ranked = [...counts.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, CHART_BARS);
        const peak = ranked[0]?.[1] ?? 1;
        return {
          name: column.name,
          label: columnLabel(column.name),
          items: ranked.map(([label, count]) => ({
            label,
            percent: Math.round((count / peak) * 100),
            count: plain.format(count),
            // The same badge the layer's legend and its map symbols draw, so
            // a bar can be matched to a dot without reading either label.
            // Undefined for every value that is not an operator, which is
            // what leaves the other breakdown -- vehicle type, state -- as
            // plain rows.
            icon: operatorBadge(label),
          })),
        };
      });
    return { shown: rows.length, total: sample.rows.length, breakdowns };
  }, [chartLayer, layerData]);

  // A layer switched OFF takes its charts with it, so the panel falls back to
  // the one source that is always there. Keyed on `layerOn` rather than on the
  // loaded rows: a layer whose fetch is still running is a valid selection, and
  // testing for rows here undid the selection the click had just made.
  React.useEffect(() => {
    if (chartLayer !== "flows" && !layerOn[chartLayer]) setChartLayer("flows");
  }, [chartLayer, layerOn]);

  // The flows are Zürich and every sample is Lisbon, so switching one on would
  // otherwise show nothing at all. Keyed on the set of layers that are on, so
  // turning a second one on does not re-fly the camera.
  const lisbonOn = SAMPLE_FEEDS.some((f) => layerOn[f.id]);
  // A street picked before the map was ready. The list is built from the flows,
  // which can land seconds ahead of the basemap, so the pick waits here and
  // then takes the place of the opening flight.
  const waitingStreetRef = React.useRef<StreetHit | null>(null);
  // Layout, not passive: this has to run in the commit that hands `map` to
  // `goToStreet`, or a pick made in between would be flown over.
  React.useLayoutEffect(() => {
    if (!map) return;
    const street = waitingStreetRef.current;
    waitingStreetRef.current = null;
    if (street) frameStreet(map, street);
    else if (lisbonOn)
      map.flyTo({ center: LISBON, zoom: 11.5, duration: 1200 });
  }, [lisbonOn, map]);
  const rootRef = React.useRef<HTMLDivElement>(null);
  // Namespaced so aria-controls still resolves if two of these ever share a page.
  const uid = React.useId();
  const dataPaneId = `${uid}-data`;
  const widgetsPaneId = `${uid}-widgets`;

  const scheme = useColorScheme() ?? "dark";
  const [basemapId, setBasemapId] =
    React.useState<BasemapId>(DEFAULT_BASEMAP_ID);

  /**
   * The ramp is a property of the basemap, which this used to claim and not do.
   *
   * It was `scheme === "dark" ? "viridis" : "brand"` -- a reading of the
   * reader's theme, with a comment explaining that the basemap was what really
   * mattered. Now the basemap decides: Satellite takes warm because a
   * photograph is neither light nor dark and warm is the ramp that survives
   * being laid over one; Terrain takes blue in light because hillshade is
   * grey-brown and blue is furthest from it. Brand and Blue run light to dark,
   * so their loudest colour is their darkest -- the one that disappears into a
   * dark basemap -- which is why the dark rungs are viridis.
   */
  const mapScheme = mapSchemeFor(basemapId, scheme);

  React.useEffect(() => {
    let cancelled = false;
    fetch(dataUrl)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((collection: { features: FlowFeature[] }) => {
        if (!cancelled) setAll(collection.features);
      })
      // Installed without the data file, most likely. Say so in the panel
      // instead of leaving an empty map that looks like a rendering bug.
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [dataUrl]);

  // One predicate drives the map AND the charts, so the totals beside the map
  // can never describe a different set of roads than the map is drawing.
  /**
   * The facets, their ranges and their choices, derived from the WHOLE layer
   * rather than from what is currently selected.
   *
   * Deriving them from the filtered set instead would make the controls close
   * in behind the reader: narrow the speed range and the slider's own limits
   * would shrink to match, so widening it again becomes impossible.
   *
   * A field is only offered as a facet if the data can actually tell its
   * values apart. `junction` is false on all 7,205 segments in this extract,
   * so a Yes/No control for it would offer a "Yes" that always empties the
   * map -- a control that can only mislead. Choice fields also need to be
   * countable: road NAME has 1,574 distinct values here, which is a search
   * problem rather than a pick-list, and stays in the advanced builder.
   */
  const { facetFields, bounds, choices } = React.useMemo(() => {
    const rows = all ?? [];
    const bounds: Record<string, { min: number; max: number }> = {};
    const choices: Record<string, { value: string; label: string }[]> = {};
    const facetFields: typeof FILTER_FIELDS = [];

    for (const field of FILTER_FIELDS) {
      if (field.type === "number") {
        const values = rows
          .map((r) => Number(r.properties[field.name as keyof FlowProperties]))
          .filter(Number.isFinite);
        if (!values.length) continue;
        const min = Math.floor(Math.min(...values));
        const max = Math.ceil(Math.max(...values));
        if (min >= max) continue;
        bounds[field.name] = { min, max };
        facetFields.push(field);
        continue;
      }
      if (
        field.type === "enum" ||
        field.type === "string" ||
        field.type === "boolean"
      ) {
        const present = new Set(
          rows.map((r) =>
            String(r.properties[field.name as keyof FlowProperties]),
          ),
        );
        if (present.size < 2 || present.size > 50) continue;
        if (field.type !== "boolean") {
          const known = field.options ?? [];
          choices[field.name] = [...present]
            .map((value) => ({
              value,
              label: known.find((o) => o.value === value)?.label ?? value,
            }))
            .sort((a, b) => a.label.localeCompare(b.label));
        }
        facetFields.push(field);
      }
    }
    return { facetFields, bounds, choices };
  }, [all]);

  const predicate = React.useMemo(
    () => compileFilter(filter, FILTER_FIELDS),
    [filter],
  );
  const features = React.useMemo(() => {
    const matched = all ? all.filter((f) => predicate(f.properties)) : [];
    // A drawn zone filters like any other condition, so the stats, the charts,
    // the legend and the painted layer all follow it without knowing it exists
    // -- they already read `features`. Tested against the segment's midpoint
    // rather than its whole geometry: a flow is one road segment, and asking
    // whether a line is "in" a zone has no single answer worth defending here.
    if (!selection) return matched;
    return matched.filter((f) =>
      ringContains(selection, midpoint(f.geometry.coordinates)),
    );
  }, [all, predicate, selection]);

  const points = React.useMemo(
    () =>
      features.map((f) => ({
        position: midpoint(f.geometry.coordinates),
        volume: f.properties.volume,
        // The whole property bag travels with the point, not just the volume
        // the grid aggregates by: a point layer is one dot per segment, so it
        // can be coloured by road type exactly as the line layer is, and that
        // needs the value on the feature MapLibre paints.
        properties: f.properties,
      })),
    [features],
  );

  const cells = React.useMemo(
    () => (viz === "grid" ? gridCells(points) : []),
    [viz, points],
  );

  /**
   * The legend describes whatever the active visualisation encodes. A grid
   * cell sums the segments inside it, so its numbers run an order of magnitude
   * above a single segment's -- showing the segment scale beside a grid would
   * mislabel every colour on the map.
   */
  const edges = React.useMemo(() => {
    const values =
      viz === "grid"
        ? cells.map((c) => c.properties.volume)
        : features.map((f) => f.properties.volume);
    return quantileEdges(values, RAMP_STOPS.length);
  }, [viz, cells, features]);

  /* ------------------------------- colour ------------------------------- */

  const [colorField, setColorField] = React.useState(DEFAULT_COLOR_FIELD);
  const [preset, setPreset] = React.useState(CATEGORICAL_PALETTES[0]!.name);
  /** Null until a ramp is chosen, while the theme's own scheme is in force. */
  const [rampPreset, setRampPreset] = React.useState<string | null>(null);
  /** The stops have been dragged away from whatever the row names. */
  const [rampCustom, setRampCustom] = React.useState(false);
  /** Null means "follow the theme"; an array means the user has taken over. */
  const [stops, setStops] = React.useState<ColorStop[] | null>(null);
  const [themeRamp, setThemeRamp] = React.useState<string[]>([]);
  const [reversed, setReversed] = React.useState(false);
  const [colorOpacity, setColorOpacity] = React.useState(100);
  /**
   * Which depth-1 step the chain is showing, as one value rather than a
   * boolean each.
   *
   * PanelStep given a controlled `open` sets `isOpen` from the prop and never
   * consults the stepper's own openPath, so two controlled siblings both true
   * would both render -- same anchor, same offset, one on top of the other.
   * One state makes "never both" structural instead of something every
   * handler has to remember.
   */
  const [chain, setChain] = React.useState<"colorize" | "size" | null>(null);
  const colorizeOpen = chain === "colorize";
  const sizeOpen = chain === "size";
  const setColorizeOpen = React.useCallback(
    (open: boolean) => setChain(open ? "colorize" : null),
    [],
  );
  const setSizeOpen = React.useCallback(
    (open: boolean) => setChain(open ? "size" : null),
    [],
  );
  const [presetOpen, setPresetOpen] = React.useState(false);
  /** The panel the chain cascades beside -- not a step itself. */
  const [dataPanel, setDataPanel] = React.useState<HTMLElement | null>(null);
  const colorizeTriggerId = React.useId();
  const sizeTriggerId = React.useId();
  const browsePresetsId = React.useId();

  /* Size, which the Colorize panel deliberately does not carry: merging the
     two reached 819px with two rows labelled "Mode" and two "Classification".
     Only numbers -- a size is a quantity, so a road NAME has nothing to
     scale. */
  const sizeFields = React.useMemo(
    () => COLOR_FIELDS.filter((f) => f.type === "number"),
    [],
  );
  /* By value, not single: this layer has always drawn busy roads heavier, and
     arriving flat would be a loss dressed up as a new feature. The feeds
     default to a single size, because they never graduated. */
  const [sizeMode, setSizeMode] = React.useState<SizeMode>("by-value");
  const [sizeField, setSizeField] = React.useState(DEFAULT_COLOR_FIELD);
  const [sizeRadius, setSizeRadius] = React.useState(SIZE_DEFAULTS.radius);
  const [sizeWidth, setSizeWidth] = React.useState(SIZE_DEFAULTS.width);
  const [sizeRadiusRange, setSizeRadiusRange] = React.useState(
    SIZE_DEFAULTS.radiusRange,
  );
  const [sizeWidthRange, setSizeWidthRange] =
    React.useState<[number, number]>(SHIPPED_WIDTH_RANGE);
  /* The shipped control's one number: a multiple of how the layer already
     draws, so 1 is today's map and the volume graduation survives at every
     setting. */
  const [sizeScale, setSizeScale] = React.useState(SIZE_SCALE_DEFAULT);

  /**
   * Hiding the layer folds the chain away with its card.
   *
   * The card collapses to a name and an eye when the layer goes off, and that
   * takes the legend button and the Visualization section these steps hang
   * from with it -- so a docked Colorize or Size would be left configuring a
   * layer nobody can see, with no trigger for PanelStep to return focus to on
   * close. An effect rather than a line in
   * the eye's handler: the camera, the library and a future control can all
   * move `visible`, and only one of them is that button.
   */
  React.useEffect(() => {
    if (visible) return;
    setChain(null);
    setPresetOpen(false);
  }, [visible]);

  const colorFieldType =
    COLOR_FIELDS.find((f) => f.name === colorField)?.type ?? "number";

  /**
   * The scheme's ramp, pulled out of the cascade.
   *
   * MapLibre cannot read a CSS custom property and neither can the stop
   * editor, so the tokens have to be resolved here. Re-read when the scheme
   * changes, and the user's own stops are dropped at the same time: picking a
   * scheme IS picking a ramp, so letting edits survive it would leave the
   * block showing colours from a scheme that is no longer selected.
   */
  // Read rather than depended on: this effect fires when the SCHEME changes,
  // and adding the flag to its deps would make editing the ramp re-run the
  // reset that the flag exists to prevent.
  const rampCustomRef = React.useRef(rampCustom);
  rampCustomRef.current = rampCustom;

  React.useEffect(() => {
    setThemeRamp(readRamp(rootRef.current));
    // A hand-edited ramp survives. The scheme used to change only when the
    // reader switched theme, where discarding their stops was defensible;
    // it now changes when they switch basemap, and throwing away their work
    // for looking at the same data on a photograph would not be.
    if (rampCustomRef.current) return;
    setStops(null);
    setRampPreset(null);
    setRampCustom(false);
  }, [mapScheme]);

  const themeStops = React.useMemo(() => stopsFromRamp(themeRamp), [themeRamp]);
  const rampStops = stops ?? themeStops;

  /**
   * What the numeric branch actually paints with -- the user's stops when they
   * have any, the scheme's ramp otherwise. One value feeds the map, the legend
   * and the panel's gradient, so the three cannot disagree.
   */
  const rampColors = React.useMemo(
    () =>
      rampStops.length
        ? rampFromStops(rampStops, RAMP_STOPS.length)
        : themeRamp,
    [rampStops, themeRamp],
  );

  /**
   * Grid cells, clusters and the heatmap draw an AGGREGATE of many segments, so
   * there is no single road type to match on -- and no honest way to show a
   * category legend beside them. They keep the magnitude ramp whatever the
   * panel says, and the legend follows, which is the same rule the `edges` memo
   * above already applies to the scale itself.
   */
  const aggregate = viz === "grid" || viz === "clusters" || viz === "heatmap";
  const categorical = colorFieldType === "string" && !aggregate;

  const paletteColors = React.useMemo(() => {
    const palette =
      CATEGORICAL_PALETTES.find((p) => p.name === preset) ??
      CATEGORICAL_PALETTES[0]!;
    return reversed ? [...palette.colors].reverse() : palette.colors;
  }, [preset, reversed]);

  /**
   * The categories actually present, commonest first.
   *
   * Derived from the FILTERED features, so narrowing the filters narrows the
   * list -- the count in "showing top 8 of 13 values" is a fact about the data
   * on screen, not about the file.
   */
  const categories = React.useMemo(() => {
    if (colorFieldType !== "string") return { shown: [], total: 0 };
    const counts = new Map<string, number>();
    for (const f of features) {
      const value = String(
        f.properties[colorField as keyof FlowProperties] ?? "",
      );
      if (!value) continue;
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    const shown = ranked.slice(0, MAX_CATEGORIES).map(([value], i) => ({
      value,
      label: colorField === "road" ? (ROAD_LABELS[value] ?? value) : value,
      color: paletteColors[i % paletteColors.length]!,
    }));
    return { shown, total: ranked.length };
  }, [colorField, colorFieldType, features, paletteColors]);

  /**
   * Quantiles of whatever numeric field the colours encode.
   *
   * Separate from `edges`, which stays bound to volume because the line WIDTH
   * encodes volume regardless of colour. Colouring by speed limit while
   * thickness still tracks volume is two encodings on one layer, and they need
   * two domains.
   */
  const colorEdges = React.useMemo(() => {
    if (aggregate || colorFieldType !== "number") return edges;
    if (colorField === DEFAULT_COLOR_FIELD) return edges;
    const values = features.map((f) =>
      Number(f.properties[colorField as keyof FlowProperties]),
    );
    return quantileEdges(values, RAMP_STOPS.length);
  }, [aggregate, colorField, colorFieldType, edges, features]);

  /**
   * The size domain, which is its own for the same reason colorEdges is.
   *
   * Size by speed while colour runs on volume is two encodings on one layer,
   * and reusing the colour domain would scale the dots against numbers they
   * have nothing to do with. Aggregated, the grid cell sums its segments, so
   * only `volume` exists to size by and `edges` is already that domain.
   */
  const sizeEdges = React.useMemo(() => {
    if (aggregate || sizeField === DEFAULT_COLOR_FIELD) return edges;
    const values = features.map((f) =>
      Number(f.properties[sizeField as keyof FlowProperties]),
    );
    return quantileEdges(values, RAMP_STOPS.length);
  }, [aggregate, sizeField, edges, features]);

  /**
   * One expression per property, from the shared builder.
   *
   * `volume` when the layer is aggregated, whatever the panel says -- the
   * same substitution the colour expression makes, and for the same reason: a
   * grid cell or a cluster sums its segments and carries only that total, so
   * sizing it by `speed` would read a property that is not on the feature and
   * draw every one of them at the fallback.
   */
  const sizeProperty = aggregate ? "volume" : sizeField;

  /**
   * Whether this visualisation has a mark whose size anyone can set.
   *
   * A grid draws flows-grid-fill, a fill with no outline; a heatmap draws
   * flows-heat, whose spread is heatmap-radius -- a kernel width, not the
   * size of a thing on the map, and calling it "Size" would be the row lying
   * about what it does. On either, the shipped control hides rather than
   * offering a number the map ignores.
   */
  const sizeable = viz === "lines" || viz === "points" || viz === "clusters";

  const shippedSize = sizeControl === "shipped";
  const sizePaint = React.useMemo(
    () => ({
      radius: sizeExpression({
        mode: shippedSize ? "by-value" : sizeMode,
        size: shippedSize ? SIZE_DEFAULTS.radius * sizeScale : sizeRadius,
        property: sizeProperty,
        range: shippedSize
          ? scaleRange(SIZE_DEFAULTS.radiusRange, sizeScale)
          : sizeRadiusRange,
        edges: sizeEdges,
      }),
      width: sizeExpression({
        mode: shippedSize ? "by-value" : sizeMode,
        size: shippedSize ? SIZE_DEFAULTS.width * sizeScale : sizeWidth,
        property: sizeProperty,
        range: shippedSize
          ? scaleRange(SHIPPED_WIDTH_RANGE, sizeScale)
          : sizeWidthRange,
        edges: sizeEdges,
      }),
    }),
    // Derived inside rather than above: a scaled range is a fresh array every
    // render, and listing one here would make this memo recompute each time
    // and the repaint effect below fire with it.
    [
      shippedSize,
      sizeScale,
      sizeMode,
      sizeProperty,
      sizeRadius,
      sizeWidth,
      sizeRadiusRange,
      sizeWidthRange,
      sizeEdges,
    ],
  );

  /*
   * Read by syncLayer for the paint it sets on add, and deliberately NOT one
   * of its dependencies. syncLayer removes and re-adds every source and layer
   * -- correct for a visualisation change, ruinous for a slider, where it
   * would tear the layer down and build it again on every tick of the drag.
   * The ref is always current, so the paint syncLayer sets is too.
   */
  const sizePaintRef = React.useRef(sizePaint);
  sizePaintRef.current = sizePaint;

  /**
   * Dragging a size slider repaints; it does not rebuild.
   *
   * setPaintProperty on the layers that are actually there -- which is a
   * different set per visualisation, hence the getLayer guards rather than an
   * assumption about which ones exist. Before the first sync there are none
   * and this no-ops.
   *
   * flows-cluster-circle is left alone on purpose: its radius encodes
   * point_count, so resizing it would make a cluster of three look like a
   * cluster of thirty.
   */
  React.useEffect(() => {
    if (!map) return;
    const { radius, width } = sizePaint;
    if (map.getLayer("flows-line")) {
      map.setPaintProperty("flows-line", "line-width", width);
    }
    for (const id of ["flows-point", "flows-cluster-single"]) {
      if (map.getLayer(id)) map.setPaintProperty(id, "circle-radius", radius);
    }
  }, [map, sizePaint]);

  /**
   * Adds the layer if it is missing, then pushes the current data, paint and
   * visibility. Safe to call repeatedly, which it has to be: it runs on every
   * filter change and again after each basemap swap.
   */
  const syncLayer = React.useCallback(
    (map: MapLibreMap) => {
      if (!map.isStyleLoaded()) return;

      // Torn down and rebuilt rather than diffed. Five visualisations need
      // different geometry, different source options (clustering is a property
      // of the SOURCE, not the layer) and different layer types, so there is no
      // shared shape to mutate -- and a stale layer left behind draws the old
      // visualisation underneath the new one.
      for (const id of LAYERS) if (map.getLayer(id)) map.removeLayer(id);
      for (const id of SOURCES) if (map.getSource(id)) map.removeSource(id);
      if (!visible || !features.length) return;

      // rampColors already resolved the tokens, and carries the user's stops
      // when they have edited them. readRamp is the fallback for the first
      // paint, before the effect above has run.
      const ramp = rampColors.length ? rampColors : readRamp(rootRef.current);
      const colour = categorical
        ? matchExpression(colorField, categories.shown, OTHER_COLOR)
        : colorExpression(ramp, colorEdges, [
            "get",
            aggregate ? "volume" : colorField,
          ]);
      const hot = ramp.at(-1) ?? "#888";
      // Multiplied into each layer's designed opacity rather than replacing
      // it: the cluster circles and the grid fill sit at different weights on
      // purpose, and overwriting them would flatten that at 100%.
      const alpha = colorOpacity / 100;

      if (viz === "lines") {
        map.addSource("flows-lines", {
          type: "geojson",
          data: { type: "FeatureCollection", features },
        });
        map.addLayer({
          id: "flows-line",
          type: "line",
          source: "flows-lines",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: {
            "line-color": colour,
            "line-width": sizePaintRef.current.width,
            "line-opacity": 0.9 * alpha,
          },
        });
        return;
      }

      if (viz === "grid") {
        map.addSource("flows-grid", {
          type: "geojson",
          data: { type: "FeatureCollection", features: cells },
        });
        map.addLayer({
          id: "flows-grid-fill",
          type: "fill",
          source: "flows-grid",
          // No fill-outline-color: it defaults to the fill, which is what a
          // choropleth wants. Outlining each cell in the ramp's brightest
          // colour draws a lattice that reads louder than the data inside it.
          paint: { "fill-color": colour, "fill-opacity": 0.75 * alpha },
        });
        return;
      }

      const pointFeatures = points.map(({ position, properties }) => ({
        type: "Feature" as const,
        properties,
        geometry: { type: "Point" as const, coordinates: position },
      }));

      if (viz === "clusters") {
        map.addSource("flows-cluster", {
          type: "geojson",
          data: { type: "FeatureCollection", features: pointFeatures },
          cluster: true,
          clusterRadius: 48,
          clusterMaxZoom: 15,
          // Summed here so the circle can be coloured by the MEAN below. A sum
          // would run far above any single segment and fall off the end of the
          // ramp the legend is describing; a mean stays on the same scale, so
          // one legend remains true for every visualisation.
          clusterProperties: { volume: ["+", ["get", "volume"]] },
        });
        map.addLayer({
          id: "flows-cluster-circle",
          type: "circle",
          source: "flows-cluster",
          filter: ["has", "point_count"],
          paint: {
            // Always the volume ramp, even when the panel is set to a
            // category: a cluster is many segments, and the mean of their road
            // types is not a thing. `aggregate` covers this visualisation, so
            // `colour` above is this same ramp.
            "circle-color": colorExpression(ramp, edges, [
              "/",
              ["get", "volume"],
              ["get", "point_count"],
            ]),
            "circle-opacity": 0.85 * alpha,
            "circle-stroke-width": 1,
            "circle-stroke-color": hot,
            "circle-radius": [
              "interpolate",
              ["linear"],
              ["get", "point_count"],
              2,
              10,
              50,
              18,
              300,
              30,
            ],
          },
        });
        map.addLayer({
          id: "flows-cluster-count",
          type: "symbol",
          source: "flows-cluster",
          filter: ["has", "point_count"],
          layout: {
            "text-field": ["get", "point_count_abbreviated"],
            "text-size": 11,
          },
          // No text-font: the basemap's glyph set is the only one guaranteed to
          // be available, and naming a face it does not ship drops the labels.
          paint: {
            "text-color": "#000",
            "text-halo-color": "#fff",
            "text-halo-width": 1,
          },
        });
        map.addLayer({
          id: "flows-cluster-single",
          type: "circle",
          source: "flows-cluster",
          filter: ["!", ["has", "point_count"]],
          paint: {
            "circle-color": colour,
            "circle-radius": sizePaintRef.current.radius,
            "circle-opacity": 0.9 * alpha,
          },
        });
        return;
      }

      map.addSource("flows-points", {
        type: "geojson",
        data: { type: "FeatureCollection", features: pointFeatures },
      });

      if (viz === "heatmap") {
        map.addLayer({
          id: "flows-heat",
          type: "heatmap",
          source: "flows-points",
          paint: {
            // Weighted by volume, so a busy road counts for more than a quiet
            // one in the same place -- otherwise this draws where segments are
            // dense, which is a map of how the network was cut, not of traffic.
            "heatmap-weight": [
              "interpolate",
              ["linear"],
              ["get", "volume"],
              edges[0] ?? 0,
              0.05,
              edges.at(-1) ?? 1,
              1,
            ],
            "heatmap-intensity": [
              "interpolate",
              ["linear"],
              ["zoom"],
              10,
              0.6,
              16,
              2.4,
            ],
            "heatmap-radius": [
              "interpolate",
              ["linear"],
              ["zoom"],
              10,
              8,
              16,
              26,
            ],
            "heatmap-opacity": 0.85,
            // A heatmap ramp must start transparent at density 0 or it paints
            // the whole viewport with its lowest colour.
            "heatmap-color": [
              "interpolate",
              ["linear"],
              ["heatmap-density"],
              0,
              "rgba(0,0,0,0)",
              0.15,
              ramp[2] ?? "#444",
              0.4,
              ramp[5] ?? "#888",
              0.7,
              ramp[8] ?? "#ccc",
              1,
              hot,
            ],
          },
        });
        return;
      }

      // points, and the fallback for anything else selectable.
      map.addLayer({
        id: "flows-point",
        type: "circle",
        source: "flows-points",
        paint: {
          "circle-color": colour,
          "circle-opacity": 0.85 * alpha,
          "circle-radius": sizePaintRef.current.radius,
        },
      });
    },
    [
      viz,
      features,
      points,
      cells,
      edges,
      visible,
      mapScheme,
      aggregate,
      categorical,
      categories.shown,
      colorEdges,
      colorField,
      colorOpacity,
      rampColors,
    ],
  );

  /**
   * syncLayer, plus a record of what actually landed.
   *
   * syncLayer opens with `if (!map.isStyleLoaded()) return` -- correct, since
   * addSource throws against a half-built style, but it means a sync can do
   * nothing at all and say nothing about it. That is exactly how the data
   * layer vanished on Satellite -> Terrain and nowhere else: MapCanvas handed
   * over a style that applying the hillshade had just un-readied, this bailed,
   * and no error was raised anywhere. The attribute is read by
   * map-workspace-basemap.spec, which is the only way that failure is visible
   * from outside the WebGL canvas.
   */
  const [dataLayerPainted, setDataLayerPainted] = React.useState(false);
  const syncAndReport = React.useCallback(
    (map: MapLibreMap) => {
      // Waited for, not assumed. syncLayer opens with `if
      // (!map.isStyleLoaded()) return`, and isStyleLoaded goes false while
      // tiles settle as well as while a style swaps -- so a sync asked for in
      // that window did nothing and nothing asked again, because its deps had
      // already changed. Removing a layer seconds after load left it painted
      // with no card to switch it off: the panel said the map had nothing on
      // it while the map still drew it.
      whenStyleReady(map, (ready) => {
        syncLayer(ready);
        setDataLayerPainted(LAYERS.some((id) => !!ready.getLayer(id)));
      });
    },
    [syncLayer],
  );

  React.useEffect(() => {
    const map = mapRef.current;
    if (map) syncAndReport(map);
  }, [syncAndReport]);

  /* ----------------------------- what you clicked ----------------------- */

  /**
   * Read through a ref because the map listener is bound once, when the map
   * loads, so anything it closes over is frozen at that render -- the trap the
   * map-rows mockup documents. A click would otherwise be tested against the
   * draw mode that was active when the style settled.
   */
  const drawingRef = React.useRef(drawMode);
  drawingRef.current = drawMode;

  /**
   * The feed dots a click may land on, under the ids SampleMapLayer draws
   * them with, carrying what the panel needs to label a row.
   *
   * Two ids per feed and one mark: useCategoryPointLayer paints the colour dot
   * below `logoZoom` and the operator badge above it, handing over by
   * maxzoom/minzoom, so exactly one of the pair is ever under the pointer.
   *
   * Built from the ADDED feeds rather than the visible ones. A search in the
   * data panel unmounts the cards it filters out, which takes their layers off
   * the map -- and the hit test already drops any id the map does not have, so
   * the broader list costs nothing and cannot go stale the other way.
   */
  const feedTargets = React.useMemo(
    () =>
      addedFeeds.flatMap((feed) =>
        [`${feed.id}-points-dots`, `${feed.id}-points-logos`].map((id) => ({
          id,
          title: feed.title,
          units: feed.units,
        })),
      ),
    [addedFeeds],
  );
  /* In a ref for the same reason drawMode is: a filter inside a feed's card
     changes what is drawn several times a second, and rebinding the map's
     click and mousemove handlers on each of those is work for nothing. */
  const feedTargetsRef = React.useRef(feedTargets);
  feedTargetsRef.current = feedTargets;

  React.useEffect(() => {
    if (!map) return;

    const pickAt = (point: { x: number; y: number }): Pick | "cluster" | null => {
      // Whatever is actually drawn, not what `viz` says: syncLayer tears every
      // layer down and rebuilds it, so for a frame during a visualisation
      // change the state and the style disagree.
      const feeds = feedTargetsRef.current.filter((target) =>
        map.getLayer(target.id),
      );
      const layers = [
        ...PICKABLE.filter((id) => map.getLayer(id)),
        ...feeds.map((target) => target.id),
      ];
      if (!layers.length) return null;

      let hits;
      try {
        hits = map.queryRenderedFeatures(
          [
            [point.x - HIT_PADDING, point.y - HIT_PADDING],
            [point.x + HIT_PADDING, point.y + HIT_PADDING],
          ],
          { layers },
        );
      } catch {
        return null; // the style is mid-swap
      }
      if (!hits?.length) return null;

      // A box can return several marks, and the order MapLibre returns them in
      // is paint order, not distance from the click. The nearest is the one the
      // pointer was aiming at -- and for lines that matters most at a junction,
      // where two roads cross inside a 16px box.
      let best: (typeof hits)[number] | null = null;
      let nearest = Infinity;
      for (const feature of hits) {
        const at = centreOf(feature.geometry);
        if (!at) continue;
        const to = map.project(at);
        const distance = (to.x - point.x) ** 2 + (to.y - point.y) ** 2;
        if (distance < nearest) {
          nearest = distance;
          best = feature;
        }
      }
      if (!best) return null;

      const at = centreOf(best.geometry);
      if (!at) return null;
      const properties = (best.properties ?? {}) as Record<string, unknown>;

      // A cluster is many segments, and the honest answer to a click on one is
      // to take you inside it rather than to describe the average of thirty
      // roads. `point_count` is MapLibre's own marker for the clustered
      // feature, so the single points in the same source fall through.
      if (typeof properties.point_count === "number") return "cluster";

      const feed = feeds.find((target) => target.id === best.layer.id);
      if (feed) {
        return {
          kind: "row",
          at,
          source: feed.title,
          category: String(properties.category ?? ""),
          ...rowFields(properties, feed.units),
        };
      }

      if (best.layer.id === "flows-grid-fill") {
        return {
          kind: "cell",
          at,
          volume: Number(properties.volume ?? 0),
          count: Number(properties.count ?? 0),
        };
      }

      // Coerced rather than cast. These come back out of MapLibre's own tiler,
      // which round-trips a GeoJSON source's properties through its internal
      // encoding -- `junction` has been seen as the string "true" there, and a
      // truthiness test on that is right by accident while `=== true` is
      // silently wrong.
      return {
        kind: "segment",
        at,
        of: {
          name: String(properties.name ?? ""),
          road: String(properties.road ?? ""),
          speed: Number(properties.speed ?? 0),
          junction: properties.junction === true || properties.junction === "true",
          volume: Number(properties.volume ?? 0),
          avg: Number(properties.avg ?? 0),
        },
      };
    };

    const onClick = (event: { point: { x: number; y: number }; lngLat: { lng: number; lat: number } }) => {
      // While a zone is being drawn the click belongs to the drawing. Opening
      // a panel on the segment under the first vertex would both interrupt the
      // draw and cover the map it is being drawn on.
      if (drawingRef.current) return;
      const hit = pickAt(event.point);
      if (hit === "cluster") {
        map.easeTo({
          center: [event.lngLat.lng, event.lngLat.lat],
          zoom: map.getZoom() + 2,
          duration: 400,
        });
        return;
      }
      setPick(hit);
    };

    // The only hint on a map that a mark is a control. Cheap enough to run on
    // every move: the query is bounded to one small box and five layer ids.
    const onMove = (event: { point: { x: number; y: number } }) => {
      if (drawingRef.current) return;
      map.getCanvas().style.cursor = pickAt(event.point) ? "pointer" : "";
    };

    map.on("click", onClick);
    map.on("mousemove", onMove);
    return () => {
      map.off("click", onClick);
      map.off("mousemove", onMove);
      map.getCanvas().style.cursor = "";
    };
  }, [map]);

  /**
   * A pick does not survive a change to what is drawn.
   *
   * Switching the visualisation, switching the layer off or filtering the
   * segment out all leave the panel describing something that is no longer on
   * the map. There is no id to re-find it by -- these features carry a road
   * name at best, and several share one -- so the honest move is to close.
   */
  React.useEffect(() => {
    setPick(null);
  }, [viz, visible]);

  /**
   * Which face the right dock is showing, in the "tabs" arrangement.
   *
   * State and not derived from `pick`, because switching back to Widgets while
   * keeping the selection is the whole point of a tab row -- a derived value
   * would snap straight back to the pick on the next render.
   */
  const [dockTab, setDockTab] = React.useState<"widgets" | "pick">("widgets");

  /**
   * A pick brings the dock to the front and turns it to the pick.
   *
   * Opening the dock is the one piece of panel state a click is allowed to
   * change, and it is honest: the panel it lights is the panel the pick is
   * in. Nothing is closed, nothing is covered, and the Widgets disclosure goes
   * on meaning what it means.
   *
   * **No third surface, and that is the decision, not an accident.** A column
   * of its own was built first and thrown away. Two 340px columns need 712px
   * of a 728px canvas at the narrowest lg, so the pick's column had to do
   * something to the dock, and both answers were wrong in the browser. Closing
   * the dock sent its button dark though nobody pressed it, and pressing it
   * again drew the charts UNDERNEATH the new column with their bars bleeding
   * out below; covering the dock left the button lit for a panel you could not
   * see.
   *
   * The rule that says one column replaces another comes from the control
   * workspace, where it is right -- but there the sheet opens from a card and
   * no chrome advertises its state. Here a lit disclosure does, so "quietly
   * close it" becomes "quietly flip a control the reader never touched". A
   * click may OPEN the dock. It may never close or cover it.
   *
   * The cost of tabs, paid knowingly: a transient thing -- one clicked road --
   * is filed beside a standing one.
   */
  React.useEffect(() => {
    if (!pick) {
      setDockTab("widgets");
      return;
    }
    setDockTab("pick");
    setDeskPanels((open) => (open.widgets ? open : { ...open, widgets: true }));
    setPane("widgets");
  }, [pick]);

  /**
   * Where the pick's volume sits among the things drawn beside it.
   *
   * Against the FILTERED layer, not the whole export: the comparison has to be
   * with what is on screen or it describes a map nobody is looking at. Counted
   * rather than sorted -- one pass over at most a few thousand numbers, run
   * only while a panel is open.
   */
  const standing = React.useMemo<Standing | null>(() => {
    // A feed's dots carry a category and no measure, so there is nothing on
    // that layer for one of them to be busier than.
    if (!pick || pick.kind === "row") return null;
    const values =
      pick.kind === "cell"
        ? cells.map((c) => c.properties.volume)
        : features.map((f) => f.properties.volume);
    if (!values.length) return null;
    const mine = pick.kind === "cell" ? pick.volume : pick.of.volume;
    let above = 0;
    let max = 0;
    for (const value of values) {
      if (value < mine) above += 1;
      if (value > max) max = value;
    }
    return { above, total: values.length, max };
  }, [pick, cells, features]);

  /**
   * The dock is turned away from the charts, so they are not drawn.
   *
   * `hidden` and not unmounted, so the chart filter, the source layer and the
   * scroll position are all exactly as they were when the Widgets tab comes
   * back.
   */
  const widgetsHidden = pick !== null && dockTab === "pick";

  /* The pick's two actions, named once rather than written inline in the
     panel body, so the map handle and the button stay one thing. */
  const zoomToPick = React.useCallback(() => {
    if (!pick) return;
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({
      center: pick.at,
      zoom: Math.max(map.getZoom(), 15),
      duration: 450,
    });
  }, [pick]);

  /*
   * Offered only for a segment that HAS a name. The export carries unnamed
   * service roads and slip lanes, and `name is ""` would narrow the layer to
   * every one of them -- a filter that reads as "this road" and selects two
   * hundred others.
   *
   * Replaces the filter rather than adding to it. A road name is the narrowest
   * condition in the set, so anding it onto whatever is already there usually
   * lands on nothing, and the panel would look like it had cleared the map.
   * The filter panel is where a condition is BUILT; this is a shortcut to the
   * one everybody builds.
   */
  const filterToPickRoad =
    pick?.kind === "segment" && pick.of.name
      ? () => {
          setFilter(
            newGroup("and", [
              { ...newCondition("name", "eq"), value: pick.of.name },
            ]),
          );
          setPick(null);
        }
      : undefined;

  const stats = React.useMemo(() => {
    let total = 0;
    const byRoad = new Map<string, number>();
    const bySpeed = new Map<number, number>();
    const byName = new Map<string, number>();
    for (const { properties } of features) {
      total += properties.volume;
      byRoad.set(
        properties.road,
        (byRoad.get(properties.road) ?? 0) + properties.volume,
      );
      bySpeed.set(
        properties.speed,
        (bySpeed.get(properties.speed) ?? 0) + properties.volume,
      );
      byName.set(
        properties.name,
        (byName.get(properties.name) ?? 0) + properties.volume,
      );
    }
    const roads = [...byRoad.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
      .map(([key, volume]) => ({ label: ROAD_LABELS[key] ?? key, volume }));
    const speeds = [...bySpeed.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([limit, volume]) => ({ label: String(limit), volume }));
    const top = [...byName.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    const peak = top[0]?.[1] ?? 1;
    const ranked = top.map(([label, volume]) => ({
      label,
      percent: Math.round((volume / peak) * 100),
      count: compact.format(volume),
    }));
    return { total, roads, speeds, ranked };
  }, [features]);

  /**
   * Six labels under eleven swatches: the domain, not the ramp's own stops.
   *
   * colorEdges, not edges: these label what the COLOURS mean. Colour by speed
   * limit while the line width still tracks volume and the two domains differ,
   * so labelling the ramp with volume would misread every swatch.
   */
  const ticks = React.useMemo(() => {
    if (colorEdges.length < 2) return undefined;
    return [0, 0.2, 0.4, 0.6, 0.8, 1].map((f) =>
      compact.format(colorEdges[Math.round((colorEdges.length - 1) * f)]!),
    );
  }, [colorEdges]);

  const loading = !all && !failed;
  const meta = failed
    ? "Data unavailable — vehicle-flows.json did not load"
    : all
      ? `${plain.format(features.length)} of ${plain.format(all.length)} segments · sum vehicle volume`
      : "Loading segments…";

  const conditions = countConditions(filter);

  /**
   * One behaviour behind two fields -- the row's at md and up, the overlay's
   * below -- so the phone cannot quietly diverge from the desktop.
   *
   * Searches the flows already loaded, not a geocoder: the placeholder said
   * "places, POIs", which means a network service and a key, for a field that
   * was uncontrolled and wired to nothing. The names are on the features --
   * street and junction -- so the honest version of this control searches
   * those and moves the camera.
   */
  const streetHits = React.useMemo<StreetHit[]>(() => {
    const needle = place.trim().toLowerCase();
    if (needle.length < MIN_STREET_QUERY) return [];
    const by = new Map<string, StreetHit>();
    for (const f of features) {
      const name = f.properties.name;
      if (!name.toLowerCase().includes(needle)) continue;
      let hit = by.get(name);
      if (!hit) {
        hit = { name, segments: 0, volume: 0, bounds: [180, 90, -180, -90] };
        by.set(name, hit);
      }
      hit.segments += 1;
      hit.volume += f.properties.volume;
      for (const [lng, lat] of f.geometry.coordinates) {
        if (lng < hit.bounds[0]) hit.bounds[0] = lng;
        if (lat < hit.bounds[1]) hit.bounds[1] = lat;
        if (lng > hit.bounds[2]) hit.bounds[2] = lng;
        if (lat > hit.bounds[3]) hit.bounds[3] = lat;
      }
    }
    return [...by.values()]
      .sort((a, b) => b.volume - a.volume)
      .slice(0, MAX_STREET_HITS);
  }, [features, place]);

  /**
   * Streets the text matches in the layer but not on the map.
   *
   * Searched over `features`, which is what is DRAWN -- flying to a road the
   * filters have removed lands you on empty basemap, which reads as the
   * search having missed. Counted here so the empty list can say which kind
   * of nothing it is. Only computed when there is nothing drawn to offer,
   * since that is the only state that asks the question.
   */
  const hiddenStreets = React.useMemo(() => {
    const needle = place.trim().toLowerCase();
    if (needle.length < MIN_STREET_QUERY || streetHits.length || !all) return 0;
    const names = new Set<string>();
    for (const f of all) {
      if (f.properties.name.toLowerCase().includes(needle))
        names.add(f.properties.name);
    }
    return names.size;
  }, [all, place, streetHits]);

  /**
   * Frames the whole street, rather than flying to one segment at a fixed
   * zoom. The export cuts a street at every junction, so "Badenerstrasse" is
   * 75 of them over three kilometres; zoom 14 on the first one put most of
   * what was asked for off the screen.
   */
  const goToStreet = (hit: StreetHit) => {
    if (map) frameStreet(map, hit);
    else waitingStreetRef.current = hit;
    // Collapses on a hit, and only on the phone, where the field is covering
    // the map it was asked to fly.
    setSearchOpen(false);
  };

  /*
   * The two panel disclosures, named once and placed twice.
   *
   * `topBar` is what moves them, and both arrangements render these same two
   * functions rather than their own copy of the button -- so there is one Data
   * layers toggle in this file, not two that have to be kept in step while the
   * arrangement is being judged.
   *
   * Which one applies is still a width question, not an arrangement one: from
   * lg up the panels are independent and `deskPanels` answers "which ones",
   * below lg they share one tray and `pane` answers "which one". The edges
   * arrangement moves where the controls sit; it does not merge the two state
   * models.
   */
  const edgeBar = topBar === "edges";
  const PANEL_META = {
    data: { label: "Data layers", Icon: Layers, controls: dataPaneId },
    widgets: { label: "Widgets", Icon: BarChart3, controls: widgetsPaneId },
  } as const;

  /*
   * lg and up: both panels fit, so each is its own toggle.
   *
   * The Widgets toggle means the DOCK, not the charts in it: a pick is filed
   * as a tab in the same panel, so this control keeps one label, one lit
   * state and one job whether you are reading a chart or a road. That is the
   * whole reason the pick is a tab and not a column of its own.
   */
  const deskPanelToggle = (key: "data" | "widgets") => {
    const { label, Icon, controls } = PANEL_META[key];
    return (
      <IconHint label={label}>
        <Button
          variant={deskPanels[key] ? "default" : "secondary"}
          size="icon"
          aria-label={label}
          aria-expanded={deskPanels[key]}
          aria-controls={controls}
          onClick={() =>
            setDeskPanels((open) => ({ ...open, [key]: !open[key] }))
          }
          className="hidden lg:inline-flex"
        >
          <Icon />
        </Button>
      </IconHint>
    );
  };

  /*
   * Below lg: one tray, so the lit one closes and the other swaps. The same
   * after:-inset-2 slop the shipped switcher carries -- a 36px box with a 52px
   * thumb, which is the control-size ladder kept and WCAG 2.2 cleared.
   *
   * `lg:hidden` on the button itself rather than on a wrapper, because in the
   * edges arrangement there is no wrapper: it sits at the end of a column next
   * to its lg counterpart, and exactly one of the pair is ever displayed.
   */
  const trayPanelToggle = (key: "data" | "widgets") => {
    const { label, Icon, controls } = PANEL_META[key];
    return (
      <IconHint label={label}>
        <Button
          variant={pane === key ? "default" : "secondary"}
          size="icon"
          aria-label={label}
          aria-expanded={pane === key}
          aria-controls={controls}
          onClick={() => setPane((open) => (open === key ? null : key))}
          className="relative after:absolute after:-inset-2 after:content-[''] lg:hidden"
        >
          <Icon />
        </Button>
      </IconHint>
    );
  };

  return (
    /*
     * The whole block, so the row of icons is ONE tooltip group.
     *
     * That is what the provider buys: Base UI makes the next tooltip in a
     * group instant once one has been read, so naming the basemap tile and
     * then sliding along to the overflow costs the wait once rather than at
     * every button. Per-tooltip delays would give the same pause and lose
     * exactly that.
     *
     * It renders no element of its own, so the block's root is still the box
     * below and nothing a consumer measures has moved.
     */
    <TooltipProvider delay={HINT_DELAY} closeDelay={0}>
      <div
        ref={rootRef}
        data-map-scheme={mapScheme}
        data-map-layer={dataLayerPainted ? "on" : "off"}
        className={cn(
          // svh, not dvh. dvh tracks the mobile address bar as it hides and
          // shows, so every scroll gesture would resize this box -- and MapLibre
          // watches the container with a ResizeObserver, so each one would cost a
          // map resize. It would also reflow the block when the title's input
          // takes focus and raises the soft keyboard. svh does not move.
          //
          // The 480px floor is for landscape phones: 75svh of a 390px-tall
          // viewport is 292px, which cannot hold a 56px bar and a docked panel.
          "relative isolate h-[max(480px,75svh)] w-full overflow-hidden rounded-xl border border-border md:h-[700px] lg:h-[760px]",
          className,
        )}
      >
        <MapCanvas
          className="absolute inset-0"
          basemap={basemapId}
          mapboxToken={mapboxToken}
          workerUrl={WORKER_URL}
          center={[8.5417, 47.3769]} // Zürich, the extent of the flow export
          zoom={11.6}
          // Below lg this block is a panel on a page that scrolls, so the map
          // must not swallow a one-finger drag. 1024 is the same boundary the
          // layout switches on.
          cooperativeGesturesBelow={1024}
          onStyleReady={(ready) => {
            mapRef.current = ready;
            setMap(ready);
            syncAndReport(ready);
          }}
        />

        {/*
          Top bar.

          Every control on this row does something. Seven of them did not: the
          collapse button, the Data layers and Widgets icons, the search field and
          both drawing buttons were decorative, and so was Export report -- under
          a comment calling it "the one control here that is not decorative".

          What survives below lg is still a width decision, not a behaviour one.
          The budget is tight enough to be worth writing down: a 375px phone
          minus the docs page's px-6 gutters leaves the block 327px; minus the
          border and px-2 that is 309px of bar. The switcher is 2x36 + 8 = 80px,
          the basemap another 36, export another 36, and the gaps between them
          32 -- which leaves the title around 125px against a 180px floor in its
          edit state. So search and the draw tools start at md, where there is
          room for them, and the title keeps the phone to itself.

          A hidden child is display:none, so it is not a flex item and does not
          contribute a gap either.
        */}
        <div
          data-slot="map-toolbar"
          // Labelled, but deliberately NOT role="toolbar".
          //
          // The role promises arrow-key traversal and a single tab stop, and
          // this row cannot keep that promise: it holds two text fields. The
          // repo's patterns/toolbar.tsx implements the behaviour, but its
          // focusables() matches `input:not([disabled])` and its handler calls
          // preventDefault() on ArrowLeft/Right with no guard for a text field,
          // so adopting it here would move focus out of the map title instead of
          // moving the caret inside it. Its only consumer is a pill of ten icon
          // buttons, which is why that has never bitten.
          //
          // A role nothing implements is worse than no role: it tells a screen
          // reader user to expect arrow keys that do nothing.
          aria-label="Map controls"
          className={cn(
            "absolute inset-x-0 top-0 flex h-14 items-center px-2 lg:px-4",
            // A scrim under the row, below md.
            //
            // Every control here carries bg-card/95 and its own backdrop blur;
            // the title carries nothing and sits on bare map. That is legible
            // over dark tiles and poor over Satellite or a light Plan, and the
            // phone is where the title is longest relative to the space it has.
            // A gradient rather than a bar, so the row does not read as a second
            // piece of chrome above the map -- the same treatment the basemap
            // thumbnails use to protect their captions.
            "max-md:bg-linear-to-b max-md:from-background/85 max-md:via-background/55 max-md:to-transparent",
            // While the phone's search field is open it covers the row, and a
            // covered control must not still be tabbable or announced -- or the
            // keyboard walks into buttons nobody can see. visibility, not
            // display: it takes them out of the tab order and the a11y tree
            // while they keep their boxes, so opening the field reflows nothing.
            // The overlay is the last child, which is why it is spared.
            searchOpen && "max-md:[&>*:not(:last-child)]:invisible",
          )}
        >
          {/*
            A real heading, which this block had none of: `<h1>`..`<h6>` and
            aria-level both returned nothing across the whole file, so the
            workspace gave a screen reader no outline at all and the map's name
            read as one more button in a row of them.

            An `h2` element rather than role="heading": InlineEdit's title
            variant is built to be wrapped in one -- it "takes its type from the
            parent" -- and Tailwind's preflight strips the browser's own h2 type,
            so this is semantics at no visual cost. Level 2, one under the page
            title, matching how dashboard-workspace labels its report name.

            min-w-0 on both: the h2 is now the flex item that has to be allowed
            to shrink, and InlineEdit still needs it for its own `truncate` span.
          */}
          {/*
            Three columns, as production builds this bar: `flex-1/3` on each of
            three children, 8px between their members. Measured off the live app
            rather than guessed from a screenshot -- at a 2560px viewport the
            columns are 843px each, the control cluster starts at 859 (the 1/3
            mark plus the bar's p-4), and the search field is a fixed 350.

            The cluster is NOT centred on the bar, which is what the previous
            attempt here did: it begins at the one-third mark and runs left to
            right -- data, search, drawing, charts -- so the row reads as a
            title, then a workbench, then the one action that leaves the page.
            Centring the field put it 192px right of where production has it and
            split the two panel toggles to opposite ends of the row.

            A third is the BASIS, not a fixed width -- `flex: 1 1 33.333%`, the
            same as production's, whose title input carries `min-width: 0` for
            exactly this reason. Our bar is never 2560px wide: at the narrowest
            lg viewport it is 726, where a third of a column, the cluster and
            Export add up to 861. Something has to give, and it is the title,
            which truncates. Fixing the column at a third instead pushed Export
            151px outside a root that is overflow-hidden -- clipped away with no
            scrollbar and nothing to show it had gone.
          */}
          <div className="flex min-w-0 grow basis-1/3 items-center gap-2 pr-2">
            {/* The left edge, in the edges arrangement: the disclosure for the
                panel that docks on this side, at every width. In the shipped one
                this control is in the middle cluster at lg and at the far right
                below it -- two places for the control pressed most. */}
            {edgeBar ? deskPanelToggle("data") : null}
            {edgeBar ? trayPanelToggle("data") : null}
            <h2 className="min-w-0">
              <InlineEdit
                value={title}
                onValueChange={setTitle}
                label="Map name"
                variant="title"
                // min-w-0 so the title can actually truncate. InlineEdit is a
                // flex item whose read state is itself inline-flex around a
                // `truncate` span, and truncation needs min-w-0 at every level
                // of that chain -- without it the span refuses to shrink below
                // its text and pushes the controls to its right out of a bar
                // that is overflow-hidden, which clips them with no scrollbar
                // and no ellipsis to show for it.
                className="min-w-0"
              />
            </h2>
          </div>

          {/*
            The middle third: the workbench. Data, search, drawing, charts, in
            production's order.

            The two panel toggles sit together here rather than at opposite ends
            of the row. They were decorative before, because CSS forced both
            panels open at this width and there was nothing to toggle;
            `deskPanels` is that missing state. Below lg they give way to the
            switcher in the third column, which answers the different question
            of which single panel is on screen.
          */}
          <div className="flex shrink-0 items-center gap-2">
            {/* Edges keeps this third for the controls that act on the map --
                the field and the drawing tools -- and nothing else. */}
            {edgeBar ? null : deskPanelToggle("data")}

            {/* Behaviour lives in StreetSearch, which the phone overlay
                shares. Production's field is a fixed 350px; 320 at lg is the
                nearest step that leaves the cluster inside a 726px bar at the
                smallest lg viewport, and 12rem is what fits at md, where the
                third column also carries the panel switcher and the basemap
                tile. */}
            <StreetSearch
              className="hidden w-48 md:block lg:w-80"
              value={place}
              onValueChange={setPlace}
              hits={streetHits}
              hidden={hiddenStreets}
              onChoose={goToStreet}
            />

            {/* Below md the field is this button, and opening it reveals the
                overlay at the end of the bar. A disclosure, so aria-expanded --
                but no aria-controls: the overlay only exists while it is open,
                and an aria-controls pointing at nothing is worse than none.

                The same after:-inset-2 hit slop as the switcher and the basemap
                trigger, for the same reason: 36px is what the control-size
                ladder pins, and the pseudo-element buys a thumb 52px without
                moving a pixel. */}
            <Button
              variant="secondary"
              size="icon"
              aria-label="Search streets and junctions"
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen(true)}
              className="relative after:absolute after:-inset-2 after:content-[''] md:hidden"
            >
              <Search />
            </Button>

            {/* The real control, from the registry: Select, freehand, circle and
                polygon with S/F/C/P, drawing onto the live map. The two buttons
                here before were a pointer icon and a chevron that opened
                nothing -- this is that shape, made real.

                --draw-size, not a descendant selector on its buttons: the
                component is built for the map corner, where 32px matches the
                zoom stack and the basemap tile, and this row is 36px. It takes
                its size from one custom property, so a consumer sets the whole
                control without reaching past it. */}
            {/* On the phone too. It used to stop at md, so a zone could not be
                drawn on the device most likely to be standing in the street
                looking at one. */}
            <MapDrawControl
              className="flex [--draw-size:2.25rem]"
              mode={drawMode}
              onModeChange={setDrawMode}
            />

            {edgeBar ? null : deskPanelToggle("widgets")}
          </div>

          {/*
            The last third. Production leaves it empty and pins Export to the
            bar's right edge; justify-end reaches the same place without taking
            the button out of flow, which matters here because this column also
            holds the two controls that only exist below lg.
          */}
          <div className="flex grow basis-1/3 items-center justify-end gap-2 pl-2">
            {/*
              Panel switcher, below lg only.

              Two buttons with aria-expanded/aria-controls, not a toggle group:
              this reveals and hides a region, which is the disclosure pattern,
              and aria-controls states a relationship a toggle group has no way
              to express.

              The 36px box stays -- the control-size ladder pins icon buttons to
              exactly 36px -- and `after:-inset-2` grows the hit area to 52px for
              a thumb without moving a pixel. Same trick sidebar.tsx uses, and
              elementFromPoint resolves a hit on the pseudo-element back to the
              button, so it is testable rather than merely asserted.
            */}
            {/* A toggle each, not a radio pair: the lit one closes, so the map
                can be seen whole. Below lg these two ARE the top navigation, so
                they are the way out of a tray as well as the way between them.

                In the edges arrangement this pair is split across the two ends
                of the row, so there is no switcher to group -- and `data-slot`
                goes with the group, not the buttons. The responsive suite counts
                what is in here, which is one more reason the shipped
                arrangement's markup is left exactly as it was. */}
            {edgeBar ? null : (
              <div
                data-slot="panel-switcher"
                className="flex items-center gap-2 lg:hidden"
              >
                {trayPanelToggle("data")}
                {trayPanelToggle("widgets")}
              </div>
            )}

            {/* The basemap's phone home, a sibling of the panel switcher rather
                than a member of it -- that slot means the two panel disclosures,
                and the responsive suite counts them.
                MapControls is desktop-only, which was free while its buttons did
                nothing. One of them does now, so it needs somewhere below lg,
                and the bottom-right corner is not it: the data panel docks there
                and MapLibre's attribution owns what is left. */}
            {/* md to lg only: below md it is in the overflow menu, and from lg
                up MapControls carries it in the map's corner. */}
            {/* Edges takes the basemap out of the bar entirely -- it has three
                homes today, and none of them is beside the control it belongs
                with. See MapControls at the foot of this file. */}
            {edgeBar ? null : (
              /* The hint goes round the SWITCHER, not round its trigger.
                 `trigger` is handed to Base UI's PopoverTrigger as its
                 `render` element and Base UI MERGES the popover's props onto
                 whatever that is -- its own docblock says so. An IconHint
                 there would be given the click handler and the aria-expanded
                 and would quietly drop both, leaving a basemap tile that names
                 itself on hover and opens nothing. Wrapping the switcher gets
                 the same hover area, since its popover is portalled and its
                 div holds only the trigger. */
              <IconHint
                label={`Basemap: ${BASEMAP_BY_ID[basemapId]?.label ?? ""}`}
              >
                <BasemapSwitcher
                  className="hidden md:flex lg:hidden"
                  value={basemapId}
                  onValueChange={setBasemapId}
                  side="bottom"
                  align="end"
                  trigger={
                    <Button
                      variant="secondary"
                      size="icon"
                      aria-label={`Basemap: ${BASEMAP_BY_ID[basemapId]?.label ?? ""}`}
                      className="relative after:absolute after:-inset-2 after:content-['']"
                    >
                      <MapIcon />
                    </Button>
                  }
                />
              </IconHint>
            )}

            {/* Downloads what is on screen -- the filtered flows, including any
                drawn zone -- through the registry's own toCsv/downloadFile. It
                had no onClick at all.

                size="default", not "sm": every other control on this row is a
                36px icon button, and this was 32. That is the mismatch
                control-size.spec.ts was written about, which it missed here
                because it only measured /preview/button-control-ladder. */}
            {/* Named only up to xl. The label inside is `hidden xl:inline`,
                so between md and xl -- which is most laptops -- this is a
                sparkle glyph and nothing else, and from xl up it says its own
                name. Hinted at both, the tooltip at 1500px printed "Export
                report" directly under a button already reading "Export
                report". */}
            <IconHint label="Export report" className="xl:hidden">
              <Button
                aria-label="Export report"
                className="hidden md:inline-flex"
                disabled={!features.length}
                onClick={() =>
                  downloadFile(
                    toCsv(
                      features.map(
                        (f) =>
                          f.properties as unknown as Record<string, unknown>,
                      ),
                      EXPORT_COLUMNS,
                    ),
                    `${title || "flows"}.csv`,
                    "text/csv;charset=utf-8",
                  )
                }
              >
                <Sparkles data-icon="inline-start" />
                {/* xl, not sm. The label is ~90px, and below xl that 90px is
                    the difference between a readable map name and "Zür...": at
                    the narrowest lg viewport the bar is 726px, the cluster
                    takes 478 of it, and whatever Export does not use goes to
                    the title. Measured both ways -- with the label the title
                    gets 72px, and without it 164. */}
                <span className="hidden xl:inline">Export report</span>
              </Button>
            </IconHint>

            {/*
              The phone's overflow.

              342px holds a title and four controls before something has to go,
              and the two that go are the ones you reach for least while moving
              around a map: the export, which is an end-of-task action, and the
              basemap, which is set once. Search, the two panels and the drawing
              tools stay on the row.

              The basemaps are radio items rather than the BasemapSwitcher's own
              popover: a popover opened from inside a menu is two layers of
              dismissal over a 342px screen, and the thumbnails it exists to
              show would be 100px wide here.
            */}
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="secondary"
                    size="icon"
                    aria-label="More map options"
                    className="relative after:absolute after:-inset-2 after:content-[''] md:hidden"
                  />
                }
              >
                <MoreVertical />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-auto min-w-48">
                <DropdownMenuItem
                  disabled={!features.length}
                  onClick={() =>
                    downloadFile(
                      toCsv(
                        features.map(
                          (f) =>
                            f.properties as unknown as Record<string, unknown>,
                        ),
                        EXPORT_COLUMNS,
                      ),
                      `${title || "flows"}.csv`,
                      "text/csv;charset=utf-8",
                    )
                  }
                >
                  <Sparkles />
                  Export report
                </DropdownMenuItem>
                {edgeBar ? null : <DropdownMenuSeparator />}
                {/* The label goes INSIDE the radio group. Base UI's GroupLabel
                    labels the group it is in, and one with no group around it
                    throws (error #31) when the menu opens -- so the menu simply
                    did not appear, with nothing failing anywhere else. */}
                {edgeBar ? null : (
                  <DropdownMenuRadioGroup
                    value={basemapId}
                    onValueChange={(value: string) =>
                      setBasemapId(value as BasemapId)
                    }
                  >
                    <DropdownMenuLabel>Basemap</DropdownMenuLabel>
                    {BASEMAPS.map((basemap) => (
                      <DropdownMenuRadioItem
                        key={basemap.id}
                        value={basemap.id}
                        closeOnClick
                      >
                        {basemap.label}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* The right edge: the charts panel docks on this side at lg, and
                the tray it shares below lg is reached from the same corner. The
                export keeps its place to its left, so the edge itself belongs to
                the panel rather than to an action that leaves the page. */}
            {edgeBar ? deskPanelToggle("widgets") : null}
            {edgeBar ? trayPanelToggle("widgets") : null}
          </div>

          {searchOpen ? (
            <div className="bg-card/95 absolute inset-0 flex items-center gap-2 px-2 backdrop-blur md:hidden">
              <StreetSearch
                className="flex-1"
                inputRef={searchFieldRef}
                value={place}
                onValueChange={setPlace}
                hits={streetHits}
                hidden={hiddenStreets}
                onChoose={goToStreet}
                onEscape={() => setSearchOpen(false)}
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close search"
                onClick={() => setSearchOpen(false)}
                className="relative shrink-0 after:absolute after:-inset-2 after:content-['']"
              >
                <X />
              </Button>
            </div>
          ) : null}
        </div>

        {/*
          The library. Mounted at the block's root rather than inside the panel
          so its overlay covers the workspace, and kept out of the panel's own
          scrolling body -- a dialog rendered inside a scroll container inherits
          its clipping.
        */}
        <DataLibraryDialog
          open={libraryOpen}
          onOpenChange={setLibraryOpen}
          added={added}
          onAdd={addLayers}
          onUpload={uploadFeed}
          feeds={catalogue}
          // The same directory the layers themselves load from, so a card draws
          // the dataset it is offering rather than a stand-in for it.
          dataUrl={`${BASE_PATH}/data`}
        />

        {drawMode ? (
          <MapDrawBanner
            className="absolute top-16 left-1/2 w-[min(30rem,calc(100%-6rem))] -translate-x-1/2"
            mode={drawMode}
            points={draw.points}
            lineWidthMeters={lineWidth}
            onLineWidthChange={setLineWidth}
            onDone={draw.finish}
            onCancel={draw.cancel}
          />
        ) : null}

        {/*
          Data panel.

          Below lg it docks to the bottom of the block at full width; from lg up
          it returns to the 340px column on the left. Every inset is named at both
          tiers on purpose. tailwind-merge treats top/right/bottom/left as four
          separate conflict groups, and inset-x collides only with left and right,
          so `inset-x-2 bottom-10` + `lg:left-4 lg:top-16` leaves ALL FOUR set at
          lg -- left:16px and right:8px, top:64px and bottom:40px -- and an
          absolutely positioned box with both insets on an axis stretches. Nothing
          gets dropped to warn you; the panel just goes full-bleed and the
          invisible half swallows clicks. Hence the explicit *-auto resets.

          bottom-10 rather than bottom-2 because MapLibre's attribution sits
          bottom-right at z-index 2 while everything in here is z-auto, so the
          badge paints OVER this panel rather than under it. Compact, it occupies
          10px to 34px from the bottom; 40px is the first value that clears it, so
          the badge is not stealing a tap target from the panel's own corner.
        */}
        {/* PanelStepper adds no wrapper of its own -- children render straight
            through, and only the dock it owns is a real element -- so wrapping
            the data panel here does not disturb its absolute positioning. */}
        <PanelStepper anchor={dataPanel}>
          <BottomTray
            open={pane === "data"}
            onOpenChange={(next) => setPane(next ? "data" : null)}
            snap={traySnap}
            onSnapChange={setTraySnap}
            label="Data layers"
            // bottom-10, not the tray's own bottom-0: MapLibre's attribution
            // sits bottom-right at z-index 2 and this is z-20, so a tray docked to
            // the edge hides the credit the tiles are served under. 40px is the
            // first value that clears the compact badge -- the same number the
            // docked panel used before the tray existed.
            className="inset-x-2 bottom-10"
          >
            <FloatingPanel
              ref={setDataPanel}
              id={dataPaneId}
              className={cn(
                // Below lg the tray owns the geometry and this fills it; the
                // bottom corners go, because the tray is docked to the edge.
                // pb-8 keeps content clear of MapLibre's attribution, which paints
                // at z-index 2 over everything in here, and pt-2 clears the
                // grabber laid over this panel's top edge.
                "h-full w-full pt-2 pb-8",
                "lg:inset-x-auto lg:left-4 lg:right-auto lg:top-16 lg:bottom-auto lg:absolute lg:h-auto lg:max-h-[calc(100%-10rem)] lg:w-[340px] lg:pt-0 lg:pb-0",
                // Below lg `pane` decides; from lg up the bar's own disclosure
                // does, which is what makes that button honest.
                //
                // Kept on the panel even though the tray now carries the box.
                // `hidden` on the tray gives its children no boxes, but
                // getComputedStyle on THIS element still reports whatever
                // display it was given -- so a panel left permanently `flex`
                // reads as visible to anything inspecting it, and the
                // responsive suite checks aria-expanded against exactly that.
                pane === "data" ? "flex" : "hidden",
                deskPanels.data ? "lg:flex" : "lg:hidden",
              )}
            >
              <FloatingPanelHeader>
                <Tabs value={tab} onValueChange={(v) => setTab(v as LayerTab)}>
                  <TabsList>
                    <TabsTrigger value="data">Data</TabsTrigger>
                    <TabsTrigger value="zones">Zones</TabsTrigger>
                  </TabsList>
                </Tabs>
                <FloatingPanelActions>
                  {/* Opens the library. It had no onClick: the panel already
                    listed every sample feed, so there was nothing this could
                    add, and it sat there claiming otherwise. */}
                  <IconHint label="Add data layer">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Add data layer"
                      aria-haspopup="dialog"
                      onClick={() => setLibraryOpen(true)}
                    >
                      <Plus />
                    </Button>
                  </IconHint>
                </FloatingPanelActions>
              </FloatingPanelHeader>

              <FloatingPanelBody>
                {/* p-2, not px-2 pb-2: the body scrolls, so a control flush against
                its top edge gets its focus ring sliced off. */}
                <div className="space-y-2 p-2">
                  <InputGroup>
                    <InputGroupAddon>
                      <Search />
                    </InputGroupAddon>
                    <InputGroupInput
                      placeholder={
                        tab === "data" ? "Search data" : "Search zones"
                      }
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </InputGroup>

                  {/* Zürich, so it belongs with the feeds rather than the
                    areas -- and it is the only layer here that is not one of
                    the hub's samples. */}
                  {tab === "data" && added.includes(FLOWS_ID) ? (
                    <DataLayerCard
                      name={LAYER_NAME}
                      onRemove={() => removeLayer(FLOWS_ID)}
                      meta={meta}
                      metaIcon={<Hash />}
                      visualizationType={viz}
                      onVisualizationTypeChange={setViz}
                      unavailableVisualizations={UNAVAILABLE}
                      unavailableVisualizationReason="this layer is road segments, with no zone polygons and no timestamps"
                      // Expanded follows visibility, as it does for every sample
                      // layer below. The card enforces this too; passing it here
                      // keeps the rule readable at the call site.
                      expanded={visible}
                      visible={visible}
                      onVisibilityChange={setVisible}
                      filters
                      filterCount={conditions || undefined}
                      onColorize={() =>
                        setChain((c) => (c === "colorize" ? null : "colorize"))
                      }
                      colorizeOpen={colorizeOpen}
                      colorizeTriggerId={colorizeTriggerId}
                      // The legend describes what is actually painted, which is not
                      // always what the panel is set to: an aggregate visualisation
                      // keeps the magnitude ramp even while the panel says "Road type",
                      // because a grid cell has no single road type. `categorical` is
                      // already false in that case, so this follows the map by
                      // construction rather than by remembering to.
                      legend={
                        loading ? (
                          <Skeleton className="h-2.5 w-full" />
                        ) : categorical && categories.shown.length ? (
                          <LegendCategorical
                            items={categories.shown.map((c) => ({
                              label: c.label,
                              color: c.color,
                            }))}
                          />
                        ) : (
                          <LegendRamp
                            colors={rampColors.length ? rampColors : undefined}
                            ticks={ticks}
                            showTicks={Boolean(ticks)}
                          />
                        )
                      }
                      filtersAction={
                        <Popover>
                          <IconHint label="Edit Vehicle Flows filters">
                            <PopoverTrigger
                              render={
                                <Button
                                  variant="ghost"
                                  size="icon-xs"
                                  aria-label="Edit Vehicle Flows filters"
                                >
                                  <ListFilter />
                                </Button>
                              }
                            />
                          </IconHint>
                          {/* 440px is wider than a phone. The popup is portalled and
                          fixed-positioned, and Base UI's collision handling SHIFTS
                          it but never SHRINKS it, so at 375px the right-hand ~65px
                          -- the value inputs -- hangs off-screen with no way to
                          reach it. --available-width comes off the positioner and
                          inherits down to here, so it already accounts for the
                          anchor and the collision padding; a viewport calc() would
                          not. */}
                          <PopoverContent
                            align="end"
                            className="w-[440px] max-w-[var(--available-width)] p-3"
                          >
                            <FilterBuilder
                              fields={FILTER_FIELDS}
                              value={filter}
                              onValueChange={setFilter}
                            />
                          </PopoverContent>
                        </Popover>
                      }
                      filtersContent={
                        loading ? (
                          <Skeleton className="h-32 w-full" />
                        ) : (
                          <FilterFacets
                            fields={facetFields}
                            value={filter}
                            onValueChange={setFilter}
                            bounds={bounds}
                            choices={choices}
                          />
                        )
                      }
                    >
                      {/* Through the card's `children` slot, which it already
                        documents as extra controls for the active
                        visualisation. Nothing in DataLayerCard changes, so no
                        visual baseline moves. */}
                      {shippedSize ? (
                        sizeable ? (
                          <SizeSliderRow
                            id={sizeTriggerId}
                            layerName={LAYER_NAME}
                            value={sizeScale}
                            onValueChange={setSizeScale}
                          />
                        ) : null
                      ) : (
                        <SizeTriggerRow
                          id={sizeTriggerId}
                          layerName={LAYER_NAME}
                          open={sizeOpen}
                          onClick={() =>
                            setChain((c) => (c === "size" ? null : "size"))
                          }
                          // The number that is actually doing something. This
                          // layer draws as lines or as circles depending on the
                          // visualisation, and a row reading "9 px" above a map of
                          // road segments names a setting nothing on screen uses.
                          summary={sizeSummary({
                            mode: sizeMode,
                            size: viz === "lines" ? sizeWidth : sizeRadius,
                            range:
                              viz === "lines" ? sizeWidthRange : sizeRadiusRange,
                            fieldLabel: sizeFields.find(
                              (f) => f.name === sizeProperty,
                            )?.label,
                          })}
                        />
                      )}
                    </DataLayerCard>
                  ) : null}

                  {/* The data hub's own sample feeds, as layers. Each card loads
                    its CSV the first time it is switched on, infers its own
                    columns, and so brings its own colorize fields, filters and
                    legend -- a feed added to the catalogue needs no code here.

                    Split by the feed's section: the Data tab lists the feeds, the
                    Zones tab the areas and the regulations. That is the
                    distinction the hub already draws, and the reason the Zones
                    tab exists. */}
                  {visibleFeeds.map((feed) => (
                    <SampleMapLayer
                      key={feed.id}
                      feed={feed}
                      map={map}
                      dataUrl={`${BASE_PATH}/data`}
                      visible={Boolean(layerOn[feed.id])}
                      onVisibleChange={(on) => setLayerVisible(feed.id, on)}
                      onSampleChange={onSampleChange}
                      onRemove={() => removeLayer(feed.id)}
                      sizeControl={sizeControl}
                    />
                  ))}

                  {/* Two different emptinesses, and they want different words: a
                    search that matched nothing is the reader's filter, while a
                    tab with no layers in it is an invitation to add one. Saying
                    "nothing matches" over an empty map would be a dead end. */}
                  {visibleFeeds.length === 0 ? (
                    query.trim() ? (
                      <p className="text-muted-foreground px-1 py-6 text-center text-sm">
                        Nothing here matches &ldquo;{query}&rdquo;.
                      </p>
                    ) : (
                      <div className="px-1 py-6 text-center">
                        {/* Three different emptinesses. "No other layers" only
                          reads right while the flows card is above it; once that
                          has been removed too, the panel is genuinely bare and
                          should say so. */}
                        <p className="text-muted-foreground text-sm">
                          {tab !== "data"
                            ? "No zones or regulations yet."
                            : added.includes(FLOWS_ID)
                              ? "No other layers yet."
                              : "No data layers yet."}
                        </p>
                        <Button
                          variant="secondary"
                          size="sm"
                          className="mt-3"
                          onClick={() => setLibraryOpen(true)}
                        >
                          <Plus data-icon="inline-start" />
                          Add from library
                        </Button>
                      </div>
                    )
                  ) : null}
                </div>
              </FloatingPanelBody>
            </FloatingPanel>
          </BottomTray>

          {/* Colorize cascades beside the data PANEL, not beside the legend that
              opens it: anchoring to the control would staircase the chain down
              the screen instead of lining each panel up with its parent.

              The step draws the header, so ColorizePanel's own is suppressed and
              its outer box flattened -- the step already supplies the border, the
              radius and the frosted background. */}
          <PanelStep
            id="colorize"
            title={`Colorize · ${LAYER_NAME}`}
            width={360}
            open={colorizeOpen}
            onOpenChange={setColorizeOpen}
            triggerId={colorizeTriggerId}
          >
            <ColorizePanel
              showHeader={false}
              className="w-auto rounded-none border-0 bg-transparent shadow-none"
              layerName={LAYER_NAME}
              fields={COLOR_FIELDS}
              field={colorField}
              onFieldChange={setColorField}
              categories={categories.shown}
              totalCategories={categories.total}
              maxCategories={MAX_CATEGORIES}
              otherColor={OTHER_COLOR}
              opacity={colorOpacity}
              onOpacityChange={setColorOpacity}
              presetName={
                categorical
                  ? preset
                  : (rampPreset ?? MAP_SCHEME_LABELS[mapScheme])
              }
              presetCustom={rampCustom}
              presetColors={categorical ? paletteColors : undefined}
              // The numeric body's gradient and its stop rows are the ramp the
              // map is painted with, not an unrelated default: showing "Greys"
              // beside a green map is the panel lying about the layer.
              stops={rampStops.length ? rampStops : undefined}
              // Dragging a stop keeps the ramp's name but marks it edited, so the
              // row reads "Heat + Custom" rather than silently claiming to still
              // be Heat or forgetting where the colours came from.
              onStopsChange={(next) => {
                setStops(next);
                setRampCustom(true);
              }}
              onBrowsePresets={() => setPresetOpen((open) => !open)}
              browsePresetsId={browsePresetsId}
              presetsOpen={presetOpen}
            />

            {/* Declared inside the Colorize step so it anchors to that step's
                panel. Driven by `open` rather than a trigger: the control that
                opens it is the Preset row inside ColorizePanel, which reports
                through onBrowsePresets. */}
            <PanelStep
              id="preset"
              title="Preset"
              width={420}
              open={presetOpen}
              onOpenChange={setPresetOpen}
              triggerId={browsePresetsId}
            >
              <PanelStepBody className="max-h-80 p-0">
                {/* Only the half that applies to the field in play -- see
                    SEQUENTIAL_PALETTES for why the two sets are kept apart. */}
                <PresetPicker
                  palettes={
                    categorical ? CATEGORICAL_PALETTES : SEQUENTIAL_PALETTES
                  }
                  value={categorical ? preset : (rampPreset ?? "")}
                  onValueChange={(name) => {
                    if (categorical) {
                      setPreset(name);
                      return;
                    }
                    // A ramp is chosen by its colours, so selecting one writes
                    // the stops the editor and the map both read.
                    const chosen = SEQUENTIAL_PALETTES.find(
                      (p) => p.name === name,
                    );
                    if (!chosen) return;
                    setRampPreset(name);
                    setRampCustom(false);
                    setStops(
                      stopsFromRamp(
                        reversed ? [...chosen.colors].reverse() : chosen.colors,
                      ),
                    );
                  }}
                  reversed={reversed}
                  onReversedChange={setReversed}
                />
              </PanelStepBody>
            </PanelStep>
          </PanelStep>

          {/* A SIBLING of Colorize, not a child: size is not a colour setting,
              and nesting it would make the chain claim it is. Both are depth 1,
              which is exactly why `chain` is one value -- see its declaration.

              Only in the proposal: the shipped control is a row in the card and
              has no step to open. */}
          {shippedSize ? null : (
            <PanelStep
              id="size"
              title={`Size · ${LAYER_NAME}`}
              width={360}
              open={sizeOpen}
              onOpenChange={setSizeOpen}
              triggerId={sizeTriggerId}
            >
              <SizePanel
                showHeader={false}
                className="w-auto rounded-none border-0 bg-transparent shadow-none"
                // Lines and points both: the layer draws as segments, and as
                // circles once it is aggregated or clustered.
                geometry="both"
                fields={sizeFields}
                mode={sizeMode}
                onModeChange={setSizeMode}
                field={sizeField}
                onFieldChange={setSizeField}
                radius={sizeRadius}
                onRadiusChange={setSizeRadius}
                width={sizeWidth}
                onWidthChange={setSizeWidth}
                radiusRange={sizeRadiusRange}
                onRadiusRangeChange={setSizeRadiusRange}
                widthRange={sizeWidthRange}
                onWidthRangeChange={setSizeWidthRange}
              />
            </PanelStep>
          )}
        </PanelStepper>

        {/* Widgets panel. Same tray below lg, same docked column from lg up,
            including why every inset is spelled out at both tiers. */}
        <BottomTray
          open={pane === "widgets"}
          onOpenChange={(next) => setPane(next ? "widgets" : null)}
          snap={traySnap}
          onSnapChange={setTraySnap}
          label="Widgets"
          // bottom-10, not the tray's own bottom-0: MapLibre's attribution
          // sits bottom-right at z-index 2 and this is z-20, so a tray docked to
          // the edge hides the credit the tiles are served under. 40px is the
          // first value that clears the compact badge -- the same number the
          // docked panel used before the tray existed.
          className="inset-x-2 bottom-10"
        >
          <FloatingPanel
            id={widgetsPaneId}
            /* Through a custom property rather than a plain inline width: an
               inline `width` would apply at EVERY tier, and below lg this
               panel is a tray that has to stay the full width of the block.
               The variable is read only by the lg rule, so the dragged width
               exists only where the handle that sets it does. */
            style={{ "--dock-w": `${dockWidth}px` } as React.CSSProperties}
            className={cn(
              "h-full w-full pt-2 pb-8",
              "lg:inset-x-auto lg:right-4 lg:left-auto lg:top-16 lg:bottom-auto lg:absolute lg:h-auto lg:max-h-[calc(100%-10rem)] lg:w-[var(--dock-w)] lg:pt-0 lg:pb-0",
              // Truthful display, for the reason given on the data panel.
              pane === "widgets" ? "flex" : "hidden",
              deskPanels.widgets ? "lg:flex" : "lg:hidden",
            )}
          >
            <DockResizeHandle width={dockWidth} onWidth={setDockWidth} />
            <FloatingPanelHeader className="border-b border-border p-3">
              {pick ? (
                /*
                 * The pick's tab is labelled by its KIND, not by its name.
                 * "Weststrasse Wallisellen-Connected to Weststrasse" is a
                 * real value from the export and there is no width at which
                 * it is a tab; the panel underneath carries the whole of it
                 * as a heading, which is where a name belongs.
                 */
                <Tabs
                  value={dockTab}
                  onValueChange={(v) => setDockTab(v as "widgets" | "pick")}
                >
                  <TabsList>
                    <TabsTrigger value="widgets">Widgets</TabsTrigger>
                    <TabsTrigger value="pick">
                      {pick.kind === "cell"
                        ? "Cell"
                        : pick.kind === "row"
                          ? "Point"
                          : "Segment"}
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              ) : (
                <FloatingPanelTitle className="px-0">Widgets</FloatingPanelTitle>
              )}
              <FloatingPanelActions>
                {/* Lets go of the selection, which is what takes the tab row
                    away again. Only while that tab is the one showing: on the
                    Widgets tab it would be a control for something you are not
                    looking at. */}
                {widgetsHidden ? (
                  <IconHint label="Clear the selection">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Clear the selection"
                      onClick={() => setPick(null)}
                    >
                      <X />
                    </Button>
                  </IconHint>
                ) : null}
                {/* Puts a dragged dock back to 340. Shown only once it has
                    been dragged: a reset for a width nobody has changed is a
                    button that does nothing, and it would be sitting there on
                    every first visit claiming otherwise. Hidden below lg for
                    the same reason the handle is -- there is no width to
                    reset in a tray. */}
                {dockWidth === DOCK_WIDTH ? null : (
                  <IconHint label="Reset the width">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Reset the panel width"
                      className="hidden lg:inline-flex"
                      onClick={() => setDockWidth(DOCK_WIDTH)}
                    >
                      <Minimize2 />
                    </Button>
                  </IconHint>
                )}
                {/* No collapse in here. The Widgets button in the bar opens
                    and shuts this panel at both tiers, and it is lit while the
                    panel is up -- so a second control for the same state was a
                    way to turn a disclosure off from somewhere the disclosure
                    cannot see. The data panel never had one, and the two
                    headers now agree. */}
                {/* STILL DEAD, and named anyway. Adding a widget is a dialog
                    this block does not have, so there is nothing honest to
                    wire; a name at least makes the dead end findable rather
                    than leaving a bare `+` to be pressed twice.

                    Gone while the pick's tab is up. It adds a widget to the
                    list behind that tab, and a `+` over a road's facts reads
                    as a way to add something to the road. */}
                {widgetsHidden ? null : (
                  <IconHint label="Add widget">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Add widget"
                    >
                      <Plus />
                    </Button>
                  </IconHint>
                )}
              </FloatingPanelActions>
            </FloatingPanelHeader>

            {/*
              The charts, hidden rather than unmounted when the dock is
              turned to a pick.

              `contents` at rest, so this wrapper adds no box and the panel
              lays out exactly as it did before the tab row existed --
              `display: contents` on a flex child hands its own children
              straight to the flex container. `hidden` wins over it when
              the pick is showing, and because nothing unmounts, the chart
              source, the search and the scroll position are all still
              there when you tab back.
            */}
            <div className={widgetsHidden ? "hidden" : "contents"}>
              <div className="space-y-2 p-2">
                <Select
                  value={chartLayer}
                  onValueChange={(value) => setChartLayer(value ?? "flows")}
                >
                  <SelectTrigger className="w-full" aria-label="Chart source layer">
                    {/* Base UI renders the raw value unless given a mapping, which
                      would show "flows" instead of the layer name. */}
                    <SelectValue>
                      {(value: string) =>
                        chartSources.find((s) => s.value === value)?.label ?? value
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {chartSources.map(({ value, label }) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <InputGroup>
                  <InputGroupAddon>
                    <Search />
                  </InputGroupAddon>
                  <InputGroupInput placeholder="Search charts" />
                </InputGroup>
              </div>

              <FloatingPanelBody>
                <div className="space-y-2 p-2">
                  {chartLayer !== "flows" ? (
                    sampleCharts ? (
                      <>
                        <ChartCard>
                          <ChartCardHeader
                            title="Rows on the map"
                            icon={<Hash />}
                          />
                          <ChartCardMetric
                            value={plain.format(sampleCharts.shown)}
                            unit={`of ${plain.format(sampleCharts.total)} · ${
                              chartSources.find((s) => s.value === chartLayer)
                                ?.label ?? ""
                            }`}
                          />
                        </ChartCard>
                        {sampleCharts.breakdowns.map((breakdown) => (
                          <ChartCard key={breakdown.name}>
                            <ChartCardHeader
                              title={`By ${breakdown.label.toLowerCase()}`}
                              icon={<BarChart3 />}
                            />
                            {breakdown.items.length ? (
                              <RankedBars items={breakdown.items} />
                            ) : (
                              <p className="text-muted-foreground py-4 text-center text-xs">
                                No rows match these filters.
                              </p>
                            )}
                          </ChartCard>
                        ))}
                      </>
                    ) : (
                      <p className="text-muted-foreground px-1 py-6 text-center text-xs">
                        Loading{" "}
                        {
                          chartSources.find((src) => src.value === chartLayer)
                            ?.label
                        }
                        …
                      </p>
                    )
                  ) : loading ? (
                    <>
                      <Skeleton className="h-20 w-full" />
                      <Skeleton className="h-44 w-full" />
                      <Skeleton className="h-44 w-full" />
                    </>
                  ) : (
                    <>
                      <ChartCard>
                        <ChartCardHeader
                          title="Total vehicle volume"
                          icon={<Hash />}
                        />
                        {/* A hero number, with no ring drawn round it. A ring encodes
                          a share of something, and a running total is not a share
                          of anything. */}
                        <ChartCardMetric
                          value={compact.format(stats.total)}
                          unit={`vehicles · ${plain.format(features.length)} segments`}
                        />
                      </ChartCard>

                      <ChartCard>
                        <ChartCardHeader
                          title="Volume by road type"
                          icon={<BarChart3 />}
                        />
                        {/* Horizontal: "Motorway link" and "Living street" do not fit
                          under a vertical bar at this width without turning
                          sideways or being cut in half. */}
                        <ChartContainer
                          config={VOLUME_CONFIG}
                          className="h-44 w-full"
                        >
                          <BarChart
                            data={stats.roads}
                            layout="vertical"
                            margin={{ left: 4, right: 8 }}
                          >
                            <CartesianGrid horizontal={false} />
                            <XAxis type="number" hide />
                            <YAxis
                              type="category"
                              dataKey="label"
                              width={88}
                              tickLine={false}
                              axisLine={false}
                            />
                            <ChartTooltip content={<ChartTooltipContent />} />
                            <Bar
                              dataKey="volume"
                              fill="var(--color-volume)"
                              radius={3}
                            />
                          </BarChart>
                        </ChartContainer>
                      </ChartCard>

                      <ChartCard>
                        <ChartCardHeader
                          title="Volume by speed limit"
                          icon={<BarChart3 />}
                        />
                        <ChartContainer
                          config={VOLUME_CONFIG}
                          className="h-40 w-full"
                        >
                          {/* No negative left margin: these ticks read "3.2M", and
                            pulling the axis outside the plot clips the first
                            character against the panel. */}
                          <BarChart
                            data={stats.speeds}
                            margin={{ left: 0, top: 4 }}
                          >
                            <CartesianGrid vertical={false} />
                            <XAxis
                              dataKey="label"
                              tickLine={false}
                              axisLine={false}
                              tickMargin={8}
                            />
                            <YAxis
                              tickLine={false}
                              axisLine={false}
                              width={52}
                              tickFormatter={(v: number) => compact.format(v)}
                            />
                            <ChartTooltip
                              content={
                                <ChartTooltipContent
                                  labelFormatter={(l) => `${l} km/h`}
                                />
                              }
                            />
                            <Bar
                              dataKey="volume"
                              fill="var(--color-volume)"
                              radius={3}
                            />
                          </BarChart>
                        </ChartContainer>
                      </ChartCard>

                      <ChartCard>
                        <ChartCardHeader
                          title="Busiest roads"
                          icon={<BarChart3 />}
                        />
                        {stats.ranked.length ? (
                          <RankedBars items={stats.ranked} />
                        ) : (
                          <p className="py-4 text-center text-xs text-muted-foreground">
                            No segments match these filters.
                          </p>
                        )}
                      </ChartCard>
                    </>
                  )}
                </div>
              </FloatingPanelBody>
            </div>

            {/* The pick's tab. A sibling of the charts rather than a child
                of them: both are bodies of the one panel, and exactly one is
                drawn at a time. */}
            {pick && dockTab === "pick" ? (
              <ContextPanelBody
                pick={pick}
                standing={standing}
                onZoom={zoomToPick}
                onFilterToRoad={filterToPickRoad}
              />
            ) : null}
          </FloatingPanel>
        </BottomTray>

        {/* bottom-12, not bottom-4: the basemap attribution is a 24px bar pinned
            to the bottom-right of the canvas, and at bottom-4 it covers the
            zoom-out button completely.

            right-4 at every width: map controls belong in the corner, and a
            cluster floating mid-canvas to dodge the charts panel looked like a
            mistake even when it dodged successfully.

            This did briefly sit at `xl:right-[372px]`, against the inner edge of
            the charts panel, because the basemap menu opens upward and landed on
            that panel. What made the corner workable again is the menu itself:
            as a stacked list of five it was 224x290 and swallowed the panel, and
            as a row of three squares with no title it is 192x82 -- a small
            popover over a panel, which is what a popover should look like. Below xl the
            offset never helped anyway: at 1024 the canvas is 728px and the two
            340px panels plus insets take 712 of it, so it only traded the charts
            panel for the data panel. Its elevation is what carries it now. */}
        {/* Desktop only, and now for a different reason than before: these used
            to be decorative -- no handlers at all, and a tile labelled
            "Satellite" over a map that was not -- so hiding them below lg cost
            nothing. They do something now, which is why the basemap moved into
            the toolbar above rather than disappearing with them. The zoom pair
            stays desktop-only: pinch and double-tap are MapLibre's own handlers
            and are what a thumb reaches for. */}
        <MapControls
          /*
           * Edges gives this stack the basemap at every width, which is the
           * whole of change 3: the one control whose job is showing you what you
           * are choosing between belongs next to zoom, not in a bar that keeps
           * moving it. The phone gains the zoom pair with it -- pinch and
           * double-tap are MapLibre's own, but a visible stepper is also how you
           * discover the map responds at all.
           *
           * Top right below lg, not bottom right: the tray docks at
           * inset-x-2 bottom-10 and spans the full width there, and MapLibre's
           * attribution owns what is left of that corner. top-16 clears the 56px
           * bar; from lg up the stack returns to the corner it has today.
           */
          className={cn(
            "absolute",
            edgeBar
              ? "right-2 flex max-lg:top-16 lg:right-4 lg:bottom-12"
              : "right-4 bottom-12 hidden lg:flex",
          )}
          onZoomIn={() => mapRef.current?.zoomIn()}
          onZoomOut={() => mapRef.current?.zoomOut()}
          basemap={
            <BasemapSwitcher
              value={basemapId}
              onValueChange={setBasemapId}
              // Left, not top. Opening upward from a corner trigger stacks the
              // menu on the charts panel; opening leftward runs it along the
              // free band under that panel instead, where a 192x82 row of three
              // mostly fits. The mobile instance keeps `bottom`: its trigger is
              // in the toolbar at the top, where leftward would leave the panel.
              side="left"
              align="end"
            />
          }
        />
      </div>
    </TooltipProvider>
  );
}

export default MapWorkspace;
