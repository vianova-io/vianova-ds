"use client";

import * as React from "react";
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  CalendarRange,
  ChartColumn,
  ChartColumnStacked,
  ChartLine,
  ChartPie,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  Copy,
  Database,
  FilePlus2,
  Filter,
  Gauge,
  GripHorizontal,
  Grid3x3,
  Hash,
  ListFilter,
  ListOrdered,
  Minus,
  MoreHorizontal,
  Pentagon,
  Plus,
  Search,
  Spline,
  Table2,
  Trash2,
  TriangleAlert,
  Type,
  WandSparkles,
  X,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Line,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import {
  GridLayout,
  useContainerWidth,
  type Compactor,
  type Layout,
} from "react-grid-layout";

import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/registry/vianova/ui/alert";
import { Badge } from "@/registry/vianova/ui/badge";
import { Button } from "@/registry/vianova/ui/button";
import { Checkbox } from "@/registry/vianova/ui/checkbox";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/registry/vianova/ui/tooltip";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/registry/vianova/ui/chart";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/registry/vianova/ui/command";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/registry/vianova/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/registry/vianova/ui/drawer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/vianova/ui/dropdown-menu";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/registry/vianova/ui/empty";
import { Field, FieldLabel } from "@/registry/vianova/ui/field";
import { Input } from "@/registry/vianova/ui/input";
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
import { Skeleton } from "@/registry/vianova/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/registry/vianova/ui/table";
import { Textarea } from "@/registry/vianova/ui/textarea";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/registry/vianova/ui/toggle-group";
import { ConfirmDialog } from "@/registry/vianova/patterns/confirm-dialog";
import { PersonCell } from "@/registry/vianova/patterns/person-cell";
import { RelativeTime } from "@/registry/vianova/patterns/relative-time";
import { SelectionBar } from "@/registry/vianova/patterns/selection-bar";
import {
  TableSettings,
  useTableView,
  type ViewColumn,
} from "@/registry/vianova/patterns/table-settings";
import {
  SortableTableHead,
  TableCard,
} from "@/registry/vianova/patterns/table-card";
import { InlineEdit } from "@/registry/vianova/patterns/inline-edit";
import {
  ToolBand,
  ToolBandBack,
  ToolBandTitle,
} from "@/registry/vianova/patterns/tool-band";
import { ActivityHeatmap } from "@/registry/vianova/product/activity-heatmap";
import { downloadFile, toCsv } from "@/registry/vianova/product/export-menu";
import {
  MarkdownEditor,
  type MarkdownEditorHandle,
} from "@/registry/vianova/product/markdown-editor";
import {
  CATEGORY_PALETTE,
  STYLE_STORAGE_KEY,
  readStyleSet,
  resolveStyles,
  type CategoryStyle,
  type CategoryStyleSet,
} from "@/registry/vianova/lib/category-style";
import { inferColumns, parseCsv } from "@/registry/vianova/lib/csv";
import { operatorStyles } from "@/registry/vianova/lib/sample-datasets";
import {
  WEEKDAY_LABELS,
  change,
  countBy,
  dailySeries,
  daysBetween,
  filterEvents,
  measure,
  previousPeriod,
  readTrips,
  weekHourCounts,
  weekHourGrid,
  type EventFilter,
  type Metric as TripMetric,
  type Trip,
  type Zone,
} from "@/registry/vianova/lib/trip-report";
import {
  measureInfringements,
  readInfringements,
  type Infringement,
  type InfringementMetric,
} from "@/registry/vianova/lib/infringement-report";
import {
  BATTERY_BANDS,
  FLEET_EVENT_LABELS,
  measureFleet,
  readFleetEvents,
  type FleetEvent,
  type FleetMetric,
} from "@/registry/vianova/lib/fleet-report";
import { SegmentedControl } from "@/registry/vianova/product/segmented-control";
import { SankeyFlow } from "@/registry/vianova/product/sankey-flow";
import {
  LISBON_DISTRICTS,
  OUTSIDE,
  districtLocator,
} from "@/registry/vianova/lib/districts";
import {
  GRID_COLUMNS,
  firstFit,
  moveTo,
  overlaps as overlapsRect,
  pack,
  readingOrder,
  resizeTo,
  roomAt,
  compactUp,
  resolveMove,
  rowCount,
  type Rect,
} from "@/registry/vianova/lib/report-grid";
import { cn } from "@/registry/vianova/lib/utils";
import { useIsMobile } from "@/registry/vianova/hooks/use-mobile";

/* -------------------------------------------------------------------------- */
/* Data                                                                        */
/* -------------------------------------------------------------------------- */

/**
 * Declared locally so this file compiles in a project without @types/node. The
 * expression must read `process.env.NEXT_PUBLIC_BASE_PATH` VERBATIM, because
 * Next substitutes that exact text at build time.
 */
declare const process: { env: Record<string, string | undefined> };

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

type DatasetId = "trips" | "infringements" | "events";
type AnyEvent = Trip | Infringement | FleetEvent;

/** A column a dataset can be filtered by: its values come from the feed. */
type DatasetField = {
  key: string;
  label: string;
  /** For a chart's filter labels, where the full name would crowd a card. */
  short?: string;
  /** The CSV column, whose values (in the feed's own order) are offered. */
  column: string;
  /**
   * The values and their order, for a derived field whose order carries
   * meaning. Without this a derived field is offered in the order the feed
   * happens to mention each value first, which is right for places and
   * operators and wrong for anything that runs low to high.
   */
  values?: string[];
  /**
   * What colour means across this field's values.
   *
   * `identity` (the default) hands each value a hue off the categorical
   * palette: they are different things, and nothing is between them.
   * `ordinal` steps along the sequential ramp in `values` order, for a field
   * whose values are one scale cut into bands. Battery is the case: three
   * unrelated hues say "teal, blue and orange events", when what the reader
   * is looking at is low, middling and high.
   *
   * It needs `values`, since the order is the scale.
   */
  ramp?: "identity" | "ordinal";
  of: (e: AnyEvent) => string;
};

type DatasetDef = {
  id: DatasetId;
  /** What the data hub stores this dataset's styles under. */
  storageId: string;
  label: string;
  /** For filter chips, where the full name would crowd the bar. */
  short: string;
  /** What one row is, plural: "No trips match these filters." */
  noun: string;
  url: string;
  read: (parsed: { header: string[]; rows: string[][] }) => AnyEvent[];
  /**
   * A pass over the events once they are read, for anything the reader
   * cannot know. Trips use it to turn the two ends of a route into district
   * names: `readTrips` parses a CSV and has no business knowing about
   * Lisbon, and doing it here means it happens once per load rather than
   * once per widget that asks.
   */
  enrich?: (events: AnyEvent[]) => void;
  fields: DatasetField[];
};

const OPERATOR_FIELD: DatasetField = {
  key: "operator",
  label: "Operator",
  column: "provider_name",
  of: (e) => e.provider,
};
const VEHICLE_FIELD: DatasetField = {
  key: "vehicle",
  label: "Vehicle type",
  column: "vehicle_type",
  of: (e) => e.vehicle,
};
/**
 * Where a trip started, as a district.
 *
 * Derived, not a column: `column` names one the feed does not have, so the
 * loader falls back to the values it finds on the events themselves. Filled
 * in by the trips dataset's `enrich`.
 */
const ORIGIN_FIELD: DatasetField = {
  key: "origin",
  label: "Origin district",
  short: "Origin",
  column: "origin_district",
  of: (e) => ("origin" in e ? (e.origin ?? "") : ""),
};
const DESTINATION_FIELD: DatasetField = {
  key: "destination",
  label: "Destination district",
  short: "Destination",
  column: "destination_district",
  of: (e) => ("destination" in e ? (e.destination ?? "") : ""),
};

/** Where a fleet event happened. Derived, like a trip's origin. */
const EVENT_DISTRICT_FIELD: DatasetField = {
  key: "district",
  label: "District",
  column: "district",
  of: (e) => ("district" in e ? (e.district ?? "") : ""),
};
/**
 * Ten categories, which is the point of having this dataset in the picker:
 * it is where a donut stops working and a bar list keeps working.
 */
const EVENT_TYPE_FIELD: DatasetField = {
  key: "type",
  label: "Event type",
  short: "Event",
  // Not `event_type`: the reader turns the feed's `trip_start` into "Trip
  // start", so the values a filter offers have to come from the labels, not
  // from the raw column.
  column: "event_type_label",
  values: FLEET_EVENT_LABELS,
  of: (e) => ("type" in e ? e.type : ""),
};
/** Three ordered bands, so one breakdown on the board runs low to high. */
const BATTERY_FIELD: DatasetField = {
  key: "battery",
  label: "Battery level",
  short: "Battery",
  column: "battery_band",
  values: BATTERY_BANDS,
  ramp: "ordinal",
  of: (e) => ("batteryBand" in e ? e.batteryBand : ""),
};

/** Turns both ends of every route into a district name, once per load. */
const locateDistricts = (events: AnyEvent[]) => {
  const at = districtLocator(LISBON_DISTRICTS);
  for (const e of events) {
    if (!("endLon" in e)) continue;
    e.origin = at(e.lon, e.lat) ?? OUTSIDE;
    e.destination = at(e.endLon, e.endLat) ?? OUTSIDE;
  }
};

/** The same, for a feed whose rows happened at one place rather than two. */
const locatePoints = (events: AnyEvent[]) => {
  const at = districtLocator(LISBON_DISTRICTS);
  for (const e of events) {
    if (!("batteryBand" in e)) continue;
    e.district = at(e.lon, e.lat) ?? OUTSIDE;
  }
};

/**
 * The report's three sample feeds, all fetched from the site rather than put
 * in the JavaScript payload. The trips are the ones the data hub ships; the
 * infringements and the fleet events share their operators, zones and month,
 * so one report can set them side by side and filter all three by the same
 * date, time and zone.
 *
 * Three rather than two because one feed cannot show what the charts do with
 * different data. Trips have two ends, so they are the only feed a flow chart
 * can read; infringements have a status, so they are the only one with a
 * category that is a state; fleet events have ten types and a percentage, so
 * they are where a breakdown runs out of slices and a measure stops being a
 * count. A fourth feed ships -- `mds-vehicles-lisbon.csv` -- and is not here:
 * it is a snapshot of the fleet at one instant, so under a date range and a
 * previous period it would show everything once and nothing before.
 */
const DATASETS: Record<DatasetId, DatasetDef> = {
  trips: {
    id: "trips",
    storageId: "sample-mds-lisbon",
    label: "Lisbon MDS trips",
    short: "Trips",
    noun: "trips",
    url: `${BASE_PATH}/data/mds-trips-lisbon.csv`,
    read: readTrips,
    enrich: locateDistricts,
    fields: [OPERATOR_FIELD, VEHICLE_FIELD, ORIGIN_FIELD, DESTINATION_FIELD],
  },
  events: {
    id: "events",
    storageId: "sample-mds-lisbon",
    label: "Lisbon MDS fleet events",
    short: "Events",
    noun: "events",
    url: `${BASE_PATH}/data/mds-events-lisbon.csv`,
    read: readFleetEvents,
    enrich: locatePoints,
    fields: [
      OPERATOR_FIELD,
      VEHICLE_FIELD,
      EVENT_TYPE_FIELD,
      BATTERY_FIELD,
      EVENT_DISTRICT_FIELD,
    ],
  },
  infringements: {
    id: "infringements",
    storageId: "sample-infringements-lisbon",
    label: "Lisbon parking infringements",
    short: "Infringements",
    noun: "infringements",
    url: `${BASE_PATH}/data/infringements-lisbon.csv`,
    read: readInfringements,
    fields: [
      OPERATOR_FIELD,
      VEHICLE_FIELD,
      {
        key: "type",
        label: "Infringement type",
        short: "Type",
        column: "infringement_type",
        of: (e) => ("type" in e ? e.type : ""),
      },
      {
        key: "status",
        label: "Status",
        column: "status",
        of: (e) => ("status" in e ? e.status : ""),
      },
    ],
  },
};
const DATASET_IDS = Object.keys(DATASETS) as DatasetId[];

/**
 * Operator colours and logos are read from the styles saved in the data hub
 * for the trips feed, and used for both datasets: an operator is the same
 * colour in the hub, on the map, and on every chart of a report.
 */
const STYLE_DATASET = DATASETS.trips.storageId;
const STYLE_COLUMN = "provider_name";

/** The sample feeds hold September 2026 only, so every period sits inside them. */
const PERIODS = {
  sep: { label: "September 2026", from: "2026-09-01", to: "2026-09-30" },
  w39: { label: "Week of 21 Sep", from: "2026-09-21", to: "2026-09-27" },
  w38: { label: "Week of 14 Sep", from: "2026-09-14", to: "2026-09-20" },
  w37: { label: "Week of 7 Sep", from: "2026-09-07", to: "2026-09-13" },
  h2: { label: "16 to 30 Sep", from: "2026-09-16", to: "2026-09-30" },
} as const;
type PeriodKey = keyof typeof PERIODS;

/** With no date set, a report reads every day the feeds hold. */
const ALL_DATES = { from: PERIODS.sep.from, to: PERIODS.sep.to };

/** The days a report reads: its period, or all of them. */
const rangeOf = (f: Filters) => (f.period ? PERIODS[f.period] : ALL_DATES);

/** Comparing needs a period to compare: with no date it is off. */
const comparing = (f: Filters) => Boolean(f.period && f.compare);

const SLICES: Record<
  string,
  { label: string; days?: "work" | "weekend"; hours?: [number, number] }
> = {
  work: { label: "Work days", days: "work" },
  weekend: { label: "Weekend", days: "weekend" },
  morning: { label: "Morning, 06–12h", hours: [6, 12] },
  afternoon: { label: "Afternoon, 12–18h", hours: [12, 18] },
  night: { label: "Night, 22–06h", hours: [22, 6] },
};
type SliceKey = keyof typeof SLICES;

/** Circles over central Lisbon, each holding a hundred or more of the sample's trips. */
const ZONES: Record<string, { label: string; zone: Zone }> = {
  baixa: {
    label: "Baixa-Chiado",
    zone: { center: [-9.139, 38.711], radiusM: 1200 },
  },
  arroios: {
    label: "Arroios",
    zone: { center: [-9.133, 38.728], radiusM: 1200 },
  },
  avenidas: {
    label: "Avenidas Novas",
    zone: { center: [-9.147, 38.737], radiusM: 1200 },
  },
  alvalade: {
    label: "Alvalade",
    zone: { center: [-9.142, 38.752], radiusM: 1200 },
  },
  ourique: {
    label: "Campo de Ourique",
    zone: { center: [-9.165, 38.718], radiusM: 1200 },
  },
  nacoes: {
    label: "Parque das Nações",
    zone: { center: [-9.095, 38.763], radiusM: 1200 },
  },
};
type ZoneKey = keyof typeof ZONES;

/**
 * A report's filters, each added one at a time. With no date, every day the
 * feeds hold is read. Time and zone narrow every dataset; a dataset's own
 * filters narrow only the charts made from it.
 */
type Filters = {
  period?: PeriodKey;
  /** Also show the same filters over the period just before. Needs a date. */
  compare: boolean;
  slice?: SliceKey;
  zone?: ZoneKey;
  /** Per dataset, per field key: the values kept. */
  datasets: Partial<Record<DatasetId, Record<string, string[]>>>;
};

const DEFAULT_FILTERS: Filters = {
  compare: false,
  datasets: {},
};

const eventFilter = (f: Filters): EventFilter => ({
  from: rangeOf(f).from,
  to: rangeOf(f).to,
  days: f.slice ? SLICES[f.slice]?.days : undefined,
  hours: f.slice ? SLICES[f.slice]?.hours : undefined,
  zone: f.zone ? ZONES[f.zone]?.zone : undefined,
});

/** A dataset's own filters, as one condition on its rows. */
function datasetMatch(f: Filters, id: DatasetId) {
  const own = f.datasets[id];
  const active = DATASETS[id].fields.filter((d) => own?.[d.key]?.length);
  if (!active.length) return undefined;
  return (e: AnyEvent) => active.every((d) => own![d.key]!.includes(d.of(e)));
}

/** A value as a chip or list shows it: "scooter" reads "Scooters". */
const valueLabel = (fieldKey: string, v: string) =>
  fieldKey === "vehicle" ? (VEHICLE_LABELS[v] ?? v) : v;

/** "Lime, Bolt", or "3 selected" once a list would crowd a chip. */
const valuesLabel = (fieldKey: string, values: string[]) =>
  values.length > 2
    ? `${values.length} selected`
    : values.map((v) => valueLabel(fieldKey, v)).join(", ");

type AppliedFilter = {
  /** Unique within a report: "slice", "zone", "trips.operator". */
  id: string;
  label: string;
  value: string;
  /** Null for filters on every dataset. */
  dataset: DatasetId | null;
};

/**
 * The optional filters in force, in the order the bar shows them: overall
 * first, then each dataset's own. Narrowed to one dataset, it is what a chart
 * made from that dataset is filtered by.
 */
function appliedFilters(f: Filters, only?: DatasetId | null): AppliedFilter[] {
  const out: AppliedFilter[] = [];
  if (f.slice && SLICES[f.slice])
    out.push({
      id: "slice",
      label: "Time",
      value: SLICES[f.slice]!.label,
      dataset: null,
    });
  if (f.zone && ZONES[f.zone])
    out.push({
      id: "zone",
      label: "Zone",
      value: ZONES[f.zone]!.label,
      dataset: null,
    });
  for (const id of DATASET_IDS) {
    if (only !== undefined && only !== id) continue;
    for (const field of DATASETS[id].fields) {
      const values = f.datasets[id]?.[field.key];
      if (!values?.length) continue;
      out.push({
        id: `${id}.${field.key}`,
        label: field.label,
        value: valuesLabel(field.key, values),
        dataset: id,
      });
    }
  }
  return out;
}

type Metric = TripMetric | InfringementMetric | FleetMetric;

const METRICS: Record<
  Metric,
  {
    label: string;
    unit?: string;
    digits: number;
    /** A count: it can be shown as shares, and a rise is a rise in activity. */
    count?: boolean;
  }
> = {
  trips: { label: "Number of trips", digits: 0, count: true },
  vehicles: { label: "Fleet size", digits: 0, count: true },
  distance: { label: "Average trip distance", unit: "km", digits: 2 },
  duration: { label: "Median trip duration", unit: "min", digits: 1 },
  infringements: { label: "Number of infringements", digits: 0, count: true },
  fines: { label: "Fines issued", unit: "€", digits: 0, count: true },
  resolution: { label: "Median time to resolve", unit: "min", digits: 0 },
  devices: { label: "Vehicles cited", digits: 0, count: true },
  events: { label: "Number of events", digits: 0, count: true },
  fleetDevices: { label: "Vehicles involved", digits: 0, count: true },
  battery: { label: "Median battery level", unit: "%", digits: 0 },
};

const TRIP_METRICS = new Set<Metric>([
  "trips",
  "vehicles",
  "distance",
  "duration",
]);

const FLEET_METRICS = new Set<Metric>(["events", "fleetDevices", "battery"]);

/** One number for a set of rows, whichever dataset they came from. */
const measureEvents = (events: AnyEvent[], metric: Metric) =>
  TRIP_METRICS.has(metric)
    ? measure(events as Trip[], metric as TripMetric)
    : FLEET_METRICS.has(metric)
      ? measureFleet(events as FleetEvent[], metric as FleetMetric)
      : measureInfringements(
          events as Infringement[],
          metric as InfringementMetric,
        );

/* -------------------------------------------------------------------------- */
/* Widgets                                                                     */
/* -------------------------------------------------------------------------- */

type SeriesStyle = "line" | "bar" | "table";
/** "#" shows values, "%" each value's share, "#%" values with their share. */
type Display = "value" | "percent" | "both";

/** What a barlist or donut counts its rows by: a key of its dataset's fields. */
type Breakdown =
  | "operator"
  | "vehicle"
  | "type"
  | "status"
  | "battery"
  | "district";

/** What a widget draws, before it has a place on the canvas. */
type WidgetSpec =
  | {
      kind: "series";
      title: string;
      /** The dataset it reads; trips when absent. */
      dataset?: DatasetId;
      metric: Metric;
      /** One line or stack per operator, rather than one total. */
      byOperator: boolean;
      style: SeriesStyle;
      display: Display;
    }
  | { kind: "kpi"; title: string; dataset?: DatasetId; metric: Metric }
  | { kind: "barlist"; title: string; dataset?: DatasetId; by?: Breakdown }
  | { kind: "donut"; title: string; dataset?: DatasetId; by?: Breakdown }
  | { kind: "matrix"; title: string; dataset?: DatasetId }
  | { kind: "sankey"; title: string; dataset?: DatasetId }
  /** The trips' daily numbers, side by side. */
  | { kind: "summary"; title: string; dataset?: DatasetId }
  /** Its heading is the first line of the Markdown, so it has no title of its own. */
  | { kind: "text"; markdown: string };

/** A widget on the canvas: what it draws, and the cells it covers. */
export type Widget = WidgetSpec & { id: string; layout: Rect };

/** What a widget looks like, which is how the library files it. */
type ChartType =
  | "line"
  | "bar"
  | "table"
  | "kpi"
  | "barlist"
  | "donut"
  | "matrix"
  | "sankey"
  | "text";

const typeOf = (w: WidgetSpec): ChartType =>
  w.kind === "series" ? w.style : w.kind === "summary" ? "table" : w.kind;

