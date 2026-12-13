"use client";

/**
 * Control, rebuilt from the product rather than from an idea of it.
 *
 * The arrangement is Cityscope's own: a map that fills the window, the city's
 * counts at the top left, the fleet's headline numbers across the bottom of
 * the map, and a table of devices docked under it that the divider resizes.
 * Everything inside that arrangement is the design system's -- its tokens,
 * its table, its column heads, its floating panel, its map furniture -- and
 * the places where it departs from the product are deliberate:
 *
 * 1. **The rail has a surface.** In the product the word "Control" and the
 *    three status counts stand directly on the basemap, and over Bordeaux's
 *    pale streets they are legible by luck. A panel costs nothing and holds
 *    on satellite.
 * 2. **The counts are labelled.** A teal square and the number 3,038 asks the
 *    reader to remember which colour means what. The label is three words.
 * 3. **No blue.** The product's accents are a browser-default blue that
 *    belongs to no system; here selection is the brand's own ink, and the
 *    availability triad is the feedback palette the rest of the product
 *    already uses for success, warning and danger.
 * 4. **The headline numbers do something.** Three tiles sitting there with a
 *    ring around one of them implied a choice that nothing acted on. Here the
 *    choice is what the map is coloured by, which is the only question those
 *    three numbers can actually answer between them.
 */

