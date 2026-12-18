"use client";

/**
 * The Control page.
 *
 * One page per scope, where a city sees its whole fleet at once -- how many
 * vehicles can be rented right now, which cannot, which are breaking a rule
 * and which somebody has reported -- and goes from a number to the vehicle
 * behind it.
 *
 * THREE LAYOUTS, ONE SCREEN
 *
 * It is one component, `ControlScreen`, with one set of state -- the chosen
 * tile, the filters, the search, the vehicle that was picked -- and three
 * ways of standing it up, chosen by the width of the window:
 *
 * - **From 1024px, the desktop.** A map that fills the frame, the key
 *   standing on it at the top left, the three headline counts across its
 *   foot, a table docked below that the divider resizes, and a card on the
 *   right for the one vehicle that was picked.
 * - **From 768px, the same thing for a tablet held upright.** Map over table
 *   still, and the key still open. The table opens at a little under half
 *   the height and leaves out the columns it has no room for, and the key
 *   and the card are narrower so the map shows between them. Under a finger
 *   every target is 44px; under a mouse the sizes are the desktop's.
 * - **Below 768px the map is the screen** and everything else rides a sheet
 *   that drags between three heights. Dragged down it is the three counts
 *   and nothing else; at half it is the list; a row or a mark opens the
 *   vehicle in the same sheet, so there is one place to look. The key and
 *   the regulations are behind a button on the map.
 *
 * One component rather than three because the layouts differ in where
 * things stand, not in what is true. A filter set on a phone held sideways
 * is still set when the phone is turned, and the map is the same map: the
 * three trees are built to the same shape down to the canvas, so React
 * keeps it across a resize instead of building a second one.
 *
 * The block used to carry an older layout below 1024px with a model of its
 * own -- reported devices, roles, a report form and a "Manage reported
 * device" dialog. It is gone. Reporting came back in this language: the
 * vehicle's card has three faces -- the card, the report form, and the case
 * -- and they stand where the card stands in each layout, so the map stays in
 * view while somebody says what is wrong with the thing on it. The cases are
 * state, not a constant: a report that is sent is a row in the table, a mark
 * on the map and one more on the tile. Roles did not come back; the screen
 * is the city's. `className` and `navSlot` are the only props.
 *
 * WHAT THE DESKTOP DECIDED
 *
 * 1. **The chrome stands on the map.** The screen's name, the key and the
 *    counts are panels on the canvas, not a header strip: a 56px bar would
 *    come out of the one thing this screen is. `navSlot` is where the
 *    application puts its menu button, beside the name.
 * 2. **The headline numbers do something.** Fleet size, Infringements and
 *    Reported are three tiles, and the chosen one is what the map is coloured
 *    by and what the table lists. Each says "x of y" only while a filter is
 *    narrowing it.
 * 3. **The key is the legend, and the regulations are always there.** Two
 *    tabs on one panel: the chosen tile's vocabulary with its shares, and the
 *    regulation types, each with an eye. A control you reach for while your
 *    eye is on a zone boundary should not move when the tile changes.
 * 4. **Every vehicle is drawn at every zoom.** Marks start small and grow
 *    with the zoom; nothing is dropped to make room. They are the operators'
 *    own marks, or the status and reason glyphs, never a bare colour.
 * 5. **Hover names it, a click opens it.** The tip is one plate and one
 *    line; the card on the right carries the rest, and the same card opens
 *    from a row, which also brings the vehicle into the clear part of the map.
 * 6. **One search across every column**, grouped by what it matched.
 * 7. **No blue.** Selection is the brand's own ink, and availability is the
 *    feedback palette the product already uses for success, warning and
 *    danger.
 */

import * as React from "react";
import {
  Accessibility,
  Activity,
  ArrowDown,
  ArrowLeft,
  ArrowLeftRight,
  ArrowUp,
  ArrowUpDown,
  ArrowUpToLine,
  Ban,
  Battery,
  BatteryFull,
  BatteryLow,
  BatteryMedium,
  Bike,
  Building2,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  CircleHelp,
  CircleParking,
  CircleParkingOff,
  CircleSlash,
  Copy,
  createLucideIcon,
  Crosshair,
  ExternalLink,
  Eye,
  EyeOff,
  Flag,
  Gauge,
  GripHorizontal,
  Hammer,
  Hourglass,
  Layers,
  ListFilter,
  type LucideIcon,
  Minus,
  Navigation,
  PackageX,
  PersonStanding,
  Radar,
  Search,
  Send,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Tag,
  Target,
  Timer,
  TrafficCone,
  TriangleAlert,
  UserCheck,
  UserRound,
  Wrench,
  X,
} from "lucide-react";
import { renderToStaticMarkup } from "react-dom/server";
import type {
  GeoJSONSource,
  Map as MapLibreMap,
  MapMouseEvent,
} from "maplibre-gl";
import { Button } from "@/registry/vianova/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldTitle,
} from "@/registry/vianova/ui/field";
import { RadioGroup, RadioGroupItem } from "@/registry/vianova/ui/radio-group";
import { Spinner } from "@/registry/vianova/ui/spinner";
import { Textarea } from "@/registry/vianova/ui/textarea";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/registry/vianova/ui/input-group";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/registry/vianova/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/registry/vianova/ui/tooltip";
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
import {
  type SortDirection,
  TableCard,
} from "@/registry/vianova/patterns/table-card";
import { CopyButton } from "@/registry/vianova/patterns/copy-button";
import { Timeline, TimelineItem } from "@/registry/vianova/patterns/timeline";
import { CategoryBadge } from "@/registry/vianova/product/category-badge";
import {
  FacetFilter,
  FacetFilterBar,
  type FacetFilterOption,
} from "@/registry/vianova/product/facet-filter";
import {
  type GroupOption,
  TableSettings,
  UNGROUPED,
  useTableView,
  type ViewColumn,
} from "@/registry/vianova/patterns/table-settings";
import {
  FloatingPanel,
  FloatingPanelBody,
  FloatingPanelHeader,
  FloatingPanelTitle,
} from "@/registry/vianova/product/floating-panel";
import { MapControls } from "@/registry/vianova/product/map-controls";
import { BasemapSwitcher } from "@/registry/vianova/product/basemap-switcher";
import {
  ruleTypeColor,
  RuleTypeIcon,
} from "@/registry/vianova/product/rule-type-icon";
import {
  BASEMAP_BY_ID,
  type BasemapId,
  DEFAULT_BASEMAP_ID,
} from "@/registry/vianova/lib/basemaps";
import { type CategoryPoint } from "@/registry/vianova/hooks/use-category-point-layer";
import { MapCanvas } from "@/registry/vianova/product/map-canvas";
import {
  type CategoryStyle,
  composeBadge,
  contrastBetween,
  luminance,
  MIN_LOGO_CONTRAST,
  parseHex,
  resolveStyles,
} from "@/registry/vianova/lib/category-style";
import { resolveCssColor } from "@/registry/vianova/lib/css-color";
import { cn } from "@/registry/vianova/lib/utils";
import {
  CENTER as CITY_CENTER,
  ZOOM as CITY_ZOOM,
  REGULATION_SEEDS,
  REGULATION_TYPES,
  type RegulationType,
  ringOf,
  RULE_TYPE_KEY,
} from "@/registry/vianova/lib/sample-control-city";
import {
  agoLabel,
  type Availability,
  batteryOf,
  breachOf,
  bucketOf,
  type ReportStatus as CaseStatus,
  type Device,
  DEVICE_TYPES,
  DEVICES,
  type DeviceType,
  EVENTS,
  FLEET_SIZE,
  PROVIDER_STYLES,
  PROVIDERS,
  type Report,
  REPORT_ORIGINS,
  REPORT_OUTCOMES,
  REPORT_REASONS,
  REPORT_STATUSES,
  type ReportOutcome,
  type ReportReason,
  REPORTS,
  sinceLabel,
  STATUS_BUCKET,
  STATUSES,
  tallyReports,
} from "@/registry/vianova/lib/sample-control";
import { DataEmpty } from "@/registry/vianova/patterns/data-state";
import {
  BottomTray,
  TRAY_SNAPS,
  type TraySnap,
} from "@/registry/vianova/patterns/bottom-tray";
import { type Regulation } from "@/registry/vianova/lib/sample-regulations";

/* -------------------------------------------------------------------------- */
/* Setup                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Declared locally so this file compiles in a project without @types/node. The
 * expression must read `process.env.NEXT_PUBLIC_BASE_PATH` VERBATIM, because
 * Next substitutes that exact text at build time.
 */
declare const process: { env: Record<string, string | undefined> };

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const WORKER_URL = `${BASE_PATH}/maplibre/maplibre-gl-worker.mjs`;

/* -------------------------------------------------------------------------- */
/* FROM 1024px: THE DESKTOP                                                   */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/* The one vehicle Lucide does not draw                                         */
/* -------------------------------------------------------------------------- */

/**
 * A kick scooter, on Lucide's grid.
 *
 * `Bike` is Lucide's own. A scooter is not in the set, so it is drawn the way
 * `regulation-type-icons` draws the ones it had to invent: 24x24 box, 2px
 * round-capped stroke, no fill, wrapped in `createLucideIcon` so `size` and
 * `className` behave as they do on a stock icon. Little wheels, a deck slung
 * between them and a stem raked forward over the front one -- the small
 * wheels are what stops it reading as a bicycle in a 14px table cell. They
 * stand on y 21 because Lucide's own `bike` does.
 */
const Scooter: LucideIcon = createLucideIcon("fleet-scooter", [
  ["circle", { cx: "4.5", cy: "18.5", r: "2.5", key: "rear" }],
  ["circle", { cx: "19.5", cy: "18.5", r: "2.5", key: "front" }],
  ["path", { d: "M7 18.5h8.5", key: "deck" }],
  ["path", { d: "m15.5 18.5 3.5-14", key: "stem" }],
  ["path", { d: "M16.5 4.5h5", key: "bar" }],
]);

/* -------------------------------------------------------------------------- */
/* Rows: the tiles and stacks the three tables share                          */
/* -------------------------------------------------------------------------- */

/**
 * What each reason looks like.
 *
 * The colours are the ones the map paints these reasons with, so a case in
 * this list and a dot on a map are recognisably the same thing. The glyph is
 * the part the colour cannot do: six tinted squares in a column are six
 * squares, and a reader scanning for ramps is reading shapes, not hues.
 */
const REASON_LOOK: Record<
  string,
  /* `LucideIcon` and not `React.ElementType`: all six are lucide icons, and
     the map now paints these glyphs into its marks, which needs a component
     that takes `width`, `color` and `strokeWidth` -- things `ElementType`
     promises nothing about. */
  { color: string; icon: LucideIcon }
> = {
  "Fallen over": { color: "#dc7702", icon: TriangleAlert },
  "Bad parking": { color: "#2c63ec", icon: CircleParkingOff },
  "Obstruction of traffic": { color: "#dc0075", icon: TrafficCone },
  "Blocking a ramp": { color: "#8339b0", icon: Accessibility },
  Abandoned: { color: "#0f91b2", icon: Hourglass },
  Vandalism: { color: "#dd2824", icon: Hammer },
};

/**
 * Which face of the vehicle's card is up.
 *
 * The card, the form that reports it, or one case. A case is named by its
 * number and not by the vehicle, because a vehicle that was reported twice
 * has two and the table can open either.
 */
type Face =
  | { is: "card" }
  | { is: "report" }
  /* `fresh` is the case seen by the one who has just sent it. */
  | { is: "case"; id: string; fresh?: boolean };

const CARD: Face = { is: "card" };

/** What the form hands back when it is sent. */
type ReportDraft = {
  reason: ReportReason;
  comment: string;
  photos: string[];
};

/** How a case can be resolved. The fourth outcome is what a rejection is. */
const RESOLUTIONS = REPORT_OUTCOMES.filter(
  (outcome) => outcome !== "Not an infringement",
);

/** Who raised it, as the start of a sentence. */
const ORIGIN_PHRASE: Record<string, string> = {
  "Citizen app": "Reported from the citizen app",
  "City agent": "Reported by a city agent",
  Operator: "Reported by the operator",
};

/** Who filed the case, as a glyph. */
const ORIGIN_ICON: Record<string, React.ElementType> = {
  "Citizen app": Smartphone,
  "City agent": ShieldCheck,
  Operator: Building2,
};

/**
 * The reason, as a tile.
 *
 * Tinted rather than filled: the square sits at the start of every row, and
 * six saturated blocks down a long list is a column of colour with a table
 * behind it. The glyph carries the ink instead.
 *
 * Mixed towards `--card` and not towards white, because the Control screen
 * runs dark and a tile mixed to white is a lamp on a dark row.
 */
function ReasonTile({ reason, size }: { reason: string; size: "sm" | "md" }) {
  const look = REASON_LOOK[reason];
  const Icon = look?.icon ?? TriangleAlert;
  const color = look?.color ?? "var(--muted-foreground)";
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg",
        size === "md" ? "size-9" : "size-6",
      )}
      style={{
        backgroundColor: `color-mix(in oklab, ${color} 16%, var(--card))`,
      }}
    >
      <Icon
        className={size === "md" ? "size-[18px]" : "size-3.5"}
        style={{ color }}
      />
    </span>
  );
}

/** A cell's two lines, or one of them when the rows are compact. */
function Stack({
  title,
  sub,
  compact,
}: {
  title: React.ReactNode;
  sub: React.ReactNode;
  compact: boolean;
}) {
  if (compact)
    return (
      <span className="flex min-w-0 items-baseline gap-2">
        <span className="min-w-0 truncate">{title}</span>
        <span className="text-muted-foreground shrink-0 text-xs">{sub}</span>
      </span>
    );
  return (
    <span className="flex min-w-0 flex-col">
      <span className="min-w-0 truncate font-medium">{title}</span>
      <span className="text-muted-foreground truncate text-xs">{sub}</span>
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* The table's furniture: sort heads, piles, the window of rows               */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/* The head                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * A column head that only sorts.
 *
 * The filtering moved to the bar above the table, so a head carries the one
 * job the bar cannot do: a direction belongs to a column, and a column is
 * where it is read.
 *
 * The neutral glyph waits for a hover rather than sitting in every head at
 * once. Nine idle arrows read as nine things to decide, and they drown out
 * the one that matters -- which is the arrow on the column actually being
 * sorted by. The cost is that a reader cannot tell at a glance which heads
 * are sortable; here they all are, so the glance tells them nothing anyway.
 */
function SortHead({
  label,
  direction,
  onSort,
  className,
  ...props
}: Omit<React.ComponentProps<typeof TableHead>, "onSort"> & {
  label: string;
  direction?: SortDirection;
  onSort?: (next: SortDirection) => void;
}) {
  const Glyph =
    direction === "asc"
      ? ArrowUp
      : direction === "desc"
        ? ArrowDown
        : ArrowUpDown;
  return (
    <TableHead
      aria-sort={
        direction ? (direction === "asc" ? "ascending" : "descending") : "none"
      }
      className={className}
      {...props}
    >
      <button
        type="button"
        onClick={() => onSort?.(direction === "asc" ? "desc" : "asc")}
        /* Both floors are `min-height`, so neither moves the row: the head is
           40px tall already and the button was sitting inside it undersized.
           The coarse floor is there because this is read on a tablet in the
           street. */
        className="group focus-visible:ring-ring pointer-coarse:min-h-11 -mx-1 inline-flex min-h-6 items-center gap-1 rounded px-1 whitespace-nowrap focus-visible:ring-2 focus-visible:outline-none"
      >
        {label}
        <Glyph
          aria-hidden
          className={cn(
            "size-3 shrink-0 transition-opacity",
            direction
              ? "text-foreground opacity-100"
              : "opacity-0 group-hover:opacity-50 group-focus-visible:opacity-50",
          )}
        />
      </button>
    </TableHead>
  );
}

/* -------------------------------------------------------------------------- */
/* The piles                                                                   */
/* -------------------------------------------------------------------------- */

type Pile<T> = {
  /** `UNGROUPED` when the rows are not gathered at all. */
  key: string;
  label: string;
  rows: T[];
};

/**
 * The rows, in piles, with the piles a reader has shut.
 *
 * Piles come out in the field's own order rather than by size: Open before
 * Resolved before Rejected is a reading of a case list, and "whichever is
 * biggest today" is not. A list whose headings move around as it is filtered
 * cannot be scanned twice. The sort inside each pile is the one the heads set.
 *
 * `vocabularies` maps a grouping id to the order its values are named in. The
 * grouping id is also the field read off each row, which is true of all three
 * lists and is why no `keyOf` is asked for.
 */
function useGrouping<T>(
  rows: T[],
  grouping: string,
  vocabularies: Record<string, readonly string[]>,
) {
  /* Shut piles, cleared whenever the field they were named for changes: a key
     from the old grouping means nothing in the new one, and a pile that
     reopens itself is less puzzling than one that does not. */
  const [folded, setFolded] = React.useState<ReadonlySet<string>>(
    () => new Set(),
  );
  React.useEffect(() => setFolded(new Set()), [grouping]);

  const piles: Pile<T>[] = React.useMemo(() => {
    if (grouping === UNGROUPED) return [{ key: UNGROUPED, label: "", rows }];
    const order = vocabularies[grouping] ?? [];
    return order
      .map((value) => ({
        key: value,
        label: value,
        rows: rows.filter(
          /* The grouping id is a field name, which no row type declares an
             index signature for. The cast is the price of one hook serving
             three row shapes; the vocabularies above keep it honest. */
          (row) => (row as Record<string, unknown>)[grouping] === value,
        ),
      }))
      .filter((pile) => pile.rows.length > 0);
    // `vocabularies` is deliberately not a dependency: every caller passes a
    // module-level constant, so it never changes, and listing it would only
    // invite somebody to pass a literal and rebuild every pile each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, grouping]);

  return {
    piles,
    shut: (key: string) => folded.has(key),
    toggle: (key: string) =>
      setFolded((current) => {
        const next = new Set(current);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        return next;
      }),
  };
}

/**
 * The heading over a pile.
 *
 * A `th` and not a `td`: as a data cell it was announced as an ordinary row
 * with one value in it, and the pile it names was the one thing a listener
 * could not hear. A row of the table and not a band over it, so it scrolls
 * with the rows it names and the columns underneath keep their edges.
 *
 * The button inside it is the whole point. A pile a reader cannot shut is a
 * pile they have to scroll past, which is most of what grouping was meant to
 * save them.
 */
function GroupHeadingRow({
  label,
  count,
  span,
  shut,
  onToggle,
  className,
}: {
  label: string;
  count: number;
  span: number;
  shut: boolean;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <TableRow className="hover:bg-muted/50 bg-muted/50">
      <TableHead scope="colgroup" colSpan={span} className="h-auto p-0">
        <button
          type="button"
          aria-expanded={!shut}
          onClick={onToggle}
          className={cn(
            "text-muted-foreground hover:text-foreground focus-visible:ring-ring pointer-coarse:min-h-11 flex w-full items-center gap-1.5 px-2 py-1.5 text-left text-xs font-medium focus-visible:ring-2 focus-visible:outline-none focus-visible:-outline-offset-2",
            className,
          )}
        >
          <ChevronDown
            aria-hidden
            className={cn(
              "size-3.5 shrink-0 transition-transform",
              shut && "-rotate-90",
            )}
          />
          {label}
          <span className="text-muted-foreground/70 tabular-nums">
            · {count}
          </span>
        </button>
      </TableHead>
    </TableRow>
  );
}

/* -------------------------------------------------------------------------- */
/* The empty list                                                              */
/* -------------------------------------------------------------------------- */

/** "Status, Battery and Regulation" -- a spoken list, not a comma run. */
function spell(words: readonly string[]) {
  if (words.length <= 1) return words[0] ?? "";
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

/**
 * What a filtered list says when it has nothing to show.
 *
 * The sentence and the button are `DataEmpty`'s, which is the reviewed copy
 * and already knows that "nothing matched your filters" and "there is nothing
 * here" are two different sentences. Nine blocks wrote this by hand before it
 * had a name and this was very nearly the tenth.
 *
 * What is added is the one line that component cannot know: WHICH filters did
 * it. Without it a reader stares at a blank table working out, from five
 * menus that all read "All", which one they narrowed two minutes ago -- and
 * the names are free to print.
 *
 * `clearLabel` is the caller's because the bar above has the same button, and
 * two controls doing one job under two names is worse than either name.
 */
function EmptyRow({
  span,
  noun,
  narrowed,
  onClear,
  clearLabel,
}: {
  span: number;
  /** What a row is, in the plural and lower case: "devices", "cases". */
  noun: string;
  /** What is holding rows back, by the names on the controls doing it. */
  narrowed: readonly string[];
  onClear: () => void;
  clearLabel: string;
}) {
  /* Nothing is set, so nothing set is why this is empty -- usually a tile
     with no rows under it today. Offering Clear here would send a reader to
     undo something they never did, which is the distinction `reason` is
     for. */
  const blamed = narrowed.length > 0;
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={span} className="p-4">
        <DataEmpty
          reason={blamed ? "filtered" : "none"}
          subject={noun}
          description={blamed ? `Narrowed by ${spell(narrowed)}.` : undefined}
          onClear={onClear}
          clearLabel={clearLabel}
          /* Inside a table cell the component's own border would draw a box
             inside a box. The table is the frame. */
          className="border-none bg-transparent"
        />
      </TableCell>
    </TableRow>
  );
}

/* -------------------------------------------------------------------------- */
/* The tail                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * How many rows to draw, which grows as the reader reaches the end of them.
 *
 * A fleet is thousands of vehicles and a reader looks at the first twenty.
 * Drawing all of them costs a second of frozen tab for rows nobody scrolls
 * to; drawing a fixed two hundred and stopping dead is worse, because the
 * rest are then unreachable. So: a page at a time, another page when the end
 * comes into view.
 *
 * The window is counted in rows, not in piles. Grouping is applied to
 * whatever is in the window, so a pile grows as its rows arrive rather than
 * appearing whole -- which is right, because the count on a pile's heading
 * then always matches the rows under it.
 */
function useRowWindow(rows: readonly unknown[], page: number) {
  const [limit, setLimit] = React.useState(page);

  /* Back to the first page whenever the list underneath is a different list.
     A reader who has just changed a filter is asking a new question, and
     answering it fourteen hundred rows down is answering the old one. The
     dependency is the array's identity, which in all three callers changes
     exactly when a filter or a sort does. */
  React.useEffect(() => setLimit(page), [rows, page]);

  const more = React.useCallback(() => setLimit((n) => n + page), [page]);

  return { limit, more, remaining: Math.max(0, rows.length - limit) };
}

/**
 * The last row, which fetches the next ones.
 *
 * A button and not a bare sentinel. Infinite scroll with nothing to press is
 * a wall for anybody arriving by keyboard: Tab walks to the end of the drawn
 * rows and finds nothing that admits there are more. The observer is the
 * convenience; the button is the way through, and it is what runs when the
 * observer is unavailable -- a prerender, a test, an old browser.
 *
 * `rootMargin` is generous on purpose. Waiting for the row to actually appear
 * means the reader watches it appear, which is the one thing this is meant to
 * save them from.
 */
function MoreRow({
  span,
  remaining,
  page,
  unit,
  onMore,
}: {
  span: number;
  /** How many rows are still held back. Nought draws nothing. */
  remaining: number;
  /** How many the next press adds, for the label. */
  page: number;
  /** What one row is, in the singular. Pluralised here. */
  unit: string;
  onMore: () => void;
}) {
  const mark = React.useRef<HTMLTableCellElement>(null);

  /* Held in a ref so the observer below is set up once per window and not
     once per render: `onMore` is a fresh closure every time. */
  const reach = React.useRef(onMore);
  React.useEffect(() => {
    reach.current = onMore;
  });

  /*
   * One observer for as long as there is anything left, deliberately NOT
   * rebuilt each time a page arrives.
   *
   * A fresh observer reports the row's current state the moment it is
   * attached, so rebuilding one per page turns a single reach into a chain:
   * load, re-observe, still in view, load again, all the way to the end of
   * the list. That is not hypothetical -- fold every pile and the table is
   * six headings tall, with the row sitting in plain view.
   *
   * Kept alive, the callback only fires on a real crossing. The row moves
   * below the fold as its page arrives, and the next reader who scrolls down
   * to it brings it back. Where it does not move below the fold, one page
   * arrives and the button is there for the next.
   */
  const left = remaining > 0;
  React.useEffect(() => {
    const node = mark.current;
    if (!node || !left) return;
    if (typeof IntersectionObserver === "undefined") return;
    const eye = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) reach.current();
      },
      { rootMargin: "400px" },
    );
    eye.observe(node);
    return () => eye.disconnect();
  }, [left]);

  if (!left) return null;

  const next = Math.min(remaining, page);
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell ref={mark} colSpan={span} className="p-0">
        <button
          type="button"
          onClick={() => reach.current()}
          className="text-muted-foreground hover:text-foreground hover:bg-muted/50 focus-visible:ring-ring pointer-coarse:min-h-11 flex min-h-9 w-full items-center justify-center gap-1.5 text-xs focus-visible:ring-2 focus-visible:-outline-offset-2 focus-visible:outline-none"
        >
          <ChevronDown aria-hidden className="size-3.5 shrink-0" />
          Show {next.toLocaleString("en")} more
          {/* How many are left, not how many there are: "200 more" alone
              leaves a reader no idea whether they are near the end of the
              list or a tenth of the way into it. */}
          <span className="text-muted-foreground/70">
            · {remaining.toLocaleString("en")} {unit}
            {remaining === 1 ? "" : "s"} left
          </span>
        </button>
      </TableCell>
    </TableRow>
  );
}

/* -------------------------------------------------------------------------- */
/* The bar                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * What has been held back, and how the list is arranged.
 *
 * Two pieces in a fixed order, because the order is the argument: the filters
 * that decided which rows are here, then -- pushed to the far end -- the view
 * controls, which change how the list looks and never which rows it holds.
 *
 * The count used to open the bar, and it has moved up to the tile that lights
 * the table: the tile already reads "86 of 3,658", and a bar that said the
 * same two numbers an inch below it was the screen telling a reader twice.
 * The numbers are still ANNOUNCED from here, because a filter that changes
 * the count silently is a filter a screen-reader user cannot hear working.
 */
