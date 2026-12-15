"use client";

import * as React from "react";
import type { Map as MapLibreMap } from "maplibre-gl";
import {
  Ban,
  BatteryLow,
  Bike,
  Car,
  Check,
  ChevronDown,
  ChevronLeft,
  Columns3,
  ChevronUp,
  CircleParking,
  Clock,
  Cpu,
  Download,
  Eye,
  EyeOff,
  Flag,
  GalleryHorizontal,
  GripHorizontal,
  ListFilter,
  Menu,
  Palette,
  Plus,
  Rows3,
  Search,
  ShieldCheck,
  Siren,
  TriangleAlert,
  type LucideIcon,
  User,
  Wrench,
  X,
} from "lucide-react";

import { CaseImage, photosOf } from "./case-image";
import { Moped, Scooter, STREAM_SOLID } from "../_city/fleet-icons";

import { Badge } from "@/registry/vianova/ui/badge";
import { Button } from "@/registry/vianova/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/registry/vianova/ui/dialog";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/registry/vianova/ui/input-group";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/vianova/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/registry/vianova/ui/table";
import {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/registry/vianova/ui/carousel";
import { Slider } from "@/registry/vianova/ui/slider";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/registry/vianova/ui/toggle-group";
import {
  StatusBadge,
  STATUS_TONE_DOT,
} from "@/registry/vianova/patterns/status-badge";
import type { SortDirection } from "@/registry/vianova/patterns/table-card";
import { ColumnHeadFilter } from "@/registry/vianova/product/column-head-filter";
import {
  RULE_TYPES,
  RuleTypeIcon,
  ruleTypeColor,
  type RuleType,
} from "@/registry/vianova/product/rule-type-icon";
import {
  REGULATION_TYPE_ICON_NODES,
  type RegulationTypeIconName,
} from "@/registry/vianova/product/regulation-type-icons";
import { MapCanvas } from "@/registry/vianova/product/map-canvas";
import { MapControls } from "@/registry/vianova/product/map-controls";
import { BasemapSwitcher } from "@/registry/vianova/product/basemap-switcher";
import {
  BASEMAP_BY_ID,
  DEFAULT_BASEMAP_ID,
  type BasemapId,
} from "@/registry/vianova/lib/basemaps";
import {
  useCategoryPointLayer,
  type CategoryPoint,
} from "@/registry/vianova/hooks/use-category-point-layer";
import {
  badgeColor,
  contrastBetween,
  luminance,
  parseHex,
  resolveStyles,
  type CategoryStyle,
} from "@/registry/vianova/lib/category-style";
import {
  OPERATOR_STYLES,
  type Operator,
} from "@/registry/vianova/lib/sample-datasets";
import { CategoryBadge } from "@/registry/vianova/product/category-badge";
import { resolveCssColor } from "@/registry/vianova/lib/css-color";
import { cn } from "@/registry/vianova/lib/utils";

import {
  DATASETS,
  OPERATORS,
  keyOf,
  sliceRows,
  posOf,
  REGULATION_ZONE,
  RULE_TYPE_KEY,
  type Zone,
  STATUS_TONE,
  type Dataset,
  type DatasetSpec,
  type Row,
  type Slice,
} from "./data";

/**
 * Control, with the map's layer switches and filter menus merged into the
 * table. A full window, not a frame on a canvas.
 *
 * The question it answers: Control addresses the same four things twice.
 * Reported devices, Infringements and Vehicles are each a switch on the map
 * AND a tab on the table, in two different mental models -- "is it drawn" and
 * "which table am I in" -- and the four filters sit on a card over the map,
 * away from the table they also filter. Eight controls over the city, three
 * of them doubles.
 *
 * The arrangement, after five were drawn side by side and this one chosen:
 * the dataset tabs are switches, several at once, and one table shows the
 * union of whatever is on, folded to one row per thing rather than one per
 * stream. Filters live in the column heads. The cards over the city answer
 * what is going wrong now, and open a sheet rather than a dialog.
 *
 * The chrome is the product's: a transparent bar over the map carrying the
 * menu, the page's name and the search, and the table in a tray on the
 * bottom edge that drags to any height and starts shut.
 *
 * TEMPORARY. Deleted with app/(bare)/mockups/control-table/ once this lands
 * in registry/vianova/blocks/control-workspace.tsx.
 */

/* -------------------------------------------------------------------------- */
/* Pieces                                                                     */
/* -------------------------------------------------------------------------- */

type LayerId = Dataset;

/** The three datasets that draw as points. Regulations draws as ground. */
type PointStream = "reports" | "infringements" | "vehicles";

/**
 * One glyph per point stream, as the `d` of a single filled path on a 24 grid.
 *
 * Filled silhouettes and not Lucide's 2px line art, because a stream's glyph
 * is spent at about 16px inside a map badge and at 10px beside a label, and at
 * those sizes a 1.3px stroke is antialiased into the colour behind it until
 * three different icons are three grey smudges. The OUTLINES are still
 * Lucide's own -- `flag` and `triangle-alert` verbatim, and the new `Scooter`
 * thickened into bars -- so the dot and the icon beside it are one drawing.
 *
 * Written once and spent twice: as the symbol MapLibre paints at every dot and
 * as the mark beside the stream's name on a card, in the legend, in the tray's
 * header and in the tooltip. So "a reported device" is literally the same
 * picture wherever it is named, which is the thing a coloured dot could never
 * say -- three dots in three reds are three dots.
 */
const STREAM_GLYPH: Record<PointStream, { d: string; evenOdd?: true }> =
  STREAM_SOLID;

/**
 * The disc a stream's glyph sits on, matching the colour the map paints.
 *
 * The ink comes with it, as a token pair rather than a flat `text-white`: two
 * of these three fills FLIP between the themes -- destructive-ink is a dark
 * red in the light theme and a pale one in the dark, muted-foreground likewise
 * -- so white would be a glyph you cannot see in one of the two. `background`
 * is the colour that is always the opposite of a foreground token, which is
 * what `inkOn` works out the long way for the map, where there are no tokens.
 */
const STREAM_DISC: Record<PointStream, string> = {
  reports: "bg-destructive text-destructive-foreground",
  infringements: "bg-destructive-ink text-background",
  vehicles: "bg-muted-foreground text-background",
};

const isStream = (layer: LayerId): layer is PointStream =>
  layer !== "regulations";

/** A stream's glyph on its own, in `currentColor`. */
function StreamGlyph({
  stream,
  className,
}: {
  stream: PointStream;
  className?: string;
}) {
  const glyph = STREAM_GLYPH[stream];
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("size-full", className)}>
      <path
        d={glyph.d}
        fill="currentColor"
        fillRule={glyph.evenOdd ? "evenodd" : "nonzero"}
      />
    </svg>
  );
}

/**
 * The ink a glyph is drawn in on a given fill, measured rather than assumed.
 *
 * `RuleTypeIcon` does exactly this and for exactly this reason, so the same
 * two inks and the same bar (WCAG 1.4.11, a graphic) are used here. It matters
 * most for Vehicles: its colour is `--muted-foreground`, which is a DARK grey
 * in the light theme and a LIGHT one in the dark theme, so a glyph fixed to
 * white is invisible on one of the two.
 */
function inkOn(color: string, bar = 3): string {
  const rgb = rgbOf(color);
  if (!rgb) return "#ffffff";
  return contrastBetween(1, luminance(rgb)) >= bar ? "#ffffff" : "#111827";
}

/**
 * A colour's channels, whether it is written as a hex or as `rgb()`.
 *
 * `parseHex` takes only the first, and `resolveCssColor` hands back only the
 * second -- it paints the token on a canvas and reads the pixel, because a
 * theme writes its colours in oklch and a map cannot paint with that. So every
 * colour that reaches this file from the theme would be unreadable to the
 * contrast maths without this.
 */