/** The heading of a text widget, for menus and screen readers. */
const textName = (markdown: string) =>
  markdown
    .split("\n")
    .find((l) => l.trim())
    ?.replace(/^#+\s*/, "")
    .trim() || "Text";

/** The dataset a chart reads; text reads none. */
const datasetOf = (w: WidgetSpec): DatasetId | null =>
  w.kind === "text" ? null : (w.dataset ?? "trips");

const nameOf = (w: WidgetSpec) =>
  w.kind === "text" ? textName(w.markdown) : w.title || "Untitled";

const CHART_TYPES: Array<Exclude<ChartType, "text">> = [
  "line",
  "bar",
  "table",
  "kpi",
  "barlist",
  "donut",
  "matrix",
  "sankey",
];

const TYPE_LABELS: Record<Exclude<ChartType, "text">, string> = {
  line: "Line",
  bar: "Bar",
  table: "Table",
  kpi: "KPI",
  barlist: "Barlist",
  donut: "Donut",
  matrix: "Matrix",
  sankey: "Flow",
};

const TYPE_ICON: Record<
  ChartType,
  React.ComponentType<{ className?: string }>
> = {
  line: ChartLine,
  bar: ChartColumnStacked,
  table: Table2,
  kpi: Gauge,
  barlist: ListOrdered,
  donut: ChartPie,
  matrix: Grid3x3,
  sankey: Spline,
  text: Type,
};

/**
 * The smallest a widget may be resized to. A chart needs two rows for an axis
 * and a header; a KPI or a heading reads in one.
 */
const minCells = (w: WidgetSpec) =>
  w.kind === "text"
    ? { w: 2, h: 1 }
    : w.kind === "kpi"
      ? { w: 2, h: 1 }
      : /*
          A sankey is the one chart that cannot be shrunk to the usual floor.
          Measured, not guessed, and twice: at 3 and 4 columns the district
          labels land on top of the nodes they name, and at 2 rows the
          ribbons have less height than the labels do, whatever the width.
          3 rows was the first answer and it was wrong -- a sankey spaces its
          nodes by volume, so the small ones at the bottom of a column sit
          within a few pixels of each other and their two-line labels
          collide while the ribbons still look fine. 6 by 4 is where every
          place it names can be read.
        */
        w.kind === "sankey"
          ? { w: 6, h: 4 }
          : /*
              A heatmap is seven rows of twenty-four cells whatever the card,
              so narrow is unreadable rather than merely tight, and comparing
              adds a view control above the grid and a scale below it. Two
              rows held the grid alone and now cuts the scale off.
            */
            w.kind === "matrix"
            ? { w: 6, h: 3 }
            : { w: 3, h: 2 };

let nextId = 0;
const newId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${++nextId}`;

type Template = {
  id: string;
  spec: WidgetSpec;
  cells: { w: number; h: number };
};

/**
 * What "Add charts" and the in-cell picker offer, each with the cells it asks
 * for. A chart is 4 by 2, as in the product; a time series reads better wide.
 */
const LIBRARY: Template[] = [
  {
    id: "lib-trips-operator",
    cells: { w: 12, h: 2 },
    spec: {
      kind: "series",
      title: "Trips over time per operator",
      metric: "trips",
      byOperator: true,
      style: "line",
      display: "value",
    },
  },
  {
    id: "lib-trips",
    cells: { w: 4, h: 2 },
    spec: {
      kind: "series",
      title: "Number of trips over time",
      metric: "trips",
      byOperator: false,
      style: "line",
      display: "value",
    },
  },
  {
    id: "lib-fleet",
    cells: { w: 4, h: 2 },
    spec: {
      kind: "series",
      title: "Fleet size over time",
      metric: "vehicles",
      byOperator: false,
      style: "line",
      display: "value",
    },
  },
  {
    id: "lib-distance",
    cells: { w: 4, h: 2 },
    spec: {
      kind: "series",
      title: "Average trip distance over time",
      metric: "distance",
      byOperator: false,
      style: "line",
      display: "value",
    },
  },
  {
    id: "lib-duration-operator",
    cells: { w: 12, h: 2 },
    spec: {
      kind: "series",
      title: "Median trip duration per operator",
      metric: "duration",
      byOperator: true,
      style: "line",
      display: "value",
    },
  },
  {
    id: "lib-trips-day",
    cells: { w: 12, h: 2 },
    spec: {
      kind: "series",
      title: "Trips by day by operator",
      metric: "trips",
      byOperator: true,
      style: "bar",
      display: "value",
    },
  },
  {
    id: "lib-share-day",
    cells: { w: 12, h: 2 },
    spec: {
      kind: "series",
      title: "Operator share by day",
      metric: "trips",
      byOperator: true,
      style: "bar",
      display: "percent",
    },
  },
  {
    id: "lib-summary",
    cells: { w: 12, h: 3 },
    spec: { kind: "summary", title: "Daily summary" },
  },
  {
    id: "lib-kpi-trips",
    cells: { w: 4, h: 2 },
    spec: { kind: "kpi", title: "Total trips", metric: "trips" },
  },
  {
    id: "lib-kpi-fleet",
    cells: { w: 4, h: 2 },
    spec: { kind: "kpi", title: "Vehicles in use", metric: "vehicles" },
  },
  {
    id: "lib-kpi-distance",
    cells: { w: 4, h: 2 },
    spec: { kind: "kpi", title: "Average trip distance", metric: "distance" },
  },
  {
    id: "lib-barlist",
    cells: { w: 6, h: 2 },
    spec: { kind: "barlist", title: "Trips by operator" },
  },
  {
    id: "lib-donut",
    cells: { w: 6, h: 2 },
    spec: { kind: "donut", title: "Trips by vehicle type" },
  },
  {
    id: "lib-matrix",
    cells: { w: 12, h: 3 },
    spec: { kind: "matrix", title: "Trips by weekday and hour" },
  },
  {
    id: "lib-sankey",
    // Offered at half the board and four rows. Its minimum is the same
    // width and height, so this is the smallest it is ever handed out at.
    cells: { w: 6, h: 4 },
    spec: { kind: "sankey", title: "Trips from district to district" },
  },
  {
    id: "lib-inf-operator",
    cells: { w: 12, h: 2 },
    spec: {
      kind: "series",
      title: "Infringements over time per operator",
      dataset: "infringements",
      metric: "infringements",
      byOperator: true,
      style: "line",
      display: "value",
    },
  },
  {
    id: "lib-inf-day",
    cells: { w: 12, h: 2 },
    spec: {
      kind: "series",
      title: "Infringements by day by operator",
      dataset: "infringements",
      metric: "infringements",
      byOperator: true,
      style: "bar",
      display: "value",
    },
  },
  {
    id: "lib-inf-resolution",
    cells: { w: 4, h: 2 },
    spec: {
      kind: "series",
      title: "Time to resolve over time",
      dataset: "infringements",
      metric: "resolution",
      byOperator: false,
      style: "line",
      display: "value",
    },
  },
  {
    id: "lib-kpi-infringements",
    cells: { w: 4, h: 2 },
    spec: {
      kind: "kpi",
      title: "Total infringements",
      dataset: "infringements",
      metric: "infringements",
    },
  },
  {
    id: "lib-kpi-fines",
    cells: { w: 4, h: 2 },
    spec: {
      kind: "kpi",
      title: "Fines issued",
      dataset: "infringements",
      metric: "fines",
    },
  },
  {
    id: "lib-inf-type",
    cells: { w: 6, h: 2 },
    spec: {
      kind: "barlist",
      title: "Infringements by type",
      dataset: "infringements",
      by: "type",
    },
  },
  {
    id: "lib-inf-by-operator",
    cells: { w: 6, h: 2 },
    spec: {
      kind: "barlist",
      title: "Infringements by operator",
      dataset: "infringements",
      by: "operator",
    },
  },
  {
    id: "lib-inf-status",
    cells: { w: 6, h: 2 },
    spec: {
      kind: "donut",
      title: "Infringements by status",
      dataset: "infringements",
      by: "status",
    },
  },
  {
    id: "lib-inf-matrix",
    cells: { w: 12, h: 3 },
    spec: {
      kind: "matrix",
      title: "Infringements by weekday and hour",
      dataset: "infringements",
    },
  },
  {
    id: "lib-ev-type",
    // Ten categories at half the board. Deliberately offered as a bar list
    // and not as a donut: the names are what distinguish them, and a bar
    // list has somewhere to put a name.
    cells: { w: 6, h: 2 },
    spec: {
      kind: "barlist",
      title: "Fleet events by type",
      dataset: "events",
      by: "type",
    },
  },
  {
    id: "lib-ev-battery",
    cells: { w: 6, h: 2 },
    spec: {
      kind: "donut",
      title: "Fleet events by battery level",
      dataset: "events",
      by: "battery",
    },
  },
  {
    id: "lib-ev-district",
    cells: { w: 6, h: 2 },
    spec: {
      kind: "barlist",
      title: "Fleet events by district",
      dataset: "events",
      by: "district",
    },
  },
  {
    id: "lib-ev-over-time",
    cells: { w: 12, h: 2 },
    spec: {
      kind: "series",
      title: "Fleet events over time per operator",
      dataset: "events",
      metric: "events",
      byOperator: true,
      style: "bar",
      display: "value",
    },
  },
  {
    id: "lib-ev-battery-time",
    // A percentage, not a count: no share to show, and a rise is not a rise
    // in activity. The one chart on the board whose previous period cannot
    // be read as "more or less than before".
    cells: { w: 6, h: 2 },
    spec: {
      kind: "series",
      title: "Battery level over time",
      dataset: "events",
      metric: "battery",
      byOperator: false,
      style: "line",
      display: "value",
    },
  },
  {
    id: "lib-kpi-events",
    cells: { w: 4, h: 2 },
    spec: {
      kind: "kpi",
      title: "Fleet events",
      dataset: "events",
      metric: "events",
    },
  },
  {
    id: "lib-kpi-battery",
    cells: { w: 4, h: 2 },
    spec: {
      kind: "kpi",
      title: "Median battery level",
      dataset: "events",
      metric: "battery",
    },
  },
  {
    id: "lib-ev-table",
    cells: { w: 6, h: 3 },
    spec: {
      kind: "series",
      title: "Fleet events by day",
      dataset: "events",
      metric: "events",
      byOperator: false,
      style: "table",
      display: "value",
    },
  },
  {
    id: "lib-ev-matrix",
    cells: { w: 12, h: 3 },
    spec: {
      kind: "matrix",
      title: "Fleet events by weekday and hour",
      dataset: "events",
    },
  },
];

const templateOf = (id: string) => LIBRARY.find((t) => t.id === id)!;

/** A new text widget's starting content, as the product seeds it. */
const TEXT_SEED = "## Section title\n\nDescribe what this section shows";

/** Lays templates out in order, each in the first spot it fits. */
function layOut(
  items: Array<{ spec: WidgetSpec; cells: { w: number; h: number } }>,
): Widget[] {
  const rects = pack(items.map((i) => i.cells));
  return items.map((i, k) => ({
    ...i.spec,
    id: newId("w"),
    layout: rects[k]!,
  }));
}

const place = (...ids: string[]) => layOut(ids.map(templateOf));

/* -------------------------------------------------------------------------- */
/* Dashboards                                                                 */
/* -------------------------------------------------------------------------- */

export type Person = { name: string; email: string };

export type Report = {
  id: string;
  title: string;
  creator: Person;
  createdAt: string;
  updatedAt: string;
  filters: Filters;
  widgets: Widget[];
};

/**
 * How a chart shows the filters only it is under: a count that opens the
 * list, or the filters themselves as labels.
 */
export type FilterDisplay = "count" | "labels";

const ANA: Person = {
  name: "Ana Ribeiro",
  email: "ana.ribeiro@lisboa.example",
};
const TOMAS: Person = {
  name: "Tomás Costa",
  email: "tomas.costa@lisboa.example",
};
const INES: Person = {
  name: "Inês Martins",
  email: "ines.martins@lisboa.example",
};

const SAMPLE_REPORTS: Report[] = [
  /*
    The board that exercises all three feeds at once, with compare on.

    Every chart here reads a previous period, and the three datasets are
    deliberately mixed rather than kept to their own sections: a flow chart
    only trips can fill, a ten-category bar list and an ordered donut only the
    fleet events can fill, and a status donut only the infringements can. If a
    comparison treatment is going to fall over, it falls over here.
  */
  {
    id: "fleet-health-flows",
    title: "Fleet health and flows",
    creator: INES,
    createdAt: "2026-10-08T08:02:19Z",
    updatedAt: "2026-10-09T11:35:47Z",
    /*
      A fortnight, not the month: the feeds start on 1 September, so the month
      has no month before it and every chart on this board would read "new".
      16-30 September compares against 1-15 September, which is in the data.
    */
    filters: { ...DEFAULT_FILTERS, period: "h2", compare: true },
    widgets: layOut([
      {
        spec: {
          kind: "text",
          markdown:
            "## Late September against early September\n\nTrips, fleet events and infringements on one board. Every chart shows the **previous period** of the same length.",
        },
        cells: { w: 12, h: 1 },
      },
      ...[
        "lib-kpi-trips",
        "lib-kpi-events",
        "lib-kpi-battery",
        "lib-trips-operator",
        "lib-ev-over-time",
        "lib-sankey",
        "lib-ev-type",
        "lib-ev-battery",
        "lib-inf-status",
        "lib-ev-district",
        "lib-ev-table",
        "lib-matrix",
      ].map(templateOf),
    ]),
  },
  {
    id: "operator-performance",
    title: "Operator performance",
    creator: ANA,
    createdAt: "2026-10-01T07:12:40Z",
    updatedAt: "2026-10-02T09:41:05Z",
    filters: { ...DEFAULT_FILTERS, period: "sep" },
    widgets: place(
      "lib-trips-operator",
      "lib-trips",
      "lib-fleet",
      "lib-distance",
      "lib-trips-day",
      "lib-summary",
      "lib-duration-operator",
    ),
  },
  {
    id: "fleet-overview",
    title: "Fleet overview",
    creator: TOMAS,
    createdAt: "2026-09-29T14:03:11Z",
    updatedAt: "2026-10-03T16:20:52Z",
    filters: { ...DEFAULT_FILTERS, period: "w39", compare: true },
    widgets: place(
      "lib-kpi-trips",
      "lib-kpi-fleet",
      "lib-kpi-distance",
      "lib-barlist",
      "lib-donut",
      "lib-trips",
    ),
  },
  {
    id: "night-riding",
    title: "Night riding",
    creator: INES,
    createdAt: "2026-09-24T10:30:00Z",
    updatedAt: "2026-09-24T11:02:18Z",
    filters: { ...DEFAULT_FILTERS, period: "sep", slice: "night" },
    widgets: layOut([
      {
        spec: {
          kind: "text",
          markdown:
            "## Trips between 22:00 and 06:00\n\nFor the council's **night-time safety review**. Hours are Lisbon time.",
        },
        cells: { w: 12, h: 1 },
      },
      ...["lib-kpi-trips", "lib-barlist", "lib-matrix"].map(templateOf),
    ]),
  },
  {
    id: "baixa-chiado",
    title: "Baixa-Chiado",
    creator: ANA,
    createdAt: "2026-09-18T08:45:27Z",
    updatedAt: "2026-09-30T17:11:43Z",
    filters: { ...DEFAULT_FILTERS, period: "sep", zone: "baixa" },
    widgets: place("lib-trips-day", "lib-fleet", "lib-donut"),
  },
  {
    id: "parking-compliance",
    title: "Parking compliance",
    creator: TOMAS,
    createdAt: "2026-10-05T09:20:14Z",
    updatedAt: "2026-10-07T15:48:02Z",
    filters: {
      ...DEFAULT_FILTERS,
      period: "sep",
      datasets: {
        infringements: { type: ["Sidewalk parking", "Blocking access"] },
      },
    },
    widgets: layOut([
      {
        spec: {
          kind: "text",
          markdown:
            "## Where shared vehicles are left badly\n\nInfringements logged by the city's patrols, next to the trips that led to them.",
        },
        cells: { w: 12, h: 1 },
      },
      ...[
        "lib-kpi-infringements",
        "lib-kpi-fines",
        "lib-kpi-trips",
        "lib-inf-day",
        "lib-inf-type",
        "lib-inf-by-operator",
        "lib-trips-operator",
        "lib-inf-matrix",
      ].map(templateOf),
    ]),
  },
];

/* -------------------------------------------------------------------------- */
/* Formatting                                                                  */
/* -------------------------------------------------------------------------- */

const compact = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});
/** For chart props that must not change from one render to the next. */
const formatCompact = (v: unknown) => compact.format(Number(v));
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const LONG_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const LONG_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

// By hand rather than Intl: these are calendar days, not instants, so no
// viewer's time zone should be able to move them.
const parts = (day: string) => ({
  d: Number(day.slice(8, 10)),
  m: Number(day.slice(5, 7)) - 1,
  y: Number(day.slice(0, 4)),
  weekday: (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7,
});
const shortDay = (day: string) => `${MONTHS[parts(day).m]} ${parts(day).d}`;
const axisDay = (day: string) => `${shortDay(day)}, ${parts(day).y}`;
const ordinal = (n: number) =>
  `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;
/** "Wednesday, September 3rd, 2026", as the product's tooltips read. */
const longDay = (day: string) => {
  const p = parts(day);
  return `${LONG_DAYS[p.weekday]}, ${LONG_MONTHS[p.m]} ${ordinal(p.d)}, ${p.y}`;
};
const tableDay = (day: string) =>
  `${parts(day).d} ${MONTHS[parts(day).m]} ${parts(day).y}`;
const rangeLabel = (from: string, to: string) =>
  `${shortDay(from)} to ${shortDay(to)}`;
/**
 * The same range, short enough to sit in a card's subhead: "Sep 16–30", or
 * "Sep 28 – Oct 12" when it crosses a month.
 *
 * `rangeLabel` is the filter bar's, where there is room to say "to" and only
 * one of them on the page. A card repeats this once per widget, so it is the
 * one place where four characters matter.
 */
const spanLabel = (days: string[]) => {
  const from = days[0];
  const to = days[days.length - 1];
  if (!from || !to) return "";
  if (from === to) return shortDay(from);
  const a = parts(from);
  const b = parts(to);
  return a.m === b.m && a.y === b.y
    ? `${MONTHS[a.m]} ${a.d}–${b.d}`
    : `${shortDay(from)} – ${shortDay(to)}`;
};

function formatMetric(value: number, metric: Metric) {
  const { digits, unit } = METRICS[metric];
  const n = new Intl.NumberFormat("en", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
  return unit ? `${n} ${unit}` : n;
}

const formatPercent = (v: number) => `${v.toFixed(1)}%`;

/* -------------------------------------------------------------------------- */
/* Datasets                                                                    */
/* -------------------------------------------------------------------------- */

type DatasetState =
  | { status: "loading" }
  | { status: "error" }
  | {
      status: "ready";
      events: AnyEvent[];
      /** Per field key, the values the feed holds, in its own order. */
      values: Record<string, string[]>;
    };

/**
 * Fetched once for every report: they all read the same feeds, and hundreds of
 * KB of CSV have no business in the JavaScript payload.
 */
function useDataset(def: DatasetDef, url: string) {
  const [state, setState] = React.useState<DatasetState>({
    status: "loading",
  });
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    const controller = new AbortController();
    setState({ status: "loading" });
    fetch(url, { signal: controller.signal })
      .then((r) =>
        r.ok ? r.text() : Promise.reject(new Error(String(r.status))),
      )
      .then((text) => {
        const parsed = parseCsv(text);
        const events = def.read(parsed);
        if (events.length === 0) throw new Error(`No ${def.noun} in the feed`);
        def.enrich?.(events);
        // Same inference the data hub runs, so operators come out in the same
        // order and an unstyled one gets the same palette colour there and here.
        const columns = inferColumns(parsed);
        const values = Object.fromEntries(
          def.fields.map((f) => {
            const fromFeed = columns[parsed.header.indexOf(f.column)]?.values;
            if (fromFeed?.length) return [f.key, fromFeed];
            if (f.values) return [f.key, f.values];
            /*
              A derived field has no column to infer from, so its values come
              from the events. First-seen order, like the feed's own: it is
              what decides a category's colour, and a set that reorders
              itself between loads would repaint the chart.
            */
            const seen = new Set<string>();
            for (const e of events) {
              const v = f.of(e);
              if (v) seen.add(v);
            }
            return [f.key, [...seen]];
          }),
        );
        setState({ status: "ready", events, values });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: "error" });
      });
    return () => controller.abort();
  }, [def, url, attempt]);

  return { state, retry: () => setAttempt((n) => n + 1) };
}