function TableToolbar({
  total,
  whole,
  unit,
  note,
  showCount = true,
  active,
  onClear,
  clearLabel = "Clear filters",
  settings,
  children,
  className,
}: {
  /** How many rows match. Announced, so filtering is audible. */
  total: number;
  /** How many there are in all, filters aside. */
  whole: number;
  /** What one row is, in the singular. Read aloud, not shown. */
  unit: string;
  /** Anything else true of the count. Read aloud, not shown. */
  note?: string;
  /**
   * Whether the count is drawn as well as said.
   *
   * Off where something above the bar already carries the same two numbers
   * -- the Control screen's lit tile does -- so the screen does not tell a
   * reader twice and the filters can start at the card's own edge. On
   * everywhere else, which is why it defaults to on: a table with nothing
   * above it still has to say how many rows it is showing.
   */
  showCount?: boolean;
  /** How many filters are holding something back. Hides Clear at nought. */
  active: number;
  onClear: () => void;
  /** What Clear is called. The empty list below says the same words. */
  clearLabel?: string;
  settings: React.ComponentProps<typeof TableSettings>;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    /*
     * Three fixed lanes, not a flex row.
     *
     * The three tiles above this bar swap the table under it, and with a
     * flex row every piece slid sideways as they did: a wordy count is half
     * a hand wider than a short one, so the filters landed somewhere new
     * each time a reader changed tile. A control that
     * moves when you were not aiming at it is a control you have to find
     * again, and these are the controls a reader uses most.
     *
     * So the count lane is a fixed width whatever is in it -- wide enough
     * for the longest pair of numbers any of the three lists can show, and
     * not a millimetre wider -- and the filters start where that lane ends.
     * Started rather than centred on purpose:
     * the infringement list carries one filter the other two do not, and a
     * centred row of them slides half a filter sideways the moment the set
     * changes size. Anchored, only the extra one appears, at the end, and
     * every filter a reader was already aiming at stays put.
     */
    <div
      className={cn(
        "grid shrink-0 items-center gap-3 px-4 py-2",
        showCount ? "grid-cols-[7.5rem_1fr_auto]" : "grid-cols-[1fr_auto]",
        className,
      )}
    >
      {/*
       * Said either way, drawn only when asked.
       *
       * The spoken half is not optional: a filter that changes the count
       * silently is a filter a screen-reader user cannot hear working, and
       * that is true whether or not a tile above is showing the number. It
       * carries the whole sentence -- the unit, and any aside about paging
       * -- because down here none of that costs a pixel.
       *
       * The drawn half is two numbers and nothing else, in a lane of fixed
       * width. Fixed because the three tiles above swap the table under
       * them: a wordy count is half a hand wider than a short one, so with a
       * flex row the filters landed somewhere new each time a reader changed
       * tile, and a control that moves when you were not aiming at it is a
       * control you have to find again.
       */}
      <span role="status" className={cn(showCount ? "min-w-0" : "sr-only")}>
        {showCount ? (
          <span aria-hidden className="flex items-baseline gap-1.5">
            <span className="text-base font-semibold tabular-nums">
              {total.toLocaleString("en")}
            </span>
            <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
              of {whole.toLocaleString("en")}
            </span>
          </span>
        ) : null}
        <span className="sr-only">
          {total.toLocaleString("en")} of {whole.toLocaleString("en")} {unit}
          {whole === 1 ? "" : "s"}
          {note ? `, ${note}` : ""}
        </span>
      </span>
      <FacetFilterBar
        active={active}
        clearLabel={clearLabel}
        onClear={onClear}
        className="justify-self-start"
      >
        {children}
      </FacetFilterBar>
      <TableSettings
        {...settings}
        className={cn(
          "pointer-coarse:size-11 justify-self-end",
          settings.className,
        )}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* The map's own layers: badges on a canvas, zones in the style               */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/* The vehicles                                                                 */
/* -------------------------------------------------------------------------- */

type BadgePoint = { position: [number, number]; category: string };

/** What the page needs back to answer a click on the canvas. */
type Projector = {
  project(position: [number, number]): { x: number; y: number } | null;
};

/**
 * A sprite is composed at the size it is drawn at, to the device pixel.
 *
 * They used to come off a ladder, eight sizes to the octave, on the argument
 * that a blit scaled by a few percent is below what an eye can find. It is
 * not, on a mark this small with a ring one pixel wide: a ring resampled by
 * four percent, at whatever fraction of a pixel the vehicle happens to stand
 * on, is two pixels of grey on one side and one on the other, and no two
 * marks on the map agree about which side. That is what "rasterised and
 * uneven" was.
 *
 * So there are two ways to draw a mark, and which one depends on whether
 * anything is moving.
 *
 * At rest every mark is a copy: the sprite is exactly as many device pixels
 * wide as the mark, and it is put down on a whole pixel, so nothing is
 * resampled and every ring is the ring that was composed. Moving -- a pan, a
 * pinch, a flight -- the marks are scaled from whatever sprite is to hand
 * and placed where the map says, fractions and all, because a mark that
 * jumps to the nearest pixel while its street slides under it is worse than
 * one that is a little soft for the length of a gesture. The frame after the
 * map stops puts them back on the grid.
 *
 * Nothing is composed while the map moves, which is what the ladder was
 * really for: a pinch is a different size every frame, and it does not need
 * a sprite for each.
 */
const SPRITE_FLOOR = 4;

/** More sprites than this and the least of the worries is which to keep. */
const SPRITE_LIMIT = 480;

/** How many device pixels wide a mark of this CSS width is. */
function spriteSize(devicePx: number): number {
  return Math.max(SPRITE_FLOOR, Math.round(devicePx));
}

function useMapBadges({
  map,
  points,
  styles,
  ringColor,
  markWidth,
  ring,
  lift,
}: {
  map: MapLibreMap | null;
  points: BadgePoint[];
  styles: Record<string, CategoryStyle>;
  ringColor: string;
  /** How wide a mark is drawn at a given zoom, in CSS pixels. */
  markWidth: (zoom: number) => number;
  /** The vehicle to draw a halo around, if any. */
  ring: { position: [number, number]; color: string } | null;
  /** The vehicle under the pointer, drawn again a little larger on top. */
  lift: BadgePoint | null;
}): Projector {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  /** One sprite per category AND size, so a mark at rest is a plain copy. */
  const sprites = React.useRef(new Map<string, HTMLCanvasElement>());
  /** The last size composed for a category, to draw while the map moves. */
  const nearest = React.useRef(new Map<string, HTMLCanvasElement>());
  /** Sizes already asked for, so two frames cannot queue the same canvas. */
  const pending = React.useRef(new Set<string>());
  /** Bumped when the palette changes, to drop compositions already in flight. */
  const era = React.useRef(0);
  /* Paint has to ask for a sprite, and composing one has to ask for a paint.
     The ref is what lets the two sit in that order without a cycle. */
  const composeRef = React.useRef<(category: string, px: number) => void>(
    () => {},
  );
  const palette = React.useRef({ styles, ringColor });
  palette.current = { styles, ringColor };
  const frame = React.useRef(0);

  /* The latest of everything the painter reads, so that the paint loop can
     be set up once and never torn down to pick up new data. */
  const latest = React.useRef({ points, markWidth, ring, lift });
  latest.current = { points, markWidth, ring, lift };

  const mapRef = React.useRef(map);
  mapRef.current = map;

  const project = React.useCallback((position: [number, number]) => {
    const live = mapRef.current;
    if (!live) return null;
    const at = live.project(position);
    return { x: at.x, y: at.y };
  }, []);

  const paint = React.useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !map) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const box = map.getContainer();
    const width = box.clientWidth;
    const height = box.clientHeight;
    const zoom = map.getZoom();

    const dpr = window.devicePixelRatio || 1;
    if (
      canvas.width !== Math.round(width * dpr) ||
      canvas.height !== Math.round(height * dpr)
    ) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const markSize = latest.current.markWidth(zoom);
    const half = markSize / 2;

    /* One size serves the whole frame, because every mark is the same size.
       At rest, ask for any category not composed at it yet; until that lands
       the last size composed stands in, so a zoom never empties the map.
       Moving, ask only for a category that has nothing to stand in at all. */
    const moving = map.isMoving();
    const rung = spriteSize(markSize * dpr);
    for (const category of Object.keys(palette.current.styles)) {
      if (sprites.current.has(`${category}@${rung}`)) continue;
      if (moving && nearest.current.has(category)) continue;
      composeRef.current(category, rung);
    }

    /**
     * Put one mark down.
     *
     * In device pixels, with no transform between the sprite and the
     * screen. At rest, with the sprite that was made for this size, it is a
     * copy onto whole pixels. Otherwise it is scaled to the size the mark
     * should be and placed where the map put it.
     */
    const stamp = (
      own: HTMLCanvasElement | undefined,
      spare: HTMLCanvasElement | undefined,
      at: { x: number; y: number },
      css: number,
      px: number,
    ) => {
      if (own && !moving) {
        ctx.drawImage(
          own,
          Math.round(at.x * dpr - px / 2),
          Math.round(at.y * dpr - px / 2),
        );
        return;
      }
      const sprite = own ?? spare;
      if (!sprite) return;
      const side = css * dpr;
      ctx.drawImage(
        sprite,
        at.x * dpr - side / 2,
        at.y * dpr - side / 2,
        side,
        side,
      );
    };

    const halo = latest.current.ring;
    if (halo) {
      const spot = map.project(halo.position);
      /* Centred on where the mark will actually be put, which at rest is
         the nearest whole pixel and not the spot itself: a halo a quarter
         of a pixel off its mark is a halo that is thicker on one side. */
      const at = moving
        ? spot
        : {
            x: (Math.round(spot.x * dpr - rung / 2) + rung / 2) / dpr,
            y: (Math.round(spot.y * dpr - rung / 2) + rung / 2) / dpr,
          };
      const r = half + 7;
      ctx.beginPath();
      ctx.arc(at.x, at.y, r, 0, Math.PI * 2);
      ctx.fillStyle = halo.color;
      ctx.globalAlpha = 0.18;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 6;
      ctx.strokeStyle = palette.current.ringColor;
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeStyle = halo.color;
      ctx.stroke();
    }

    /* From here the painter works in device pixels: see `stamp`. */
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    for (const point of latest.current.points) {
      const at = map.project(point.position);
      /* Points off the canvas still cost a projection, but not a paint: it
         would clip them anyway, and `drawImage` is the expensive half. */
      if (at.x < -markSize || at.y < -markSize) continue;
      if (at.x > width + markSize || at.y > height + markSize) continue;
      stamp(
        sprites.current.get(`${point.category}@${rung}`),
        nearest.current.get(point.category),
        at,
        markSize,
        rung,
      );
    }

    /* The mark under the pointer, once more and a little larger. Last, so
       it lands on top of its neighbours: in a pile, the one being pointed
       at is the one that has to be legible. */
    const lifted = latest.current.lift;
    if (lifted) {
      const grow = Math.min(8, Math.max(3, markSize * 0.15));
      const size = markSize + grow;
      const raised = spriteSize(size * dpr);
      const key = `${lifted.category}@${raised}`;
      if (!sprites.current.has(key)) {
        composeRef.current(lifted.category, raised);
      }
      stamp(
        sprites.current.get(key),
        sprites.current.get(`${lifted.category}@${rung}`) ??
          nearest.current.get(lifted.category),
        map.project(lifted.position),
        size,
        raised,
      );
    }
  }, [map]);

  /** One paint per frame for everything that is not the camera. */
  const schedule = React.useCallback(() => {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      paint();
    });
  }, [paint]);

  /* The canvas, and the events that move what is under it. */
  React.useEffect(() => {
    if (!map) return;
    const canvas = document.createElement("canvas");
    canvas.style.position = "absolute";
    canvas.style.inset = "0";
    canvas.style.pointerEvents = "none";
    canvasRef.current = canvas;
    /* In the map's own canvas container: above the basemap and the zones,
       below the attribution and anything else MapLibre puts on top. It is a
       DOM node and not a style layer, so a basemap switch -- which replaces
       the style and every layer in it -- leaves it standing. */
    map.getCanvasContainer().appendChild(canvas);

    /*
     * `move` paints NOW, and not on the next frame.
     *
     * MapLibre fires it from inside the frame that draws the basemap. Paint
     * here and the marks land in that same frame; ask for another frame and
     * they arrive one behind, which during a pan shows as every vehicle
     * trailing its street by a few pixels and snapping back when you stop.
     */
    map.on("move", paint);
    /* The frame that puts the marks back on the pixel grid. `move` has
       already fired for the camera's last position, but with the map still
       counting itself as moving. */
    map.on("moveend", paint);
    map.on("resize", paint);
    paint();

    return () => {
      map.off("move", paint);
      map.off("moveend", paint);
      map.off("resize", paint);
      canvas.remove();
      canvasRef.current = null;
      if (frame.current) cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [map, paint]);

  /* Compose one category at one rung, then ask for the frame that shows it. */
  composeRef.current = React.useCallback(
    (category: string, px: number) => {
      const key = `${category}@${px}`;
      if (pending.current.has(key)) return;
      const style = palette.current.styles[category];
      if (!style) return;
      pending.current.add(key);
      const mine = era.current;
      void composeBadge(style, px, palette.current.ringColor).then((data) => {
        if (mine !== era.current) return;
        /* A long session of zooming is a sprite for every size it stopped
           at. The stand-ins are kept, so the map is never left bare. */
        if (sprites.current.size >= SPRITE_LIMIT) sprites.current.clear();
        const sheet = document.createElement("canvas");
        sheet.width = px;
        sheet.height = px;
        sheet.getContext("2d")?.putImageData(data, 0, 0);
        sprites.current.set(key, sheet);
        nearest.current.set(category, sheet);
        pending.current.delete(key);
        schedule();
      });
    },
    [schedule],
  );

  /* The palette changed, so every sprite is stale. Dropping them sends the
     next paint down the same path a zoom takes, and the era stops anything
     still in flight from putting an old colour back. */
  React.useEffect(() => {
    era.current += 1;
    sprites.current.clear();
    nearest.current.clear();
    pending.current.clear();
    schedule();
  }, [styles, ringColor, schedule]);

  /* Anything else the painter reads -- the rows, the halo, the lifted mark
     -- is in a ref, so a change to it only has to ask for a frame. The
     camera fires nothing when the pointer moves onto a vehicle, so without
     `lift` here the mark would grow at the next pan. */
  React.useEffect(schedule, [points, ring, lift, schedule]);

  return React.useMemo(() => ({ project }), [project]);
}

/* -------------------------------------------------------------------------- */
/* The regulation zones                                                         */
/* -------------------------------------------------------------------------- */

const ZONES = "control-zones";
const ZONES_FILL = "control-zones-fill";
const ZONES_LINE = "control-zones-line";

function useMapZones({
  map,
  epoch,
  zones,
  shown,
}: {
  map: MapLibreMap | null;
  /**
   * Bumped by the page each time the map's style has been replaced.
   *
   * A basemap switch is a `setStyle`, and `setStyle` takes every source and
   * layer with it. The map object is the same one afterwards, so nothing in
   * a dependency list would notice; this number is what says "put them
   * back".
   */
  epoch: number;
  zones: {
    name: string;
    kind: string;
    color: string;
    ring: [number, number][];
  }[];
  /** The rule types whose zones are drawn. */
  shown: string[];
}) {
  /* The source and its two layers. */
  React.useEffect(() => {
    if (!map) return;
    const data = {
      type: "FeatureCollection" as const,
      features: zones.map((zone) => ({
        type: "Feature" as const,
        properties: { name: zone.name, kind: zone.kind, color: zone.color },
        geometry: { type: "Polygon" as const, coordinates: [zone.ring] },
      })),
    };
    try {
      const source = map.getSource(ZONES) as GeoJSONSource | undefined;
      if (source) source.setData(data);
      else map.addSource(ZONES, { type: "geojson", data });
      if (!map.getLayer(ZONES_FILL)) {
        map.addLayer({
          id: ZONES_FILL,
          type: "fill",
          source: ZONES,
          /* Each zone carries its rule type's colour, so one layer draws
             all eight kinds. */
          paint: { "fill-color": ["get", "color"], "fill-opacity": 0.18 },
        });
      }
      if (!map.getLayer(ZONES_LINE)) {
        map.addLayer({
          id: ZONES_LINE,
          type: "line",
          source: ZONES,
          paint: {
            "line-color": ["get", "color"],
            "line-width": 2,
            "line-opacity": 0.9,
          },
        });
      }
    } catch (error) {
      console.warn("[control-v2] zones rejected", error);
    }
  }, [map, epoch, zones]);

  /* Which of them show. A filter, not a rebuild: the eye in the panel is
     toggled far more often than the zones change. */
  React.useEffect(() => {
    if (!map) return;
    const filter: ["in", ["get", string], ["literal", string[]]] = [
      "in",
      ["get", "kind"],
      ["literal", shown],
    ];
    try {
      if (map.getLayer(ZONES_FILL)) map.setFilter(ZONES_FILL, filter);
      if (map.getLayer(ZONES_LINE)) map.setFilter(ZONES_LINE, filter);
    } catch (error) {
      console.warn("[control-v2] zone filter rejected", error);
    }
  }, [map, epoch, shown]);
}

/* -------------------------------------------------------------------------- */
/* Constants                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * MapLibre parses its tiles in a worker, and the worker is a file.
 *
 * Served from `public/` under the site's base path, which is empty in
 * development and the repository's name on GitHub Pages.
 */

/*
 * There is no dot. The mark is the badge, at every zoom there is.
 *
 * The dot came first and the argument for it was density: 3,212 badges at
 * city zoom is a lot of images fighting for the same pixels. But the thing a
 * reader is asking of this map is WHOSE vehicle that is, and a grey-green
 * dot answers it only after three zooms of scrolling -- so the map spent its
 * most-used view saying the least. Density is a size problem, and size is
 * what the ramp below is for.
 *
 * MapLibre needed a zoom to switch at and so needed a constant; the canvas
 * painter has nothing to switch between, and draws the badge full stop.
 */

/**
 * How wide a mark is drawn, in CSS px, at each zoom.
 *
 * Held flat outside the ends and interpolated between them, so one list
 * covers the whole range. The shape of it is the compromise the dot used to
 * make by disappearing: small enough at city zoom that four thousand of them
 * are a texture rather than a wall, then growing hard once the map is down to
 * a district, because by then there are few enough on screen to have room and
 * the mark is the whole answer.
 *
 * 12px at the opening view is about what the dot drew there; 64 at street
 * zoom is more than twice the old badge.
 */
const LOGO_RAMP = [
  [10, 4],
  [12.6, 6],
  [14.5, 16],
  [16, 32],
  [18, 64],
] as const;

/** How wide a mark is at a given zoom, for the things that have to match it. */
function markWidth(zoom: number) {
  const stops = LOGO_RAMP;
  if (zoom <= stops[0][0]) return stops[0][1];
  const last = stops[stops.length - 1]!;
  if (zoom >= last[0]) return last[1];
  for (let i = 1; i < stops.length; i++) {
    const [z1, w1] = stops[i]!;
    const [z0, w0] = stops[i - 1]!;
    if (zoom <= z1) return w0 + ((w1 - w0) * (zoom - z0)) / (z1 - z0);
  }
  return last[1];
}

/**
 * A category badge with a thinner ring than the DS draws it with.
 *
 * `CategoryBadge` spends 8% of the badge on its ring: three pixels at the
 * card's 42 and two at the table's 24, which is a sixth of a small badge
 * given over to its own outline. At these sizes it stops reading as a
 * hairline between the logo and the paper and starts reading as a mount
 * around it -- and in dark, where the ring is `--border` against a card, it
 * is the loudest thing in the row. 5% is one pixel up to 24 and two from 32,
 * the same hairline the map now draws at every zoom.
 *
 * Local on purpose. It is the fifth place this screen quietly departs from
 * the DS, and like the others it is a note for the next token pass, not a
 * change to make to a shared component from inside one block.
 */
function OperatorBadge({
  size = 24,
  ...props
}: React.ComponentProps<typeof CategoryBadge>) {
  return (
    <CategoryBadge
      {...props}
      size={size}
      style={{ padding: Math.max(1, Math.round(size * 0.05)) }}
    />
  );
}

/**
 * One answer the search offers, and which of the two kinds it is.
 *
 * `row` goes to a vehicle. `facet` narrows a column to one of its values.
 * They look different in the list because they do different things: taking
 * a row leaves the table where it was and opens one vehicle; taking a facet
 * changes what the table is showing.
 */
type Hit =
  | {
      kind: "row";
      group: string;
      key: string;
      label: string;
      note: string;
      device: Device;
    }
  | {
      kind: "facet";
      group: string;
      key: string;
      label: string;
      count: number;
      apply: () => void;
    };

/**
 * What marks the selected tab, and what the DS's own answer is missing.
 *
 * Measured off the live components of three systems that do this well:
 *
 *   GitHub, Primer   white knob; label 400 -> 600; its only edge is the
 *                    trough's own `#d1d9e0`, about 1.1:1 against it
 *   Radix Themes     knob ringed at 9% in light, 11% in dark -- a sheen;
 *                    and in dark the TROUGH drops to rgba(0,0,0,0.25),
 *                    below the panel, so the knob can be the lighter one
 *   Vercel, Geist    no trough at all; a 2px bar and a long step in the
 *                    label's colour, #a1a1a1 -> #ededed
 *
 * Not one of them draws a line around the selected tab, and not one of
 * them clears 3:1 on the knob's boundary. They don't need to: the state is
 * identified by the LABEL, which is text and carries its own contrast.
 * That is the reading this follows, and `aria-selected` says it outright
 * for anything not reading pixels.
 *
 * So: no edge. A fill step, a shadow to lift the knob, and the label
 * saying it twice over -- `muted-foreground` to `foreground`, medium to
 * semibold. Measured here: label 19.9:1 selected against 7.0:1 not, light;
 * 12.9 against 7.5, dark.
 *
 * The dark half is the part that needed the inversion. Our trough was
 * `muted`, which sits ABOVE the panel, leaving the knob nowhere brighter
 * to go -- the whole reason a stroke looked necessary. Sending the trough
 * down to `background` gives the knob its room back.
 *
 * `#2e2e33` is the one hardcoded value here, and it is a gap rather than a
 * shortcut: the DS has no raised-surface colour for the dark theme.
 * `muted` is the nearest at `#27272a`, one notch quieter. Naming that
 * token is what this is really waiting on -- along with `--input`, which
 * the facet checkbox is already waiting on.
 */
const SEEN_TAB = cn(
  /* Narrowed from the component's own `transition-all`, which was animating
     the WEIGHT: caught mid-flight the label measured 570.5, so every press
     wobbled through a sequence of fractional weights the font has to fake.
     Colour and the knob may move; the letterforms may not. */
  "font-medium transition-[color,background-color,box-shadow]",
  "data-active:font-semibold data-active:shadow-[0_1px_2px_rgba(3,6,10,0.16),0_0_0_0.5px_rgba(3,6,10,0.08)]",
  "text-muted-foreground hover:text-foreground data-active:text-foreground",
  "dark:data-active:border-transparent dark:data-active:bg-[#2e2e33] dark:data-active:shadow-[0_1px_3px_rgba(0,0,0,0.5)]",
);

/**
 * A tab's target under a finger: 4px more above and below than is drawn.
 *
 * `before`, because the component's `after` is the `line` variant's
 * underline. The first is the DS's own switch; the second is for the phone,
 * whose layout is a finger's whatever the pointer reports.
 */
const TAB_REACH =
  "pointer-coarse:before:absolute pointer-coarse:before:inset-x-0 pointer-coarse:before:-inset-y-1";
const TAB_REACH_ON = "before:absolute before:inset-x-0 before:-inset-y-1";

/** A field that covers its group's 1px border, top and bottom. */
const FIELD_REACH = "-my-px h-[calc(100%+2px)]";

/** The gutter everything floating on the map shares. */
const GUTTER = 16;

/** How tall the table pane opens to, and the bounds the divider keeps it in. */
const PANE_OPEN = 260;

/**
 * The two answers a vehicle gets, and the room each is given.
 *
 * A pointer resting on a dot asks one question -- is this the one I want --
 * and gets one line for it, standing just off the mark so the dot is still
 * visible under it. A click asks for the vehicle itself, and that goes to
 * the edge of the screen where it can be as tall as it needs and stay open
 * while the reader works the map and the table underneath.
 *
 * It used to be one anchored card for both. The card was right for the
 * click and far too much for the pointer: three and a half thousand badges
 * sit shoulder to shoulder over the centre, so crossing the city raised and
 * dropped a 344-pixel card with a photograph in it over and over, and each
 * one covered the part of the map the reader was heading for.
 *
 * `TIP_HALF` is what the clamp assumes the tip is, not what it is: the tip
 * is as wide as its own words. Near an edge that costs a few pixels of
 * inboard nudge on a short plate, which nobody can see, and it buys a tip
 * that does not sit in a box half full of air.
 *
 * It was 260 when the tip was one 520-pixel line. Nothing in the tip is
 * wider than a plate now, so the clamp was reserving four hundred pixels
 * of map that nothing was ever going to cover -- which near an edge
 * shoved the tip inboard off its own dot for no reason at all.
 */
const TIP_REACH = 12;
const TIP_HALF = 70;

/** How wide the vehicle takes the right of the map when it is clicked. */
const PANEL_WIDTH = 372;

/**
 * The band at the foot of the map: the metric cards, the basemap tile and
 * the zoom stack, all 64 since they were levelled.
 */
const CONTROLS_BAND = 64;

/**
 * The rail's own first row -- the menu button and the screen's name -- which
 * stands above the key panel and is the reason the two panels did not line
 * up. The right panel began at the gutter, so it started level with the
 * MENU, half a row above the thing it is a pair with. `h-9` on that row is
 * where the number comes from.
 */
const RAIL_HEAD = 36;

/**
 * The same two numbers where the screen is touched.
 *
 * The rail's row is 44px there, which is the floor for anything a thumb has
 * to find, and the card gives up 52px of width: on a tablet held upright the
 * key and the card stand on one 768px map, and at the desktop's widths they
 * leave 60px of city between them -- not enough to show the vehicle the card
 * is about.
 */
const RAIL_HEAD_TOUCH = 44;
/** The zoom stack at 44px a button, a hairline between and a border round. */
const CONTROLS_BAND_TOUCH = 92;
const PANEL_WIDTH_TABLET = 320;

/** The columns a tablet opens without. Module scope, so they are one list. */
const TABLET_CASE_HIDDEN = ["origin"];
const TABLET_DEVICE_HIDDEN = ["reported"];

/**
 * How long the pointer has to mean it, in ms, before a tip comes up -- and
 * how long an empty patch has to stay empty before the tip goes away.
 *
 * Three and a half thousand badges sit shoulder to shoulder over the centre,
 * so a pointer on its way somewhere else crosses dozens of them. Raising a
 * tip for each would be a strobe. The drop is the longer of the two because
 * the gaps between badges are narrower than the badges: clearing the moment
 * the pointer is between two of them would blink the tip off and on across
 * a single slow drag.
 */
const HOVER_REST = 140;
const HOVER_DROP = 180;

/**
 * The hover tip: two lines, and only what decides whether to click.
 *
 * Plate above; kind, charge, and the rule it is breaking below. It was one
 * 44-pixel line with the zone's NAME in it, and the name was the problem:
 * "Rossio" is six characters and "Parque Eduardo VII, upper lawn" is
 * thirty, so the width of a thing that follows the pointer was being
 * set by whichever regulation the vehicle happened to be standing in.
 *
 * The rule is still said, in the glyph the regulations panel and the
 * Reported column already draw it with, in its own colour. Fourteen pixels
 * for "and there is something wrong with where this one is", with the
 * panel on the left to say what. The words survive in the label, so a
 * reader who cannot see the glyph still gets the zone.
 *
 * The operator's badge is on the tip only when the map is not already
 * showing it. On Fleet size the dot under the tail IS the badge and
 * repeating it an inch away only makes the tip wider; on Infringements and
 * Reported the dot is a status or a reason, and the tip is the only place
 * the operator can live.
 *
 * It takes no pointer events. The card it replaces had to be walked to,
 * which is what the grace period on `mouseout` was for; a tip the pointer
 * cannot reach needs none of that and never gets between the reader and the
 * dot under it.
 */
function MapTip({
  device,
  style,
  breach,
  above,
  badge,
}: {
  device: Device;
  style: CategoryStyle;
  breach: string | null;
  /** The tip stands above the mark, so the tail hangs below the pill. */
  above: boolean;
  /** Whether the map's own dot is already the operator's badge. */
  badge: boolean;
}) {
  const tone = SIGNAL_TONE[BUCKET_TONE[bucketOf(device)]];
  const Type = TYPE_ICON[device.type];
  const Signal = STATUS_ICON[device.status] ?? Activity;
  const charge = batteryOf(device);
  const band = bandOf(charge);
  /* The glyph says how much is left; the colour says whether that is a
     problem. They are different questions, and the bands the filter offers
     are the answer to the second one, so the colour follows those and not
     the glyph's own thresholds. */
  const Cell =
    charge >= 66
      ? BatteryFull
      : charge >= 33
        ? BatteryMedium
        : charge >= 10
          ? BatteryLow
          : Battery;
  const charged =
    band === "low"
      ? "text-destructive"
      : band === "warn"
        ? "text-warning"
        : "text-success";

  const kind = breach ? (ZONE_RULE[breach] ?? "No parking") : null;
  const Rule = kind ? (RULE_LUCIDE[kind] ?? Shield) : null;

  /*
   * The tail, which is the whole reason the tip reads as belonging to a dot.
   *
   * Only the two slants are stroked -- the path is left open along the top,
   * so the rim runs round the pill and down the notch as one line instead of
   * drawing a lid across the join. A pixel of overlap hides the seam.
   */
  const tail = (
    <svg
      width="18"
      height="8"
      viewBox="0 0 18 8"
      aria-hidden
      className={cn("shrink-0", above ? "-mt-px" : "-mb-px rotate-180")}
    >
      <path
        d="M0.5 0 L9 7 L17.5 0"
        fill="var(--card)"
        stroke="var(--border)"
        strokeLinejoin="round"
      />
    </svg>
  );

  const pill = (
    <div
      role="status"
      aria-label={`${device.plate}, ${device.provider} ${device.type}, ${device.status}, battery ${charge}%${breach ? `, ${breach}` : ""}`}
      className="border-border bg-card text-card-foreground flex w-max items-center gap-2 rounded-lg border px-3 py-1.5 whitespace-nowrap shadow-[0_12px_32px_rgba(3,6,10,0.42)]"
    >
      {/* The left edge: the operator where the map does not already say it,
        otherwise what the vehicle is doing. One of the two, never both --
        the pair was most of the old tip's width. */}
      {badge ? (
        <OperatorBadge
          color={style.color}
          logo={style.logo}
          logoKind={style.logoKind}
          size={22}
        />
      ) : (
        <Signal
          aria-hidden
          strokeWidth={2}
          className={cn("size-[18px] shrink-0", tone.ink)}
        />
      )}
      <span className="flex flex-col gap-0.5">
        <span className="flex items-center gap-1.5">
          {badge ? (
            <Signal
              aria-hidden
              strokeWidth={2}
              className={cn("size-3.5 shrink-0", tone.ink)}
            />
          ) : null}
          <span className="font-mono text-xs leading-none font-bold tracking-tight">
            {device.plate}
          </span>
        </span>
        <span className="text-muted-foreground flex items-center gap-1.5 text-xs leading-none">
          <Type aria-hidden strokeWidth={1.8} className="size-3.5 shrink-0" />
          <Cell
            aria-hidden
            strokeWidth={1.8}
            className={cn("size-3.5 shrink-0", charged)}
          />
          <span className="tabular-nums">{charge}%</span>
          {Rule && kind ? (
            <>
              <TipRule />
              <Rule
                aria-hidden
                strokeWidth={2}
                className="size-3.5 shrink-0"
                style={{
                  color: ruleTypeColor(RULE_TYPE_KEY[kind] ?? "no_parking"),
                }}
              />
            </>
          ) : null}
        </span>
      </span>
    </div>
  );

  return (
    <div className="flex flex-col items-center">
      {above ? pill : tail}
      {above ? tail : pill}
    </div>
  );
}

/** The hairline between two things the tip is saying. */
function TipRule() {
  return <span aria-hidden className="bg-border h-2.5 w-px shrink-0" />;
}
const PANE_MIN = 96;

/**
 * The divider's own height, which is also an offset.
 *
 * The map runs the full height of the window and the table sits ON it, so
 * everything anchored to the bottom of the map -- the tiles, the control
 * stack, the attribution MapLibre insists on -- has to clear the dock. That
 * distance is the pane plus this, and it is published to CSS as `--dock`.
 */
const DIVIDER = 12;

/** The least map worth leaving above the table, however hard it is dragged. */
const MAP_MIN = 200;

/** How many rows are drawn at once. The count line always says the truth. */
const PAGE = 200;

const TYPE_ICON: Record<DeviceType, LucideIcon> = {
  scooter: Scooter,
  bike: Bike,
};

/** The feedback palette, which the three buckets are already shaped like. */
const BUCKET_TONE: Record<Availability, StatusTone> = {
  available: "success",
  reserved: "warning",
  unavailable: "destructive",
};

/** The same three as the CSS variables MapLibre has to be handed in hex. */
const BUCKET_VAR: Record<Availability, string> = {
  available: "--success",
  reserved: "--warning",
  unavailable: "--destructive",
};

/** What those three resolve to when the stylesheet is not readable yet. */
const BUCKET_FALLBACK: Record<Availability, string> = {
  available: "#15803d",
  reserved: "#b45309",
  unavailable: "#b91c1c",
};

/**
 * A case's three states, in the same feedback palette as everything else.
 *
 * Open is `warning` and not `destructive`: a report is somebody waiting, not
 * something broken, and the screen already spends `destructive` on the
 * devices that are out and on the ones standing where they may not. Rejected
 * is neutral because it is the one state nobody has to do anything about.
 */
const REPORT_TONE: Record<CaseStatus, StatusTone> = {
  "Open report": "warning",
  Resolved: "success",
  Rejected: "neutral",
};

const REPORT_FILL: Record<CaseStatus, string> = {
  "Open report": "bg-warning",
  Resolved: "bg-success",
  Rejected: "bg-muted-foreground",
};

/**
 * A reason's colour, so the map and the legend say the same thing.
 *
 * Straight from the category palette and assigned rather than taken in
 * order, for the reason the registry gives for operators: value order is
 * whatever the list happens to be, so leaving it to `resolveStyles` would
 * repaint every reason the day one moved.
 */
const REASON_COLOR: Record<string, string> = {
  "Fallen over": "#dc7702",
  "Bad parking": "#2c63ec",
  "Obstruction of traffic": "#dc0075",
  "Blocking a ramp": "#8339b0",
  Abandoned: "#0f91b2",
  Vandalism: "#dd2824",
};

/**
 * Column widths as shares of the table, which is why both tables are laid out
 * `fixed`.
 *
 * `auto` measures the body, so the columns are only as wide as what the
 * filters have left in them -- and a filter that leaves no rows throws the
 * measurement away entirely and lays out the head text alone. Between "all"
 * and "none" that moved this table's columns by up to 182px, which reads as
 * the table flinching away from the thing you just clicked.
 *
 * Shares rather than pixels because the Regulation column comes and goes with
 * the lit tile: a weight of 0 takes it out of the reckoning, and the rest
 * close up over it instead of the table overflowing its card.
 */
function shares<K extends string>(
  weights: Record<K, number>,
): Record<K, string> {
  const total = Object.values<number>(weights).reduce((sum, w) => sum + w, 0);
  return Object.fromEntries(
    Object.entries<number>(weights).map(([key, weight]) => [
      key,
      `${((weight / total) * 100).toFixed(3)}%`,
    ]),
  ) as Record<K, string>;
}

/**
 * The case list's columns, and the one it cannot be read without.
 *
 * Only this list is settable. The device list keeps its filtering heads, so
 * its columns are decided by the lit tile and nothing else -- two tables, two
 * ways of being arranged, which is the comparison this screen is for.
 */
const CASE_COLUMNS: ViewColumn[] = [
  { id: "case", label: "Case", locked: true },
  { id: "status", label: "Status" },
  { id: "operator", label: "Operator / vehicle" },
  { id: "origin", label: "Reported by" },
  { id: "open", label: "Opened" },
  { id: "outcome", label: "Outcome" },
];

/** The order each grouping names its piles in. */
const DEVICE_VOCAB: Record<string, readonly string[]> = {
  provider: PROVIDERS,
  type: DEVICE_TYPES,
  status: STATUSES,
};

/** The fields a pile of devices can be named after. */
const DEVICE_GROUPS: GroupOption[] = [
  { id: "provider", label: "Operator" },
  { id: "type", label: "Vehicle type" },
  { id: "status", label: "Current status" },
];

/**
 * The vehicle, as a tile.
 *
 * Neutral where the case list's tile is coloured, and deliberately so: a
 * case's subject is its reason, which the map paints, while a device's
 * subject is the vehicle, whose type has no colour anywhere in the product.
 * The operator's badge, one cell along, is the coloured thing in this row.
 */
function TypeTile({ type, size }: { type: DeviceType; size: "sm" | "md" }) {
  const Icon = TYPE_ICON[type];
  return (
    <span
      aria-hidden
      className={cn(
        "bg-muted text-muted-foreground flex shrink-0 items-center justify-center rounded-lg",
        size === "md" ? "size-9" : "size-7",
      )}
    >
      <Icon className={size === "md" ? "size-[18px]" : "size-4"} />
    </span>
  );
}

/**
 * The four regulation types as lucide draws them.
 *
 * The DS has `RuleTypeIcon`, and it draws production's banner with a pointed
 * foot. That silhouette is right where a rule is the subject -- the
 * Regulations tool, the map key -- and wrong in a table row, where it is one
 * of three glyphs on a line and the other two are square. The row reads as a
 * row when the Vehicle tile, this tile and the operator's badge share a
 * shape, so here the rule wears the table's shape rather than its own.
 *
 * Changing it in the cell alone would leave the same eight rules drawn two
 * ways on one screen, so the filter menu and the map key use this too.
 *
 * The sample uses eight of the product's twelve types, so there are eight
 * glyphs here. The four that are not a sign on a street are read as what the
 * rule does to a fleet: a cap is a ceiling, max parked is a clock, max
 * unavailable is a warning about vehicles that are out, and no deployment is
 * a van that may not unload.
 */
const RULE_LUCIDE: Record<RegulationType, LucideIcon> = {
  Parking: CircleParking,
  "No parking": CircleParkingOff,
  "No go": Ban,
  "Low speed": Gauge,
  Cap: ArrowUpToLine,
  "Max parked": Timer,
  "Max unavailable": TriangleAlert,
  "No deployment": PackageX,
};

function RuleTile({
  kind,
  size = "md",
}: {
  kind: RegulationType;
  size?: "sm" | "md";
}) {
  const Icon = RULE_LUCIDE[kind] ?? Shield;
  const color = ruleTypeColor(RULE_TYPE_KEY[kind] ?? "no_parking");
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg",
        size === "md" ? "size-9" : "size-7",
      )}
      /* color-mix rather than an alpha suffix: the rule colours arrive as
         whatever the DS wrote them in, and a hex-only trick breaks the day
         one of them becomes an oklch. */
      style={{
        backgroundColor: `color-mix(in srgb, ${color} 16%, transparent)`,
        color,
      }}
    >
      <Icon className={size === "md" ? "size-[18px]" : "size-4"} />
    </span>
  );
}