function rgbOf(color: string): [number, number, number] | null {
  const hex = parseHex(color);
  if (hex) return hex;
  const m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(
    color.trim(),
  );
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

/**
 * The same glyph as an SVG data URL, which is the one shape `composeBadge`
 * takes. Width and height are set as well as the viewBox because `drawImage`
 * has nothing to scale an SVG against without them.
 */
function glyphUrl(stream: PointStream, ink: string): string {
  const glyph = STREAM_GLYPH[stream];
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24">` +
    `<path d="${glyph.d}" fill="${ink}" fill-rule="${glyph.evenOdd ? "evenodd" : "nonzero"}"/>` +
    `</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * The mark a layer draws, as the map draws it.
 *
 * A stream is a DISC with its glyph; a regulation is a swatch of ground in its
 * rule's colour, and on the map a shield. That split is the registry's, not a
 * choice made here -- see `RuleTypeIcon`: a rule never reads as a category
 * badge, because the two sit side by side.
 */
function Mark({
  layer,
  type,
  className,
}: {
  layer: LayerId;
  type?: RuleType;
  className?: string;
}) {
  if (isStream(layer))
    return (
      <span
        aria-hidden
        className={cn(
          "inline-flex size-4 shrink-0 items-center justify-center rounded-full p-[3px]",
          STREAM_DISC[layer],
          className,
        )}
      >
        <StreamGlyph stream={layer} />
      </span>
    );
  const color = ruleTypeColor(type ?? "no_parking");
  return (
    <span
      aria-hidden
      className={cn("size-3 shrink-0 rounded-[3px] border-[1.5px]", className)}
      style={{
        borderColor: color,
        backgroundColor: `color-mix(in srgb, ${color} 30%, transparent)`,
      }}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* Operator marks                                                             */
/* -------------------------------------------------------------------------- */

/**
 * The nine Brussels operators as badges: each operator's own logo on a disc.
 *
 * The artwork is Vianova's own -- `avatar/provider/*` in the Design System 1.1
 * Figma library, which carries sixty-four of them -- exported at 96px, four
 * times the 24px a badge ever reaches. Eight of the nine are in there. The
 * library has no Neuron, so Neuron alone still carries a drawn glyph.
 *
 * ## Why the logo fills the disc
 *
 * `logoKind: "solid"`. Every one of these exports is an opaque square tile, so
 * it covers the disc and the palette colour survives as the ring -- which is
 * what `CategoryBadge` and `composeBadge` both do with a solid logo, and what
 * hands a logo the whole 18px instead of the 64% a transparent one gets.
 * Several of these are wordmarks with no symbol in them at all, and at 18px
 * that difference is legible against illegible.
 *
 * ## The dot keeps the palette, the badge takes the brand
 *
 * `color` stays the palette stop and only the badge changes, because the two
 * do different jobs. Zoomed out the map draws a DOT in `color`, and those have
 * to stay apart for colour-deficient vision -- the house categorical palette is
 * verified for exactly that, dE2000 >= 8 under Machado and Vienot. Brand
 * colours are not: Lime and Bolt are both green. So the dot is the palette and
 * the badge is the brand, which is the split `CategoryStyle.badge` exists for
 * and which `lib/category-style` names in as many words.
 *
 * ## Nine names, eight palette colours
 *
 * Poppy takes the red Voi already has, as it did before: the palette has eight
 * stops, and an operator badge never appears without its name beside it.
 */
const OPERATOR_SHIPPED: Record<string, Operator> = {
  BoltEU: "Bolt",
  Dott: "Dott",
  Lime: "Lime",
  Voi: "Voi",
};

/** A palette stop each, written down rather than taken in row order. */
const OPERATOR_DISC: Record<string, string> = {
  "Billy Bird": "#0f91b2",
  Felyx: "#dc7702",
  Neuron: "#8339b0",
  Pony: "#dc0075",
  Poppy: "#dd2824",
};

/**
 * The artwork for the operators the DS does not ship, under the name the
 * product writes.
 *
 * Bolt, Dott, Lime and Voi are absent on purpose: they come from
 * `OPERATOR_STYLES` whole, logo included. Two copies of one operator's logo is
 * how they drift.
 */
const OPERATOR_LOGO: Record<string, string> = {
  "Billy Bird": "/mockups/operators/billy.png",
  Felyx: "/mockups/operators/felyx.png",
  Pony: "/mockups/operators/pony.png",
  Poppy: "/mockups/operators/poppy.png",
};

/*
 * Neuron, the one the library has no artwork for: a nerve cell drawn in the
 * operator's own palette colour on a WHITE disc, rather than white on the
 * colour. Everything either side of it in a filter list is a logo on a pale
 * tile, and one saturated disc in that row would read as a different kind of
 * thing rather than as the one operator whose logo is missing.
 */
const neuronLogo = (ink: string) =>
  // width and height as well as the viewBox: composeBadge loads this into an
  // Image, and an SVG with no intrinsic size has none to give.
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">` +
      `<circle cx="32" cy="32" r="9" fill="${ink}"/>` +
      `<path d="M32 9v8M32 47v8M9 32h8M47 32h8M16 16l6 6M48 48l-6-6M16 48l6-6M48 16l-6 6" ` +
      `fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round"/></svg>`,
  )}`;

/** Every operator's badge, built once. */
const OPERATOR_STYLE: Record<string, CategoryStyle> = Object.fromEntries(
  OPERATORS.map((name) => {
    // The four the DS ships keep ITS palette stop, so an operator is the same
    // colour here as on every other surface in the repo; only the logo changes.
    // An operator the DS already ships is taken from it entire -- colour, logo
    // and kind -- so this mockup only ever ADDS operators to the set.
    const shipped = OPERATOR_SHIPPED[name];
    if (shipped)
      return [name, OPERATOR_STYLES[shipped] satisfies CategoryStyle];
    const color = OPERATOR_DISC[name] ?? "#6b7280";
    const logo = OPERATOR_LOGO[name];
    if (logo)
      return [name, { color, logo, logoKind: "solid" } satisfies CategoryStyle];
    return [
      name,
      {
        color,
        badge: "#ffffff",
        logo: neuronLogo(color),
        logoKind: "transparent",
        logoLuminance: luminance(parseHex(color) ?? [0, 0, 0]),
      } satisfies CategoryStyle,
    ];
  }),
);

/**
 * A status's colour on the map, read off the badge it already wears.
 *
 * Not CATEGORY_PALETTE, which is what `resolveStyles` would reach for: the
 * table sets Pending review in `--warning` two feet below the map, and a dot
 * in the palette's teal for the same word is the workspace contradicting
 * itself. The palette is right for a column the house has no opinion about --
 * a reason, an outcome -- and wrong for the one column it has already ruled
 * on.
 */
const TONE_TOKEN: Record<string, string> = {
  success: "--success",
  warning: "--warning",
  info: "--info",
  destructive: "--destructive",
  neutral: "--muted-foreground",
};

const statusStyles = (): Record<string, CategoryStyle> =>
  Object.fromEntries(
    Object.entries(STATUS_TONE).map(([value, tone]) => [
      value,
      {
        color:
          resolveCssColor(TONE_TOKEN[tone] ?? "--muted-foreground") ??
          "#6b7280",
      } satisfies CategoryStyle,
    ]),
  );

/** One operator's badge, or nothing where the name is not an operator's. */
function operatorMark(name: string): React.ReactNode {
  const style = OPERATOR_STYLE[name];
  if (!style) return null;
  return (
    <CategoryBadge
      // `badgeColor` and not `color`: the two are the same for the eight
      // operators whose logo fills the disc, and Neuron's whole point is that
      // they are not -- a purple dot on the map, a white disc under the glyph.
      color={badgeColor(style)}
      logo={style.logo}
      logoKind={style.logoKind}
      size={18}
      className="pointer-coarse:size-5"
    />
  );
}

/** An operator, named and badged. Anything not in the list keeps its words. */
function OperatorCell({ name }: { name: string }) {
  const mark = operatorMark(name);
  if (!mark) return <span className="text-muted-foreground">{name}</span>;
  return (
    <span className="flex items-center gap-2">
      {mark}
      {name}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* What one table is filtered and sorted by                                   */
/* -------------------------------------------------------------------------- */

/**
 * One table's state: the values chosen per column, the column it sorts by, and
 * the two bounds a slider sets.
 *
 * The bounds are not column filters because they are not a choice among
 * values: "within 6 hours" and "at or under 25%" are continuous, and a menu of
 * every distinct battery reading is a menu nobody can use. They are named
 * rather than generic (`Record<string, number>`) because there are two of
 * them, each means something different, and a mockup is better read than
 * extended.
 */
type View = {
  filters: Record<string, string[]>;
  sort?: { column: string; dir: SortDirection };
  /** Rows whose last event is no older than this many hours. */
  within?: number;
  /** Vehicles at or below this battery percentage. */
  battery?: number;
};

const NO_VIEW: View = { filters: {} };

/** The bounds, as the sliders and the smart filters both name them. */
type Bound = "within" | "battery";

/**
 * One view per dataset, rather than one for the workspace.
 *
 * The filters live on the layer cards now, and all four layers are drawn at
 * once -- so each one has to narrow on its own. A single shared view would
 * mean pressing "From citizens" on Reported devices also filtered Vehicles,
 * which share no such column, and emptied the map.
 */
function useViews() {
  const [views, setViews] = React.useState<Record<Dataset, View>>({
    reports: NO_VIEW,
    infringements: NO_VIEW,
    vehicles: NO_VIEW,
    regulations: NO_VIEW,
  });
  const edit = (id: Dataset, f: (v: View) => View) =>
    setViews((all) => ({ ...all, [id]: f(all[id]) }));
  return {
    views,
    onFilter: (id: Dataset, column: string, next: string[]) =>
      edit(id, (v) => ({ ...v, filters: { ...v.filters, [column]: next } })),
    onSort: (id: Dataset, column: string, dir: SortDirection) =>
      edit(id, (v) => ({ ...v, sort: { column, dir } })),
    /** `undefined` takes the bound off; the slider's own "any" end sends that. */
    onBound: (id: Dataset, bound: Bound, next: number | undefined) =>
      edit(id, (v) => ({ ...v, [bound]: next })),
    /** Replaces everything a view narrows by, keeping the sort. A smart filter sends this. */
    onReplace: (id: Dataset, next: Omit<View, "sort">) =>
      edit(id, (v) => ({ ...next, sort: v.sort })),
    clear: (id: Dataset) => edit(id, (v) => ({ sort: v.sort, filters: {} })),
  };
}

/**
 * The moment the mockup is read at.
 *
 * The rows are written against a fixed afternoon -- the newest is 14:20 on the
 * 7th -- so "within the last 6 hours" has to be measured from that afternoon
 * and not from whenever the page is opened, or the slider would empty the
 * table on any other day. A real workspace reads the clock.
 */
const NOW = "2026-12-07T15:00";

/** How long ago a row's `_at` was, in hours. A row with no time is never recent. */
function hoursSince(iso: string | undefined): number {
  if (!iso) return Number.POSITIVE_INFINITY;
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return Number.POSITIVE_INFINITY;
  return (Date.parse(NOW) - then) / 3_600_000;
}

/** "18%" as 18. NaN for anything that is not a percentage, e.g. an em dash. */
const percentOf = (value: string | undefined) =>
  Number.parseInt(value ?? "", 10);

/** Whether a view narrows anything at all, bounds included. */
const narrows = (view: View) =>
  view.within !== undefined ||
  view.battery !== undefined ||
  Object.values(view.filters).some((values) => values.length > 0);

/**
 * The columns holding a time. They sort on the row's `_at`, not on the text in
 * the cell: "2 d" and "46 m" sort as words into nonsense, and so do two dates
 * written for people to read.
 */
const TIME_COLUMNS = ["Open since", "Closed on", "Last event", "When"];

const MONTH_NAME = [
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

/** `_at` as the product writes a time: month first, "Dec 7, 09:36". */
function whenLabel(iso: string): string {
  const m = /^\d{4}-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(iso);
  if (!m) return "";
  return `${MONTH_NAME[Number(m[1]) - 1]} ${Number(m[2])}, ${m[3]}:${m[4]}`;
}

/** The values a key actually holds, in the order the rows first show them. */
/**
 * Columns whose cell holds several values at once, joined with SET_JOIN.
 *
 * Only Type, and only since the merged list folds: one scooter that is both an
 * infringement and a vehicle is one row whose Type is both. A filter on such a
 * column asks "is this value among them", not "is this value it".
 */
const SET_COLUMNS = ["Type"];
const SET_JOIN = " · ";

function valuesIn(row: Row, key: string, column: string): string[] {
  const raw = row[key] ?? "";
  if (!SET_COLUMNS.includes(column)) return [raw];
  return raw.split(SET_JOIN).filter(Boolean);
}

function optionsOf(rows: Row[], key: string, column = key): string[] {
  const seen: string[] = [];
  for (const row of rows) {
    for (const value of valuesIn(row, key, column)) {
      if (value && !seen.includes(value)) seen.push(value);
    }
  }
  return seen;
}

/**
 * The rows a view leaves, in the order it puts them.
 *
 * `keys` is how a column whose cells hold something fine -- a duration, a
 * percentage -- is filtered by something coarse. The head offers "Over 24 h";
 * the cell still says "1 d 18 h".
 */
function applyView(
  rows: Row[],
  columns: string[],
  view: View,
  keys?: Record<string, string>,
): Row[] {
  const kept = rows.filter((row) => {
    // The bounds first: they are the cheap test, and the one a slider moves.
    if (view.within !== undefined && hoursSince(row._at) > view.within)
      return false;
    if (view.battery !== undefined && columns.includes("Battery")) {
      const left = percentOf(row.Battery);
      if (Number.isNaN(left) || left > view.battery) return false;
    }
    return columns.every((column) => {
      const chosen = view.filters[column];
      if (!chosen?.length) return true;
      const held = valuesIn(row, keys?.[column] ?? column, column);
      return chosen.some((value) => held.includes(value));
    });
  });
  const sort = view.sort;
  if (!sort || !columns.includes(sort.column)) return kept;
  const time = TIME_COLUMNS.includes(sort.column);
  return [...kept].sort((a, b) => {
    const x = time ? (a._at ?? "") : (a[sort.column] ?? "");
    const y = time ? (b._at ?? "") : (b[sort.column] ?? "");
    const n = x.localeCompare(y);
    return sort.dir === "asc" ? n : -n;
  });
}

/**
 * What is filtered right now, under the band.
 *
 * A filter that lives in a column head goes off screen when the table is
 * scrolled sideways, and a filter nobody can see is a filter nobody knows is
 * on. This is the price of putting them there, paid in one row.
 */
function FilterStrip({
  view,
  columns,
  onFilter,
  except,
}: {
  view: View;
  columns: string[];
  onFilter: (column: string, next: string[]) => void;
  /*
   * Columns a pressed shortcut is already answering for. "Open past a day" IS
   * Status and Open since; listing those two underneath as well said the same
   * thing twice and offered an X that would half-undo a shortcut still drawn
   * as pressed.
   */
  except?: Set<string>;
}) {
  const on = columns.filter(
    (column) => view.filters[column]?.length && !except?.has(column),
  );
  if (!on.length) return null;
  return (
    <>
      {on.map((column) => (
        <span
          key={column}
          className="bg-card flex items-center gap-1.5 rounded-full border py-0.5 pr-1.5 pl-2.5 text-xs"
        >
          <span className="text-muted-foreground">{column}</span>
          {view.filters[column]!.join(", ")}
          <button
            type="button"
            aria-label={`Clear the ${column} filter`}
            onClick={() => onFilter(column, [])}
            className="text-muted-foreground hover:text-foreground pointer-coarse:size-7 flex size-4 items-center justify-center rounded-full"
          >
            <X className="size-3" />
          </button>
        </span>
      ))}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Filter shortcuts                                                           */
/* -------------------------------------------------------------------------- */

/**
 * At or below this a battery is the reason the vehicle is in the list, and
 * between the two it is worth watching. One pair of numbers, read twice: by
 * the meter in the Battery cell and by the "About to strand" shortcut, so the
 * red bar and the shortcut's count can never disagree.
 */
const BATTERY_LOW = 20;
const BATTERY_FAIR = 40;

/**
 * A named combination of conditions: one click, several columns.
 *
 * Everything the column heads can do, these do too -- the point is that the
 * questions people actually ask are not one column each. "About to strand" is
 * a battery under a fifth AND a vehicle that is out being ridden, and setting
 * that by hand is two menus and a slider every single time.
 *
 * `apply` is the whole of what the view narrows by, not an addition to it, so
 * a smart filter is a place you GO rather than a layer you accumulate; the
 * same click takes it off again. The count beside each one is live, so it also
 * answers its own question without being pressed.
 */
type Smart = {
  id: string;
  label: string;
  icon: LucideIcon;
  apply: Omit<View, "sort">;
};

const SMART: Record<Dataset, Smart[]> = {
  reports: [
    {
      id: "overdue",
      label: "Open past a day",
      icon: Siren,
      apply: {
        filters: {
          Status: ["Pending review", "New", "Seen"],
          "Open since": ["Over 24 h"],
        },
      },
    },
    {
      id: "blocking",
      label: "In the way",
      icon: TriangleAlert,
      apply: {
        filters: { Reason: ["Obstruction of traffic", "Blocking a ramp"] },
      },
    },
    {
      id: "citizen",
      label: "From citizens",
      icon: User,
      apply: { filters: { Origin: ["Citizen"] } },
    },
  ],
  infringements: [
    {
      id: "nogo",
      label: "No-go past a day",
      icon: Siren,
      apply: {
        filters: { Regulation: ["No go"], "Last event": ["Over 24 h"] },
      },
    },
    {
      id: "unseen",
      label: "Nobody reported",
      icon: Flag,
      apply: { filters: { Reported: ["No"] } },
    },
    {
      id: "stuck",
      label: "Parked, not moved",
      icon: CircleParking,
      apply: { filters: { State: ["Parked"], "Last event": ["Over 24 h"] } },
    },
  ],
  vehicles: [
    {
      id: "strand",
      label: "About to strand",
      icon: BatteryLow,
      apply: { filters: { State: ["In use"] }, battery: BATTERY_LOW },
    },
    {
      id: "van",
      label: "Worth a van run",
      icon: Wrench,
      apply: { filters: { State: ["Maintenance"] } },
    },
    {
      id: "reported",
      label: "Parked and reported",
      icon: CircleParking,
      apply: { filters: { State: ["Parked"], Reported: ["Yes"] } },
    },
  ],
  regulations: [
    {
      id: "live",
      label: "Breached and in force",
      icon: Siren,
      apply: {
        filters: { "Breaching now": ["Breaching"], Active: ["In force"] },
      },
    },
    {
      id: "nogo",
      label: "No-go zones",
      icon: Ban,
      apply: { filters: { Type: ["No go"] } },
    },
  ],
};

/**
 * The column each dataset offers as a row of icons rather than a menu.
 *
 * One per dataset, and only where the values have a picture: four kinds of
 * vehicle, four kinds of rule, three places a report comes from. A short,
 * closed, picturable set is the only kind of filter worth spending a row of
 * the bar on -- Operator has nine values and no icons, so it stays in its
 * column head where it has always been.
 */
const ICON_FILTER: Record<
  Dataset,
  { column: string; mark: (value: string) => React.ReactNode }
> = {
  reports: { column: "Origin", mark: (value) => <OriginIcon origin={value} /> },
  infringements: {
    column: "Vehicle type",
    mark: (value) => <VehicleTypeIcon type={value} />,
  },
  vehicles: {
    column: "Vehicle type",
    mark: (value) => <VehicleTypeIcon type={value} />,
  },
  regulations: {
    column: "Type",
    mark: (value) => (
      <RuleTypeIcon type={RULE_TYPE_KEY[value] ?? "no_parking"} size="sm" />
    ),
  },
};

/**
 * The stops the "last …" slider snaps to, in hours. The last is no bound.
 *
 * Stops and not a continuous hour, because nobody asks for the last 37 hours:
 * the questions are an hour, a shift, a day, a weekend. Discrete stops also
 * make the slider's whole range reachable with the arrow keys in seven
 * presses.
 */
const WITHIN_STOPS: (number | undefined)[] = [
  1,
  3,
  6,
  12,
  24,
  48,
  72,
  undefined,
];

const withinLabel = (hours: number | undefined) =>
  hours === undefined ? "any" : hours < 24 ? `${hours} h` : `${hours / 24} d`;

/**
 * Whether a shortcut's conditions are all in force in this view.
 *
 * Containment and not equality: narrowing further from a shortcut -- a column
 * head, an icon, the slider -- should not make the shortcut go dark while
 * every one of its conditions is still doing its job. Pressing a lit one still
 * clears the lot, because a shortcut is a place you go rather than a layer.
 */
function holds(view: View, apply: Omit<View, "sort">): boolean {
  if (apply.within !== undefined && view.within !== apply.within) return false;
  if (apply.battery !== undefined && view.battery !== apply.battery)
    return false;
  return Object.entries(apply.filters).every(([column, values]) => {
    const on = view.filters[column] ?? [];
    return values.length > 0 && values.every((value) => on.includes(value));
  });
}

/**
 * A view with a shortcut's conditions added to whatever is already on.
 *
 * Added, not substituted. Pressing one used to wipe the others, so "open past
 * a day" AND "from citizens" -- the first question anyone actually asks of
 * this screen -- could not be put. Within a column the values join, which is
 * how a multi-select has always read here: `State` holding both In use and
 * Maintenance means either. Across columns they stack, so each press can only
 * narrow.
 */
function addShortcut(view: View, apply: Omit<View, "sort">): Omit<View, "sort"> {
  const filters: Record<string, string[]> = { ...view.filters };
  for (const [column, values] of Object.entries(apply.filters)) {
    const was = filters[column] ?? [];
    filters[column] = [...was, ...values.filter((value) => !was.includes(value))];
  }
  return {
    filters,
    within: apply.within ?? view.within,
    battery: apply.battery ?? view.battery,
  };
}

/**
 * A view with one shortcut's conditions taken back out.
 *
 * What another pressed shortcut still needs stays. Two of Infringements'
 * three ask for `Last event: Over 24 h`, and two of Vehicles' three narrow
 * `State`: releasing one and taking the shared condition with it would
 * silently widen the other, which would then be drawn as pressed while no
 * longer holding. A value is removed only when nothing else is asking for it.
 */
function dropShortcut(
  set: DatasetSpec,
  view: View,
  target: Smart,
): Omit<View, "sort"> {
  const needed = new Map<string, Set<string>>();
  let keepWithin = false;
  let keepBattery = false;
  for (const other of SMART[set.id]) {
    if (other.id === target.id || !holds(view, other.apply)) continue;
    for (const [column, values] of Object.entries(other.apply.filters)) {
      const keep = needed.get(column) ?? new Set<string>();
      for (const value of values) keep.add(value);
      needed.set(column, keep);
    }
    if (other.apply.within !== undefined) keepWithin = true;
    if (other.apply.battery !== undefined) keepBattery = true;
  }
  const filters: Record<string, string[]> = { ...view.filters };
  for (const [column, values] of Object.entries(target.apply.filters)) {
    const keep = needed.get(column);
    filters[column] = (filters[column] ?? []).filter(
      (value) => !values.includes(value) || Boolean(keep?.has(value)),
    );
  }
  return {
    filters,
    within:
      target.apply.within !== undefined && !keepWithin ? undefined : view.within,
    battery:
      target.apply.battery !== undefined && !keepBattery
        ? undefined
        : view.battery,
  };
}

/**
 * The bar over the table: the shortcuts first, what is on now at the end.
 *
 * One bar and not two. The column heads are still where a filter is BUILT --
 * that decision stands -- and this is where the half-dozen that get built over
 * and over are already waiting, plus the two things a menu of values cannot
 * express at all: a duration and a percentage.
 */
/* -------------------------------------------------------------------------- */
/* The real map                                                               */
/* -------------------------------------------------------------------------- */

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const WORKER_URL = `${BASE_PATH}/maplibre/maplibre-gl-worker.mjs`;
/**
 * Brussels, which is the city the real workspace was showing -- not the
 * block's Lisbon. Offset east and north of the rows' middle so the cluster
 * draws clear of the cards in the top left and the panel down the right.
 */
const CENTER: [number, number] = [4.3795, 50.8305];
/**
 * The whole city, and the regulations with it. The map is the window now, so
 * the 12.2 this was drawn at as a 440px band showed half of Belgium -- but 13
 * cut off the Bois de la Cambre no-go, and a regulation you cannot see is not
 * on the map. 12.5 about the Ixelles line holds every zone and every dot.
 */
const ZOOM = 12.5;
/**
 * Where the dots hand over to badges -- BELOW the zoom the map opens at, so
 * what you see without touching anything is already the glyphs.
 *
 * It used to be 20, above anything the band reached, because a dot was all
 * there was to draw. Now that each stream has a glyph, "a dot until you zoom
 * in" means the map answers "what is this" only to someone who already went
 * looking. 11 is roughly the whole-of-Brussels view, so the badges are what a
 * glance gets; the plain dots survive below that, where a 28px badge per
 * vehicle would be a wall of icons over half of Belgium.
 */
const LOGO_ZOOM = 11;
/**
 * The dot radius, which also sets the badge: `useCategoryPointLayer` scales
 * `icon-size` off it so the hand-over does not jump. 8 puts the badge at about
 * 28px at the opening zoom, which is the smallest a 24-grid glyph is still
 * read at -- the glyph gets 56% of the badge, so 6 would leave it 12px.
 */
const POINT_RADIUS = 8;

/**
 * The map, drawing exactly the rows the table is showing.
 *
 * MapLibre and a CARTO basemap, which is what the DS ships and what the block
 * already uses -- `MapCanvas` takes a `mapboxToken` and will swap to genuine
 * Mapbox styles, but there is no token in this repo and mapbox-gl v2+ bills
 * per map load, so the free basemap is the honest default for a mockup.
 */
const POINT_ID = "control-table-points";
const ZONE_ID = "control-table-zones";
/** The ring around whichever mark was clicked. */
const HALO_ID = "control-table-halo";

/**
 * What a click on the map reported.
 *
 * A dot gives a position and the layer it belongs to, and the row is found by
 * matching that position. A zone gives neither usefully -- the position is
 * wherever the finger landed inside a polygon, and a regulation has no spot of
 * its own -- so it carries `name` instead, and is matched by that.
 */
type Pick_ = {
  position: [number, number];
  category: string;
  /** Set only for a regulation zone: the rule's own name. */
  name?: string;
};

/** How far a metre is in degrees at a given latitude. */
function perMetre(lat: number) {
  return {
    lng: 1 / (111_320 * Math.cos((lat * Math.PI) / 180)),
    lat: 1 / 110_540,
  };
}

/**
 * A street regulation as a polygon: the carriageway, given a width.
 *
 * Each vertex is pushed out along the average normal of the two segments that
 * meet there, then one side is walked forward and the other back. It is not a
 * true buffer -- no mitre limit, no round ends -- but across 30m of a street
 * that bends gently it draws the strip a hand would draw, and a correct
 * buffer is a geometry library this mockup has no reason to carry.
 *
 * The normal is taken in METRES, not degrees. At 51° north a degree of
 * longitude is 63% of a degree of latitude, so a normal computed in degrees
 * leans about 20° off square and the strip comes out as a parallelogram.
 */
function corridor(line: [number, number][], width: number): [number, number][] {
  const half = width / 2;
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  for (let i = 0; i < line.length; i++) {
    const here = line[i]!;
    const prev = line[Math.max(0, i - 1)]!;
    const next = line[Math.min(line.length - 1, i + 1)]!;
    const m = perMetre(here[1]);
    let dx = (next[0] - prev[0]) / m.lng;
    let dy = (next[1] - prev[1]) / m.lat;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    const nx = -dy * half;
    const ny = dx * half;
    left.push([here[0] + nx * m.lng, here[1] + ny * m.lat]);
    right.push([here[0] - nx * m.lng, here[1] - ny * m.lat]);
  }
  return [...left, ...right.reverse(), left[0]!];
}

/** The ring MapLibre draws for a regulation, whichever shape it is. */
function ringOf(zone: Zone): [number, number][] {
  return zone.kind === "area"
    ? [...zone.ring, zone.ring[0]!]
    : corridor(zone.line, zone.width);
}

/**
 * Whether a spot falls inside a ring, by ray casting.
 *
 * Crude -- flat coordinates, no winding rule, no antimeridian -- and right for
 * the job: these zones are a few hundred metres across in one city, so the
 * curvature a proper test would account for is smaller than the zones were
 * drawn to. It exists so the panel's "inside <zone>" line is computed from the
 * same geometry the map draws rather than written into the data by hand; a
 * sentence about where something is, invented, is the one thing in a mockup
 * that will mislead a reviewer.
 */
function inRing(at: [number, number], ring: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const a = ring[i]!;
    const b = ring[j]!;
    if (
      a[1] > at[1] !== b[1] > at[1] &&
      at[0] < ((b[0] - a[0]) * (at[1] - a[1])) / (b[1] - a[1]) + a[0]
    ) {
      inside = !inside;
    }
  }
  return inside;
}

/** Metres between two nearby spots, flat-earth, which is plenty across a city. */
function metresBetween(a: [number, number], b: [number, number]): number {
  const m = perMetre((a[1] + b[1]) / 2);
  return Math.hypot((a[0] - b[0]) / m.lng, (a[1] - b[1]) / m.lat);
}

/**
 * The regulation a spot sits inside, and how far the nearest parking is.
 *
 * Both read off the regulation geometry the map already has. The parking
 * distance is to the nearest vertex of the nearest `Parking` zone rather than
 * to its edge, so it is approximate -- it is a line of context on a panel, not
 * a measurement anybody will act on, and saying "41 m" when the truth is 38 is
 * a smaller lie than leaving the reader to guess.
 */
/**
 * Which regulations are parking, by name.
 *
 * Read off the regulations dataset rather than matched on the name: the zones
 * are called things like "RPZ (regulated parking zone) -- Saint-Gilles", so a
 * `startsWith("Parking")` test -- the first version of this -- matched none of
 * them and silently dropped the distance line from every panel.
 */
const PARKING_ZONES = new Set(
  (DATASETS.find((d) => d.id === "regulations")?.rows ?? [])
    .filter((row) => row.Type === "Parking")
    .map((row) => row.Regulation ?? ""),
);

function zoneContextAt(at: [number, number] | null): {
  inside: string[];
  parking: number | null;
} {
  if (!at) return { inside: [], parking: null };
  const inside: string[] = [];
  let parking: number | null = null;
  for (const [name, zone] of Object.entries(REGULATION_ZONE)) {
    const ring = ringOf(zone);
    const within = inRing(at, ring);
    if (within) inside.push(name);
    if (PARKING_ZONES.has(name)) {
      /* Standing in a parking zone is nought metres from one, which is worth
         saying plainly rather than as a rounded distance. */
      if (within) {
        parking = 0;
      } else {
        for (const vertex of ring) {
          const away = metresBetween(at, vertex);
          if (parking === null || away < parking) parking = away;
        }
      }
    }
  }
  return { inside, parking };
}

/* -------------------------------------------------------------------------- */
/* The shield a regulation wears                                              */
/* -------------------------------------------------------------------------- */

/**
 * Which custom glyph names a rule type.
 *
 * The registry already pairs them, but through `RULE_TYPES[type].icon`, which
 * hands back a React component -- and a canvas needs the geometry. So the
 * pairing is written out once here and the nodes are read from
 * `REGULATION_TYPE_ICON_NODES`, which the registry exports for exactly this.
 */
const RULE_ICON_NAME: Record<RuleType, RegulationTypeIconName> = {
  cap: "cap",
  cap_and_floor: "cap-and-floor",
  fees_subsidies: "fees",
  floor: "floor",
  low_speed: "low-speed",
  max_parked: "max-parked",
  max_unavailable: "max-unavailable",
  no_go: "no-go",
  no_parking: "no-parking",
  parking: "parking",
  operator_no_deployment: "no-deployment",
  multi_parking: "multi-parking",
};

const shieldId = (type: RuleType) => `${ZONE_ID}:${type}`;

/**
 * `RuleTypeIcon`'s banner, as a MapLibre image.
 *
 * A filled outline on the map tells you WHERE a rule applies and, by its
 * colour, roughly what family it is in -- but four rules in four colours is
 * four colours to learn, and two of them (parking green, multi-parking green)
 * are the same one. The shield pinned at the shape's middle is the same badge
 * the table's Type cell wears, so the thing on the map and the row that
 * describes it are one picture. A shield and not a disc on purpose: a disc is
 * what a point stream wears, and the two are on screen together.
 *
 * Geometry copied from `RuleTypeIcon`: the 16x21 banner, the glyph at two
 * thirds, sat on the shoulders rather than the box's centre, and the ink
 * measured against the fill rather than assumed white -- amber and green
 * cannot carry a white glyph.
 */
const SHIELD_W = 28;
const SHIELD_SCALE = 2;
const BANNER_PATH =
  "M2 0h12a2 2.435 0 0 1 2 2.435V14.32a1.2 1.461 0 0 1-.544 1.227l-6.8 5.454a1.2 1.461 0 0 1-1.312 0l-6.8-5.454A1.2 1.461 0 0 1 0 14.32V2.435A2 2.435 0 0 1 2 0Z";

function shieldSvg(type: RuleType): string {
  const color = ruleTypeColor(type);
  const ink = inkOn(color);
  const body = REGULATION_TYPE_ICON_NODES[RULE_ICON_NAME[type]]
    .map(([tag, attrs]) => {
      const a = Object.entries(attrs)
        .filter(([k]) => k !== "key")
        .map(([k, v]) => `${k}="${String(v)}"`)
        .join(" ");
      return `<${String(tag)} ${a}/>`;
    })
    .join("");
  // The glyph's own 24 grid, nested and placed in the banner's 16x21: md's
  // 16-of-24 glyph at 4, 4.6 becomes 10.667 at 2.667, 3.067.
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SHIELD_W * SHIELD_SCALE}" ` +
    `height="${Math.round(((SHIELD_W * 21) / 16) * SHIELD_SCALE)}" viewBox="0 0 16 21">` +
    `<path d="${BANNER_PATH}" fill="${color}"/>` +
    `<svg x="2.667" y="3.067" width="10.667" height="10.667" viewBox="0 0 24 24" fill="none" ` +
    `stroke="${ink}" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round">` +
    `${body}</svg></svg>`
  );
}