/** Styles someone set in the data hub, kept current when another tab changes them. */
function useOperatorStyles() {
  const [saved, setSaved] = React.useState<CategoryStyleSet | undefined>();
  // Read after mount, never in the initial state: the server has no storage.
  React.useEffect(() => {
    const read = () => setSaved(readStyleSet(STYLE_DATASET, STYLE_COLUMN));
    read();
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === STYLE_STORAGE_KEY) read();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  return saved;
}

/** Everything a dataset's widgets draw from, filtered once per report. */
type ReportData = {
  status: DatasetState["status"];
  dataset: DatasetDef;
  events: AnyEvent[];
  days: string[];
  /** The period before, under the same filters. Null when not comparing. */
  previous: { events: AnyEvent[]; days: string[] } | null;
  providers: string[];
  /** Per field key, the values the feed holds. */
  values: Record<string, string[]>;
  /** Per field key, the values this dataset's own filters keep. */
  kept: Record<string, string[]>;
  styles: Record<string, CategoryStyle>;
};

type DatasetStates = Record<DatasetId, DatasetState>;

function useReportData(
  states: DatasetStates,
  filters: Filters,
  styles: Record<string, CategoryStyle>,
): Record<DatasetId, ReportData> {
  return React.useMemo(() => {
    const f = eventFilter(filters);
    const days = daysBetween(f.from, f.to);
    const prev = previousPeriod(f);
    const of = (id: DatasetId): ReportData => {
      const state = states[id];
      const base = {
        dataset: DATASETS[id],
        days,
        styles,
        kept: filters.datasets[id] ?? {},
      };
      if (state.status !== "ready")
        return {
          ...base,
          status: state.status,
          events: [],
          previous: null,
          providers: [],
          values: {},
        };
      const own = datasetMatch(filters, id);
      return {
        ...base,
        status: "ready",
        events: filterEvents(state.events, f, own),
        previous: comparing(filters)
          ? {
              events: filterEvents(state.events, prev, own),
              days: daysBetween(prev.from, prev.to),
            }
          : null,
        providers: state.values.operator ?? [],
        values: state.values,
      };
    };
    return {
      trips: of("trips"),
      events: of("events"),
      infringements: of("infringements"),
    };
  }, [states, filters, styles]);
}

/* -------------------------------------------------------------------------- */
/* Widget bodies                                                               */
/* -------------------------------------------------------------------------- */

type Column = {
  id: string;
  label: string;
  type: "date" | "number";
  format?: (value: unknown, row: Record<string, unknown>) => string;
};

const PAGE_SIZE = 7;

/**
 * A sortable, paged table: the daily summary, and any series shown as a table.
 * Sorting is on the raw values, never on the formatted strings.
 */
function WidgetTable({
  columns,
  rows,
}: {
  columns: Column[];
  rows: Record<string, unknown>[];
}) {
  const [sort, setSort] = React.useState<{ id: string; dir: "asc" | "desc" }>({
    id: columns[0]!.id,
    dir: "desc",
  });
  const [page, setPage] = React.useState(0);

  const sorted = React.useMemo(
    () =>
      [...rows].sort((a, b) => {
        const x = a[sort.id];
        const y = b[sort.id];
        const c =
          typeof x === "number" && typeof y === "number"
            ? x - y
            : String(x).localeCompare(String(y));
        return sort.dir === "asc" ? c : -c;
      }),
    [rows, sort],
  );

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const current = Math.min(page, pageCount - 1);
  const visible = sorted.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);

  return (
    <div className="space-y-3">
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((c) => (
              <SortableTableHead
                key={c.id}
                icon={c.type === "date" ? Calendar : Hash}
                direction={sort.id === c.id ? sort.dir : undefined}
                // Two states, and the first click sorts DESCENDING: a daily
                // summary opens on its most recent row, so `nextSort`'s
                // ascending-first cycle would be a change of behaviour here
                // rather than a refactor.
                onSort={() =>
                  setSort((s) => ({
                    id: c.id,
                    dir: s.id === c.id && s.dir === "desc" ? "asc" : "desc",
                  }))
                }
              >
                {c.label}
              </SortableTableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {visible.map((r, i) => (
            <TableRow key={i}>
              {columns.map((c) => (
                <TableCell
                  key={c.id}
                  className="whitespace-nowrap tabular-nums"
                >
                  {c.format ? c.format(r[c.id], r) : String(r[c.id])}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {pageCount > 1 ? (
        <nav
          aria-label="Table pages"
          className="flex items-center justify-center gap-2 text-sm"
        >
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Previous page"
            disabled={current === 0}
            onClick={() => setPage(current - 1)}
          >
            <ChevronLeft />
          </Button>
          <span className="tabular-nums" aria-live="polite">
            Page {current + 1} of {pageCount}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Next page"
            disabled={current >= pageCount - 1}
            onClick={() => setPage(current + 1)}
          >
            <ChevronRight />
          </Button>
        </nav>
      ) : null}
    </div>
  );
}

type SeriesWidget = Extract<WidgetSpec, { kind: "series" }>;

/**
 * The rows a series widget draws, which are also what its CSV holds. Keys are
 * s0, s1 ... rather than operator names: a key becomes a CSS variable, and an
 * operator called "Bird Rides" would not make a valid one.
 *
 * Per series i: `s` is what is plotted, `v` the value and `p` its share.
 */
function seriesRows(w: SeriesWidget, data: ReportData) {
  const groups = w.byOperator ? data.providers : null;
  const names = groups ?? [METRICS[w.metric].label];
  const m = (own: AnyEvent[]) => measureEvents(own, w.metric);
  const series = dailySeries(data.events, data.days, m, groups);
  /*
    The previous period, always ungrouped -- one line, not one per operator.

    It used to be skipped entirely whenever a chart was split by operator,
    which is most of the charts on the board: five faded lines behind five
    solid ones is a thicket, so the comparison was dropped rather than
    drawn. The total is the honest single line to draw instead. Against a
    stack it lands exactly on the stack tops, and against five lines it is
    the one number those five add up to, so it compares like with like
    either way.

    No line at all still beats a flat one at zero for a period with no data.
  */
  const prev = data.previous?.events.length
    ? dailySeries(data.previous.events, data.previous.days, m, null)
    : null;
  const prevTotal = prev
    ? prev.reduce((t, d) => t + (d.values[0] ?? 0), 0)
    : 0;
  /*
    And the same split the way this chart is split, where it is split.

    A total is the right previous line over a STACK, where it lands on the
    stack tops. Over five operator lines it is wrong twice: there is no
    current total drawn for it to pair with, and being roughly five times
    any one operator it takes the y axis with it and flattens all five into
    the bottom of the plot. Per operator, each dashed line has its own solid
    twin in its own colour at its own height.
  */
  const prevByGroup =
    groups && data.previous?.events.length
      ? dailySeries(data.previous.events, data.previous.days, m, groups)
      : null;
  // A share only means something for counts. A share of a median is nonsense,
  // so averages keep showing their values whatever Display says.
  const shareable = !!METRICS[w.metric].count;
  const periodTotal = series.reduce(
    (s, d) => s + d.values.reduce((a, b) => a + b, 0),
    0,
  );

  const rows = series.map(({ day, values }, i) => {
    const dayTotal = values.reduce((a, b) => a + b, 0);
    const row: Record<string, number | string | null> = {
      day,
      total: dayTotal,
    };
    values.forEach((v, k) => {
      const base = w.byOperator ? dayTotal : periodTotal;
      const share = base ? (v / base) * 100 : 0;
      row[`s${k}`] = w.display === "percent" && shareable ? share : v;
      row[`v${k}`] = v;
      row[`p${k}`] = share;
    });
    /*
      Aligned by position: day 1 of this period against day 1 of the last.
      The day it is aligned WITH travels with the value, so a tooltip can
      name it instead of leaving the reader to count backwards.
    */
    if (prev) {
      const was = prev[i]?.values[0] ?? null;
      row.prev = was;
      row.prevDay = data.previous?.days[i] ?? null;
      /*
        What the dashed line is plotted at, which is not always what the
        tooltip says. On a percent chart the axis runs 0-100, so an absolute
        previous value would be off the top of it; the previous day's share
        of its OWN period is the comparable number. Split by operator the
        shares are per-day and always add to 100, so there is nothing for a
        previous total to be a share of -- that chart gets no line, and the
        tooltip still carries the figure.
      */
      prevByGroup?.[i]?.values.forEach((v, k) => {
        row[`q${k}`] = v;
      });
      row.prevPlot = !shareable || w.display !== "percent"
        ? was
        : w.byOperator || was === null
          ? null
          : prevTotal
            ? (was / prevTotal) * 100
            : 0;
    }
    return row;
  });

  return {
    rows,
    names,
    shareable,
    compared: !!prev,
    /** Whether the dashed TOTAL line has a scale to live on; see `prevPlot`. */
    plottable:
      !!prev && !(w.display === "percent" && shareable && !!w.byOperator),
    /** Whether each series has its own previous, under key `q{i}`. */
    perGroup: !!prevByGroup && !(w.display === "percent" && shareable),
  };
}

/** An element's size, for charts that change what they show as their card shrinks. */
function useSize<T extends HTMLElement>() {
  const ref = React.useRef<T>(null);
  const [size, setSize] = React.useState({ width: 0, height: 0 });
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) =>
      setSize({ width: e!.contentRect.width, height: e!.contentRect.height }),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

type SeriesKey = { key: string; label: string; color?: string };

/**
 * A legend that is also a control: click a series to hide it, point at one to
 * bring it forward. Hiding the last visible series is refused, so a chart is
 * never left empty by accident.
 */
function SeriesLegend({
  items,
  hidden,
  onToggle,
  onHover,
}: {
  items: SeriesKey[];
  hidden: Set<string>;
  onToggle: (key: string) => void;
  onHover: (key: string | null) => void;
}) {
  return (
    <ul className="draggable-cancel flex shrink-0 flex-wrap justify-center gap-x-1 gap-y-0.5 pt-1.5 text-xs">
      {items.map((s) => {
        const shown = !hidden.has(s.key);
        return (
          <li key={s.key}>
            <button
              type="button"
              aria-pressed={shown}
              title={shown ? `Hide ${s.label}` : `Show ${s.label}`}
              onClick={() => onToggle(s.key)}
              onMouseEnter={() => onHover(s.key)}
              onMouseLeave={() => onHover(null)}
              onFocus={() => onHover(s.key)}
              onBlur={() => onHover(null)}
              className={cn(
                "focus-visible:ring-ring inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 transition-colors focus-visible:ring-2 focus-visible:outline-none",
                shown
                  ? "text-foreground/80 hover:bg-muted"
                  : "text-muted-foreground hover:bg-muted line-through opacity-60",
              )}
            >
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-[3px]"
                style={{ background: s.color }}
              />
              {s.label}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

type TooltipRow = {
  key: string;
  label: string;
  color?: string;
  text: string;
  value: number;
  /** What this series was on the matching day of the previous period. */
  was?: string;
};

/**
 * The product's tooltip: the full date, then each series largest first, with
 * a total when the series add up to something.
 */
function SeriesTooltip({
  day,
  rows,
  total,
  previous,
}: {
  day: string;
  rows: TooltipRow[];
  total?: string;
  /** The matching day of the previous period: which day, what it was, by how much. */
  previous?: { day: string | null; text: string; delta: number | null };
}) {
  return (
    <div className="bg-popover text-popover-foreground min-w-44 rounded-lg px-2.5 py-2 text-xs shadow-lg ring-1 ring-foreground/10">
      <p className="mb-1.5 font-medium">{longDay(day)}</p>
      <ul className="space-y-1">
        {rows.map((r) => (
          <li key={r.key} className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground flex min-w-0 items-center gap-1.5">
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-[3px]"
                style={{ background: r.color }}
              />
              <span className="truncate">{r.label}</span>
            </span>
            <span className="shrink-0 text-right font-mono font-medium tabular-nums">
              {r.text}
              {r.was ? (
                <span className="text-muted-foreground ml-2 font-normal">
                  was {r.was}
                </span>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
      {total ? (
        <p className="mt-1.5 flex justify-between gap-4 border-t pt-1.5">
          <span className="text-muted-foreground">Total</span>
          <span className="font-mono font-medium tabular-nums">{total}</span>
        </p>
      ) : null}
      {previous ? (
        /*
          Named, not just "previous period". Day 14 of this period lines up
          with day 14 of the last, which is a date the reader cannot work
          out from a chart whose axis only runs over this one -- so the
          tooltip is the place that says it.
        */
        <p className="text-muted-foreground mt-1 flex items-center justify-between gap-4 border-t pt-1.5">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <span
              aria-hidden
              className="border-muted-foreground inline-block h-0 w-3 shrink-0 border-t-2 border-dashed"
            />
            <span className="truncate">
              {previous.day ? longDay(previous.day) : "Previous period"}
            </span>
          </span>
          <span className="shrink-0 font-mono tabular-nums">
            {previous.text}
            {previous.delta === null ? null : (
              <span className="text-foreground ml-1.5">
                {previous.delta > 0 ? "+" : ""}
                {(previous.delta * 100).toFixed(1)}%
              </span>
            )}
          </span>
        </p>
      ) : null}
    </div>
  );
}

function SeriesBody({
  widget: w,
  data,
  preview,
}: {
  widget: SeriesWidget;
  data: ReportData;
  preview?: boolean;
}) {
  const { rows, names, shareable, compared, plottable, perGroup } =
    React.useMemo(() => seriesRows(w, data), [w, data]);
  const percent = w.display === "percent" && shareable;
  const both = w.display === "both" && shareable;
  const [hidden, setHidden] = React.useState<Set<string>>(() => new Set());
  const [focus, setFocus] = React.useState<string | null>(null);
  const [boxRef, box] = useSize<HTMLDivElement>();
  const gradient = `area-${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  const series: SeriesKey[] = React.useMemo(
    () =>
      names.map((n, i) => ({
        key: `s${i}`,
        label: n,
        color: w.byOperator
          ? (data.styles[n]?.color ?? "var(--chart-1)")
          : "var(--chart-1)",
      })),
    [names, w.byOperator, data.styles],
  );
  const config = React.useMemo(() => {
    const c: ChartConfig = Object.fromEntries(
      series.map((s) => [s.key, { label: s.label, color: s.color }]),
    );
    if (compared)
      c.prevPlot = {
        label: "Previous period",
        color: "var(--muted-foreground)",
      };
    return c;
  }, [series, compared]);

  const valueText = (row: Record<string, unknown>, k: number) => {
    if (percent) return formatPercent(Number(row[`p${k}`]));
    const text = formatMetric(Number(row[`v${k}`]), w.metric);
    return both ? `${text} (${formatPercent(Number(row[`p${k}`]))})` : text;
  };

  const visible = series.filter((s) => !hidden.has(s.key));
  const topKey = visible[visible.length - 1]?.key;
  // Above the table's early return: hooks must run on every render.
  // Each stack's total, for the labels over the bars, read by name. A
  // function as the LabelList's dataKey loops: Recharts files it in its store,
  // filing it renders the chart, and that hands it a new function to file --
  // endless as soon as anything re-renders the chart, as resizing a card does.
  const shownKeys = visible.map((v) => v.key).join();
  const barRows = React.useMemo(() => {
    const keys = shownKeys.split(",");
    return rows.map((r) => ({
      ...r,
      // Of the series shown, unlike `total`, which the tooltip reads.
      shownTotal: keys.reduce(
        (t, k) => t + Number((r as Record<string, unknown>)[k] ?? 0),
        0,
      ),
    }));
  }, [rows, shownKeys]);

  if (w.style === "table") {
    const columns: Column[] = [
      {
        id: "day",
        label: "Date",
        type: "date",
        format: (v) => tableDay(String(v)),
      },
      ...names.map((n, i): Column => ({
        id: `s${i}`,
        label: n,
        type: "number",
        format: (_, row) => valueText(row, i),
      })),
      /*
        A table is a chart too. It had the previous period in its rows and
        no column to show it in, so the one view that could state the
        comparison exactly was the one view that did not.
      */
      ...(compared
        ? [
            {
              id: "prev",
              label: "Previous",
              type: "number",
              format: (v: unknown) =>
                v == null ? "—" : formatMetric(Number(v), w.metric),
            } as Column,
            /*
              And the difference, so the table does not make the reader do
              the subtraction the rest of the board does for them. Sortable
              like every other column, which is the one thing a table can do
              that no chart on this board can: order the days by how much
              they moved.
            */
            {
              id: "delta",
              label: "Change",
              type: "number",
              format: (_: unknown, row: Record<string, unknown>) => {
                if (row.prev == null) return "—";
                const d = change(Number(row.total), Number(row.prev));
                return d === null
                  ? "—"
                  : `${d > 0 ? "+" : ""}${(d * 100).toFixed(1)}%`;
              },
            } as Column,
          ]
        : []),
    ];
    return <WidgetTable columns={columns} rows={rows} />;
  }

  // What the card has room for. A small card drops the legend and the y axis
  // before it squeezes the plot into a sliver.
  const multi = series.length > 1;
  const narrow = !preview && box.width > 0 && box.width < 360;
  const short = !preview && box.height > 0 && box.height < 150;
  const showLegend = multi && !preview && !short;
  const showY = !short;
  const plotWidth = Math.max(0, box.width - 48);
  const labelsFit =
    !preview && !percent && rows.length > 0 && plotWidth / rows.length >= 26;
  const yMax = Math.max(
    0,
    ...rows.map((r) => visible.reduce((s, v) => s + Number(r[v.key] ?? 0), 0)),
  );
  const yWidth = percent
    ? 44
    : Math.max(28, compact.format(yMax).length * 7 + 12);
  const dim = (key: string) => (focus && focus !== key ? 0.2 : 1);

  const toggle = (key: string) =>
    setHidden((h) => {
      const next = new Set(h);
      if (next.has(key)) next.delete(key);
      else if (series.length - next.size > 1) next.add(key);
      return next;
    });

  const tooltip = (
    <ChartTooltip
      cursor={
        w.style === "bar"
          ? { fill: "var(--muted)", opacity: 0.6 }
          : {
              stroke: "var(--muted-foreground)",
              strokeDasharray: "4 4",
              strokeOpacity: 0.6,
            }
      }
      content={(props) => {
        const row = props.payload?.[0]?.payload as
          Record<string, unknown> | undefined;
        if (!props.active || !row) return null;
        const items: TooltipRow[] = visible
          .map((s) => {
            const k = Number(s.key.slice(1));
            const was = row[`q${k}`];
            return {
              key: s.key,
              label: s.label,
              color: s.color,
              value: Number(row[`v${k}`] ?? 0),
              text: valueText(row, k),
              was:
                perGroup && was != null
                  ? formatMetric(Number(was), w.metric)
                  : undefined,
            };
          })
          .sort((a, b) => b.value - a.value);
        const sum = items.reduce((s, r) => s + r.value, 0);
        return (
          <SeriesTooltip
            day={String(row.day)}
            rows={items}
            total={
              multi && shareable && !percent
                ? formatMetric(sum, w.metric)
                : undefined
            }
            previous={
              compared && row.prev != null
                ? {
                    day: row.prevDay ? String(row.prevDay) : null,
                    text: formatMetric(Number(row.prev), w.metric),
                    delta: change(sum, Number(row.prev)),
                  }
                : undefined
            }
          />
        );
      }}
    />
  );

  const xAxis = (
    <XAxis
      dataKey="day"
      tickLine={false}
      axisLine={false}
      tickMargin={8}
      minTickGap={preview || narrow ? 32 : 56}
      interval="preserveStartEnd"
      tickFormatter={(d: string) =>
        w.style === "bar" || narrow || preview ? shortDay(d) : axisDay(d)
      }
    />
  );
  const yAxis = showY ? (
    <YAxis
      tickLine={false}
      axisLine={false}
      width={yWidth}
      tickCount={short || preview ? 3 : 5}
      // Shares get round ticks: asked for three, Recharts lands on 55% and a
      // long float just past 100%.
      ticks={
        percent
          ? short || preview
            ? [0, 50, 100]
            : [0, 25, 50, 75, 100]
          : undefined
      }
      // A fleet barely moves day to day; from zero its line would be flat.
      domain={
        percent
          ? [0, 100]
          : w.metric === "vehicles"
            ? ["auto", "auto"]
            : [0, "auto"]
      }
      tickFormatter={(v: number) => (percent ? `${v}%` : compact.format(v))}
    />
  ) : (
    <YAxis
      hide
      domain={
        percent
          ? [0, 100]
          : w.metric === "vehicles"
            ? ["auto", "auto"]
            : [0, "auto"]
      }
    />
  );
  const grid = <CartesianGrid vertical={false} strokeDasharray="3 3" />;
  const legend = showLegend ? (
    <SeriesLegend
      items={series}
      hidden={hidden}
      onToggle={toggle}
      onHover={setFocus}
    />
  ) : null;

  /*
    Previous is always dashed. What it is dashed IN depends on what the
    chart already draws, and there are exactly two cases.

    Several lines: each gets its own dashed twin in its OWN hue, recessive.
    Colour here means identity, so the twin has to carry the same identity
    or the reader has to match six lines to five names. Hovering a legend
    entry dims everything else, twins included, which is what makes five
    pairs readable rather than ten lines.

    One line, or a stack: a single dashed GREY line for the total. Over a
    stack it lands exactly on the tops; over one series grey is the only
    colour on the card that is not already somebody's identity, and a tint
    of the one series would read as a second series.
  */
  const perSeries = perGroup && multi && w.style !== "bar";
  const previousLines = perSeries ? (
    series.map((sr, i) => (
      <Line
        key={`q${i}`}
        dataKey={`q${i}`}
        type="monotone"
        hide={hidden.has(sr.key)}
        stroke={`var(--color-${sr.key})`}
        strokeWidth={1.5}
        strokeDasharray="4 4"
        strokeOpacity={0.45 * dim(sr.key)}
        dot={false}
        activeDot={false}
        connectNulls
        isAnimationActive={!preview}
      />
    ))
  ) : plottable ? (
    <Line
      dataKey="prevPlot"
      type="monotone"
      stroke="var(--color-prevPlot)"
      strokeWidth={2}
      strokeDasharray="4 4"
      dot={false}
      activeDot={false}
      connectNulls
      isAnimationActive={!preview}
    />
  ) : null;

  const chart =
    w.style === "bar" ? (
      /*
        A ComposedChart rather than a BarChart, only so the previous period
        can be drawn over the bars. Stacked bars cannot hold a second period
        -- doubling them halves the width of both and the stack stops being
        readable at a glance -- but a dashed line across the stack tops sits
        exactly where the totals are, and is the same mark the line charts
        already use.
      */
      <ComposedChart
        data={barRows}
        margin={{ top: labelsFit ? 18 : 6, right: 4, left: 0, bottom: 0 }}
        barCategoryGap="18%"
      >
        {grid}
        {xAxis}
        {yAxis}
        {tooltip}
        {series.map((s) => (
          <Bar
            key={s.key}
            dataKey={s.key}
            stackId="a"
            hide={hidden.has(s.key)}
            fill={`var(--color-${s.key})`}
            fillOpacity={dim(s.key)}
            maxBarSize={36}
            // Only the stack's top is rounded, whichever series is on top now.
            radius={s.key === topKey ? [4, 4, 0, 0] : 0}
            isAnimationActive={!preview}
          >
            {s.key === topKey && labelsFit ? (
              <LabelList
                dataKey="shownTotal"
                position="top"
                className="fill-muted-foreground"
                fontSize={10}
                formatter={formatCompact}
              />
            ) : null}
          </Bar>
        ))}
        {previousLines}
      </ComposedChart>
    ) : (
      <ComposedChart
        data={rows}
        margin={{ top: 8, right: 6, left: 0, bottom: 0 }}
      >
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-s0)" stopOpacity={0.32} />
            <stop
              offset="100%"
              stopColor="var(--color-s0)"
              stopOpacity={0.02}
            />
          </linearGradient>
        </defs>
        {grid}
        {xAxis}
        {yAxis}
        {tooltip}
        {multi ? (
          series.map((s) => (
            <Line
              key={s.key}
              dataKey={s.key}
              type="monotone"
              hide={hidden.has(s.key)}
              stroke={`var(--color-${s.key})`}
              strokeWidth={focus === s.key ? 2.75 : 2}
              strokeOpacity={dim(s.key)}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }}
              isAnimationActive={!preview}
            />
          ))
        ) : (
          <Area
            dataKey="s0"
            type="monotone"
            stroke="var(--color-s0)"
            strokeWidth={2}
            fill={`url(#${gradient})`}
            activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }}
            isAnimationActive={!preview}
          />
        )}
        {previousLines}
      </ComposedChart>
    );

  return (
    <div
      ref={boxRef}
      className={cn(
        "flex min-h-0 w-full flex-col",
        preview ? "h-full min-h-36" : "h-full min-h-28",
      )}
    >
      <ChartContainer
        config={config}
        className="aspect-auto min-h-0 w-full flex-1"
      >
        {chart}
      </ChartContainer>
      {legend}
    </div>
  );
}

function summaryRows(data: ReportData) {
  const of = (m: TripMetric) =>
    dailySeries(data.events as Trip[], data.days, m, null);
  const fleet = of("vehicles");
  const trips = of("trips");
  const distance = of("distance");
  const duration = of("duration");
  return data.days.map((day, i) => ({
    day,
    vehicles: fleet[i]!.values[0]!,
    trips: trips[i]!.values[0]!,
    distance: Number(distance[i]!.values[0]!.toFixed(2)),
    duration: Number(duration[i]!.values[0]!.toFixed(1)),
  }));
}

const SUMMARY_COLUMNS: Column[] = [
  {
    id: "day",
    label: "Date",
    type: "date",
    format: (v) => tableDay(String(v)),
  },
  { id: "vehicles", label: "Fleet size", type: "number" },
  { id: "trips", label: "Number of trips", type: "number" },
  {
    id: "distance",
    label: "Avg distance (km)",
    type: "number",
    format: (v) => Number(v).toFixed(2),
  },
  {
    id: "duration",
    label: "Median trip (min)",
    type: "number",
    format: (v) => Number(v).toFixed(1),
  },
];

function KpiBody({
  widget,
  data,
  preview,
}: {
  widget: Extract<WidgetSpec, { kind: "kpi" }>;
  data: ReportData;
  preview?: boolean;
}) {
  const now = measureEvents(data.events, widget.metric);
  const before = data.previous?.events.length
    ? measureEvents(data.previous.events, widget.metric)
    : null;
  const delta = before === null ? null : change(now, before);
  const Arrow =
    delta === null || Math.abs(delta) < 0.005
      ? null
      : delta > 0
        ? ArrowUp
        : ArrowDown;
  /*
    The period's shape, and the previous period's behind it.

    Both on ONE scale, taken across the two. The sparkline used to run from
    its own dataMin to its own dataMax, which is right for a single line and
    wrong the moment there are two: each would have been stretched to fill
    the same ten pixels, so a fortnight that halved and a fortnight that
    doubled would have drawn the same picture. The domain below is the pair's.
  */
  const trend = React.useMemo(() => {
    const of = (events: AnyEvent[], days: string[]) =>
      dailySeries(events, days, (own) => measureEvents(own, widget.metric), null)
        .map((d) => d.values[0] ?? 0);
    const nowSeries = of(data.events, data.days);
    const wasSeries = data.previous?.events.length
      ? of(data.previous.events, data.previous.days)
      : null;
    const all = [...nowSeries, ...(wasSeries ?? [])];
    return {
      rows: data.days.map((day, i) => ({
        day,
        v: nowSeries[i] ?? 0,
        was: wasSeries ? (wasSeries[i] ?? null) : null,
      })),
      compared: !!wasSeries,
      domain: all.length
        ? ([Math.min(...all), Math.max(...all)] as [number, number])
        : undefined,
    };
  }, [data, widget.metric]);
  const gradient = `kpi-${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <div className="flex h-full min-h-28 flex-col items-center justify-center gap-1 text-center">
      <p className="text-primary-ink text-4xl font-semibold tracking-tight tabular-nums">
        {METRICS[widget.metric].count && !METRICS[widget.metric].unit
          ? compact.format(now)
          : formatMetric(now, widget.metric)}
      </p>
      <p className="text-muted-foreground text-xs">
        {METRICS[widget.metric].label}
      </p>
      {delta !== null ? (
        <p
          className={cn(
            "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-medium tabular-nums",
            // A rise in trips or fleet reads as good, a rise in infringements
            // as bad; averages are neither, so they stay neutral.
            !METRICS[widget.metric].count
              ? "bg-muted text-muted-foreground"
              : delta > 0 === (data.dataset.id === "trips")
                ? "bg-success-ink/10 text-success-ink"
                : "bg-destructive-ink/10 text-destructive-ink",
          )}
        >
          {Arrow ? <Arrow className="size-3" aria-hidden /> : null}
          {delta > 0 ? "+" : ""}
          {(delta * 100).toFixed(1)}% vs previous
        </p>
      ) : data.previous ? (
        <p className="text-muted-foreground text-xs">
          No earlier {data.dataset.noun} to compare with
        </p>
      ) : null}
      {/* The period's shape under the number: is it steady, or did one day make it? */}
      {!preview && trend.rows.length > 1 ? (
        <div aria-hidden inert className="mt-1 h-10 w-full max-w-64">
          <ChartContainer
            config={{
              v: {
                label: METRICS[widget.metric].label,
                color: "var(--chart-1)",
              },
            }}
            className="aspect-auto size-full"
          >
            <ComposedChart
              // Decoration: no keyboard stop or announcement of its own.
              accessibilityLayer={false}
              data={trend.rows}
              margin={{ top: 2, right: 0, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor="var(--color-v)"
                    stopOpacity={0.3}
                  />
                  <stop
                    offset="100%"
                    stopColor="var(--color-v)"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              {/* Not from zero: a steady month would draw flat. Scaled to
                  both periods at once, so the two shapes are comparable. */}
              <YAxis hide domain={trend.domain ?? ["dataMin", "dataMax"]} />
              <Area
                dataKey="v"
                type="monotone"
                stroke="var(--color-v)"
                strokeWidth={1.5}
                fill={`url(#${gradient})`}
                isAnimationActive={false}
              />
              {trend.compared ? (
                <Line
                  dataKey="was"
                  type="monotone"
                  stroke="var(--muted-foreground)"
                  strokeWidth={1.25}
                  strokeDasharray="3 3"
                  strokeOpacity={0.8}
                  dot={false}
                  connectNulls
                  isAnimationActive={false}
                />
              ) : null}
            </ComposedChart>
          </ChartContainer>
        </div>
      ) : null}
    </div>
  );
}

const VEHICLE_LABELS: Record<string, string> = {
  scooter: "Scooters",
  bicycle: "Bikes",
};

/** For categories with no saved style. Steps apart, so neighbours do not read as one. */
/*
  The categorical palette, not the chart ramp.

  `--chart-1` to `--chart-5` are one teal, light to dark -- a SEQUENTIAL
  ramp, for magnitude. This list used to be five of its steps in the order
  1, 4, 2, 5, 3, which is someone spreading a ramp as far as it will go to
  stand in for identity. It survived because the breakdowns it painted had
  five values at most and operators brought their own colours; a thirteen-
  district bar list makes it plain, because in the dark themes every step is
  a tint of the same teal and thirteen categories came out one colour.

  `CATEGORY_PALETTE` is the set built for this job: eight hues verified apart
  at the directly-labelled floors under both colour-deficiency simulations on
  all six theme surfaces, and already what the map, the operator badges and
  the flow chart paint with. A district is now the same colour in the bar
  list as on the map beside it, which is the whole reason that palette is
  shared.

  Past eight it still repeats. A bar list carries its identity in the row
  label, so a repeated dot is a blemish there; a donut carries it in the
  colour, so a repeated slice is a defect. No breakdown on the sample board
  reaches nine, and folding the tail into "Other" is a change to what the
  donut reports rather than how it looks -- so it is named here and not done
  quietly.
*/
const BREAKDOWN_COLORS = CATEGORY_PALETTE;

/**
 * The sequential ramp, for a field whose values are one scale in bands.
 *
 * `--chart-1` to `--chart-5` is the DS's own single-hue ramp, light to dark
 * in both themes and contrast-pinned at every step -- the thing the
 * categorical palette was standing in for when `BREAKDOWN_COLORS` was five
 * of its steps shuffled. Used here for what it is rather than as a source of
 * hues.
 */
const ORDINAL_RAMP = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
] as const;

/**
 * Band `n` of `count`, along that ramp.
 *
 * Spread across the whole ramp rather than taking the first `count` steps:
 * three bands should run light to dark, not sit together in the pale third
 * of it. Past five the ramp runs out of pinned steps, so its ends are mixed
 * instead -- still one hue, still monotone, just not a tested value.
 */
function ordinalColor(n: number, count: number) {
  if (count <= 1) return ORDINAL_RAMP[2];
  if (count <= ORDINAL_RAMP.length)
    return ORDINAL_RAMP[
      Math.round((n * (ORDINAL_RAMP.length - 1)) / (count - 1))
    ]!;
  const t = Math.round((n / (count - 1)) * 100);
  return `color-mix(in oklab, var(--chart-5) ${t}%, var(--chart-1))`;
}

/**
 * A barlist's or donut's rows: how many of the dataset's rows have each value
 * of a field, in the feed's own order, coloured by operator style when it is
 * operators and by the palette otherwise.
 */
function breakdownRows(data: ReportData, by: Breakdown) {
  const field = data.dataset.fields.find((f) => f.key === by) ?? OPERATOR_FIELD;
  // Values the report filters out are not zeros worth a row. Dropped after
  // colouring, so a value keeps its colour whatever else is filtered.
  const kept = data.kept[field.key];
  // Counted over the field's whole vocabulary, so `i` is a value's place on
  // the scale and not its place among whatever survived the filters -- which
  // is also what stops a filter repainting the bands that remain.
  const counted = countBy(data.events, field.of, data.values[field.key] ?? []);
  return counted
    .map((r, i) => ({
      key: `v${i}`,
      value: r.value,
      label: by === "vehicle" ? (VEHICLE_LABELS[r.value] ?? r.value) : r.value,
      count: r.count,
      share: r.share,
      color:
        (by === "operator" ? data.styles[r.value]?.color : undefined) ??
        (field.ramp === "ordinal"
          ? ordinalColor(i, counted.length)
          : BREAKDOWN_COLORS[i % BREAKDOWN_COLORS.length]!),
    }))
    .filter((r) => !kept?.length || kept.includes(r.value));
}

/**
 * The same breakdown for the period before, keyed by value.
 *
 * A map rather than a parallel list: a value can be missing from either
 * period, and lining two arrays up by index would silently compare one
 * operator against another.
 */
function previousCounts(data: ReportData, by: Breakdown) {
  if (!data.previous) return null;
  const field = data.dataset.fields.find((f) => f.key === by) ?? OPERATOR_FIELD;
  return new Map(
    countBy(
      data.previous.events,
      field.of,
      data.values[field.key] ?? [],
    ).map((r) => [r.value, r.count]),
  );
}

/**
 * The comparison on a row of values: a figure and a signed change.
 *
 * Colour here means identity -- which operator -- so the comparison cannot
 * have a hue of its own without turning four operators into eight colours.
 * It gets a number instead.
 *
 * Deliberately NOT green-up / red-down, which is what `KpiBody` does.
 *
 * A KPI can be coloured that way because its metric has a known direction:
 * more trips is good, more infringements is not. A row of a breakdown does
 * not inherit that. "Resolved" infringements falling 22% came out green, on
 * the grounds that infringements are bad -- and fewer resolutions is not
 * good news. The same trap waits in every breakdown with a status, a
 * severity or a battery band in it. Neither the chart nor the dataset knows
 * which way a category is supposed to move, so neither gets to say.
 *
 * The arrow and the sign carry the direction, which is all that is true.
 * This also keeps `success` and `destructive` for state, which is what the
 * brand reserves them for.
 */
function RowDelta({
  now,
  before,
}: {
  now: number;
  before: number | undefined;
}) {
  /*
    Three different nothings, said differently. No row at all in the previous
    period is "no previous". A row that counted zero and now counts something
    is "new". A row that counted zero and still does is neither -- it is no
    change, and calling it "new" is how a filter that empties a category ends
    up announcing it as an arrival.

    All three would otherwise come out as a percentage of zero, which is the
    misleading 100% this exists to avoid.
  */
  if (before === undefined)
    return (
      <span className="text-muted-foreground text-[10px]">no previous</span>
    );
  const d = change(now, before);
  if (d === null && now > 0)
    return <span className="text-muted-foreground text-[10px]">new</span>;
  const flat = d === null || Math.abs(d) < 0.005;
  const Arrow = flat ? Minus : d! > 0 ? ArrowUp : ArrowDown;
  return (
    <span
      className={cn(
        "bg-muted inline-flex items-center gap-0.5 rounded-full px-1 py-0.5 text-[10px] font-medium tabular-nums",
        flat ? "text-muted-foreground" : "text-foreground",
      )}
      title={`was ${before.toLocaleString("en")}`}
    >
      <Arrow className="size-2.5" aria-hidden />
      {d === null ? "0.0" : `${d > 0 ? "+" : ""}${(d * 100).toFixed(1)}`}%
    </span>
  );
}

function BarlistBody({ data, by }: { data: ReportData; by: Breakdown }) {
  const rows = breakdownRows(data, by).sort((a, b) => b.count - a.count);
  const before = previousCounts(data, by);
  /*
    One scale across both periods, so the dashed tick and the solid bar are
    measured by the same ruler. Without the previous period in the maximum, a
    value that fell would put its tick past the end of its own track.
  */
  const max = Math.max(
    1,
    ...rows.map((r) => r.count),
    ...(before ? [...before.values()] : []),
  );
  /*
    Scrolls rather than clips. A breakdown's row count is the data's, not the
    card's: operators are five, infringement types are five, fleet event
    types are ten and districts are thirteen. The last of those does not fit
    in two rows at any width, and the card was quietly cutting it off mid-row
    with nothing to say it had -- a chart that under-reports its own data.
  */
  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <ul className="min-h-0 flex-1 space-y-2.5 overflow-y-auto">
        {rows.map((r) => {
          const was = before?.get(r.value);
          return (
            <li key={r.value} className="space-y-1">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span
                    aria-hidden
                    className="size-2 shrink-0 rounded-full"
                    style={{ background: r.color }}
                  />
                  <span className="truncate">{r.label}</span>
                </span>
                <span className="flex items-center gap-1.5 tabular-nums">
                  {r.count.toLocaleString("en")}
                  {before ? (
                    <RowDelta now={r.count} before={was} />
                  ) : (
                    <span className="text-muted-foreground">
                      {formatPercent(r.share * 100)}
                    </span>
                  )}
                </span>
              </div>
              <div className="bg-muted relative h-1.5 rounded-full" aria-hidden>
                <div
                  className="h-full rounded-full transition-[width] duration-500"
                  style={{
                    width: `${(r.count / max) * 100}%`,
                    background: r.color,
                  }}
                />
                {/* Where the previous period reached, on the same track.
                    Rows keep THIS period's order, so a value that slipped
                    past another is visible as a crossing rather than as the
                    whole list reshuffling. */}
                {was ? (
                  <span
                    className="absolute inset-y-[-2px] w-0 border-l-2 border-dashed"
                    style={{
                      left: `${(was / max) * 100}%`,
                      borderColor: r.color,
                      opacity: 0.55,
                    }}
                  />
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
      {before ? (
        <div className="shrink-0">
          <CompareFootnote data={data} />
        </div>
      ) : null}
    </div>
  );
}

/**
 * What the dashed tick and the "was" figures refer to, under the chart.
 *
 * Under, because the top of a widget card already carries its title and its
 * menu; a legend above the plot makes the data the third thing on the card.
 */
function CompareFootnote({ data }: { data: ReportData }) {
  return (
    <p className="text-muted-foreground/70 flex flex-wrap items-center gap-x-2 text-[10px]">
      <span className="inline-flex items-center gap-1">
        <span
          aria-hidden
          className="border-muted-foreground/70 inline-block h-0 w-3 border-t border-dashed"
        />
        previous period
      </span>
      <span className="opacity-70">
        {data.previous ? spanLabel(data.previous.days) : ""}
      </span>
    </p>
  );
}

function DonutBody({
  data,
  by,
  preview,
}: {
  data: ReportData;
  by: Breakdown;
  preview?: boolean;
}) {
  const rows = React.useMemo(
    () => breakdownRows(data, by).filter((r) => r.count > 0),
    [data, by],
  );
  const before = previousCounts(data, by);
  const config: ChartConfig = Object.fromEntries(
    rows.map((r) => [r.key, { label: r.label, color: r.color }]),
  );
  const total = rows.reduce((s, r) => s + r.count, 0);
  return (
    <div
      className={cn(
        "flex min-h-0 w-full flex-col",
        preview ? "h-full min-h-36" : "h-full min-h-28",
      )}
    >
      <div className="relative min-h-0 w-full flex-1">
        {/* The whole in the middle; the parts are in the legend below. Drawn
            over the chart rather than in it, so it stays centred in the ring
            whatever size the card is. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
        >
          <span className="text-lg leading-none font-semibold tabular-nums">
            {compact.format(total)}
          </span>
          <span className="text-muted-foreground mt-1 text-[10px]">
            {data.dataset.noun}
          </span>
        </div>
        <ChartContainer config={config} className="aspect-auto size-full">
          <PieChart>
            <ChartTooltip
              content={<ChartTooltipContent nameKey="key" hideLabel />}
            />
            <Pie
              data={rows}
              dataKey="count"
              nameKey="key"
              innerRadius="62%"
              outerRadius="88%"
              paddingAngle={2}
              cornerRadius={4}
              strokeWidth={0}
              isAnimationActive={!preview}
            >
              {rows.map((r) => (
                <Cell key={r.key} fill={`var(--color-${r.key})`} />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>
      </div>
      {/*
        Comparing turns the legend from a wrapped row into a list.

        The ring stays a donut and keeps drawing this period: composition is
        what the chart is for. What a donut genuinely cannot draw is the
        previous composition -- a second ring makes every slice shorter for
        the same share, so everything reads as a loss -- so the comparison is
        carried here as a figure and a signed change per slice. That needs a
        row per category, which a centred wrapping row cannot give.
      */}
      {!preview ? (
        before ? (
          <ul className="shrink-0 space-y-1 pt-1.5 text-xs">
            {rows.map((r) => (
              <li
                key={r.key}
                className="flex items-center justify-between gap-2"
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <span
                    aria-hidden
                    className="size-2.5 shrink-0 rounded-[3px]"
                    style={{ background: r.color }}
                  />
                  <span className="truncate">{r.label}</span>
                </span>
                {/*
                  The count, not the share, once there is a delta beside it.
                  "8% +6.6%" is two percentages that mean different things --
                  a share of this period and a change in a count -- and they
                  are read as one. The ring already draws the shares; the
                  legend carries the figure the delta is a delta of.
                */}
                <span className="flex items-center gap-1.5 tabular-nums">
                  {r.count.toLocaleString("en")}
                  <RowDelta
                    now={r.count}
                    before={before.get(r.value)}
                  />
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="flex shrink-0 flex-wrap justify-center gap-x-4 gap-y-1 pt-1.5 text-xs">
            {rows.map((r) => (
              <li
                key={r.key}
                className="text-muted-foreground flex items-center gap-1.5"
              >
                <span
                  aria-hidden
                  className="size-2.5 rounded-[3px]"
                  style={{ background: r.color }}
                />
                {r.label}
                <span className="text-foreground font-medium tabular-nums">
                  {total ? Math.round((r.count / total) * 100) : 0}%
                </span>
              </li>
            ))}
          </ul>
        )
      ) : null}
    </div>
  );
}

const HOUR_LABELS = Array.from(
  { length: 24 },
  (_, h) => `${String(h).padStart(2, "0")}:00`,
);

/* ---------------------------------------------------------------- sankey -- */

const DIFF_UP = "#01665e";
const DIFF_DOWN = "#8c510a";

/**
 * The per-card view switch, as quiet as a segmented control gets.
 *
 * Two cards out of nine carry one, and only while comparing -- it is the
 * exception, so it should not be the loudest thing on the card. Full width
 * and a filled track made it read as the card's primary control, above the
 * chart it only changes the view of.
 *
 * Shrunk to its labels and right-aligned, with no track of its own: the
 * selected segment's own surface is the only mark, which over a card reads
 * as a raised tab rather than a toolbar. The component keeps its radio
 * semantics, its roving focus and its focus ring; only the chrome goes.
 */
const VIEW_SWITCH =
  "w-auto shrink-0 gap-0.5 bg-transparent p-0 [&>label]:px-2.5 [&>label]:whitespace-nowrap";

/**
 * How many origin-destination pairs a flow chart will draw before it is mush.
 *
 * Eight, and the binding constraint is labels rather than ribbons. Eight
 * pairs can name up to eight places down one side, each label two lines
 * tall, and the nodes are spaced by volume rather than evenly -- so the
 * small ones at the bottom land on top of each other long before the
 * ribbons themselves become unreadable.
 */
const FLOW_LIMIT = 8;

type Flow = {
  source: string;
  target: string;
  now: number;
  before: number | null;
};

/**
 * The busiest origin-destination pairs, and what each did since last period.
 *
 * Trips carry both ends of their route, so the pairs are real rather than
 * modelled. They are capped: a dozen districts is up to 144 pairs, and a
 * sankey with 144 ribbons is a texture. The cap is taken on THIS period's
 * volume, so the chart answers "where do most trips go, and what changed
 * there" rather than quietly re-picking its own subject each time the
 * comparison moves.
 */
function flowsFor(data: ReportData, limit = FLOW_LIMIT): Flow[] {
  const count = (events: AnyEvent[]) => {
    const pairs = new Map<string, number>();
    for (const e of events) {
      if (!("origin" in e) || !e.origin || !e.destination) continue;
      /*
        A trip that began and ended beyond the drawn districts is dropped.
        Half the sample starts or ends outside them, so this pair is by far
        the biggest, and as a ribbon it is a slab joining "elsewhere" to
        "elsewhere" that crowds out every flow that names two places. The
        ones with a district at either end stay: a trip arriving into Baixa
        from beyond the map is a real movement into Baixa.
      */
      if (e.origin === OUTSIDE && e.destination === OUTSIDE) continue;
      const key = `${e.origin}\u0000${e.destination}`;
      pairs.set(key, (pairs.get(key) ?? 0) + 1);
    }
    return pairs;
  };

  const now = count(data.events);
  const before = data.previous ? count(data.previous.events) : null;

  return [...now.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key, value]) => {
      const [source = "", target = ""] = key.split("\u0000");
      return {
        source,
        target,
        now: value,
        before: before ? (before.get(key) ?? 0) : null,
      };
    });
}

function SankeyBody({ data, preview }: { data: ReportData; preview?: boolean }) {
  const [view, setView] = React.useState<"change" | "list">("change");
  const flows = React.useMemo(() => flowsFor(data), [data]);
  const comparing = data.previous !== null;

  if (flows.length === 0)
    return (
      <p className="text-muted-foreground py-10 text-center text-sm">
        No {data.dataset.noun} between districts.
      </p>
    );

  /*
    Origins and destinations are the same twelve districts, so a node id has
    to say which side it is on -- otherwise Baixa-to-Baixa is a loop into
    itself and the layout collapses.
  */
  const nodes = [
    ...new Map(
      flows.flatMap((f) => [
        [`o:${f.source}`, { id: `o:${f.source}`, label: f.source }],
        [`d:${f.target}`, { id: `d:${f.target}`, label: f.target }],
      ]) as [string, { id: string; label: string }][],
    ).values(),
  ];

  const biggestChange = Math.max(
    1,
    ...flows.map((f) => Math.abs(f.now - (f.before ?? f.now))),
  );

  const byPair = new Map(
    flows.map((f) => [`${f.source}\u0000${f.target}`, f]),
  );

  const showList = view === "list" && comparing;

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      {comparing && !preview ? (
        <div className="flex shrink-0 justify-end">
          <SegmentedControl
            value={view}
            onValueChange={(v) => setView(v as "change" | "list")}
            size="sm"
            className={VIEW_SWITCH}
            items={[
              { value: "change", label: "Change" },
              { value: "list", label: "Flow list" },
            ]}
          />
        </div>
      ) : null}

      {showList ? (
        <ul className="min-h-0 flex-1 space-y-1.5 overflow-y-auto text-xs">
          {[...flows]
            .sort(
              (a, b) =>
                Math.abs(b.now - (b.before ?? b.now)) -
                Math.abs(a.now - (a.before ?? a.now)),
            )
            .map((f) => (
              <li
                key={`${f.source}-${f.target}`}
                className="flex items-center justify-between gap-2"
              >
                <span className="min-w-0 truncate">
                  {f.source} <span className="opacity-60">→</span> {f.target}
                </span>
                <span className="flex items-center gap-1.5 tabular-nums">
                  {f.now.toLocaleString("en")}
                  <RowDelta
                    now={f.now}
                    before={f.before ?? undefined}
                  />
                </span>
              </li>
            ))}
        </ul>
      ) : (
        <div className="min-h-0 flex-1">
          <SankeyFlow
            className="size-full"
            nodes={nodes}
            /*
              Every node drawn, none folded into "Other". The chart folds
              past its palette by default, which is right when colour is
              identity and wrong here: a folded ribbon is several pairs at
              once, so it has no single change to colour by, and it came out
              wearing an identity hue in the middle of a diverging scale.
              The pair cap above already does the thinning.
            */
            maxNodes={nodes.length}
            links={flows.map((f) => ({
              source: `o:${f.source}`,
              target: `d:${f.target}`,
              value: f.now,
            }))}
            /*
              While comparing, a ribbon's hue is its DIRECTION of travel, not
              which district it left -- the heatmap's rule applied to
              ribbons. Thickness still carries the volume, so the two
              encodings do not compete.
            */
            linkColor={
              comparing
                ? ({ source, target }) => {
                    const f = byPair.get(
                      `${source.replace(/^o:/, "")}\u0000${target.replace(/^d:/, "")}`,
                    );
                    if (!f || f.before === null) return undefined;
                    const d = f.now - f.before;
                    const mix = Math.min(
                      100,
                      Math.round((Math.abs(d) / biggestChange) * 100),
                    );
                    return `color-mix(in oklab, ${d >= 0 ? DIFF_UP : DIFF_DOWN} ${mix}%, var(--card))`;
                  }
                : undefined
            }
          />
        </div>
      )}

      {comparing && !showList ? (
        <p className="text-muted-foreground/70 flex shrink-0 flex-wrap items-center gap-x-2 text-[10px]">
          <span className="tabular-nums">−{biggestChange}</span>
          <span
            aria-hidden
            className="h-1.5 w-14 rounded-full"
            style={{
              background: `linear-gradient(to right, ${DIFF_DOWN}, var(--card), ${DIFF_UP})`,
            }}
          />
          <span className="tabular-nums">
            +{biggestChange} {data.dataset.noun}
          </span>
          <span className="opacity-70">— thickness is still the volume</span>
        </p>
      ) : null}
    </div>
  );
}

function HourScale() {
  return (
    <div className="text-muted-foreground flex justify-between pl-16 text-[10px] tabular-nums">
      <span>00:00</span>
      <span>12:00</span>
      <span>23:00</span>
    </div>
  );
}

/**
 * The grid, comparing or not.
 *
 * Colour here already means the metric, so there is no faded second series to
 * add and two ramps would be two rulers. That leaves two honest views, and
 * Change is the default because it answers the question people open a
 * comparison to ask -- what moved -- without a second grid to hold in mind.
 *
 * Levels keeps both grids on ONE maximum, taken across both periods. Scaling
 * each to its own, which is what `weekHourGrid` does and what this widget did
 * before, means the same shade is a different number in each grid.
 */
function MatrixBody({ data }: { data: ReportData }) {
  const [view, setView] = React.useState<"change" | "levels">("change");
  const previous = data.previous;

  const grids = React.useMemo(() => {
    const now = weekHourCounts(data.events);
    if (!previous) return { now, before: null, max: 0, diff: null, peak: 0 };
    const before = weekHourCounts(previous.events);
    const max = Math.max(1, ...now.flat(), ...before.flat());
    const diff = now.map((row, d) =>
      row.map((v, h) => v - (before[d]?.[h] ?? 0)),
    );
    const peak = Math.max(1, ...diff.flat().map(Math.abs));
    return { now, before, max, diff, peak };
  }, [data.events, previous]);

  if (!previous || !grids.diff || !grids.before) {
    return (
      <div className="flex h-full min-h-0 flex-col gap-2">
        <div className="min-h-0 flex-1 overflow-y-auto">
          <ActivityHeatmap
            fill
            rows={WEEKDAY_LABELS}
            columns={HOUR_LABELS}
            values={weekHourGrid(data.events)}
            counts={grids.now}
            countUnit={data.dataset.noun}
          />
        </div>
        <div className="shrink-0">
          <HourScale />
        </div>
      </div>
    );
  }

  const changing = view === "change";

  /*
    The grids scroll; the control, the hour scale and the legend do not.

    Change is one grid, and it grows to fill whatever height the card has:
    a heatmap has no natural size, so drawing seven 14px rows in a card the
    reader stretched just leaves the rest of the card empty. Levels is two
    grids plus a caption each, which will not fit twice over -- it is the
    optional view, so it is the one that gives way and scrolls. Pinning the
    scale and the legend matters more than it looks: they are what say which
    number a shade is, and a reader who has scrolled away from them is
    reading a picture.
  */
  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div className="flex shrink-0 justify-end">
        <SegmentedControl
          value={view}
          onValueChange={(v) => setView(v as "change" | "levels")}
          size="sm"
          className={VIEW_SWITCH}
          items={[
            { value: "change", label: "Change" },
            { value: "levels", label: "Levels" },
          ]}
        />
      </div>

      {changing ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <ActivityHeatmap
            fill
            rows={WEEKDAY_LABELS}
            columns={HOUR_LABELS}
            ramp="diverging"
            values={grids.diff.map((row) => row.map((v) => v / grids.peak))}
            counts={grids.diff}
            formatCount={(n) => `${n > 0 ? "+" : ""}${n.toLocaleString("en")}`}
            countUnit={data.dataset.noun}
          />
        </div>
      ) : (
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">
          {(
            [
              ["Previous period", grids.before],
              ["This period", grids.now],
            ] as const
          ).map(([label, grid]) => (
            <div key={label} className="space-y-1">
              <p className="text-muted-foreground text-[10px]">{label}</p>
              <ActivityHeatmap
                rows={WEEKDAY_LABELS}
                columns={HOUR_LABELS}
                values={grid.map((row) => row.map((v) => v / grids.max))}
                counts={grid}
                countUnit={data.dataset.noun}
              />
            </div>
          ))}
        </div>
      )}

      <div className="shrink-0">
        <HourScale />
      </div>

      {/* Legend under the chart: the top of the card already carries the
          title, the widget menu and now this view's switch. */}
      <div className="text-muted-foreground/70 flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1 text-[10px]">
        {changing ? (
          <>
            <span className="tabular-nums">
              −{grids.peak.toLocaleString("en")}
            </span>
            <span aria-hidden className="h-1.5 w-16 rounded-full" style={{
              background:
                "linear-gradient(to right, #8c510a, var(--card), #01665e)",
            }} />
            <span className="tabular-nums">
              +{grids.peak.toLocaleString("en")} {data.dataset.noun}
            </span>
            <span className="opacity-70">— no change is the card itself</span>
          </>
        ) : (
          <>
            <span className="tabular-nums">0</span>
            <span aria-hidden className="flex h-1.5 w-16 overflow-hidden rounded-full">
              {Array.from({ length: 11 }, (_, i) => (
                <span
                  key={i}
                  className="flex-1"
                  style={{ background: `var(--map-ramp-${i * 10})` }}
                />
              ))}
            </span>
            <span className="tabular-nums">
              {grids.max.toLocaleString("en")} {data.dataset.noun}
            </span>
            <span className="opacity-70">— one scale, both periods</span>
          </>
        )}
      </div>
    </div>
  );
}

function WidgetBody({
  widget,
  data,
  preview,
}: {
  widget: WidgetSpec;
  data: ReportData;
  preview?: boolean;
}) {
  // Text draws itself, editable, in TextWidget.
  if (widget.kind === "text") return null;
  if (data.status === "loading")
    return (
      <Skeleton
        className={cn(
          preview ? "h-full min-h-36" : "h-full min-h-28",
          "w-full",
        )}
      />
    );
  if (data.status === "error") {
    return (
      <p className="text-muted-foreground py-10 text-center text-sm">
        No data to show.
      </p>
    );
  }
  if (data.events.length === 0) {
    return (
      <p className="text-muted-foreground py-10 text-center text-sm">
        No {data.dataset.noun} match these filters.
      </p>
    );
  }
  switch (widget.kind) {
    case "series":
      return <SeriesBody widget={widget} data={data} preview={preview} />;
    case "summary":
      return (
        <WidgetTable
          columns={SUMMARY_COLUMNS}
          // A preview shows its last three days, which fit without a pager.
          rows={preview ? summaryRows(data).slice(-3) : summaryRows(data)}
        />
      );
    case "kpi":
      return <KpiBody widget={widget} data={data} preview={preview} />;
    case "barlist":
      return <BarlistBody data={data} by={widget.by ?? "operator"} />;
    case "donut":
      return (
        <DonutBody data={data} by={widget.by ?? "vehicle"} preview={preview} />
      );
    case "matrix":
      return <MatrixBody data={data} />;
    case "sankey":
      return <SankeyBody data={data} preview={preview} />;
  }
}

type Csv = {
  rows: Record<string, unknown>[];
  columns: { id: string; label: string }[];
};

/** What "Export to CSV" writes: the numbers the widget draws, under its filters. */
function widgetCsv(widget: WidgetSpec, data: ReportData): Csv | null {
  switch (widget.kind) {
    case "series": {
      const { rows, names } = seriesRows(widget, data);
      return {
        rows,
        columns: [
          { id: "day", label: "date" },
          ...names.map((n, i) => ({ id: `v${i}`, label: n })),
        ],
      };
    }
    case "summary":
      return {
        rows: summaryRows(data),
        columns: SUMMARY_COLUMNS.map(({ id, label }) => ({ id, label })),
      };
    case "kpi":
      return {
        rows: [
          {
            metric: METRICS[widget.metric].label,
            value: measureEvents(data.events, widget.metric),
          },
        ],
        columns: [
          { id: "metric", label: "metric" },
          { id: "value", label: "value" },
        ],
      };
    case "barlist":
    case "donut": {
      const by =
        widget.by ?? (widget.kind === "barlist" ? "operator" : "vehicle");
      const field = data.dataset.fields.find((f) => f.key === by);
      return {
        rows: breakdownRows(data, by),
        columns: [
          { id: "value", label: field?.label.toLowerCase() ?? by },
          { id: "count", label: data.dataset.noun },
        ],
      };
    }
    case "matrix": {
      const grid = WEEKDAY_LABELS.map(() => HOUR_LABELS.map(() => 0));
      for (const t of data.events)
        if (t.weekday >= 0) grid[t.weekday]![t.hour]!++;
      return {
        rows: grid.map((row, d) => ({
          weekday: WEEKDAY_LABELS[d],
          ...Object.fromEntries(row.map((v, h) => [HOUR_LABELS[h], v])),
        })),
        columns: [
          { id: "weekday", label: "weekday" },
          ...HOUR_LABELS.map((h) => ({ id: h, label: h })),
        ],
      };
    }
    case "sankey":
      return {
        rows: flowsFor(data).map((f) => ({
          origin: f.source,
          destination: f.target,
          count: f.now,
          previous: f.before ?? "",
        })),
        columns: [
          { id: "origin", label: "origin district" },
          { id: "destination", label: "destination district" },
          { id: "count", label: data.dataset.noun },
          { id: "previous", label: `previous ${data.dataset.noun}` },
        ],
      };
    case "text":
      return null;
  }
}

/**
 * Draws the widget's chart to a PNG. Every painted property is copied inline
 * from the live chart first: the SVG is drawn through an <img>, which cannot see
 * the page's stylesheet, so a fill of `var(--color-s0)` would come out black.
 */
async function chartToPng(
  root: HTMLElement,
  filename: string,
): Promise<boolean> {
  const svg = root.querySelector<SVGSVGElement>("svg.recharts-surface");
  if (!svg) return false;
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const from = svg.querySelectorAll<SVGElement>("*");
  const to = clone.querySelectorAll<SVGElement>("*");
  const props = [
    "fill",
    "fill-opacity",
    "stroke",
    "stroke-width",
    "stroke-dasharray",
    "stroke-opacity",
    "opacity",
    "font-size",
    "font-family",
    "font-weight",
  ];
  from.forEach((el, i) => {
    const cs = getComputedStyle(el);
    for (const p of props) to[i]?.style.setProperty(p, cs.getPropertyValue(p));
  });
  const { width, height } = svg.getBoundingClientRect();
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));
  const url = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(clone)], {
      type: "image/svg+xml",
    }),
  );
  try {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = url;
    });
    const scale = 2;
    const canvas = document.createElement("canvas");
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) return false;
    ctx.fillStyle = getComputedStyle(root).backgroundColor || "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) =>
      canvas.toBlob(r, "image/png"),
    );
    if (!blob) return false;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${filename}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 0);
    return true;
  } catch {
    return false;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "chart";

/* -------------------------------------------------------------------------- */
/* Widget card                                                                 */
/* -------------------------------------------------------------------------- */

function SingleToggle<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: React.ReactNode; name: string }>;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground text-sm">{label}</span>
      <ToggleGroup
        variant="outline"
        size="sm"
        spacing={0}
        aria-label={label}
        value={[value]}
        onValueChange={(v: string[]) => {
          // A single choice: clicking the pressed item must not leave none.
          if (v[0]) onChange(v[0] as T);
        }}
      >
        {options.map((o) => (
          <ToggleGroupItem
            key={o.value}
            value={o.value}
            aria-label={o.name}
            title={o.name}
          >
            {o.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}

const STYLE_OPTIONS: Array<{
  value: SeriesStyle;
  label: React.ReactNode;
  name: string;
}> = [
  { value: "line", label: <ChartLine />, name: "Line" },
  { value: "table", label: <Table2 />, name: "Table" },
  { value: "bar", label: <ChartColumn />, name: "Bar" },
];

type ChartWidget = Exclude<Widget, { kind: "text" }>;

/** The product's "Edit": how a chart is drawn, not what it is built from. Size is on the canvas. */
function WidgetSettings({
  widget,
  onChange,
}: {
  widget: ChartWidget;
  onChange: (w: ChartWidget) => void;
}) {
  return (
    <div className="space-y-3">
      <Field>
        <FieldLabel htmlFor={`${widget.id}-title`}>Title</FieldLabel>
        <Input
          id={`${widget.id}-title`}
          value={widget.title}
          onChange={(e) => onChange({ ...widget, title: e.target.value })}
        />
      </Field>
      {widget.kind === "series" ? (
        <>
          <SingleToggle
            label="Style"
            value={widget.style}
            onChange={(style) => onChange({ ...widget, style })}
            options={STYLE_OPTIONS}
          />
          <SingleToggle
            label="Display"
            value={widget.display}
            onChange={(display) => onChange({ ...widget, display })}
            options={[
              { value: "value", label: "#", name: "Values" },
              { value: "percent", label: "%", name: "Share" },
              { value: "both", label: "#%", name: "Values and share" },
            ]}
          />
          {!METRICS[widget.metric].count ? (
            <p className="text-muted-foreground text-xs">
              A share of an average means nothing, so this chart always shows
              values.
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

/**
 * Everything a chart is filtered by, for its list: the date leads, when there
 * is one; then the comparison, the overall filters, the dataset's own.
 */
function filterRows(filters: Filters, dataset: DatasetId) {
  const range = rangeOf(filters);
  const prev = previousPeriod({ from: range.from, to: range.to });
  return [
    ...(filters.period
      ? [{ id: "date", label: "Date", value: PERIODS[filters.period].label }]
      : []),
    ...(comparing(filters)
      ? [
          {
            id: "compare",
            label: "Compared with",
            value: rangeLabel(prev.from, prev.to),
          },
        ]
      : []),
    ...appliedFilters(filters, dataset),
  ];
}

/**
 * The list of a chart's filters, opened from `children`: a popover on a
 * desktop, and on a phone a bottom tray, since a popover is cramped there, and
 * a tray is where a thumb expects detail to come from, and swipes away.
 */
function FilterDetails({
  filters,
  dataset,
  chart,
  label,
  className,
  title,
  children,
}: {
  filters: Filters;
  dataset: DatasetId;
  /** The chart's name, so the tray says whose filters these are. */
  chart: string;
  /** The trigger's accessible name. */
  label: string;
  className: { mobile: string; desktop: string };
  title?: string;
  children: React.ReactNode;
}) {
  const isMobile = useIsMobile();
  const rows = filterRows(filters, dataset);

  if (isMobile)
    return (
      <Drawer showSwipeHandle>
        <DrawerTrigger
          render={
            <button
              type="button"
              aria-label={label}
              className={className.mobile}
            />
          }
        >
          {children}
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader className="flex-row items-center justify-between gap-2 border-b pb-3 text-left">
            <DrawerTitle className="text-base font-semibold">
              Filters on this chart
            </DrawerTitle>
            <DrawerDescription className="sr-only">
              {chart}, from {DATASETS[dataset].label}
            </DrawerDescription>
            <DrawerClose
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Close"
                  className="-mr-1.5"
                />
              }
            >
              <X />
            </DrawerClose>
          </DrawerHeader>
          <dl className="divide-y overflow-y-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {rows.map((r) => (
              <div key={r.id} className="space-y-1 py-3.5">
                <dt className="text-muted-foreground text-sm">{r.label}</dt>
                <dd className="text-base">{r.value}</dd>
              </div>
            ))}
          </dl>
        </DrawerContent>
      </Drawer>
    );

  return (
    <Popover>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={label}
            title={title}
            className={className.desktop}
          />
        }
      >
        {children}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 gap-2 p-3">
        <p className="text-sm font-medium">Filters on this chart</p>
        <dl className="space-y-1.5 text-xs">
          {rows.map((r) => (
            <div key={r.id} className="flex justify-between gap-3">
              <dt className="text-muted-foreground shrink-0">{r.label}</dt>
              <dd className="min-w-0 text-right font-medium">{r.value}</dd>
            </div>
          ))}
        </dl>
      </PopoverContent>
    </Popover>
  );
}

/**
 * Which filters a chart is under, from its header: a count, and the list on
 * click. Nothing at all when only the date applies: the bar already says it,
 * and a "0" on every card is noise. On a phone the count sits at the row's
 * right edge, with a thumb-sized target.
 */
function CardFilters({
  filters,
  dataset,
  chart,
}: {
  filters: Filters;
  dataset: DatasetId;
  chart: string;
}) {
  // Before the early return: hooks run on every render.
  const isMobile = useIsMobile();
  const applied = appliedFilters(filters, dataset);
  if (applied.length === 0) return null;
  return (
    <FilterDetails
      filters={filters}
      dataset={dataset}
      chart={chart}
      label={`${applied.length} ${applied.length === 1 ? "filter" : "filters"} on this chart`}
      title="Filters on this chart"
      className={{
        mobile:
          "text-muted-foreground active:text-foreground focus-visible:ring-ring -mr-1.5 inline-flex min-h-8 min-w-8 shrink-0 items-center justify-center gap-1 rounded-md px-1.5 text-xs focus-visible:ring-2 focus-visible:outline-none",
        desktop:
          "text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex shrink-0 items-center gap-1 rounded-sm text-xs focus-visible:ring-2 focus-visible:outline-none",
      }}
    >
      {/* Icon and count only: a small card has no room for the word. */}
      {isMobile ? (
        <Filter className="size-4" aria-hidden />
      ) : (
        <ListFilter className="size-3.5" aria-hidden />
      )}
      <span className="tabular-nums">{applied.length}</span>
    </FilterDetails>
  );
}

/** A label for one of a chart's own filters: its field, first value, and how many more. */
type FilterLabel = {
  id: string;
  field: string;
  value: string;
  more: number;
  /** Every value, for a tooltip and a screen reader. */
  full: string;
};

function chartFilterLabels(filters: Filters, dataset: DatasetId) {
  return DATASETS[dataset].fields.flatMap((field): FilterLabel[] => {
    const values = filters.datasets[dataset]?.[field.key];
    if (!values?.length) return [];
    const names = values.map((v) => valueLabel(field.key, v));
    return [
      {
        id: field.key,
        field: field.short ?? field.label,
        value: names[0]!,
        more: names.length - 1,
        full: `${field.label}: ${names.join(", ")}`,
      },
    ];
  });
}

const LABEL_CHIP =
  "bg-muted/60 inline-flex h-5 items-center gap-1 rounded-sm border px-1.5 text-xs whitespace-nowrap";

function FilterChip({ label }: { label: FilterLabel }) {
  return (
    <>
      <span className="sr-only">{label.full}</span>
      <span aria-hidden className="text-muted-foreground shrink-0">
        {label.field}:
      </span>
      <span aria-hidden className="min-w-0 truncate">
        {label.value}
      </span>
      {label.more ? (
        <span
          aria-hidden
          className="text-muted-foreground shrink-0 tabular-nums"
        >
          +{label.more}
        </span>
      ) : null}
    </>
  );
}

/** Space between label chips, in pixels: Tailwind's gap-1. */
const LABEL_GAP = 4;

/**
 * The filters only this chart is under, as labels under its header, read at a
 * glance rather than behind a click. Overall filters stay in the bar above,
 * since every chart shares them. One line: what does not fit folds into a
 * "+2" that opens the full list, as the count does.
 */
function CardFilterLabels({
  filters,
  dataset,
  chart,
}: {
  filters: Filters;
  dataset: DatasetId;
  chart: string;
}) {
  const labels = chartFilterLabels(filters, dataset);
  const rowRef = React.useRef<HTMLUListElement>(null);
  const measureRef = React.useRef<HTMLDivElement>(null);
  const [shown, setShown] = React.useState(labels.length);
  const signature = labels.map((l) => l.full).join("|");

  // Every chip is drawn once, out of sight, to learn its width; then as many
  // as fit are shown, leaving room for the "+N" when any are left over.
  React.useLayoutEffect(() => {
    const row = rowRef.current;
    const measure = measureRef.current;
    if (!row || !measure) return;
    const fit = () => {
      const widths = [...measure.children].map(
        (c) => (c as HTMLElement).offsetWidth,
      );
      const plus = widths.pop() ?? 0;
      const room = row.clientWidth;
      let used = 0;
      let n = 0;
      for (const [i, w] of widths.entries()) {
        const rest = i < widths.length - 1 ? LABEL_GAP + plus : 0;
        if (used + w + rest > room) break;
        used += w + LABEL_GAP;
        n++;
      }
      // The first always shows, truncated if it must be.
      setShown(Math.max(1, n));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(row);
    return () => observer.disconnect();
  }, [signature]);

  if (labels.length === 0) return null;
  const hidden = labels.length - Math.min(shown, labels.length);
  const chip = (l: FilterLabel, i: number) => (
    <li
      key={l.id}
      title={l.full}
      // Only the first may shrink, when even it does not fit whole.
      className={cn(LABEL_CHIP, i === 0 ? "min-w-0" : "shrink-0")}
    >
      <FilterChip label={l} />
    </li>
  );

  return (
    <div className="relative min-w-0">
      <div
        ref={measureRef}
        aria-hidden
        className="pointer-events-none invisible absolute top-0 left-0 flex h-0 w-max overflow-hidden [&>*]:shrink-0"
      >
        {labels.map((l) => (
          <span key={l.id} className={LABEL_CHIP}>
            <FilterChip label={l} />
          </span>
        ))}
        <span className={LABEL_CHIP}>+{labels.length}</span>
      </div>
      <ul
        ref={rowRef}
        aria-label="Filters on this chart"
        // The vertical padding keeps focus rings and the phone's larger tap
        // target clear of the clip.
        className="-my-1.5 flex w-full min-w-0 items-center gap-1 overflow-hidden py-1.5"
      >
        {labels.slice(0, labels.length - hidden).map(chip)}
        {hidden ? (
          <li className="draggable-cancel flex shrink-0">
            <FilterDetails
              filters={filters}
              dataset={dataset}
              chart={chart}
              label={`${hidden} more ${hidden === 1 ? "filter" : "filters"} on this chart`}
              className={{
                // A 32px target around the 20px chip.
                mobile: cn(
                  LABEL_CHIP,
                  "text-muted-foreground active:text-foreground focus-visible:ring-ring relative tabular-nums after:absolute after:-inset-1.5 focus-visible:ring-2 focus-visible:outline-none",
                ),
                desktop: cn(
                  LABEL_CHIP,
                  "text-muted-foreground hover:text-foreground hover:bg-muted focus-visible:ring-ring tabular-nums focus-visible:ring-2 focus-visible:outline-none",
                ),
              }}
            >
              +{hidden}
            </FilterDetails>
          </li>
        ) : null}
      </ul>
    </div>
  );
}

function WidgetCard({
  widget,
  data,
  filters,
  filterDisplay = "count",
  onChange,
  onDelete,
}: {
  widget: ChartWidget;
  data: ReportData;
  filters: Filters;
  filterDisplay?: FilterDisplay;
  onChange: (w: ChartWidget) => void;
  onDelete: () => void;
}) {
  const [editing, setEditing] = React.useState(false);
  const [confirming, setConfirming] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);
  const [exportFailed, setExportFailed] = React.useState(false);
  const menuRef = React.useRef<HTMLButtonElement>(null);
  const bodyRef = React.useRef<HTMLDivElement>(null);
  const Icon = TYPE_ICON[typeOf(widget)];
  const name = nameOf(widget);
  const loading = refreshing || data.status === "loading";
  const hasChart =
    (widget.kind === "series" && widget.style !== "table") ||
    widget.kind === "donut";

  React.useEffect(() => {
    if (!refreshing) return;
    const t = setTimeout(() => setRefreshing(false), 600);
    return () => clearTimeout(t);
  }, [refreshing]);

  return (
    <section
      aria-label={name}
      data-slot="report-widget"
      className="bg-card text-card-foreground relative flex h-full min-w-0 flex-col overflow-hidden rounded-xl border"
    >
      {/* The product's loading line: a thin bar along the card's top edge. */}
      {loading ? (
        <div
          role="progressbar"
          aria-label={`Loading ${name}`}
          data-slot="report-loading"
          className="absolute inset-x-0 top-0 h-0.5 overflow-hidden"
        >
          <div className="bg-primary h-full w-1/3 animate-[report-load_1s_ease-in-out_infinite]" />
        </div>
      ) : null}
      {/* A grid, so the dataset row runs under the menu to the card's edge:
          on a phone the filter count sits there, as in the product. */}
      <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-2 gap-y-1 px-3 pt-3">
        {/* Renamed in place, as the report's own title is. A role rather
              than an <h3>, which may not hold the edit's block elements. */}
        <div
          role="heading"
          aria-level={3}
          // gap-0.5 plus the title's own padding puts its text where the
          // plain title's was, 8px past the icon.
          className="flex min-w-0 items-center gap-0.5 text-sm font-medium"
        >
          <Icon className="text-muted-foreground size-4 shrink-0" aria-hidden />
          <InlineEdit
            variant="title"
            label="chart title"
            value={widget.title}
            placeholder="Untitled chart"
            onValueChange={(next) => {
              if (next) onChange({ ...widget, title: next });
            }}
            // Not pulled left into the icon's gap, and clear of the drag
            // grip: a click here renames, it never starts a drag.
            className="draggable-cancel ml-0 min-w-0"
          />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                ref={menuRef}
                variant="ghost"
                size="icon-xs"
                aria-label={`Options for ${name}`}
              >
                <MoreHorizontal />
              </Button>
            }
          />
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem onClick={() => setEditing(true)}>
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setRefreshing(true)}>
              Refresh
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={data.status !== "ready"}
              onClick={() => {
                const csv = widgetCsv(widget, data);
                if (csv)
                  downloadFile(
                    toCsv(csv.rows, csv.columns),
                    `${slug(name)}.csv`,
                    "text/csv;charset=utf-8",
                  );
              }}
            >
              Export to CSV
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!hasChart || data.status !== "ready"}
              onClick={async () => {
                if (bodyRef.current)
                  setExportFailed(
                    !(await chartToPng(bodyRef.current, slug(name))),
                  );
              }}
            >
              Export as PNG
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => setConfirming(true)}
            >
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {/* On a phone the filter count moves to the row's right edge, as
              the tray's trigger; on a desktop it follows the dataset. */}
        <div className="text-muted-foreground col-span-2 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 text-xs max-md:justify-between">
          <span className="flex min-w-0 items-center gap-1.5">
            <Database className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{data.dataset.label}</span>
          </span>
          {/*
            The period, on the card rather than only in the filter bar.

            A card is read on its own more often than the board is read as a
            whole -- exported as a PNG, scrolled to past the bar, pasted into
            a deck -- and until now none of them said what fortnight they
            covered. The comparison range follows it wearing the same dashed
            mark the charts below use, so the two periods are told apart the
            same way everywhere on the card. It wraps to its own line before
            it squeezes the dataset name.
          */}
          {data.days.length ? (
            <span className="flex min-w-0 shrink-0 items-center gap-1.5">
              <CalendarRange className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">{spanLabel(data.days)}</span>
              {data.previous ? (
                <span className="text-muted-foreground/70 inline-flex shrink-0 items-center gap-1">
                  <span
                    aria-hidden
                    className="border-muted-foreground/70 inline-block h-0 w-2.5 border-t border-dashed"
                  />
                  vs {spanLabel(data.previous.days)}
                </span>
              ) : null}
            </span>
          ) : null}
          {filterDisplay === "count" ? (
            <span className="draggable-cancel empty:hidden">
              <CardFilters
                filters={filters}
                dataset={data.dataset.id}
                chart={name}
              />
            </span>
          ) : null}
        </div>
        {filterDisplay === "labels" ? (
          <div className="col-span-2 min-w-0 empty:hidden">
            <CardFilterLabels
              filters={filters}
              dataset={data.dataset.id}
              chart={name}
            />
          </div>
        ) : null}
      </div>

      {/* Anchored to the options button, since the menu that opened it has closed. */}
      <Popover open={editing} onOpenChange={setEditing}>
        <PopoverContent anchor={menuRef} align="end" className="w-80">
          <p className="text-sm font-medium">Settings</p>
          <WidgetSettings widget={widget} onChange={onChange} />
        </PopoverContent>
      </Popover>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Delete “${name}”?`}
        description="It comes off this dashboard. The chart stays in the library."
        confirmLabel="Delete"
        destructive
        onConfirm={onDelete}
      />

      <div
        ref={bodyRef}
        className="bg-card flex min-h-0 flex-1 flex-col overflow-auto p-3"
      >
        {exportFailed ? (
          <p role="alert" className="text-destructive-ink mb-2 text-xs">
            Couldn&apos;t draw this chart as an image.
          </p>
        ) : null}
        <WidgetBody widget={widget} data={data} />
      </div>
    </section>
  );
}

type TextWidgetT = Extract<Widget, { kind: "text" }>;

/**
 * A heading and a note, written in place as in the product: no frame until it
 * is pointed at or focused, a formatting bar over any selection, and a switch
 * to the Markdown underneath.
 */
function TextWidget({
  widget,
  autoSelect,
  onChange,
  onDelete,
}: {
  widget: TextWidgetT;
  /** Just placed: focus it and select the heading, so typing replaces it. */
  autoSelect: boolean;
  onChange: (w: TextWidgetT) => void;
  onDelete: () => void;
}) {
  const [mode, setMode] = React.useState<"rich" | "markdown">("rich");
  const editorRef = React.useRef<MarkdownEditorHandle>(null);
  const name = nameOf(widget);

  React.useEffect(() => {
    if (!autoSelect) return;
    // The editor mounts a frame or two after the widget does.
    let tries = 0;
    let raf = 0;
    const attempt = () => {
      if (editorRef.current?.selectFirstBlock() || ++tries > 30) return;
      raf = requestAnimationFrame(attempt);
    };
    attempt();
    return () => cancelAnimationFrame(raf);
  }, [autoSelect]);

  return (
    <section
      aria-label={name}
      data-slot="report-text"
      className="group/text hover:border-border focus-within:border-border bg-background relative h-full min-w-0 overflow-auto rounded-xl border border-transparent px-3 py-2 transition-colors"
    >
      <div className="bg-background/90 absolute top-1.5 right-1.5 z-10 flex items-center gap-0.5 rounded-md opacity-0 transition-opacity group-hover/text:opacity-100 group-focus-within/text:opacity-100 focus-within:opacity-100">
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={
            mode === "rich" ? "Edit Markdown" : "Edit as formatted text"
          }
          title={mode === "rich" ? "Edit Markdown" : "Edit as formatted text"}
          onClick={() => setMode((m) => (m === "rich" ? "markdown" : "rich"))}
        >
          {mode === "rich" ? <Code2 /> : <Type />}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={`Options for ${name}`}
              >
                <MoreHorizontal />
              </Button>
            }
          />
          <DropdownMenuContent align="end" className="w-36">
            <DropdownMenuItem variant="destructive" onClick={onDelete}>
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <MarkdownEditor
        ref={editorRef}
        label="Section text"
        value={widget.markdown}
        mode={mode}
        onValueChange={(markdown) => onChange({ ...widget, markdown })}
        className="pr-14"
      />
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Canvas                                                                      */
/* -------------------------------------------------------------------------- */

/** The product's grid: 132px rows and 16px gutters, so a 4 by 2 chart is 280px tall. */
const ROW_PX = 132;
const GAP_PX = 16;
/** Below this the grid would make cells too small to use, so it stacks. */
const STACK_BELOW_PX = 560;

const cellSpan = (r: Rect) => ({
  gridColumn: `${r.x + 1} / span ${r.w}`,
  gridRow: `${r.y + 1} / span ${r.h}`,
});

type Placement = { spec: WidgetSpec; cells: { w: number; h: number } };

const sameRect = (a: Rect, b: Rect) =>
  a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;

/** The rectangle between two cells, whichever way the pointer went. */
const spanning = (
  a: { x: number; y: number },
  b: { x: number; y: number },
): Rect => ({
  x: Math.min(a.x, b.x),
  y: Math.min(a.y, b.y),
  w: Math.abs(a.x - b.x) + 1,
  h: Math.abs(a.y - b.y) + 1,
});

/** Where one free cell is, for the arrow keys: the next free cell that way. */
function nextFree(
  from: { x: number; y: number },
  dx: number,
  dy: number,
  taken: Rect[],
  rows: number,
) {
  let { x, y } = from;
  for (;;) {
    x += dx;
    y += dy;
    if (x < 0 || x >= GRID_COLUMNS || y < 0 || y >= rows) return null;
    if (
      !taken.some((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)
    )
      return { x, y };
  }
}

/**
 * Where a new widget will land: the cells it was drawn over, or the room at the
 * chosen cell for its own size. `drawn` keeps a drawn size over a chart's own.
 */
type Target = { rect: Rect; drawn: boolean; mode: "choose" | "chart" };

export type ReportCanvasHandle = {
  /**
   * Put the canvas's cursor on the first free cell and show what to do there,
   * placing nothing. This is what the toolbar's `+` does now: it used to
   * insert a widget, and in V2 it only takes you to where one would go.
   */
  goToFreeCell: () => void;
};

/**
 * The report as the product lays it out: a 12-column grid of cells, at least
 * six rows deep, with widgets placed by react-grid-layout as in the product.
 *
 * An empty cell under the pointer shows where a chart would land and offers a
 * chart or a text; dragging across empty cells draws a slot of any size first.
 * A widget is moved by its grip and resized by its corner -- or, from the
 * keyboard, by the grip with the arrow keys (Shift to resize).
 *
 * Narrower than a usable grid, it stacks the widgets in reading order and
 * offers the same two choices at the end.
 */
const ReportCanvas = React.forwardRef<
  ReportCanvasHandle,
  {
    widgets: Widget[];
    /** Per dataset: each chart draws from its own. */
    data: Record<DatasetId, ReportData>;
    filters: Filters;
    filterDisplay?: FilterDisplay;
    /** A text widget to focus as soon as it mounts. */
    autoSelectId: string | null;
    onChange: (widgets: Widget[]) => void;
    onPlacedText: (id: string) => void;
  }
>(function ReportCanvas(
  {
    widgets,
    data,
    filters,
    filterDisplay,
    autoSelectId,
    onChange,
    onPlacedText,
  },
  ref,
) {
  const { width, containerRef, mounted } = useContainerWidth({
    measureBeforeMount: true,
  });
  const gridRef = React.useRef<HTMLDivElement>(null);
  const anchorRef = React.useRef<HTMLDivElement>(null);
  const [active, setActive] = React.useState<{ x: number; y: number } | null>(
    null,
  );
  const [hover, setHover] = React.useState<{ x: number; y: number } | null>(
    null,
  );
  const [draw, setDraw] = React.useState<{
    from: { x: number; y: number };
    to: { x: number; y: number };
  } | null>(null);
  const [target, setTarget] = React.useState<Target | null>(null);
  const [moving, setMoving] = React.useState<Rect | null>(null);
  // Fixed while a widget is dragged or resized. Growing the canvas under the
  // pointer makes the browser scroll, which reads as more drag, which grows the
  // canvas again: a card dragged past the bottom edge would never stop growing.
  const [frozenRows, setFrozenRows] = React.useState<number | null>(null);
  // Rows the widgets a drag pushes down reach, so the canvas grows to hold them.
  const [pushedRows, setPushedRows] = React.useState(0);
  // The drag or resize under way, and the layout from before it began.
  // Listeners a drag sets up, removed when it ends or the canvas unmounts.
  // Up here with the other hooks: the stacked layout returns early below.
  const stopFollowing = React.useRef<(() => void) | null>(null);
  const stopWatchingDrop = React.useRef<(() => void) | null>(null);
  React.useEffect(
    () => () => {
      stopFollowing.current?.();
      stopWatchingDrop.current?.();
    },
    [],
  );
  const gesture = React.useRef<{
    id: string;
    origin: Layout;
    swap: boolean;
    /** Set as the button comes up, before the grid handles the drop. */
    dropping?: boolean;
  } | null>(null);
  /**
   * Collisions settled by resolveMove -- a swap, or a chain of pushes down --
   * and then every other widget rising into the space left free, so a drag
   * reflows the report rather than leaving holes. The grid's own free mode
   * pushed only the widget it hit, which could land on the next one and stay
   * hidden under it.
   */
  const compactor = React.useMemo<Compactor>(
    () => ({
      type: null,
      // So the grid places the dragged widget and leaves the rest to compact().
      allowOverlap: true,
      compact(layout) {
        const g = gesture.current;
        const live = g && layout.find((l) => l.i === g.id);
        if (!g || !live) return layout.map((l) => ({ ...l }));
        const held = resolveMove(g.origin, g.id, live, {
          swap: g.swap,
          compact: true,
        });
        // On the drop, the grid keeps what this returns as its own state, so
        // the settled layout -- the dropped widget risen too -- is returned
        // here. Settled only afterwards, a drop that ended where it began
        // would change nothing the grid could see, and it would keep showing
        // the layout from mid-drag.
        const resolved = g.dropping ? compactUp(held) : held;
        const by = new Map(resolved.map((r) => [r.i, r]));
        return layout.map((l) => {
          const r = by.get(l.i);
          return r ? { ...l, x: r.x, y: r.y, w: r.w, h: r.h } : { ...l };
        });
      },
    }),
    [],
  );
  const [flash, setFlash] = React.useState<string | null>(null);
  // The cell the `+` last sent us to, while its hint is still showing.
  const [hinted, setHinted] = React.useState<{ x: number; y: number } | null>(
    null,
  );
  // Where the Add charts dialog was opened from: a cell or a drawn area, or
  // null for "anywhere" (the stacked layout). Undefined while it is closed.
  const [adding, setAdding] = React.useState<Target | null | undefined>(
    undefined,
  );
  const [said, setSaid] = React.useState("");

  const stacked = mounted && width < STACK_BELOW_PX;
  const layouts = widgets.map((w) => w.layout);
  const drawRect = draw ? spanning(draw.from, draw.to) : null;
  const drawFits = drawRect
    ? !layouts.some((r) => overlapsRect(r, drawRect))
    : false;
  const rows =
    (frozenRows !== null ? Math.max(frozenRows, pushedRows) : null) ??
    rowCount([
      ...layouts,
      ...(target ? [target.rect] : []),
      ...(drawRect ? [drawRect] : []),
    ]);
  const colPx = (width - GAP_PX * (GRID_COLUMNS - 1)) / GRID_COLUMNS;
  const height = rows * ROW_PX + (rows - 1) * GAP_PX;
  const taken = (x: number, y: number) =>
    layouts.some((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);

  React.useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 1400);
    return () => clearTimeout(t);
  }, [flash]);

  const update = (id: string, next: Widget) =>
    onChange(widgets.map((w) => (w.id === id ? next : w)));
  const remove = (id: string) => onChange(widgets.filter((w) => w.id !== id));

  const cellAt = (clientX: number, clientY: number) => {
    const box = gridRef.current?.getBoundingClientRect();
    if (!box) return null;
    const x = Math.floor((clientX - box.left + GAP_PX / 2) / (colPx + GAP_PX));
    const y = Math.floor((clientY - box.top + GAP_PX / 2) / (ROW_PX + GAP_PX));
    if (x < 0 || x >= GRID_COLUMNS || y < 0 || y >= rows) return null;
    return { x, y };
  };

  const focusCell = (c: { x: number; y: number }) => {
    setActive(c);
    requestAnimationFrame(() =>
      gridRef.current
        ?.querySelector<HTMLElement>(`[data-cell="${c.x}-${c.y}"]`)
        ?.focus(),
    );
  };

  React.useImperativeHandle(
    ref,
    () => ({
      goToFreeCell: () => {
        // Stacked, there is no grid to land on: the two choices already sit
        // at the end of the column, permanently. Sending the cursor to a cell
        // that is not rendered would make this button do nothing at all --
        // the very thing the hint exists to prevent.
        if (stacked) {
          containerRef.current?.scrollIntoView({
            block: "end",
            behavior: "smooth",
          });
          setSaid(
            "Nothing was added. Choose Chart or Text at the end of the dashboard.",
          );
          return;
        }
        // Read the grid here rather than from `free` below, which is computed
        // past the stacked early return -- a hook may not be.
        for (let y = 0; y < rows; y++)
          for (let x = 0; x < GRID_COLUMNS; x++)
            if (!taken(x, y)) {
              // focus() scrolls the cell into view, and the cell's own
              // onFocus lights it up.
              focusCell({ x, y });
              setHinted({ x, y });
              setSaid(
                `Row ${y + 1}, column ${x + 1} is free. Nothing was added: choose Chart or Text there.`,
              );
              return;
            }
        setSaid("Every cell is taken. Remove a widget to make room.");
      },
    }),
    // `layouts` is a fresh array each render, so this re-reads the grid every
    // time -- which is what we want: the handle must see the current layout,
    // not the one from the render that first assigned it.
    [rows, layouts, taken, focusCell, stacked, containerRef],
  );

  // The hint is a nudge, not a notice to dismiss: it goes on its own. Long
  // enough to read a short sentence, which 1.4s (the flash) is not.
  React.useEffect(() => {
    if (!hinted) return;
    const t = setTimeout(() => setHinted(null), 4500);
    return () => clearTimeout(t);
  }, [hinted]);

  const place = (t: Target | null, p: Placement) => {
    const min = minCells(p.spec);
    let rect: Rect;
    if (t?.drawn) rect = t.rect;
    else {
      const room = t ? roomAt(t.rect.x, t.rect.y, p.cells, layouts) : null;
      rect =
        room && room.w >= min.w && room.h >= min.h
          ? room
          : firstFit(Math.max(p.cells.w, min.w), p.cells.h, layouts);
    }
    const widget = { ...p.spec, id: newId("w"), layout: rect } as Widget;
    onChange([...widgets, widget]);
    setTarget(null);
    setFlash(widget.id);
    setSaid(
      `Added ${nameOf(p.spec)} at row ${rect.y + 1}, column ${rect.x + 1}, ${rect.w} by ${rect.h} cells.`,
    );
    if (p.spec.kind === "text") onPlacedText(widget.id);
  };

  const placeText = (t: Target | null) =>
    place(t, {
      spec: { kind: "text", markdown: TEXT_SEED },
      cells: { w: t ? GRID_COLUMNS - t.rect.x : GRID_COLUMNS, h: 1 },
    });

  /**
   * Charts picked together: the first goes where the dialog was opened from,
   * at its own size, and the rest take the next free spots in reading order.
   */
  const placeMany = (t: Target | null, items: Placement[]) => {
    if (items.length === 0) return;
    const taken = [...layouts];
    const added: Widget[] = [];
    items.forEach((p, i) => {
      const min = minCells(p.spec);
      let rect: Rect | null = null;
      if (i === 0 && t) {
        if (t.drawn) rect = t.rect;
        else {
          const room = roomAt(t.rect.x, t.rect.y, p.cells, taken);
          if (room && room.w >= min.w && room.h >= min.h) rect = room;
        }
      }
      rect ??= firstFit(Math.max(p.cells.w, min.w), p.cells.h, taken);
      taken.push(rect);
      added.push({ ...p.spec, id: newId("w"), layout: rect } as Widget);
    });
    onChange([...widgets, ...added]);
    setFlash(added[0]!.id);
    const first = added[0]!.layout;
    setSaid(
      added.length === 1
        ? `Added ${nameOf(added[0]!)} at row ${first.y + 1}, column ${first.x + 1}, ${first.w} by ${first.h} cells.`
        : `Added ${added.length} charts, the first at row ${first.y + 1}, column ${first.x + 1}.`,
    );
  };

  const dialog = (
    <AddChartsDialog
      open={adding !== undefined}
      onOpenChange={(open) => {
        if (open) return;
        const at = adding?.rect;
        setAdding(undefined);
        if (at && !stacked) focusCell({ x: at.x, y: at.y });
      }}
      data={data}
      onAdd={(items) => placeMany(adding ?? null, items)}
    />
  );

  /** Commits what react-grid-layout settled on, for every widget it moved. */
  const commitLayout = (next: Layout) => {
    const byId = new Map(next.map((l) => [l.i, l]));
    let changed = false;
    const out = widgets.map((w) => {
      const l = byId.get(w.id);
      if (!l) return w;
      const rect = { x: l.x, y: l.y, w: l.w, h: l.h };
      if (sameRect(rect, w.layout)) return w;
      changed = true;
      return { ...w, layout: rect };
    });
    if (changed) onChange(out);
  };

  /** The grip's keyboard: arrows move a cell, Shift and arrows resize. */
  const nudge = (e: React.KeyboardEvent, w: Widget) => {
    const d = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[e.key];
    if (!d) return;
    e.preventDefault();
    const [dx, dy] = d as [number, number];
    const o = w.layout;
    const others = widgets.filter((x) => x.id !== w.id).map((x) => x.layout);
    const resizing = e.shiftKey;
    const next = resizing
      ? resizeTo(o, o.w + dx, o.h + dy, others, minCells(w))
      : moveTo(o, o.x + dx, o.y + dy, others);
    if (next && !sameRect(next, o)) {
      update(w.id, { ...w, layout: next });
      setSaid(
        resizing
          ? `${nameOf(w)} is now ${next.w} columns by ${next.h} rows.`
          : `${nameOf(w)} moved to row ${next.y + 1}, column ${next.x + 1}.`,
      );
    } else {
      setSaid(
        resizing
          ? "Can't resize further that way."
          : "Can't move further that way.",
      );
    }
  };

  const renderWidget = (w: Widget) =>
    w.kind === "text" ? (
      <TextWidget
        widget={w}
        autoSelect={w.id === autoSelectId}
        onChange={(next) => update(w.id, next)}
        onDelete={() => remove(w.id)}
      />
    ) : (
      <WidgetCard
        widget={w}
        data={data[datasetOf(w) ?? "trips"]}
        filters={filters}
        filterDisplay={filterDisplay}
        onChange={(next) => update(w.id, next)}
        onDelete={() => remove(w.id)}
      />
    );

  const live = (
    <p aria-live="polite" className="sr-only">
      {said}
    </p>
  );

  if (stacked) {
    return (
      <div
        ref={containerRef}
        className="space-y-4"
        data-slot="report-canvas"
        data-layout="stacked"
      >
        {readingOrder(widgets).map((w) => (
          <div
            key={w.id}
            style={{ height: w.layout.h * ROW_PX + (w.layout.h - 1) * GAP_PX }}
          >
            {renderWidget(w)}
          </div>
        ))}
        <div
          className="rounded-xl border border-dashed p-3"
          style={{ minHeight: ROW_PX }}
        >
          <div
            className="flex flex-wrap items-center justify-center gap-2"
            style={{ minHeight: ROW_PX - 26 }}
          >
            <Button variant="outline" onClick={() => setAdding(null)}>
              <ChartColumn data-icon="inline-start" />
              Create a chart
            </Button>
            <Button variant="outline" onClick={() => placeText(null)}>
              <Type data-icon="inline-start" />
              Create text
            </Button>
          </div>
        </div>
        {live}
        {dialog}
      </div>
    );
  }

  const cells: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < GRID_COLUMNS; x++) cells.push({ x, y });
  const free = cells.filter((c) => !taken(c.x, c.y));
  // One cell is the canvas's single tab stop; the arrow keys move between the rest.
  const current = active && !taken(active.x, active.y) ? active : free[0];
  const showHover =
    hover && !target && !draw && !moving && !taken(hover.x, hover.y);
  const landing = target?.rect ?? null;

  /**
   * Keeps a dragged or resized widget under the pointer while its scroll
   * container scrolls. The grid scrolls a panel on its own when the pointer
   * nears an edge, but moves the widget only on pointer events, so without
   * this the widget drifts by however far the panel scrolled and lands rows
   * away from where it was dropped.
   */
  const followScroll = (start: MouseEvent | undefined) => {
    stopFollowing.current?.();
    stopWatchingDrop.current?.();
    // Captured on the window, so it runs before react-draggable's own
    // listener on the document ends the gesture and the grid settles it.
    const onUp = () => {
      if (gesture.current) gesture.current.dropping = true;
    };
    window.addEventListener("mouseup", onUp, true);
    window.addEventListener("touchend", onUp, true);
    stopWatchingDrop.current = () => {
      window.removeEventListener("mouseup", onUp, true);
      window.removeEventListener("touchend", onUp, true);
      stopWatchingDrop.current = null;
    };
    let el: HTMLElement | null = gridRef.current;
    while (el) {
      const { overflowY } = getComputedStyle(el);
      if (
        (overflowY === "auto" || overflowY === "scroll") &&
        el.scrollHeight > el.clientHeight
      )
        break;
      el = el.parentElement;
    }
    const scroller = el;
    if (!scroller) return;
    let last = start ? { x: start.clientX, y: start.clientY } : null;
    const onMove = (e: MouseEvent) => {
      // Only the user's own moves: the one sent below must not be re-read.
      if (e.isTrusted) last = { x: e.clientX, y: e.clientY };
    };
    const onScroll = () => {
      if (last)
        document.dispatchEvent(
          new MouseEvent("mousemove", {
            clientX: last.x,
            clientY: last.y,
            bubbles: true,
          }),
        );
    };
    window.addEventListener("mousemove", onMove, true);
    scroller.addEventListener("scroll", onScroll);
    stopFollowing.current = () => {
      window.removeEventListener("mousemove", onMove, true);
      scroller.removeEventListener("scroll", onScroll);
      stopFollowing.current = null;
    };
  };

  const startGesture = (
    layout: Layout,
    item: Layout[number] | null | undefined,
    swap: boolean,
    e?: Event,
  ) => {
    setHover(null);
    followScroll(e instanceof MouseEvent ? e : undefined);
    setFrozenRows(rowCount(layouts) + 3);
    setPushedRows(0);
    if (!item) return;
    gesture.current = {
      id: item.i,
      origin: layout.map((l) => ({ ...l })),
      swap,
    };
    setMoving({ x: item.x, y: item.y, w: item.w, h: item.h });
  };
  const followGesture = (item: Layout[number] | null | undefined) => {
    const g = gesture.current;
    if (!item || !g) return;
    setMoving({ x: item.x, y: item.y, w: item.w, h: item.h });
    setPushedRows(
      rowCount(
        resolveMove(g.origin, g.id, item, { swap: g.swap, compact: true }),
        1,
      ),
    );
  };
  const endGesture = (next: Layout) => {
    stopFollowing.current?.();
    stopWatchingDrop.current?.();
    gesture.current = null;
    setMoving(null);
    setFrozenRows(null);
    setPushedRows(0);
    // Dropped, the dragged widget rises too, into the place it was held over.
    commitLayout(compactUp(next));
  };

  const rglLayout: Layout = widgets.map((w) => {
    const min = minCells(w);
    return { i: w.id, ...w.layout, minW: min.w, minH: min.h };
  });

  return (
    <div
      ref={containerRef}
      data-slot="report-canvas"
      data-layout="grid"
      className="report-canvas"
    >
      <p id="report-canvas-help" className="sr-only">
        Empty cells: use the arrow keys to move between them, then Tab to Chart
        or Text. Move a widget with its grip and the arrow keys; hold Shift to
        resize it.
      </p>
      <div className="relative" style={{ height }}>
        {/* The cells: drawn under everything, and where pointing, drawing and adding happen. */}
        <div
          ref={gridRef}
          role="group"
          aria-label="Dashboard canvas"
          aria-describedby="report-canvas-help"
          className="absolute inset-0 grid"
          style={{
            gridTemplateColumns: `repeat(${GRID_COLUMNS}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${rows}, ${ROW_PX}px)`,
            gap: `${GAP_PX}px`,
          }}
          onPointerMove={(e) => {
            const c = cellAt(e.clientX, e.clientY);
            if (draw && c) {
              setDraw({ ...draw, to: c });
              return;
            }
            if (!c || (hover && c.x === hover.x && c.y === hover.y)) return;
            // The hint names a cell. Once the pointer picks another, it lies.
            setHinted(null);
            setHover(c);
          }}
          onPointerLeave={() => {
            if (!draw) setHover(null);
          }}
          onPointerDown={(e) => {
            if (e.button !== 0 || target) return;
            if ((e.target as HTMLElement).closest("button")) return;
            const c = cellAt(e.clientX, e.clientY);
            if (!c || taken(c.x, c.y)) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setDraw({ from: c, to: c });
          }}
          onPointerUp={() => {
            if (!draw) return;
            const rect = spanning(draw.from, draw.to);
            setDraw(null);
            // A press without a drag is a hover, not a drawing.
            if (rect.w === 1 && rect.h === 1) return;
            if (!drawFits) {
              setSaid("That area covers a widget. Draw over empty cells only.");
              return;
            }
            setTarget({ rect, drawn: true, mode: "choose" });
          }}
        >
          {cells.map((c) => {
            const isTaken = taken(c.x, c.y);
            const isCurrent =
              !isTaken && current?.x === c.x && current?.y === c.y;
            const isHover = showHover && hover!.x === c.x && hover!.y === c.y;
            const isHinted = !isTaken && hinted?.x === c.x && hinted?.y === c.y;
            return (
              <div
                key={`${c.x}-${c.y}`}
                data-cell={`${c.x}-${c.y}`}
                // A group, so it may carry a name: a plain div may not.
                role={isTaken ? undefined : "group"}
                aria-label={
                  isTaken
                    ? undefined
                    : `Empty cell, row ${c.y + 1}, column ${c.x + 1}`
                }
                aria-hidden={isTaken || undefined}
                tabIndex={isCurrent ? 0 : -1}
                onFocus={(e) => {
                  if (e.target !== e.currentTarget) return;
                  setActive(c);
                  setHover(c);
                }}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  const d = {
                    ArrowLeft: [-1, 0],
                    ArrowRight: [1, 0],
                    ArrowUp: [0, -1],
                    ArrowDown: [0, 1],
                  }[e.key];
                  if (!d) return;
                  e.preventDefault();
                  const next = nextFree(c, d[0]!, d[1]!, layouts, rows);
                  if (next) focusCell(next);
                }}
                style={cellSpan({ ...c, w: 1, h: 1 })}
                className={cn(
                  "@container relative rounded-lg transition-colors duration-150 focus-visible:outline-none",
                  "bg-muted/40 focus-visible:ring-ring focus-visible:ring-2",
                  // Only the cell under the pointer lights up; where a chart
                  // would land is shown once the picker is open. The cell the
                  // `+` sent us to stays lit while its hint is up, pointer or
                  // no pointer.
                  (isHover || isHinted) &&
                    "bg-primary-ink/10 ring-primary-ink/50 ring-1",
                )}
              >
                {/* Why the `+` appeared to do nothing. It inserted a widget
                    before V2, so landing on a lit cell with no explanation
                    reads as a dead button. */}
                {isHinted ? (
                  <Tooltip
                    open
                    onOpenChange={(open) => {
                      if (!open) setHinted(null);
                    }}
                  >
                    <TooltipTrigger
                      render={
                        <span
                          aria-hidden
                          className="pointer-events-none absolute inset-0"
                        />
                      }
                    />
                    {/* Said in the live region too, so it is not sight-only. */}
                    <TooltipContent side="top">
                      Nothing added yet — choose Chart or Text here.
                    </TooltipContent>
                  </Tooltip>
                ) : null}
                {isHover ? (
                  <div className="draggable-cancel absolute inset-0 z-20 flex flex-col items-stretch justify-center gap-1 p-1.5">
                    <Button
                      variant="outline"
                      size="xs"
                      tabIndex={isCurrent ? 0 : -1}
                      aria-label="Create a chart here"
                      title="Create a chart"
                      className="bg-background hover:border-primary-ink hover:text-primary-ink w-full min-w-0 shadow-xs"
                      onClick={() =>
                        setAdding({
                          rect: { ...c, w: 1, h: 1 },
                          drawn: false,
                          mode: "chart",
                        })
                      }
                    >
                      <ChartColumn />
                      <span className="hidden truncate @[4.5rem]:inline">
                        Chart
                      </span>
                    </Button>
                    <Button
                      variant="outline"
                      size="xs"
                      tabIndex={isCurrent ? 0 : -1}
                      aria-label="Create text here"
                      title="Create text"
                      className="bg-background hover:border-primary-ink hover:text-primary-ink w-full min-w-0 shadow-xs"
                      onClick={() =>
                        placeText({
                          rect: { ...c, w: 1, h: 1 },
                          drawn: false,
                          mode: "chart",
                        })
                      }
                    >
                      <Type />
                      <span className="hidden truncate @[4.5rem]:inline">
                        Text
                      </span>
                    </Button>
                  </div>
                ) : null}
              </div>
            );
          })}

          {/* Where it will land: a drawn area, or the open picker's target. */}
          {drawRect && !(drawRect.w === 1 && drawRect.h === 1) ? (
            <div
              aria-hidden
              style={cellSpan(drawRect)}
              className={cn(
                "pointer-events-none z-10 flex items-center justify-center rounded-xl border-2 border-dashed text-xs font-medium",
                drawFits
                  ? "border-primary-ink bg-primary-ink/10 text-primary-ink"
                  : "border-destructive-ink bg-destructive-ink/10 text-destructive-ink",
              )}
            >
              {drawRect.w} × {drawRect.h}
            </div>
          ) : null}
          {landing ? (
            <div
              aria-hidden
              style={cellSpan(landing)}
              className="border-primary-ink bg-primary-ink/10 pointer-events-none z-10 rounded-xl border-2 border-dashed transition-all duration-200"
            />
          ) : null}
          {target ? (
            <div
              ref={anchorRef}
              aria-hidden
              style={cellSpan(target.rect)}
              className="pointer-events-none"
            />
          ) : null}
        </div>

        {mounted ? (
          <GridLayout
            className="report-rgl"
            width={width}
            layout={rglLayout}
            gridConfig={{
              cols: GRID_COLUMNS,
              rowHeight: ROW_PX,
              margin: [GAP_PX, GAP_PX],
              containerPadding: [0, 0],
              maxRows: rows,
            }}
            dragConfig={{
              handle: ".report-grip",
              cancel: ".draggable-cancel",
              threshold: 4,
            }}
            resizeConfig={{
              handles: ["se"],
              handleComponent: (axis, ref) => (
                <span
                  ref={ref as React.Ref<HTMLSpanElement>}
                  aria-hidden
                  className={`react-resizable-handle react-resizable-handle-${axis} report-resize`}
                />
              ),
            }}
            compactor={compactor}
            autoSize={false}
            style={{ height, position: "absolute", inset: 0 }}
            onDragStart={(l, item, _n, _p, e) => startGesture(l, item, true, e)}
            onDrag={(_l, _o, item) => followGesture(item)}
            onDragStop={(next) => endGesture(next)}
            onResizeStart={(l, item, _n, _p, e) =>
              startGesture(l, item, false, e)
            }
            onResize={(_l, _o, item) => followGesture(item)}
            onResizeStop={(next) => endGesture(next)}
          >
            {widgets.map((w) => (
              <div
                key={w.id}
                data-slot="report-slot"
                className={cn("group/widget", flash === w.id && "report-flash")}
              >
                {renderWidget(w)}
                <button
                  type="button"
                  aria-label={`Move ${nameOf(w)}`}
                  aria-describedby="report-canvas-help"
                  title="Drag to move. Arrow keys move, Shift and arrow keys resize."
                  onKeyDown={(e) => nudge(e, w)}
                  className="report-grip bg-background text-muted-foreground hover:text-foreground focus-visible:ring-ring absolute -top-3 left-1/2 z-20 flex h-4 w-10 -translate-x-1/2 cursor-grab items-center justify-center rounded-full border opacity-0 shadow-xs transition-opacity group-hover/widget:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:outline-none active:cursor-grabbing"
                >
                  <GripHorizontal className="size-3" aria-hidden />
                </button>
              </div>
            ))}
          </GridLayout>
        ) : null}
      </div>

      {/* After drawing an area: a chart or a text for it. */}
      <Popover
        open={!!target}
        onOpenChange={(open) => {
          if (open) return;
          const at = target?.rect;
          setTarget(null);
          if (at) focusCell({ x: at.x, y: at.y });
        }}
      >
        <PopoverContent
          anchor={anchorRef}
          side="right"
          align="start"
          sideOffset={10}
          className="w-[26rem] max-w-[calc(100vw-2rem)] p-3"
        >
          {target ? (
            <div className="space-y-2">
              <p className="text-sm font-medium">
                Add to this {target.rect.w} × {target.rect.h} area
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  autoFocus
                  onClick={() => {
                    setAdding(target);
                    setTarget(null);
                  }}
                  className="hover:border-primary-ink/60 focus-visible:ring-ring flex flex-col items-start gap-1 rounded-lg border p-3 text-left focus-visible:ring-2 focus-visible:outline-none"
                >
                  <ChartColumn className="text-primary-ink size-5" aria-hidden />
                  <span className="text-sm font-medium">Chart</span>
                  <span className="text-muted-foreground text-xs">
                    Pick from your chart library
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => placeText(target)}
                  className="hover:border-primary-ink/60 focus-visible:ring-ring flex flex-col items-start gap-1 rounded-lg border p-3 text-left focus-visible:ring-2 focus-visible:outline-none"
                >
                  <Type className="text-primary-ink size-5" aria-hidden />
                  <span className="text-sm font-medium">Text</span>
                  <span className="text-muted-foreground text-xs">
                    A heading or a note for a section
                  </span>
                </button>
              </div>
            </div>
          ) : null}
        </PopoverContent>
      </Popover>
      {dialog}
      {live}
    </div>
  );
});

/* -------------------------------------------------------------------------- */
/* Add charts                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * A dashed toolbar button that narrows the library by one facet, as in the
 * product: a searchable list where several values can be ticked, and the
 * ticked ones shown in the button.
 */
function FacetFilter<T extends string>({
  icon: Icon,
  label,
  searchLabel,
  options,
  value,
  onChange,
}: {
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  label: string;
  searchLabel: string;
  options: Array<{ value: T; label: string }>;
  value: T[];
  onChange: (next: T[]) => void;
}) {
  const chosen = options.filter((o) => value.includes(o.value));
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className="border-dashed shadow-none"
          />
        }
      >
        <Icon data-icon="inline-start" aria-hidden />
        {label}
        {chosen.length > 2 ? (
          <Badge variant="secondary" className="rounded-sm px-1 font-normal">
            {chosen.length} selected
          </Badge>
        ) : (
          chosen.map((c) => (
            <Badge
              key={c.value}
              variant="secondary"
              className="max-w-40 truncate rounded-sm px-1 font-normal"
            >
              {c.label}
            </Badge>
          ))
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-60 p-0">
        <Command>
          <CommandInput placeholder={searchLabel} aria-label={searchLabel} />
          <CommandList>
            <CommandEmpty>Nothing matches.</CommandEmpty>
            <CommandGroup>
              {options.map((o) => {
                const on = value.includes(o.value);
                return (
                  <CommandItem
                    key={o.value}
                    value={o.label}
                    data-checked={on}
                    onSelect={() =>
                      onChange(
                        on
                          ? value.filter((v) => v !== o.value)
                          : [...value, o.value],
                      )
                    }
                  >
                    {o.label}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

const DATASET_OPTIONS = DATASET_IDS.map((id) => ({
  value: id,
  label: DATASETS[id].label,
}));
const TYPE_OPTIONS = CHART_TYPES.map((t) => ({
  value: t,
  label: TYPE_LABELS[t],
}));

/**
 * The chart library, laid out as the product's "Add charts": a toolbar of
 * search and facet filters over a grid of chart cards. Cards are ticked, not
 * placed one by one, and the ticks survive filtering; the footer adds them all.
 */
function AddChartsDialog({
  open,
  onOpenChange,
  data,
  onAdd,
  onCreateChart,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Per dataset, so each preview draws from the data it was made from. */
  data: Record<DatasetId, ReportData>;
  /** The picked charts, in the order they were picked. */
  onAdd: (items: Placement[]) => void;
  /**
   * Starts the flow that makes a chart that is not in the library yet. Until
   * there is one, the tile is shown but does nothing.
   */
  onCreateChart?: () => void;
}) {
  const [query, setQuery] = React.useState("");
  const [types, setTypes] = React.useState<Array<Exclude<ChartType, "text">>>(
    [],
  );
  const [sources, setSources] = React.useState<DatasetId[]>([]);
  const [picked, setPicked] = React.useState<string[]>([]);

  React.useEffect(() => {
    if (open) return;
    setPicked([]);
    setQuery("");
    setTypes([]);
    setSources([]);
  }, [open]);

  const q = query.trim().toLowerCase();
  const items = LIBRARY.filter(
    (w) =>
      (types.length === 0 || types.some((t) => t === typeOf(w.spec))) &&
      (sources.length === 0 || sources.includes(datasetOf(w.spec)!)) &&
      (!q || nameOf(w.spec).toLowerCase().includes(q)),
  );
  const filtering = !!q || types.length > 0 || sources.length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(52rem,calc(100svh-4rem))] flex-col gap-0 overflow-hidden p-0 sm:max-w-[min(80rem,calc(100vw-4rem))]">
        <DialogHeader className="border-b px-4 py-3">
          <DialogTitle className="text-base">Add charts</DialogTitle>
          <DialogDescription className="sr-only">
            Pick one or more charts from your library, then add them.
          </DialogDescription>
        </DialogHeader>
        <div className="bg-muted/30 flex flex-wrap items-center gap-2 border-b px-4 py-3">
          <InputGroup className="h-8 w-full sm:w-60">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search charts…"
              aria-label="Search charts"
            />
          </InputGroup>
          <FacetFilter
            icon={Database}
            label="Data"
            searchLabel="Look for data"
            options={DATASET_OPTIONS}
            value={sources}
            onChange={setSources}
          />
          <FacetFilter
            icon={ChartLine}
            label="Chart type"
            searchLabel="Look for chart type"
            options={TYPE_OPTIONS}
            value={types}
            onChange={setTypes}
          />
          {filtering ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuery("");
                setTypes([]);
                setSources([]);
              }}
            >
              Clear all
            </Button>
          ) : null}
        </div>
        <div className="min-h-0 flex-1 overflow-auto p-4">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {/* Kept while filtering, as in the product: it is the way out
                when the library has nothing that fits. */}
            <li className="flex">
              <button
                type="button"
                aria-disabled={!onCreateChart || undefined}
                title={onCreateChart ? undefined : "Coming soon"}
                onClick={onCreateChart}
                className={cn(
                  "text-muted-foreground focus-visible:ring-ring flex h-72 w-full flex-col items-center justify-center gap-3 rounded-xl border border-dashed text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none",
                  onCreateChart
                    ? "hover:text-foreground hover:border-foreground/30"
                    : "cursor-default",
                )}
              >
                <span className="bg-muted flex size-16 items-center justify-center rounded-full">
                  <Plus
                    className="size-10 rounded-full border-2 p-1.5"
                    aria-hidden
                  />
                </span>
                Create a new chart
              </button>
            </li>
            {items.map((w) => {
              const on = picked.includes(w.id);
              return (
                <li key={w.id} className="flex min-w-0">
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      setPicked((p) =>
                        on ? p.filter((x) => x !== w.id) : [...p, w.id],
                      )
                    }
                    className={cn(
                      "bg-card focus-visible:ring-ring relative flex h-72 w-full min-w-0 flex-col gap-3 overflow-hidden rounded-xl border p-4 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none",
                      on
                        ? "border-primary-ink ring-primary-ink bg-muted/40 ring-1"
                        : "hover:border-foreground/25",
                    )}
                  >
                    <span className="min-w-0 space-y-0.5">
                      <span className="block truncate text-sm font-semibold">
                        {nameOf(w.spec)}
                      </span>
                      <span className="text-muted-foreground flex items-center gap-1.5 text-xs">
                        <Database className="size-3.5 shrink-0" aria-hidden />
                        <span className="truncate">
                          {DATASETS[datasetOf(w.spec)!].label}
                        </span>
                      </span>
                    </span>
                    {/* A picture of the chart, not a second chart to use: no
                        tooltips, sorting or focus stops inside the button. */}
                    <div
                      inert
                      className="pointer-events-none flex min-h-0 flex-1 flex-col justify-center"
                    >
                      <WidgetBody
                        widget={w.spec}
                        data={data[datasetOf(w.spec)!]}
                        preview
                      />
                    </div>
                    {on ? (
                      <span
                        aria-hidden
                        className="absolute inset-0 flex items-center justify-center"
                      >
                        <span className="bg-primary text-primary-foreground flex size-14 items-center justify-center rounded-full shadow-md">
                          <Check className="size-7" strokeWidth={3} />
                        </span>
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
          {items.length === 0 ? (
            <p className="text-muted-foreground py-12 text-center text-sm">
              No chart in the library matches these filters.
            </p>
          ) : null}
        </div>
        <DialogFooter className="m-0 border-t px-4 py-3">
          <Button
            disabled={picked.length === 0}
            onClick={() => {
              onAdd(picked.map(templateOf));
              onOpenChange(false);
            }}
          >
            Add charts ({picked.length})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------------------------------------------------- */
/* Filters                                                                     */
/* -------------------------------------------------------------------------- */

/** Every filter that can be added, overall first, then each dataset's own. */
type FilterFieldDef = {
  /** As in `AppliedFilter.id`: "slice", "zone", "trips.operator". */
  id: string;
  label: string;
  dataset: DatasetId | null;
  /** Several values at once; time and zone take one. */
  multi: boolean;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
};

const FILTER_FIELDS: FilterFieldDef[] = [
  { id: "slice", label: "Time", dataset: null, multi: false, icon: Clock },
  { id: "zone", label: "Zone", dataset: null, multi: false, icon: Pentagon },
  ...DATASET_IDS.flatMap((ds) =>
    DATASETS[ds].fields.map((f) => ({
      id: `${ds}.${f.key}`,
      label: f.label,
      dataset: ds,
      multi: true,
      icon: Database,
    })),
  ),
];

const fieldKeyOf = (id: string) => id.split(".")[1] ?? id;

function filterValues(f: Filters, field: FilterFieldDef): string[] {
  if (field.id === "slice") return f.slice ? [f.slice] : [];
  if (field.id === "zone") return f.zone ? [f.zone] : [];
  return f.datasets[field.dataset!]?.[fieldKeyOf(field.id)] ?? [];
}

function withFilterValues(
  f: Filters,
  field: FilterFieldDef,
  values: string[],
): Filters {
  if (field.id === "slice") return { ...f, slice: values[0] };
  if (field.id === "zone") return { ...f, zone: values[0] };
  const ds = field.dataset!;
  const own = { ...f.datasets[ds] };
  if (values.length) own[fieldKeyOf(field.id)] = values;
  else delete own[fieldKeyOf(field.id)];
  return { ...f, datasets: { ...f.datasets, [ds]: own } };
}

/** A searchable list to pick a filter's values from, ticked when chosen. */
function ValuePicker({
  label,
  options,
  selected,
  multi,
  onChange,
}: {
  label: string;
  options: Array<{ value: string; label: string }>;
  selected: string[];
  multi: boolean;
  onChange: (values: string[]) => void;
}) {
  return (
    <Command>
      <CommandInput
        placeholder={`Look for ${label.toLowerCase()}`}
        aria-label={`Look for ${label.toLowerCase()}`}
      />
      <CommandList>
        <CommandEmpty>Nothing matches.</CommandEmpty>
        <CommandGroup>
          {options.map((o) => {
            const on = selected.includes(o.value);
            return (
              <CommandItem
                key={o.value}
                value={o.label}
                data-checked={on}
                onSelect={() =>
                  onChange(
                    !multi
                      ? [o.value]
                      : on
                        ? selected.filter((v) => v !== o.value)
                        : [...selected, o.value],
                  )
                }
              >
                {o.label}
              </CommandItem>
            );
          })}
        </CommandGroup>
      </CommandList>
    </Command>
  );
}

const chipClass =
  "bg-card inline-flex h-8 max-w-full items-stretch overflow-hidden rounded-md border text-sm shadow-xs";
/*
  The comparison chip, told apart from the date chip by the same means the
  charts use to tell the two periods apart: dashed and recessive, not a
  second hue.

  A colour would have had to mean something. Every hue on this bar is already
  spoken for -- the operators' identities, the diverging scale's direction --
  and a chip in a fourth colour would be a filter that looks like a category.
  Dashed and sunk into the background is what "previous" looks like on every
  card below it: the tick behind a bar, the faded line behind a series. The
  bar now says it the same way.
*/
const compareChipClass =
  "bg-muted/40 text-muted-foreground inline-flex h-8 max-w-full items-stretch overflow-hidden rounded-md border border-dashed text-sm";
const chipPartClass =
  "hover:bg-muted focus-visible:ring-ring inline-flex min-w-0 items-center gap-1.5 px-2.5 transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset";

/**
 * The report's filters, in one row above the canvas. The date is always there;
 * every other filter is added with "Add filter" and stays as a chip, which
 * reopens its values on click and goes with its ×. A dataset's own filters are
 * marked with the dataset's name, so it is plain which charts they touch.
 */
function ReportFilterBar({
  filters,
  values,
  onChange,
}: {
  filters: Filters;
  /** Per dataset and field key, the values its feed holds. */
  values: Partial<Record<DatasetId, Record<string, string[]>>>;
  onChange: (f: Filters) => void;
}) {
  const [open, setOpen] = React.useState<string | null>(null);
  // A field just picked in "Add filter", shown as a chip before it has values.
  const [draft, setDraft] = React.useState<string | null>(null);
  const period = filters.period ? PERIODS[filters.period] : null;
  const range = rangeOf(filters);
  const prev = previousPeriod({ from: range.from, to: range.to });
  const prevHasData = prev.from >= ALL_DATES.from;
  // Shown once set, or while "Add filter" has it being picked.
  const showDate = Boolean(period) || draft === "date";
  const applied = appliedFilters(filters);
  const shown = FILTER_FIELDS.filter(
    (f) => applied.some((a) => a.id === f.id) || f.id === draft,
  );
  const addable = FILTER_FIELDS.filter((f) => !shown.includes(f));
  const pick = (id: string) => {
    setDraft(id);
    // After the "Add filter" popover has closed, so the two do not fight
    // over focus.
    requestAnimationFrame(() => setOpen(id));
    setOpen(null);
  };

  const optionsOf = (field: FilterFieldDef) =>
    field.id === "slice"
      ? Object.entries(SLICES).map(([value, s]) => ({ value, label: s.label }))
      : field.id === "zone"
        ? Object.entries(ZONES).map(([value, z]) => ({ value, label: z.label }))
        : (values[field.dataset!]?.[fieldKeyOf(field.id)] ?? []).map((v) => ({
            value: v,
            label: valueLabel(fieldKeyOf(field.id), v),
          }));

  const openChange = (id: string) => (next: boolean) => {
    setOpen(next ? id : null);
    if (!next && id === draft) setDraft(null);
  };

  return (
    <div
      role="group"
      aria-label="Dashboard filters"
      data-slot="report-filters"
      className="flex flex-wrap items-center gap-2"
    >
      {showDate ? (
        <span className={chipClass}>
          <Popover open={open === "date"} onOpenChange={openChange("date")}>
            <PopoverTrigger
              render={<button type="button" className={chipPartClass} />}
              aria-label={`Date: ${period?.label ?? "Choose…"}. Change`}
            >
              <Calendar
                className="text-muted-foreground size-4 shrink-0"
                aria-hidden
              />
              <span className="min-w-0 truncate">
                <span className="text-muted-foreground">Date: </span>
                <span className="font-medium">
                  {period?.label ?? "Choose…"}
                </span>
              </span>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-60 p-0">
              <ValuePicker
                label="Date"
                multi={false}
                options={Object.entries(PERIODS).map(([value, p]) => ({
                  value,
                  label: p.label,
                }))}
                selected={filters.period ? [filters.period] : []}
                onChange={([v]) => {
                  if (v) onChange({ ...filters, period: v as PeriodKey });
                  setDraft(null);
                  setOpen(null);
                }}
              />
            </PopoverContent>
          </Popover>
          <button
            type="button"
            aria-label="Remove date filter"
            onClick={() => {
              setDraft(null);
              // A comparison needs the period it compares; it goes too.
              onChange({ ...filters, period: undefined, compare: false });
            }}
            className={cn(chipPartClass, "shrink-0 border-l px-1.5")}
          >
            <X className="size-3.5" aria-hidden />
          </button>
        </span>
      ) : null}

      {!period ? null : filters.compare ? (
        <span className={compareChipClass}>
          <span className="inline-flex min-w-0 items-center gap-1.5 px-2.5">
            <span>Compared with:</span>
            <span className="text-foreground truncate font-medium">
              {rangeLabel(prev.from, prev.to)}
            </span>
            {prevHasData ? null : (
              <span className="text-muted-foreground truncate text-xs">
                · no data before Sep 1
              </span>
            )}
          </span>
          <button
            type="button"
            aria-label="Remove compare"
            onClick={() => onChange({ ...filters, compare: false })}
            className={cn(chipPartClass, "shrink-0 border-l px-1.5")}
          >
            <X className="size-3.5" aria-hidden />
          </button>
        </span>
      ) : (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onChange({ ...filters, compare: true })}
        >
          <Plus data-icon="inline-start" />
          Compare
        </Button>
      )}

      {shown.map((field) => {
        const selected = filterValues(filters, field);
        const ds = field.dataset ? DATASETS[field.dataset] : null;
        const Icon = field.icon;
        const value = selected.length
          ? field.dataset
            ? valuesLabel(fieldKeyOf(field.id), selected)
            : (applied.find((a) => a.id === field.id)?.value ?? "")
          : "Choose…";
        return (
          <span key={field.id} className={chipClass}>
            <Popover
              open={open === field.id}
              onOpenChange={openChange(field.id)}
            >
              <PopoverTrigger
                render={<button type="button" className={chipPartClass} />}
                aria-label={`${ds ? `${ds.short} ` : ""}${field.label}: ${value}. Change`}
              >
                <Icon
                  className="text-muted-foreground size-4 shrink-0"
                  aria-hidden
                />
                {/* One line that truncates as a whole, so on a phone the parts do
                    not squeeze the value to a letter; there the field's name
                    gives way first, and the values say what it is. */}
                <span className="min-w-0 truncate">
                  <span className="text-muted-foreground">
                    {ds ? `${ds.short} · ` : ""}
                    <span className={ds ? "hidden sm:inline" : undefined}>
                      {field.label}:{" "}
                    </span>
                  </span>
                  <span className="font-medium">{value}</span>
                </span>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-64 p-0">
                {ds ? (
                  <p className="text-muted-foreground border-b px-3 py-2 text-xs">
                    Only charts from {ds.label}
                  </p>
                ) : null}
                <ValuePicker
                  label={field.label}
                  multi={field.multi}
                  options={optionsOf(field)}
                  selected={selected}
                  onChange={(next) => {
                    onChange(withFilterValues(filters, field, next));
                    if (!field.multi) setOpen(null);
                  }}
                />
              </PopoverContent>
            </Popover>
            <button
              type="button"
              aria-label={`Remove ${ds ? `${ds.short} ` : ""}${field.label} filter`}
              onClick={() => {
                if (field.id === draft) setDraft(null);
                onChange(withFilterValues(filters, field, []));
              }}
              className={cn(chipPartClass, "shrink-0 border-l px-1.5")}
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </span>
        );
      })}

      {addable.length || !showDate ? (
        <Popover open={open === "add"} onOpenChange={openChange("add")}>
          <PopoverTrigger
            render={
              <Button
                variant="outline"
                size="sm"
                className="border-dashed shadow-none"
              />
            }
          >
            <ListFilter data-icon="inline-start" />
            Add filter
          </PopoverTrigger>
          <PopoverContent align="start" className="w-64 p-0">
            <Command>
              <CommandInput
                placeholder="Look for a filter"
                aria-label="Look for a filter"
              />
              <CommandList>
                <CommandEmpty>Nothing matches.</CommandEmpty>
                {[null, ...DATASET_IDS].map((ds) => {
                  const items = addable.filter((f) => f.dataset === ds);
                  const withDate = ds === null && !showDate;
                  if (!items.length && !withDate) return null;
                  return (
                    <CommandGroup
                      key={ds ?? "overall"}
                      heading={ds ? DATASETS[ds].label : "All datasets"}
                    >
                      {withDate ? (
                        <CommandItem
                          value="All Date"
                          onSelect={() => pick("date")}
                        >
                          <Calendar aria-hidden />
                          Date
                        </CommandItem>
                      ) : null}
                      {items.map((f) => {
                        const Icon = f.icon;
                        return (
                          <CommandItem
                            key={f.id}
                            value={`${ds ? DATASETS[ds].label : "All"} ${f.label}`}
                            onSelect={() => pick(f.id)}
                          >
                            <Icon aria-hidden />
                            {f.label}
                          </CommandItem>
                        );
                      })}
                    </CommandGroup>
                  );
                })}
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      ) : null}

      {applied.length || filters.period ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setDraft(null);
            onChange(DEFAULT_FILTERS);
          }}
        >
          Clear all
        </Button>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Report                                                                      */
/* -------------------------------------------------------------------------- */

function ExportReportDialog({
  open,
  onOpenChange,
  title,
  aiAnalysis,
  onExport,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  aiAnalysis: boolean;
  onExport: (name: string) => void;
}) {
  const [name, setName] = React.useState(title);
  React.useEffect(() => {
    if (open) setName(title);
  }, [open, title]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form
          className="contents"
          onSubmit={(e) => {
            e.preventDefault();
            onExport(name.trim() || title);
            onOpenChange(false);
          }}
        >
          <DialogHeader>
            <DialogTitle>Export report</DialogTitle>
            {aiAnalysis ? (
              <DialogDescription>
                This report will include AI-written analysis. You can turn this
                off in Settings → Security.
              </DialogDescription>
            ) : null}
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="export-name">File name</FieldLabel>
            <Input
              id="export-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <DialogFooter>
            <DialogClose
              render={
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              }
            />
            <Button type="submit">Export report</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ReportView({
  navSlot,
  report,
  states,
  styles,
  aiAnalysis,
  filterDisplay,
  onBack,
  onChange,
  onRetry,
  onExport,
}: {
  /**
   * The shell's own control. The band draws it on every screen of the tool,
   * so opening a dashboard does not take away the way out of the tool.
   */
  navSlot?: React.ReactNode;
  report: Report;
  states: DatasetStates;
  styles: Record<string, CategoryStyle>;
  aiAnalysis: boolean;
  filterDisplay: FilterDisplay;
  onBack: () => void;
  onChange: (r: Report) => void;
  onRetry: (id: DatasetId) => void;
  onExport: (name: string) => void;
}) {
  const data = useReportData(states, report.filters, styles);
  const values = React.useMemo(
    () =>
      Object.fromEntries(
        DATASET_IDS.map((id) => {
          const st = states[id];
          return [id, st.status === "ready" ? st.values : {}];
        }),
      ),
    [states],
  );
  // Only datasets this report reads: a broken feed no chart uses is no news.
  const used = new Set(report.widgets.map(datasetOf));
  const failed = DATASET_IDS.filter(
    (id) => states[id].status === "error" && used.has(id),
  );
  const [exporting, setExporting] = React.useState(false);
  // The toolbar's `+` has nothing to add any more; it drives the canvas's
  // cursor instead, so it has to reach into it.
  const canvasRef = React.useRef<ReportCanvasHandle>(null);
  const [exported, setExported] = React.useState<string | null>(null);

  // The text placed last, focused with its heading selected once it mounts.
  const [autoSelectId, setAutoSelectId] = React.useState<string | null>(null);

  const setWidgets = (widgets: Widget[]) => onChange({ ...report, widgets });
  return (
    <>
      {/* The editor's first row. It was already the band's own controls at the
          band's own sizes, in a `<header>` inside the measure; it is now the
          band itself, so it sticks over the canvas as you scroll and carries
          the shell's control like every other screen in every other tool. */}
      <ToolBand
        nav={navSlot}
        actions={
          <>
            {/* V2: this used to insert a widget. It now only takes you to the
                first free cell, which is why the cell explains itself when you
                arrive. */}
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Go to the first free cell"
                    onClick={() => canvasRef.current?.goToFreeCell()}
                  >
                    <Plus />
                  </Button>
                }
              />
              <TooltipContent>Go to the first free cell</TooltipContent>
            </Tooltip>
            <Button onClick={() => setExporting(true)}>
              <WandSparkles data-icon="inline-start" />
              Export report
            </Button>
          </>
        }
      >
        <ToolBandBack label="dashboards" onClick={onBack} />
        {/* The page's heading, renamed in place: text until it is clicked.
            `ToolBandTitle` carries the size — it was `text-xl` here and
            `text-base` on the list, so the row grew as you opened a
            dashboard. It had a 12rem floor as well, bought by letting the
            actions wrap under the name on a phone. The band is one 56px line
            and does not wrap, so a floor can only push the actions off the
            right edge: measured at 390px, 100px of the row hung outside the
            block and `Export report` could not be reached. The name is the
            one flexible thing in the row and everything else is `shrink-0`,
            so the name is what gives. */}
        <ToolBandTitle className="flex-1 overflow-visible">
          <InlineEdit
            variant="title"
            label="dashboard name"
            value={report.title}
            placeholder="Untitled dashboard"
            onValueChange={(next) => {
              if (next) onChange({ ...report, title: next });
            }}
            // Not pulled left into the back button's gap, as it would be at
            // the start of a line, so the hover box clears the button.
            className="ml-0 max-w-xl"
          />
        </ToolBandTitle>
      </ToolBand>
      <div className="space-y-4 p-4 md:p-6">
        <ReportFilterBar
          filters={report.filters}
          values={values}
          onChange={(filters) => onChange({ ...report, filters })}
        />

        {failed.map((id) => (
          <Alert key={id} variant="destructive">
            <TriangleAlert />
            <AlertTitle>Couldn&apos;t load the {DATASETS[id].noun}</AlertTitle>
            <AlertDescription>
              {DATASETS[id].label} didn&apos;t load, so its charts are empty.
              Nothing was changed.
            </AlertDescription>
            <AlertAction>
              <Button variant="outline" size="xs" onClick={() => onRetry(id)}>
                Try again
              </Button>
            </AlertAction>
          </Alert>
        ))}

        {exported ? (
          <Alert>
            <WandSparkles />
            <AlertTitle>Exporting “{exported}”</AlertTitle>
            <AlertDescription>
              The file will download when it is ready.
            </AlertDescription>
            <AlertAction>
              <Button variant="ghost" size="xs" onClick={() => setExported(null)}>
                Dismiss
              </Button>
            </AlertAction>
          </Alert>
        ) : null}

        <div className="@container min-w-0">
          <ReportCanvas
            ref={canvasRef}
            widgets={report.widgets}
            data={data}
            filters={report.filters}
            filterDisplay={filterDisplay}
            autoSelectId={autoSelectId}
            onPlacedText={setAutoSelectId}
            onChange={setWidgets}
          />
        </div>

        <ExportReportDialog
          open={exporting}
          onOpenChange={setExporting}
          title={report.title}
          aiAnalysis={aiAnalysis}
          onExport={(name) => {
            setExported(name);
            onExport(name);
          }}
        />
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* List                                                                        */
/* -------------------------------------------------------------------------- */

const DASHBOARD_COLUMNS: ViewColumn[] = [
  { id: "name", label: "Name", locked: true },
  { id: "createdBy", label: "Created by" },
  { id: "created", label: "Created" },
  { id: "updated", label: "Last update" },
];

function ReportList({
  navSlot,
  reports,
  status,
  onRetry,
  onOpen,
  onCreate,
  onDuplicate,
  onDelete,
}: {
  navSlot?: React.ReactNode;
  reports: Report[];
  status: "ready" | "loading" | "error";
  onRetry?: () => void;
  onOpen: (id: string) => void;
  onCreate: () => void;
  onDuplicate: (r: Report) => void;
  onDelete: (r: Report) => void;
}) {
  const [query, setQuery] = React.useState("");
  const [dir, setDir] = React.useState<"desc" | "asc">("desc");
  const [deleting, setDeleting] = React.useState<Report | null>(null);
  const view = useTableView(DASHBOARD_COLUMNS, {
    selection: true,
    dates: true,
  });
  const selecting = view.selecting;
  const [selected, setSelected] = React.useState<string[]>([]);
  // Tick boxes put away take their ticks with them.
  React.useEffect(() => {
    if (!selecting) setSelected([]);
  }, [selecting]);
  /** The ticked dashboards, waiting on the confirmation. */
  const [deletingMany, setDeletingMany] = React.useState(false);

  const visible = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return reports
      .filter((r) => !q || r.title.toLowerCase().includes(q))
      .sort((a, b) =>
        dir === "desc"
          ? b.createdAt.localeCompare(a.createdAt)
          : a.createdAt.localeCompare(b.createdAt),
      );
  }, [reports, query, dir]);

  // A dashboard searched out from under a tick must not stay ticked, or
  // Delete would remove something the user can no longer see.
  React.useEffect(() => {
    setSelected((cur) => cur.filter((id) => visible.some((r) => r.id === id)));
  }, [visible]);

  const allTicked = visible.length > 0 && selected.length === visible.length;
  const someTicked = selected.length > 0 && !allTicked;

  return (
    <>
      {/* The tool's name and the one thing this view makes. "Here's a list of
          all your dashboards" does not travel into the band: it says what the
          table below it already shows, and the band is on screen for the whole
          session. */}
      <ToolBand
        nav={navSlot}
        title="Dashboards"
        actions={
          <Button onClick={onCreate}>
            <Plus data-icon="inline-start" />
            Create dashboard
          </Button>
        }
      />
      <div className="mx-auto w-full max-w-6xl space-y-4 p-4 md:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <InputGroup className="min-w-48 flex-1">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search dashboards"
              aria-label="Search dashboards"
            />
          </InputGroup>
          <TableSettings {...view.settings} />
        </div>

        {selecting && selected.length > 0 ? (
          <SelectionBar count={selected.length} onClear={() => setSelected([])}>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeletingMany(true)}
            >
              <Trash2 data-icon="inline-start" />
              Delete
            </Button>
          </SelectionBar>
        ) : null}

        {status === "loading" ? (
          <div role="status" aria-label="Loading dashboards" className="space-y-2">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : status === "error" ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <TriangleAlert />
              </EmptyMedia>
              <EmptyTitle>Couldn&apos;t load your dashboards</EmptyTitle>
              <EmptyDescription>
                Something went wrong fetching them. Nothing was changed.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button variant="outline" onClick={onRetry}>
                Try again
              </Button>
            </EmptyContent>
          </Empty>
        ) : visible.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                {query ? <Search /> : <FilePlus2 />}
              </EmptyMedia>
              <EmptyTitle>{query ? "No results" : "No dashboards yet"}</EmptyTitle>
              <EmptyDescription>
                {query
                  ? `No dashboard matches “${query}”.`
                  : "Create one to put charts from your data side by side."}
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              {query ? (
                <Button variant="outline" onClick={() => setQuery("")}>
                  Clear search
                </Button>
              ) : (
                <Button onClick={onCreate}>
                  <Plus data-icon="inline-start" />
                  Create dashboard
                </Button>
              )}
            </EmptyContent>
          </Empty>
        ) : (
          <TableCard>
            <Table inset>
              <TableHeader>
                <TableRow>
                  {selecting ? (
                    <TableHead className="w-12">
                      <Checkbox
                        checked={allTicked}
                        indeterminate={someTicked}
                        onCheckedChange={() =>
                          setSelected(allTicked ? [] : visible.map((r) => r.id))
                        }
                        aria-label={
                          allTicked ? "Clear selection" : "Select every dashboard"
                        }
                      />
                    </TableHead>
                  ) : null}
                  <TableHead>Name</TableHead>
                  {view.shows("createdBy") ? (
                  <TableHead>Created by</TableHead>
                  ) : null}
                  {view.shows("created") ? (
                  <SortableTableHead
                    // The list is always sorted by this column, so `direction`
                    // is never undefined and the neutral glyph never shows --
                    // which is what `nextSort`'s docstring means by Dashboards
                    // staying on two states.
                    direction={dir}
                    onSort={() => setDir((d) => (d === "desc" ? "asc" : "desc"))}
                  >
                    Created
                  </SortableTableHead>
                  ) : null}
                  {view.shows("updated") ? (
                  <TableHead>Last update</TableHead>
                  ) : null}
                  <TableHead className="w-32 text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((r) => (
                  <TableRow
                    key={r.id}
                    data-state={selected.includes(r.id) ? "selected" : undefined}
                  >
                    {selecting ? (
                      <TableCell>
                        <Checkbox
                          checked={selected.includes(r.id)}
                          onCheckedChange={() =>
                            setSelected((cur) =>
                              cur.includes(r.id)
                                ? cur.filter((id) => id !== r.id)
                                : [...cur, r.id],
                            )
                          }
                          aria-label={`Select ${r.title}`}
                          // Not decoration: Tab scrolls a focused row flush with
                          // the workspace's edge, and the ring paints outside
                          // the box, so it would be cut.
                          className="scroll-my-1"
                        />
                      </TableCell>
                    ) : null}
                    <TableCell className="max-w-64">
                      {/* The name turns to the primary colour under the
                          pointer, as it does in every other list. It used to
                          underline here and nowhere else. */}
                      <button
                        type="button"
                        data-slot="report-link"
                        onClick={() => onOpen(r.id)}
                        className="hover:text-primary-ink focus-visible:ring-ring block max-w-full scroll-m-1 truncate rounded text-left font-medium focus-visible:ring-2 focus-visible:outline-none"
                      >
                        {r.title}
                      </button>
                    </TableCell>
                    {view.shows("createdBy") ? (
                    <TableCell>
                      <PersonCell name={r.creator.name} email={r.creator.email} />
                    </TableCell>
                    ) : null}
                    {view.shows("created") ? (
                    <TableCell className="text-muted-foreground">
                      <RelativeTime iso={r.createdAt} display={view.dates} />
                    </TableCell>
                    ) : null}
                    {view.shows("updated") ? (
                    <TableCell className="text-muted-foreground">
                      <RelativeTime iso={r.updatedAt} display={view.dates} />
                    </TableCell>
                    ) : null}
                    <TableCell>
                      <span className="flex items-center justify-end gap-0.5">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Delete ${r.title}`}
                          onClick={() => setDeleting(r)}
                        >
                          <Trash2 />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Duplicate ${r.title}`}
                          onClick={() => onDuplicate(r)}
                        >
                          <Copy />
                        </Button>
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableCard>
        )}

        <ConfirmDialog
          open={deletingMany}
          onOpenChange={(o) => {
            if (!o) setDeletingMany(false);
          }}
          title={`Delete ${selected.length} dashboard${selected.length === 1 ? "" : "s"}?`}
          description="The dashboards and their layouts are deleted for everyone. The data behind them is not touched."
          confirmLabel="Delete dashboards"
          destructive
          onConfirm={() => {
            for (const r of reports) if (selected.includes(r.id)) onDelete(r);
            setSelected([]);
            setDeletingMany(false);
          }}
        />

        <ConfirmDialog
          open={deleting !== null}
          onOpenChange={(o) => {
            if (!o) setDeleting(null);
          }}
          title={`Delete “${deleting?.title ?? ""}”?`}
          description="The dashboard and its layout are deleted for everyone. The data behind it is not touched."
          confirmLabel="Delete dashboard"
          destructive
          onConfirm={() => {
            if (deleting) onDelete(deleting);
            setDeleting(null);
          }}
        />
      </div>
    </>
  );
}

/**
 * The grid's moving parts. react-grid-layout positions items inline; these
 * rules only animate them, draw the placeholder that shows where a dragged
 * card will land, and draw the resize corner.
 */
const REPORT_CSS = `
@keyframes report-load { from { transform: translateX(-100%) } to { transform: translateX(300%) } }
@keyframes report-flash { 0% { box-shadow: 0 0 0 0 color-mix(in oklab, var(--primary) 55%, transparent) } 100% { box-shadow: 0 0 0 14px transparent } }
.report-rgl { pointer-events: none; }
.report-rgl > .react-grid-item { pointer-events: auto; transition: transform 200ms ease, width 200ms ease, height 200ms ease; }
.report-rgl > .react-grid-item.react-draggable-dragging { transition: none; z-index: 30; }
.report-rgl > .react-grid-item.react-draggable-dragging > section { box-shadow: 0 18px 40px -12px rgb(0 0 0 / 0.45); transform: rotate(0.6deg) scale(1.01); }
.report-rgl > .react-grid-item.resizing { transition: none; z-index: 30; }
.report-rgl > .react-grid-placeholder { background: color-mix(in oklab, var(--primary) 12%, transparent); border: 2px dashed var(--primary); border-radius: 0.75rem; opacity: 1; z-index: 5; transition-duration: 120ms; }
.report-rgl .report-resize { position: absolute; right: 2px; bottom: 2px; width: 18px; height: 18px; cursor: se-resize; z-index: 20; opacity: 0; transition: opacity 150ms; }
.report-rgl .report-resize::after { content: ""; position: absolute; right: 4px; bottom: 4px; width: 7px; height: 7px; border-right: 2px solid var(--muted-foreground); border-bottom: 2px solid var(--muted-foreground); border-bottom-right-radius: 2px; }
.report-rgl > .react-grid-item:hover .report-resize, .report-rgl > .react-grid-item.resizing .report-resize { opacity: 1; }
.report-flash > section { animation: report-flash 1.2s ease-out 1; }
@media (prefers-reduced-motion: reduce) {
  [data-slot=report-loading] > div { animation: none !important; width: 100% !important; opacity: .6; }
  .report-rgl > .react-grid-item, .report-rgl > .react-grid-placeholder { transition: none !important; }
  .report-flash > section { animation: none; }
  .report-rgl > .react-grid-item.react-draggable-dragging > section { transform: none; }
}
`;

/* -------------------------------------------------------------------------- */
/* Workspace                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Dashboards: a table of saved dashboards, each a grid of charts over the
 * Lisbon trips feed with filters that apply to all of them.
 *
 * Laid out after the product's dashboards. In a dashboard: an editable name,
 * Export report, and a filter bar -- the date, and filters added one at a time,
 * either on every dataset (time, zone) or on one dataset's charts only. Empty
 * cells add a chart from the library or a text section. Each chart names its
 * dataset and the filters it is under; its menu edits how it is drawn,
 * refreshes it, exports it as CSV or PNG, or deletes it.
 *
 * `status` is how the dashboard catalogue itself is doing; the host owns that
 * fetch. The datasets the charts draw from are fetched here, once each. Export
 * report hands the chosen name to `onExportReport`: producing the file is the
 * host's job.
 */
export function DashboardWorkspace({
  className,
  navSlot,
  reports: initial = SAMPLE_REPORTS,
  tripsUrl = DATASETS.trips.url,
  eventsUrl = DATASETS.events.url,
  infringementsUrl = DATASETS.infringements.url,
  status = "ready",
  currentUser = { name: "You", email: "" },
  aiAnalysis = true,
  filterDisplay = "count",
  onRetry,
  onSave,
  onExportReport,
}: {
  className?: string;
  /**
   * The shell's own control -- hiding its navigation. Drawn first in the band
   * of every view, the list and the editor alike, so it is in one place
   * whatever the tool is showing. A block standing on its own passes nothing
   * and the band's first slot collapses.
   */
  navSlot?: React.ReactNode;
  reports?: Report[];
  /** The MDS trips CSV the trips charts read. */
  tripsUrl?: string;
  /** The MDS fleet-events CSV the event charts read. */
  eventsUrl?: string;
  /** The parking infringements CSV the infringement charts read. */
  infringementsUrl?: string;
  status?: "ready" | "loading" | "error";
  /** Credited as the creator of reports made or duplicated here. */
  currentUser?: Person;
  /** Whether an export includes AI-written analysis, which its dialog then says. */
  aiAnalysis?: boolean;
  /** How each chart shows the filters only it is under. */
  filterDisplay?: FilterDisplay;
  onRetry?: () => void;
  /** Called after any change to a report: its name, filters or charts. */
  onSave?: (report: Report) => void;
  onExportReport?: (report: Report, name: string) => void;
}) {
  const [reports, setReports] = React.useState(initial);
  const [openId, setOpenId] = React.useState<string | null>(null);
  const rootRef = React.useRef<HTMLDivElement>(null);

  const trips = useDataset(DATASETS.trips, tripsUrl);
  const events = useDataset(DATASETS.events, eventsUrl);
  const infringements = useDataset(DATASETS.infringements, infringementsUrl);
  const states: DatasetStates = React.useMemo(
    () => ({
      trips: trips.state,
      events: events.state,
      infringements: infringements.state,
    }),
    [trips.state, events.state, infringements.state],
  );
  const feeds = { trips, events, infringements };
  const retry = (id: DatasetId) => feeds[id].retry();
  const saved = useOperatorStyles();
  // Operators in the trips feed's order, then any only the other feed has.
  const operators = React.useMemo(
    () => [
      ...new Set(
        DATASET_IDS.flatMap((id) => {
          const st = states[id];
          return st.status === "ready" ? (st.values.operator ?? []) : [];
        }),
      ),
    ],
    [states],
  );
  const styles = React.useMemo(
    // The operators' shipped badges, under anything set in the data hub, so a
    // report's colours match the map the reader came from.
    () => resolveStyles(operators, saved, operatorStyles(operators)),
    [operators, saved],
  );

  const open = (id: string | null) => {
    setOpenId(id);
    // Each view starts at its top, not wherever the last one was scrolled to.
    rootRef.current?.scrollTo({ top: 0 });
  };

  const commit = (report: Report) => {
    const next = { ...report, updatedAt: new Date().toISOString() };
    setReports((all) =>
      all.some((r) => r.id === next.id)
        ? all.map((r) => (r.id === next.id ? next : r))
        : [next, ...all],
    );
    onSave?.(next);
    return next;
  };

  const current = reports.find((r) => r.id === openId);

  return (
    <div
      ref={rootRef}
      data-slot="dashboard-workspace"
      className={cn(
        // Same envelope as the other workspace blocks, so the docs page does not
        // jump when one replaces another.
        "bg-background relative h-[max(480px,75svh)] w-full overflow-auto rounded-xl border border-border md:h-[700px] lg:h-[760px]",
        className,
      )}
    >
      {/* The loading line's sweep, the grid's motion and its placeholder, in the
          DS's own tokens rather than react-grid-layout's stylesheet. All of it
          holds still for anyone who asked for less motion. */}
      <style>{REPORT_CSS}</style>
      {current ? (
        <ReportView
          navSlot={navSlot}
          report={current}
          states={states}
          styles={styles}
          aiAnalysis={aiAnalysis}
          filterDisplay={filterDisplay}
          onBack={() => open(null)}
          onChange={commit}
          onRetry={retry}
          onExport={(name) => onExportReport?.(current, name)}
        />
      ) : (
        <ReportList
          navSlot={navSlot}
          reports={reports}
          status={status}
          onRetry={onRetry}
          onOpen={open}
          onCreate={() => {
            const now = new Date().toISOString();
            const r = commit({
              id: newId("report"),
              title: "New dashboard",
              creator: currentUser,
              createdAt: now,
              updatedAt: now,
              filters: DEFAULT_FILTERS,
              widgets: [],
            });
            open(r.id);
          }}
          onDuplicate={(r) => {
            const now = new Date().toISOString();
            commit({
              ...r,
              id: newId("report"),
              title: `Copy of ${r.title}`,
              creator: currentUser,
              createdAt: now,
              widgets: r.widgets.map((w) => ({ ...w, id: newId("w") })),
            });
          }}
          onDelete={(r) =>
            setReports((all) => all.filter((x) => x.id !== r.id))
          }
        />
      )}
    </div>
  );
}

export default DashboardWorkspace;