import * as React from "react";
import type { Map as MapLibreMap } from "maplibre-gl";
import {
  Bike,
  Car,
  ChevronRight,
  Copy,
  Crosshair,
  Eye,
  EyeOff,
  GripHorizontal,
  Layers,
  Search,
  X,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/registry/vianova/ui/button";
import { Input } from "@/registry/vianova/ui/input";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/registry/vianova/ui/collapsible";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/registry/vianova/ui/table";
import {
  StatusBadge,
  type StatusTone,
} from "@/registry/vianova/patterns/status-badge";
import type { SortDirection } from "@/registry/vianova/patterns/table-card";
import { ColumnHeadFilter } from "@/registry/vianova/product/column-head-filter";
import {
  FloatingPanel,
  FloatingPanelBody,
  FloatingPanelHeader,
  FloatingPanelTitle,
} from "@/registry/vianova/product/floating-panel";
import { MapCanvas } from "@/registry/vianova/product/map-canvas";
import { MapControls } from "@/registry/vianova/product/map-controls";
import { BasemapSwitcher } from "@/registry/vianova/product/basemap-switcher";
import {
  RuleTypeIcon,
  ruleTypeColor,
} from "@/registry/vianova/product/rule-type-icon";
import {
  BASEMAP_BY_ID,
  DEFAULT_BASEMAP_ID,
  type BasemapId,
} from "@/registry/vianova/lib/basemaps";
import {
  useCategoryPointLayer,
  type CategoryPoint,
} from "@/registry/vianova/hooks/use-category-point-layer";
import type { CategoryStyle } from "@/registry/vianova/lib/category-style";
import { resolveCssColor } from "@/registry/vianova/lib/css-color";
import { cn } from "@/registry/vianova/lib/utils";

import { Moped, Scooter } from "../_city/fleet-icons";
import {
  CENTER,
  REGULATION_SEEDS,
  REGULATION_TYPES,
  RULE_TYPE_KEY,
  ZOOM,
  ringOf,
  type RegulationType,
} from "../_city/bordeaux";
import {
  AVAILABILITY,
  AVAILABILITY_LABEL,
  DEVICES,
  FLEET_SIZE,
  PROVIDER_STYLES,
  STATUSES,
  STATUS_BUCKET,
  availabilityOf,
  breachOf,
  bucketOf,
  sinceLabel,
  tally,
  type Availability,
  type Device,
  type DeviceStatus,
  type DeviceType,
} from "./fleet";

/* -------------------------------------------------------------------------- */
/* Constants                                                                    */
/* -------------------------------------------------------------------------- */

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const WORKER_URL = `${BASE_PATH}/maplibre/maplibre-gl-worker.mjs`;

const POINT_ID = "control-v2-devices";
const ZONE_ID = "control-v2-zones";

/**
 * Smaller than the workspace's dots, because there are three hundred times as
 * many of them: at 8px a fleet this size is a single sheet of colour and the
 * streets under it are gone.
 */
const POINT_RADIUS = 4.5;
/**
 * And the logos stay away until the map is down to a few streets. A badge per
 * device at city zoom is 3,658 images fighting for the same pixels, which
 * tells a reader less than the dots do.
 */
const LOGO_ZOOM = 15.5;

/** The gutter everything floating on the map shares. */
const GUTTER = 16;

/** How tall the table pane opens to, and the bounds the divider keeps it in. */
const PANE_OPEN = 260;
const PANE_MIN = 96;

/** How many rows are drawn at once. The count line always says the truth. */
const PAGE = 200;

const TYPE_ICON: Record<DeviceType, LucideIcon> = {
  scooter: Scooter,
  moped: Moped,
  bike: Bike,
  car: Car,
};

/** The feedback palette, which the three buckets are already shaped like. */
const BUCKET_TONE: Record<Availability, StatusTone> = {
  available: "success",
  reserved: "warning",
  unavailable: "destructive",
};

/** The same three, as the CSS variables MapLibre has to be handed in hex. */
const BUCKET_VAR: Record<Availability, string> = {
  available: "--success",
  reserved: "--warning",
  unavailable: "--destructive",
};

/** The same three again, as the classes the bars and the rail swatches use. */
const BUCKET_FILL: Record<Availability, string> = {
  available: "bg-success",
  reserved: "bg-warning",
  unavailable: "bg-destructive",
};

const BUCKET_FALLBACK: Record<Availability, string> = {
  available: "#15803d",
  reserved: "#b45309",
  unavailable: "#b91c1c",
};

/** What the map is coloured by, which is what the headline tiles choose. */
type Metric = "fleet" | "availability" | "infringements";

const METRIC_LABEL: Record<Metric, string> = {
  fleet: "Fleet size",
  availability: "Availability",
  infringements: "Infringements",
};

/* -------------------------------------------------------------------------- */
/* Small pieces                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * A bar made of the parts that add up to the number above it.
 *
 * The product draws one of these under each headline figure, and it is the
 * best thing on that screen: a percentage and the shape of what makes it, in
 * the same glance. Segments under 1% are still drawn at 2px, because a
 * segment that vanishes reads as a category that does not exist.
 */
type Part = {
  key: string;
  value: number;
  label: string;
  /** A token class, for the colours the theme owns. */
  className?: string;
  /** A fixed hex, for the colours an operator owns. */
  color?: string;
};

function SplitBar({ parts, className }: { parts: Part[]; className?: string }) {
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  if (total <= 0) return null;
  return (
    <div
      className={cn("flex h-1.5 gap-px overflow-hidden rounded-full", className)}
    >
      {parts.map((part) =>
        part.value <= 0 ? null : (
          <span
            key={part.key}
            title={`${part.label}: ${part.value.toLocaleString("en")}`}
            className={cn("min-w-0.5", part.className)}
            /*
             * Rounded, and a class wherever the colour is the theme's.
             * Both are hydration: the browser normalises an inline width to
             * six significant digits, and a CSS variable resolved during
             * render reads as its fallback on the server and as the real
             * value in the client, so React finds two different trees.
             */
            style={{
              width: `${((part.value / total) * 100).toFixed(4)}%`,
              backgroundColor: part.color,
            }}
          />
        ),
      )}
    </div>
  );
}

/**
 * One headline number, and the choice it stands for.
 *
 * Not `StatTile`: that one is a number with a period-over-period delta, and
 * nothing here is being compared to last week. This is a number with its own
 * composition under it, and it is a control -- which is the whole departure
 * from the product, where the ring around one tile was decoration.
 */
function MetricTile({
  label,
  value,
  unit,
  parts,
  chosen,
  onChoose,
}: {
  label: string;
  value: string;
  unit?: string;
  parts: Part[];
  chosen: boolean;
  onChoose: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onChoose}
      aria-pressed={chosen}
      className={cn(
        "bg-card/95 pointer-coarse:min-h-11 flex w-44 flex-col gap-1.5 rounded-xl border px-3 py-2 text-left shadow-lg backdrop-blur transition-colors",
        chosen
          ? "border-primary-ink ring-primary-ink/30 ring-2"
          : "hover:border-foreground/25",
      )}
    >
      <span className="text-muted-foreground text-[11px] font-medium tracking-wide uppercase">
        {label}
      </span>
      <span className="flex items-baseline gap-0.5">
        <span className="text-primary-ink text-xl leading-none font-semibold tabular-nums">
          {value}
        </span>
        {unit ? (
          <span className="text-muted-foreground text-xs">{unit}</span>
        ) : null}
      </span>
      <SplitBar parts={parts} />
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* The screen                                                                   */
/* -------------------------------------------------------------------------- */

export default function ControlV2Page() {
  const [map, setMap] = React.useState<MapLibreMap | null>(null);
  const [epoch, setEpoch] = React.useState(0);
  const [basemap, setBasemap] = React.useState<BasemapId>(DEFAULT_BASEMAP_ID);

  /** Which of the three buckets the whole screen is narrowed to. */
  const [bucket, setBucket] = React.useState<Availability | null>(null);
  const [metric, setMetric] = React.useState<Metric>("availability");
  const [query, setQuery] = React.useState("");

  /** The column filters, empty meaning every value, as the DS has it. */
  const [providers, setProviders] = React.useState<string[]>([]);
  const [types, setTypes] = React.useState<string[]>([]);
  const [statuses, setStatuses] = React.useState<string[]>([]);
  const [sort, setSort] = React.useState<{
    column: "plate" | "since";
    direction: SortDirection;
  }>({ column: "since", direction: "asc" });

  const [layersOpen, setLayersOpen] = React.useState(false);
  const [showDevices, setShowDevices] = React.useState(true);
  const [showRules, setShowRules] = React.useState<RegulationType[]>([
    ...REGULATION_TYPES,
  ]);

  const [picked, setPicked] = React.useState<Device | null>(null);

  /* ---------------------------------------------------------------------- */
  /* What the screen is showing                                              */
  /* ---------------------------------------------------------------------- */

  const rows = React.useMemo(() => {
    const needle = query.trim().toUpperCase();
    const kept = DEVICES.filter((device) => {
      if (bucket && bucketOf(device) !== bucket) return false;
      if (metric === "infringements" && breachOf(device) === null) return false;
      if (providers.length && !providers.includes(device.provider)) return false;
      if (types.length && !types.includes(device.type)) return false;
      if (statuses.length && !statuses.includes(device.status)) return false;
      if (needle && !device.plate.includes(needle)) return false;
      return true;
    });
    const way = sort.direction === "asc" ? 1 : -1;
    return kept.sort((a, b) =>
      sort.column === "plate"
        ? a.plate.localeCompare(b.plate) * way
        : (a.since - b.since) * way,
    );
  }, [bucket, metric, providers, types, statuses, query, sort]);

  const counts = React.useMemo(() => tally(DEVICES), []);
  const breaching = React.useMemo(
    () => DEVICES.filter((device) => breachOf(device) !== null).length,
    [],
  );

  /* ---------------------------------------------------------------------- */
  /* The map                                                                  */
  /* ---------------------------------------------------------------------- */

  /**
   * What a dot is coloured by, which the headline tiles choose.
   *
   * One hook, three answers: the category a point carries is simply a
   * different field per metric, so switching does not rebuild the layer with
   * a different shape -- it hands the same layer a different word.
   */
  const points: CategoryPoint[] = React.useMemo(
    () =>
      showDevices
        ? rows.map((device) => ({
            position: device.position,
            category:
              metric === "fleet"
                ? device.provider
                : metric === "infringements"
                  ? "breach"
                  : bucketOf(device),
          }))
        : [],
    [rows, metric, showDevices],
  );

  const styles: Record<string, CategoryStyle> = React.useMemo(() => {
    const triad = Object.fromEntries(
      AVAILABILITY.map((key) => [
        key,
        {
          color: resolveCssColor(BUCKET_VAR[key]) ?? BUCKET_FALLBACK[key],
        } as CategoryStyle,
      ]),
    );
    return {
      ...triad,
      ...PROVIDER_STYLES,
      breach: {
        color: resolveCssColor("--destructive") ?? BUCKET_FALLBACK.unavailable,
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [epoch]);

  useCategoryPointLayer({
    map,
    enabled: points.length > 0,
    points,
    styles,
    logoZoom: LOGO_ZOOM,
    radius: POINT_RADIUS,
    id: POINT_ID,
    strokeColor: BASEMAP_BY_ID[basemap]?.imagery ? "#ffffff" : undefined,
  });

  /*
   * The regulations, as the Layers panel has them switched.
   *
   * One source holding every zone and a filter on the layers, rather than a
   * source per type: toggling a type is then a filter change, which MapLibre
   * does on the next frame without touching the data.
   */
  React.useEffect(() => {
    if (!map) return;
    const data = {
      type: "FeatureCollection" as const,
      features: REGULATION_SEEDS.map((seed) => ({
        type: "Feature" as const,
        properties: {
          name: seed.name,
          kind: seed.type,
          /* The rule type's own colour, from the DS's table of them --
             the same five the regulations screen and its icons use. */
          color: ruleTypeColor(RULE_TYPE_KEY[seed.type] ?? "no_parking"),
        },
        geometry: {
          type: "Polygon" as const,
          coordinates: [ringOf(seed.geometry)],
        },
      })),
    };
    const filter = ["in", ["get", "kind"], ["literal", showRules]] as never;
    const source = map.getSource(ZONE_ID);
    if (source && "setData" in source) {
      (source as { setData: (d: typeof data) => void }).setData(data);
      if (map.getLayer(`${ZONE_ID}-fill`))
        map.setFilter(`${ZONE_ID}-fill`, filter);
      if (map.getLayer(`${ZONE_ID}-line`))
        map.setFilter(`${ZONE_ID}-line`, filter);
      return;
    }
    if (!map.isStyleLoaded()) return;
    map.addSource(ZONE_ID, { type: "geojson", data });
    /* Under the dots: a zone is the ground a device stands on, and a fill
       over the marks would hide the thing the zone is about. */
    const below = map.getLayer(`${POINT_ID}-dots`)
      ? `${POINT_ID}-dots`
      : undefined;
    map.addLayer(
      {
        id: `${ZONE_ID}-fill`,
        type: "fill",
        source: ZONE_ID,
        filter,
        paint: { "fill-color": ["get", "color"], "fill-opacity": 0.12 },
      },
      below,
    );
    map.addLayer(
      {
        id: `${ZONE_ID}-line`,
        type: "line",
        source: ZONE_ID,
        filter,
        paint: {
          "line-color": ["get", "color"],
          "line-width": 1.25,
          "line-opacity": 0.75,
        },
      },
      below,
    );
  }, [map, epoch, showRules]);

  /** The ring around the device a row was clicked for. */
  React.useEffect(() => {
    if (!map) return;
    const id = `${POINT_ID}-chosen`;
    const data = {
      type: "FeatureCollection" as const,
      features: picked
        ? [
            {
              type: "Feature" as const,
              properties: {},
              geometry: {
                type: "Point" as const,
                coordinates: picked.position,
              },
            },
          ]
        : [],
    };
    const source = map.getSource(id);
    if (source && "setData" in source) {
      (source as { setData: (d: typeof data) => void }).setData(data);
      return;
    }
    if (!map.isStyleLoaded()) return;
    const ink = resolveCssColor("--primary-ink") ?? "#0f766e";
    map.addSource(id, { type: "geojson", data });
    map.addLayer({
      id: `${id}-ring`,
      type: "circle",
      source: id,
      paint: {
        "circle-radius": POINT_RADIUS + 7,
        "circle-color": ink,
        "circle-opacity": 0.16,
        "circle-stroke-color": ink,
        "circle-stroke-width": 2,
      },
    });
  }, [map, epoch, picked]);

  const flyTo = (device: Device) => {
    setPicked(device);
    map?.flyTo({ center: device.position, zoom: Math.max(16, map.getZoom()) });
  };

  /* ---------------------------------------------------------------------- */
  /* The divider                                                              */
  /* ---------------------------------------------------------------------- */

  const [pane, setPane] = React.useState(PANE_OPEN);
  const [dragging, setDragging] = React.useState(false);
  const drag = React.useRef<{ y: number; from: number } | null>(null);
  const clamp = (h: number) =>
    Math.min(Math.max(h, PANE_MIN), Math.max(PANE_MIN, window.innerHeight - 220));

  const divider = {
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { y: e.clientY, from: pane };
      setDragging(true);
    },
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => {
      const d = drag.current;
      if (!d) return;
      setPane(clamp(d.from + (d.y - e.clientY)));
    },
    onPointerUp: () => {
      drag.current = null;
      setDragging(false);
    },
    onPointerCancel: () => {
      drag.current = null;
      setDragging(false);
    },
  };

  /* ---------------------------------------------------------------------- */
  /* Render                                                                   */
  /* ---------------------------------------------------------------------- */

  const shown = rows.slice(0, PAGE);

  const facet = <T extends string>(values: readonly T[]) =>
    values.map((value) => ({ value, label: value }));

  return (
    <div className="bg-background flex h-dvh w-full flex-col overflow-hidden">
      {/* ------------------------------------------------------------- */}
      {/* The map, and everything standing on it                         */}
      {/* ------------------------------------------------------------- */}
      <div className="relative isolate min-h-0 flex-1">
        <MapCanvas
          basemap={basemap}
          className={cn(
            "absolute inset-0",
            "[&_.maplibregl-ctrl-attrib]:!bg-transparent [&_.maplibregl-ctrl-attrib]:!rounded-none [&_.maplibregl-ctrl-attrib]:!p-0 [&_.maplibregl-ctrl-attrib]:!pr-1 [&_.maplibregl-ctrl-attrib]:!shadow-none",
            "[&_.maplibregl-ctrl-attrib-button]:!hidden",
            "[&_.maplibregl-ctrl-attrib-inner]:text-muted-foreground [&_.maplibregl-ctrl-attrib-inner]:!block [&_.maplibregl-ctrl-attrib-inner]:text-[10px] [&_.maplibregl-ctrl-attrib-inner]:leading-4 [&_.maplibregl-ctrl-attrib-inner]:opacity-70",
            "[&_.maplibregl-ctrl-attrib-inner_a]:!text-inherit [&_.maplibregl-ctrl-attrib-inner_a]:no-underline",
          )}
          workerUrl={WORKER_URL}
          center={CENTER}
          zoom={ZOOM}
          onStyleReady={(ready) => {
            setMap(ready);
            setEpoch((n) => n + 1);
          }}
          aria-label="Map of the city's devices"
          fallback={
            <div className="text-muted-foreground flex h-full items-center justify-center p-4 text-center text-sm">
              The map could not be drawn on this device. The table still works.
            </div>
          }
        />

        {/* The rail: what the city has, and the one filter everything obeys. */}
        <FloatingPanel className="absolute top-4 left-4 z-20 w-60">
          <FloatingPanelHeader className="pb-0">
            <FloatingPanelTitle className="text-base font-semibold">
              Control
            </FloatingPanelTitle>
          </FloatingPanelHeader>
          <FloatingPanelBody className="p-2 pt-1.5">
            <p className="text-muted-foreground px-1 pb-1.5 text-xs">
              Availability status
            </p>
            <div className="flex flex-col gap-0.5">
              {AVAILABILITY.map((key) => {
                const on = bucket === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setBucket(on ? null : key)}
                    className={cn(
                      "pointer-coarse:h-11 flex h-8 items-center gap-2 rounded-lg px-1.5 text-sm transition-colors",
                      on
                        ? "bg-primary/10 text-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "size-2.5 shrink-0 rounded-[3px]",
                        BUCKET_FILL[key],
                      )}
                    />
                    <span className="flex-1 text-left">
                      {AVAILABILITY_LABEL[key]}
                    </span>
                    <span className="text-foreground text-sm font-medium tabular-nums">
                      {counts[key].toLocaleString("en")}
                    </span>
                  </button>
                );
              })}
            </div>
            {bucket ? (
              <button
                type="button"
                onClick={() => setBucket(null)}
                className="text-primary-ink mt-1.5 px-1.5 text-xs hover:underline"
              >
                Show all {FLEET_SIZE.toLocaleString("en")}
              </button>
            ) : null}
          </FloatingPanelBody>
        </FloatingPanel>

        {/* The search, which here looks for a device rather than a place:
            a plate is what somebody rings up about. */}
        <div className="pointer-events-none absolute inset-x-0 top-4 z-10 flex justify-center px-4">
          <div className="pointer-events-auto relative w-full max-w-sm">
            <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search a plate"
              aria-label="Search a plate"
              className="bg-card/95 pl-8 shadow-lg backdrop-blur"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear the search"
                className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 -translate-y-1/2"
              >
                <X className="size-4" />
              </button>
            ) : null}
          </div>
        </div>

        {/*
         * Every control that acts on the map, in one column at one edge.
         *
         * The product splits them: layers and pan at the top right, zoom and
         * basemap at the bottom right, with the whole height of the window
         * between two groups that do the same kind of job. One stack is one
         * place to look, and it leaves the top of the map to the city.
         */}
        <div className="absolute right-4 bottom-4 z-20 flex flex-col items-end gap-2">
          {layersOpen ? (
            <FloatingPanel className="max-h-[min(26rem,60vh)] w-64">
              <FloatingPanelHeader>
                <FloatingPanelTitle>Layers</FloatingPanelTitle>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Close the layers panel"
                  onClick={() => setLayersOpen(false)}
                >
                  <X />
                </Button>
              </FloatingPanelHeader>
              <FloatingPanelBody className="p-2 pt-0">
                <LayerGroup label="Devices">
                  <LayerRow
                    label="All devices"
                    mark={
                      <span
                        aria-hidden
                        className="bg-primary-ink size-2.5 rounded-full"
                      />
                    }
                    count={rows.length}
                    on={showDevices}
                    onToggle={() => setShowDevices((was) => !was)}
                  />
                </LayerGroup>
                <LayerGroup label="Regulation types">
                  {REGULATION_TYPES.map((kind) => {
                    const on = showRules.includes(kind);
                    return (
                      <LayerRow
                        key={kind}
                        label={kind}
                        mark={
                          <RuleTypeIcon
                            type={RULE_TYPE_KEY[kind] ?? "no_parking"}
                            className="size-4"
                          />
                        }
                        count={
                          REGULATION_SEEDS.filter((seed) => seed.type === kind)
                            .length
                        }
                        on={on}
                        onToggle={() =>
                          setShowRules((was) =>
                            on
                              ? was.filter((name) => name !== kind)
                              : [...was, kind],
                          )
                        }
                      />
                    );
                  })}
                </LayerGroup>
              </FloatingPanelBody>
            </FloatingPanel>
          ) : null}

          <Button
            variant={layersOpen ? "default" : "outline"}
            size="icon"
            aria-expanded={layersOpen}
            aria-label="Layers"
            onClick={() => setLayersOpen((was) => !was)}
            className={cn(
              "pointer-coarse:size-11 shadow-lg",
              layersOpen ? "" : "bg-card/95 backdrop-blur",
            )}
          >
            <Layers />
          </Button>

          {/* The house stepper and the house picker, not two more buttons
              written here. */}
          <MapControls
            onZoomIn={() => map?.zoomIn()}
            onZoomOut={() => map?.zoomOut()}
            basemapLabel={BASEMAP_BY_ID[basemap]?.label ?? "Plan"}
            basemap={
              <BasemapSwitcher
                value={basemap}
                onValueChange={(next) => {
                  setBasemap(next);
                  setEpoch((n) => n + 1);
                }}
              />
            }
          />
        </div>

        {/* The three numbers, which are also the choice of what the map says. */}
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 flex justify-center px-4">
          <div className="pointer-events-auto flex gap-2">
            <MetricTile
              label={METRIC_LABEL.fleet}
              value={FLEET_SIZE.toLocaleString("en")}
              chosen={metric === "fleet"}
              onChoose={() => setMetric("fleet")}
              parts={Object.entries(PROVIDER_STYLES).map(([name, style]) => ({
                key: name,
                label: name,
                color: style.color,
                value: DEVICES.filter((d) => d.provider === name).length,
              }))}
            />
            <MetricTile
              label={METRIC_LABEL.availability}
              value={availabilityOf(DEVICES).toFixed(1)}
              unit="%"
              chosen={metric === "availability"}
              onChoose={() => setMetric("availability")}
              parts={AVAILABILITY.map((key) => ({
                key,
                label: AVAILABILITY_LABEL[key],
                className: BUCKET_FILL[key],
                value: counts[key],
              }))}
            />
            <MetricTile
              label={METRIC_LABEL.infringements}
              value={breaching.toLocaleString("en")}
              chosen={metric === "infringements"}
              onChoose={() => setMetric("infringements")}
              parts={[
                {
                  key: "breaching",
                  label: "Breaching",
                  className: "bg-destructive",
                  value: breaching,
                },
                {
                  key: "clear",
                  label: "In the clear",
                  className: "bg-muted",
                  value: FLEET_SIZE - breaching,
                },
              ]}
            />
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* The divider, and the table it sizes                            */}
      {/* ------------------------------------------------------------- */}
      <div
        role="separator"
        aria-orientation="horizontal"
        aria-label="Resize the table"
        title="Drag to resize"
        {...divider}
        className="group bg-border/60 relative z-30 flex h-px shrink-0 cursor-ns-resize touch-none items-center justify-center before:absolute before:inset-x-0 before:-top-2 before:h-5 before:content-['']"
      >
        <span className="bg-card text-muted-foreground group-hover:text-foreground group-hover:border-foreground/30 flex h-4 w-12 items-center justify-center rounded-full border shadow-sm transition-colors">
          <GripHorizontal className="size-3.5" />
        </span>
      </div>

      <div
        className={cn(
          "bg-card flex shrink-0 flex-col overflow-hidden",
          !dragging && "transition-[height] duration-150 ease-out",
        )}
        style={{ height: pane }}
      >
        <div className="flex h-9 shrink-0 items-center gap-2 px-3">
          <span className="text-muted-foreground text-xs tabular-nums">
            {rows.length.toLocaleString("en")} device
            {rows.length === 1 ? "" : "s"}
            {rows.length < FLEET_SIZE ? (
              <span className="text-muted-foreground/70">
                {" "}
                of {FLEET_SIZE.toLocaleString("en")}
              </span>
            ) : null}
          </span>
          {rows.length > PAGE ? (
            <span className="text-muted-foreground/70 text-xs">
              · first {PAGE} shown
            </span>
          ) : null}
        </div>

        <Table
          containerClassName="min-h-0 flex-1"
          className="[&_td]:px-3 [&_th]:px-3 [&_td]:py-1.5"
        >
          <TableHeader className="[&_th]:bg-card [&_th]:sticky [&_th]:top-0 [&_th]:z-10">
            <TableRow>
              <ColumnHeadFilter
                label="Plate"
                direction={sort.column === "plate" ? sort.direction : undefined}
                onSort={(direction) => setSort({ column: "plate", direction })}
              />
              <ColumnHeadFilter
                label="Provider"
                options={facet(Object.keys(PROVIDER_STYLES))}
                value={providers}
                onValueChange={setProviders}
              />
              <ColumnHeadFilter
                label="Device type"
                options={facet(Object.keys(TYPE_ICON))}
                value={types}
                onValueChange={setTypes}
              />
              <TableHead>Last event type</TableHead>
              <ColumnHeadFilter
                label="Current status"
                options={facet(STATUSES)}
                value={statuses}
                onValueChange={setStatuses}
              />
              <ColumnHeadFilter
                label="Last status change"
                direction={sort.column === "since" ? sort.direction : undefined}
                onSort={(direction) => setSort({ column: "since", direction })}
              />
              <TableHead className="w-20">Position</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="text-muted-foreground h-24 text-center text-sm"
                >
                  No device matches these filters.
                </TableCell>
              </TableRow>
            ) : (
              shown.map((device) => {
                const Icon = TYPE_ICON[device.type];
                const style = PROVIDER_STYLES[
                  device.provider as keyof typeof PROVIDER_STYLES
                ] as CategoryStyle | undefined;
                const on = picked?.plate === device.plate;
                return (
                  <TableRow
                    key={device.plate}
                    onClick={() => setPicked(device)}
                    className={cn(
                      "cursor-pointer",
                      on && "bg-primary/10 hover:bg-primary/10",
                    )}
                  >
                    <TableCell className="font-mono text-xs whitespace-nowrap">
                      {device.plate}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <span className="flex items-center gap-1.5">
                        <span
                          aria-hidden
                          className="size-2 shrink-0 rounded-full"
                          style={{ backgroundColor: style?.color }}
                        />
                        {device.provider}
                      </span>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <span className="text-muted-foreground flex items-center gap-1.5">
                        <Icon className="size-4" />
                        <span className="text-foreground">{device.type}</span>
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground font-mono text-xs whitespace-nowrap">
                      {device.event}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <StatusBadge
                        tone={BUCKET_TONE[STATUS_BUCKET[device.status]]}
                      >
                        {device.status}
                      </StatusBadge>
                    </TableCell>
                    <TableCell className="text-muted-foreground tabular-nums whitespace-nowrap">
                      {sinceLabel(device.since)}
                    </TableCell>
                    <TableCell>
                      <span className="flex items-center gap-0.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Show ${device.plate} on the map`}
                          onClick={(e) => {
                            e.stopPropagation();
                            flyTo(device);
                          }}
                        >
                          <Crosshair />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Copy ${device.plate}'s position`}
                          onClick={(e) => {
                            e.stopPropagation();
                            void navigator.clipboard?.writeText(
                              device.position.join(", "),
                            );
                          }}
                        >
                          <Copy />
                        </Button>
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* The layers panel's own two pieces                                            */
/* -------------------------------------------------------------------------- */

function LayerGroup({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <Collapsible defaultOpen className="py-1">
      <CollapsibleTrigger
        className={cn(
          "text-muted-foreground hover:text-foreground flex w-full items-center gap-1 rounded-md px-1 py-1 text-xs font-medium",
          "[&[data-panel-open]>svg]:rotate-90",
        )}
      >
        <ChevronRight className="size-3.5 transition-transform" />
        {label}
      </CollapsibleTrigger>
      <CollapsibleContent className="pt-0.5">{children}</CollapsibleContent>
    </Collapsible>
  );
}

/**
 * One layer, with the eye that turns it off.
 *
 * The eye sits at the end of the row rather than beside the name because it
 * is the one thing every row has and the names are what a reader scans --
 * and because a column of eyes reads as a column of switches, which is what
 * it is.
 */
function LayerRow({
  label,
  mark,
  count,
  on,
  onToggle,
}: {
  label: string;
  mark: React.ReactNode;
  count: number;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={on}
      className={cn(
        "hover:bg-muted pointer-coarse:h-11 flex h-8 w-full items-center gap-2 rounded-lg px-1.5 text-sm transition-colors",
        on ? "text-foreground" : "text-muted-foreground",
      )}
    >
      <span className={cn("flex shrink-0 items-center", !on && "opacity-40")}>
        {mark}
      </span>
      <span className="flex-1 truncate text-left">{label}</span>
      <span className="text-muted-foreground text-xs tabular-nums">
        {count.toLocaleString("en")}
      </span>
      {on ? (
        <Eye className="text-muted-foreground size-3.5 shrink-0" />
      ) : (
        <EyeOff className="text-muted-foreground/60 size-3.5 shrink-0" />
      )}
    </button>
  );
}