/**
 * The feed's event names as a reader says them.
 *
 * This column used to print `trip_end`, on the argument that dressing up a
 * raw feed value hides where it came from. The argument loses: the column is
 * read down by somebody deciding which vehicle to send a van to, and
 * `rebalance_drop_off` makes them translate every row. The raw name still
 * exists -- it is what the row is keyed and sorted by -- it is just no
 * longer what the cell shows.
 */
const EVENT_LABEL: Record<string, string> = {
  reservation_start: "Reservation started",
  reservation_stop: "Reservation ended",
  trip_start: "Trip started",
  trip_end: "Trip ended",
  user_drop_off: "User drop-off",
  maintenance_pick_up: "Maintenance pick-up",
  battery_low: "Battery low",
  rebalance_drop_off: "Rebalance drop-off",
  comms_lost: "Comms lost",
};

const eventLabel = (event: string) => EVENT_LABEL[event] ?? event;

/**
 * The place half of a regulation's name.
 *
 * Some feeds write a zone as "No parking \u2014 Rua Augusta", rule first,
 * and this splits the rule off the place: in the column the rule is already
 * on the line above, so printing the whole name says "No parking" twice and
 * spends the width that was meant for the street.
 *
 * The sample's names carry no rule prefix -- "Praça da Figueira", "Jardim da
 * Estrela" -- so there is nothing to split and the name falls through
 * unchanged. It stays because the split is harmless on a name with no dash
 * in it, and because the next feed to be wired up may well prefix its zones.
 */
const placeOf = (zone: string) =>
  zone.split(" \u2014 ").slice(1).join(" \u2014 ") || zone;

/**
 * The charge, drawn as the prototype draws it: a segmented bar, then the
 * number.
 *
 * One drawing, two places. The table and the card both show a charge, and a
 * screen that draws one quantity two ways makes the reader ask what the
 * difference means. The bar carries the colour, so the number can stay in
 * the row's own ink and a column of them still reads down.
 *
 * `width` is the only thing that moves: the card has 344px to spend and
 * takes the prototype's 90, the column has about 113 and takes 60. The teeth
 * repeat every 7.5px, so both land on a whole tooth.
 */
function BatteryBar({
  percent,
  width = 90,
}: {
  percent: number;
  width?: number;
}) {
  const band = bandOf(percent);
  const fill =
    band === "low"
      ? "var(--destructive)"
      : band === "warn"
        ? "var(--warning)"
        : "var(--success)";
  /* 5.5px of bar and 2px of gap, as the prototype masks it. The mask is
     repeated for WebKit because Safari still wants the prefix. */
  const teeth =
    "repeating-linear-gradient(90deg, black 0 5.5px, transparent 5.5px 7.5px)";
  /* The fill never falls below one whole tooth. At 3% of 60px the colour is
     under two pixels wide, and the mask can land it in a gap, so the one
     charge the column exists to catch is the one that draws grey. The number
     beside it stays exact. */
  const stop = Math.max(percent, (5.5 / width) * 100);
  return (
    <span className="flex items-center">
      <span
        aria-hidden
        className="mr-[11px] inline-block h-[11px] shrink-0 rounded-[1px]"
        style={{
          width,
          background: `linear-gradient(to right, ${fill} ${stop}%, var(--muted-foreground) ${stop}%)`,
          mask: teeth,
          WebkitMask: teeth,
        }}
      />
      {percent}%
    </span>
  );
}

/** The order each grouping names its piles in. */
const CASE_VOCAB: Record<string, readonly string[]> = {
  status: REPORT_STATUSES,
  reason: REPORT_REASONS,
  provider: PROVIDERS,
  origin: REPORT_ORIGINS,
};

/** The fields a pile of cases can be named after. */
const CASE_GROUPS: GroupOption[] = [
  { id: "status", label: "Status" },
  { id: "reason", label: "Reason" },
  { id: "provider", label: "Operator" },
  { id: "origin", label: "Origin" },
];

/** Which rule type each regulation is, for the colour its dots are drawn in. */
const ZONE_RULE: Record<string, RegulationType> = Object.fromEntries(
  REGULATION_SEEDS.map((seed) => [seed.name, seed.type]),
);

/** What the map is coloured by, which is what the headline tiles choose. */
type Metric = "fleet" | "infringements" | "reports";

const METRIC_LABEL: Record<Metric, string> = {
  fleet: "Fleet size",
  infringements: "Infringements",
  reports: "Reported",
};

/* -------------------------------------------------------------------------- */
/* Small pieces                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * A status as a glyph.
 *
 * Everywhere else on this screen a status is a coloured dot and a word, and
 * that was enough: the table has a column heading to say what the colour is
 * about, and three tones across eight statuses is a deliberate roll-up into
 * rentable, spoken for, and out.
 *
 * A key asks more of them. The rows sit one under another with nothing to
 * say what they have in common, and three tones over eight rows leaves five
 * pairs drawn identically -- a reader cannot tell "Reserved" and "On a trip"
 * apart when both are the same amber. The glyph is what tells them apart,
 * and the colour goes on meaning the bucket.
 *
 * Not in `fleet.ts` with the statuses themselves: that file is data, and a
 * lucide component is a rendering decision this screen is making.
 */
const STATUS_ICON: Record<string, LucideIcon> = {
  Available: CircleCheck,
  Reserved: UserCheck,
  "On a trip": Navigation,
  "Low battery": BatteryLow,
  "In maintenance": Wrench,
  "Needs rebalancing": ArrowLeftRight,
  "Out of service": CircleSlash,
  Missing: CircleHelp,
};

/**
 * White, unless the disc is too light to hold it.
 *
 * `--warning` is #fbbf24 in both themes, and white on it is 1.69:1 -- a mark
 * that is technically drawn and practically not there. The three bucket
 * colours are read from the stylesheet at runtime, so the choice is made at
 * runtime too rather than written down beside them.
 */
const inkOn = (disc: string): string => {
  const rgb = parseHex(disc);
  if (!rgb) return "#ffffff";
  return contrastBetween(1, luminance(rgb)) >= MIN_LOGO_CONTRAST
    ? "#ffffff"
    : "#111827";
};

/**
 * The status glyph as a mark for the map, from the same lucide component the
 * legend and the table draw.
 *
 * One drawing, not two. The badge wants an image -- `composeBadge` loads the
 * mark into an `Image` and puts it on a canvas -- and `renderToStaticMarkup`
 * is how a component becomes one. It is a pure function, so it is safe in
 * the render pass that builds the styles; the icons are the only thing it is
 * ever handed.
 *
 * `strokeWidth` 2.75, not lucide's 2. The marks next door are hand-drawn and
 * the note there puts the floor at a stroke of 7 on a 64 grid; lucide draws
 * on a 24 grid, so a stroke of 2 arrives as 5.3 once the badge has scaled it
 * and 2.75 arrives as 7.3. Same glyph, inked heavier for the one place it is
 * painted rather than rendered.
 *
 * `width` and `height` as well as the viewBox, which lucide gives us for
 * free by taking a size: an SVG with no intrinsic size gives that `Image`
 * nothing to scale from, and the mark would simply not be drawn.
 */
const markUrl = (
  Icon: LucideIcon | undefined,
  disc: string,
): string | undefined => {
  if (!Icon) return undefined;
  const svg = renderToStaticMarkup(
    <Icon width={64} height={64} color={inkOn(disc)} strokeWidth={2.75} />,
  );
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

const statusMarkUrl = (status: string, disc: string): string | undefined =>
  markUrl(STATUS_ICON[status], disc);

/**
 * Everything a row says, as one string to look through.
 *
 * The search used to read the plate and nothing else, which is right up to
 * the moment somebody types "Bolt", or a street name they were just read
 * over the phone, and gets an empty table back from a screen that plainly
 * shows both. Every column the reader can see is a column they can
 * reasonably search, so the haystack is built from the row as drawn --
 * including the two columns that are not fields on the device at all, the
 * zone it is breaching and the reason it was reported.
 *
 * Upper case on both sides rather than a locale-aware fold: these are
 * plates, operator names and English status labels, and `toUpperCase` is
 * what the plate match already did.
 */
const deviceHaystack = (device: Device, reason: string): string =>
  [
    device.plate,
    device.type,
    device.provider,
    device.status,
    device.event,
    breachOf(device) ?? "",
    reason,
  ]
    .join(" ")
    .toUpperCase();

/** The same, for a case row. */
const caseHaystack = (report: Report): string =>
  [
    report.id,
    report.reason,
    report.status,
    report.provider,
    report.plate,
    report.origin,
    report.outcome ?? "",
  ]
    .join(" ")
    .toUpperCase();

/**
 * Text that gives way, and can still be read in full.
 *
 * Both tables are `table-fixed`, so a column is the width the share map gave
 * it and a cell that will not wrap has to go somewhere. Left alone it goes
 * over its neighbour -- which is how the Regulation column came to be
 * printed on top of Current status. The cells now clip, so that cannot
 * happen whatever is in them; this is the part that puts an ellipsis on the
 * cut rather than a hard edge, and hands the rest back on hover.
 *
 * The tooltip opens only when something is actually hidden. `scrollWidth`
 * against `clientWidth` is the browser's own answer to "did this fit",
 * asked at the moment of the hover rather than stored, because the answer
 * moves with the column's width, the density and the font. A tooltip that
 * repeats a label already visible in full is noise, and after a few of those
 * nobody hovers the one that would have helped.
 *
 * No tab stop, and that costs nothing: the span holds the whole string and
 * CSS does the hiding, so a screen reader reads what the eye cannot. The
 * tooltip is a convenience for a pointer, not the only way to the text.
 */
function Clipped({
  children,
  text,
}: {
  children?: React.ReactNode;
  text: string;
}) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [open, setOpen] = React.useState(false);
  return (
    <Tooltip
      open={open}
      onOpenChange={(next) => {
        const el = ref.current;
        setOpen(next && !!el && el.scrollWidth > el.clientWidth);
      }}
    >
      <TooltipTrigger
        render={
          <span ref={ref} className="min-w-0 truncate">
            {children ?? text}
          </span>
        }
      />
      <TooltipContent>{text}</TooltipContent>
    </Tooltip>
  );
}

/** One line of the map's key: what a mark means, and how much of it there is. */
type LegendItem = {
  key: string;
  label: string;
  count: number;
  /** The colour the map draws this value in, resolved. */
  color: string;
  mark: React.ReactNode;
};

/**
 * One row of the key: the mark, its name, its count, and its share.
 *
 * Read-only, and that is the whole point of the panel. The filter bar over
 * the table already decides which operators are on the map; a tick here
 * would be a second control for one state, and a reader who had used both
 * would have to remember which they touched last. The key says what the
 * marks mean. The filters decide what there is.
 *
 * The bar is the share of the biggest row rather than of the total, so the
 * longest is always full and the rest are read against it -- which is the
 * comparison a sorted list invites. It is 3px where the tiles used 6: a bar
 * that sits under a name needs less weight than one standing alone under a
 * number.
 *
 * `toFixed(4)` for the reason the tiles had it: the browser normalises an
 * inline width to six significant digits, so an unrounded percentage is one
 * string on the server and another in the client, and React keeps neither.
 */
/**
 * One line of the key: a mark, what it means, how much of it, and a bar.
 *
 * The bar sits in a track now rather than floating as a bare stub. A length
 * with nothing to measure it against says only "more" or "less"; the same
 * length inside a full-width groove says what SHARE it is, so a reader can
 * see that Available is nearly all of the map and that the two singletons at
 * the bottom are almost none of it -- which a 1.4%-wide stub, read alone,
 * cannot distinguish from a small bar on a small screen.
 *
 * Indented to the label, not to the mark: the bar measures the thing the
 * label names, and starting it under the glyph would make the glyph look
 * like part of the scale.
 *
 * A rule under every row, the last one included. The rows are a table of
 * four columns in all but name, and the closing rule is what stops the final
 * row from dissolving into the panel's padding.
 */
/**
 * The width the count is given, which is also where the bar has to stop.
 *
 * Four digits and a separator at the panel's type size. Written down because
 * two things need the same number: the column the count sits in, and the
 * track the length is a share of.
 */
const KEY_COUNT = 52;

/**
 * One line of the key: a mark, a name, and how much of it is out there.
 *
 * The length IS the row rather than a bar underneath it. Two lines per row
 * was the shape when the panel listed four operators; it lists up to eight
 * statuses and six reasons, and this panel sits on the city it is
 * explaining, so every row of it is a row of the map nobody can see. One line
 * gives about a third of that back.
 *
 * Three details carry it, and each of them was a mistake first:
 *
 * The length stops where the count begins. Run full width and the biggest
 * row puts colour under its own number, which reads as a row somebody
 * selected rather than as a row that is long -- and the number stops being
 * legible on the darker brands.
 *
 * The length ends in a cap of the full colour. A tint with no edge is a
 * highlight; a tint with an edge is a measure. Two pixels is the whole
 * difference between "this row is in a state" and "this row is this long".
 *
 * And the rows are separated by a gap, not a rule. A column of lengths is
 * already a ranking; lines between them are a second structure saying the
 * same thing twice. The gap is also what lets the row lose a rule's worth of
 * height without the list closing up.
 */