function shieldImage(type: RuleType): Promise<ImageData> {
  const w = SHIELD_W * SHIELD_SCALE;
  const h = Math.round(((SHIELD_W * 21) / 16) * SHIELD_SCALE);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("no 2d context"));
      ctx.drawImage(img, 0, 0, w, h);
      resolve(ctx.getImageData(0, 0, w, h));
    };
    img.onerror = () => reject(new Error("the shield could not be drawn"));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(shieldSvg(type))}`;
  });
}

function ControlMap({
  points,
  zones,
  pick,
  onPick,
  detail,
  markStyles,
}: {
  points: CategoryPoint[];
  /** The regulations to draw as areas. Empty when the tab is off. */
  zones: { name: string; type: string }[];
  /** What the open tooltip describes, or null. */
  pick: Pick_ | null;
  onPick: (next: Pick_ | null) => void;
  /** What to say about the picked dot. The caller holds the rows, so it writes this. */
  detail?: React.ReactNode;
  /**
   * A style per value, for the layers coloured by a column rather than whole.
   * Merged OVER the three stream colours, so a layer that is coloured by one
   * of its own columns stops using its layer colour.
   */
  markStyles?: Record<string, CategoryStyle>;
}) {
  const [map, setMap] = React.useState<MapLibreMap | null>(null);
  /** Counts styles, so the colours are re-read after a light/dark switch. */
  const [epoch, setEpoch] = React.useState(0);
  /*
   * Which basemap is under the data. Held here rather than by the page: it
   * changes nothing above the map, and swapping it rebuilds the style, which
   * bumps the epoch and puts every layer back on its own.
   */
  const [basemap, setBasemap] = React.useState<BasemapId>(DEFAULT_BASEMAP_ID);
  /** Where the tooltip sits in the band, recomputed as the map moves. */
  const [at, setAt] = React.useState<{ x: number; y: number } | null>(null);

  /*
   * MapLibre cannot follow a CSS variable, so the three layer colours are
   * resolved from the theme every time the style is rebuilt -- the same three
   * the marks on the cards and in the legend are drawn with.
   */
  const styles = React.useMemo(
    () => {
      /* Transparent, so the glyph sits ON the colour and the disc still carries
         it; its luminance is the ink's, which is what `adviseLogo` measures. */
      const on = (stream: PointStream, color: string) => {
        const ink = inkOn(color);
        return {
          color,
          logo: glyphUrl(stream, ink),
          logoKind: "transparent",
          logoLuminance: ink === "#ffffff" ? 1 : 0.0075,
        } as const;
      };
      return {
        reports: on("reports", resolveCssColor("--destructive") ?? "#dc2626"),
        infringements: on(
          "infringements",
          resolveCssColor("--destructive-ink") ?? "#b91c1c",
        ),
        vehicles: on(
          "vehicles",
          resolveCssColor("--muted-foreground") ?? "#6b7280",
        ),
        ...markStyles,
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [epoch, markStyles],
  );

  useCategoryPointLayer({
    map,
    enabled: points.length > 0,
    points,
    styles,
    logoZoom: LOGO_ZOOM,
    radius: POINT_RADIUS,
    id: POINT_ID,
    // On imagery the theme's border is a dark grey on a dark photograph, and
    // a 6px dot with no edge disappears into a roof. White is the ring the
    // satellite basemap needs; the drawn basemaps keep the theme's own.
    strokeColor: BASEMAP_BY_ID[basemap]?.imagery ? "#ffffff" : undefined,
  });

  /*
   * The regulations layer. A zone is an area, which is the one thing that
   * makes Regulations unlike the other three, so it gets a fill and an outline
   * rather than a dot -- painted in the rule type's own colour, the same one
   * the table's Type cell uses.
   */
  React.useEffect(() => {
    if (!map) return;
    const data = {
      type: "FeatureCollection" as const,
      features: zones.flatMap(({ name, type }) => {
        const zone = REGULATION_ZONE[name];
        if (!zone) return [];
        const key = RULE_TYPE_KEY[type] ?? "no_parking";
        return [
          {
            type: "Feature" as const,
            /* `name` so a click on the fill can say which rule it landed on:
               a zone has no position of its own to match a row by, the way a
               dot does. */
            properties: {
              color: ruleTypeColor(key),
              shield: shieldId(key),
              name,
            },
            geometry: {
              type: "Polygon" as const,
              coordinates: [ringOf(zone)],
            },
          },
        ];
      }),
    };

    const source = map.getSource(ZONE_ID);
    if (source && "setData" in source) {
      (source as { setData: (d: typeof data) => void }).setData(data);
      return;
    }
    if (!map.isStyleLoaded()) return;
    map.addSource(ZONE_ID, { type: "geojson", data });
    // Under the dots: a zone is the ground a vehicle stands on, and a fill
    // over the marks would hide the thing the zone is about.
    const below = map.getLayer(`${POINT_ID}-dots`)
      ? `${POINT_ID}-dots`
      : undefined;
    map.addLayer(
      {
        id: `${ZONE_ID}-fill`,
        type: "fill",
        source: ZONE_ID,
        paint: { "fill-color": ["get", "color"], "fill-opacity": 0.14 },
      },
      below,
    );
    map.addLayer(
      {
        id: `${ZONE_ID}-line`,
        type: "line",
        source: ZONE_ID,
        paint: {
          "line-color": ["get", "color"],
          "line-width": 1.25,
          "line-opacity": 0.8,
        },
      },
      below,
    );
    /* The one that was clicked, in the zone's own colour at three times the
       weight. Filtered to nothing until a click names a zone. */
    map.addLayer(
      {
        id: `${ZONE_ID}-chosen`,
        type: "line",
        source: ZONE_ID,
        filter: ["==", ["get", "name"], ""],
        paint: {
          "line-color": ["get", "color"],
          "line-width": 3.5,
          "line-opacity": 1,
        },
      },
      below,
    );
  }, [map, epoch, zones]);

  /*
   * The shield at each zone's middle, which is what makes a shape on the map
   * answer "which rule is this" on its own. MapLibre puts a point symbol on a
   * polygon at the shape's own label point, so there is no centroid to work
   * out here; and the images are per rule type, four of them, not per zone.
   */
  React.useEffect(() => {
    if (!map || zones.length === 0) return;
    const marks = `${ZONE_ID}-marks`;
    let cancelled = false;
    const types = [
      ...new Set(zones.map(({ type }) => RULE_TYPE_KEY[type] ?? "no_parking")),
    ];
    void (async () => {
      const drawn = await Promise.all(
        types.map(async (type) => [type, await shieldImage(type)] as const),
      );
      if (cancelled || !map.getSource(ZONE_ID)) return;
      for (const [type, image] of drawn) {
        const id = shieldId(type);
        if (map.hasImage(id)) map.removeImage(id);
        map.addImage(id, image, { pixelRatio: SHIELD_SCALE });
      }
      if (map.getLayer(marks)) return;
      // Under the dots, for the same reason the fill is: the vehicle standing
      // in the zone is the thing being looked for, and a shield over a badge
      // would hide it.
      const below = map.getLayer(`${POINT_ID}-dots`)
        ? `${POINT_ID}-dots`
        : undefined;
      map.addLayer(
        {
          id: marks,
          type: "symbol",
          source: ZONE_ID,
          layout: {
            "icon-image": ["get", "shield"],
            // The banner has a point at its foot: that point is the place.
            "icon-anchor": "bottom",
            "icon-allow-overlap": true,
            "icon-ignore-placement": true,
          },
        },
        below,
      );
    })();
    return () => {
      cancelled = true;
      try {
        if (map.getLayer(marks)) map.removeLayer(marks);
      } catch {
        /* the map is gone */
      }
    };
  }, [map, epoch, zones]);

  /*
   * Clicking a dot. The layer's features carry only a category and a point --
   * which is enough, because folding made one thing one dot, so the pair is
   * an identity the caller can look a row up by.
   */
  React.useEffect(() => {
    if (!map) return;
    const dots = `${POINT_ID}-dots`;
    // Both of the hook's layers, because they hand over on zoom: above
    // LOGO_ZOOM the dots layer is out of its maxzoom and renders nothing, so
    // querying it alone would make every badge on the opening view unclickable.
    const marks = [dots, `${POINT_ID}-logos`];
    const drawn = () => marks.filter((layer) => map.getLayer(layer));
    // A 6px dot is not a 6px target. The query takes a box as well as a
    // point, so the dot keeps the size it is drawn at while the hand gets
    // something it can hit -- 44px across on touch, which is where this is
    // read in the field.
    const grab = () =>
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: coarse)").matches
        ? 22
        : 12;
    const hit = (e: { lngLat: { lng: number; lat: number } }) => {
      const at = map.project([e.lngLat.lng, e.lngLat.lat]);
      const r = grab();
      const box: [[number, number], [number, number]] = [
        [at.x - r, at.y - r],
        [at.x + r, at.y + r],
      ];
      const found = map.queryRenderedFeatures(box, { layers: drawn() })[0];
      if (found) {
        const g = found.geometry as {
          type: string;
          coordinates: [number, number];
        };
        return onPick({
          position: g.coordinates,
          category: String(
            (found.properties as { category?: string })?.category ?? "",
          ),
        });
      }
      /*
       * Nothing on a mark, so try the zones underneath. A dot wins a tie by
       * being queried first: the marks are drawn over the fills, and a click
       * on a vehicle standing in a no-go zone is a click on the vehicle.
       *
       * Queried at the exact point rather than through the 44px box the dots
       * get -- a zone is hundreds of metres across and needs no help being
       * hit, and a fat box would swallow clicks meant for the empty map
       * beside one.
       */
      const fill = `${ZONE_ID}-fill`;
      const zone = map.getLayer(fill)
        ? map.queryRenderedFeatures(
            [at.x, at.y] as unknown as [number, number],
            {
              layers: [fill],
            },
          )[0]
        : undefined;
      if (zone) {
        return onPick({
          position: [e.lngLat.lng, e.lngLat.lat],
          category: "regulations",
          name: String((zone.properties as { name?: string })?.name ?? ""),
        });
      }
      return onPick(null);
    };
    const enter = () => void (map.getCanvas().style.cursor = "pointer");
    const leave = () => void (map.getCanvas().style.cursor = "");
    map.on("click", hit);
    for (const layer of marks) {
      map.on("mouseenter", layer, enter);
      map.on("mouseleave", layer, leave);
    }
    return () => {
      map.off("click", hit);
      for (const layer of marks) {
        map.off("mouseenter", layer, enter);
        map.off("mouseleave", layer, leave);
      }
    };
  }, [map, epoch, onPick]);

  /*
   * The ring around the mark that was clicked.
   *
   * A layer of its own, with a source of one feature, rather than a paint
   * expression on the dots: that layer belongs to `useCategoryPointLayer`,
   * and a page reaching into another component's paint to say "this one is
   * selected" is a page that breaks the next time the hook changes. Drawn
   * under the dots, so the mark keeps its own colour and the ring reads as
   * something around it.
   *
   * Zones get the same answer in their own terms -- a heavier outline on the
   * one that was hit -- because a zone has no dot to ring.
   */
  React.useEffect(() => {
    if (!map) return;
    const ring = resolveCssColor("--primary-ink") ?? "#0f766e";
    const spot =
      pick && pick.category !== "regulations" ? pick.position : undefined;
    const data = {
      type: "FeatureCollection" as const,
      features: spot
        ? [
            {
              type: "Feature" as const,
              properties: {},
              geometry: { type: "Point" as const, coordinates: spot },
            },
          ]
        : [],
    };
    const chosen = `${ZONE_ID}-chosen`;
    if (map.getLayer(chosen)) {
      map.setFilter(chosen, [
        "==",
        ["get", "name"],
        pick?.category === "regulations" ? (pick.name ?? "") : "",
      ]);
    }
    const source = map.getSource(HALO_ID);
    if (source && "setData" in source) {
      (source as { setData: (d: typeof data) => void }).setData(data);
      return;
    }
    if (!map.isStyleLoaded()) return;
    map.addSource(HALO_ID, { type: "geojson", data });
    map.addLayer(
      {
        id: `${HALO_ID}-ring`,
        type: "circle",
        source: HALO_ID,
        paint: {
          "circle-radius": POINT_RADIUS + 8,
          "circle-color": ring,
          "circle-opacity": 0.16,
          "circle-stroke-color": ring,
          "circle-stroke-width": 2,
        },
      },
      map.getLayer(`${POINT_ID}-dots`) ? `${POINT_ID}-dots` : undefined,
    );
  }, [map, epoch, pick]);

  /* The tooltip is drawn in the page, so it has to follow the camera. */
  React.useEffect(() => {
    if (!map || !pick) return setAt(null);
    const place = () => {
      const p = map.project(pick.position);
      // Kept clear of the band's edges: it is clipped there, and half a
      // tooltip is worse than one that has moved a little.
      const w = map.getContainer().clientWidth;
      setAt({
        x: Math.min(Math.max(p.x, 118), Math.max(118, w - 118)),
        y: p.y,
      });
    };
    place();
    map.on("move", place);
    return () => void map.off("move", place);
  }, [map, pick]);

  return (
    <>
      <MapCanvas
        basemap={basemap}
        className={cn(
          "absolute inset-0",
          /*
           * The basemap's credit is a legal line, not a label. It stays
           * present and readable -- OSM's licence asks for that -- but at the
           * weight of a footnote: no white pill, no 24px info button, muted
           * text at 10px. Always open, since with nothing to expand the
           * toggle is a control that does nothing.
           */
          // Important throughout: maplibre styles these with two and three
          // class selectors of its own, which a single-class utility ties
          // with and loses to on order.
          "[&_.maplibregl-ctrl-attrib]:!bg-transparent [&_.maplibregl-ctrl-attrib]:!rounded-none [&_.maplibregl-ctrl-attrib]:!p-0 [&_.maplibregl-ctrl-attrib]:!pr-1 [&_.maplibregl-ctrl-attrib]:!shadow-none",
          "[&_.maplibregl-ctrl-attrib-button]:!hidden",
          "[&_.maplibregl-ctrl-attrib-inner]:text-muted-foreground [&_.maplibregl-ctrl-attrib-inner]:!block [&_.maplibregl-ctrl-attrib-inner]:text-[10px] [&_.maplibregl-ctrl-attrib-inner]:leading-4 [&_.maplibregl-ctrl-attrib-inner]:opacity-70",
          "[&_.maplibregl-ctrl-attrib-inner_a]:!text-inherit [&_.maplibregl-ctrl-attrib-inner_a]:no-underline",
          // The tray sits on the map's bottom edge, which is where MapLibre
          // puts the credit. Lifting it by the tray's live height keeps it
          // readable at every size the tray can be dragged to, which is what
          // the licence asks for -- a credit under a panel is not shown.
          "[&_.maplibregl-ctrl-bottom-right]:!bottom-[var(--tray,0px)]",
        )}
        workerUrl={WORKER_URL}
        center={CENTER}
        zoom={ZOOM}
        /*
         * No `cooperativeGesturesBelow`, so the wheel pans and zooms on its
         * own with no key held. That guard exists for a map embedded in a page
         * that scrolls, where a wheel has somewhere else to go; this map IS
         * the screen, and nothing behind it moves.
         */
        onStyleReady={(ready) => {
          setMap(ready);
          setEpoch((n) => n + 1);
        }}
        aria-label="Map of the rows the table is showing"
        fallback={
          <div className="text-muted-foreground flex h-full items-center justify-center p-4 text-center text-sm">
            The map could not be drawn on this device. The table still works.
          </div>
        }
      />
      {pick && at && detail ? (
        <div
          className={cn(
            "absolute z-30 w-[14.5rem] -translate-x-1/2",
            // Above the dot by default, below it when the dot sits high: the
            // bar and the cards live in that strip, and a tooltip behind a
            // card is a tooltip nobody read. 240 is the bar plus two rows of
            // cards, which is as deep as they wrap.
            at.y < 240 ? "pt-2" : "-translate-y-full pb-2",
          )}
          style={{ left: at.x, top: at.y }}
        >
          <div className="bg-card relative rounded-lg border p-2.5 shadow-lg">
            {detail}
            {/* The stem, pointing back at the dot it came from. */}
            <span
              aria-hidden
              className={cn(
                "bg-card absolute left-1/2 size-[9px] -translate-x-1/2 rotate-45",
                at.y < 240
                  ? "-top-[5px] border-t border-l"
                  : "-bottom-[5px] border-r border-b",
              )}
            />
          </div>
        </div>
      ) : null}

      {/*
       * The house stepper and the house picker, rather than two more buttons
       * written here: the zoom stack and the basemap tile are one control in
       * every other map in the system, and this map is not special. The
       * popover opens to the left, because to the north is the band's edge.
       */}
      <MapControls
        // Above the tray, and above the credit line that rides on it.
        className="absolute right-4 bottom-[calc(var(--tray,0px)+2.75rem)] z-10"
        onZoomIn={() => map?.zoomIn()}
        onZoomOut={() => map?.zoomOut()}
        basemap={
          <BasemapSwitcher
            value={basemap}
            onValueChange={setBasemap}
            side="left"
            align="end"
          />
        }
      />
    </>
  );
}

/**
 * Rows to dots. A row with nowhere to be drawn is dropped rather than guessed
 * at, so the map can hold fewer marks than the table holds rows.
 */
/**
 * The key a dot is coloured by: its layer, or a value within it.
 *
 * Prefixed with the dataset because two layers can be coloured by columns that
 * share a value -- Voi appears in Reported devices and in Vehicles -- and the
 * map draws all four at once off one style map. Without the prefix the second
 * layer would silently repaint the first.
 */
const markKey = (dataset: string, value: string) => `${dataset}:${value}`;

/**
 * The layer a mark's category belongs to, whichever shape the category took.
 *
 * Every consumer of a category -- the key, the click that finds the row behind
 * a dot, the panel that is built for one dataset -- wants the LAYER, and only
 * the key wants the value as well. So the prefix is cut back off in one place
 * rather than at each of them, and turning the colour on cannot quietly stop a
 * dot from answering a click.
 */
const markStream = (category: string): string => {
  const cut = category.indexOf(":");
  return cut < 0 ? category : category.slice(0, cut);
};

/**
 * The key to read a colour-by column off a row.
 *
 * `keyOf` because the bucketed columns are what anyone means: colouring by
 * "Open since" means the four ages -- under 6 h, over 24 h -- and not twelve
 * distinct timestamps, which would be twelve colours and no pattern.
 */
const colorByKey = (set: DatasetSpec, column: string | null): string | null =>
  column ? keyOf(set, column) : null;

function pointsOf(
  rows: Row[],
  fallback: Dataset | null,
  /** The column the layer is coloured by, or null for one colour a layer. */
  by: string | null,
): CategoryPoint[] {
  const out: CategoryPoint[] = [];
  for (const row of rows) {
    const position = posOf(row);
    const dataset = row._dataset ?? fallback;
    if (!position || !dataset) continue;
    const value = by ? (row[by] ?? "") : "";
    out.push({
      position,
      category: value ? markKey(dataset, value) : dataset,
    });
  }
  return out;
}

/** The table, for whichever dataset is open. */
/* -------------------------------------------------------------------------- */
/* What a cell draws                                                          */
/* -------------------------------------------------------------------------- */

/**
 * The four kinds of vehicle, as one icon each.
 *
 * `Bike` and `Car` are Lucide's own. Lucide has no kick scooter and no moped,
 * and those are most of a European shared fleet, so the two come from
 * `fleet-icons` -- redrawn on Lucide's grid from the Vianova Design System 1.1
 * Figma library, the way `regulation-type-icons` did production's shields.
 */
function VehicleTypeIcon({
  type,
  className,
}: {
  type: string;
  className?: string;
}) {
  const size = cn("size-3.5 shrink-0", className);
  if (type === "Bike") return <Bike aria-hidden className={size} />;
  if (type === "Car") return <Car aria-hidden className={size} />;
  if (type === "Moped") return <Moped aria-hidden className={size} />;
  return <Scooter aria-hidden className={size} />;
}

/** Where a report came from. */
function OriginIcon({
  origin,
  className,
}: {
  origin: string;
  className?: string;
}) {
  const size = cn("size-3.5 shrink-0", className);
  if (origin === "Citizen") return <User aria-hidden className={size} />;
  if (origin === "Automatic") return <Cpu aria-hidden className={size} />;
  return <ShieldCheck aria-hidden className={size} />;
}

/**
 * A timestamp and the age beside it, with the AGE first.
 *
 * The data writes both into one cell ("Dec 5, 08:36 · 2 d 6 h") and the string
 * reads front to back, which puts the calendar date -- the part nobody is
 * asking about -- in the scanning column. Every slice over this data is about
 * how long something has been going on, so the duration leads and the stamp
 * follows it, quiet, for the one time in ten it is the thing you want.
 */
function TimeCell({ value }: { value: string }) {
  const [stamp, age] = value.split(" · ");
  if (!age) return <span className="tabular-nums">{value}</span>;
  return (
    <span className="flex items-baseline gap-1.5">
      <span className="tabular-nums">{age}</span>
      <span className="text-muted-foreground text-xs tabular-nums">
        {stamp}
      </span>
    </span>
  );
}

/**
 * A vehicle's id, shortened to its first block.
 *
 * A UUID is 36 characters and about 190px of the widest column in the table,
 * and nobody reads one -- they copy it, or they match the first few characters
 * against something else. The whole id is still there on hover and still what
 * a CSV export carries.
 */
function VehicleRef({ value }: { value: string }) {
  if (!/^[0-9a-f]{8}-/i.test(value))
    return <span className="text-muted-foreground">{value}</span>;
  return (
    <span title={value} className="font-mono text-xs">
      {value.slice(0, 8)}
      <span className="text-muted-foreground/60">…</span>
    </span>
  );
}

/**
 * A battery as a meter and a number.
 *
 * "18%" and "88%" are the same shape of text and the eye has to read both to
 * tell them apart. A bar is read without reading, and the colour says which
 * band it is in -- the same three tones a status badge uses, so low battery
 * and an overdue case are the same red.
 */
function BatteryCell({ value }: { value: string }) {
  const left = percentOf(value);
  if (Number.isNaN(left))
    return <span className="text-muted-foreground">{value}</span>;
  const tone =
    left <= BATTERY_LOW
      ? "destructive"
      : left <= BATTERY_FAIR
        ? "warning"
        : "success";
  return (
    <span className="flex items-center gap-2">
      <span
        aria-hidden
        className="bg-muted h-1.5 w-10 overflow-hidden rounded-full"
      >
        <span
          className={cn("block h-full rounded-full", STATUS_TONE_DOT[tone])}
          style={{ width: `${Math.max(left, 4)}%` }}
        />
      </span>
      <span className="tabular-nums">{value}</span>
    </span>
  );
}

/** What a vehicle is doing, as the same quiet badge every other state uses. */
const STATE_TONE: Record<string, "info" | "warning" | "neutral"> = {
  "In use": "info",
  Maintenance: "warning",
  Parked: "neutral",
};

/**
 * What a cell draws, where that is more than its text.
 *
 * Regulations get the registry's own furniture rather than words: the rule
 * type is the banner icon the regulations workspace puts at the head of each
 * row, and the two states are status badges. The point of a mockup built on
 * the DS is that a regulation looks here the way it looks there.
 */
function cellOf(dataset: Dataset, column: string, row: Row): React.ReactNode {
  const raw = row[column] ?? "";
  // An empty cell is written as an em dash so the column keeps its shape; it
  // is not a value, so it is not drawn at the weight of one.
  if (raw === "" || raw === "—")
    return <span className="text-muted-foreground">—</span>;

  if (column === "Status")
    return (
      <StatusBadge tone={STATUS_TONE[raw] ?? "neutral"}>{raw}</StatusBadge>
    );
  if (TIME_COLUMNS.includes(column)) return <TimeCell value={raw} />;
  if (column === "Vehicle") return <VehicleRef value={raw} />;
  if (column === "Operator") return <OperatorCell name={raw} />;
  if (column === "Battery") return <BatteryCell value={raw} />;
  if (column === "State" && dataset !== "regulations")
    return <StatusBadge tone={STATE_TONE[raw] ?? "neutral"}>{raw}</StatusBadge>;
  if (column === "Vehicle type")
    return (
      <span className="flex items-center gap-1.5">
        <VehicleTypeIcon type={raw} className="text-muted-foreground" />
        {raw}
      </span>
    );
  if (column === "Origin")
    return (
      <span className="flex items-center gap-1.5">
        <OriginIcon origin={raw} className="text-muted-foreground" />
        {raw}
      </span>
    );

  if (dataset === "regulations") {
    if (column === "Type")
      return (
        <span className="flex items-center gap-1.5">
          <RuleTypeIcon
            type={RULE_TYPE_KEY[row.Type ?? ""] ?? "no_parking"}
            size="md"
          />
          {row.Type}
        </span>
      );
    if (column === "Active")
      return (
        <span className="flex items-center gap-2">
          <StatusBadge tone={row._on === "In force" ? "success" : "neutral"}>
            {row._on}
          </StatusBadge>
          <span className="text-muted-foreground text-xs">{row.Active}</span>
        </span>
      );
    if (column === "Breaching now")
      return row._breached === "Breaching" ? (
        <StatusBadge tone="destructive">{row[column]} breaching</StatusBadge>
      ) : (
        <span className="text-muted-foreground">—</span>
      );
  }

  return raw;
}

/**
 * The columns a table starts without, per dataset.
 *
 * Not a shorter `columns` in the data, because the column still exists: it is
 * in `filters`, the card's "By column" offers it, the Columns menu puts it back
 * and the CSV carries it. What it is not is worth a ninth of the width while
 * every case on screen is open -- `Closed on` and `Outcome` are a column of em
 * dashes until a case closes, and two of those read as a table that has
 * nothing to say. A default and not a rule: a workspace watching last
 * quarter's closed cases wants both, and says so in one menu.
 */
const HIDDEN_AT_FIRST: Record<Dataset, string[]> = {
  reports: ["Closed on", "Outcome"],
  infringements: [],
  vehicles: [],
  regulations: [],
};

/**
 * The column a dataset cannot hide: its reference.
 *
 * Always the first one, which is how every dataset here is written -- a case
 * number, a vehicle, a rule's name. Hide it and a row stops being a row of
 * anything; the menu leaves it ticked and unclickable rather than letting the
 * table be emptied of its own subject.
 */
const refColumn = (set: DatasetSpec): string => set.columns[0] ?? "";

/**
 * Which columns the table draws.
 *
 * In the tray's header and not on a column, because it is a statement about
 * the table and not about any one column: the two filters that ARE about a
 * column -- narrow it, sort by it -- are already on its head, and a third
 * item there saying "and also remove me" would read as a filter that empties
 * itself. It sits beside Export CSV, which is the other thing in this header
 * that is about the table as a whole.
 *
 * Hidden rather than reordered. Order is the dataset's own and carries meaning
 * -- reference, state, what happened, who, when -- and a workspace where
 * everyone has dragged the columns somewhere else is a workspace where no two
 * people can read each other's screen.
 */
function ColumnsMenu({
  set,
  hidden,
  onToggle,
  onReset,
}: {
  set: DatasetSpec;
  hidden: string[];
  onToggle: (column: string) => void;
  onReset: () => void;
}) {
  const ref = refColumn(set);
  const dflt = HIDDEN_AT_FIRST[set.id];
  const changed =
    hidden.length !== dflt.length ||
    hidden.some((column) => !dflt.includes(column));
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            aria-label="Which columns the table shows"
            className="pointer-coarse:h-11"
          >
            <Columns3 data-icon="inline-start" />
            Columns
            {hidden.length > 0 ? (
              /* How many are put away, so a table missing a column says so in
                 the header rather than only in the menu nobody has opened. */
              <span className="text-muted-foreground tabular-nums">
                {set.columns.length - hidden.length}/{set.columns.length}
              </span>
            ) : null}
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuGroup>
          {set.columns.map((column) => (
            <DropdownMenuCheckboxItem
              key={column}
              checked={!hidden.includes(column)}
              disabled={column === ref}
              onCheckedChange={() => onToggle(column)}
            >
              {column}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={!changed} onClick={onReset}>
          Reset
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * How much of the table's width a column asks for, relative to its siblings.
 *
 * The table is far wider than its contents: seven columns of short strings in
 * a tray that runs the width of the window. Something has to take the
 * leftover. Sizing every column to its contents and parking the slack in one
 * empty cell at the right kept the columns tight, but left the table reading
 * as a block of text pushed into the left third with half a screen of nothing
 * after it. Sharing it out instead gives each column room in proportion to
 * what it holds: a date needs more than a one-word origin, and a reason needs
 * more than either.
 *
 * These are shares, not pixels, so they hold at any tray width and at any
 * number of visible columns -- the Columns menu can hide four of them and the
 * rest simply divide what is left.
 */
const COLUMN_SHARE: Record<string, number> = {
  "Case #": 8,
  Status: 11,
  Reason: 14,
  Operator: 10,
  Vehicle: 11,
  Origin: 9,
  "Open since": 13,
  "Closed on": 13,
  Outcome: 13,
  "Vehicle type": 11,
  Regulation: 14,
  "Last event": 13,
  State: 11,
  Reported: 13,
  Battery: 9,
  Type: 12,
  Zone: 13,
  "Applies to": 12,
  Active: 10,
  "Breaching now": 11,
};

/** A column nobody sized gets a middling share rather than nothing. */
const shareOf = (column: string): number => COLUMN_SHARE[column] ?? 11;

/**
 * How tight the table is drawn, by how much height it was given.
 *
 * Three steps and not a continuous scale: a row that changed height with
 * every pixel of a drag would be unreadable while the drag was happening,
 * and the eye cannot use a 1px difference anyway. The steps are set where a
 * row would otherwise be lost -- each one buys back about two rows.
 */
const DENSITY = {
  comfortable: "[&_td]:py-1.5 [&_th]:h-9",
  compact: "[&_td]:py-1 [&_th]:h-8",
  dense: "text-[13px] [&_td]:py-0.5 [&_th]:h-7",
} as const;

const densityFor = (room: number | undefined): keyof typeof DENSITY =>
  room === undefined || room >= 340
    ? "comfortable"
    : room >= 220
      ? "compact"
      : "dense";

function Rows({
  dataset,
  /** The rows to list. The caller owns them, because a view narrows them. */
  rows,
  /** Where the filters live: nowhere, or on the column heads. */
  headerFilters,
  view = NO_VIEW,
  onFilter,
  onSort,
  onOpen,
  hidden = [],
  highlight,
  room,
}: {
  dataset: Dataset;
  rows: Row[];
  headerFilters: boolean;
  /** Columns the table is not drawing right now. The Columns menu owns this. */
  hidden?: string[];
  /** The row a dot on the map stands for. It is lit and the rest go quiet. */
  highlight?: Row | null;
  view?: View;
  onFilter?: (column: string, next: string[]) => void;
  onSort?: (column: string, dir: SortDirection) => void;
  /** Open this row's panel. The row itself is the control; see below. */
  onOpen?: (row: Row) => void;
  /** Height the table has to fill, in px, or undefined to stay comfortable. */
  room?: number;
}) {
  const set = DATASETS.find((d) => d.id === dataset)!;
  const columns = set.columns.filter((column) => !hidden.includes(column));
  /*
   * Only once the row is actually in this table. A dot in a layer the table
   * is not holding would otherwise fade all twelve rows and light none, which
   * reads as the table having broken rather than as the click having missed.
   */
  const marked = highlight && rows.includes(highlight) ? highlight : null;
  const lit = React.useRef<HTMLTableRowElement | null>(null);
  React.useEffect(() => {
    // `nearest`, so a row already on screen does not jump the scroll to put
    // itself in the middle.
    if (marked) lit.current?.scrollIntoView({ block: "nearest" });
  }, [marked]);
  /* Shares into percentages, over whatever columns are actually drawn. */
  const shares = columns.reduce((sum, column) => sum + shareOf(column), 0);
  return (
    /*
     * Denser than the DS's own table, on purpose: this one is read by the
     * screenful, twelve rows at a time under a map that wants the rest of the
     * window. 6px of padding instead of 8 is four more rows on screen at the
     * same tray height, which is four more cases seen without a scroll --
     * and the row is still 32px, above the 24px a pointer needs.
     *
     * Denser still as the tray is dragged down. A short tray is a user asking
     * for the map back, not for fewer cases: tightening the rows keeps six on
     * screen in a tray that would otherwise hold three.
     */
    <Table
      /*
       * The DS's Table brings its own scroll container. Wrapping it in a
       * second one left two scrollports nested: the outer took the drag and
       * carried the inner -- sticky header and all -- up out of sight, so the
       * head slid under the top edge instead of pinning to it. Giving this
       * one the height makes it the only one that scrolls.
       */
      containerClassName="h-full"
      className={cn("[&_td]:px-3 [&_th]:px-3", DENSITY[densityFor(room)])}
    >
      {/*
       * Sticky on the cells rather than on the row: `position: sticky` on a
       * `thead` is the newer of the two and the one browsers disagree about,
       * while a sticky `th` has pinned table heads for years.
       */}
      <TableHeader className="[&_th]:bg-card [&_th]:sticky [&_th]:top-0 [&_th]:z-10">
        <TableRow>
          {columns.map((column) => {
            const filterable = headerFilters && set.filters.includes(column);
            const sortable = headerFilters && TIME_COLUMNS.includes(column);
            const width = { width: `${(shareOf(column) / shares) * 100}%` };
            if (!filterable && !sortable)
              return (
                <TableHead key={column} style={width}>
                  {column}
                </TableHead>
              );
            return (
              <ColumnHeadFilter
                key={column}
                style={width}
                label={column}
                options={
                  filterable
                    ? optionsOf(set.rows, keyOf(set, column)).map((value) => ({
                        value,
                        label: value,
                        mark:
                          column === "Operator" ? operatorMark(value) : undefined,
                      }))
                    : []
                }
                value={view.filters[column] ?? []}
                /* This screen writes the same lists from a toggle group, a
                   chip bar and the smart filters, where emptying one is how a
                   reader stops narrowing -- so an empty list here has to go on
                   meaning every value. */
                emptyMeansAll
                onValueChange={
                  onFilter ? (next) => onFilter(column, next) : undefined
                }
                direction={
                  view.sort?.column === column ? view.sort.dir : undefined
                }
                onSort={onSort ? (dir) => onSort(column, dir) : undefined}
              />
            );
          })}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={columns.length}
              className="text-muted-foreground h-24 text-center"
            >
              No {set.label.toLowerCase()} match these filters.
            </TableCell>
          </TableRow>
        ) : null}
        {rows.map((row, i) => (
          /*
           * The row IS the control, which is what took the Actions column
           * away: twelve rows carrying one ghost button that says "Open" is a
           * ninth of the table spent repeating the one thing a row already
           * means. Keyboard reach is kept by hand rather than lost with it --
           * a `tr` cannot be a button, so it is given the row's own role and
           * answers Enter and Space the way the button it replaced did.
           */
          <TableRow
            key={i}
            ref={row === marked ? lit : undefined}
            data-marked={row === marked ? "on" : undefined}
            tabIndex={onOpen ? 0 : undefined}
            onClick={onOpen ? () => onOpen(row) : undefined}
            onKeyDown={
              onOpen
                ? (event) => {
                    if (event.key !== "Enter" && event.key !== " ") return;
                    event.preventDefault();
                    onOpen(row);
                  }
                : undefined
            }
            className={cn(
              onOpen &&
                "focus-visible:ring-ring cursor-pointer focus-visible:ring-2 focus-visible:outline-none focus-visible:-outline-offset-2",
              /*
               * Lit rather than scrolled-to-and-left-alone, and the others
               * faded rather than hidden: the point of clicking a dot is to
               * find out WHICH of the twelve it was, and a table that only
               * scrolled would leave you reading addresses to work it out.
               * The faded ones stay legible, because they are still the
               * answer to "and what is around it".
               */
              marked &&
                (row === marked
                  ? "bg-primary/15 hover:bg-primary/15"
                  : "opacity-35"),
            )}
          >
            {columns.map((column) => (
              <TableCell
                key={column}
                className={cn(
                  "whitespace-nowrap",
                  // The reference columns only. Vehicle is mono inside its own
                  // cell, which is also where it is shortened.
                  (column === "Case #" || column === "Reported") &&
                    "font-mono text-xs",
                )}
              >
                {cellOf(dataset, column, row)}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/* -------------------------------------------------------------------------- */
/* The same rows as a row of cards                                            */
/* -------------------------------------------------------------------------- */

/** Which of the two the tray is drawing. */
type TrayMode = "list" | "cards";

/**
 * Which columns a card shows, per dataset.
 *
 * Column NAMES rather than a card written per dataset, so every value still
 * goes through `cellOf` and a battery is the same meter, a status the same
 * badge and an operator the same mark whichever of the two the tray is
 * drawing. A card is a different ARRANGEMENT of this table, not a different
 * account of it -- the moment it starts saying something the table does not,
 * the switch stops being a view and becomes two datasets.
 *
 * Four or five of a dataset's seven to ten columns. The rest are what the
 * table is for.
 */
const CARD_FACE: Record<
  Dataset,
  {
    ref: string;
    /** Whether the reference is an id, which is set in mono, or a name, which is not. */
    refIsId: boolean;
    headline: string;
    badge: string;
    facts: string[];
    who?: string;
    when?: string;
  }
> = {
  reports: {
    ref: "Case #",
    refIsId: true,
    headline: "Reason",
    badge: "Status",
    facts: ["Origin", "Vehicle"],
    who: "Operator",
    when: "Open since",
  },
  infringements: {
    ref: "Vehicle",
    refIsId: true,
    headline: "Regulation",
    badge: "State",
    facts: ["Vehicle type", "Reported"],
    who: "Operator",
    when: "Last event",
  },
  vehicles: {
    ref: "Vehicle",
    refIsId: true,
    headline: "Battery",
    badge: "State",
    facts: ["Vehicle type", "Reported"],
    who: "Operator",
    when: "Last event",
  },
  regulations: {
    // The other three lead with a reference and name the thing underneath. A
    // regulation has no reference -- its name IS it -- so the place it covers
    // takes the top line and the rule itself is the headline, where it has two
    // lines to say "RPZ (regulated parking zone)" rather than "RPZ (regulat...".
    ref: "Zone",
    refIsId: false,
    headline: "Regulation",
    badge: "Breaching now",
    // Not Type: the shield in the corner already is the type, and a card
    // that says the same thing twice in 220px has said one thing.
    facts: ["Active"],
    who: "Applies to",
  },
};

/**
 * Newest first, which is the whole claim the carousel makes.
 *
 * A table has a sort and the reader sets it; a row of cards has an order
 * built into the shape, because the eye starts at the left. So the cards are
 * always most recent at the left whatever the table is sorted by -- and a
 * dataset whose rows have no time (regulations) keeps the order it has, since
 * "most recent" is not a thing a regulation is.
 */
function newestFirst(rows: Row[]): Row[] {
  if (!rows.some((row) => row._at)) return rows;
  return [...rows].sort((a, b) => (b._at ?? "").localeCompare(a._at ?? ""));
}

/** One row, as a card. */
/*
 * The Maps Embed key, which is free, restricted to that one API and to a list
 * of referrers, and therefore safe in page source -- but it is still a secret
 * of someone else's, so it is read from the environment and never written
 * here. A copy deployed without the secret simply has no live Street View in
 * it. The expression must read `process.env.NEXT_PUBLIC_...` verbatim,
 * because Next inlines it at build time by matching the text.
 */
const MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY ?? "";

/**
 * Draw a stand-in instead of calling Google. TEMPORARY.
 *
 * The flag lives here rather than in the environment so that switching it off
 * is one visible line in a diff, and so nobody has to be told which variable
 * to unset. As of 2026-12-08 the `vianova-maps` key is readable but the Maps
 * Embed API is not enabled on it, so every real embed comes back as Google's
 * own red panel -- which tells you nothing about whether the card layout
 * works, and is worse to look at than no strip at all. Fred has the ask in
 * #streetview-vip. Flip this to `false` once one strip shows a panorama.
 */
const FAKE_STREET_VIEW = true;

/** Whether a strip is drawn at all, which is what the tray's height turns on. */
const HAS_STREET_VIEW = FAKE_STREET_VIEW || Boolean(MAPS_KEY);

/**
 * A stable pseudo-random stream for one spot: mulberry32 over an FNV-1a hash
 * of the rounded coordinates.
 *
 * The same corner has to draw the same street every time. A card that
 * reshuffles its scenery whenever it re-renders reads as a bug, and the point
 * of the strip is that it looks like somewhere in particular rather than like
 * decoration.
 */
function sceneRandom(lng: number, lat: number): () => number {
  const key = `${lng.toFixed(5)},${lat.toFixed(5)}`;
  let hash = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let seed = hash >>> 0;
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A fake street, as an SVG data URL.
 *
 * Deliberately not a photograph. No stock image is licensed for a public repo,
 * and one of the wrong corner would answer a different question anyway. What
 * the strip has to settle is whether a band of dense, mid-toned, roughly
 * photographic stuff AT THIS HEIGHT makes the card read better or worse -- a
 * flat grey rectangle cannot answer that, because its whole argument is that
 * it has no weight. So: a skyline, a road, and the device parked at the kerb,
 * all drawn from the coordinates, plus a corner chip that says what it is.
 * Nobody should be able to screenshot this and believe Street View works.
 */
function fakeStreetView(lng: number, lat: number): string {
  const rand = sceneRandom(lng, lat);
  const pick = <T,>(list: readonly T[]): T =>
    list[Math.floor(rand() * list.length)]!;

  const HORIZON = 68;
  const WALLS = [
    "#8d9496",
    "#a2a7a3",
    "#7c8285",
    "#b3b0a7",
    "#96918a",
    "#9fa6a8",
  ] as const;

  let shapes = "";
  // A skyline, walked left to right so the facades touch rather than overlap.
  for (let x = -12; x < 332;) {
    const w = 24 + Math.round(rand() * 34);
    const h = 22 + Math.round(rand() * 32);
    const y = HORIZON - h;
    shapes += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${pick(WALLS)}"/>`;
    // Windows, in a loose grid, skipping some so the facade is not a waffle.
    for (let wy = y + 5; wy < HORIZON - 7; wy += 9) {
      for (let wx = x + 4; wx < x + w - 6; wx += 8) {
        if (rand() < 0.38) continue;
        shapes += `<rect x="${wx}" y="${wy}" width="4" height="5" fill="#2f3539" opacity="${(0.18 + rand() * 0.3).toFixed(2)}"/>`;
      }
    }
    x += w;
  }

  // Pavement, kerb, road.
  shapes +=
    `<rect y="${HORIZON}" width="320" height="8" fill="#a9adaa"/>` +
    `<rect y="${HORIZON + 8}" width="320" height="1.5" fill="#c3c7c4"/>` +
    `<rect y="${HORIZON + 9.5}" width="320" height="${100 - HORIZON - 9.5}" fill="#6e7275"/>`;
  for (let x = 6 + Math.round(rand() * 20); x < 320; x += 34) {
    shapes += `<rect x="${x}" y="88" width="16" height="2" fill="#cfd3d0" opacity=".55"/>`;
  }

  // The device itself, parked at the kerb: the thing the strip is there to
  // show. Scooter in profile, sized to the pavement rather than to the icon
  // grid -- at 16px tall it is scenery, not a glyph.
  /*
   * `slice` crops the sides to fill the strip, and how much it crops depends
   * on the strip's ratio, which differs between a card and the tooltip. 45 to
   * 225 is the band that survives both, so the device is never half a wheel
   * hanging off an edge.
   */
  const vx = 45 + Math.round(rand() * 180);
  shapes +=
    `<g fill="#41474a">` +
    `<circle cx="${vx}" cy="${HORIZON + 4}" r="2.4"/>` +
    `<circle cx="${vx + 12}" cy="${HORIZON + 4}" r="2.4"/>` +
    `<rect x="${vx + 1}" y="${HORIZON + 1.4}" width="10.5" height="2" rx=".8"/>` +
    `<path d="M${vx + 10.3} ${HORIZON + 2.6} ${vx + 12.6} ${HORIZON - 11}h2l-2.3 13.6z"/>` +
    `<rect x="${vx + 10}" y="${HORIZON - 12.4}" width="6" height="1.8" rx=".9"/>` +
    `</g>`;

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 100" preserveAspectRatio="xMidYMid slice">` +
    `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="#a9c3d6"/><stop offset="1" stop-color="#e3e8e5"/>` +
    `</linearGradient></defs>` +
    `<rect width="320" height="100" fill="url(#sky)"/>${shapes}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Google Street View for one spot, through the Maps Embed API. An iframe and
 * not the JavaScript API: look-around only, no overlays and no pano events,
 * and the embed is the free SKU where the dynamic one is metered.
 *
 * While `FAKE_STREET_VIEW` is on it draws `fakeStreetView` instead, at the
 * same size in the same box, so the card geometry being judged is the geometry
 * that ships.
 */
function StreetView({
  at,
  label,
  height,
  className,
}: {
  /** Where to stand, as the rest of this file holds a position: [lng, lat]. */
  at: [number, number] | null;
  label?: string;
  height: number;
  className?: string;
}) {
  const [box, setBox] = React.useState<HTMLDivElement | null>(null);
  const [near, setNear] = React.useState(false);
  /*
   * Each strip is a whole Street View app, so one is mounted only once its
   * card has come near the edge of the carousel. A view can hold a dozen rows
   * and four are on screen; without this, looking at four panoramas would
   * fetch a dozen.
   */
  React.useEffect(() => {
    if (!box || near) return;
    const watch = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setNear(true);
      },
      { rootMargin: "128px" },
    );
    watch.observe(box);
    return () => watch.disconnect();
  }, [box, near]);

  /*
   * Keyed on the two numbers rather than on `at`, which is a fresh array on
   * every render and would defeat the memo entirely -- and redrawing a few
   * hundred SVG nodes per card per render is exactly what the memo is for.
   */
  const lng = at?.[0];
  const lat = at?.[1];
  const live = !FAKE_STREET_VIEW && Boolean(MAPS_KEY);
  const src = React.useMemo(() => {
    if (lng === undefined || lat === undefined) return "";
    return live
      ? `https://www.google.com/maps/embed/v1/streetview?key=${encodeURIComponent(
          MAPS_KEY,
        )}&location=${lat},${lng}&fov=90`
      : fakeStreetView(lng, lat);
  }, [lng, lat, live]);

  if (!HAS_STREET_VIEW || !at) return null;
  return (
    <div
      ref={setBox}
      className={cn(
        "bg-muted relative shrink-0 overflow-hidden rounded-md border",
        className,
      )}
      style={{ height }}
    >
      {!near ? null : live ? (
        <iframe
          key={src}
          title={label ? `Street View at ${label}` : "Street View"}
          src={src}
          className="size-full border-0"
          allowFullScreen
          referrerPolicy="no-referrer-when-downgrade"
        />
      ) : (
        /* eslint-disable-next-line @next/next/no-img-element -- a data URL has
           nothing for the image optimiser to fetch, resize or cache. */
        <>
          <img
            src={src}
            alt={label ? `Sample view at ${label}` : "Sample view"}
            className="size-full object-cover"
          />
          {/* In the DOM rather than in the SVG, because `slice` crops the
              sides and would eat the last letters of it. Where Google's own
              attribution sits, so it reads as chrome rather than as content. */}
          {/* Left of the frame's own close button and photo counter, both of
              which own the top-right corner. */}
          <span className="absolute top-2 right-11 rounded bg-black/55 px-1.5 py-[3px] text-[10px] leading-none font-medium text-white">
            Sample view
          </span>
        </>
      )}
    </div>
  );
}

/**
 * Street View at a spot, in Google Maps proper.
 *
 * The `map_action=pano` form of the universal URL, which is the documented way
 * to hand a panorama off to the full product. The embed is deliberately
 * look-around-only, so this is the whole of the escape hatch: measure, walk
 * down the street, check the date, anything the strip cannot do.
 */
function panoHref(at: [number, number] | null): string | undefined {
  if (!at) return undefined;
  return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${at[1]},${at[0]}`;
}

/**
 * The image frame as every surface draws it: the citizen's photographs if the
 * row has any, Street View if it does not.
 *
 * One function so that a card, the panel and anything added later cannot drift
 * apart on which picture leads -- that rule is the answer to the question this
 * redesign was opened with, and it belongs in one place.
 */
function CaseFrame({
  row,
  height,
  rounded,
  controls,
  className,
  source,
  onSourceChange,
  children,
}: {
  row: Row;
  height: number | "fill";
  rounded?: "top" | "all";
  controls?: boolean;
  className?: string;
  source?: "photo" | "street";
  onSourceChange?: (source: "photo" | "street") => void;
  children?: React.ReactNode;
}) {
  const at = posOf(row);
  const label = row["Case #"] ?? row.Vehicle ?? row.Regulation;
  /* Only a report was "reported": an infringement and a vehicle both carry a
     photograph now, and neither has a citizen behind it. */
  const photoAlt = row["Case #"]
    ? undefined
    : `Photograph of the ${(row["Vehicle type"] ?? "vehicle").toLowerCase()} on site`;
  return (
    <CaseImage
      photos={photosOf(row)}
      street={at ? <StreetView at={at} label={label} height={160} /> : null}
      label={label}
      photoAlt={photoAlt}
      height={height}
      rounded={rounded}
      controls={controls}
      mapsHref={panoHref(at)}
      className={className}
      source={source}
      onSourceChange={onSourceChange}
    >
      {children}
    </CaseImage>
  );
}