function LegendRow({ item, share }: { item: LegendItem; share: number }) {
  return (
    /*
     * `h-11`, `text-sm`, `text-xs` -- the regulations row's numbers, not
     * this one's.
     *
     * Two lists live in one panel, a tab apart, and they were built a
     * fortnight apart to match: 36 against 44, a 28 mark against a 36 one,
     * 13px labels against 14, a 13px bold count against a 12px muted one.
     * Nothing about a key row and a regulation row deserves a different
     * size, and switching tabs made the whole panel jump. The regulations
     * side wins every disagreement because its height is the touch floor,
     * and this screen is read on a tablet in the street.
     */
    <div className="relative flex h-11 items-center gap-2.5 px-1.5">
      {/* The bar keeps 4px off the row's edges now that the rows are flush,
        so a column of them still reads as bars and not as one block. */}
      <span
        aria-hidden
        className="absolute inset-y-1 left-0 rounded-[6px]"
        style={{
          width: `calc((100% - ${KEY_COUNT}px) * ${share.toFixed(4)})`,
          backgroundColor: item.color,
          opacity: 0.13,
          borderRight: `2px solid ${item.color}`,
        }}
      />
      {/*
       * The mark is as tall as the line it belongs to.
       *
       * It was 20 against a 26-pixel line, which left it reading as a bullet
       * beside the name rather than as the thing on the map the name is
       * explaining. Four operator marks that differ by a wordmark inside a
       * disc need the pixels: at 20 the Bolt and the Voi discs are two pale
       * circles, and the key stops doing the one job it has.
       */}
      <span className="relative flex size-7 shrink-0 items-center justify-center">
        {item.mark}
      </span>
      <Tooltip>
        <TooltipTrigger
          render={
            <span className="relative min-w-0 flex-1 truncate text-sm">
              {item.label}
            </span>
          }
        />
        {/* The longest reason is wider than the panel, and a key whose rows
          cannot be read is not a key. */}
        <TooltipContent>{item.label}</TooltipContent>
      </Tooltip>
      <span
        className="text-muted-foreground relative shrink-0 text-right text-xs tabular-nums"
        style={{ width: KEY_COUNT - 8 }}
      >
        {item.count.toLocaleString("en")}
      </span>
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
  whole,
  chosen,
  onChoose,
  fit = "desktop",
  className,
}: {
  /**
   * Which layout it stands in.
   *
   * On the desktop a tile is 176px on the map. A tablet has 768px to fit
   * three of them between the key and the zoom stack, so they are 144. On a
   * phone they share the sheet's width, lose their shadow -- they are on a
   * card there, not on the city -- and leave "of N" to the line under them,
   * which says it in full.
   */
  fit?: ControlLayout;
  className?: string;
  label: string;
  value: number;
  /**
   * The same count with the table's filters lifted.
   *
   * The same quantity as `value`, not a different one. It used to be
   * whatever each tile happened to have handy -- the whole fleet on one,
   * the FILTERED fleet on the next, the open case list on the third -- so
   * three tiles side by side read as three ratios and were none of them
   * comparable. Now every tile says the same sentence: this many now, this
   * many if you cleared the filters.
   */
  whole: number;
  chosen: boolean;
  onChoose: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onChoose}
      aria-pressed={chosen}
      className={cn(
        /*
         * `px-4`, not `px-3`, and `h-16`.
         *
         * Two numbers, both borrowed rather than chosen. The 16 is the
         * gutter every floating thing on this map already stands at -- the
         * key panel, the device panel, the stepper, this row -- and it was
         * the one number the INSIDE of these cards did not use: the table's
         * header and first column sit at 16, the key panel sat at 8 and
         * this sat at 12, so three cards on one screen had three different
         * insets and nothing lined up with anything.
         *
         * The 16 is the basemap tile's height in the opposite corner. The
         * tiles were 61 against its 64, which is close enough to look like
         * a mistake and not close enough to look like anything else.
         */
        "bg-card/95 pointer-coarse:min-h-11 flex h-16 flex-col justify-center gap-1.5 rounded-xl border py-2 text-left backdrop-blur transition-colors",
        fit === "phone"
          ? "min-w-0 flex-1 px-2.5"
          : cn("px-4 shadow-lg", fit === "tablet" ? "w-36" : "w-44"),
        chosen
          ? "border-primary-ink ring-primary-ink/30 ring-2"
          : "hover:border-foreground/25",
        className,
      )}
    >
      <span
        className={cn(
          "text-muted-foreground truncate font-medium tracking-wide uppercase",
          fit === "phone" ? "text-[11px]" : "text-xs",
        )}
      >
        {label}
      </span>
      <span className="flex items-baseline gap-1.5">
        <span className="text-primary-ink text-xl leading-none font-semibold tabular-nums">
          {value.toLocaleString("en")}
        </span>
        {/*
         * "of N" only while a filter is actually taking something away.
         * Unfiltered it said "3,212 of 3,212", which is a ratio drawn to
         * tell the reader nothing has been removed -- six characters whose
         * entire content is their own absence. The tile is quiet until
         * there is something to be quiet about.
         */}
        {value === whole || fit === "phone" ? null : (
          <span className="text-muted-foreground text-xs leading-none tabular-nums">
            of {whole.toLocaleString("en")}
          </span>
        )}
      </span>
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* The phone's sheet                                                            */
/* -------------------------------------------------------------------------- */

/** One filter, as every layout is handed it. */
type Facet = {
  label: string;
  icon: React.ElementType;
  /** What it reaches, said only when that is more than its own list. */
  scope?: string;
  options: readonly FacetFilterOption[];
  value: string[];
  onValueChange: (next: string[]) => void;
};

/**
 * A row of the sheet's list: one vehicle or one case, two lines, 64px.
 *
 * A table row on a 375px screen is seven columns in the width of two. So the
 * columns are folded into a row a thumb can hit: what it is on the left,
 * its name over the one line worth reading about it, and its state on the
 * right, where the eye runs down a list to find the one that is different.
 *
 * The whole row is the button. There is no "show on map" beside it because
 * there is nothing else a row could do: opening it opens the vehicle and
 * brings it into the part of the map the sheet leaves showing.
 */
function SheetRow({
  plate,
  lead,
  title,
  sub,
  trail,
  disabled,
  onOpen,
}: {
  plate: string;
  lead: React.ReactNode;
  title: React.ReactNode;
  sub: React.ReactNode;
  trail: React.ReactNode;
  disabled?: boolean;
  onOpen: () => void;
}) {
  return (
    <li className="border-border border-b last:border-b-0">
      <button
        type="button"
        data-plate={plate}
        disabled={disabled}
        onClick={onOpen}
        className="hover:bg-muted/60 focus-visible:ring-ring/50 flex min-h-16 w-full items-center gap-3 px-4 py-2 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-inset disabled:opacity-60"
      >
        <span className="shrink-0">{lead}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{title}</span>
          <span className="text-muted-foreground block truncate text-xs">
            {sub}
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1">{trail}</span>
      </button>
    </li>
  );
}

/**
 * A row with a tick box, the whole of it the target.
 *
 * Drawn as the house checkbox is -- 16px, 4px corners, the brand's ink when
 * it is on, a dash when it is some -- but as part of a 44px button rather
 * than as a 16px control with a label beside it, because on a phone the box
 * is not what anybody aims at.
 */
function TickRow({
  state,
  onToggle,
  children,
}: {
  state: boolean | "mixed";
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <li>
      <button
        type="button"
        role="checkbox"
        aria-checked={state}
        onClick={onToggle}
        className="hover:bg-muted/60 focus-visible:ring-ring/50 flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left text-sm outline-none focus-visible:ring-[3px]"
      >
        <span
          aria-hidden
          className={cn(
            "flex size-4 shrink-0 items-center justify-center rounded-[4px] border [&>svg]:size-3.5",
            state
              ? "bg-primary border-primary text-primary-foreground"
              : "border-input",
          )}
        >
          {state === "mixed" ? <Minus /> : state ? <Check /> : null}
        </span>
        {children}
      </button>
    </li>
  );
}

/**
 * The filters, as a page of the sheet.
 *
 * The desktop's row of menus is six buttons wide, and a menu opened from a
 * sheet is a popover on a popover. Here they are one scrolling page: each
 * filter a heading that says how much of it is ticked, opened one at a time
 * so the page stays short enough to see the next one, with the same
 * "all of them" row at the top of each that the menus have.
 *
 * The button at the foot says what the answer will be before it is pressed
 * -- the list behind is live, so the number is always the real one.
 */
function FacetPage({
  facets,
  total,
  unit,
  active,
  onClear,
  onDone,
}: {
  facets: readonly Facet[];
  total: number;
  unit: string;
  active: number;
  onClear: () => void;
  onDone: () => void;
}) {
  const [open, setOpen] = React.useState<string | null>(
    facets[0]?.label ?? null,
  );
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-11 shrink-0 items-center gap-1 px-2">
        <Button
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label="Back to the list"
          onClick={onDone}
        >
          <ArrowLeft />
        </Button>
        <h3 className="flex-1 text-sm font-semibold">Filters</h3>
        <Button
          variant="ghost"
          className="h-11"
          disabled={active === 0}
          onClick={onClear}
        >
          Clear
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-2">
        {facets.map((facet) => {
          const Icon = facet.icon;
          const all = facet.options.length;
          const on = facet.options.filter((option) =>
            facet.value.includes(option.value),
          ).length;
          const shut = open !== facet.label;
          return (
            <section
              key={facet.label}
              className="border-border border-b last:border-b-0"
            >
              <h4>
                <button
                  type="button"
                  aria-expanded={!shut}
                  onClick={() => setOpen(shut ? facet.label : null)}
                  className="hover:bg-muted/60 focus-visible:ring-ring/50 flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left text-sm font-medium outline-none focus-visible:ring-[3px]"
                >
                  <Icon
                    aria-hidden
                    className="text-muted-foreground size-4 shrink-0"
                  />
                  <span className="flex-1">{facet.label}</span>
                  <span className="text-muted-foreground text-xs font-normal tabular-nums">
                    {on === all ? "All" : `${on} of ${all}`}
                  </span>
                  <ChevronDown
                    aria-hidden
                    className={cn(
                      "text-muted-foreground size-4 shrink-0 transition-transform",
                      !shut && "rotate-180",
                    )}
                  />
                </button>
              </h4>
              {shut ? null : (
                <ul aria-label={facet.label} className="pb-2">
                  <TickRow
                    state={on === all ? true : on === 0 ? false : "mixed"}
                    onToggle={() =>
                      facet.onValueChange(
                        on === all
                          ? []
                          : facet.options.map((option) => option.value),
                      )
                    }
                  >
                    <span className="flex-1 font-medium">All</span>
                  </TickRow>
                  {facet.options.map((option) => {
                    const ticked = facet.value.includes(option.value);
                    return (
                      <TickRow
                        key={option.value}
                        state={ticked}
                        onToggle={() =>
                          facet.onValueChange(
                            ticked
                              ? facet.value.filter(
                                  (value) => value !== option.value,
                                )
                              : [...facet.value, option.value],
                          )
                        }
                      >
                        {option.mark}
                        <span className="min-w-0 flex-1 truncate">
                          {option.label}
                        </span>
                        {option.count === undefined ? null : (
                          <span className="text-muted-foreground text-xs tabular-nums">
                            {option.count.toLocaleString("en")}
                          </span>
                        )}
                      </TickRow>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>
      <div className="border-border shrink-0 border-t p-3">
        <Button className="h-11 w-full" onClick={onDone}>
          Show {total.toLocaleString("en")} {unit}
          {total === 1 ? "" : "s"}
        </Button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* The screen                                                                   */
/* -------------------------------------------------------------------------- */

function ControlScreen({
  className,
  navSlot,
  layout,
  coarse,
}: {
  className?: string;
  navSlot?: React.ReactNode;
  layout: ControlLayout;
  coarse: boolean;
}) {
  const phone = layout === "phone";
  const tablet = layout === "tablet";
  /*
   * Whether the controls are sized for a finger.
   *
   * The width chooses the ARRANGEMENT and the pointer chooses the SIZES,
   * and they are two questions. A window dragged to 800px on a laptop is
   * still worked with a mouse: given the tablet's 44px it drew a 52px tab
   * strip beside filters the DS had left at 32, since the DS sizes by
   * `pointer-coarse` and was never asked. So a tablet's arrangement gets a
   * finger's sizes only under a finger.
   *
   * The phone is the exception, and stays one: its sheet, its rows and its
   * buttons are drawn at 44px because that is the layout, not an
   * adjustment to it.
   */
  const touch = phone || (tablet && coarse);
  const panelWidth = tablet ? PANEL_WIDTH_TABLET : PANEL_WIDTH;
  /* Where both side panels begin: under the rail's head, at the gutter. */
  const panelTop = GUTTER + (touch ? RAIL_HEAD_TOUCH : RAIL_HEAD) + GUTTER;

  /*
   * The phone's sheet.
   *
   * It opens at half: enough list to see that it is a list, enough map to
   * see that it is a map. `sheet` is what the sheet is showing when no
   * vehicle is open in it, and `finding` is whether its search field is out.
   */
  const [snap, setSnap] = React.useState<TraySnap>("half");
  const [sheet, setSheet] = React.useState<"list" | "filters">("list");
  const [finding, setFinding] = React.useState(false);
  const [keyOpen, setKeyOpen] = React.useState(false);
  const keyPanel = React.useId();

  /*
   * Whether a tablet's table has room for its last column.
   *
   * The window chooses the layout; the block's own width chooses this, and
   * the two are not the same number. A tablet held upright is 768 to 834px
   * and the application's rail takes 64 of it, so the table this layout
   * draws is anywhere from 670 to 800px wide -- and a status badge is 168px
   * at either end of that. Below 740 something has to go, and it is the
   * column the card repeats.
   */
  const [wide, setWide] = React.useState(true);
  React.useEffect(() => {
    const box = root.current;
    if (!box || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(() => setWide(box.clientWidth >= 740));
    watch.observe(box);
    return () => watch.disconnect();
  }, []);

  /* The workspace's own box. What it may fill is this, not the window: on
     the docs page it is a 760px frame with a page around it. */
  const root = React.useRef<HTMLDivElement>(null);
  const [map, setMap] = React.useState<MapLibreMap | null>(null);
  const [epoch, setEpoch] = React.useState(0);

  /*
   * Reading a token needs a stylesheet, and the server has none: it renders
   * the fallbacks. The client's first pass is a hydration pass and has to
   * draw the same thing, or React finds two trees and keeps neither -- which
   * is what it was doing here, because `--destructive` is #dc2626 in the dark
   * theme and the fallback is the light theme's #b91c1c. So the real values
   * wait one commit, and this flips once the document is there to read.
   */
  const [tokensReadable, setTokensReadable] = React.useState(false);
  React.useEffect(() => setTokensReadable(true), []);
  const [basemap, setBasemap] = React.useState<BasemapId>(DEFAULT_BASEMAP_ID);

  const [metric, setMetric] = React.useState<Metric>("fleet");
  const [query, setQuery] = React.useState("");

  /** The column filters, empty meaning every value, as the DS has it. */
  /*
   * Seeded with every value, because a column head's `value` is exactly what
   * that column shows -- an empty list is a column showing nothing, which is
   * what "Hide all" writes. The seeds are the vocabularies themselves,
   * not the values present in the rows: the options a head offers are counted
   * from the fleet the other filters have left, so a list seeded from those
   * would read as narrowed the moment anything else was.
   */
  const [providers, setProviders] = React.useState<string[]>(() =>
    Object.keys(PROVIDER_STYLES),
  );
  const [types, setTypes] = React.useState<string[]>(() =>
    Object.keys(TYPE_ICON),
  );
  const [statuses, setStatuses] = React.useState<string[]>(() => [...STATUSES]);
  const [events, setEvents] = React.useState<string[]>(() => [...EVENTS]);
  const [bands, setBands] = React.useState<string[]>(() =>
    BATTERY_BANDS.map((band) => band.value),
  );
  const [sort, setSort] = React.useState<{
    column:
      | "plate"
      | "provider"
      | "type"
      | "regulation"
      | "event"
      | "status"
      | "battery"
      | "since"
      | "reported";
    direction: SortDirection;
  }>({ column: "since", direction: "asc" });

  /* Every type on is the unfiltered state, and what the panel's own control
     reads from: `every` rather than a length, so a type added to the seed
     list cannot leave it saying "Hide all" over a layer that is off. */
  const [showRules, setShowRules] = React.useState<RegulationType[]>([
    ...REGULATION_TYPES,
  ]);
  const allRulesOn = REGULATION_TYPES.every((kind) => showRules.includes(kind));
  const noRulesOn = showRules.length === 0;

  /* Which half of the panel is showing. Not derived from the metric: a tab
     that snapped back to the key every time a card was pressed would undo
     the reader's choice from the other side of the screen. */
  const [panelTab, setPanelTab] = React.useState("key");

  const [picked, setPicked] = React.useState<Device | null>(null);
  /* Which face of the picked vehicle's card is up. */
  const [face, setFace] = React.useState<Face>(CARD);
  /*
   * The cases, as state.
   *
   * They were a constant while nothing on the screen could raise or close
   * one. Now the card can do both, and a report that is sent has to turn up
   * everywhere a case is counted -- the tile, the table, the map's Reported
   * layer, the search -- or the form is a form that does nothing.
   */
  const [book, setBook] = React.useState<readonly Report[]>(REPORTS);
  /*
   * The case on a vehicle. A vehicle can now carry more than one -- a closed
   * one and the one raised after it -- so the lookup has an opinion: the open
   * case wins, and failing that the latest.
   */
  const caseByPlate = React.useMemo(() => {
    const byPlate: Record<string, Report> = {};
    for (const report of book) {
      const had = byPlate[report.plate];
      if (
        !had ||
        report.status === "Open report" ||
        (had.status !== "Open report" && report.since < had.since)
      )
        byPlate[report.plate] = report;
    }
    return byPlate;
  }, [book]);
  const reportFor = React.useCallback(
    (device: Device): Report | null => caseByPlate[device.plate] ?? null,
    [caseByPlate],
  );
  /* The two pieces of chrome whose height nothing can predict: the key grows
     a row per category, and the table is on the end of a drag handle. `flyTo`
     measures them so a vehicle never lands behind either. */
  const keyColumn = React.useRef<HTMLDivElement | null>(null);
  const tiles = React.useRef<HTMLDivElement | null>(null);
  /*
   * The vehicle under the pointer, which is a different question from the
   * vehicle somebody chose.
   *
   * Hover is the quick look and a click is the one you keep: on a tablet,
   * where this is read in the street, there is no hover at all and the click
   * is the only way in. So the card answers to either, and hover wins while
   * it lasts.
   */
  const [hovered, setHovered] = React.useState<Device | null>(null);
  /** The mark under the pointer this frame, with no delay in front of it. */
  const [lit, setLit] = React.useState<Device | null>(null);
  /* Bumped while a card is open so it re-anchors as the map moves under it.
     Nothing reads the number; it exists to make the projection run again. */
  const [anchorTick, setAnchorTick] = React.useState(0);
  const dropHover = React.useRef(0);

  /**
   * The colours the reader has changed, over the defaults.
   *
   * Keyed by the category value itself -- "Bolt", "Low battery", "Abandoned"
   * -- which is the same word the map layer carries, so a colour picked in
   * the key is the colour the dots are drawn in with nothing in between. The
   * three dimensions share one map because their values cannot collide.
   */
  /** How the case list is narrowed, when the Reported tile is the one on. */
  const [caseStatuses, setCaseStatuses] = React.useState<string[]>(() => [
    ...REPORT_STATUSES,
  ]);
  /** Which regulations the infringement list is narrowed to. */
  const [zones, setZones] = React.useState<string[]>(() =>
    REGULATION_SEEDS.map((seed) => seed.name),
  );
  const [reasons, setReasons] = React.useState<string[]>(() => [
    ...REPORT_REASONS,
  ]);
  const [origins, setOrigins] = React.useState<string[]>(() => [
    ...REPORT_ORIGINS,
  ]);
  /* A case that is still open has no outcome, and "still open" is the answer
     a reader most often wants this column narrowed to -- so it is a value in
     the list rather than a row the filter cannot reach. */
  const [outcomes, setOutcomes] = React.useState<string[]>(() => [
    OPEN_CASE,
    ...REPORT_OUTCOMES,
  ]);
  const [caseSort, setCaseSort] = React.useState<{
    column:
      | "id"
      | "status"
      | "reason"
      | "provider"
      | "plate"
      | "origin"
      | "since"
      | "closed"
      | "outcome";
    direction: SortDirection;
  }>({ column: "since", direction: "asc" });

  /* ---------------------------------------------------------------------- */
  /* What the screen is showing                                              */
  /* ---------------------------------------------------------------------- */

  /*
   * The fleet the filters have left, with one filter liftable.
   *
   * Every number on this screen is drawn through here, so that the three
   * headline tiles, the key beside them, the facets in the column heads and
   * the table all count the same fleet. A tile that went on saying 3,212
   * while the table under it showed 180 would be the screen's one unarguable
   * lie.
   *
   * `except` lifts one filter for the control that owns it: a facet counts
   * what each of its own values WOULD give, not what it gives now, or every
   * row in the Operator menu reads 0 the moment you pick one operator.
   */
  const sift = React.useCallback(
    (
      except?:
        "providers" | "types" | "statuses" | "events" | "bands" | "query",
    ) => {
      const needle = query.trim().toUpperCase();
      return DEVICES.filter((device) => {
        if (except !== "providers" && !providers.includes(device.provider))
          return false;
        if (except !== "types" && !types.includes(device.type)) return false;
        if (except !== "statuses" && !statuses.includes(device.status))
          return false;
        if (except !== "events" && !events.includes(device.event)) return false;
        if (except !== "bands" && !bands.includes(bandOf(batteryOf(device))))
          return false;
        if (
          except !== "query" &&
          needle &&
          !deviceHaystack(device, reportFor(device)?.reason ?? "").includes(
            needle,
          )
        )
          return false;
        return true;
      });
    },
    [providers, types, statuses, events, bands, query, reportFor],
  );

  /** The fleet under the filters, before a layer narrows it any further. */
  const base = React.useMemo(() => sift(), [sift]);

  const rows = React.useMemo(() => {
    const kept = base.filter((device) => {
      if (metric === "infringements") {
        const zone = breachOf(device);
        if (zone === null) return false;
        if (!zones.includes(zone)) return false;
      }
      if (metric === "reports") {
        const report = reportFor(device);
        if (report === null) return false;
        if (!reasons.includes(report.reason)) return false;
      }
      return true;
    });
    const way = sort.direction === "asc" ? 1 : -1;
    /*
     * Every column that has an order now carries it. The identifiers and the
     * regulation names compare as words; the vocabularies compare by their own
     * rank, so Current status reads down the key rather than down the
     * alphabet; battery compares as a number, because 9% below 10% is the
     * whole point of sorting it.
     */
    const compare = (a: Device, b: Device) => {
      switch (sort.column) {
        case "plate":
          return a.plate.localeCompare(b.plate);
        case "provider":
          return a.provider.localeCompare(b.provider);
        case "type":
          return a.type.localeCompare(b.type);
        case "regulation":
          return (breachOf(a) ?? "").localeCompare(breachOf(b) ?? "");
        case "event":
          return rankIn(EVENTS, a.event) - rankIn(EVENTS, b.event);
        case "status":
          return rankIn(STATUSES, a.status) - rankIn(STATUSES, b.status);
        case "battery":
          return batteryOf(a) - batteryOf(b);
        case "reported":
          return (
            rankIn(REPORT_REASONS, reportFor(a)?.reason ?? null) -
            rankIn(REPORT_REASONS, reportFor(b)?.reason ?? null)
          );
        default:
          return a.since - b.since;
      }
    };
    return [...kept].sort((a, b) => compare(a, b) * way);
  }, [base, metric, zones, reasons, sort, reportFor]);

  /*
   * The cases, narrowed by the same search box as the devices.
   *
   * A plate typed into the search finds the device AND its case, because a
   * reader typing a plate is asking about one vehicle and should not have to
   * know which of the two lists they are looking at to be answered.
   */
  /** The cases whose vehicle is still in the fleet the filters have left. */
  const openCases = React.useMemo(() => {
    const kept = new Set(base.map((device) => device.plate));
    return book.filter(
      (report) => kept.has(report.plate) && reasons.includes(report.reason),
    );
  }, [base, reasons, book]);

  /*
   * The case list's own filters, with one liftable -- the same bargain the
   * fleet's `sift` strikes, for the same reason: a facet has to count what
   * each of its values WOULD give, or every row in the Origin menu reads 0
   * the moment an origin is picked.
   */
  const siftCases = React.useCallback(
    (except?: "caseStatuses" | "origins" | "outcomes" | "query") => {
      const needle = query.trim().toUpperCase();
      return openCases.filter((report) => {
        if (
          except !== "query" &&
          needle &&
          !caseHaystack(report).includes(needle)
        )
          return false;
        if (except !== "caseStatuses" && !caseStatuses.includes(report.status))
          return false;
        if (except !== "origins" && !origins.includes(report.origin))
          return false;
        if (
          except !== "outcomes" &&
          !outcomes.includes(report.outcome ?? OPEN_CASE)
        )
          return false;
        return true;
      });
    },
    [openCases, caseStatuses, origins, outcomes, query],
  );

  const cases = React.useMemo(() => {
    const way = caseSort.direction === "asc" ? 1 : -1;
    /* A case that has not closed has no date to compare, so it ranks last
       whichever way the column is read -- it is not "a long time ago", it is
       nothing, and sorting it as a zero would park every open case at the
       top of an ascending list. */
    const closedRank = (report: Report) => report.closed ?? Infinity;
    const compare = (a: Report, b: Report) => {
      switch (caseSort.column) {
        case "id":
          return a.id.localeCompare(b.id);
        case "status":
          return (
            rankIn(REPORT_STATUSES, a.status) -
            rankIn(REPORT_STATUSES, b.status)
          );
        case "reason":
          return (
            rankIn(REPORT_REASONS, a.reason) - rankIn(REPORT_REASONS, b.reason)
          );
        case "provider":
          return a.provider.localeCompare(b.provider);
        case "plate":
          return a.plate.localeCompare(b.plate);
        case "origin":
          return (
            rankIn(REPORT_ORIGINS, a.origin) - rankIn(REPORT_ORIGINS, b.origin)
          );
        case "closed":
          return closedRank(a) - closedRank(b);
        case "outcome":
          return (
            rankIn(REPORT_OUTCOMES, a.outcome) -
            rankIn(REPORT_OUTCOMES, b.outcome)
          );
        default:
          return a.since - b.since;
      }
    };
    return [...siftCases()].sort((a, b) => compare(a, b) * way);
  }, [siftCases, caseSort]);

  /* The split under the Reported tile, and the counts in its Status facet:
     every case the filters have left, by state, with the state filter itself
     lifted so the bar still has three parts to show. */
  const caseCounts = React.useMemo(() => tallyReports(openCases), [openCases]);

  const breachers = React.useMemo(
    () =>
      base.filter((device) => {
        const zone = breachOf(device);
        if (zone === null) return false;
        return zones.includes(zone);
      }),
    [base, zones],
  );
  const breaching = breachers.length;

  /**
   * The same three counts, with the table's filters lifted.
   *
   * Each tile's second number used to be whatever was lying around when it
   * was written: the whole fleet under Fleet size, the FILTERED fleet under
   * Infringements, the open case list under Reported. Three tiles, three
   * denominators, so "527 of 3,212" and "0 of 527" sat an inch apart
   * measuring different things and invited exactly the comparison they
   * could not survive.
   *
   * One rule instead: the top number is what the map is drawing, the
   * bottom is what it would draw with the filter bar cleared. Same
   * quantity, same metric, two states of the same question -- which is
   * also why the pair can disappear when the two agree.
   *
   * The LAYER's own choices stay applied to both halves. Which zones and
   * which reasons are ticked is the reader saying what this metric means,
   * not how much of it they are looking at; lifting those would make the
   * denominator answer a question nobody asked.
   */
  const unfiltered = React.useMemo(() => {
    const plates = new Set(DEVICES.map((device) => device.plate));
    const breachingAll = DEVICES.filter((device) => {
      const zone = breachOf(device);
      return zone !== null && zones.includes(zone);
    }).length;
    const cases = tallyReports(
      book.filter(
        (report) => plates.has(report.plate) && reasons.includes(report.reason),
      ),
    );
    return {
      fleet: DEVICES.length,
      infringements: breachingAll,
      reports: cases["Open report"],
    };
  }, [zones, reasons, book]);

  /*
   * Every category's look.
   *
   * A breaching dot is keyed by the status itself rather than the bucket it
   * rolls up into, even though all eight start in only three tones: the key
   * lists eight rows, and a row whose swatch moved nothing when you changed
   * it would be a control that lies. One row, one category, one colour.
   */
  const styles: Record<string, CategoryStyle> = React.useMemo(() => {
    const triad = Object.fromEntries(
      STATUSES.map((key) => {
        const bucket = STATUS_BUCKET[key];
        const color =
          (tokensReadable ? resolveCssColor(BUCKET_VAR[bucket]) : null) ??
          BUCKET_FALLBACK[bucket];
        return [
          key,
          {
            color,
            /* `transparent`, so the disc stays the bucket's colour and the
               glyph sits inside it at 64% -- the status is still read as
               one of three tones at a glance, and as one of eight up
               close. A `solid` mark would cover the colour it needs. */
            logo: statusMarkUrl(key, color),
            logoKind: "transparent" as const,
          } as CategoryStyle,
        ];
      }),
    );
    /*
     * Reasons, drawn the way statuses and operators already are.
     *
     * This was a bare colour, so the Reported layer put six coloured dots
     * on the map while its own key three inches away showed six GLYPHS --
     * the one layer of the three where the mark on the map and the mark in
     * the legend were different drawings. The legend's icon comes from
     * `REASON_LOOK`; so does this one now, so there is one drawing per
     * reason and the key explains what is actually out there.
     */
    const reasons = Object.fromEntries(
      REPORT_REASONS.map((key) => {
        const color = REASON_COLOR[key] ?? "#dc7702";
        return [
          key,
          {
            color,
            /* `transparent`, as the statuses are: the disc keeps the
               reason's colour and the glyph sits inside it. A `solid` mark
               would cover the colour the legend is keyed on. */
            logo: markUrl(REASON_LOOK[key]?.icon, color),
            logoKind: "transparent" as const,
          } as CategoryStyle,
        ];
      }),
    );
    return { ...triad, ...reasons, ...PROVIDER_STYLES };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [epoch, tokensReadable]);

  /**
   * The column headings, told when they are covering something.
   *
   * They were sticky already, with the hairline every other row has, which
   * at rest is right and under a scroll is not: the heading slid up against
   * moving rows wearing the same 1px line as the rows themselves, so the
   * one row that is NOT moving looked like one that is. A shadow says it is
   * in front; a border only says there is a row below.
   *
   * It arrives on the first pixel of scroll and goes again at the top, so
   * a table that fits on screen never grows a shadow it has no reason for.
   *
   * Found in the DOM rather than held by a ref: the container is the DS
   * table's own wrapper, two components down, and the two tables swap as
   * the metric changes -- which is exactly what the dependency is for.
   */
  React.useEffect(() => {
    const boxes = [
      ...document.querySelectorAll<HTMLElement>("[data-slot=table-container]"),
    ];
    const offs = boxes.map((box) => {
      const mark = () => {
        box.dataset.scrolled = box.scrollTop > 0 ? "true" : "false";
      };
      mark();
      box.addEventListener("scroll", mark, { passive: true });
      return () => box.removeEventListener("scroll", mark);
    });
    return () => offs.forEach((off) => off());
  }, [metric]);

  /** One category's look. */
  const styleOf = React.useCallback(
    (value: string): CategoryStyle =>
      styles[value] ?? { color: "var(--muted-foreground)" },
    [styles],
  );

  /**
   * The map's key, following the card.
   *
   * These are the three expressions the tiles used to draw their split bars
   * with, moved rather than copied. The tile and the key were telling one
   * number twice a few hundred pixels apart -- the tile had the shape and no
   * names, the key had names and no shape -- so the bar came off the tile
   * and the names came to the bar.
   *
   * Three dimensions, one shape of row, and each keeps the reasoning its bar
   * had. Operators are the artwork, because the badge on the map IS the
   * artwork. Statuses are the status, not the bucket it rolls into: the key
   * lists eight rows, and a row whose mark said nothing of its own would be
   * a row that lies. Reasons are the reason, because reason is what the
   * Reported layer paints -- a case's state is all over the table below and
   * was never a colour up here.
   *
   * Only what is drawn. A legend explains the marks on the map, so a value
   * at zero has no line: there is no mark out there for it to explain, and
   * five empty rows would push the four that matter off the panel. Sorted by
   * count, which is what makes the column of bars a ranking.
   */
  const legend: LegendItem[] = React.useMemo(() => {
    const all: LegendItem[] =
      metric === "fleet"
        ? Object.keys(PROVIDER_STYLES).map((name) => {
            const style = styleOf(name);
            return {
              key: name,
              label: name,
              count: base.filter((device) => device.provider === name).length,
              color: style.color,
              mark: (
                <OperatorBadge
                  color={style.color}
                  logo={style.logo}
                  logoKind={style.logoKind}
                  size={28}
                />
              ),
            };
          })
        : metric === "infringements"
          ? /*
             * The same badge the operators get, and the same drawing the
             * map makes.
             *
             * These were bare lucide strokes in the category's colour while
             * the fleet tab beside them showed filled discs -- so one key
             * had two kinds of mark, and neither of the two matched the map
             * once the marks there became discs with a glyph inside. The
             * style record already holds that glyph; the map reads it and
             * so does this.
             */
            STATUSES.map((status) => {
              const style = styleOf(status);
              return {
                key: status,
                label: status,
                count: breachers.filter((device) => device.status === status)
                  .length,
                color: style.color,
                mark: (
                  <OperatorBadge
                    color={style.color}
                    logo={style.logo}
                    logoKind={style.logoKind}
                    size={28}
                  />
                ),
              };
            })
          : REPORT_REASONS.map((reason) => {
              const style = styleOf(reason);
              return {
                key: reason,
                label: reason,
                count: openCases.filter(
                  (report) =>
                    report.status === "Open report" && report.reason === reason,
                ).length,
                color: style.color,
                mark: (
                  <OperatorBadge
                    color={style.color}
                    logo={style.logo}
                    logoKind={style.logoKind}
                    size={28}
                  />
                ),
              };
            });
    return all
      .filter((item) => item.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [metric, base, breachers, openCases, styleOf]);

  /** What every bar is drawn against: the longest row is full. */
  const mostOnMap = legend[0]?.count ?? 1;

  /** The vehicle behind a case, which the case only knows by plate. */
  const deviceByPlate = React.useMemo(() => {
    const out: Record<string, Device> = {};
    for (const device of DEVICES) out[device.plate] = device;
    return out;
  }, []);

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
  const categoryOf = React.useCallback(
    (device: Device) =>
      metric === "fleet"
        ? device.provider
        : metric === "infringements"
          ? device.status
          : (reportFor(device)?.reason ?? "Fallen over"),
    [metric, reportFor],
  );

  const points: CategoryPoint[] = React.useMemo(
    () =>
      rows.map((device) => ({
        position: device.position,
        category: categoryOf(device),
      })),
    [rows, categoryOf],
  );

  /**
   * The halo round the vehicle a row was clicked for.
   *
   * A value handed to the painter rather than a layer of its own: there is
   * one canvas now, and the ring is drawn under the badges on the same pass
   * -- which also means it can never lag a frame behind the mark it is
   * meant to be around.
   */
  const ring = React.useMemo(
    () =>
      picked
        ? {
            position: picked.position,
            color: resolveCssColor("--primary-ink") ?? "#0f766e",
          }
        : null,
    [picked, epoch],
  );

  /**
   * The ring round a mark: the page's own paper, whichever theme is on.
   *
   * It was white, carried over from MapLibre, and white is right for exactly
   * one of the two themes. The ring's job is not to lift a badge off the
   * basemap -- the disc's colour does that -- it is to keep two badges that
   * overlap from reading as one blob, which is a gap, and a gap should be
   * the colour of what is behind everything. In light that is still white,
   * so the light map is unchanged; in dark it stops four thousand white
   * hairlines from being the brightest thing on a dark map.
   */
  const ringColor = React.useMemo(
    () => resolveCssColor("--background") ?? "#ffffff",
    [epoch],
  );

  /**
   * The mark the pointer is actually over, which is not the one the tip is
   * about.
   *
   * The tip waits -- it is a sentence, and a sentence that appears under
   * every mark on the way across the city is noise. Growing is not a
   * sentence: it is the answer to "am I on it", and an answer that arrives
   * a quarter second late is a worse answer than none. So this is set the
   * frame the hit test finds it, and `hovered` keeps its delay.
   */
  const lift = React.useMemo(
    () => (lit ? { position: lit.position, category: categoryOf(lit) } : null),
    [lit, categoryOf],
  );

  const badges = useMapBadges({
    map,
    points,
    styles,
    ringColor,
    markWidth,
    ring,
    lift,
  });

  /** The zones, as the map layer wants them. */
  const zoneShapes = React.useMemo(
    () =>
      REGULATION_SEEDS.map((seed) => ({
        name: seed.name,
        kind: seed.type as string,
        /* The rule type's own colour, from the DS's table of them -- the
           same five the regulations screen and its icons use. */
        color: ruleTypeColor(RULE_TYPE_KEY[seed.type] ?? "no_parking"),
        ring: ringOf(seed.geometry),
      })),
    [],
  );

  /* The basemap is `MapCanvas`'s business now: it is handed the id and
     swaps the style itself. `epoch` is how the zones hear that it has. */
  useMapZones({ map, epoch, zones: zoneShapes, shown: showRules });

  /**
   * Pick a vehicle and go to it.
   *
   * One move, not two: a row in the table and a dot on the map are the same
   * vehicle, so choosing it in one place has to answer in the other. The map
   * only ever zooms IN -- `max` keeps a close view close, because a city-wide
   * snap back would lose the street the vehicle is on, which is the thing
   * being looked at.
   */
  const flyTo = (device: Device, to: Face = CARD) => {
    setPicked(device);
    setFace(to);
    /* On a phone the vehicle opens in the sheet, and the sheet has to be at
       the one height that shows both it and the street it is standing in.
       A case is for reading, so it gets the tall one. */
    if (phone) {
      setSnap(to.is === "card" ? "half" : "full");
      setSheet("list");
      setKeyOpen(false);
    }
    if (!map) return;

    /*
     * Where the vehicle should land, which is not the middle of the map.
     *
     * The map runs the full window and four things stand on it: the key at
     * the top left, the table along the bottom, the headline tiles just
     * above the table, and the panel this very click opens at the right.
     * The centre of the map is under some of them at every window size, so
     * centring a vehicle is how you lose it -- and losing it is what the
     * old offset did, pushing it half a table BELOW the middle rather than
     * above it, which landed it within a few pixels of the divider. The
     * flight ran every time; the vehicle arrived where nobody could see it,
     * which from the reader's chair is the same as nothing happening.
     *
     * So: find the rectangle no chrome covers, and put the vehicle in the
     * middle of that. The two panels are measured rather than written down,
     * because the key grows a row for every category on the map and the
     * table's own height is on the end of a drag handle.
     */
    const box = map.getContainer();
    const width = box.clientWidth;
    const height = box.clientHeight;
    const beside = {
      left: GUTTER * 2 + (keyColumn.current?.offsetWidth ?? 0),
      right: width - panelWidth - GUTTER * 2,
    };
    const between = tablet && beside.right - beside.left >= 48;
    const clear = phone
      ? {
          /* One thing stands on a phone's map: the sheet, over its lower
             half. The clear part is everything above it and under the
             title. */
          left: GUTTER,
          right: width - GUTTER,
          top: GUTTER * 2 + RAIL_HEAD_TOUCH,
          bottom: height * (1 - TRAY_SNAPS.half) - GUTTER,
        }
      : between
        ? {
            /* On a tablet the key and the card stand at either side of one
               narrow map, and what is left under the key is a sliver above
               the tiles. The clear part is the strip between the two, from
               the search down to the tiles. */
            left: beside.left,
            right: beside.right,
            top: panelTop,
            bottom:
              height -
              (pane + DIVIDER) -
              GUTTER -
              (tiles.current?.offsetHeight ?? 0),
          }
        : {
            left: GUTTER,
            /* Capped, so a panel that is most of a narrow window cannot shove the
         vehicle off the left edge instead of out from under itself. */
            right: width - Math.min(panelWidth + GUTTER * 2, width / 2),
            top: GUTTER * 2 + (keyColumn.current?.offsetHeight ?? 0),
            bottom:
              height -
              (pane + DIVIDER) -
              GUTTER -
              (tiles.current?.offsetHeight ?? 0),
          };
    const open = phone
      ? height * (1 - TRAY_SNAPS.half)
      : height - pane - DIVIDER;
    /* A window too short for a clear band gets the next best thing: the
       middle of whatever the table is not over. */
    const x = (clear.left + clear.right) / 2;
    const y =
      clear.bottom > clear.top ? (clear.top + clear.bottom) / 2 : open / 2;
    /*
     * One camera move, with the landing spot as its `offset`.
     *
     * The offset is where the target sits relative to the middle of the map
     * when the move ends, so the vehicle arrives in the clear rectangle in a
     * single flight. The zoom only ever goes IN: `max` keeps a close view
     * close.
     */
    map.easeTo({
      center: device.position,
      zoom: Math.max(16, map.getZoom()),
      offset: [x - width / 2, y - height / 2],
      duration: 700,
    });
  };

  /* ---------------------------------------------------------------------- */
  /* The search                                                               */
  /* ---------------------------------------------------------------------- */

  /**
   * What one search box over a table is actually being asked.
   *
   * Two questions, not one. "Find me this" -- a plate somebody read out on
   * the phone, which is a single row out of three thousand. And "show me
   * these" -- Voi, or Low battery, or No parking, which is not a row at all
   * but a column narrowed to one of its values. A box that only does the
   * first makes the reader learn where each filter lives; a box that only
   * does the second cannot find a plate. Typing "ry" should offer both, and
   * say which is which.
   *
   * So the answers come back grouped BY COLUMN, with the column's own name
   * over each group: Vehicle goes to a row, every other group sets that
   * column's filter and empties the box. The counts are what the filter
   * would leave, worked out with every other filter still on and the typed
   * text taken off -- otherwise the number shown is the number of rows that
   * happen to contain the letters typed so far, which is not what picking it
   * does.
   *
   * Free text is kept as the last line rather than as the behaviour: it is
   * the right answer for a fragment that is not a plate and not a value --
   * half a street name, part of a case number -- and the wrong default for
   * everything above it.
   */
  const unqueried = React.useMemo(() => sift("query"), [sift]);
  const unqueriedCases = React.useMemo(() => siftCases("query"), [siftCases]);

  const [searchOpen, setSearchOpen] = React.useState(false);
  const [searchAt, setSearchAt] = React.useState(0);
  const searchBox = React.useRef<HTMLInputElement | null>(null);
  const searchList = React.useId();
  /* Worked out after mount: the key is different on a Mac and a server that
     renders "Ctrl" into HTML the Mac then rewrites is a hydration mismatch. */
  const [apple, setApple] = React.useState(false);
  React.useEffect(() => {
    setApple(/mac|iphone|ipad/i.test(navigator.userAgent));
  }, []);

  const hits = React.useMemo((): Hit[] => {
    const needle = query.trim().toUpperCase();
    if (!needle) return [];
    const out: Hit[] = [];

    /* Plates first, and only plates: a vehicle is the one answer here that
       is a thing rather than a view of the table. */
    for (const device of unqueried) {
      if (!device.plate.toUpperCase().includes(needle)) continue;
      out.push({
        kind: "row",
        group: "Vehicle",
        key: `row:${device.plate}`,
        label: device.plate,
        note: `${device.provider} \u00b7 ${device.type}`,
        device,
      });
      if (out.length >= 5) break;
    }

    const facets: {
      group: string;
      values: readonly string[];
      labelOf?: (value: string) => string;
      countOf: (value: string) => number;
      apply: (value: string) => void;
    }[] = [
      {
        group: "Operator",
        values: Object.keys(PROVIDER_STYLES),
        countOf: (v) => unqueried.filter((d) => d.provider === v).length,
        apply: (v) => setProviders([v]),
      },
      {
        group: "Vehicle type",
        values: Object.keys(TYPE_ICON),
        countOf: (v) => unqueried.filter((d) => d.type === v).length,
        apply: (v) => setTypes([v]),
      },
      {
        group: "Current status",
        values: STATUSES,
        countOf: (v) => unqueried.filter((d) => d.status === v).length,
        apply: (v) => setStatuses([v]),
      },
      {
        group: "Last event",
        values: EVENTS,
        labelOf: eventLabel,
        countOf: (v) => unqueried.filter((d) => d.event === v).length,
        apply: (v) => setEvents([v]),
      },
      {
        group: "Battery",
        values: BATTERY_BANDS.map((band) => band.value),
        labelOf: (v) =>
          BATTERY_BANDS.find((band) => band.value === v)?.label ?? v,
        countOf: (v) =>
          unqueried.filter((d) => bandOf(batteryOf(d)) === v).length,
        apply: (v) => setBands([v]),
      },
    ];
    if (metric === "infringements") {
      facets.push({
        group: "Regulation",
        values: REGULATION_SEEDS.map((seed) => seed.name),
        countOf: (v) => unqueried.filter((d) => breachOf(d) === v).length,
        apply: (v) => setZones([v]),
      });
    }
    if (metric === "reports") {
      facets.push(
        {
          group: "Reason",
          values: REPORT_REASONS,
          countOf: (v) => unqueriedCases.filter((r) => r.reason === v).length,
          apply: (v) => setReasons([v]),
        },
        {
          group: "Origin",
          values: REPORT_ORIGINS,
          countOf: (v) => unqueriedCases.filter((r) => r.origin === v).length,
          apply: (v) => setOrigins([v]),
        },
        {
          group: "Report status",
          values: REPORT_STATUSES,
          countOf: (v) => unqueriedCases.filter((r) => r.status === v).length,
          apply: (v) => setCaseStatuses([v]),
        },
        {
          group: "Outcome",
          values: CASE_OUTCOMES,
          countOf: (v) =>
            unqueriedCases.filter((r) => (r.outcome ?? OPEN_CASE) === v).length,
          apply: (v) => setOutcomes([v]),
        },
      );
    }

    for (const facet of facets) {
      for (const value of facet.values) {
        const label = facet.labelOf ? facet.labelOf(value) : value;
        if (!label.toUpperCase().includes(needle)) continue;
        const count = facet.countOf(value);
        /* A value nothing is left of narrows the table to nothing, which is
           a worse answer than not offering it. */
        if (count === 0) continue;
        out.push({
          kind: "facet",
          group: facet.group,
          key: `${facet.group}:${value}`,
          label,
          count,
          apply: () => facet.apply(value),
        });
        if (out.length >= 24) return out;
      }
    }
    return out;
  }, [query, unqueried, unqueriedCases, metric]);

  /* The free-text line is always last and always there, so the list never
     comes back empty and the reader always has somewhere to press Enter. */
  const anyHits = hits.length + 1;
  const suggesting = searchOpen && query.trim().length > 0;

  const takeHit = (at: number) => {
    const hit = hits[at];
    setSearchOpen(false);
    if (!hit) {
      /* The free-text line: leave the query where it is, which IS the act. */
      searchBox.current?.blur();
      return;
    }
    if (hit.kind === "row") {
      setQuery("");
      flyTo(hit.device);
    } else {
      hit.apply();
      setQuery("");
    }
    searchBox.current?.blur();
  };

  /* The shortcut. Cmd-K from anywhere, and a bare slash when the reader is
     not already typing into something. */
  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        !!target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      const shortcut =
        (event.key === "k" && (event.metaKey || event.ctrlKey)) ||
        (event.key === "/" && !typing && !event.metaKey && !event.ctrlKey);
      if (!shortcut) return;
      event.preventDefault();
      searchBox.current?.focus();
      searchBox.current?.select();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /*
   * What a tap on a mark does on a phone, besides open it.
   *
   * No flight, as on the desktop -- the mark is under the thumb. But the
   * sheet is about to stand on the lower half of the map with the vehicle's
   * card in it, and a mark tapped down there would be opened and covered in
   * the same moment. So one that is under where the sheet will be is slid up
   * into the half that stays in view, and one that is not is left where it
   * was tapped.
   */
  const raise = React.useRef<(device: Device) => void>(() => {});
  React.useEffect(() => {
    raise.current = (device) => {
      if (!phone || !map) return;
      setSnap("half");
      setSheet("list");
      setKeyOpen(false);
      const floor = map.getContainer().clientHeight * (1 - TRAY_SNAPS.half);
      const at = map.project(device.position);
      if (at.y > floor - GUTTER * 2) {
        map.panBy([0, at.y - floor / 2], { duration: 400 });
      }
    };
  }, [phone, map]);

  /*
   * Clicking a badge is the same act as clicking its row.
   *
   * The hit test is a pass over `rows`, as it was: the canvas knows where it
   * drew things but not what they were, so the only way back from a pixel to
   * a vehicle is to ask the vehicles where they are. What changed is that
   * the hover test has to do it too -- MapLibre could be asked what it had
   * rendered under the pointer, and a canvas cannot -- so the cursor is
   * settled at most once a frame. Three and a half thousand projections on
   * every mousemove event is a budget no browser has; once a frame, it is
   * the same work the painter is already doing.
   *
   * No flight on a click: the badge is already under the pointer, and
   * recentring the map would move the thing being clicked out from under it.
   */
  React.useEffect(() => {
    if (!map) return;
    const div = map.getContainer();
    /* What counts as a hit is the mark itself plus a little, which changes
       with the zoom now that the mark does -- otherwise a 64px logo is
       clickable only at its middle, and an 8px one needs a steady hand. The
       floor is the thumb: this is read on a tablet in the street. */
    const reach = () =>
      Math.max(touch ? 22 : 11, markWidth(map.getZoom()) / 2 + 4);

    const nearest = (point: { x: number; y: number }) => {
      let best: Device | null = null;
      let far = Infinity;
      for (const device of rows) {
        const at = badges.project(device.position);
        if (!at) continue;
        const away = Math.hypot(at.x - point.x, at.y - point.y);
        if (away < far) {
          far = away;
          best = device;
        }
      }
      return far <= reach() ? best : null;
    };

    /* MapLibre hands over the point in the map's own box, which is the
       frame `badges.project` answers in. */
    const pointIn = (event: MapMouseEvent) => ({
      x: event.point.x,
      y: event.point.y,
    });

    let waiting = 0;
    /*
     * Where the pointer is NOW, which is the whole point of keeping it.
     *
     * This throttle used to drop every event that arrived while a frame was
     * pending and answer the one that opened it -- first in, rest binned.
     * Crossing the map that is always the stale answer: the hit test ran on
     * a point the pointer had already left, so the tip named a vehicle
     * nowhere near the cursor and the finger appeared over bare basemap.
     * Coalescing means one answer per frame, not the first of them.
     */
    let latest: { x: number; y: number } | null = null;
    const hover = (event: MapMouseEvent) => {
      latest = pointIn(event);
      if (waiting) return;
      waiting = requestAnimationFrame(() => {
        waiting = 0;
        if (!latest) return;
        const hit = nearest(latest);
        setLit((was) => (was === hit ? was : hit));
        /*
         * An attribute, which a rule on the map's class list turns into a
         * cursor. Setting `div.style.cursor` does nothing: the map puts
         * its grab hand on a container INSIDE this one, and a descendant's
         * cursor beats an ancestor's. Taking the attribute off hands the
         * grab hand back rather than freezing the map in whatever it was
         * last told.
         */
        if (hit) div.setAttribute("data-over-vehicle", "");
        else div.removeAttribute("data-over-vehicle");
        window.clearTimeout(dropHover.current);
        dropHover.current = window.setTimeout(
          () => setHovered(hit),
          hit ? HOVER_REST : HOVER_DROP,
        );
      });
    };

    /* A click on bare basemap puts the panel away, the way clicking off a
       selection does everywhere else. */
    const click = (event: MapMouseEvent) => {
      const hit = nearest(pointIn(event));
      setPicked(hit);
      setFace(CARD);
      if (hit) raise.current(hit);
    };
    /* Leaving the canvas and starting a drag end the reading the same way.
       The tip takes no pointer events, so leaving is leaving for good; and
       a drag is a map move, where the tip would be chasing a point that is
       already somewhere else. */
    const letGo = () => {
      window.clearTimeout(dropHover.current);
      setHovered(null);
      setLit(null);
      div.removeAttribute("data-over-vehicle");
    };
    map.on("click", click);
    map.on("mousemove", hover);
    map.on("mouseout", letGo);
    map.on("dragstart", letGo);
    return () => {
      map.off("click", click);
      map.off("mousemove", hover);
      map.off("mouseout", letGo);
      map.off("dragstart", letGo);
      if (waiting) cancelAnimationFrame(waiting);
      window.clearTimeout(dropHover.current);
      div.removeAttribute("data-over-vehicle");
    };
  }, [map, rows, badges, touch]);

  /** The vehicle the card is about, if there is one. */

  /*
   * Put the picked vehicle's row where it can be seen.
   *
   * `nearest` keeps a row that is already on screen exactly where it is, so
   * clicking down a list does not jog the table under the pointer.
   */
  React.useEffect(() => {
    if (!picked) return;
    document
      .querySelector(`[data-plate="${picked.plate}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [picked]);

  /* ---------------------------------------------------------------------- */
  /* The divider                                                              */
  /* ---------------------------------------------------------------------- */

  const [pane, setPane] = React.useState(PANE_OPEN);

  /*
   * How tall the table is until somebody says otherwise.
   *
   * On a tablet, a little under half the block: 260px is a strip of three
   * rows under a map on a screen held upright, and the table is half of
   * what this screen is for. 45% leaves the map tall enough for the card to
   * open on it without scrolling. On a desktop, the 260 it has always been.
   *
   * It FOLLOWS the block's height, which it did not: it was worked out once,
   * on the way in, so a block that was given more room afterwards -- a
   * tablet turned round, a preview frame that grew -- kept the table it had
   * opened with. Until the divider is dragged, that is: `chosen` is the
   * reader's own height, and a resize only ever takes it back inside the
   * bounds.
   *
   * `placed` keeps the dock's height transition off until this has run, or
   * the table would open at 260 and be seen growing.
   */
  const chosen = React.useRef(false);
  const [placed, setPlaced] = React.useState(false);
  React.useLayoutEffect(() => {
    const box = root.current;
    if (!box) return;
    const place = () => {
      const height = box.clientHeight;
      if (!height) return;
      const most = Math.max(PANE_MIN, height - MAP_MIN);
      setPane((now) =>
        Math.min(
          most,
          chosen.current
            ? now
            : tablet
              ? Math.max(PANE_OPEN, Math.round(height * 0.45))
              : PANE_OPEN,
        ),
      );
    };
    place();
    const frame = requestAnimationFrame(() => setPlaced(true));
    if (typeof ResizeObserver === "undefined") {
      return () => cancelAnimationFrame(frame);
    }
    const watch = new ResizeObserver(place);
    watch.observe(box);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
    };
  }, [tablet]);

  /* Re-anchor as the map moves, and only while a tip is up. */
  React.useEffect(() => {
    if (!map || !hovered) return;
    let waiting = 0;
    const bump = () => {
      if (waiting) return;
      waiting = requestAnimationFrame(() => {
        waiting = 0;
        setAnchorTick((count) => count + 1);
      });
    };
    map.on("move", bump);
    map.on("idle", bump);
    return () => {
      map.off("move", bump);
      map.off("idle", bump);
      if (waiting) cancelAnimationFrame(waiting);
    };
  }, [map, hovered]);

  /**
   * Where the tip sits, in the map's own box.
   *
   * Above the mark while there is room above it, below when there is not,
   * so it never runs off the top of the canvas or under the table. Sideways
   * it is clamped to the canvas with a gutter.
   */
  const anchor = React.useMemo(() => {
    void anchorTick;
    if (!map || !hovered) return null;
    const at = badges.project(hovered.position);
    if (!at) return null;
    const box = map.getContainer();
    const width = box.clientWidth;
    const height = box.clientHeight;
    const dock = pane + DIVIDER;
    const x = Math.min(
      Math.max(at.x, TIP_HALF + GUTTER),
      Math.max(TIP_HALF + GUTTER, width - TIP_HALF - GUTTER),
    );
    /* Above unless the mark is too near the top for the tip to stand there. */
    const above = at.y > TIP_REACH + GUTTER + 40;
    return {
      x,
      y: at.y,
      above,
      bottom: height - at.y,
      offscreen:
        at.x < -TIP_HALF ||
        at.x > width + TIP_HALF ||
        at.y < -40 ||
        at.y > height - dock + 40,
    };
  }, [map, hovered, badges, anchorTick, pane]);
  const [dragging, setDragging] = React.useState(false);
  const drag = React.useRef<{ y: number; from: number } | null>(null);
  const clamp = (h: number) =>
    Math.min(
      Math.max(h, PANE_MIN),
      Math.max(
        PANE_MIN,
        (root.current?.clientHeight ?? window.innerHeight) - MAP_MIN,
      ),
    );

  const divider = {
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { y: e.clientY, from: pane };
      chosen.current = true;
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

  /*
   * The rows the table draws.
   *
   * A vehicle picked on the map can sit anywhere in a list of thousands, and
   * a selection the table cannot show is not a selection. So when the pick
   * falls outside the window, it is carried to the top of it -- out of sort
   * order, which is why it is the one row wearing the selected tint.
   */
  const deviceWindow = useRowWindow(rows, PAGE);
  const shown = React.useMemo(() => {
    const head = rows.slice(0, deviceWindow.limit);
    if (!picked) return head;
    if (head.some((device) => device.plate === picked.plate)) return head;
    const full = rows.find((device) => device.plate === picked.plate);
    return full ? [full, ...head.slice(0, deviceWindow.limit - 1)] : head;
  }, [rows, picked, deviceWindow.limit]);

  const facet = <T extends string>(values: readonly T[]) =>
    values.map((value) => ({ value, label: value }));

  /* The sort half of a head, so nineteen columns do not each spell out the
     same three lines. A head is sorted when it is the column the table is
     ordered by, and asking to sort it is the whole of what the menu does. */
  const sortedBy = (column: typeof sort.column) => ({
    direction: sort.column === column ? sort.direction : undefined,
    onSort: (direction: SortDirection) => setSort({ column, direction }),
  });
  const caseSortedBy = (column: typeof caseSort.column) => ({
    direction: caseSort.column === column ? caseSort.direction : undefined,
    onSort: (direction: SortDirection) => setCaseSort({ column, direction }),
  });

  /* Weights, not percentages: `shares` normalises, so the Regulation column
     can drop to 0 and the rest close up over it. */
  /*
   * How the case list is arranged, which is the reader's to set.
   *
   * Compact by default: this table shares a window with a map and opens at a
   * few hundred pixels, so the row that fits is the one-line row. The Cases
   * sheet, which has the screen to itself, opens expanded.
   */
  /* On a tablet too narrow for it, how a case ended leaves the list and its
     menu: most rows are still open, and the ones that are not say Resolved
     in the column beside it. */
  const caseColumns = React.useMemo(
    () =>
      tablet && !wide
        ? CASE_COLUMNS.filter((column) => column.id !== "outcome")
        : CASE_COLUMNS,
    [tablet, wide],
  );
  const caseView = useTableView(caseColumns, {
    groups: CASE_GROUPS,
    density: true,
    /* Two lines on a tablet: a one-line row is 29px, and the row's own
       button cannot be bigger than the row it is in. */
    defaultDensity: tablet && touch ? "expanded" : "compact",
    /* A tablet has 736px for seven columns. Who filed a case is the one a
       reader can do without until they open it, so it starts off there and
       is one tick away in the column menu. */
    defaultHidden: tablet ? TABLET_CASE_HIDDEN : undefined,
  });
  const caseCompact = caseView.density === "compact";
  const showsOutcome = !(tablet && !wide) && caseView.shows("outcome");

  /* A hidden column weighs nothing, so the rest close over it rather than the
     table overflowing its card -- the same trick the Regulation column plays
     when its tile is not lit. */
  const caseWidth = shares(
    tablet
      ? {
          /* The same columns on a tablet, measured rather than scaled: a
             status badge is 121px whatever the window is, "44 min ago" is
             98, and the last column holds a 44px button where the
             desktop's holds a 28px one. */
          case: showsOutcome ? 22 : 28,
          status: caseView.shows("status") ? (showsOutcome ? 19 : 21) : 0,
          operator: caseView.shows("operator") ? (showsOutcome ? 18 : 21) : 0,
          origin: caseView.shows("origin") ? 13 : 0,
          open: caseView.shows("open") ? (showsOutcome ? 15 : 17) : 0,
          outcome: showsOutcome ? 14 : 0,
          actions: showsOutcome ? 12 : 13,
        }
      : {
          case: 24,
          status: caseView.shows("status") ? 13 : 0,
          operator: caseView.shows("operator") ? 20 : 0,
          origin: caseView.shows("origin") ? 13 : 0,
          open: caseView.shows("open") ? 11 : 0,
          outcome: showsOutcome ? 14 : 0,
          actions: 5,
        },
  );

  /* How many of the case filters are holding something back. A facet with
     every value still ticked is not a filter the reader set, so Clear stays
     away until one of them is. */
  /* Named, not counted. The bar wants a number and the empty list wants the
     names, and deriving the number from the names keeps the two from ever
     disagreeing. In the order they sit on the bar, so a reader told
     "Status and Outcome" reads left to right to find them. */
  const caseNarrowed = [
    caseStatuses.length === REPORT_STATUSES.length ? null : "Status",
    reasons.length === REPORT_REASONS.length ? null : "Reason",
    providers.length === PROVIDERS.length ? null : "Operator",
    origins.length === REPORT_ORIGINS.length ? null : "Origin",
    outcomes.length === CASE_OUTCOMES.length ? null : "Outcome",
    /* The plate search narrows these rows too, and a reader told only about
       the facets would clear all five and still be looking at nothing. */
    query.trim() ? "Search" : null,
  ].filter((name): name is string => name !== null);

  /** How many cells a row spans, for the heading over a pile. */
  const caseSpan =
    2 +
    caseColumns.filter((c) => c.id !== "case" && caseView.shows(c.id)).length;

  const caseWindow = useRowWindow(cases, PAGE);
  const shownCases = React.useMemo(
    () => cases.slice(0, caseWindow.limit),
    [cases, caseWindow.limit],
  );
  const casePiles = useGrouping(shownCases, caseView.grouping, CASE_VOCAB);
  /*
   * The device list's columns, which are the case list's arrangement applied
   * to a vehicle: the thing itself first, as a tile and two lines, then the
   * readings. Regulation only exists while the infringement tile is lit --
   * it is the whole reason that list is worth looking at separately -- so it
   * joins the column menu only there.
   */
  const DEVICE_COLUMNS: ViewColumn[] = React.useMemo(
    () => [
      { id: "vehicle", label: "Vehicle", locked: true },
      { id: "operator", label: "Operator" },
      ...(metric === "infringements"
        ? [{ id: "regulation", label: "Regulation" }]
        : []),
      { id: "status", label: "Current status" },
      /* On a tablet the infringement list has room for the vehicle, whose
         it is, the rule and the state, and the rule is why that list
         exists. Battery and the last event leave the menu as well as the
         table, the way Regulation does when its tile is not lit: a tick
         beside a column that cannot be shown is a control that lies. Both
         are on the card a row opens. */
      ...(tablet && metric === "infringements"
        ? []
        : [
            { id: "battery", label: "Battery" },
            /* And on a tablet whose table is under 740px, the last event
               goes on its own: the status badge beside it does not clip,
               and a column with room for "User dr..." is not a column. */
            ...(tablet && !wide ? [] : [{ id: "event", label: "Last event" }]),
          ]),
      { id: "reported", label: "Reported" },
    ],
    [metric, tablet, wide],
  );
  const deviceView = useTableView(DEVICE_COLUMNS, {
    groups: DEVICE_GROUPS,
    density: true,
    /*
     * Expanded by default now. Compact fits more rows, which is the right
     * trade when every column is one value; three of these are two -- the
     * plate and its type, the rule and its street, the event and when --
     * and compact prints those on one line, where the longer half eats the
     * shorter. Whoever wants the density back has the control for it.
     */
    defaultDensity: "expanded",
    /* Whether a vehicle has been reported is the Reported tile's question,
       and on a tablet that is where it is asked. */
    defaultHidden: tablet ? TABLET_DEVICE_HIDDEN : undefined,
  });
  const deviceCompact = deviceView.density === "compact";
  const roomy = !(tablet && metric === "infringements");
  const showsEvent = roomy && !(tablet && !wide) && deviceView.shows("event");
  const showsBattery = roomy && deviceView.shows("battery");
  const deviceWidth = shares(
    tablet
      ? {
          /* A tablet, measured rather than scaled. The widest status
             badge is 168px and does not clip gracefully; a plate beside its
             tile is 148 and an operator's name beside its mark 105. What
             is left goes to the last event, which does clip. */
          vehicle: showsEvent ? 21 : 24,
          operator: deviceView.shows("operator") ? (showsEvent ? 15 : 17) : 0,
          regulation:
            metric === "infringements" && deviceView.shows("regulation")
              ? 27
              : 0,
          status: deviceView.shows("status") ? (showsEvent ? 24 : 27) : 0,
          battery: showsBattery ? (showsEvent ? 14 : 17) : 0,
          event: showsEvent ? 17 : 0,
          reported: deviceView.shows("reported") ? 13 : 0,
          actions: 9,
        }
      : {
          /* A plate and its type sit one above the other now, so the
             Vehicle column needs the width of the longer of the two rather
             than of both; what it gives up goes to Regulation, whose second
             line is a street name and the longest string in the row. */
          vehicle: 17,
          operator: deviceView.shows("operator") ? 13 : 0,
          regulation:
            metric === "infringements" && deviceView.shows("regulation")
              ? 19
              : 0,
          status: deviceView.shows("status") ? 13 : 0,
          /* The bar is 60px and the number about 35, which is 106 of
             fixed width in a column that now spends 24 on its gutter. Nine
             shares left it a pixel of slack on the Infringements view,
             where Regulation is also on screen. */
          battery: showsBattery ? 11 : 0,
          event: showsEvent ? 16 : 0,
          reported: deviceView.shows("reported") ? 13 : 0,
          actions: 8,
        },
  );

  /** How many cells a device row spans, for the heading over a pile. */
  const deviceSpan =
    2 +
    DEVICE_COLUMNS.filter((c) => c.id !== "vehicle" && deviceView.shows(c.id))
      .length;

  const devicePiles = useGrouping(shown, deviceView.grouping, DEVICE_VOCAB);

  /*
   * The providers, each wearing the badge the map draws it with.
   *
   * `CategoryBadge` is the one component that knows how a category looks --
   * the map's zoomed-in symbol, the legend and this list all go through it --
   * so an operator is the same object everywhere it appears, and matching a
   * row to a dot is recognition rather than a colour-matching exercise.
   */
  const providerOptions = React.useMemo(
    () =>
      Object.keys(PROVIDER_STYLES).map((name) => {
        const style = styleOf(name);
        return {
          value: name,
          label: name,
          mark: (
            <OperatorBadge
              color={style.color}
              logo={style.logo}
              logoKind={style.logoKind}
              size={16}
            />
          ),
          count: sift("providers").filter((device) => device.provider === name)
            .length,
        };
      }),
    [sift, styleOf],
  );

  /*
   * The events, counted, labelled as the column labels them. The value stays
   * the raw name because that is what a row carries; only the words change,
   * and they change in both places at once -- a filter whose words do not
   * match the cells under it makes the reader translate twice.
   */
  const eventOptions = React.useMemo(
    () =>
      EVENTS.map((name) => ({
        value: name,
        label: eventLabel(name),
        count: sift("events").filter((device) => device.event === name).length,
      })),
    [sift],
  );

  /* The bands, each wearing the colour its bar is drawn in, so the menu and
     the column are reading the same scale. */
  const batteryOptions = React.useMemo(
    () =>
      BATTERY_BANDS.map((band) => ({
        value: band.value,
        label: band.label,
        mark: (
          <span
            aria-hidden
            className={cn(
              "h-1.5 w-4 shrink-0 rounded-full",
              band.value === "low"
                ? "bg-destructive"
                : band.value === "warn"
                  ? "bg-warning"
                  : "bg-foreground/40",
            )}
          />
        ),
        count: sift("bands").filter(
          (device) => bandOf(batteryOf(device)) === band.value,
        ).length,
      })),
    [sift],
  );

  const originOptions = React.useMemo(
    () =>
      REPORT_ORIGINS.map((name) => ({
        value: name,
        label: name,
        count: siftCases("origins").filter((report) => report.origin === name)
          .length,
      })),
    [siftCases],
  );

  const outcomeOptions = React.useMemo(
    () =>
      [OPEN_CASE, ...REPORT_OUTCOMES].map((name) => ({
        value: name,
        label: name,
        count: siftCases("outcomes").filter(
          (report) => (report.outcome ?? OPEN_CASE) === name,
        ).length,
      })),
    [siftCases],
  );

  /*
   * The regulations that were actually breached, for the column that names
   * them. Picking a regulation is now done here rather than in the key on the
   * map, which has the vehicles' state instead -- one filter, in the column
   * it belongs to, rather than two places to narrow the same list from.
   */
  const zoneOptions = React.useMemo(() => {
    const counted = new Map<string, number>();
    for (const device of base) {
      const zone = breachOf(device);
      if (zone) counted.set(zone, (counted.get(zone) ?? 0) + 1);
    }
    return [...counted.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({
        value: name,
        label: name,
        count,
        mark: <RuleTile kind={ZONE_RULE[name] ?? "No parking"} size="sm" />,
      }));
  }, [base]);

  /** How many of the device filters are holding something back. */
  /* Put every facet back to All. Two things call this now -- the bar and the
     empty list -- and a filter reset that exists twice is a filter reset that
     will one day forget a facet in one of them. */
  const clearCases = () => {
    setQuery("");
    setCaseStatuses([...REPORT_STATUSES]);
    setReasons([...REPORT_REASONS]);
    setProviders([...PROVIDERS]);
    setOrigins([...REPORT_ORIGINS]);
    setOutcomes([...CASE_OUTCOMES]);
  };

  /* As above: the names, in the order they sit on the bar. */
  const deviceNarrowed = [
    providers.length === PROVIDERS.length ? null : "Operator",
    types.length === DEVICE_TYPES.length ? null : "Type",
    statuses.length === STATUSES.length ? null : "Status",
    bands.length === batteryOptions.length ? null : "Battery",
    events.length === eventOptions.length ? null : "State",
    /* Against the zones the menu offers, not the whole vocabulary: the list
       holds every zone the city has, while only the ones something happened
       in today are on offer. */
    metric === "infringements" &&
    !zoneOptions.every((option) => zones.includes(option.value))
      ? "Regulation"
      : null,
    query.trim() ? "Search" : null,
  ].filter((name): name is string => name !== null);

  /* It clears the search as well, so it has to say so -- a button that
     promises less than it does is the kinder mistake, but a reader who meant
     to keep their plate search would rather have been told. */
  const label = (narrowed: readonly string[]) =>
    narrowed.includes("Search") ? "Clear filters and search" : "Clear filters";
  const caseClearLabel = label(caseNarrowed);
  const deviceClearLabel = label(deviceNarrowed);

  const clearDevices = () => {
    setQuery("");
    setProviders([...PROVIDERS]);
    setTypes([...DEVICE_TYPES]);
    setEvents(eventOptions.map((o) => o.value));
    setStatuses([...STATUSES]);
    setBands(batteryOptions.map((o) => o.value));
    setZones(zoneOptions.map((o) => o.value));
  };

  /*
   * The filters, once, as a list.
   *
   * The desktop and the tablet draw them as a row of menus over the table;
   * the phone draws the same ones as a page of its sheet. One list, so a
   * filter added here is in both, and the two cannot come to disagree about
   * what narrows what.
   *
   * Reason and Operator say what they reach: both narrow the devices and
   * the map as well as the cases, because they are the same two filters the
   * device list is holding.
   */
  const caseFacets: Facet[] = [
    {
      label: "Status",
      icon: Target,
      options: REPORT_STATUSES.map((value) => ({
        value,
        label: value,
        mark: (
          <span
            aria-hidden
            className={cn("size-2 rounded-full", REPORT_FILL[value])}
          />
        ),
        count: caseCounts[value],
      })),
      value: caseStatuses,
      onValueChange: setCaseStatuses,
    },
    {
      label: "Reason",
      icon: Tag,
      scope: "the table and the map",
      options: REPORT_REASONS.map((value) => ({
        value,
        label: value,
        mark: (
          <span
            aria-hidden
            className="size-2 rounded-full"
            style={{ backgroundColor: styleOf(value).color }}
          />
        ),
        count: book.filter((r) => r.reason === value).length,
      })),
      value: reasons,
      onValueChange: setReasons,
    },
    {
      label: "Operator",
      icon: Building2,
      scope: "the table and the map",
      options: providerOptions,
      value: providers,
      onValueChange: setProviders,
    },
    {
      label: "Origin",
      icon: UserRound,
      options: originOptions,
      value: origins,
      onValueChange: setOrigins,
    },
    {
      label: "Outcome",
      icon: Flag,
      options: outcomeOptions,
      value: outcomes,
      onValueChange: setOutcomes,
    },
  ];
  const deviceFacets: Facet[] = [
    {
      label: "Operator",
      icon: Building2,
      scope: "the table and the map",
      options: providerOptions,
      value: providers,
      onValueChange: setProviders,
    },
    {
      label: "Type",
      icon: Bike,
      options: facet(Object.keys(TYPE_ICON)),
      value: types,
      onValueChange: setTypes,
    },
    {
      label: "Status",
      icon: Target,
      options: facet(STATUSES),
      value: statuses,
      onValueChange: setStatuses,
    },
    {
      label: "Battery",
      icon: BatteryMedium,
      options: batteryOptions,
      value: bands,
      onValueChange: setBands,
    },
    {
      label: "State",
      icon: Radar,
      options: eventOptions,
      value: events,
      onValueChange: setEvents,
    },
    ...(metric === "infringements"
      ? [
          {
            label: "Regulation",
            icon: Shield,
            options: zoneOptions,
            value: zones,
            onValueChange: setZones,
          },
        ]
      : []),
  ];

  /*
   * Three pieces every layout stands up somewhere, written once.
   *
   * The map is the one that has to be: it is the same element at the same
   * depth in all three trees, which is what lets React keep the canvas, its
   * camera and its tiles when the window crosses a breakpoint.
   */
  const canvas = (
    <MapCanvas
      basemap={basemap}
      className={cn(
        "absolute inset-0",
        /* Credit that sits behind an opaque card is credit withheld. */
        "[&_.maplibregl-ctrl-bottom-left]:!bottom-[var(--dock)] [&_.maplibregl-ctrl-bottom-right]:!bottom-[var(--dock)]",
        "[&_.maplibregl-ctrl-attrib]:!bg-transparent [&_.maplibregl-ctrl-attrib]:!rounded-none [&_.maplibregl-ctrl-attrib]:!p-0 [&_.maplibregl-ctrl-attrib]:!pr-1 [&_.maplibregl-ctrl-attrib]:!shadow-none",
        "[&_.maplibregl-ctrl-attrib-button]:!hidden",
        "[&_.maplibregl-ctrl-attrib-inner]:text-muted-foreground [&_.maplibregl-ctrl-attrib-inner]:!block [&_.maplibregl-ctrl-attrib-inner]:text-[10px] [&_.maplibregl-ctrl-attrib-inner]:leading-4 [&_.maplibregl-ctrl-attrib-inner]:opacity-70",
        "[&_.maplibregl-ctrl-attrib-inner_a]:!text-inherit [&_.maplibregl-ctrl-attrib-inner_a]:no-underline",
        /* At the left, because the right-hand corner is where the
           basemap tile and the zoom stack stand: the credit was being
           drawn underneath them, which is the same as not drawn. */
        "[&_.maplibregl-ctrl-bottom-right]:!right-auto [&_.maplibregl-ctrl-bottom-right]:!left-4",
        /*
         * The finger over a vehicle.
         *
         * MapLibre gives its canvas the grab hand through a class, and
         * the marks are paint on a canvas of our own that takes no
         * pointer events -- so nothing under the pointer can ask for
         * a different cursor. The hit test sets an attribute on the
         * map's container instead, and this answers it on the same
         * frame.
         */
        "[&_[data-over-vehicle]_.maplibregl-canvas-container]:cursor-pointer!",
      )}
      workerUrl={WORKER_URL}
      center={CITY_CENTER}
      zoom={CITY_ZOOM}
      /* `onStyleReady`, not `onLoad`: it fires again after every
         basemap or theme switch, which replaces the style and with it
         the zones. `epoch` is the number that tells them so. */
      onStyleReady={(ready) => {
        setMap(ready);
        setEpoch((value) => value + 1);
      }}
      aria-label="Map of the city's devices"
      fallback={
        <div className="text-muted-foreground flex h-full items-center justify-center p-4 text-center text-sm">
          The map could not be drawn on this device. The table still works.
        </div>
      }
    />
  );

  /* The key and the regulations: a panel on the desktop's map, and behind
     the layers button on a phone's. */
  const keyTabs = (
    <Tabs value={panelTab} onValueChange={(next) => setPanelTab(String(next))}>
      {/*
       * `fill`, which the component's own doc names this exact
       * case for: a hugging row leaves the strip ragged against
       * the panel's edge.
       *
       * The segmented default, not `line`. A raised tab in a
       * sunken trough is a far louder "you are here" than a
       * hairline, and it holds its shape when the left-hand
       * label changes: this tab is named after whichever
       * headline tile is chosen, so under `line` the underline
       * jumped a different distance every time somebody moved
       * between Fleet size and Infringements.
       *
       * One local departure comes with it, and it is owed back
       * to the DS -- see `SEEN_TAB`.
       *
       * 44px under a finger, and it takes the important modifier
       * to beat the component's own
       * `group-data-[orientation=horizontal]:h-8`, which is a
       * descendant selector and outranks a media query. VIP is
       * used on tablets in the field, and `fill` makes a tab
       * wide, not tall.
       *
       * It was 52, so that the tab INSIDE it measured 44 once the
       * list's `p-[3px]` and the trigger's `h-[calc(100%-1px)]`
       * had come off -- and a 52px strip beside 44px buttons read
       * as a mistake. Now the strip is the 44 everything beside
       * it is, the tab is drawn at 37, and `TAB_REACH` gives it
       * back the 4px above and below as target without drawing
       * them.
       */}
      <TabsList
        fill
        /* The trough goes BELOW the panel in dark, not above it:
           see `SEEN_TAB`. */
        className={cn(
          "pointer-coarse:h-11! dark:bg-background",
          touch && "h-11!",
        )}
      >
        <TabsTrigger
          value="key"
          className={cn(SEEN_TAB, TAB_REACH, touch && TAB_REACH_ON)}
        >
          {METRIC_LABEL[metric]}
        </TabsTrigger>
        <TabsTrigger
          value="rules"
          className={cn(SEEN_TAB, TAB_REACH, touch && TAB_REACH_ON)}
        >
          Regulations
        </TabsTrigger>
      </TabsList>
      <TabsContent value="key" className="pt-2">
        {legend.length === 0 ? (
          <p className="text-muted-foreground px-1.5 py-2 text-sm">
            Nothing on the map to key.
          </p>
        ) : (
          /* Flush, as the regulations list has always been:
             two stacks of rows in one panel, one spacing. */
          <div className="flex flex-col">
            {legend.map((item) => (
              <LegendRow
                key={item.key}
                item={item}
                share={item.count / mostOnMap}
              />
            ))}
          </div>
        )}
      </TabsContent>
      <TabsContent value="rules" className="pt-2">
        {/*
         * One eye over the column of eyes, which is both ends of
         * the old `Show all` / `Hide all` pair in one control and
         * reports the middle besides: part of eight on draws the
         * open eye at half strength, which neither button could
         * say.
         */}
        <RuleRow
          label="All regulations"
          count={REGULATION_SEEDS.length}
          on={allRulesOn}
          mixed={!allRulesOn && !noRulesOn}
          onToggle={() => setShowRules(allRulesOn ? [] : [...REGULATION_TYPES])}
        />
        {REGULATION_TYPES.map((kind) => {
          const on = showRules.includes(kind);
          return (
            <RuleRow
              key={kind}
              label={kind}
              /* `sm`, which is 28 -- the size of the mark in
                 the key beside it. The `md` tile was 36 and was
                 the widest thing in either list. */
              mark={<RuleTile kind={kind} size="sm" />}
              count={
                REGULATION_SEEDS.filter((seed) => seed.type === kind).length
              }
              on={on}
              onToggle={() =>
                setShowRules((was) =>
                  on ? was.filter((name) => name !== kind) : [...was, kind],
                )
              }
            />
          );
        })}
      </TabsContent>
    </Tabs>
  );

  /* The three numbers, which are also the choice of what the map says. */
  const tileRow = (
    <>
      <MetricTile
        fit={layout}
        label={METRIC_LABEL.fleet}
        value={base.length}
        whole={unfiltered.fleet}
        chosen={metric === "fleet"}
        onChoose={() => setMetric("fleet")}
      />
      <MetricTile
        fit={layout}
        className={phone ? "flex-[1.3]" : undefined}
        label={METRIC_LABEL.infringements}
        value={breaching}
        whole={unfiltered.infringements}
        chosen={metric === "infringements"}
        onChoose={() => setMetric("infringements")}
      />
      {/*
       * Open cases, not every case. The other tiles count a state the
       * city is in right now, and a case closed last Tuesday is not one
       * of those.
       */}
      <MetricTile
        fit={layout}
        label={METRIC_LABEL.reports}
        value={caseCounts["Open report"]}
        whole={unfiltered.reports}
        chosen={metric === "reports"}
        onChoose={() => setMetric("reports")}
      />
    </>
  );

  /**
   * Turn the card to another face.
   *
   * On a phone the form and the case want the tall sheet: six reasons, a
   * comment and a photo do not fit in the half that shows a card.
   */
  const turn = (next: Face) => {
    setFace(next);
    if (phone && next.is !== "card") setSnap("full");
  };

  /** File a report on a vehicle, and hand back the number it was given. */
  const fileReport = (device: Device, draft: ReportDraft): string => {
    const id = `C-${4100 + book.length}`;
    setBook((all) => [
      ...all,
      {
        id,
        plate: device.plate,
        provider: device.provider,
        type: device.type,
        status: "Open report",
        reason: draft.reason,
        /* This screen is the city's, so the one who files here is its agent. */
        origin: "City agent",
        since: 0,
        closed: null,
        outcome: null,
        position: device.position,
        ...(draft.comment ? { comment: draft.comment } : {}),
        ...(draft.photos.length ? { photos: draft.photos } : {}),
      },
    ]);
    setFace({ is: "case", id, fresh: true });
    return id;
  };

  /** Close a case, one of the two ways a case closes. */
  const settleCase = (
    id: string,
    status: "Resolved" | "Rejected",
    outcome: ReportOutcome,
    note: string,
  ) =>
    setBook((all) =>
      all.map((report) =>
        report.id === id
          ? {
              ...report,
              status,
              outcome,
              closed: 0,
              ...(note ? { note } : {}),
            }
          : report,
      ),
    );

  /* One card, drawn in whichever place the layout keeps it. */
  const card = picked ? (
    <DevicePanel
      style={styleOf(picked.provider)}
      reasonColor={styleOf(reportFor(picked)?.reason ?? "").color}
      device={picked}
      report={reportFor(picked)}
      breach={breachOf(picked)}
      face={face}
      shown={
        face.is === "case"
          ? (book.find((report) => report.id === face.id) ?? null)
          : null
      }
      onFace={turn}
      onFile={(draft) => fileReport(picked, draft)}
      onSettle={settleCase}
      onClose={() => setPicked(null)}
    />
  ) : null;

  if (phone) {
    const reports = metric === "reports";
    const unit = reports ? "case" : "device";
    const total = reports ? cases.length : rows.length;
    const whole = reports ? book.length : FLEET_SIZE;
    const narrowed = reports ? caseNarrowed : deviceNarrowed;
    const clear = reports ? clearCases : clearDevices;
    const clearLabel = reports ? caseClearLabel : deviceClearLabel;
    const facets = reports ? caseFacets : deviceFacets;
    /* The search is one of the things that narrows the list and not one of
       the things the filters page can undo, so the button's count leaves it
       out. */
    const filtering = narrowed.filter((name) => name !== "Search").length;
    const remaining = reports ? caseWindow.remaining : deviceWindow.remaining;
    const more = reports ? caseWindow.more : deviceWindow.more;
    const searching = finding || query !== "";
    const lift = () => {
      if (snap === "peek") setSnap("half");
    };

    return (
      <div
        ref={root}
        data-slot="control-workspace"
        data-layout="phone"
        role="region"
        aria-label={`Control, ${CITY}`}
        className={cn(
          "bg-background border-border relative isolate flex h-[max(480px,75svh)] w-full overflow-hidden rounded-xl border md:h-[700px] lg:h-[760px]",
          className,
        )}
      >
        <div className="relative flex min-w-0 flex-1 flex-col">
          {/* The credit stands over the sheet at the two heights that leave
              it a map to be the credit of -- and 12px over it, not on its
              edge: the sheet's handle reaches 16px above the sheet to be a
              thumb's height, and a credit under that is two links nobody
              can tap. */}
          <div
            className="absolute inset-0 isolate"
            style={
              {
                "--dock": `calc(${TRAY_SNAPS[snap === "full" ? "half" : snap] * 100}% + 12px)`,
              } as React.CSSProperties
            }
          >
            {canvas}

            {/* The application's switch and the screen's name, as on the
                desktop, at a thumb's size. */}
            <div className="absolute top-3 left-3 z-20 flex h-11 items-center gap-2">
              {navSlot}
              <FloatingPanel className="h-11 w-auto">
                <FloatingPanelHeader className="h-full gap-0 p-0 px-3.5">
                  <FloatingPanelTitle
                    role="heading"
                    aria-level={2}
                    className="px-0 text-sm font-semibold"
                  >
                    Control
                  </FloatingPanelTitle>
                </FloatingPanelHeader>
              </FloatingPanel>
            </div>

            {/*
             * The key, behind a button.
             *
             * Open on the desktop because there is a corner of the map to
             * spare for it. A phone has no such corner: the key is 288px
             * of a 375px screen, so it is asked for, and it gets out of the
             * way when a vehicle is.
             */}
            <div className="absolute top-3 right-3 z-20 flex flex-col items-end gap-2">
              <Button
                variant="outline"
                size="icon"
                aria-label="Map key and regulations"
                aria-expanded={keyOpen}
                aria-controls={keyPanel}
                onClick={() => {
                  /* The key wants the map it is the key to. Opening it
                     sends the sheet down to its three numbers, which is
                     also where the reader can see what the key is of. */
                  if (!keyOpen) setSnap("peek");
                  setKeyOpen(!keyOpen);
                }}
                className="bg-card hover:bg-muted dark:bg-card dark:hover:bg-muted size-11 shadow-lg"
              >
                {keyOpen ? <X /> : <Layers />}
              </Button>
              {keyOpen ? null : (
                <MapControls
                  /*
                   * The basemap is a control of the map, so it stands on
                   * the map: under the key's button, over the zoom.
                   *
                   * It was a row at the foot of the key, which made the
                   * key two things -- what the marks mean, and what they
                   * are drawn on -- and put the second one two taps away,
                   * behind a button whose icon says neither.
                   *
                   * The house tile at a thumb's size, 44 where the
                   * desktop's is 64, and its three choices open to the
                   * left: there is no room above it and the sheet is
                   * below.
                   */
                  basemap={
                    <BasemapSwitcher
                      side="left"
                      align="start"
                      value={basemap}
                      onValueChange={(next) => {
                        setBasemap(next);
                        setEpoch((n) => n + 1);
                      }}
                      className="rounded-lg shadow-lg [&>button]:size-11"
                    />
                  }
                  className="flex-col items-end [&>div:last-child]:shadow-lg [&>div:last-child>button]:size-11"
                  onZoomIn={() => map?.zoomIn()}
                  onZoomOut={() => map?.zoomOut()}
                />
              )}
            </div>
            {keyOpen ? (
              <FloatingPanel
                id={keyPanel}
                className="absolute top-[68px] right-3 left-3 z-20 w-auto"
                /* Down to the sheet and no further: what does not fit
                   scrolls, which the panel's body does of its own accord
                   once the panel has a height to stop at. */
                style={{ maxHeight: "calc(100% - var(--dock) - 80px)" }}
              >
                <FloatingPanelBody className="p-3">{keyTabs}</FloatingPanelBody>
              </FloatingPanel>
            ) : null}
          </div>

          {/*
           * The sheet.
           *
           * Three heights. At the lowest it is the three numbers and the
           * map has the screen; at half it is the list with the city still
           * above it; at the top it is a list and nothing else. One sheet
           * holds the list, its filters and the vehicle somebody opened,
           * so there is one place to look and the map is never covered by
           * a second thing.
           */}
          <BottomTray
            open
            snap={snap}
            onSnapChange={setSnap}
            label="List"
            /*
             * 44px of handle, 28 of it on the sheet.
             *
             * The other 16 stand above the sheet's edge, over the map. A
             * strip that was all on the sheet would either be too thin for
             * a thumb or lie across the top of the first row and take that
             * row's target away; the sheet's own padding keeps its content
             * clear of the part that is on it.
             */
            grabberClassName="-top-4 h-11"
          >
            <section
              aria-label={picked ? `${picked.plate}, details` : "Devices"}
              /* A shadow that goes up and nowhere else. The sheet is flush
                 with the box that clips it on three sides, so an ordinary
                 one is cut off at each of them; the negative spread takes
                 back exactly what the blur adds, and the offset puts all of
                 it above the top edge. */
              className="bg-card border-border flex h-full min-h-0 flex-col overflow-hidden rounded-t-2xl border border-b-0 pt-7 shadow-[0_-10px_20px_-10px_rgba(3,6,10,0.22)]"
            >
              {picked ? (
                card
              ) : sheet === "filters" ? (
                <FacetPage
                  facets={facets}
                  total={total}
                  unit={unit}
                  active={filtering}
                  onClear={clear}
                  onDone={() => setSheet("list")}
                />
              ) : (
                <>
                  <div className="flex shrink-0 gap-2 px-4 pb-3">{tileRow}</div>

                  {/* How many, and the two ways to narrow them. */}
                  <div className="flex shrink-0 items-center gap-2 px-4 pb-2">
                    {searching ? (
                      <>
                        <InputGroup className="h-11 min-w-0 flex-1">
                          <InputGroupAddon>
                            <Search />
                          </InputGroupAddon>
                          <InputGroupInput
                            /* Asked for by a press on the search button, so
                               the cursor goes where the reader just said
                               they want to type. */
                            autoFocus={finding}
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Plate, operator, rule"
                            aria-label="Search the list"
                            /* 16px, or iOS zooms the page to the field and
                               does not zoom back. */
                            className={cn("text-base", FIELD_REACH)}
                          />
                        </InputGroup>
                        <Button
                          variant="outline"
                          size="icon"
                          className="size-11"
                          aria-label="Close the search"
                          onClick={() => {
                            setQuery("");
                            setFinding(false);
                          }}
                        >
                          <X />
                        </Button>
                      </>
                    ) : (
                      <>
                        <p
                          role="status"
                          className="min-w-0 flex-1 truncate text-sm"
                        >
                          <span className="font-semibold tabular-nums">
                            {total.toLocaleString("en")}
                          </span>{" "}
                          <span className="text-muted-foreground">
                            {total === whole
                              ? ""
                              : `of ${whole.toLocaleString("en")} `}
                            {unit}
                            {whole === 1 ? "" : "s"}
                          </span>
                        </p>
                        <Button
                          variant="outline"
                          size="icon"
                          className="size-11"
                          aria-label="Search the list"
                          onClick={() => {
                            setFinding(true);
                            lift();
                          }}
                        >
                          <Search />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          className="relative size-11"
                          aria-label={
                            filtering
                              ? `Filters, ${filtering} narrowing the list`
                              : "Filters"
                          }
                          onClick={() => {
                            setSheet("filters");
                            lift();
                          }}
                        >
                          <SlidersHorizontal />
                          {filtering ? (
                            <span
                              aria-hidden
                              className="bg-primary text-primary-foreground absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full text-[11px] font-semibold"
                            >
                              {filtering}
                            </span>
                          ) : null}
                        </Button>
                      </>
                    )}
                  </div>

                  <div className="border-border min-h-0 flex-1 overflow-y-auto overscroll-contain border-t">
                    {total === 0 ? (
                      <div className="p-4">
                        <DataEmpty
                          reason={narrowed.length > 0 ? "filtered" : "none"}
                          subject={reports ? "reported devices" : "devices"}
                          description={
                            narrowed.length > 0
                              ? `Narrowed by ${spell(narrowed)}.`
                              : undefined
                          }
                          onClear={() => {
                            clear();
                            setFinding(false);
                          }}
                          clearLabel={clearLabel}
                          className="border-none bg-transparent"
                        />
                      </div>
                    ) : reports ? (
                      <ul>
                        {shownCases.map((report) => {
                          const device = deviceByPlate[report.plate];
                          return (
                            <SheetRow
                              key={report.id}
                              plate={report.plate}
                              disabled={!device}
                              onOpen={() =>
                                device &&
                                flyTo(device, { is: "case", id: report.id })
                              }
                              lead={
                                <ReasonTile reason={report.reason} size="md" />
                              }
                              title={report.reason}
                              sub={
                                <>
                                  <span className="tabular-nums">
                                    {report.plate}
                                  </span>
                                  {" \u00b7 "}
                                  {report.provider}
                                </>
                              }
                              trail={
                                <>
                                  <StatusBadge
                                    tone={REPORT_TONE[report.status]}
                                  >
                                    {report.status}
                                  </StatusBadge>
                                  <span className="text-muted-foreground text-xs tabular-nums">
                                    {agoLabel(report.since)}
                                  </span>
                                </>
                              }
                            />
                          );
                        })}
                      </ul>
                    ) : (
                      <ul>
                        {shown.map((device) => {
                          const style = styleOf(device.provider);
                          const zone = breachOf(device);
                          const Type = TYPE_ICON[device.type];
                          return (
                            <SheetRow
                              key={device.plate}
                              plate={device.plate}
                              onOpen={() => flyTo(device)}
                              lead={
                                <OperatorBadge
                                  color={style.color}
                                  logo={style.logo}
                                  logoKind={style.logoKind}
                                  size={32}
                                />
                              }
                              title={
                                <span className="flex items-center gap-1.5">
                                  <span className="tabular-nums">
                                    {device.plate}
                                  </span>
                                  <Type
                                    aria-hidden
                                    className="text-muted-foreground size-3.5 shrink-0"
                                  />
                                  <span className="sr-only">
                                    {device.provider} {device.type}
                                  </span>
                                </span>
                              }
                              /* The rule and the street on the infringement
                                 list, which is what that list is for; when
                                 and what last happened everywhere else. */
                              sub={
                                metric === "infringements" && zone
                                  ? `${ZONE_RULE[zone] ?? "No parking"} \u00b7 ${placeOf(zone)}`
                                  : `${agoLabel(device.since)} \u00b7 ${eventLabel(device.event)}`
                              }
                              trail={
                                <>
                                  <StatusBadge
                                    tone={
                                      BUCKET_TONE[STATUS_BUCKET[device.status]]
                                    }
                                    icon={React.createElement(
                                      STATUS_ICON[device.status] ?? Activity,
                                    )}
                                  >
                                    {device.status}
                                  </StatusBadge>
                                  <span className="text-xs font-medium tabular-nums">
                                    <BatteryBar
                                      percent={batteryOf(device)}
                                      width={28}
                                    />
                                  </span>
                                </>
                              }
                            />
                          );
                        })}
                      </ul>
                    )}
                    {/* A button, as the table's last row is: the way through
                        for a keyboard, and the honest answer to "is that all
                        of them". */}
                    {total > 0 && remaining > 0 ? (
                      <div className="p-3">
                        <Button
                          variant="outline"
                          className="h-11 w-full"
                          onClick={more}
                        >
                          Show {Math.min(PAGE, remaining).toLocaleString("en")}{" "}
                          more
                        </Button>
                      </div>
                    ) : null}
                  </div>
                </>
              )}
            </section>
          </BottomTray>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={root}
      data-slot="control-workspace"
      data-layout={layout}
      role="region"
      aria-label={`Control, ${CITY}`}
      className={cn(
        // Same envelope as the other workspaces, so the docs page does not
        // jump when one block replaces another.
        "bg-background border-border relative isolate flex h-[max(480px,75svh)] w-full overflow-hidden rounded-xl border md:h-[700px] lg:h-[760px]",
        className,
      )}
    >
      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* ------------------------------------------------------------- */}
        {/* The map, and everything standing on it                         */}
        {/* ------------------------------------------------------------- */}
        {/*
         * The map is the whole area, not the part above the table.
         *
         * It used to be a flex child that stopped where the dock began, which
         * drew a hard horizontal edge across the city and left the dots in the
         * bottom band of the city unseeable at any zoom. Now the canvas runs
         * corner to corner and the dock floats on it: the city continues under
         * the card and past its rounded corners, which is what every map
         * product does and what the gutter around the card was always for.
         */}
        <div
          className="absolute inset-0 isolate"
          style={{ "--dock": `${pane + DIVIDER}px` } as React.CSSProperties}
        >
          {canvas}

          {/*
           * The rail: who you are, where you can go, and what the city has.
           *
           * It stands on the map rather than in a bar of its own. A header
           * strip would take 56px off the one thing this screen is -- and the
           * product puts the menu and the screen's name on the canvas for
           * exactly that reason.
           */}
          <div
            ref={keyColumn}
            className={cn(
              "absolute top-4 left-4 z-20 flex flex-col items-start gap-4",
              tablet ? "w-60" : "w-72",
            )}
            /*
             * On a tablet the key stops above the tiles and scrolls.
             *
             * The desktop has no need: its tiles are in the middle of a wide
             * map and the key is at the edge, so the two never meet. At
             * 768px they share a column of the screen, and a key one row too
             * tall was standing on the Fleet size tile. 112 is the gutter
             * above the key, the one below it, the tiles and the one under
             * them.
             */
            style={
              tablet
                ? {
                    maxHeight: `calc(100% - var(--dock) - ${GUTTER * 3 + CONTROLS_BAND}px)`,
                  }
                : undefined
            }
          >
            {/*
             * The rail's switch, then where you are. Two things, not one
             * card: the control acts on the application and the title names
             * the screen, and a shared surface said they were the same kind
             * of thing. The switch is the workspace's own first item, which
             * is where every tool in the product puts it.
             *
             * Both are 36px, which is the search field's height, so the three
             * sit on one line across the top of the map.
             */}
            <div
              className={cn("flex items-center gap-2", touch ? "h-11" : "h-9")}
            >
              {navSlot}
              <FloatingPanel className={cn("w-auto", touch ? "h-11" : "h-9")}>
                <FloatingPanelHeader className="h-full gap-0 p-0 px-3">
                  {/* The screen's name, so it is the screen's heading: the
                      one landmark a screen reader has to say where it is. */}
                  <FloatingPanelTitle
                    role="heading"
                    aria-level={2}
                    className="px-0 text-sm font-semibold"
                  >
                    Control
                  </FloatingPanelTitle>
                </FloatingPanelHeader>
              </FloatingPanel>
            </div>

            {/*
             * The key, and the one layer a reader turns on and off while
             * reading.
             *
             * Two tabs and not two panels. The key is as tall as whichever
             * vocabulary the card chose, so a regulations panel stacked under
             * it slid a row down the screen every time the card changed --
             * and a control you reach for while your eye is on a zone
             * boundary should not move. Tabs give both halves one outline and
             * one top edge.
             *
             * The regulations stay because they earn the canvas: the only
             * layer here that is ground rather than dots, and "is this a
             * no-go or a slow zone" is the question the map is being asked.
             * What is left in the Layers menu is the device layer, which is
             * set once and forgotten.
             */}
            <FloatingPanel className="min-h-0 w-full">
              {/* 16 at the sides, as the table's header and first column
                have always been, and as the metric tiles now are. */}
              <FloatingPanelBody className="p-4">{keyTabs}</FloatingPanelBody>
            </FloatingPanel>
          </div>

          {/* The search, which here looks through the table rather than for
            a place: a plate is what somebody rings up about, but so is an
            operator, a street or the reason a case was opened. */}
          <div className="pointer-events-none absolute inset-x-0 top-4 z-30 flex justify-center px-4">
            <div
              className={cn(
                "pointer-events-auto w-full",
                /* Narrower on a tablet, where the screen's name is on the
                   same line and 448px would reach it. */
                tablet ? "max-w-xs" : "max-w-md",
              )}
            >
              {/*
               * `InputGroup`, not a field with an icon positioned over it.
               * The icon used to be an absolutely placed glyph with the
               * field's padding hand-tuned around it, which is the thing the
               * group exists to stop: it owns the inset, keeps the glyph out
               * of the text's way, and makes the clear button part of the
               * control rather than something floating on top of it.
               */}
              <InputGroup
                className={cn(
                  "bg-card/95 w-full shadow-lg backdrop-blur",
                  touch && "h-11",
                )}
              >
                <InputGroupAddon>
                  <Search />
                </InputGroupAddon>
                <InputGroupInput
                  ref={searchBox}
                  /* The field is the target and the group's border is
                     outside it, which made a 44px group a 42px target and
                     the group 46 to make up for it. Now the field stands
                     over the border instead: 44 drawn, 44 to hit. */
                  className={touch ? FIELD_REACH : undefined}
                  value={query}
                  role="combobox"
                  aria-expanded={suggesting}
                  aria-controls={searchList}
                  aria-autocomplete="list"
                  aria-activedescendant={
                    suggesting ? `${searchList}-${searchAt}` : undefined
                  }
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSearchOpen(true);
                    setSearchAt(0);
                  }}
                  onFocus={() => setSearchOpen(true)}
                  onBlur={() => setSearchOpen(false)}
                  onKeyDown={(e) => {
                    if (!suggesting) return;
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setSearchAt((at) => (at + 1) % anyHits);
                    } else if (e.key === "ArrowUp") {
                      e.preventDefault();
                      setSearchAt((at) => (at - 1 + anyHits) % anyHits);
                    } else if (e.key === "Enter") {
                      e.preventDefault();
                      takeHit(searchAt);
                    } else if (e.key === "Escape") {
                      e.preventDefault();
                      if (searchOpen && query) setSearchOpen(false);
                      else setQuery("");
                    }
                  }}
                  placeholder="Search vehicles, operators, rules"
                  aria-label="Search the table"
                />
                <InputGroupAddon align="inline-end">
                  {query ? (
                    <InputGroupButton
                      aria-label="Clear the search"
                      onClick={() => {
                        setQuery("");
                        searchBox.current?.focus();
                      }}
                    >
                      <X />
                    </InputGroupButton>
                  ) : touch ? null : (
                    /* The shortcut, shown where the clear button will be.
                       A key nobody is told about is a key nobody presses. */
                    <kbd
                      aria-hidden
                      className="border-border text-muted-foreground pointer-events-none hidden rounded border px-1.5 py-0.5 font-sans text-xs leading-none font-medium sm:inline-block"
                    >
                      {apple ? "\u2318K" : "Ctrl K"}
                    </kbd>
                  )}
                </InputGroupAddon>
              </InputGroup>

              {/*
               * The answers, under the box, grouped by the column each one
               * came from. `onMouseDown` is where the taking happens rather
               * than `onClick`: a click blurs the field first, the blur
               * closes the list, and the click then lands on nothing.
               */}
              {suggesting ? (
                <div
                  id={searchList}
                  role="listbox"
                  aria-label="Search results"
                  className="border-border bg-card/97 mt-1.5 flex max-h-[340px] flex-col rounded-xl border p-1 shadow-xl backdrop-blur"
                  onMouseDown={(e) => e.preventDefault()}
                >
                  {/* Only the answers scroll. The free-text line is the one
                      that has to be there whatever was typed, so it is a
                      foot on the box rather than the last thing in a list
                      that may be twenty long. */}
                  <div className="min-h-0 flex-1 overflow-y-auto">
                    {hits.map((hit, at) => (
                      <React.Fragment key={hit.key}>
                        {at === 0 || hits[at - 1]?.group !== hit.group ? (
                          <div className="text-muted-foreground px-2 pt-2 pb-1 text-xs font-medium tracking-wide uppercase">
                            {hit.group}
                          </div>
                        ) : null}
                        <div
                          id={`${searchList}-${at}`}
                          role="option"
                          aria-selected={at === searchAt}
                          onMouseEnter={() => setSearchAt(at)}
                          onMouseDown={() => takeHit(at)}
                          className={cn(
                            "pointer-coarse:h-11 flex h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-sm",
                            at === searchAt && "bg-muted",
                          )}
                        >
                          {hit.kind === "row" ? (
                            <>
                              <OperatorBadge
                                color={styleOf(hit.device.provider).color}
                                logo={styleOf(hit.device.provider).logo}
                                logoKind={styleOf(hit.device.provider).logoKind}
                                size={20}
                              />
                              <span className="font-mono font-medium">
                                {hit.label}
                              </span>
                              <span className="text-muted-foreground flex-1 truncate capitalize">
                                {hit.note}
                              </span>
                              <Crosshair
                                aria-hidden
                                className="text-muted-foreground size-4 shrink-0"
                              />
                            </>
                          ) : (
                            <>
                              <ListFilter
                                aria-hidden
                                className="text-muted-foreground size-4 shrink-0"
                              />
                              <span className="flex-1 truncate">
                                {hit.label}
                              </span>
                              <span className="text-muted-foreground text-xs tabular-nums">
                                {hit.count.toLocaleString("en")}
                              </span>
                            </>
                          )}
                        </div>
                      </React.Fragment>
                    ))}
                  </div>

                  <div className="border-border mt-1 shrink-0 border-t pt-1">
                    <div
                      id={`${searchList}-${hits.length}`}
                      role="option"
                      aria-selected={hits.length === searchAt}
                      onMouseEnter={() => setSearchAt(hits.length)}
                      onMouseDown={() => takeHit(hits.length)}
                      className={cn(
                        "pointer-coarse:h-11 flex h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-sm",
                        hits.length === searchAt && "bg-muted",
                      )}
                    >
                      <Search
                        aria-hidden
                        className="text-muted-foreground size-4 shrink-0"
                      />
                      <span className="flex-1 truncate">
                        Match{" "}
                        <span className="font-medium">
                          &ldquo;{query.trim()}&rdquo;
                        </span>{" "}
                        in every column
                      </span>
                      <span className="text-muted-foreground text-xs tabular-nums">
                        {rows.length.toLocaleString("en")}
                      </span>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          {/*
           * The card stands on its vehicle rather than at the right edge.
           *
           * The edge panel asked the reader to hold a plate in their head
           * while their eye walked from a dot in the middle of the city to a
           * card a thousand pixels away, and then walk back to check they
           * had the right one. Anchored, the question and the answer are the
           * same object. It costs the map the area under the card, which is
           * why it is a card and not a panel, and why hover alone is enough
           * to raise it.
           */}
          {hovered && anchor && !anchor.offscreen ? (
            <div
              className="pointer-events-none absolute inset-0 z-20"
              aria-live="polite"
            >
              <div
                className="absolute flex"
                style={{
                  left: anchor.x,
                  transform: "translateX(-50%)",
                  ...(anchor.above
                    ? { bottom: anchor.bottom + TIP_REACH }
                    : { top: anchor.y + TIP_REACH }),
                }}
              >
                <MapTip
                  above={anchor.above}
                  style={styleOf(hovered.provider)}
                  device={hovered}
                  breach={breachOf(hovered)}
                  badge={metric !== "fleet"}
                />
              </div>
            </div>
          ) : null}

          {/*
           * The vehicle somebody chose, floating at the right of the map.
           *
           * At a fixed corner rather than on the mark, which is the thing
           * the anchored card could never do: the panel stays open while
           * the reader goes on working -- panning to the next street,
           * sorting the table, reading the row -- and it is always in the
           * same place, so their eye knows where to go back to. It mirrors
           * the key on the left, so the map is read between two panels
           * rather than around one.
           *
           * Floating, not a column: a column narrows the table as well, and
           * the table is where the reader was. The city it covers is a
           * corner of the map, and the panel can be shut with one key.
           *
           * The chrome -- the corners, the border, the shadow -- is on this
           * wrapper rather than on the card, because this is also the thing
           * that scrolls, and a card with its own shadow sliding inside a
           * frame reads as two cards.
           */}
          {picked ? (
            <div
              role="region"
              aria-label={`${picked.plate}, details`}
              className="border-border bg-card absolute z-20 flex flex-col overflow-hidden rounded-xl border shadow-[0_16px_40px_rgba(3,6,10,0.44),0_2px_6px_rgba(0,0,0,0.2)]"
              style={{
                top: panelTop,
                right: GUTTER,
                width: panelWidth,
                /* Stops short of the dock rather than running down to it,
                   because the stepper and the basemap picker live in that
                   last band at this same edge. Pushing them sideways was
                   the first try and it put them on top of the metric cards:
                   the panel is the newcomer here, so the panel gives way. */
                maxHeight: `calc(100% - var(--dock) - ${panelTop + (touch ? CONTROLS_BAND_TOUCH : CONTROLS_BAND) + 2 * GUTTER}px)`,
              }}
            >
              {card}
            </div>
          ) : null}

          {/* The house stepper and the house picker, not two more buttons
            written here. */}
          <div
            className="absolute right-4 z-20"
            style={{ bottom: `calc(var(--dock) + ${GUTTER}px)` }}
          >
            <MapControls
              /*
               * The zoom stack down to 64, which is what the basemap tile
               * beside it is and what the metric cards now are.
               *
               * It is 67 of its own accord -- two 32px buttons, a hairline
               * between them and a border round the lot -- so the three
               * things standing on the bottom edge of this map were 61, 64
               * and 67, aligned along the bottom and ragged along the top.
               * The buttons give up a pixel and a half each instead; the
               * glyphs stay centred and the band reads as one row.
               *
               * `!` because `size="icon-sm"` sets the height on the button
               * itself, and a parent's arbitrary variant and a component's
               * own utility are the same specificity -- whichever Tailwind
               * emits last would win, which is not a thing to leave to the
               * sort order.
               */
              className={
                /* Where it is touched the two buttons are 44px each and the
                   stack is as tall as that makes it: a thumb's width matters
                   more than a shared top edge. */
                touch
                  ? "[&>div:last-child>button]:size-11"
                  : "[&>div:last-child]:h-16 [&>div:last-child>button]:h-auto! [&>div:last-child>button]:flex-1"
              }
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

          {/* The four numbers, which are also the choice of what the map says. */}
          <div
            ref={tiles}
            className="pointer-events-none absolute inset-x-0 z-10 flex justify-center px-4"
            style={{ bottom: `calc(var(--dock) + ${GUTTER}px)` }}
          >
            <div className="pointer-events-auto flex gap-2">{tileRow}</div>
          </div>
        </div>

        {/* What the map shows through: it holds the dock down and nothing
          else, so it must not take the pointer away from the city. */}
        <div aria-hidden className="pointer-events-none min-h-0 flex-1" />

        {/* ------------------------------------------------------------- */}
        {/* The divider, and the table it sizes                            */}
        {/* ------------------------------------------------------------- */}
        <div
          role="separator"
          aria-orientation="horizontal"
          aria-label="Resize the table"
          title="Drag to resize"
          {...divider}
          className="group relative z-40 flex h-3 shrink-0 cursor-ns-resize touch-none items-center justify-center before:absolute before:inset-x-0 before:-top-2 before:h-7 before:content-['']"
        >
          {/* Centred on the card's top edge rather than floating in the gap
            above it: the grip resizes the table, so it should look attached
            to the table. `translate-y-[6px]` is half the divider's height,
            which puts the pill's middle exactly on the boundary. */}
          <span className="bg-card text-muted-foreground group-hover:text-foreground group-hover:border-foreground/30 flex h-4 w-12 translate-y-[6px] items-center justify-center rounded-full border shadow-sm transition-colors">
            <GripHorizontal className="size-3.5" />
          </span>
        </div>

        {/* `relative z-30`, or the map wins: the canvas is positioned and the
          dock is not, and a positioned box paints over a static one whatever
          the source order says.

          The inset is GUTTER, like every other thing on this map. It used to
          be 12 and the table stood 4px proud of the menu button above it and
          the zoom stack beside it -- a difference nobody can name and
          everybody can see. One frame, one number. */}
        <div
          className={cn(
            "relative z-30 flex shrink-0 flex-col overflow-hidden px-4 pb-4",
            !dragging && placed && "transition-[height] duration-150 ease-out",
          )}
          style={{ height: pane }}
        >
          {/*
           * `TableCard` ships without height or flex on purpose -- a list card
           * is as tall as its rows. This one is the exception the comment there
           * describes from the other side: the height is the reader's, set by
           * the divider, so the card takes it and the rows scroll inside.
           */}
          <TableCard className="flex min-h-0 flex-1 flex-col">
            {/*
             * No tabs. The tile that is lit says what the table is a list OF --
             * three of them ask about vehicles and the fourth asks about cases
             * -- and a tab row under them would be a second, quieter control
             * for the same choice, with nothing to say when the two disagreed.
             */}
            {metric === "reports" ? (
              /*
               * The case list wears its filters above it, not in its heads.
               *
               * Left of the settings button decides WHICH cases, right of it
               * decides how the list looks -- and the device list next door
               * keeps its filtering heads, so the two arrangements can be
               * read against each other on one screen rather than described.
               *
               * Reason and Operator say what they reach: both of them narrow
               * the devices and the map as well, because they are the same
               * two filters the device list is holding, and a filter that
               * reaches further than its neighbours has to say so.
               */
              <TableToolbar
                showCount={false}
                settings={caseView.settings}
                total={cases.length}
                whole={book.length}
                unit="case"
                active={caseNarrowed.length}
                onClear={clearCases}
                clearLabel={caseClearLabel}
              >
                {caseFacets.map((facet) => (
                  <FacetFilter key={facet.label} exhaustive {...facet} />
                ))}
              </TableToolbar>
            ) : (
              <TableToolbar
                showCount={false}
                settings={deviceView.settings}
                total={rows.length}
                whole={FLEET_SIZE}
                unit="device"
                /* Said aloud only. A paged list is the one case where the
                   two numbers on the bar do not account for every row on
                   screen -- and a sighted reader has the row at the foot of
                   the table saying so, which a listener does not. */
                note={
                  deviceWindow.remaining > 0
                    ? `first ${deviceWindow.limit.toLocaleString("en")} shown`
                    : undefined
                }
                active={deviceNarrowed.length}
                onClear={clearDevices}
                clearLabel={deviceClearLabel}
              >
                {deviceFacets.map((facet) => (
                  <FacetFilter key={facet.label} exhaustive {...facet} />
                ))}
              </TableToolbar>
            )}

            {metric === "reports" ? (
              <Table
                inset
                containerClassName="min-h-0 flex-1 scroll-pt-12 scroll-pb-1 pb-1 data-[scrolled=true]:[&_th]:shadow-[0_1px_0_0_var(--border),0_10px_14px_-10px_rgba(3,6,10,0.45)]"
                /* Expanded gives the row air rather than a second line: every
                   field here already has a column of its own, so there is no
                   sub-line to unfold the way the Cases sheet unfolds one. */
                className={cn(
                  "table-fixed [&_td]:overflow-hidden",
                  /* A touched row is never shorter than the button in it,
                     whatever density the reader picks. */
                  touch && "[&_tbody_td]:h-12",
                  /* 24px between one column's ink and the next. The design
                     system pads a cell by 8, which puts 16 between two
                     columns -- fine for a table of short labels, too little
                     here, where most columns truncate and so run right up to
                     their own edge. The heading and mark rows are left out
                     by `:not([colspan])`: they span the table and set their
                     own padding, which a selector on every `td` would win
                     against on specificity. */
                  "[&_td:not([colspan])]:px-3 [&_th]:px-3",
                  /* `inset` wants 16 at the two outer edges, but its
                     selectors tie with the one above on specificity,
                     and a tie is settled by stylesheet order, which
                     is not ours to predict. Said again, one step
                     more specific, so the edge is 16 because we
                     said so. */
                  "[&_td:not([colspan]):first-child]:pl-4 [&_th:first-child]:pl-4",
                  "[&_td:not([colspan]):last-child]:pr-4 [&_th:last-child]:pr-4",
                  caseCompact ? "[&_td]:py-1.5" : "[&_td]:py-3",
                )}
              >
                <TableHeader className="[&_th]:bg-card [&_th]:sticky [&_th]:top-0 [&_th]:z-20 [&_th]:shadow-[0_1px_0_0_var(--border)] [&_th]:transition-shadow">
                  {/*
                    Sort only. The filtering moved to the bar above the table,
                    so a head here carries the one job the bar cannot do -- a
                    direction belongs to a column, and a column is where it is
                    read. The chip is the same chip the device list wears, so
                    the two heads still look like one family.
                  */}
                  <TableRow>
                    <SortHead
                      style={{ width: caseWidth.case }}
                      label="Case"
                      {...caseSortedBy("id")}
                    />
                    {caseView.shows("status") ? (
                      <SortHead
                        style={{ width: caseWidth.status }}
                        label="Status"
                        {...caseSortedBy("status")}
                      />
                    ) : null}
                    {caseView.shows("operator") ? (
                      <SortHead
                        style={{ width: caseWidth.operator }}
                        /* The plate under the name says the rest, and on a
                           tablet the long heading is wider than its
                           column. */
                        label={tablet ? "Operator" : "Operator / vehicle"}
                        {...caseSortedBy("provider")}
                      />
                    ) : null}
                    {caseView.shows("origin") ? (
                      <SortHead
                        style={{ width: caseWidth.origin }}
                        label="Reported by"
                        {...caseSortedBy("origin")}
                      />
                    ) : null}
                    {caseView.shows("open") ? (
                      <SortHead
                        style={{ width: caseWidth.open }}
                        label="Opened"
                        {...caseSortedBy("since")}
                      />
                    ) : null}
                    {showsOutcome ? (
                      <SortHead
                        style={{ width: caseWidth.outcome }}
                        label="Outcome"
                        {...caseSortedBy("outcome")}
                      />
                    ) : null}
                    <TableHead style={{ width: caseWidth.actions }}>
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cases.length === 0 ? (
                    <EmptyRow
                      span={caseSpan}
                      noun="reported devices"
                      narrowed={caseNarrowed}
                      onClear={clearCases}
                      clearLabel={caseClearLabel}
                    />
                  ) : (
                    casePiles.piles.map((pile) => {
                      const shut = casePiles.shut(pile.key);
                      return (
                        <React.Fragment key={pile.key}>
                          {pile.key === UNGROUPED ? null : (
                            <GroupHeadingRow
                              label={pile.label}
                              count={pile.rows.length}
                              span={caseSpan}
                              shut={shut}
                              onToggle={() => casePiles.toggle(pile.key)}
                            />
                          )}
                          {shut
                            ? null
                            : pile.rows.map((report) => {
                                const device = deviceByPlate[report.plate];
                                const style = styleOf(report.provider);
                                const on = picked?.plate === report.plate;
                                const OriginIcon =
                                  ORIGIN_ICON[report.origin] ?? UserRound;
                                return (
                                  <TableRow
                                    key={report.id}
                                    data-plate={report.plate}
                                    onClick={() =>
                                      device &&
                                      flyTo(device, {
                                        is: "case",
                                        id: report.id,
                                      })
                                    }
                                    className={cn(
                                      device && "cursor-pointer",
                                      on && "bg-primary/10 hover:bg-primary/10",
                                    )}
                                  >
                                    <TableCell>
                                      <span className="flex min-w-0 items-center gap-2.5">
                                        <ReasonTile
                                          reason={report.reason}
                                          size={caseCompact ? "sm" : "md"}
                                        />
                                        <Stack
                                          title={
                                            <Clipped text={report.reason} />
                                          }
                                          sub={report.id}
                                          compact={caseCompact}
                                        />
                                      </span>
                                    </TableCell>
                                    {caseView.shows("status") ? (
                                      <TableCell>
                                        <StatusBadge
                                          tone={REPORT_TONE[report.status]}
                                        >
                                          {report.status}
                                        </StatusBadge>
                                      </TableCell>
                                    ) : null}
                                    {caseView.shows("operator") ? (
                                      <TableCell className="whitespace-nowrap">
                                        <span className="flex items-center gap-2">
                                          <OperatorBadge
                                            color={style.color}
                                            logo={style.logo}
                                            logoKind={style.logoKind}
                                            size={caseCompact ? 24 : 32}
                                          />
                                          <Stack
                                            title={
                                              <Clipped text={report.provider} />
                                            }
                                            sub={report.plate}
                                            compact={caseCompact}
                                          />
                                        </span>
                                      </TableCell>
                                    ) : null}
                                    {caseView.shows("origin") ? (
                                      <TableCell className="whitespace-nowrap">
                                        <span className="flex min-w-0 items-center gap-1.5">
                                          <OriginIcon
                                            aria-hidden
                                            className="text-muted-foreground size-3.5 shrink-0"
                                          />
                                          <Clipped text={report.origin} />
                                        </span>
                                      </TableCell>
                                    ) : null}
                                    {caseView.shows("open") ? (
                                      <TableCell className="tabular-nums whitespace-nowrap">
                                        {agoLabel(report.since)}
                                      </TableCell>
                                    ) : null}
                                    {showsOutcome ? (
                                      <TableCell className="whitespace-nowrap">
                                        {report.outcome === null ? (
                                          <span className="text-muted-foreground">
                                            {caseCompact ? OPEN_CASE : "\u2014"}
                                          </span>
                                        ) : caseCompact ? (
                                          <Clipped text={report.outcome} />
                                        ) : (
                                          <Stack
                                            title={
                                              <Clipped text={report.outcome} />
                                            }
                                            sub={
                                              report.closed === null
                                                ? ""
                                                : `Closed ${agoLabel(report.closed)}`
                                            }
                                            compact={false}
                                          />
                                        )}
                                      </TableCell>
                                    ) : null}
                                    <TableCell>
                                      <Button
                                        variant="ghost"
                                        size="icon-sm"
                                        aria-label={`Centre the map on ${report.plate}`}
                                        className="pointer-coarse:size-11"
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          if (device) flyTo(device);
                                        }}
                                      >
                                        <Crosshair />
                                      </Button>
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                        </React.Fragment>
                      );
                    })
                  )}
                  <MoreRow
                    span={caseSpan}
                    remaining={caseWindow.remaining}
                    page={PAGE}
                    unit="case"
                    onMore={caseWindow.more}
                  />
                </TableBody>
              </Table>
            ) : (
              <Table
                inset
                containerClassName="min-h-0 flex-1 scroll-pt-12 scroll-pb-1 pb-1 data-[scrolled=true]:[&_th]:shadow-[0_1px_0_0_var(--border),0_10px_14px_-10px_rgba(3,6,10,0.45)]"
                className={cn(
                  "table-fixed [&_td]:overflow-hidden",
                  /* A touched row is never shorter than the button in it,
                     whatever density the reader picks. */
                  touch && "[&_tbody_td]:h-12",
                  /* The same gutter the Cases sheet uses; see there. */
                  "[&_td:not([colspan])]:px-3 [&_th]:px-3",
                  /* `inset` wants 16 at the two outer edges, but its
                     selectors tie with the one above on specificity,
                     and a tie is settled by stylesheet order, which
                     is not ours to predict. Said again, one step
                     more specific, so the edge is 16 because we
                     said so. */
                  "[&_td:not([colspan]):first-child]:pl-4 [&_th:first-child]:pl-4",
                  "[&_td:not([colspan]):last-child]:pr-4 [&_th:last-child]:pr-4",
                  deviceCompact ? "[&_td]:py-1.5" : "[&_td]:py-3",
                )}
              >
                <TableHeader className="[&_th]:bg-card [&_th]:sticky [&_th]:top-0 [&_th]:z-20 [&_th]:shadow-[0_1px_0_0_var(--border)] [&_th]:transition-shadow">
                  <TableRow>
                    <SortHead
                      style={{ width: deviceWidth.vehicle }}
                      label="Vehicle"
                      {...sortedBy("plate")}
                    />
                    {deviceView.shows("operator") ? (
                      <SortHead
                        style={{ width: deviceWidth.operator }}
                        label="Operator"
                        {...sortedBy("provider")}
                      />
                    ) : null}
                    {metric === "infringements" &&
                    deviceView.shows("regulation") ? (
                      <SortHead
                        style={{ width: deviceWidth.regulation }}
                        label="Regulation"
                        {...sortedBy("regulation")}
                      />
                    ) : null}
                    {deviceView.shows("status") ? (
                      <SortHead
                        style={{ width: deviceWidth.status }}
                        label="Current status"
                        {...sortedBy("status")}
                      />
                    ) : null}
                    {showsBattery ? (
                      <SortHead
                        style={{ width: deviceWidth.battery }}
                        label="Battery"
                        {...sortedBy("battery")}
                      />
                    ) : null}
                    {showsEvent ? (
                      <SortHead
                        style={{ width: deviceWidth.event }}
                        label="Last event"
                        {...sortedBy("since")}
                      />
                    ) : null}
                    {deviceView.shows("reported") ? (
                      <SortHead
                        style={{ width: deviceWidth.reported }}
                        label="Reported"
                        {...sortedBy("reported")}
                      />
                    ) : null}
                    <TableHead style={{ width: deviceWidth.actions }}>
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shown.length === 0 ? (
                    <EmptyRow
                      span={deviceSpan}
                      noun="devices"
                      narrowed={deviceNarrowed}
                      onClear={clearDevices}
                      clearLabel={deviceClearLabel}
                    />
                  ) : (
                    devicePiles.piles.map((pile) => {
                      const shut = devicePiles.shut(pile.key);
                      return (
                        <React.Fragment key={pile.key}>
                          {pile.key === UNGROUPED ? null : (
                            <GroupHeadingRow
                              label={pile.label}
                              count={pile.rows.length}
                              span={deviceSpan}
                              shut={shut}
                              onToggle={() => devicePiles.toggle(pile.key)}
                              /* Operator names are proper nouns and arrive
                                 cased; vehicle types and statuses arrive in
                                 the feed's own lower case. */
                              className="capitalize"
                            />
                          )}
                          {shut
                            ? null
                            : pile.rows.map((device) => {
                                const style = styleOf(device.provider);
                                const report = reportFor(device);
                                const zone = breachOf(device);
                                const battery = batteryOf(device);
                                const on = picked?.plate === device.plate;
                                return (
                                  <TableRow
                                    key={device.plate}
                                    data-plate={device.plate}
                                    onClick={() => flyTo(device)}
                                    className={cn(
                                      "cursor-pointer",
                                      on && "bg-primary/10 hover:bg-primary/10",
                                    )}
                                  >
                                    <TableCell className="whitespace-nowrap">
                                      <span className="flex min-w-0 items-center gap-2.5">
                                        <TypeTile
                                          type={device.type}
                                          size={deviceCompact ? "sm" : "md"}
                                        />
                                        <Stack
                                          title={
                                            <span className="tabular-nums">
                                              {device.plate}
                                            </span>
                                          }
                                          sub={
                                            <span className="capitalize">
                                              {device.type}
                                            </span>
                                          }
                                          compact={deviceCompact}
                                        />
                                      </span>
                                    </TableCell>
                                    {deviceView.shows("operator") ? (
                                      <TableCell className="whitespace-nowrap">
                                        <span className="flex items-center gap-2">
                                          <OperatorBadge
                                            color={style.color}
                                            logo={style.logo}
                                            logoKind={style.logoKind}
                                            size={deviceCompact ? 24 : 32}
                                          />
                                          <Clipped text={device.provider} />
                                        </span>
                                      </TableCell>
                                    ) : null}
                                    {metric === "infringements" &&
                                    deviceView.shows("regulation") ? (
                                      <TableCell className="whitespace-nowrap">
                                        <span className="flex min-w-0 items-center gap-2.5">
                                          <RuleTile
                                            kind={
                                              ZONE_RULE[zone ?? ""] ??
                                              "No parking"
                                            }
                                            size={deviceCompact ? "sm" : "md"}
                                          />
                                          {/* The rule first and the place
                                              under it: two rows breaching the
                                              same rule are the same job, and
                                              the street only says which van.
                                              On one line there is room for
                                              one of them, and it is the
                                              street -- the tile beside it is
                                              already saying the rule. */}
                                          {deviceCompact ? (
                                            <Clipped
                                              text={placeOf(zone ?? "")}
                                            />
                                          ) : (
                                            <Stack
                                              title={
                                                <Clipped
                                                  text={
                                                    ZONE_RULE[zone ?? ""] ??
                                                    "No parking"
                                                  }
                                                />
                                              }
                                              sub={
                                                <Clipped
                                                  text={placeOf(zone ?? "")}
                                                />
                                              }
                                              compact={false}
                                            />
                                          )}
                                        </span>
                                      </TableCell>
                                    ) : null}
                                    {deviceView.shows("status") ? (
                                      <TableCell className="whitespace-nowrap">
                                        <StatusBadge
                                          tone={
                                            BUCKET_TONE[
                                              STATUS_BUCKET[device.status]
                                            ]
                                          }
                                          icon={React.createElement(
                                            STATUS_ICON[device.status] ??
                                              Activity,
                                          )}
                                        >
                                          {device.status}
                                        </StatusBadge>
                                      </TableCell>
                                    ) : null}
                                    {showsBattery ? (
                                      <TableCell className="whitespace-nowrap">
                                        <span className="text-sm font-medium tabular-nums">
                                          <BatteryBar
                                            percent={battery}
                                            width={tablet ? 36 : 60}
                                          />
                                        </span>
                                      </TableCell>
                                    ) : null}
                                    {showsEvent ? (
                                      <TableCell className="whitespace-nowrap">
                                        <Stack
                                          title={
                                            <Clipped
                                              text={eventLabel(device.event)}
                                            />
                                          }
                                          sub={
                                            <span className="tabular-nums">
                                              {agoLabel(device.since)}
                                            </span>
                                          }
                                          compact={deviceCompact}
                                        />
                                      </TableCell>
                                    ) : null}
                                    {deviceView.shows("reported") ? (
                                      <TableCell className="whitespace-nowrap">
                                        {report ? (
                                          <span className="flex min-w-0 items-center gap-1.5">
                                            <span
                                              aria-hidden
                                              className="size-2 shrink-0 rounded-full"
                                              style={{
                                                backgroundColor: styleOf(
                                                  report.reason,
                                                ).color,
                                              }}
                                            />
                                            <Clipped text={report.reason} />
                                          </span>
                                        ) : (
                                          <span className="text-muted-foreground">
                                            {"\u2014"}
                                          </span>
                                        )}
                                      </TableCell>
                                    ) : null}
                                    <TableCell>
                                      <span className="flex items-center gap-0.5">
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          data-slot="control-device-link"
                                          className="pointer-coarse:size-11"
                                          aria-label={`Show ${device.plate} on the map`}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            flyTo(device);
                                          }}
                                        >
                                          <Crosshair />
                                        </Button>
                                        {tablet ? null : (
                                          <Button
                                            variant="ghost"
                                            size="icon"
                                            className="pointer-coarse:size-11"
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
                                        )}
                                      </span>
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                        </React.Fragment>
                      );
                    })
                  )}
                  <MoreRow
                    span={deviceSpan}
                    remaining={deviceWindow.remaining}
                    page={PAGE}
                    unit="device"
                    onMore={deviceWindow.more}
                  />
                </TableBody>
              </Table>
            )}
          </TableCard>
        </div>
      </div>
    </div>
  );
}

/** Where the fleet is, for the one line of a card that says so. */
const CITY = "Lisbon, Portugal";

/**
 * Which photograph stands for which vehicle, by operator and type.
 *
 * A picture of the MODEL, not of this unit -- there is no camera on a
 * scooter -- so it is keyed `"Operator/type"` and nothing finer. A pairing
 * with no entry draws the type's glyph rather than another operator's
 * vehicle, because a wrong picture is read as a right one. So does an entry
 * whose file does not load.
 *
 * It ships empty. The photographs a fleet card wants are the operators' own
 * press pictures of their vehicles, which are theirs and not this registry's
 * to hand out, and a registry block has no way to carry a binary with it in
 * any case. A product fills this from wherever it keeps its vehicle models:
 *
 *   "Lime/scooter": "/vehicles/lime-scooter.jpg"
 */
const VEHICLE_PHOTO: Record<string, string> = {};

/* -------------------------------------------------------------------------- */
/* The layers panel's own two pieces                                            */
/* -------------------------------------------------------------------------- */

/**
 * One device, opened from its dot or its row.
 *
 * Cityscope's own card, rearranged rather than copied: a picture of the
 * vehicle, then what it is, then the handful of fields somebody rings up
 * about. Three departures from it, each for a reason.
 *
 * The photo is a glyph. The product shows a stock press shot of the model,
 * which looks precise and is not -- it is the operator's marketing photo of
 * *a* moped, not of GW436YZ -- and this repository is public, so a borrowed
 * product shot is the wrong thing to commit besides. The device-type glyph
 * says the same true thing.
 *
 * No coloured band. The product fills the title strip with a marketing
 * purple that belongs to no part of the product's own palette; the operator's
 * badge already carries the one colour on this card that means something,
 * which is the colour its dot is drawn in.
 *
 * No bell. The product puts an alert button here and this block has no
 * alerts to raise, and a control that does nothing is worse than an absent
 * one -- the two here both work.
 */
/**
 * The band under the header, and the two colours it is drawn in.
 *
 * The prototype gave each card a `color` and a `bg` -- a bright ink on a
 * dark wash of the same hue -- and hung the headline state on them. Here
 * those come off the status's own tone rather than being written per card,
 * so a vehicle that is in maintenance is the same violet in the band, in the
 * table and in the key under the map.
 */
/*
 * `ink` is for the GLYPH, not for the words. A tone's colour on a wash of
 * itself is 4.1:1 in the light theme and 3.1:1 in the dark one -- enough for
 * an icon, which needs 3, and short of the 4.5 a word needs. So the wash and
 * the glyph carry the colour and the words are the foreground. The `-ink`
 * tokens are the ones that lighten in the dark theme; warning has none.
 */
const SIGNAL_TONE: Record<StatusTone, { ink: string; wash: string }> = {
  success: { ink: "text-success-ink", wash: "bg-success/15" },
  warning: { ink: "text-warning", wash: "bg-warning/15" },
  info: { ink: "text-info-ink", wash: "bg-info/15" },
  destructive: { ink: "text-destructive-ink", wash: "bg-destructive/15" },
  neutral: { ink: "text-muted-foreground", wash: "bg-muted" },
};

/**
 * The card, built to the prototype.
 *
 * The chrome bar that used to sit above the picture is gone: the two round
 * controls ride on the photograph itself, Street View at one corner and the
 * close at the other, which is what the prototype does and what gives the
 * card its 216px of picture. Under it the order is fixed -- who, then the
 * one state worth saying in colour, then the readings, then a drawer of the
 * things you only want when you are already looking.
 *
 * The colours are the design system's, not the prototype's literals: this
 * card stands on a Vianova screen that has a light theme, and a hard-coded
 * #181c23 is a card that works in exactly one of them.
 */
function DevicePanel({
  device,
  style,
  reasonColor,
  report,
  breach,
  face,
  shown,
  onFace,
  onFile,
  onSettle,
  onClose,
}: {
  device: Device;
  style: CategoryStyle;
  /** The colour this vehicle's report is drawn in, if it has one. */
  reasonColor: string;
  report: Report | null;
  breach: string | null;
  face: Face;
  /** The case the case face is showing: not always this vehicle's latest. */
  shown: Report | null;
  onFace: (next: Face) => void;
  /** Files the report and answers with its case number. */
  onFile: (draft: ReportDraft) => string;
  onSettle: (
    id: string,
    status: "Resolved" | "Rejected",
    outcome: ReportOutcome,
    note: string,
  ) => void;
  onClose: () => void;
}) {
  const [street, setStreet] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const details = React.useId();
  /* What just happened, for somebody who cannot see the face turn. */
  const [said, setSaid] = React.useState("");
  /*
   * Coming back from the form puts the reader where they left.
   *
   * Only when they came back by the form's own Back or Cancel: the face also
   * returns to the card when another vehicle is picked on the map or in the
   * table, and taking the focus then would pull it out of the table from
   * under the hand that is in it.
   */
  const action = React.useRef<HTMLButtonElement | null>(null);
  const returning = React.useRef(false);
  React.useEffect(() => {
    if (face.is !== "card" || !returning.current) return;
    returning.current = false;
    action.current?.focus({ preventScroll: true });
  }, [face.is]);
  const back = () => {
    returning.current = true;
    onFace(CARD);
  };
  const openCase = report?.status === "Open report" ? report : null;
  /*
   * Opening the drawer brings it into view.
   *
   * The body scrolls under a pinned foot, so pressing `Details` can reveal
   * rows that are below the fold and leave the reader looking at the same
   * screen as before, wondering what the press did. The scroll is `nearest`
   * so a drawer that already fits is left alone.
   */
  const drawer = React.useRef<HTMLDListElement | null>(null);
  React.useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      drawer.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);
  const Icon = TYPE_ICON[device.type];
  const stocked = VEHICLE_PHOTO[`${device.provider}/${device.type}`];
  /* A photograph is a file beside the page, and a project that installed
     this block has not got it. One that does not load is treated as one
     that was never there: the glyph, not a broken-image frame. */
  const [missing, setMissing] = React.useState<string | null>(null);
  const photo = stocked && stocked !== missing ? stocked : undefined;
  const bucket = bucketOf(device);
  const tone = SIGNAL_TONE[BUCKET_TONE[bucket]];
  const Signal = STATUS_ICON[device.status] ?? Activity;
  const battery = batteryOf(device);

  /* The prototype's two list shapes: a reading with a glyph beside its name,
     and a plain pair in the drawer. */
  const reading = (
    Glyph: LucideIcon,
    label: string,
    value: React.ReactNode,
  ) => (
    <div
      key={label}
      className="flex min-h-9 items-center justify-between gap-2 text-sm"
    >
      <dt className="text-muted-foreground flex shrink-0 items-center gap-2">
        <Glyph aria-hidden className="size-4 shrink-0" strokeWidth={1.7} />
        {label}
      </dt>
      <dd className="min-w-0 truncate text-right font-medium tabular-nums">
        {value}
      </dd>
    </div>
  );
  const pair = (label: string, value: React.ReactNode) => (
    <div
      key={label}
      className="flex min-h-9 items-center justify-between gap-2 text-sm"
    >
      <dt className="text-muted-foreground shrink-0">{label}</dt>
      <dd className="max-w-[65%] text-right font-medium break-words">
        {value}
      </dd>
    </div>
  );

  return (
    <article
      aria-label={`${device.plate}, ${device.provider} ${device.type}`}
      /*
       * No corners, no border, no shadow, and no height of its own.
       *
       * The panel it sits in draws all of that and is the thing that is
       * bounded -- by the gutter above and the stepper's band below. The
       * card fills what it is given and decides what gives way inside it.
       */
      className="border-border bg-card text-card-foreground relative flex min-h-0 w-full flex-1 flex-col"
    >
      <p role="status" className="sr-only">
        {said}
      </p>
      {face.is === "report" ? (
        <ReportForm
          key={device.plate}
          device={device}
          style={style}
          breach={breach}
          onBack={back}
          onClose={onClose}
          onSend={(draft) => {
            const id = onFile(draft);
            setSaid(`Report ${id} sent to ${device.provider}.`);
          }}
        />
      ) : face.is === "case" && shown ? (
        <CaseFace
          key={shown.id}
          report={shown}
          device={device}
          style={style}
          breach={breach}
          /* A vehicle with a case open cannot be reported again: the case
             that exists is the way on. */
          canReport={openCase === null}
          fresh={face.fresh === true}
          onBack={back}
          onClose={onClose}
          onSettle={(status, outcome, note) => {
            onSettle(shown.id, status, outcome, note);
            setSaid(
              status === "Resolved"
                ? `Report ${shown.id} resolved.`
                : `Report ${shown.id} rejected.`,
            );
          }}
          onReportAgain={() => onFace({ is: "report" })}
        />
      ) : (
        <>
          {/* The picture, and the only two controls that ride on it. */}
          {/*
           * Everything above the actions scrolls; the actions do not.
           *
           * The panel is as tall as the map lets it be, and on a short window
           * that is less than the card wants. Scrolling the whole card put
           * `Report device` below the fold, which is the one control somebody
           * opened the vehicle to press. So the foot is pinned and the reading
           * above it gives way instead.
           */}
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            {/*
             * The picture, shorter than the card used to draw it.
             *
             * 216 is right for a card that has a whole column to stand in. On the
             * map the panel has the height between the gutter and the stepper,
             * and every pixel the photograph takes there is a pixel off the
             * bottom of the card -- which is where `Report device` is. A picture
             * of the model is for recognising a vehicle, not for studying it, and
             * it does that job at 150 just as well.
             *
             * And it is the first thing to give way. In a short frame -- the
             * docs page draws this block 760px tall -- the card has less room
             * than it wants, and what should be lost to that is picture, not the
             * battery reading under it. So the photograph may shrink to a strip
             * before anything scrolls. The Street View face is words and a link,
             * which a strip would cut in half, so that one holds its height.
             */}
            <div
              className={cn(
                "bg-muted relative h-[150px] overflow-hidden",
                street ? "shrink-0" : "min-h-16 shrink",
              )}
            >
              {street ? (
                /*
                 * The panorama is not embedded: the Maps Embed API is not enabled
                 * on the key this project uses. Rather than draw a frame that
                 * cannot load, the card says where the vehicle is and hands the
                 * reader to Google, which costs no key and no quota. The link
                 * carries a coordinate and nothing else.
                 */
                <div className="flex h-full flex-col items-center justify-center gap-1 px-4 text-center">
                  <PersonStanding
                    aria-hidden
                    className="text-primary mb-1 size-10"
                    strokeWidth={1.4}
                  />
                  <span className="font-mono text-sm font-medium">
                    {device.position[1].toFixed(5)},{" "}
                    {device.position[0].toFixed(5)}
                  </span>
                  <span className="text-muted-foreground text-sm">{CITY}</span>
                  <a
                    href={`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${device.position[1]}%2C${device.position[0]}`}
                    target="_blank"
                    rel="noreferrer"
                    className="bg-foreground text-background focus-visible:ring-ring pointer-coarse:min-h-11 mt-3 inline-flex max-w-full items-center gap-2 rounded-full px-4 py-2 text-sm font-medium focus-visible:ring-2 focus-visible:outline-none"
                  >
                    Open in Google Maps
                    <ExternalLink className="size-4 shrink-0" aria-hidden />
                  </a>
                </div>
              ) : photo ? (
                <img
                  src={photo}
                  onError={() => setMissing(photo)}
                  alt={`${device.provider} ${device.type}`}
                  draggable={false}
                  className="h-full w-full object-cover"
                />
              ) : (
                /* No photograph for this pairing, so the glyph says the true thing
             rather than a near-enough picture of somebody else's vehicle. */
                <span className="flex h-full items-center justify-center">
                  <Icon
                    className="text-muted-foreground/70 size-20"
                    strokeWidth={1.1}
                  />
                </span>
              )}
              {/* The prototype's fade, so the picture hands over to the card
            rather than stopping at a line. */}
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(0,0,0,.1), transparent 25%, transparent 84%, var(--card) 100%)",
                }}
              />
              {/*
               * The position, copyable from the picture.
               *
               * It is already in the drawer, two clicks down, and in the row's
               * action column. But the coordinate is what somebody reads out on
               * the phone to the operator or pastes into a message, and this is
               * the moment they are looking at the vehicle. The drawer keeps its
               * copy for the reader who is working through the details; this one
               * is for the reader who opened the card to get one thing.
               */}
              <MediaCopyButton
                value={`${device.position[1].toFixed(5)}, ${device.position[0].toFixed(5)}`}
                label={`Copy ${device.plate}'s position`}
                className="left-4"
              />
              <MediaButton
                icon={PersonStanding}
                label={street ? "Show the photograph" : "Street View"}
                pressed={street}
                onClick={() => setStreet((on) => !on)}
                /* One button and a gap along: 36 + 8, or 44 + 8 where the
               buttons are a thumb's size. */
                className="left-15 pointer-coarse:left-17"
              />
              <MediaButton
                icon={X}
                label={`Close ${device.plate}`}
                onClick={onClose}
                className="right-4"
              />
            </div>

            {/* Who it is. The plate is the biggest thing on the card because it is
          what a dispatcher says out loud. */}
            <header className="flex items-center gap-3 px-4 pt-2 pb-3">
              <OperatorBadge
                color={style.color}
                logo={style.logo}
                logoKind={style.logoKind}
                size={42}
              />
              {/*
               * The plate, and nothing under it.
               *
               * "Voi &middot; Scooter" was two facts the card had already given:
               * the operator is the logo in the badge to its left, and the type
               * is the vehicle in the photograph above it. A caption naming what
               * is in the picture is the oldest redundancy there is, and this
               * one cost a line of a panel whose scarcest thing is height --
               * the photo is the first thing cut when the card is long.
               */}
              <div className="min-w-0 flex-1">
                <h2 className="flex items-center gap-0.5 text-lg leading-6 font-semibold tracking-tight">
                  <span className="truncate">{device.plate}</span>
                  <CopyButton
                    size="icon"
                    className="pointer-coarse:size-11"
                    value={device.plate}
                    label={`Copy ${device.plate}`}
                  />
                </h2>
              </div>
            </header>

            {/* The one state worth saying in colour, and how long it has been so. */}
            <div
              className={cn(
                "text-foreground mx-4 flex min-h-10 items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold",
                tone.wash,
              )}
            >
              <Signal
                aria-hidden
                className={cn("size-5 shrink-0", tone.ink)}
                strokeWidth={2}
              />
              <span className="truncate">{device.status}</span>
              <span className="ml-auto flex shrink-0 items-center gap-1.5 text-xs font-medium whitespace-nowrap">
                <span
                  aria-hidden
                  className={cn("size-1.5 rounded-full bg-current", tone.ink)}
                />
                {agoLabel(device.since)}
              </span>
            </div>

            <dl className="px-4 py-2">
              {breach
                ? reading(
                    Shield,
                    "Regulation",
                    <span className="text-destructive-ink">{breach}</span>,
                  )
                : null}
              {report
                ? reading(
                    Flag,
                    "Reported",
                    /* The reading is also the way to the case, closed or open:
                   the foot of the card only goes to one that is open. The
                   ring is drawn inside, because the cell clips; and the
                   nudge to the edge is a transform, because a negative
                   margin takes its 8px out of the reason's own width. */
                    <button
                      type="button"
                      aria-label={`${report.reason}, view report ${report.id}`}
                      onClick={() => onFace({ is: "case", id: report.id })}
                      className="hover:bg-muted focus-visible:ring-ring pointer-coarse:min-h-11 ml-auto flex min-h-9 max-w-full translate-x-2 items-center gap-1.5 rounded-lg px-2 focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
                    >
                      <span
                        aria-hidden
                        className="size-2 shrink-0 rounded-full"
                        style={{ backgroundColor: reasonColor }}
                      />
                      <span className="truncate">{report.reason}</span>
                      <ChevronRight
                        aria-hidden
                        className="text-muted-foreground size-4 shrink-0"
                      />
                    </button>,
                  )
                : null}
              {reading(Battery, "Battery", <BatteryBar percent={battery} />)}
              {reading(Activity, "Last event", eventLabel(device.event))}
            </dl>

            {/* The drawer: the things you want once you are already looking, and
          not before. */}
            <dl
              ref={drawer}
              id={details}
              hidden={!open}
              className="border-border bg-muted/40 border-t px-4 py-2"
            >
              {pair("Status changed", `${sinceLabel(device.since)} ago`)}
              {pair(
                "Event type",
                <span className="font-mono text-xs">{device.event}</span>,
              )}
              {pair("Operator", device.provider)}
              {pair(
                "Position",
                <span className="inline-flex items-center gap-1">
                  <span className="font-mono text-xs">
                    {device.position[1].toFixed(5)},{" "}
                    {device.position[0].toFixed(5)}
                  </span>
                  <CopyButton
                    size="icon"
                    className="pointer-coarse:size-11"
                    value={`${device.position[1]}, ${device.position[0]}`}
                    label="Copy the position"
                  />
                </span>,
              )}
            </dl>
          </div>

          <footer className="border-border flex shrink-0 items-center justify-between border-t p-4">
            <button
              type="button"
              aria-expanded={open}
              aria-controls={details}
              onClick={() => setOpen((on) => !on)}
              className="text-muted-foreground hover:text-foreground hover:bg-muted focus-visible:ring-ring -ml-2.5 flex h-11 items-center gap-2 rounded-lg px-2.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
            >
              Details
              <ChevronDown
                aria-hidden
                className={cn(
                  "size-[18px] transition-transform",
                  open && "rotate-180",
                )}
              />
            </button>
            {/*
             * One action, and it is never a dead end.
             *
             * A vehicle with a case open cannot be reported a second time, and
             * the button does not go grey to say so: it becomes the way to the
             * case that is already there.
             */}
            <button
              ref={action}
              type="button"
              onClick={() =>
                onFace(
                  openCase ? { is: "case", id: openCase.id } : { is: "report" },
                )
              }
              className="bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:ring-ring flex h-11 min-w-44 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none"
            >
              <Flag aria-hidden className="size-[18px]" />
              {openCase ? "View report" : "Report device"}
            </button>
          </footer>
        </>
      )}
    </article>
  );
}

/** The bar the form and the case share: back to the card, a name, close. */
function FaceHead({
  title,
  plate,
  onBack,
  onClose,
}: {
  title: string;
  plate: string;
  onBack: () => void;
  onClose: () => void;
}) {
  /* The face has just replaced what the reader was looking at, so the
     reading starts at its name. */
  const heading = React.useRef<HTMLHeadingElement | null>(null);
  React.useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  return (
    <header className="border-border flex shrink-0 items-center gap-1 border-b p-2">
      <Button
        variant="ghost"
        size="icon"
        className="size-11 shrink-0"
        aria-label={`Back to ${plate}`}
        onClick={onBack}
      >
        <ArrowLeft />
      </Button>
      <h2
        ref={heading}
        tabIndex={-1}
        className="min-w-0 flex-1 truncate text-base font-semibold tracking-tight outline-none"
      >
        {title}
      </h2>
      <Button
        variant="ghost"
        size="icon"
        className="size-11 shrink-0"
        aria-label={`Close ${plate}`}
        onClick={onClose}
      >
        <X />
      </Button>
    </header>
  );
}

/** The vehicle a face is about, in one line and a caption. */
function FaceVehicle({
  device,
  style,
  breach,
}: {
  device: Device;
  style: CategoryStyle;
  breach: string | null;
}) {
  return (
    <div className="bg-muted/50 flex items-center gap-3 rounded-lg p-3">
      <OperatorBadge
        color={style.color}
        logo={style.logo}
        logoKind={style.logoKind}
        size={32}
      />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{device.plate}</p>
        <p className="text-muted-foreground truncate text-xs">
          {device.provider} · <span className="capitalize">{device.type}</span>
          {breach ? ` · ${breach}` : ""}
        </p>
      </div>
    </div>
  );
}

/** A question with one answer, as rows a thumb can hit. */
function ChoiceRows<T extends string>({
  labelledBy,
  describedBy,
  value,
  onChange,
  options,
  lead,
  invalid,
  groupRef,
}: {
  labelledBy: string;
  describedBy?: string;
  value: T | "";
  onChange: (next: T) => void;
  options: readonly T[];
  lead?: (option: T) => React.ReactNode;
  invalid?: boolean;
  groupRef?: React.Ref<HTMLDivElement>;
}) {
  return (
    <RadioGroup
      ref={groupRef}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-required
      aria-invalid={invalid || undefined}
      value={value}
      onValueChange={(next) => onChange(next as T)}
      className="gap-0"
    >
      {options.map((option) => (
        <label
          key={option}
          className="hover:bg-muted/60 -mx-2 flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm"
        >
          <RadioGroupItem value={option} />
          {lead?.(option)}
          <span className="min-w-0 flex-1 truncate">{option}</span>
        </label>
      ))}
    </RadioGroup>
  );
}

/** How many photographs one report can carry. */
const PHOTO_LIMIT = 5;

/**
 * The report form.
 *
 * Three questions, because the vehicle answers the rest: who runs it, what
 * it is and where it stands all come from the thing that was picked. Nobody
 * types an operator's address into this.
 *
 * It stands where the card stood rather than in a dialog over the screen, so
 * the vehicle stays in view on the map while somebody says what is wrong
 * with it -- which on a phone, in the street, is the vehicle in front of them.
 */
function ReportForm({
  device,
  style,
  breach,
  onBack,
  onClose,
  onSend,
}: {
  device: Device;
  style: CategoryStyle;
  breach: string | null;
  onBack: () => void;
  onClose: () => void;
  onSend: (draft: ReportDraft) => void;
}) {
  const [reason, setReason] = React.useState<ReportReason | "">("");
  const [comment, setComment] = React.useState("");
  const [photos, setPhotos] = React.useState<string[]>([]);
  const [tried, setTried] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const id = React.useId();
  const file = React.useRef<HTMLInputElement | null>(null);
  const group = React.useRef<HTMLDivElement | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  /* A photograph that is picked and then not sent is a blob nobody will
     ever ask for again. The ones that are sent belong to the case. */
  const held = React.useRef<string[]>([]);
  held.current = photos;
  const sent = React.useRef(false);
  React.useEffect(
    () => () => {
      clearTimeout(timer.current);
      if (!sent.current)
        held.current.forEach((url) => URL.revokeObjectURL(url));
    },
    [],
  );

  const missing = tried && !reason;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (!reason) {
      group.current
        ?.querySelector<HTMLElement>('[role="radio"]')
        ?.focus({ preventScroll: false });
      return;
    }
    setSending(true);
    /* Stands in for the round trip, so the pending state is a screen
       somebody has seen rather than one that only exists in production. */
    timer.current = setTimeout(() => {
      sent.current = true;
      onSend({ reason, comment: comment.trim(), photos });
    }, 600);
  };

  return (
    <form
      data-slot="control-report-form"
      onSubmit={submit}
      noValidate
      className="flex min-h-0 flex-1 flex-col"
    >
      <FaceHead
        title="Report device"
        plate={device.plate}
        onBack={onBack}
        onClose={onClose}
      />
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
        <FaceVehicle device={device} style={style} breach={breach} />

        {/*
         * The error stands under the question, not under the answers.
         *
         * The panel is short on a desk and the six rows run past its fold,
         * so a message below them is one the reader has to scroll to find
         * out why nothing was sent. And the field is not marked invalid as a
         * whole: that turns all six answers red, which reads as six wrong
         * answers rather than one missing.
         */}
        <Field className="gap-1">
          <FieldTitle id={`${id}-reason`}>What is wrong?</FieldTitle>
          {missing ? (
            <FieldError id={`${id}-reason-error`}>Choose a reason.</FieldError>
          ) : null}
          <ChoiceRows
            groupRef={group}
            labelledBy={`${id}-reason`}
            describedBy={missing ? `${id}-reason-error` : undefined}
            value={reason}
            onChange={setReason}
            options={REPORT_REASONS}
            invalid={missing}
            /* The glyph the map draws this reason with, so the answer and
               the mark it will become are the same thing to the eye. */
            lead={(option) => <ReasonTile reason={option} size="sm" />}
          />
        </Field>

        <Field>
          <FieldLabel htmlFor={`${id}-comment`}>Comment (optional)</FieldLabel>
          <Textarea
            id={`${id}-comment`}
            rows={3}
            maxLength={500}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            aria-describedby={`${id}-comment-help`}
          />
          <FieldDescription id={`${id}-comment-help`}>
            {device.provider} reads this in the e-mail.
          </FieldDescription>
        </Field>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">Photo (optional)</span>
          {photos.length ? (
            <ul className="flex flex-wrap gap-3 pt-2">
              {photos.map((url, index) => (
                <li key={url} className="relative">
                  <img
                    src={url}
                    alt={`Photo ${index + 1} of ${photos.length}`}
                    className="border-border size-16 rounded-lg border object-cover"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    /* 28px to look at and 44 to hit: the reach is a
                       pseudo-element, so the thumbnail keeps its corner. */
                    className="bg-card absolute -top-2 -right-2 size-7 rounded-full before:absolute before:-inset-2"
                    aria-label={`Remove photo ${index + 1}`}
                    onClick={() => {
                      URL.revokeObjectURL(url);
                      setPhotos((all) => all.filter((other) => other !== url));
                    }}
                  >
                    <X />
                  </Button>
                </li>
              ))}
            </ul>
          ) : null}
          <input
            ref={file}
            type="file"
            accept="image/*"
            /* The rear camera on a phone, the file picker on a desk. */
            capture="environment"
            multiple
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(event) => {
              const picked = [...(event.target.files ?? [])].map((one) =>
                URL.createObjectURL(one),
              );
              setPhotos((all) => {
                const kept = [...all, ...picked];
                kept
                  .slice(PHOTO_LIMIT)
                  .forEach((url) => URL.revokeObjectURL(url));
                return kept.slice(0, PHOTO_LIMIT);
              });
              event.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="outline"
            className="h-11 self-start"
            disabled={photos.length >= PHOTO_LIMIT}
            onClick={() => file.current?.click()}
          >
            <Camera data-icon="inline-start" />
            {photos.length >= PHOTO_LIMIT
              ? `${PHOTO_LIMIT} of ${PHOTO_LIMIT} photos`
              : photos.length
                ? "Add another photo"
                : "Add a photo"}
          </Button>
        </div>
      </div>

      <footer className="border-border flex shrink-0 items-center gap-2 border-t p-4">
        <Button
          type="button"
          variant="outline"
          className="h-11 flex-1"
          onClick={onBack}
        >
          Cancel
        </Button>
        <Button type="submit" className="h-11 flex-1" disabled={sending}>
          {sending ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <Send data-icon="inline-start" />
          )}
          {sending ? "Sending" : `Send to ${device.provider}`}
        </Button>
      </footer>
    </form>
  );
}

/**
 * One case: what it is, what happened to it, and what can be done.
 *
 * The same content whichever way it was reached -- the card's own reading,
 * the foot of the card, or a row of the case list. The actions ask once, in
 * place of the reading, and then act: closing a case is one decision and it
 * gets the whole face to be made in.
 */
function CaseFace({
  report,
  device,
  style,
  breach,
  canReport,
  fresh,
  onBack,
  onClose,
  onSettle,
  onReportAgain,
}: {
  report: Report;
  device: Device;
  style: CategoryStyle;
  breach: string | null;
  canReport: boolean;
  /** Whether the one looking is the one who sent it, a moment ago. */
  fresh: boolean;
  onBack: () => void;
  onClose: () => void;
  onSettle: (
    status: "Resolved" | "Rejected",
    outcome: ReportOutcome,
    note: string,
  ) => void;
  onReportAgain: () => void;
}) {
  const [mode, setMode] = React.useState<"view" | "resolve" | "reject">("view");
  /*
   * Whether closing the case is on offer yet.
   *
   * Sending a report and closing it are two jobs, usually two people's and
   * always two moments: the one who reports a scooter across a ramp is not,
   * in the same breath, the one who finds it moved. So the case somebody has
   * just sent ends on Done, and says who it is waiting for. Closing it is
   * still one press away -- sometimes it is the same person, back from the
   * street -- but it is asked for, not offered. A case opened any other way
   * is being opened by somebody who came to deal with it, and has the two
   * answers under their thumb.
   */
  const [acting, setActing] = React.useState(!fresh);
  const resolveButton = React.useRef<HTMLButtonElement | null>(null);
  const asked = React.useRef(false);
  React.useEffect(() => {
    /* The button that was pressed has gone; the one it stood for takes the
       focus, so a keyboard is not dropped at the top of the page. */
    if (!acting || !asked.current) return;
    asked.current = false;
    resolveButton.current?.focus({ preventScroll: true });
  }, [acting]);
  const [outcome, setOutcome] = React.useState<ReportOutcome | "">("");
  const [note, setNote] = React.useState("");
  const [tried, setTried] = React.useState(false);
  const id = React.useId();
  const group = React.useRef<HTMLDivElement | null>(null);
  const open = report.status === "Open report";
  const OriginIcon = ORIGIN_ICON[report.origin] ?? UserRound;
  const missing = tried && mode === "resolve" && !outcome;

  const leave = () => {
    setMode("view");
    setOutcome("");
    setNote("");
    setTried(false);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (mode === "resolve") {
      if (!outcome) {
        group.current?.querySelector<HTMLElement>('[role="radio"]')?.focus();
        return;
      }
      onSettle("Resolved", outcome, note.trim());
    }
    if (mode === "reject")
      onSettle("Rejected", "Not an infringement", note.trim());
    leave();
  };

  const status = (
    <div className="flex flex-wrap items-center gap-2">
      <StatusBadge tone={REPORT_TONE[report.status]}>
        {report.status}
      </StatusBadge>
      <span className="text-muted-foreground text-sm">
        {open
          ? report.since < 1
            ? "Opened just now"
            : `Open for ${sinceLabel(report.since)}`
          : `Closed ${agoLabel(report.closed ?? 0)}`}
      </span>
    </div>
  );

  const what = (
    <div className="flex items-center gap-3">
      <ReasonTile reason={report.reason} size="md" />
      <p className="min-w-0 text-base leading-6 font-semibold tracking-tight">
        {report.reason}
      </p>
    </div>
  );

  if (mode !== "view")
    return (
      <form
        data-slot="control-case-form"
        onSubmit={submit}
        noValidate
        className="flex min-h-0 flex-1 flex-col"
      >
        <FaceHead
          title={
            mode === "resolve" ? `Resolve ${report.id}` : `Reject ${report.id}`
          }
          plate={device.plate}
          onBack={leave}
          onClose={onClose}
        />
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
          {what}
          {mode === "resolve" ? (
            <Field className="gap-1">
              <FieldTitle id={`${id}-outcome`}>How did it end?</FieldTitle>
              {missing ? (
                <FieldError id={`${id}-outcome-error`}>
                  Choose how it ended.
                </FieldError>
              ) : null}
              <ChoiceRows
                groupRef={group}
                labelledBy={`${id}-outcome`}
                describedBy={missing ? `${id}-outcome-error` : undefined}
                value={outcome}
                onChange={setOutcome}
                options={RESOLUTIONS}
                invalid={missing}
              />
            </Field>
          ) : (
            <p className="text-sm">
              Reject this report? It closes as not an infringement and stays in
              the history.
            </p>
          )}
          <Field>
            <FieldLabel htmlFor={`${id}-note`}>Comment (optional)</FieldLabel>
            <Textarea
              id={`${id}-note`}
              rows={3}
              maxLength={500}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </Field>
        </div>
        <footer className="border-border flex shrink-0 items-center gap-2 border-t p-4">
          <Button
            type="button"
            variant="outline"
            className="h-11 flex-1"
            onClick={leave}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant={mode === "reject" ? "destructive" : "default"}
            className="h-11 flex-1"
          >
            {mode === "resolve" ? "Mark resolved" : "Reject report"}
          </Button>
        </footer>
      </form>
    );

  const line = (label: string, value: React.ReactNode) => (
    <div className="flex min-h-9 items-center justify-between gap-3 text-sm">
      <dt className="text-muted-foreground shrink-0">{label}</dt>
      <dd className="flex min-w-0 items-center justify-end gap-1.5 text-right font-medium">
        {value}
      </dd>
    </div>
  );

  return (
    <div data-slot="control-case" className="flex min-h-0 flex-1 flex-col">
      <FaceHead
        title={`Report ${report.id}`}
        plate={device.plate}
        onBack={onBack}
        onClose={onClose}
      />
      {/*
       * The reading scrolls, and has nothing in it to tab to.
       *
       * The form's body is full of controls, so a keyboard reaches its far
       * end by walking them. This one is words and a timeline: without a
       * stop of its own the arrow keys have nowhere to land and the history
       * under the fold is for mouse users only.
       */}
      <div
        tabIndex={0}
        role="group"
        aria-label={`Report ${report.id}, details`}
        className="focus-visible:ring-ring flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
      >
        {fresh && open ? (
          <p
            data-slot="control-case-sent"
            className="bg-success/15 flex min-h-10 items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold"
          >
            <CircleCheck
              aria-hidden
              className="text-success-ink size-5 shrink-0"
              strokeWidth={2}
            />
            Sent to {report.provider}
          </p>
        ) : null}
        {status}
        {what}

        <dl>
          {line(
            "Operator",
            <>
              <OperatorBadge
                color={style.color}
                logo={style.logo}
                logoKind={style.logoKind}
                size={20}
              />
              <span className="truncate">{report.provider}</span>
            </>,
          )}
          {line(
            "Vehicle",
            <span className="truncate">
              <span className="capitalize">{report.type}</span> · {report.plate}
            </span>,
          )}
          {line(
            "Reported",
            <>
              <OriginIcon
                aria-hidden
                className="text-muted-foreground size-4 shrink-0"
              />
              <span className="truncate">
                {agoLabel(report.since)} · {report.origin}
              </span>
            </>,
          )}
          {breach
            ? line(
                "Regulation",
                <span className="text-destructive-ink truncate">{breach}</span>,
              )
            : null}
        </dl>

        {report.comment ? (
          <blockquote className="border-border text-muted-foreground border-l-2 pl-3 text-sm">
            {report.comment}
          </blockquote>
        ) : null}

        {report.photos?.length ? (
          <ul className="flex flex-wrap gap-2">
            {report.photos.map((url, index) => (
              <li key={url}>
                <img
                  src={url}
                  alt={`Photo ${index + 1} of ${report.photos?.length ?? 0}`}
                  className="border-border size-20 rounded-lg border object-cover"
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground text-sm">
            No photo was attached.
          </p>
        )}

        <section
          aria-labelledby={`${id}-history`}
          className="flex flex-col gap-2"
        >
          <h3 id={`${id}-history`} className="text-sm font-medium">
            What happened
          </h3>
          {/* Newest first, so how the case stands is the first thing read. */}
          <Timeline>
            {open ? (
              /* Whose move it is. An operator that reported its own
                 vehicle is the one everybody is waiting for too. */
              <TimelineItem
                tone="warning"
                title={`Waiting for ${report.provider}`}
                time="Not answered yet"
              />
            ) : (
              <TimelineItem
                tone={REPORT_TONE[report.status]}
                title={`${report.status} · ${report.outcome ?? ""}`}
                time={agoLabel(report.closed ?? 0)}
              >
                {report.note ? (
                  <span className="text-muted-foreground">{report.note}</span>
                ) : null}
              </TimelineItem>
            )}
            {/* An operator that reports its own vehicle has not been sent
                anything: it already knows. */}
            {report.origin === "Operator" ? null : (
              <TimelineItem
                tone="info"
                title={`Sent to ${report.provider}`}
                time={agoLabel(report.since)}
              />
            )}
            <TimelineItem
              title={ORIGIN_PHRASE[report.origin] ?? "Reported"}
              time={agoLabel(report.since)}
            />
          </Timeline>
        </section>
      </div>

      <footer className="border-border flex shrink-0 items-center gap-2 border-t p-4">
        {open && !acting ? (
          <>
            <Button
              variant="outline"
              className="h-11 flex-1"
              onClick={() => {
                asked.current = true;
                setActing(true);
              }}
            >
              Update status
            </Button>
            <Button className="h-11 flex-1" onClick={onBack}>
              Done
            </Button>
          </>
        ) : open ? (
          <>
            <Button
              variant="outline"
              className="h-11 flex-1"
              onClick={() => setMode("reject")}
            >
              Reject
            </Button>
            <Button
              ref={resolveButton}
              className="h-11 flex-1"
              onClick={() => setMode("resolve")}
            >
              <Check data-icon="inline-start" />
              Resolve
            </Button>
          </>
        ) : canReport ? (
          <>
            <p className="text-muted-foreground min-w-0 flex-1 text-sm">
              Closed. A new report opens a new case.
            </p>
            <Button
              variant="outline"
              className="h-11 shrink-0"
              onClick={onReportAgain}
            >
              <Flag data-icon="inline-start" />
              Report again
            </Button>
          </>
        ) : (
          <p className="text-muted-foreground text-sm">
            Closed. This vehicle has a newer report open.
          </p>
        )}
      </footer>
    </div>
  );
}

/** One of the two round controls that ride on the photograph. */
function MediaButton({
  icon: Glyph,
  label,
  pressed,
  onClick,
  className,
}: {
  icon: LucideIcon;
  label: string;
  pressed?: boolean;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      {...(pressed === undefined ? {} : { "aria-pressed": pressed })}
      className={cn(
        /* A dark disc with a pale rim, as the prototype has it: the card
           cannot know whether the corner of the photograph behind it is sky
           or tarmac, so the control carries its own contrast either way. */
        "focus-visible:ring-ring pointer-coarse:size-11 absolute top-4 z-[3] flex size-9 items-center justify-center rounded-full border border-white/25 bg-black/60 text-white backdrop-blur-sm transition-colors hover:bg-black/80 hover:border-white/55 focus-visible:ring-2 focus-visible:outline-none",
        pressed && "border-white/70 bg-black/80",
        className,
      )}
    >
      <Glyph aria-hidden className="size-5" strokeWidth={1.9} />
    </button>
  );
}

/**
 * The copy that rides on the photograph.
 *
 * A `MediaButton` rather than the house `CopyButton`, for the reason the
 * other two controls on the picture are: the card cannot know whether the
 * corner of the photograph behind it is sky or tarmac, and a ghost button
 * has no contrast of its own to fall back on.
 *
 * It swaps to a tick for a moment because a copy is the one action with no
 * visible result -- nothing on the screen changes, so without the tick the
 * reader cannot tell a copy from a missed click, and copies twice.
 */
function MediaCopyButton({
  value,
  label,
  className,
}: {
  value: string;
  label: string;
  className?: string;
}) {
  const [done, setDone] = React.useState(false);
  React.useEffect(() => {
    if (!done) return;
    const clear = window.setTimeout(() => setDone(false), 1400);
    return () => window.clearTimeout(clear);
  }, [done]);
  return (
    <MediaButton
      icon={done ? Check : Copy}
      label={done ? "Position copied" : label}
      onClick={() => {
        void navigator.clipboard?.writeText(value).then(
          () => setDone(true),
          () => {},
        );
      }}
      className={className}
    />
  );
}

/** What the Outcome column reads when a case has not ended yet. */
const OPEN_CASE = "Still open";

/** Every outcome a case can have, including the one that means it has none. */
const CASE_OUTCOMES = [OPEN_CASE, ...REPORT_OUTCOMES];

/**
 * The three charges worth telling apart, and the only place they are cut.
 *
 * The meter colours by these and the Battery filter offers these, from one
 * definition, so a reader who filters to "Under 20%" gets exactly the rows
 * whose bars are red. Two sets of thresholds for one column is how a screen
 * starts disagreeing with itself.
 */
const BATTERY_BANDS = [
  { value: "low", label: "Under 20%" },
  { value: "warn", label: "20 to 39%" },
  { value: "ok", label: "40% and up" },
] as const;

type BatteryBand = (typeof BATTERY_BANDS)[number]["value"];

function bandOf(percent: number): BatteryBand {
  return percent < 20 ? "low" : percent < 40 ? "warn" : "ok";
}

/**
 * Where a value sits in its own vocabulary.
 *
 * Sorting a column of words alphabetically is almost always the wrong answer:
 * the statuses have an order already -- the one the key under the map reads in
 * -- and so do the events and the outcomes. A sort that follows it puts "Low
 * battery" next to "In maintenance" instead of next to "In a trip". A value
 * that is missing ranks last, so the rows with nothing in the column collect
 * at one end rather than salting the list.
 */
const rankIn = <T extends string>(vocab: readonly T[], value: T | null) =>
  value === null ? vocab.length : vocab.indexOf(value);

/**
 * One end of a group: a command, and built to read as one.
 *
 * It sits in the list because that is the column the hand is already working
 * down, but it does not pretend to be a layer. No mark, so the word starts
 * at the panel's own left edge rather than in the rows' name column, and no
 * eye, because an eye on a row says what that layer is doing and this row is
 * not a layer. Height and hover are the rows', so the list still reads as
 * one run of targets.
 *
 * Only rendered when it has somewhere to go: everything already on, and
 * "Show all" is a control that answers a click with nothing. At the ends
 * there is one of these; in between, both.
 */
/**
 * One regulation type, and the tick that draws it.
 *
 * A tick and not the eye this row used to end with. The eye was right while
 * the list lived in a Layers menu, where every row was a layer and the
 * question was what to render. In a key the question is which of four things
 * you want to see, which is what a checkbox has always asked -- and it is
 * what lets the row above be a `Select all` that empties the list, since an
 * eye has no natural "all of them".
 *
 * The eye leads and the mark follows it. A column of eyes down the left is
 * the one thing a reader scans here, and the mark belongs next to the name
 * it explains: this list is half key and half control, and the key half
 * should read like the tab next door.
 *
 * An eye rather than a tick, because the question is not whether the rule is
 * selected but whether it is on the map -- and because it is the control the
 * users already reach for. In the Bordeaux session the tester went to the
 * eye in the layers panel to change what he was looking at, not to the tabs,
 * which is the strongest evidence anyone has given us about this panel.
 *
 * A `button` with `aria-pressed` rather than a checkbox in disguise. It is
 * not a value being collected, it is a view being switched, and `mixed` is
 * the state the header row needs to be able to report.
 */
function RuleRow({
  label,
  mark,
  count,
  on,
  mixed = false,
  onToggle,
}: {
  label: string;
  mark?: React.ReactNode;
  count: number;
  on: boolean;
  /** Some on and some off: only the row that stands for all of them. */
  mixed?: boolean;
  onToggle: () => void;
}) {
  const Glyph = on || mixed ? Eye : EyeOff;
  return (
    <button
      type="button"
      aria-pressed={mixed ? "mixed" : on}
      onClick={onToggle}
      className={cn(
        /* h-11 rather than h-9 with a coarse-pointer override: the tile
           inside is 36 and the eye is 20, so 36 was the row and the glyph
           both. It also happens to be the touch floor, which this screen is
           read at -- a tablet in the street -- so the override was always
           the real size and h-9 the exception nobody needed. */
        "hover:bg-muted focus-visible:ring-ring flex h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg px-1.5 text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none",
        on || mixed ? "text-foreground" : "text-muted-foreground",
      )}
    >
      <Glyph
        aria-hidden
        strokeWidth={1.8}
        className={cn(
          "size-5 shrink-0 transition-opacity",
          on ? "opacity-100" : mixed ? "opacity-55" : "opacity-40",
        )}
      />
      {mark ? (
        <span className={cn("flex shrink-0 items-center", !on && "opacity-40")}>
          {mark}
        </span>
      ) : null}
      <span className="flex-1 truncate text-left">{label}</span>
      <span className="text-muted-foreground text-xs tabular-nums">
        {count.toLocaleString("en")}
      </span>
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* Which layout                                                                 */
/* -------------------------------------------------------------------------- */

type ControlLayout = "desktop" | "tablet" | "phone";

/** Where a phone stops and a tablet held upright starts. */
const PHONE_QUERY = "(max-width: 767.98px)";
/** Where the desktop starts. The same 1024px the block has always used. */
const DESKTOP_QUERY = "(min-width: 1024px)";

/**
 * Which of the three layouts this window gets, or `null` before anybody
 * knows.
 *
 * The server does not know, and says so. A guess would be drawn, found wrong
 * and redrawn -- and what is being drawn is a map.
 */
function useControlLayout(): ControlLayout | null {
  return React.useSyncExternalStore<ControlLayout | null>(
    (onChange) => {
      const queries = [PHONE_QUERY, DESKTOP_QUERY].map((query) =>
        window.matchMedia(query),
      );
      for (const query of queries) query.addEventListener("change", onChange);
      return () => {
        for (const query of queries)
          query.removeEventListener("change", onChange);
      };
    },
    () =>
      window.matchMedia(PHONE_QUERY).matches
        ? "phone"
        : window.matchMedia(DESKTOP_QUERY).matches
          ? "desktop"
          : "tablet",
    () => null,
  );
}

/** Whether the main pointer is a finger. The server says no. */
function useCoarsePointer(): boolean {
  return React.useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(pointer: coarse)");
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(pointer: coarse)").matches,
    () => false,
  );
}

/**
 * The block. See the note at the top of the file for the three layouts.
 *
 * `navSlot` is where the application puts its menu button, beside the
 * screen's name; `className` is the frame's.
 */
export function ControlWorkspace({
  className,
  navSlot,
}: {
  className?: string;
  navSlot?: React.ReactNode;
}) {
  const layout = useControlLayout();
  const coarse = useCoarsePointer();
  if (layout) {
    return (
      <ControlScreen
        className={className}
        navSlot={navSlot}
        layout={layout}
        coarse={coarse}
      />
    );
  }
  /* The same box every layout will fill, so the page does not jump. */
  return (
    <div
      aria-hidden
      className={cn(
        "bg-background border-border h-[max(480px,75svh)] w-full rounded-xl border md:h-[700px] lg:h-[760px]",
        className,
      )}
    />
  );
}

export default ControlWorkspace;