/**
 * The gradient the floating text sits on.
 *
 * Tall and heavy on purpose: white type over a photograph is only legible if
 * the photograph underneath it is most of the way to black, and a timid scrim
 * is the one that fails on the one bright pavement. The cost -- that the bottom
 * of the picture is buried -- is the cost of this treatment, and was taken
 * knowingly: the generated photos put the device in the middle of the frame,
 * not at its foot.
 */
function Scrim({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/70 to-transparent",
        className,
      )}
    />
  );
}

/**
 * One row as a card.
 *
 * Two shapes, and which one a row gets is decided by whether there is a picture
 * to lead with. Anything with a position -- a report, an infringement, a
 * vehicle -- becomes a full-bleed image with the text floating on a gradient,
 * which is the treatment Miguel chose from the Airbnb reference. A regulation
 * is an area rather than a spot, so it has neither a photograph nor a panorama,
 * and keeps the plain card it always had. Giving it a grey rectangle to be
 * premium over would be worse than letting the two shapes differ.
 */
/**
 * Below this much room a card drops what it can spare, in the order it can
 * spare it: the Open button first, since the card itself opens on a click,
 * then the second line of the headline. What it never drops is the photo,
 * the status and the name -- those are the card.
 */
const CARD_TIGHT = 210;

function RowCard({
  set,
  row,
  marked = false,
  room,
}: {
  set: DatasetSpec;
  row: Row;
  /** The one a dot on the map stands for. */
  marked?: boolean;
  /** Height the card has to fill, in px. */
  room?: number;
}) {
  const tight = (room ?? 999) < CARD_TIGHT;
  const face = CARD_FACE[set.id];
  const age = face.when ? (row[face.when] ?? "").split(" · ")[1] : undefined;
  const at = posOf(row);
  const hasImage = photosOf(row).length > 0 || Boolean(at);

  if (hasImage) {
    const ref =
      face.ref === "Vehicle"
        ? (row.Vehicle ?? "").split("-")[0]
        : row[face.ref];
    const headline =
      set.id === "regulations"
        ? (row.Regulation ?? "")
        : (row[face.headline] ?? "");
    return (
      <article
        className={cn(
          "group relative flex h-full flex-col overflow-hidden rounded-xl",
          marked && "ring-primary-ink ring-2 ring-offset-1 ring-offset-card",
        )}
      >
        <CaseFrame
          row={row}
          height="fill"
          rounded="all"
          controls={false}
          className="absolute inset-0"
        >
          <Scrim className="h-3/5" />
        </CaseFrame>

        {/* Everything from here floats. White regardless of the theme, because
            what is behind it is a photograph in both. */}
        <div className="relative flex h-full flex-col p-3 text-white">
          {/* No age up here: the photo counter owns the top-right corner on an
              image card, and the age is already on the line under the
              headline. Two of them, overlapping, was the first draft. */}
          <header className="flex items-center gap-2 pr-10">
            <Mark layer={set.id} className="drop-shadow" />
            <span className="min-w-0 flex-1 truncate font-mono text-xs drop-shadow">
              {ref}
            </span>
          </header>

          <div className={cn("mt-auto flex flex-col", tight ? "gap-1" : "gap-1.5")}>
            {/* The badge keeps its real tone: the status is the one thing on
                the card a translucent pill would throw away. */}
            <div className="min-w-0">{cellOf(set.id, face.badge, row)}</div>

            <p
              className={cn(
                "text-sm leading-snug font-semibold drop-shadow",
                tight ? "line-clamp-1" : "line-clamp-2 min-h-[2lh]",
              )}
            >
              {headline}
            </p>
            <p className="truncate text-xs text-white/85 drop-shadow">
              {[
                said(face.who ? row[face.who] : ""),
                said(row[face.facts[0] ?? ""]),
                said(age),
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>

            {tight ? null : (
              <Button
                size="sm"
                className="pointer-coarse:h-11 mt-1 w-full rounded-full bg-white text-neutral-900 hover:bg-white/90"
              >
                Open {set.singular.toLowerCase()}
              </Button>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="bg-card flex h-full flex-col gap-2 rounded-xl border p-3 shadow-sm">
      <header className="flex items-center gap-2">
        {set.id === "regulations" ? (
          <RuleTypeIcon
            type={RULE_TYPE_KEY[row.Type ?? ""] ?? "no_parking"}
            size="sm"
          />
        ) : (
          <Mark layer={set.id} />
        )}
        <span
          className={cn(
            "min-w-0 flex-1 truncate",
            face.refIsId ? "font-mono text-xs" : "text-xs font-medium",
          )}
        >
          {face.ref === "Vehicle" ? (
            <VehicleRef value={row.Vehicle ?? ""} />
          ) : (
            row[face.ref]
          )}
        </span>
        {/* The age alone up here. The timestamp is in the cell below and on
            the row in the table; what a card at the front of a queue is for
            is "how long has this been going on". */}
        {age ? (
          <span className="text-muted-foreground text-xs tabular-nums">
            {age}
          </span>
        ) : null}
      </header>

      {/* Where it is, under what it is. A regulation is an area rather than a
          spot, so `posOf` gives nothing and the strip disappears -- the only
          dataset of the four that keeps its old shape. */}
      <StreetView at={posOf(row)} label={row[face.ref]} height={72} />

      {/* Two lines whether it needs them or not: side by side, a headline that
          wrapped and one that did not would push the badge and the facts under
          it to two different heights, and a carousel is read across. */}
      <div className="line-clamp-2 min-h-[2lh] min-w-0 text-sm leading-snug font-medium">
        {/* A regulation's name ends in the zone it covers ("... -- Ixelles"),
            which the top line already is. Say the place once. */}
        {set.id === "regulations"
          ? (row.Regulation ?? "")
              .replace(`\u2014 ${row.Zone ?? ""}`, "")
              .replace(/[\s\u2014]+$/, "")
          : cellOf(set.id, face.headline, row)}
      </div>

      <div className="min-w-0">{cellOf(set.id, face.badge, row)}</div>

      {/* The two or three facts that make the card worth reading instead of
          the row. Label left, value right -- a definition list and not a
          second table, because one card is one thing and there is nothing
          here to line a column up with. */}
      <dl className="mt-1 space-y-1 text-xs">
        {face.facts.map((column) => (
          <div
            key={column}
            className="flex items-baseline justify-between gap-2"
          >
            <dt className="text-muted-foreground shrink-0">{column}</dt>
            <dd className="line-clamp-2 min-w-0 text-right">
              {cellOf(set.id, column, row)}
            </dd>
          </div>
        ))}
      </dl>

      <footer className="mt-auto flex items-center gap-2 border-t pt-2 text-xs">
        <span className="min-w-0 flex-1 truncate">
          {face.who ? cellOf(set.id, face.who, row) : null}
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="lg:pointer-coarse:h-11 -my-1 h-7 text-xs"
        >
          Open
        </Button>
      </footer>
    </article>
  );
}

/**
 * The rows as a row of cards, newest at the left.
 *
 * The same rows, the same filters, the same marks -- read across instead of
 * down. A table answers "which of these", by letting you compare a column at
 * a time; this answers "what has just happened", which is the question
 * somebody watching a city asks between the other kind. It is also the shape
 * that survives the tray being short: four cards at 340px say more than four
 * rows of ten columns do.
 *
 * The DS's own Carousel (embla), so the drag, the wheel and the keyboard
 * behave as they do everywhere else; its arrows are pulled inside the tray,
 * since there is no margin out there to hang them in.
 */
function RowCarousel({
  set,
  rows,
  highlight,
  room,
}: {
  set: DatasetSpec;
  rows: Row[];
  highlight?: Row | null;
  /** Height the strip has to fill, in px. */
  room?: number;
}) {
  const marked = highlight && rows.includes(highlight) ? highlight : null;
  const tight = (room ?? 999) < CARD_TIGHT;
  const [api, setApi] = React.useState<CarouselApi | null>(null);
  const at = marked ? rows.indexOf(marked) : -1;
  React.useEffect(() => {
    /*
     * Told, not scrolled. Embla moves the strip with a transform on a
     * container that does not scroll, so the browser's own scrollIntoView has
     * nothing to act on -- which is why a dot used to light a card that
     * stayed four cards off the edge.
     */
    if (api && at >= 0) api.scrollTo(at);
  }, [api, at]);
  if (rows.length === 0)
    return (
      <div className="text-muted-foreground flex h-full items-center justify-center p-4 text-center text-sm">
        No {set.label.toLowerCase()} match these filters.
      </div>
    );
  return (
    <Carousel
      opts={{ align: "start", dragFree: true }}
      /*
       * The cards fill the tray, up to a point. Carousel's own wrapper has no
       * height of its own, so it is given one here -- otherwise the cards are
       * as tall as their text and the arrows, which centre on the carousel,
       * float in the empty half of a tray dragged tall. The cap is there
       * because past about 260px a card with four lines on it is a poster:
       * the height a table would spend on six more rows, a card cannot use.
       */
      setApi={setApi}
      className={cn(
        "relative h-full px-4 [&_[data-slot=carousel-content]]:h-full",
        tight ? "py-2" : "py-3",
      )}
      aria-label={`${set.label}, newest first`}
    >
      <CarouselContent className="-ml-3 h-full items-stretch">
        {rows.map((row, i) => (
          <CarouselItem
            key={i}
            /*
             * No fade on the others, unlike the table. A row is text on the
             * tray's own surface, so fading it dims the text; a card IS a
             * surface, and fading one turns it into a window onto the map
             * behind it -- five smeared photographs and a ring. The ring on
             * the one that matched, and the strip scrolling to it, say the
             * same thing without taking the band apart.
             */
            className="basis-56 pl-3 sm:basis-60"
          >
            <RowCard
              set={set}
              row={row}
              marked={row === marked}
              room={room}
            />
          </CarouselItem>
        ))}
      </CarouselContent>
      {/* Inside the tray and over the cards, not in a gutter it does not
          have. Hidden from a touch pointer, which drags. */}
      <CarouselPrevious className="bg-card/90 pointer-coarse:hidden left-1 backdrop-blur" />
      <CarouselNext className="bg-card/90 pointer-coarse:hidden right-1 backdrop-blur" />
    </Carousel>
  );
}

/* -------------------------------------------------------------------------- */
/* The panel a dot opens                                                        */
/* -------------------------------------------------------------------------- */

/**
 * What happened to a case, as a list of moments.
 *
 * Derived from the row's own fields rather than from a separate story table:
 * the origin, the opening timestamp, the operator, the status and the outcome
 * between them say the whole of it, and anything invented on top would be a
 * fourth version of a history the table and the card already tell twice.
 */
/** A dataset's "—" for an empty cell, which is not a value worth printing. */
const said = (value: string | undefined): string =>
  value && value !== "—" ? value : "";

/** The date out of a "Dec 4, 12:40 · 3 d" cell, without the age after it. */
const stamp = (value: string | undefined): string =>
  said(value).split(" · ")[0] ?? "";

function storyOf(row: Row): { when: string; what: string; done?: boolean }[] {
  const opened = stamp(row["Open since"]) || stamp(row["Last event"]);
  const closed = stamp(row["Closed on"]);
  const operator = row.Operator || "the operator";
  const story: { when: string; what: string; done?: boolean }[] = [];

  /*
   * A closed case carries only its closing time: `Open since` goes to "—" the
   * moment it is resolved, and `_at` becomes the close. So the earlier moments
   * are printed without a timestamp rather than with an invented one -- an
   * empty column is honest, and "—" in a date column reads as a bug.
   */
  story.push({
    when: opened,
    what:
      row.Origin === "Citizen"
        ? "Reported by a citizen, with photos"
        : row.Origin === "Automatic"
          ? "Raised automatically from telemetry"
          : "Reported by an officer",
  });
  story.push({
    when: opened,
    what: `E-mail to ${operator} with the link to this case`,
  });
  if (
    row.Status === "Seen" ||
    row.Status === "Resolved" ||
    row.Status === "Rejected"
  ) {
    story.push({ when: "", what: `${operator} opened the case` });
  }
  if (closed) {
    story.push({
      when: closed,
      what: said(row.Outcome) || "Closed",
      done: true,
    });
  }
  return story;
}

/**
 * A distance, in the unit a reader would use for it.
 *
 * Under a kilometre it is metres, because "41 m from the nearest parking" is a
 * walk somebody can picture. Over it, "1.1 km" -- the first version printed
 * "1130 m", which is both harder to read and falsely precise about a figure
 * measured to the corner of a polygon.
 */
function farLabel(metres: number): string {
  /* Standing in one: the "Inside <zone>" line above has already said so, and
     "0 m from the nearest parking" under it read as a bug. */
  if (metres < 1) return "";
  if (metres < 1000) return `${Math.round(metres)} m from the nearest parking`;
  return `${(metres / 1000).toFixed(1)} km from the nearest parking`;
}

/** One moment in the panel's history. */
function Moment({
  when,
  what,
  done,
}: {
  when: string;
  what: string;
  done?: boolean;
}) {
  return (
    <li className="group relative flex gap-2.5 pb-3 last:pb-0">
      {/* The rail is drawn by the item rather than by the list so the last one
          can stop it, instead of a line running on into the actions below. */}
      <span
        aria-hidden
        className="bg-border absolute top-3.5 bottom-0 left-[3.5px] w-px group-last:hidden"
      />
      <span
        aria-hidden
        className={cn(
          "relative mt-1.5 size-2 shrink-0 rounded-full",
          done ? "bg-primary" : "bg-muted-foreground/50",
        )}
      />
      {/* Wide enough for "Dec 4, 12:40" on one line: at w-16 every date in the
          set wrapped, which turned a four-line history into eight. */}
      <span className="text-muted-foreground w-[5.25rem] shrink-0 text-[11px] tabular-nums">
        {when}
      </span>
      <span className="min-w-0 flex-1 text-xs">{what}</span>
    </li>
  );
}

/** A label-and-value line, which is most of what a panel is. */
function Fact({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1">
      <dt className="text-muted-foreground shrink-0 text-xs">{label}</dt>
      <dd className="min-w-0 text-right text-xs">{children}</dd>
    </div>
  );
}

/**
 * The contextual panel one dot opens, anchored top right over the map.
 *
 * This replaces the map tooltip. The tooltip could hold a reference, a line of
 * text and a strip; everything that makes a case actionable -- the evidence,
 * where it sits against the rules, what has been done about it and what can be
 * done next -- needs a column, so it gets one.
 *
 * A regulation gets a shorter version of the same panel: it has no photograph,
 * no panorama and no history, and padding it out to match the others would be
 * three fields and a map inset of a zone already visible behind the panel.
 */
function PickPanel({
  row,
  dataset,
  onClose,
}: {
  row: Row;
  dataset: Dataset;
  onClose: () => void;
}) {
  const set = DATASETS.find((d) => d.id === dataset) ?? DATASETS[0]!;
  const at = posOf(row);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const context = React.useMemo(() => zoneContextAt(at), [at?.[0], at?.[1]]);
  const story = dataset === "regulations" ? [] : storyOf(row);
  const ref = row["Case #"] ?? row.Vehicle ?? row.Regulation ?? "";
  const face = CARD_FACE[dataset];

  /*
   * Which source the frame is showing, held here rather than in the frame
   * because the headline has to move out of its way. In Street View, Google's
   * attribution and the "shows the place, not the vehicle" line own the foot of
   * the image -- so the chip and the title come off the photograph and sit on
   * the card surface instead, for that state only.
   */
  const [source, setSource] = React.useState<"photo" | "street">("photo");
  const onPhoto = source === "photo" && photosOf(row).length > 0;

  const title = (
    <>
      <p className="text-sm leading-snug font-semibold">
        {row[face.headline] ?? ""}
      </p>
      <p className="truncate text-[11px]">
        {[
          said(row.Operator),
          ref === row.Vehicle ? "" : ((row.Vehicle ?? "").split("-")[0] ?? ""),
          said(row.Origin),
          stamp(row["Open since"]) ||
            stamp(row["Closed on"]) ||
            stamp(row["Last event"]),
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
    </>
  );

  const header = (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label="Close"
      onClick={onClose}
      className="absolute top-2 right-2 z-20 rounded-full bg-black/45 text-white backdrop-blur-sm hover:bg-black/65 hover:text-white pointer-coarse:size-11"
    >
      <X />
    </Button>
  );

  /* ---- the short panel a zone gets ---- */
  if (dataset === "regulations") {
    return (
      <aside
        data-slot="control-pick-panel"
        aria-label={`${set.singular} ${ref}`}
        className="bg-card absolute top-17 right-4 z-20 flex w-[21rem] max-w-[calc(100%-2rem)] flex-col overflow-hidden rounded-xl border shadow-lg"
      >
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Close"
          onClick={onClose}
          className="absolute top-2 right-2 z-20 pointer-coarse:size-11"
        >
          <X />
        </Button>
        <header className="flex items-start gap-3 p-3 pr-12">
          <RuleTypeIcon
            type={RULE_TYPE_KEY[row.Type ?? ""] ?? "no_parking"}
            size="sm"
          />
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold">
              {row.Zone ?? ref}
            </h2>
            <p className="text-muted-foreground truncate text-xs">
              {row.Type} · {row["Applies to"]}
            </p>
          </div>
        </header>
        <dl className="divide-border divide-y border-t px-3">
          <Fact label="Active">{row.Active}</Fact>
          <Fact label="Breaching now">
            {cellOf("regulations", "Breaching now", row)}
          </Fact>
        </dl>
        <div className="flex flex-col gap-2 p-3">
          <Button className="w-full pointer-coarse:h-11">
            <TriangleAlert data-icon="inline-start" />
            See these infringements
          </Button>
          {/* Kept on Miguel's instruction: a rule you can read but not change
              is a dead end, and the panel is where somebody has just decided
              the rule is wrong. */}
          <Button variant="outline" className="w-full pointer-coarse:h-11">
            <Wrench data-icon="inline-start" />
            Edit rule
          </Button>
        </div>
      </aside>
    );
  }

  /* ---- the full panel everything else gets ---- */
  return (
    <aside
      data-slot="control-pick-panel"
      aria-label={`${set.singular} ${ref}`}
      className="bg-card absolute top-17 right-4 z-20 flex max-h-[calc(100dvh-var(--tray,0px)-195px)] w-[21rem] max-w-[calc(100%-2rem)] flex-col overflow-hidden rounded-xl border shadow-lg"
    >
      <div className="relative shrink-0">
        {header}
        <CaseFrame
          row={row}
          height={200}
          source={source}
          onSourceChange={setSource}
        >
          {onPhoto ? (
            <>
              <Scrim className="h-[65%]" />
              {/* The text floats on the photograph: Q3 option B, the Airbnb
                  treatment, chosen knowing it buries the foot of the picture. */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-1 p-3 text-white [&_p]:drop-shadow">
                <div className="pointer-events-auto min-w-0 self-start">
                  {cellOf(dataset, face.badge, row)}
                </div>
                <div className="mt-1 flex flex-col gap-0.5 [&_p:last-child]:text-white/85">
                  {title}
                </div>
              </div>
            </>
          ) : null}
        </CaseFrame>
      </div>

      {/* Street View owns the foot of its own frame, so in that state the chip
          and the title sit here instead. */}
      {!onPhoto ? (
        <div className="flex shrink-0 flex-col gap-1 border-b px-3 py-2.5">
          <div className="min-w-0 self-start">
            {cellOf(dataset, face.badge, row)}
          </div>
          <div className="mt-0.5 flex flex-col gap-0.5 [&_p:last-child]:text-muted-foreground">
            {title}
          </div>
        </div>
      ) : null}

      {/* The only scrolling region, so the image and the actions stay put. */}
      <div className="min-h-0 flex-1 overflow-y-auto px-3">
        <dl className="divide-border divide-y">
          <Fact label={set.id === "reports" ? "Case" : "Vehicle"}>
            <span className="font-mono">{ref}</span>
          </Fact>
          {CARD_FACE[dataset].facts.map((column) => (
            <Fact key={column} label={column}>
              {cellOf(dataset, column, row)}
            </Fact>
          ))}
        </dl>

        {/* Where it sits against the rules -- computed from the same geometry
            the map draws, not written down beside it. */}
        {at ? (
          <section
            aria-label="Where it is"
            className="bg-muted/40 mt-3 rounded-lg border p-2.5"
          >
            <p className="text-xs">
              {context.inside.length > 0 ? (
                <>
                  Inside{" "}
                  <span className="font-medium">
                    {context.inside.join(", ")}
                  </span>
                </>
              ) : (
                "Not inside any regulated zone"
              )}
            </p>
            {context.parking !== null && farLabel(context.parking) ? (
              <p className="text-muted-foreground mt-0.5 text-xs">
                {farLabel(context.parking)}
              </p>
            ) : null}
          </section>
        ) : null}

        {story.length > 0 ? (
          <section aria-label="What happened" className="mt-3">
            <h3 className="mb-2 text-xs font-semibold">What happened</h3>
            <ol className="list-none">
              {story.map((moment, i) => (
                <Moment key={i} {...moment} />
              ))}
            </ol>
          </section>
        ) : null}
      </div>

      <div className="flex shrink-0 flex-col gap-2 border-t p-3">
        <Button className="w-full pointer-coarse:h-11">
          <Flag data-icon="inline-start" />
          Manage {set.singular.toLowerCase()}
        </Button>
      </div>
    </aside>
  );
}

/** The bar's height, and the tray's when it is shut, in px. */
const BAR = 68;

/**
 * The tray's drag handle: a strip 16px tall, holding a pill.
 *
 * The strip is above the bar while the tray is shut and below it once the
 * rows are up, where the pill straddles their top edge -- a tab growing out
 * of the thing it drags. It used to live above the bar in both states, and
 * there it read as an object of its own: the 48px under it are transparent,
 * so the nearest thing the eye could tie it to was the table, 64px away.
 */
const TRAY_GRIP = 16;
/** The tray's own bar: the one row that is there whether it is open or not. */
const TRAY_HEAD = 48;
const TRAY_SHUT = TRAY_GRIP + TRAY_HEAD;
/**
 * The gutter the floating panels sit in, in px, matching their `left-4` and
 * `right-4`, and the bar's own `px-4`: everything that floats on the map is
 * the same distance from the window's edge. The tray reads it twice: once as
 * its own bottom offset, and once
 * inside `--tray`, so the map's credit line and zoom stack clear the gap
 * under the tray rather than ending up in it.
 */
const GUTTER = 16;
/**
 * The shortest the tray opens to, in px: its bar and about four tight rows.
 *
 * A drag is continuous, so letting go six pixels above shut used to leave the
 * table rendered into a six-pixel slot -- technically what the drag asked
 * for, and a state nobody wants to land in. On release anything under this
 * snaps shut; anything above it is yours, to the pixel.
 */
const TRAY_MIN_OPEN = 200;

/**
 * The shortest the tray opens to in cards mode.
 *
 * Lower than the table's floor, because a card has further to fall before it
 * stops being one: at 150px of room it is still a photograph with a status
 * and a name on it, which is the whole card. Below that it is a letterbox.
 */
const TRAY_CARDS_MIN = TRAY_GRIP + TRAY_HEAD + 150;

/**
 * How tall a card is when the tray first opens in cards mode.
 *
 * Said as the room a card gets rather than as a tray height, because that is
 * the thing being judged. 372 was the old default and it made a poster of
 * every card: a photograph with four lines on it is finished well before
 * that, and the height it was spending is map. This is a start, not a limit
 * -- the band stretches to wherever the grip is dragged.
 */
const CARD_ROOM = 210;

/** What one Street View strip, and the gap over it, add to a card. */
const TRAY_STRIP = 72;

/* -------------------------------------------------------------------------- */
/* Views                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * A view: one named slice of one dataset, held as a card over the map.
 *
 * This is what replaced the dataset tabs. A tab said "Infringements" and left
 * you to narrow it; a view IS the narrowing, named, and the card is the whole
 * of it -- what it counts, whether it is drawn, and whether the table is
 * showing it. Two pieces of state, not one: the eye says what is on the map
 * and the selection says what is in the table, because the reason to put four
 * things on a map is to look at them together while reading one of them.
 */
type ViewId = string;

const viewId = (dataset: Dataset, slice: string): ViewId =>
  `${dataset}:${slice}`;

function viewOf(id: ViewId): { set: DatasetSpec; slice: Slice } {
  const [dataset, sliceId] = id.split(":");
  const set = DATASETS.find((d) => d.id === dataset)!;
  return { set, slice: set.slices.find((s) => s.id === sliceId)! };
}

/**
 * What is on screen when the workspace opens: all four datasets whole, all
 * drawn, the first one being read.
 *
 * Whole, and not the urgent slice of each: the card is the dataset itself now
 * -- "Reported devices", not "Open over 24 h" -- and the narrowing it used to
 * carry in its name is a filter on its face, which you can press and let go.
 * A named slice was a decision someone else made before you arrived.
 */
const FIRST_VIEWS: ViewId[] = DATASETS.map((set) => viewId(set.id, "all"));

/** The rows a view holds, narrowed and sorted the way its table is. */
function rowsOfView(id: ViewId, view: View): Row[] {
  const { set, slice } = viewOf(id);
  return applyView(sliceRows(set, slice), set.columns, view, set.keys);
}

/**
 * One card: a named slice of one dataset, its number, and how it moved.
 *
 * StatTile in `patterns` is this shape already -- label, value, delta, trend,
 * and an `intent` that decides the colour separately from the arrow, because
 * in a mobility product a rise is not automatically good. It is a plain div,
 * though, and this one has to do two things: the body opens the panel, and a
 * small button filters the table to the slice. So the body's button is
 * stretched over the whole card with `after:inset-0` and the filter button
 * sits above it -- a button inside a button is not valid HTML, and a card
 * whose only hit area is its title is a card nobody hits.
 *
 * If E ships, this is the second thing here that belongs in the registry
 * beside StatTile, next to the filtering column head.
 */
/**
 * A view, as a card over the map.
 *
 * Three things on one card: the badge says which dataset it slices, because a
 * row of views from four datasets is otherwise four numbers with no home; the
 * eye draws it on the map or takes it off; and the body selects it, which
 * opens the panel and points the table at it. The eye and the body are
 * separate on purpose -- keeping a view on the map while reading another is
 * the whole reason the tabs went.
 */
/**
 * One dataset, as a card over the map.
 *
 * The card IS the layer now. Its title is the dataset -- "Reported devices",
 * not "Open over 24 h" -- the eye draws it or takes it off, and the filters
 * that used to live in a bar above the table sit on its face, where the thing
 * being filtered is named right above them.
 *
 * That is the whole move: picking a dataset and then narrowing it used to be
 * two steps in two places, and a card called "Open over 24 h" was a decision
 * someone else had made before you arrived, with no way to let go of it. Now
 * the narrowing is a button you can press and unpress, and the number under
 * the title counts whatever the buttons leave.
 *
 * The eye and the body stay separate, as they were: keeping a layer on the
 * map while reading another is the reason the tabs went in the first place.
 */
/**
 * Columns that name a row rather than describe it.
 *
 * Filtering by one of these is searching for a single row, which the box
 * above the map already does -- and it would put a twelve-item list of case
 * numbers in a menu meant for narrowing.
 */
const IDENTIFIERS = ["Case #", "Ref", "Vehicle", "Regulation"];

/**
 * How a card gives up its filters.
 *
 * Three answers to the same question -- where do the filters go when the card
 * is at rest -- kept as one constant so all three can be seen on the real
 * thing rather than argued about:
 *
 * - `hover`  the card grows downward under the pointer and shuts when it
 *            leaves. Nearest to "point at the thing and it opens", and the
 *            filters arrive exactly under the title that named them.
 * - `panel`  the card never changes size; the filters drop below it as a
 *            sheet of its own. The row of four stays a steady row, which is
 *            what you want while comparing them.
 * - `pin`    hover does nothing but light the chip; the filters open on a
 *            CLICK and stay open until that card is closed or another opens.
 *            The only one that behaves identically on a tablet, where there
 *            is no hover to give.
 *
 * In every mode the chip itself opens the card, so a finger is never left
 * without a way in.
 */
const REVEAL: "hover" | "panel" | "pin" = "hover";

/**
 * How long the pointer has to rest on a card before it opens, in ms.
 *
 * The band sits between the user and the map, so every trip to a dot crosses
 * all four cards. Opening on the first pixel of contact meant cards unfolding
 * at anyone on their way somewhere else -- the old hover-menu complaint, and
 * the strongest argument the click-to-pin option had. A beat of rest is the
 * difference between passing over a card and looking at one.
 *
 * It is paid on the way in only. Leaving shuts the card at once, because a
 * card that lingers after the pointer has gone is a card in the way.
 */
const HOVER_IN = 150;


/**
 * The share of a layer its filters leave, as a ring.
 *
 * A ring and not a bar because it reads at a glance without a scale beside
 * it: a full circle is "everything", and a third of one is a third, with no
 * axis to learn.
 *
 * It is a gauge and nothing else. The count is set beside it as text, so the
 * number is read at a text size rather than at whatever size the ring happens
 * to be -- which is what lets the ring be small, or be drawn to the height of
 * the lines it labels.
 */
function Donut({
  value,
  total,
  stroke = 2,
  className,
}: {
  value: number;
  total: number;
  /**
   * In viewBox units, so it scales with the rendered size: 2 draws 2px on a
   * 40px ring and 1.1px on a 22px one.
   */
  stroke?: number;
  /** Sizes the ring. A box taller than it is wide still draws a circle. */
  className?: string;
}) {
  const mid = 20;
  const r = mid - stroke / 2 - 0.5;
  const round = 2 * Math.PI * r;
  const share = total > 0 ? Math.min(1, value / total) : 0;
  return (
    <svg
      viewBox="0 0 40 40"
      className={cn("shrink-0", className)}
      // Decorative: the line beside it says the same thing exactly, and one
      // announcement is enough.
      aria-hidden
    >
      <circle
        cx={mid}
        cy={mid}
        r={r}
        fill="none"
        strokeWidth={stroke}
        className="stroke-muted"
      />
      {share > 0 ? (
        <circle
          cx={mid}
          cy={mid}
          r={r}
          fill="none"
          strokeWidth={stroke}
          // Round only while there is a gap to see it in: a full ring drawn
          // with round caps overlaps itself and leaves a seam.
          strokeLinecap={share === 1 ? "butt" : "round"}
          strokeDasharray={`${round * share} ${round}`}
          transform={`rotate(-90 ${mid} ${mid})`}
          className="stroke-primary-ink"
        />
      ) : null}
    </svg>
  );
}

/**
 * What the card says is selected, in the filters' own words.
 *
 * A smart filter is named rather than unpacked: "Open past a day" is three
 * column filters, and spelling them out would say less in four times the
 * room. Whatever it does not cover is named by its values while there are one
 * or two of them and counted once there are more, because "4 operators" is
 * read in a glance and six operator names are not read at all.
 */
type Said = {
  key: string;
  label: string;
  /** The view this one leaves behind when it is taken off. */
  without: (view: View) => Omit<View, "sort">;
};

function summaryOf(set: DatasetSpec, view: View): Said[] {
  const parts: Said[] = [];
  const covered = coveredBy(set, view);
  for (const shortcut of SMART[set.id]) {
    if (!holds(view, shortcut.apply)) continue;
    parts.push({
      key: shortcut.id,
      label: shortcut.label,
      without: (now) => dropShortcut(set, now, shortcut),
    });
  }
  for (const [column, values] of Object.entries(view.filters)) {
    if (values.length === 0 || covered.has(column)) continue;
    parts.push({
      key: column,
      label:
        values.length <= 2
          ? values.join(", ")
          : `${values.length} ${column.toLowerCase()}`,
      without: (now) => ({
        ...now,
        filters: { ...now.filters, [column]: [] },
      }),
    });
  }
  if (view.within !== undefined)
    parts.push({
      key: "within",
      label: `last ${view.within} h`,
      without: (now) => ({ ...now, within: undefined }),
    });
  if (view.battery !== undefined)
    parts.push({
      key: "battery",
      label: `under ${view.battery}%`,
      without: (now) => ({ ...now, battery: undefined }),
    });
  return parts;
}

/**
 * The columns a pressed shortcut is already accounting for.
 *
 * Read by all three things that name what is on -- the line under the title,
 * the count on the chip, and the strip of removable chips inside -- so they
 * cannot disagree about whether "Open past a day" is one filter or three.
 */
function coveredBy(set: DatasetSpec, view: View): Set<string> {
  const covered = new Set<string>();
  for (const shortcut of SMART[set.id]) {
    if (!holds(view, shortcut.apply)) continue;
    for (const column of Object.keys(shortcut.apply.filters))
      covered.add(column);
  }
  return covered;
}

/** What each dataset counts, in its own words. */
const UNIT: Record<Dataset, string> = {
  reports: "cases",
  infringements: "running",
  vehicles: "vehicles",
  regulations: "rules",
};

function LayerCard({
  set,
  view,
  value,
  total,
  shown,
  chosen,
  onChoose,
  onToggleShown,
  onFilter,
  onReplace,
  onClear,
  colorBy,
  onColorBy,
  pinned,
  onPin,
}: {
  set: DatasetSpec;
  /** This dataset's own filters -- every layer narrows on its own. */
  view: View;
  /** What the filters leave: the first half of "4 of 12". */
  value: number;
  /** Every row the dataset has: the second half. */
  total: number;
  /** Drawn on the map. */
  shown: boolean;
  /** The one the table is showing. */
  chosen: boolean;
  onChoose: () => void;
  onToggleShown: () => void;
  onFilter: (column: string, next: string[]) => void;
  onReplace: (next: Omit<View, "sort">) => void;
  onClear: () => void;
  /** The column the map paints this layer by, or null for one colour. */
  colorBy: string | null;
  onColorBy: (column: string | null) => void;
  /** Held open by a click, rather than by the pointer resting on it. */
  pinned: boolean;
  onPin: () => void;
}) {
  const smart = SMART[set.id];
  const icons = ICON_FILTER[set.id];
  const options = optionsOf(set.rows, keyOf(set, icons.column), icons.column);
  const picked = view.filters[icons.column] ?? [];
  /** What a shortcut would leave, counted off the whole dataset. */
  const left = (apply: Omit<View, "sort">) =>
    applyView(set.rows, set.columns, apply as View, set.keys).length;
  /** Which column "By column" is showing values for, or null for the list. */
  const [column, setColumn] = React.useState<string | null>(null);
  /**
   * The columns worth offering.
   *
   * Two or more values to choose between, and not so many that the menu is a
   * list of the rows themselves: a case number or a vehicle id has one value
   * per row, so filtering by it is searching, and the search box above the
   * map is already that. Twelve is the ceiling because that is how many
   * operators there are, and operator is the filter asked for most.
   */
  const columns = set.columns.filter((c) => {
    if (c === icons.column || IDENTIFIERS.includes(c)) return false;
    const many = optionsOf(set.rows, keyOf(set, c), c).length;
    return many > 1 && many <= 12;
  });

  /** The pointer is resting on the card. Never set by a finger: see REVEAL. */
  const [hover, setHover] = React.useState(false);
  const waiting = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const rest = (on: boolean) => {
    if (waiting.current) clearTimeout(waiting.current);
    waiting.current = null;
    if (!on) {
      setHover(false);
      return;
    }
    waiting.current = setTimeout(() => setHover(true), HOVER_IN);
  };
  // A card unmounted mid-wait must not wake up and set state afterwards.
  React.useEffect(
    () => () => {
      if (waiting.current) clearTimeout(waiting.current);
    },
    [],
  );
  const open = REVEAL === "pin" ? pinned : hover || pinned;
  const covered = coveredBy(set, view);
  const said = summaryOf(set, view);

  const eye = (
    <button
      type="button"
      onClick={onToggleShown}
      aria-pressed={shown}
      aria-label={
        shown ? `Hide ${set.label} on the map` : `Show ${set.label} on the map`
      }
      className={cn(
        "pointer-coarse:size-11 flex size-7 shrink-0 items-center justify-center rounded",
        shown
          ? "text-foreground hover:bg-muted"
          : "text-muted-foreground/60 hover:text-foreground hover:bg-muted",
      )}
    >
      {shown ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
    </button>
  );

  /*
   * The chips face's one way in, sitting at the end of the chips.
   *
   * The chips are tokens, so the way to make another is the token that makes
   * tokens: a dashed outline and a plus, the shape every tag field has
   * taught. Filled means a filter that is ON and dashed means room for
   * another, so the row can be counted without being read. It keeps the
   * chips' own height, so they stay one band, and carries the label only
   * while there is nothing else on the row to explain it.
   */
  const bare = said.length === 0;
  const action = (
    <button
      type="button"
      onClick={onPin}
      aria-expanded={open}
      aria-label={open ? `Hide ${set.label} filters` : `Filter ${set.label}`}
      className={cn(
        "pointer-coarse:h-9 flex h-5 shrink-0 items-center gap-0.5 rounded-full border border-dashed text-[11px]",
        bare ? "pr-2 pl-1.5" : "px-1",
        open
          ? "border-primary-ink text-primary-ink"
          : "text-muted-foreground hover:border-foreground/40 hover:text-foreground",
      )}
    >
      <Plus className="size-3" />
      {bare ? "Add filter" : null}
    </button>
  );

  const title = (
    <button
      type="button"
      onClick={onChoose}
      aria-pressed={chosen}
      // Stretched over the card, under everything that has its own job.
      className={cn(
        "focus-visible:ring-ring block w-full truncate text-left text-sm font-medium after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:ring-2",
      )}
    >
      {set.label}
    </button>
  );

  /*
   * How many the filters leave, as a line of text under the name.
   *
   * It used to be set inside the ring, which tied the size of the number to
   * the size of the gauge: a ring big enough to read "1 of 12" at was 52px of
   * the card's width, and the card was mostly ring. Out here the number is
   * type, sized like type, and the ring shrinks to what a gauge actually
   * needs -- the share, at a glance, with no digits to fit.
   *
   * At full the "of" drops: "14 rules" rather than "14 of 14 rules".
   */
  const whole = value === total;
  const tally = (
    <span className="flex items-baseline gap-1 whitespace-nowrap">
      <span className="text-foreground text-[13px] leading-none font-semibold tabular-nums">
        {value}
      </span>
      <span className="text-muted-foreground text-[11px]">
        {whole ? UNIT[set.id] : `of ${total} ${UNIT[set.id]}`}
      </span>
    </span>
  );

  /*
   * What is on, where it is named, with the X on the thing it removes.
   * A shortcut comes off as a shortcut -- one chip for "Open past a day"
   * and not the three column filters it stands for -- so taking it off
   * is the same gesture as putting it on. The way to add one follows the
   * chips rather than being pinned to the right edge, so the row reads
   * left to right as a list that ends in "and more".
   */
  const chipRow = (
    <div className="relative z-10 mt-2.5 flex flex-wrap items-center gap-1">
      {said.map((one) => (
        <span
          key={one.key}
          className="bg-muted/70 flex h-5 max-w-full items-center gap-0.5 rounded-full pr-0.5 pl-2 text-[11px]"
        >
          <span className="truncate">{one.label}</span>
          <button
            type="button"
            aria-label={`Remove ${one.label}`}
            onClick={() => onReplace(one.without(view))}
            className="text-muted-foreground hover:text-foreground pointer-coarse:size-7 flex size-4 shrink-0 items-center justify-center rounded-full"
          >
            <X className="size-2.5" />
          </button>
        </span>
      ))}
      {action}
    </div>
  );

  /* The eye, which every layout parks in the same corner. */
  const corner = (
    <div className="relative z-10 -mt-1 -mr-1 shrink-0 self-start">{eye}</div>
  );

  /*
   * A gauge holding the left edge against both lines, the name and the count
   * sharing one block, and the eye in the opposite corner. The band reads as
   * a row because every card starts on the same vertical line.
   */
  const head = (
    <>
      {/*
       * `items-stretch` and no height of its own: the gauge is drawn to the
       * height of the name and the count together, so the rail is a
       * measured edge rather than a guess in pixels. Its width is fixed, so
       * the two lines may grow past it without the ring chasing them. The
       * stroke drops to 2 units -- at this diameter the viewBox renders
       * 1:1, and the weight the small ring had would read as a hoop here.
       */}
      <div className="flex items-stretch gap-2.5">
        <Donut
          value={value}
          total={total}
          className="h-auto w-10 self-stretch"
        />
        <div className="min-w-0 flex-1">
          {title}
          <div className="mt-1">{tally}</div>
        </div>
        {corner}
      </div>
      {chipRow}
    </>
  );

  return (
    <div
      data-slot="layer-card"
      data-shown={shown ? "on" : "off"}
      data-open={open ? "on" : "off"}
      /*
       * Mouse only. A tap fires pointerenter too, and on a tablet nothing
       * fires pointerleave afterwards, so a finger would open a card that
       * then never shut. The add chip is the way in for a finger.
       */
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") rest(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") rest(false);
      }}
      className={cn(
        "bg-card/95 group relative w-[17rem] shrink-0 rounded-lg border p-3 shadow-sm backdrop-blur",
        chosen && "ring-primary-ink border-primary-ink ring-2",
        // A layer that is off the map is still counted and still readable --
        // it is only not drawn. Dimming the whole card would say it is stale.
        !shown && "border-dashed",
        // Open, it is the thing being worked on, so it comes over its
        // neighbours and over the key below.
        open && "z-40 shadow-lg",
      )}
    >
      {/*
       * At rest the card is one line of statement: how much of the layer is
       * left, what it is, and what did the narrowing. Everything that CHANGES
       * the narrowing is one gesture away -- see REVEAL -- because four cards
       * showing every filter at once was a wall of pills above a map, and a
       * wall is read as decoration rather than as controls.
       */}
      {head}

      <div
        className={cn(
          open ? "block" : "hidden",
          REVEAL === "panel"
            ? // Flush against the card, with no gap for the pointer to fall
              // through, and inside it in the DOM so crossing into the panel
              // is not leaving the card.
              "bg-card absolute top-full right-0 left-0 z-20 -mt-px rounded-b-lg border border-t-0 p-3 shadow-lg"
            : "mt-2.5 border-t pt-2.5",
        )}
      >
      {/* Above the stretched selector, so a filter press is not a card press. */}
      <div className="relative z-10 flex flex-wrap items-center gap-1.5">
        {smart.map((shortcut) => {
          const on = holds(view, shortcut.apply);
          /*
           * What the table holds if this pill ends up pressed -- so the
           * number is always a preview of the state the press leads to, and
           * reads against the other filters rather than pretending it is the
           * only one on. A pressed pill carries no number: the ring beside
           * the title is already that number, and repeating it on three pills
           * at once said the same thing four times.
           */
          const count = on ? value : left(addShortcut(view, shortcut.apply));
          return (
            <Button
              key={shortcut.id}
              type="button"
              size="sm"
              variant={on ? "default" : "outline"}
              aria-pressed={on}
              // Nothing to go to is said by the control rather than found out
              // by pressing it and landing on an empty table.
              disabled={count === 0 && !on}
              onClick={() =>
                onReplace(
                  on
                    ? dropShortcut(set, view, shortcut)
                    : addShortcut(view, shortcut.apply),
                )
              }
              className="pointer-coarse:h-11 h-6 gap-1.5 rounded-full px-2 text-[11px]"
            >
              <shortcut.icon className="size-3" />
              {shortcut.label}
              {on ? null : (
                <span className="text-muted-foreground tabular-nums">
                  {count}
                </span>
              )}
            </Button>
          );
        })}
      </div>

      <div className="relative z-10 mt-1.5 flex flex-wrap items-center gap-1.5">
        <ToggleGroup
          multiple
          size="sm"
          variant="outline"
          spacing={0}
          value={picked}
          onValueChange={(next) => onFilter(icons.column, next)}
          aria-label={icons.column}
        >
          {options.map((option) => (
            <ToggleGroupItem
              key={option}
              value={option}
              title={option}
              aria-label={option}
              className="pointer-coarse:size-11 size-6 p-0"
            >
              {icons.mark(option)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>

        {/*
         * Anything the three shortcuts and the glyph row do not cover. Two
         * levels in one menu -- the columns, then that column's values -- so
         * the card does not grow a second control for a thing used once a day.
         */}
        <DropdownMenu
          onOpenChange={(next) => {
            if (!next) setColumn(null);
          }}
        >
          <DropdownMenuTrigger
            render={
              <Button
                variant="outline"
                size="sm"
                className="pointer-coarse:h-11 h-6 gap-1 rounded-full px-2 text-[11px]"
              >
                <Plus className="size-3" />
                By column
              </Button>
            }
          />
          <DropdownMenuContent align="start" className="w-52">
            {column === null ? (
              <DropdownMenuGroup>
                {columns.map((name) => (
                  <DropdownMenuItem
                    key={name}
                    closeOnClick={false}
                    onClick={() => setColumn(name)}
                  >
                    {name}
                    {(view.filters[name] ?? []).length > 0 ? (
                      <span className="text-muted-foreground ml-auto tabular-nums">
                        {(view.filters[name] ?? []).length}
                      </span>
                    ) : null}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
            ) : (
              <>
                <DropdownMenuItem closeOnClick={false} onClick={() => setColumn(null)}>
                  <ChevronLeft className="size-3.5" />
                  {column}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {optionsOf(set.rows, keyOf(set, column), column).map((option) => {
                  const on = (view.filters[column] ?? []).includes(option);
                  return (
                    <DropdownMenuCheckboxItem
                      key={option}
                      checked={on}
                      onCheckedChange={(next) => {
                        const was = view.filters[column] ?? [];
                        onFilter(
                          column,
                          next ? [...was, option] : was.filter((v) => v !== option),
                        );
                      }}
                    >
                      {option}
                    </DropdownMenuCheckboxItem>
                  );
                })}
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {/*
         * What the map paints this layer by. A layer, not the workspace: see
         * the note on `colorBy`. The glyph is the point -- this is the one
         * control here that changes what the MAP looks like rather than what
         * it holds -- and the chosen column rides on the label so the card
         * says how it is painted without being asked.
         */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant={colorBy ? "default" : "outline"}
                size="sm"
                aria-label={
                  colorBy ? `Coloured by ${colorBy}` : "Colour by a column"
                }
                className="pointer-coarse:h-11 h-6 gap-1 rounded-full px-2 text-[11px]"
              >
                <Palette className="size-3" />
                {colorBy ?? "Colour"}
              </Button>
            }
          />
          <DropdownMenuContent align="start" className="w-52">
            <DropdownMenuItem onClick={() => onColorBy(null)}>
              One colour
              {colorBy === null ? <Check className="ml-auto size-3.5" /> : null}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {[icons.column, ...columns].map((name) => (
              <DropdownMenuItem key={name} onClick={() => onColorBy(name)}>
                {name}
                {colorBy === name ? (
                  <Check className="ml-auto size-3.5" />
                ) : null}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/*
         * Whatever "By column" put on, named and removable. Without this the
         * only trace of a column filter is a number inside the menu that set
         * it, which is where filters go to be forgotten.
         */}
        <FilterStrip
          view={view}
          columns={set.columns}
          onFilter={onFilter}
          except={covered}
        />

        {/* Only once something is on, and never taking a row of its own. */}
        {narrows(view) ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClear}
            className="pointer-coarse:h-11 text-muted-foreground h-6 px-1.5 text-[11px]"
          >
            Clear
          </Button>
        ) : null}
      </div>
      </div>
    </div>
  );
}

function SlicePanel({
  set,
  slice,
  onClose,
  onFilter,
}: {
  set: DatasetSpec;
  slice: Slice;
  onClose: () => void;
  onFilter: () => void;
}) {
  const rows = sliceRows(set, slice);
  const delta = rows.length - slice.previous;

  return (
    <aside
      data-slot="slice-panel"
      aria-label={`${slice.label}, ${set.label}`}
      // A sheet on the map: it starts under the bar's controls and is only as
      // tall as the slice it holds -- a four-row slice is a short card, not a
      // column of empty space down to the tray. The ceiling is where the tray
      // is, however far it has been dragged open, and the row list is what
      // gives way when the slice is longer than that.
      className="bg-card absolute top-17 right-4 z-20 flex max-h-[calc(100dvh-var(--tray,0px)-195px)] w-[21rem] max-w-[calc(100%-2rem)] flex-col overflow-hidden rounded-xl border shadow-lg"
    >
      <header className="flex shrink-0 items-start gap-2 border-b px-3 py-2">
        <span className="mt-1">
          <Mark layer={set.id} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold">{slice.label}</h3>
          <p className="text-muted-foreground truncate text-xs">{set.label}</p>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Close"
          onClick={onClose}
        >
          <X />
        </Button>
      </header>

      {/* Fixed: the part that is the same size whatever the slice holds. */}
      <section className="shrink-0 border-b px-3 py-2">
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-semibold tabular-nums tracking-tight">
            {rows.length}
          </span>
        </div>
        <p className="text-muted-foreground mt-0.5 line-clamp-1 text-xs">
          {slice.hint}
        </p>
      </section>

      {/*
        The only part that scrolls, and the only part that shrinks: a slice can
        hold four rows or forty, and the panel is as tall as the rows until the
        ceiling stops it. `flex-1` would be wrong here -- a zero basis in a
        content-height column collapses the list to nothing.
      */}
      <section className="flex min-h-0 flex-col">
        <h4 className="text-muted-foreground shrink-0 px-3 pt-2 pb-1.5 text-xs font-medium">
          In this slice
        </h4>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-2">
          <div className="flex flex-col">
            {rows.map((row, i) => (
              <button
                key={i}
                type="button"
                className="hover:bg-muted -mx-1 flex items-center gap-2 rounded px-1 py-1.5 text-left text-xs pointer-coarse:min-h-11"
              >
                {/*
                  A case number reads whole; a vehicle id is a 36-character
                  UUID, and the first block is the only part anyone says out
                  loud. The table shows the whole thing -- that is its problem
                  to have -- but a list this narrow would be nothing else.
                */}
                <span className="font-mono text-[11px]">
                  {row["Case #"] ?? (row.Vehicle ?? "").split("-")[0]}
                </span>
                <span className="text-muted-foreground min-w-0 flex-1 truncate">
                  {row.Reason ?? row.Regulation ?? row.State}
                </span>
                <span className="text-muted-foreground shrink-0 tabular-nums">
                  {row._age}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <footer className="shrink-0 border-t px-3 py-2">
        <Button variant="outline" className="w-full" onClick={onFilter}>
          <ListFilter data-icon="inline-start" />
          Show these {rows.length} in the table
        </Button>
      </footer>
    </aside>
  );
}

/* -------------------------------------------------------------------------- */
/* Add a view                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * The views this operator had open lately, newest first.
 *
 * Seeded, because a mockup has no yesterday. What it stands for is the real
 * shape of the job: the same half-dozen views come back week after week, and
 * the menu is there so putting one back costs a click rather than a trip
 * through the catalogue.
 */

/**
 * Add View: the ones you had open, or the whole catalogue.
 *
 * Two doors, not one. Most of the time the view wanted is one that was on
 * this screen last week, so that list is the menu itself and the catalogue is
 * the item at the bottom -- rather than a dialog every time, with the five
 * views anyone actually uses buried in it.
 */
/**
 * A layer's line in the key, and the values it is coloured by.
 *
 * `entries` is empty for a layer on one colour, which is the legend it always
 * was. A layer coloured by a column keeps its own line -- the disc and glyph
 * still say which layer -- and gains the column's values under it, each in the
 * colour the map is painting it. So the key answers both questions a coloured
 * map raises at once: what kind of thing is this dot, and what does its colour
 * mean.
 */
/**
 * How many of a column's values the key spells out before it stops counting.
 *
 * Colouring twelve reports by Operator is twelve values, nine of them a single
 * dot, and three layers like that is a key taller than the map it explains.
 * The tail is summed rather than dropped, so the numbers still add up to the
 * layer's own count and the key never quietly lies about what is drawn.
 */
const LEGEND_VALUES = 6;

type LegendGroup = {
  stream: PointStream;
  label: string;
  count: number;
  entries: {
    value: string;
    count: number;
    color: string;
    badge?: string;
    logo?: string;
    logoKind?: CategoryStyle["logoKind"];
  }[];
};

function MapLegend({
  groups,
  rules,
  open,
  onToggle,
}: {
  groups: LegendGroup[];
  rules: [RuleType, number][];
  open: boolean;
  onToggle: () => void;
}) {
  if (groups.length === 0 && rules.length === 0) return null;
  return (
    <div
      data-slot="map-legend"
      /*
       * Capped and scrolled rather than left to grow. Three layers each
       * coloured by a column is a key of thirty lines, and anchored to the
       * bottom it climbs straight into the layer cards -- 20rem is the band
       * they sit in plus the bar above it, so the key stops where they start
       * and the rest of it is reached by scrolling, which is what a key full
       * of single dots deserves.
       */
      className="bg-card/95 absolute bottom-[calc(var(--tray,0px)+1rem)] left-4 z-20 flex max-h-[calc(100vh-var(--tray,0px)-11rem)] w-52 flex-col overflow-hidden rounded-xl border shadow-lg backdrop-blur"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="hover:bg-muted/60 pointer-coarse:py-3 focus-visible:ring-ring flex w-full shrink-0 items-center justify-between gap-2 px-3 py-2 text-left focus-visible:ring-2 focus-visible:outline-none focus-visible:-outline-offset-2"
      >
        <span className="text-xs font-medium">On the map</span>
        {open ? (
          <ChevronDown className="text-muted-foreground size-3.5" />
        ) : (
          <ChevronUp className="text-muted-foreground size-3.5" />
        )}
      </button>
      {open && (
        <div className="min-h-0 overflow-y-auto border-t px-3 py-2">
          {groups.length > 0 && (
            <ul className="space-y-1.5">
              {groups.map((group) => (
                <li key={group.stream}>
                  <div className="flex items-center gap-2 text-xs">
                    <Mark layer={group.stream} />
                    <span className="min-w-0 flex-1 truncate">
                      {group.label}
                    </span>
                    <span className="text-muted-foreground tabular-nums">
                      {group.count}
                    </span>
                  </div>
                  {group.entries.length > 0 && (
                    /* Indented under the layer rather than listed beside it,
                       because a status belongs to one layer: Reported devices
                       and Infringements both have an Open since, and a flat
                       list of values would put the two sets of words in one
                       column with nothing to say which was which. */
                    <ul className="mt-1 ml-[1.375rem] space-y-1">
                      {group.entries.slice(0, LEGEND_VALUES).map((entry) => (
                        <li
                          key={entry.value}
                          title={entry.value}
                          className="flex items-center gap-2 text-[11px]"
                        >
                          {entry.logo ? (
                            <span className="flex size-4 shrink-0 items-center justify-center">
                              <CategoryBadge
                                size={16}
                                color={entry.badge ?? entry.color}
                                logo={entry.logo}
                                logoKind={entry.logoKind}
                              />
                            </span>
                          ) : (
                            <span
                              aria-hidden
                              className="size-2.5 shrink-0 rounded-full"
                              style={{ background: entry.color }}
                            />
                          )}
                          <span className="text-muted-foreground min-w-0 flex-1 truncate">
                            {entry.value}
                          </span>
                          <span className="text-muted-foreground tabular-nums">
                            {entry.count}
                          </span>
                        </li>
                      ))}
                      {group.entries.length > LEGEND_VALUES && (
                        <li className="text-muted-foreground flex items-center gap-2 text-[11px]">
                          <span className="size-2.5 shrink-0" />
                          <span className="min-w-0 flex-1 truncate">
                            {group.entries.length - LEGEND_VALUES} more
                          </span>
                          <span className="tabular-nums">
                            {group.entries
                              .slice(LEGEND_VALUES)
                              .reduce((sum, entry) => sum + entry.count, 0)}
                          </span>
                        </li>
                      )}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          )}
          {rules.length > 0 && (
            <ul
              className={cn(
                "space-y-1.5",
                groups.length > 0 && "mt-2 border-t pt-2",
              )}
            >
              {rules.map(([type, count]) => (
                <li key={type} className="flex items-center gap-2 text-xs">
                  {/* The same shield the map pins at the shape's middle, and
                      the same one the table's Type cell wears. */}
                  <RuleTypeIcon type={type} size="sm" className="-my-0.5" />
                  <span className="min-w-0 flex-1 truncate">
                    {RULE_TYPES[type].label}
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    {count}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export default function ControlWorkspaceMockup() {
  /*
   * The views on screen, which views are drawn, and which one is being read.
   * `shown` and `chosen` are separate because that is the whole point of the
   * arrangement: four views on the map at once, one of them in the table.
   */
  /* The four layers, which no longer come and go. */
  const cards = FIRST_VIEWS;
  /**
   * The column each layer is coloured by, or null for one colour a layer.
   *
   * Per layer and not per workspace: the four datasets share almost no
   * columns, and "colour everything by Status" would mean nothing to Vehicles
   * or to a regulation. Null is the default because a workspace that opens
   * with four layers in eight colours each is a workspace nobody can read --
   * you choose to break one layer out, and the rest stay as they were.
   */
  const [colorBy, setColorBy] = React.useState<Record<Dataset, string | null>>({
    reports: null,
    infringements: null,
    vehicles: null,
    regulations: null,
  });
  const [shown, setShown] = React.useState<ViewId[]>(FIRST_VIEWS);
  const [chosen, setChosen] = React.useState<ViewId>(FIRST_VIEWS[0]!);
  /** The key to the marks. Open to begin with: it is the thing that explains them. */
  const [legendOpen, setLegendOpen] = React.useState(true);
  /**
   * Which shape the tray draws the rows in. Held once for the tray and not per
   * view: it is how someone likes to read, not something about this slice, and
   * flipping back to the table every time a card is clicked would be the
   * setting fighting the reader.
   */
  const [mode, setMode] = React.useState<TrayMode>("list");
  /** The height the table was at before the cards took the tray over. */
  const listTray = React.useRef(0);
  const { views, onFilter, onSort, onBound, onReplace, clear } = useViews();
  /** The panel is open on the chosen view, or on nothing. */
  const [open, setOpen] = React.useState(false);
  const set = viewOf(chosen).set;
  const slice = viewOf(chosen).slice;
  /** The chosen dataset's own view: what the table below is narrowed by. */
  const view = views[set.id];
  /* The same handlers, bound to that dataset, for the table and its heads. */
  const setFilter = (column: string, next: string[]) =>
    onFilter(set.id, column, next);
  const setSort = (column: string, dir: SortDirection) =>
    onSort(set.id, column, dir);
  const setBound = (bound: Bound, next: number | undefined) =>
    onBound(set.id, bound, next);
  const replaceView = (next: Omit<View, "sort">) => onReplace(set.id, next);
  const clearView = () => clear(set.id);
  /** The dot or zone whose panel is up, as the map identifies it. */
  const [pick, setPick] = React.useState<Pick_ | null>(null);
  /*
   * How tall the tray is, in px, and the only measurement the map is told
   * about. Shut is its header: the dataset tabs are the control this whole
   * arrangement turns on, so they stay on screen whether the rows do or not.
   * Drag the grip to size it, or click the grip -- or the chevron -- to open
   * it to half the window and shut it again.
   */
  const [tray, setTray] = React.useState(TRAY_SHUT);
  const shut = tray <= TRAY_SHUT + 1;
  /*
   * How much height the rows actually get: the tray, less its grip and its
   * bar. Handed down so the rows can answer it -- cards shed their trimmings
   * before they lose their shape, and the table tightens rather than show
   * two rows and a scrollbar. Dragging the tray is the one control a user
   * has over how much of the city they can still see, and a tray that only
   * clipped its contents would make that control cost more than it gave.
   */
  const room = Math.max(0, tray - TRAY_GRIP - TRAY_HEAD);
  const drag = React.useRef<{ y: number; from: number; moved: boolean } | null>(
    null,
  );
  /** The box the rows are drawn in, measured so the tray can fit itself. */
  const rowsBox = React.useRef<HTMLDivElement | null>(null);
  /*
   * The height the user asked for, which is not always the height the tray
   * ends up at: a table with four rows in it is given back the space those
   * rows did not want. The wish is what makes that reversible -- clearing the
   * filter returns the tray to the size it was dragged to, instead of leaving
   * it at whatever the narrowest view happened to need.
   */
  const wish = React.useRef(0);
  /** Record a height as the user's own, and pass it through. */
  const wished = (h: number) => {
    wish.current = h;
    return h;
  };
  const clampTray = (h: number) =>
    Math.min(
      Math.max(h, TRAY_SHUT),
      Math.max(TRAY_SHUT, window.innerHeight - BAR - GUTTER * 2 - 96),
    );
  /*
   * The card band's own height. A regulation is an area rather than a spot,
   * so its cards carry no Street View strip and the band is shorter by one --
   * as it is everywhere when there is no key and no strip is drawn at all.
   */
  const cardsTray = () =>
    clampTray(
      TRAY_SHUT +
        CARD_ROOM +
        (HAS_STREET_VIEW && set.id !== "regulations" ? TRAY_STRIP : 0),
    );
  /** How tall the tray opens to, which the two modes do not agree on. */
  const openTray = () =>
    clampTray(
      mode === "cards" ? cardsTray() : Math.round(window.innerHeight * 0.5),
    );
  const toggleTray = () =>
    setTray(tray <= TRAY_SHUT + 1 ? wished(openTray()) : TRAY_SHUT);
  /**
   * Where the grip comes to rest: shut, or wherever the drag left it.
   *
   * Both modes resize freely now. Cards used to snap back to one height on
   * the grounds that a carousel is one row deep and a taller tray would just
   * be empty card behind it -- but a card that fills its tray has no empty
   * behind it, and the band being one row deep is the reason to let the
   * height be the user's: it is the only way to trade cards for map.
   */
  const snapTray = (h: number) => {
    const floor = mode === "cards" ? TRAY_CARDS_MIN : TRAY_MIN_OPEN;
    if (h < (TRAY_SHUT + floor) / 2) return TRAY_SHUT;
    return wished(clampTray(Math.max(h, floor)));
  };

  /** True only while the finger is down, so a drag never animates. */
  const [dragging, setDragging] = React.useState(false);
  const columns = set.columns;

  /** Put a view on screen, draw it, and read it. */
  /**
   * A style for every value of every layer that is coloured by a column.
   *
   * `resolveStyles` is the DS's own: it hands a value its shipped look where
   * there is one and otherwise walks CATEGORY_PALETTE in value order. So
   * colouring by Operator paints real operator badges on the map, and
   * colouring by Status paints the eight contrast-checked category colours --
   * neither of which this mockup had to invent.
   */
  /**
   * Which columns each table is not drawing.
   *
   * Per dataset, like the filters and the colour: the four share no columns,
   * so one list would mean putting Battery away in Vehicles and finding
   * Outcome gone from Reported devices. Kept here rather than in `Rows` so it
   * survives switching tables and back, which is the whole reason anyone
   * touches it -- you put a column away for a job, not for a render.
   */
  /**
   * The one card holding its filters open, or none.
   *
   * One at a time, like an accordion: four cards of filters open at once is
   * the wall this redesign took down, and closing the last one by opening the
   * next needs no second gesture.
   */
  const [openCard, setOpenCard] = React.useState<Dataset | null>(null);

  const [hiddenColumns, setHiddenColumns] =
    React.useState<Record<Dataset, string[]>>(HIDDEN_AT_FIRST);

  const toggleColumn = (id: Dataset, column: string) =>
    setHiddenColumns((all) => {
      const was = all[id];
      return {
        ...all,
        [id]: was.includes(column)
          ? was.filter((name) => name !== column)
          : [...was, column],
      };
    });

  const markStyles = React.useMemo(() => {
    const out: Record<string, CategoryStyle> = {};
    for (const id of cards) {
      const { set: s } = viewOf(id);
      const column = colorBy[s.id];
      if (!column) continue;
      const values = optionsOf(s.rows, keyOf(s, column), column);
      // `OPERATOR_STYLE` and not the DS's `OPERATOR_STYLES`: the shipped map
      // is keyed by the library's own operator slugs, while a row here says
      // "Billy Bird". The local map is the same styles under the names the
      // product writes, so colouring by Operator paints the badge the Operator
      // column already wears two feet below it.
      const shipped =
        column === "Operator"
          ? OPERATOR_STYLE
          : column === "Status"
            ? statusStyles()
            : undefined;
      const styles = resolveStyles(values, undefined, shipped);
      for (const value of values) {
        const style = styles[value];
        if (!style) continue;
        /*
         * A coloured dot keeps the layer's glyph. Without this, colouring
         * Reported devices by Status turns twelve flags into twelve plain
         * discs, and the one thing the mark said before it said anything
         * about status -- that this is a REPORT -- is the thing it stops
         * saying. An operator's badge is left alone: its logo is already the
         * answer to the same question.
         */
        out[markKey(s.id, value)] =
          style.logo || !isStream(s.id)
            ? style
            : {
                ...style,
                logo: glyphUrl(s.id, inkOn(badgeColor(style))),
                logoKind: "transparent",
              };
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(colorBy)]);

  /*
   * One row set for the table and the map. The band's note claims the map
   * draws exactly what the table lists; this is what makes that true rather
   * than nearly true -- a filter written on a column head, a card or the
   * panel's footer moves both, because there is only one list.
   */
  const visible = rowsOfView(chosen, view);

  /*
   * Every shown view's dots, at once. The chosen one is drawn as the table
   * lists it -- a filter written on a column head moves both, which is the
   * one promise this arrangement makes -- and the rest are drawn whole,
   * because they are the context you kept on screen, not what you are
   * reading. A row in two shown views is one dot: the later view wins its
   * colour, which is why the eye is a list and not a set of switches.
   */
  const points = React.useMemo(() => {
    const out: CategoryPoint[] = [];
    const seen = new Set<string>();
    for (const id of shown) {
      const { set: s, slice: sl } = viewOf(id);
      const rows = rowsOfView(id, views[s.id]);
      for (const point of pointsOf(rows, s.id, colorByKey(s, colorBy[s.id]))) {
        const at = `${point.position[0]},${point.position[1]},${point.category}`;
        if (seen.has(at)) continue;
        seen.add(at);
        out.push(point);
      }
    }
    return out;
    // The rows are rebuilt each render; their identity is what is shown.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown.join(","), chosen, JSON.stringify(views), JSON.stringify(colorBy)]);

  /*
   * The zones to draw. Regulations has rows like the rest, so the same rule
   * holds: the map shows what the table lists. Read alone it follows that
   * table's filters; in the merged list only the Type filter can reach it,
   * and narrowing away from Regulation empties the map of zones.
   */
  const zones = React.useMemo(() => {
    const out: { name: string; type: string }[] = [];
    const seen = new Set<string>();
    for (const id of shown) {
      const { set: s, slice: sl } = viewOf(id);
      if (s.id !== "regulations") continue;
      for (const row of rowsOfView(id, views[s.id])) {
        const name = row.Regulation ?? "";
        if (!name || seen.has(name)) continue;
        seen.add(name);
        out.push({ name, type: row.Type ?? "" });
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown.join(","), chosen, JSON.stringify(views), JSON.stringify(colorBy)]);

  /*
   * What the legend lists. Taken from the marks that are drawn rather than
   * from the views that asked for them, so a view whose rows are all filtered
   * away leaves no row in the key, and a point in two views is counted once --
   * the legend and the map are then the same statement.
   */
  const legend = React.useMemo(() => {
    /*
     * A mark's category is the layer's id while the layer is on one colour and
     * `layer:value` while it is coloured by a column, so it is cut back apart
     * here rather than tallied twice. Read off the marks and not off the views
     * for the reason above: the key counts dots.
     */
    const tally = new Map<PointStream, Map<string, number>>();
    for (const point of points) {
      const stream = markStream(point.category);
      if (!isStream(stream as LayerId)) continue;
      const value = point.category.slice(stream.length + 1);
      const values = tally.get(stream as PointStream) ?? new Map<string, number>();
      values.set(value, (values.get(value) ?? 0) + 1);
      tally.set(stream as PointStream, values);
    }
    const rules = new Map<RuleType, number>();
    for (const zone of zones) {
      const key = RULE_TYPE_KEY[zone.type] ?? "no_parking";
      rules.set(key, (rules.get(key) ?? 0) + 1);
    }
    const order = DATASETS.map((d) => d.id);
    return {
      // In the datasets' own order, not the order the views were added, so the
      // key does not reshuffle itself when a card is turned off and on.
      groups: [...tally]
        .sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]))
        .map(([stream, values]): LegendGroup => {
          let count = 0;
          for (const [, many] of values) count += many;
          return {
            stream,
            label: DATASETS.find((d) => d.id === stream)?.label ?? stream,
            count,
            // Commonest first, like the rules below: the one value worth
            // reading on a map of a thousand dots is the one most of them are.
            entries: [...values]
              .filter(([value]) => value !== "")
              .sort((a, b) => b[1] - a[1])
              .map(([value, many]) => {
                const style = markStyles[markKey(stream, value)];
                return {
                  value,
                  count: many,
                  color: style?.color ?? "#6b7280",
                  badge: style?.badge,
                  logo: style?.logo,
                  logoKind: style?.logoKind,
                };
              }),
          };
        }),
      rules: [...rules].sort((a, b) => b[1] - a[1]),
    };
  }, [points, zones, markStyles]);

  /*
   * The row the picked dot stands for. The layer's features carry a category
   * and a point and nothing else, and that point comes back out of the tile
   * grid, so it is the dot's position rounded rather than the row's. Nearest
   * of the same category wins, and only inside about a street's width, so a
   * click that caught nothing stays a click that caught nothing.
   */
  const picked = React.useMemo(() => {
    if (!pick) return null;
    /*
     * A zone is found by name, not by position: `posOf` gives nothing for a
     * regulation, so the nearest-of-the-same-category search below would never
     * match one. Searched across every regulation rather than only the shown
     * ones, because the fill that was clicked is on screen by definition.
     */
    if (markStream(pick.category) === "regulations") {
      const rows = DATASETS.find((d) => d.id === "regulations")?.rows ?? [];
      return rows.find((row) => row.Regulation === pick.name) ?? null;
    }
    let best: Row | null = null;
    let bestAway = 1e-3;
    // Across every shown view, not just the one being read: a dot the map
    // drew for a view sitting in the background still has to answer a click.
    const candidates = shown.flatMap((id) => {
      const { set: s, slice: sl } = viewOf(id);
      return rowsOfView(id, views[s.id]).map((row) => ({
        row,
        dataset: s.id,
      }));
    });
    for (const { row, dataset } of candidates) {
      if ((row._dataset ?? dataset) !== markStream(pick.category)) continue;
      const p = posOf(row);
      if (!p) continue;
      const away = Math.hypot(p[0] - pick.position[0], p[1] - pick.position[1]);
      if (away < bestAway) {
        bestAway = away;
        best = row;
      }
    }
    return best;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pick, shown.join(","), chosen, JSON.stringify(view)]);

  /*
   * The table follows the map. A dot clicked in a layer the tray is not
   * holding would light nothing, because the row is not in this table -- so
   * the tray is pointed at that layer first. It is the same move the card's
   * title makes, made by the map instead: there is one selection in this
   * workspace, and either end of it can set it.
   */
  React.useEffect(() => {
    if (!pick) return;
    const id = viewId(markStream(pick.category) as Dataset, "all");
    setChosen((was) => (was === id ? was : id));
  }, [pick]);

  /**
   * Open a row's panel from the table.
   *
   * Routed through `pick` rather than through a second piece of state, so a
   * row clicked in the table and a dot clicked on the map open the SAME panel
   * -- one of them is the other, and a workspace where the table and the map
   * each had their own idea of what was selected would be two workspaces. A
   * row with nowhere to be drawn cannot be picked, which is the same rule the
   * map already follows.
   */
  const openRow = (row: Row) => {
    const dataset = (row._dataset ?? set.id) as Dataset;
    if (dataset === "regulations") {
      setPick({
        position: [0, 0],
        category: "regulations",
        name: row.Regulation ?? "",
      });
      return;
    }
    const position = posOf(row);
    if (!position) return;
    setPick({ position, category: dataset });
  };

  /*
   * Which dataset the picked row belongs to. A row can be drawn for more than
   * one view at once, in which case `_datasets` is a pipe-joined list; the
   * panel is built for one, so the category the map reported wins -- it is the
   * layer the click actually landed on.
   */
  const pickedDataset = ((pick ? markStream(pick.category) : undefined) ??
    picked?._dataset ??
    (picked?._datasets ?? "").split("|")[0] ??
    "reports") as Dataset;

  /*
   * The map tooltip is gone. It could hold a reference, a line and a strip,
   * which is enough to recognise a dot and nothing like enough to act on one.
   * Everything a case needs -- the citizen's photograph, where it sits against
   * the rules, what has been done and what can be done next -- is a column, so
   * it is a column, anchored top right. `detail` is no longer passed to the
   * map at all, which is what stops the old bubble being drawn.
   */
  const pickPanel =
    picked && pick ? (
      <PickPanel
        row={picked}
        dataset={pickedDataset}
        onClose={() => setPick(null)}
      />
    ) : null;

  /*
   * Clicking a dot opens the rows, in whichever shape the tray is set to.
   *
   * The dot and the row are the same thing seen twice, so a click on one
   * should land you on the other: the tray comes up if it was shut, the
   * matching row or card lights up and scrolls itself into view, and the dot
   * keeps a ring so the pair is obvious. The tray used to do the opposite in
   * cards mode -- shutting itself to make room for the panel -- which hid the
   * card the click had just singled out.
   */
  React.useEffect(() => {
    if (!pick) return;
    /* Both columns are anchored to the same corner, so only one is up. */
    setOpen(false);
    if (tray <= TRAY_SHUT + 1) setTray(wished(openTray()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pick?.position[0], pick?.position[1], pick?.category, mode]);

  /*
   * The tray hands back height the rows did not use.
   *
   * Filter a table down to four cases and the box that drew twelve is mostly
   * empty: twelve rows' worth of the city hidden behind nothing. So after any
   * render that can change how tall the rows are -- the filter, a hidden
   * column, the density the room itself picked -- the tray measures the table
   * and comes down to it, and goes back up as far as the height that was
   * asked for when the rows need it again. Never past that: the tray growing
   * on its own would be the one thing worse than empty rows.
   *
   * Not while a finger is down, where it would fight the drag.
   */
  React.useLayoutEffect(() => {
    if (shut || dragging || mode !== "list") return;
    const box = rowsBox.current;
    if (!box) return;
    const table = box.querySelector("table");
    /* The table's own height, not the box's: the box clips, and a clipped
       box measures itself as exactly as tall as it already is. */
    const need = TRAY_GRIP + TRAY_HEAD + (table ? table.offsetHeight + 2 : 0);
    /* No TRAY_MIN_OPEN here. That floor stops a DRAG leaving a sliver of a
       table; a fit to two rows is not a sliver, it is two rows. */
    const want = clampTray(
      Math.max(TRAY_SHUT + 24, Math.min(wish.current || tray, need)),
    );
    if (Math.abs(want - tray) <= 2) return;
    setTray(want);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shut, dragging, mode, tray, visible.length, room, columns.length]);

  /*
   * The drag, as a set of handlers rather than an element: the strip is drawn
   * in one of two places depending on whether the rows are up, and both of
   * them need these.
   */
  const drags = {
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { y: e.clientY, from: tray, moved: false };
      setDragging(true);
    },
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => {
      const d = drag.current;
      if (!d) return;
      const dy = d.y - e.clientY;
      // A few pixels of slack, so a click that wobbles is still a click.
      if (Math.abs(dy) > 3) d.moved = true;
      setTray(clampTray(d.from + dy));
    },
    onPointerUp: () => {
      const d = drag.current;
      drag.current = null;
      setDragging(false);
      if (!d) return;
      if (d.moved) return setTray(snapTray);
      /* A click that did not move is a click: open, or shut again. */
      toggleTray();
    },
    onPointerCancel: () => {
      drag.current = null;
      setDragging(false);
      setTray(snapTray);
    },
  };

  /**
   * The handle. One element, in one place in the tree, moved by a transform:
   * it has to survive the tray opening under it, and a handle that unmounted
   * and remounted somewhere else mid-drag took the pointer capture with it.
   *
   * Shut, it sits at the tray's top edge with a 32px touch box reaching up
   * over the map, which costs no layout and keeps TRAY_GRIP honest. Open, it
   * slides down past the bar to straddle the rows' top edge -- and the touch
   * box goes, because down there it would be reaching into the bar's buttons
   * above it and the table's own sort menus below.
   */
  const strip = () => (
    <div
      role="separator"
      aria-orientation="horizontal"
      aria-label="Resize the table"
      title="Drag to resize"
      {...drags}
      className={cn(
        "group relative z-10 flex h-4 shrink-0 cursor-ns-resize touch-none items-center justify-center",
        !dragging && "transition-transform duration-150 ease-out",
        shut
          ? "before:absolute before:inset-x-0 before:-top-2 before:h-8 before:content-['']"
          : "translate-y-[56px]",
      )}
    >
      <span className="bg-card/90 text-muted-foreground group-hover:text-foreground group-hover:border-foreground/30 flex h-4 w-12 items-center justify-center rounded-full border shadow-sm backdrop-blur transition-colors">
        <GripHorizontal className="size-3.5" />
      </span>
    </div>
  );

  const panel = open ? (
    <SlicePanel
      set={set}
      slice={slice}
      onClose={() => setOpen(false)}
      onFilter={() => {
        if (tray <= TRAY_SHUT + 1) setTray(wished(openTray()));
        setOpen(false);
      }}
    />
  ) : null;

  return (
    <div
      className="bg-background relative isolate h-dvh w-full overflow-hidden"
      /*
       * The one number everything on the map's edges reads: `--tray` lifts
       * the credit line and the zoom stack above the tray at whatever height
       * it has been dragged to. Written here because this is the one
       * component that knows it, and read through CSS because the map's
       * furniture is MapLibre's own markup, not ours.
       *
       * The right-hand panel no longer moves them. The zoom stack and the
       * basemap tile belong to the window's right edge, not to whatever is
       * open in front of it, so the panel is capped short of them instead --
       * see its `max-h`, which reserves their height plus a gutter.
       */
      style={
        {
          "--tray": `${tray + GUTTER}px`,
        } as React.CSSProperties
      }
    >
      <ControlMap
        points={points}
        zones={zones}
        pick={pick}
        onPick={setPick}
        markStyles={markStyles}
      />

      {pickPanel}

      <MapLegend
        groups={legend.groups}
        rules={legend.rules}
        open={legendOpen}
        onToggle={() => setLegendOpen((was) => !was)}
      />

      {/*
       * The bar: a transparent band over the map with its controls floating
       * on it, the way the VIP map tools are arranged. The band takes no
       * clicks of its own, so a drag that starts in the gap between two
       * controls still pans the city underneath.
       */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex h-17 items-start gap-2 px-4 pt-4">
        <div className="flex min-w-0 grow basis-1/3 items-center">
          {/*
           * The menu and the page's name in one chip, rather than a bare icon
           * beside bare text. The basemap under them can be a dark city or a
           * photograph, and text with nothing behind it is text nobody reads.
           */}
          <div className="bg-card/95 pointer-events-auto flex h-9 items-center gap-1 rounded-lg border pr-3 pl-1 backdrop-blur-sm">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Open the menu"
              className="pointer-coarse:size-11"
            >
              <Menu />
            </Button>
            <span className="text-sm font-medium">Control</span>
          </div>
        </div>

        {/* Centred on the BAR, not on what is left of it: the groups either
            side both grow from a third, so renaming the page cannot move it. */}
        <InputGroup className="bg-card/95 pointer-events-auto w-[26rem] max-w-[calc(100vw-2rem)] shrink-0 backdrop-blur-sm">
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            placeholder="Search a vehicle, a case or a zone"
            aria-label="Search"
          />
        </InputGroup>

        {/* The right third stays empty, so the search box keeps the middle.
            There is nothing to add any more: the four layers ARE the four
            datasets, and what used to be a saved view is a filter you press. */}
        <div className="flex grow basis-1/3 justify-end" />
      </div>

      {/* The cards, clear of the bar above them. */}
      <div
        className={cn(
          // `items-start`, not `items-stretch`: a card that grows under the
          // pointer must grow alone. Stretched, hovering one would make all
          // four tall, which is the opposite of what collapsing them was for.
          "absolute top-17 left-4 z-10 flex flex-wrap items-start gap-2",
          // Bounded on the right so the cards wrap at a narrow width instead
          // of sliding under the sheet.
          open ? "right-[23rem]" : "right-4",
        )}
      >
        {cards.map((id) => {
          const { set: s, slice: sl } = viewOf(id);
          return (
            <LayerCard
              key={id}
              set={s}
              view={views[s.id]}
              value={rowsOfView(id, views[s.id]).length}
              total={s.rows.length}
              shown={shown.includes(id)}
              chosen={id === chosen}
              onChoose={() => {
                setChosen(id);
                setPick(null);
                setOpen(true);
              }}
              onToggleShown={() =>
                setShown((all) =>
                  all.includes(id) ? all.filter((x) => x !== id) : [...all, id],
                )
              }
              onFilter={(col, next) => onFilter(s.id, col, next)}
              onReplace={(next) => onReplace(s.id, next)}
              onClear={() => clear(s.id)}
              colorBy={colorBy[s.id]}
              onColorBy={(column) =>
                setColorBy((all) => ({ ...all, [s.id]: column }))
              }
              pinned={openCard === s.id}
              onPin={() =>
                setOpenCard((was) => (was === s.id ? null : s.id))
              }
            />
          );
        })}
      </div>

      {panel}

      {/*
       * The tray: a panel floating on the map, in the same gutter and with
       * the same corner, border and shadow as the sheet on the right, rather
       * than a band welded to the window's bottom edge. Everything here sits
       * ON the map -- the bar, the cards, the sheet -- and a table that ran
       * edge to edge was the one piece saying otherwise.
       *
       * Shut it is its own header; open it is the table. Its height is state
       * and not a CSS transition, because a drag has to follow the finger --
       * and the map reads that same number, plus the gutter, so nothing it
       * owns ends up underneath. The height animates only when the finger is
       * up: a snap that jumped would read as the tray refusing the drag
       * rather than settling after it.
       */}
      <div
        className={cn(
          "absolute right-4 bottom-4 left-4 z-30 flex flex-col overflow-hidden",
          !dragging &&
            "transition-[height] duration-150 ease-out motion-reduce:transition-none",
        )}
        style={{ height: tray }}
      >
        {strip()}

        {/*
         * One panel, whose head is the bar and whose body is the rows.
         *
         * The bar used to be three controls standing on the basemap behind a
         * text-shadow, with nothing under them: shut, the tray was an
         * invisible grip and a pill floating mid-map. A panel edge you can
         * pull is a thing; three buttons on a photograph are not. So the bar
         * is always a surface, and opening the tray grows it downwards into
         * the rows rather than conjuring a second surface beside it.
         */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div
            className="flex shrink-0 items-center gap-2"
            style={{ height: TRAY_HEAD }}
          >
            {/*
             * Opening and shutting first, then the shape the rows come in:
             * the two controls that decide WHAT is under the bar, in reading
             * order, at the edge the eye starts from. The columns, which
             * only trim what is already there, keep the far end.
             */}
            <Button
              variant="outline"
              size="sm"
              aria-expanded={!shut}
              onClick={toggleTray}
              className="bg-card/90 pointer-coarse:h-11 backdrop-blur"
            >
              {shut ? (
                <ChevronUp data-icon="inline-start" />
              ) : (
                <ChevronDown data-icon="inline-start" />
              )}
              {shut ? "Show" : "Hide"} {mode === "cards" ? "cards" : "table"}
            </Button>

            {/*
             * The two shapes the same rows come in. A segmented pair and not
             * a tab, because this is not another place to be -- the view, the
             * filters and the count all stay exactly as they are and only the
             * arrangement under them changes. It stays while the tray is
             * shut, because it says what "Show" will show.
             */}
            <ToggleGroup
              size="sm"
              variant="outline"
              spacing={0}
              value={[mode]}
              onValueChange={(next) => {
                const picked = next[0];
                if (picked !== "list" && picked !== "cards") return;
                if (picked === mode) return;
                // The table's height is the user's; give it back on the way out.
                if (picked === "cards") listTray.current = tray;
                setMode(picked);
                if (shut) return;
                setTray(
                  wished(
                    picked === "cards"
                      ? cardsTray()
                      : clampTray(
                          listTray.current ||
                            Math.round(window.innerHeight * 0.5),
                        ),
                  ),
                );
              }}
              aria-label="How the rows are shown"
            >
              <ToggleGroupItem
                value="list"
                title="As a table"
                aria-label="As a table"
                className="pointer-coarse:size-11 size-8 p-0"
              >
                <Rows3 className="size-4" />
              </ToggleGroupItem>
              <ToggleGroupItem
                value="cards"
                title="As cards, newest first"
                aria-label="As cards, newest first"
                className="pointer-coarse:size-11 size-8 p-0"
              >
                <GalleryHorizontal className="size-4" />
              </ToggleGroupItem>
            </ToggleGroup>

            <div className="ml-auto flex items-center gap-2">
              {shut || mode !== "list" ? null : (
                <ColumnsMenu
                  set={set}
                  hidden={hiddenColumns[set.id]}
                  onToggle={(column) => toggleColumn(set.id, column)}
                  onReset={() =>
                    setHiddenColumns((all) => ({
                      ...all,
                      [set.id]: HIDDEN_AT_FIRST[set.id],
                    }))
                  }
                />
              )}
            </div>
          </div>


          {shut ? null : mode === "cards" ? (
            <div className="min-h-0 flex-1">
              <RowCarousel
                set={set}
                rows={newestFirst(visible)}
                highlight={picked}
                room={room}
              />
            </div>
          ) : (
            /*
             * The table alone keeps a box. Not the tray and not the bar --
             * a table IS a bounded thing: rows that line up across columns
             * stop being a table the moment their edges are ragged, and the
             * stroke is what says where the last column ends rather than
             * where the window does. Cards need none of this, which is why
             * they get none.
             *
             * Two elements, because one cannot do both: the outer clips the
             * corners, the inner scrolls. Rounding a scroll container
             * instead would square the corners off again the moment the
             * rows overflow it.
             */
            <div
              ref={rowsBox}
              /*
               * No `flex-1`: the box is as tall as its rows and no taller, so
               * a filtered table ends after its last row instead of drawing
               * an empty field under it. Flex shrink still caps it at the
               * tray, and the scroller inside takes over from there.
               */
              className="bg-card/90 min-h-0 overflow-hidden rounded-lg border shadow-sm backdrop-blur"
            >
              <Rows
                rows={visible}
                dataset={set.id}
                headerFilters
                view={view}
                onFilter={setFilter}
                onSort={setSort}
                onOpen={openRow}
                hidden={hiddenColumns[set.id]}
                highlight={picked}
                room={room}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
