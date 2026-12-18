"use client";

/**
 * The Control page.
 *
 * One page per scope, where a city sees its whole fleet at once -- how many
 * vehicles can be rented right now, which cannot, which are breaking a rule
 * and which somebody has reported -- and goes from a number to the vehicle
 * behind it.
 *
 * TWO LAYOUTS, ONE BLOCK, AND WHY
 *
 * From 1024px it is the desktop workspace drawn in December: a map that fills
 * the frame, the key standing on it at the top left, the three headline
 * counts across its foot, a table docked below that the divider resizes, and
 * a card on the right for the one vehicle that was picked. That is
 * `ControlDesktop`, the first half of this file.
 *
 * Below 1024px it is still the sheet layout the block shipped with: the map
 * as the screen and the work list in a sheet, built for a controller standing
 * in a street. That is `ControlSheet`, the second half, kept exactly as it
 * stood. The phone and the tablet are to be redrawn in the desktop's language
 * next; until they are, taking the sheet away would leave the field tool with
 * nothing, and a desktop squeezed to 375px is not a phone layout.
 *
 * The cost of that is stated here rather than hidden: the two halves do not
 * share a model yet. The desktop reads the sample fleet (`sample-control`, a
 * generated city's worth of devices and the rules they stand in); the sheet
 * reads reported devices, roles and the report's life. Every prop but
 * `className` and `navSlot` belongs to the sheet. The desktop has no report
 * form and no "Manage reported device" yet -- its "Report device" button is
 * the place they will open from.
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
  ArrowUpRight,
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
  CircleCheck,
  CircleHelp,
  CircleParking,
  CircleParkingOff,
  CircleSlash,
  Copy,
  createLucideIcon,
  Crosshair,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Flag,
  Gauge,
  GripHorizontal,
  Hammer,
  Hourglass,
  ListFilter,
  LocateFixed,
  type LucideIcon,
  Minus,
  Navigation,
  PackageX,
  PersonStanding,
  Plus,
  Radar,
  Search,
  Send,
  Shield,
  ShieldCheck,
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
  SortableTableHead,
  type SortDirection,
  TableCard,
} from "@/registry/vianova/patterns/table-card";
import { CopyButton } from "@/registry/vianova/patterns/copy-button";
import { CategoryBadge } from "@/registry/vianova/product/category-badge";
import {
  FacetFilter,
  FacetFilterBar,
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
  RULE_TYPES,
  type RuleType,
  ruleTypeColor,
  RuleTypeIcon,
} from "@/registry/vianova/product/rule-type-icon";
import {
  BASEMAP_BY_ID,
  type BasemapId,
  DEFAULT_BASEMAP_ID,
} from "@/registry/vianova/lib/basemaps";
import {
  type CategoryPoint,
  useCategoryPointLayer,
} from "@/registry/vianova/hooks/use-category-point-layer";
import { MapCanvas } from "@/registry/vianova/product/map-canvas";
import {
  badgeColor,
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
  reportOf,
  REPORTS,
  sinceLabel,
  STATUS_BUCKET,
  STATUSES,
  tallyReports,
} from "@/registry/vianova/lib/sample-control";
import {
  DataEmpty,
  ListSkeleton,
} from "@/registry/vianova/patterns/data-state";
import { Checkbox } from "@/registry/vianova/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/registry/vianova/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/registry/vianova/ui/field";
import { Input } from "@/registry/vianova/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/registry/vianova/ui/native-select";
import { RadioGroup, RadioGroupItem } from "@/registry/vianova/ui/radio-group";
import { Spinner } from "@/registry/vianova/ui/spinner";
import { Textarea } from "@/registry/vianova/ui/textarea";
import { Toggle } from "@/registry/vianova/ui/toggle";
import {
  BottomTray,
  type TraySnap,
} from "@/registry/vianova/patterns/bottom-tray";
import { SelectionBar } from "@/registry/vianova/patterns/selection-bar";
import { Timeline, TimelineItem } from "@/registry/vianova/patterns/timeline";
import { ToolBand } from "@/registry/vianova/patterns/tool-band";
import { SegmentedControl } from "@/registry/vianova/product/segmented-control";
import { useStickyState } from "@/registry/vianova/hooks/use-sticky-state";
import type { PickerZone } from "@/registry/vianova/product/zone-picker";
import {
  firstPosition,
  OPERATORS,
  operatorStyle,
  operatorStyles,
  parseSample,
} from "@/registry/vianova/lib/sample-datasets";
import {
  loadZoneLibrary,
  type Regulation,
  regulationStatus,
  SAMPLE_REGULATIONS,
} from "@/registry/vianova/lib/sample-regulations";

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
        className={cn("justify-self-end", settings.className)}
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
 * Sprite sizes come off a ladder, not a continuum.
 *
 * A mark's width follows the zoom, which during a pinch is a different
 * number every frame. Composing a sprite per number would compose hundreds;
 * eight rungs to the octave is close enough that the blit is never scaled by
 * more than a few percent, which is below what an eye can find.
 */
const SIZE_STEPS = 8;

/** The nearest rung of the ladder, in device pixels. */
function spriteSize(devicePx: number): number {
  const rung = Math.round(Math.log2(Math.max(4, devicePx)) * SIZE_STEPS);
  return Math.max(4, Math.round(2 ** (rung / SIZE_STEPS)));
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
  /** One sprite per category AND rung, so every blit is at its native size. */
  const sprites = React.useRef(new Map<string, HTMLCanvasElement>());
  /** The last size composed for a category, to draw while a rung is pending. */
  const nearest = React.useRef(new Map<string, HTMLCanvasElement>());
  /** Rungs already asked for, so a pinch cannot queue the same canvas twice. */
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

    /* One rung serves the whole frame, because every mark is the same size.
       Ask for any category that has not been composed at it yet; until that
       lands the last size composed stands in, so a zoom never empties the
       map. */
    const rung = spriteSize(markSize * dpr);
    for (const category of Object.keys(palette.current.styles)) {
      if (!sprites.current.has(`${category}@${rung}`)) {
        composeRef.current(category, rung);
      }
    }

    const halo = latest.current.ring;
    if (halo) {
      const at = map.project(halo.position);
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

    for (const point of latest.current.points) {
      const sprite =
        sprites.current.get(`${point.category}@${rung}`) ??
        nearest.current.get(point.category);
      if (!sprite) continue;
      const at = map.project(point.position);
      /* Points off the canvas still cost a projection, but not a paint: it
         would clip them anyway, and `drawImage` is the expensive half. */
      if (at.x < -markSize || at.y < -markSize) continue;
      if (at.x > width + markSize || at.y > height + markSize) continue;
      ctx.drawImage(sprite, at.x - half, at.y - half, markSize, markSize);
    }

    /* The mark under the pointer, once more and a little larger. Last, so
       it lands on top of its neighbours: in a pile, the one being pointed
       at is the one that has to be legible. */
    const lifted = latest.current.lift;
    if (lifted) {
      const grow = Math.min(8, Math.max(3, markSize * 0.15));
      const size = markSize + grow;
      const key = `${lifted.category}@${spriteSize(size * dpr)}`;
      if (!sprites.current.has(key)) {
        composeRef.current(lifted.category, spriteSize(size * dpr));
      }
      const sprite =
        sprites.current.get(key) ??
        sprites.current.get(`${lifted.category}@${rung}`) ??
        nearest.current.get(lifted.category);
      if (sprite) {
        const at = map.project(lifted.position);
        ctx.drawImage(sprite, at.x - size / 2, at.y - size / 2, size, size);
      }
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
    map.on("resize", paint);
    paint();

    return () => {
      map.off("move", paint);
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

/** Where both side panels begin: under the rail's head, at the gutter. */
const PANEL_TOP = GUTTER + RAIL_HEAD + GUTTER;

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
const deviceHaystack = (device: Device): string =>
  [
    device.plate,
    device.type,
    device.provider,
    device.status,
    device.event,
    breachOf(device) ?? "",
    reportOf(device)?.reason ?? "",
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
}: {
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
        "bg-card/95 pointer-coarse:min-h-11 flex h-16 w-44 flex-col justify-center gap-1.5 rounded-xl border px-4 py-2 text-left shadow-lg backdrop-blur transition-colors",
        chosen
          ? "border-primary-ink ring-primary-ink/30 ring-2"
          : "hover:border-foreground/25",
      )}
    >
      <span className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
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
        {value === whole ? null : (
          <span className="text-muted-foreground text-xs leading-none tabular-nums">
            of {whole.toLocaleString("en")}
          </span>
        )}
      </span>
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* The screen                                                                   */
/* -------------------------------------------------------------------------- */

function ControlDesktop({
  className,
  navSlot,
}: {
  className?: string;
  navSlot?: React.ReactNode;
}) {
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
          !deviceHaystack(device).includes(needle)
        )
          return false;
        return true;
      });
    },
    [providers, types, statuses, events, bands, query],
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
        const report = reportOf(device);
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
            rankIn(REPORT_REASONS, reportOf(a)?.reason ?? null) -
            rankIn(REPORT_REASONS, reportOf(b)?.reason ?? null)
          );
        default:
          return a.since - b.since;
      }
    };
    return [...kept].sort((a, b) => compare(a, b) * way);
  }, [base, metric, zones, reasons, sort]);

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
    return REPORTS.filter(
      (report) => kept.has(report.plate) && reasons.includes(report.reason),
    );
  }, [base, reasons]);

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
      REPORTS.filter(
        (report) => plates.has(report.plate) && reasons.includes(report.reason),
      ),
    );
    return {
      fleet: DEVICES.length,
      infringements: breachingAll,
      reports: cases["Open report"],
    };
  }, [zones, reasons]);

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
          : (reportOf(device)?.reason ?? "Fallen over"),
    [metric],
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
  const flyTo = (device: Device) => {
    setPicked(device);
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
    const clear = {
      left: GUTTER,
      /* Capped, so a panel that is most of a narrow window cannot shove the
         vehicle off the left edge instead of out from under itself. */
      right: width - Math.min(PANEL_WIDTH + GUTTER * 2, width / 2),
      top: GUTTER * 2 + (keyColumn.current?.offsetHeight ?? 0),
      bottom:
        height - (pane + DIVIDER) - GUTTER - (tiles.current?.offsetHeight ?? 0),
    };
    /* A window too short for a clear band gets the next best thing: the
       middle of whatever the table is not over. */
    const x = (clear.left + clear.right) / 2;
    const y =
      clear.bottom > clear.top
        ? (clear.top + clear.bottom) / 2
        : (height - pane - DIVIDER) / 2;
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
    const reach = () => Math.max(11, markWidth(map.getZoom()) / 2 + 4);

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
    const click = (event: MapMouseEvent) => setPicked(nearest(pointIn(event)));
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
  }, [map, rows, badges]);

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
  const caseView = useTableView(CASE_COLUMNS, {
    groups: CASE_GROUPS,
    density: true,
    defaultDensity: "compact",
  });
  const caseCompact = caseView.density === "compact";

  /* A hidden column weighs nothing, so the rest close over it rather than the
     table overflowing its card -- the same trick the Regulation column plays
     when its tile is not lit. */
  const caseWidth = shares({
    case: 24,
    status: caseView.shows("status") ? 13 : 0,
    operator: caseView.shows("operator") ? 20 : 0,
    origin: caseView.shows("origin") ? 13 : 0,
    open: caseView.shows("open") ? 11 : 0,
    outcome: caseView.shows("outcome") ? 14 : 0,
    actions: 5,
  });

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
    CASE_COLUMNS.filter((c) => c.id !== "case" && caseView.shows(c.id)).length;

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
      { id: "battery", label: "Battery" },
      { id: "event", label: "Last event" },
      { id: "reported", label: "Reported" },
    ],
    [metric],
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
  });
  const deviceCompact = deviceView.density === "compact";
  const deviceWidth = shares({
    /* A plate and its type sit one above the other now, so the Vehicle
       column needs the width of the longer of the two rather than of both;
       what it gives up goes to Regulation, whose second line is a street
       name and the longest string in the row. */
    vehicle: 17,
    operator: deviceView.shows("operator") ? 13 : 0,
    regulation:
      metric === "infringements" && deviceView.shows("regulation") ? 19 : 0,
    status: deviceView.shows("status") ? 13 : 0,
    /* The bar is 60px and the number about 35, which is 106 of fixed
       width in a column that now spends 24 on its gutter. Nine shares left
       it a pixel of slack on the Infringements view, where Regulation is
       also on screen. */
    battery: deviceView.shows("battery") ? 11 : 0,
    event: deviceView.shows("event") ? 16 : 0,
    reported: deviceView.shows("reported") ? 13 : 0,
    actions: 8,
  });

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

  return (
    <div
      ref={root}
      data-slot="control-workspace"
      data-layout="desktop"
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
                The map could not be drawn on this device. The table still
                works.
              </div>
            }
          />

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
            className="absolute top-4 left-4 z-20 flex w-72 flex-col items-start gap-4"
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
            <div className="flex h-9 items-center gap-2">
              {navSlot}
              <FloatingPanel className="h-9 w-auto">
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
            <FloatingPanel className="w-full">
              {/* 16 at the sides, as the table's header and first column
                have always been, and as the metric tiles now are. */}
              <FloatingPanelBody className="p-4">
                <Tabs
                  value={panelTab}
                  onValueChange={(next) => setPanelTab(String(next))}
                >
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
                   * `h-13` under `pointer-coarse`, and it takes the
                   * important modifier to beat the component's own
                   * `group-data-[orientation=horizontal]:h-8`, which is a
                   * descendant selector and outranks a media query. VIP is
                   * used on tablets in the field, and `fill` makes a tab
                   * wide, not tall.
                   *
                   * 13 and not 11 because the number has to clear the list's
                   * own `p-[3px]` and the trigger's `h-[calc(100%-1px)]`
                   * before it is a target: a 44px row leaves a 37px tab,
                   * which is the measurement that matters. 52 leaves 45.
                   */}
                  <TabsList
                    fill
                    /* The trough goes BELOW the panel in dark, not above it:
                       see `SEEN_TAB`. */
                    className="pointer-coarse:h-13! dark:bg-background"
                  >
                    <TabsTrigger value="key" className={SEEN_TAB}>
                      {METRIC_LABEL[metric]}
                    </TabsTrigger>
                    <TabsTrigger value="rules" className={SEEN_TAB}>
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
                      onToggle={() =>
                        setShowRules(allRulesOn ? [] : [...REGULATION_TYPES])
                      }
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
                            REGULATION_SEEDS.filter(
                              (seed) => seed.type === kind,
                            ).length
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
                  </TabsContent>
                </Tabs>
              </FloatingPanelBody>
            </FloatingPanel>
          </div>

          {/* The search, which here looks through the table rather than for
            a place: a plate is what somebody rings up about, but so is an
            operator, a street or the reason a case was opened. */}
          <div className="pointer-events-none absolute inset-x-0 top-4 z-30 flex justify-center px-4">
            <div className="pointer-events-auto w-full max-w-md">
              {/*
               * `InputGroup`, not a field with an icon positioned over it.
               * The icon used to be an absolutely placed glyph with the
               * field's padding hand-tuned around it, which is the thing the
               * group exists to stop: it owns the inset, keeps the glyph out
               * of the text's way, and makes the clear button part of the
               * control rather than something floating on top of it.
               */}
              <InputGroup className="bg-card/95 w-full shadow-lg backdrop-blur">
                <InputGroupAddon>
                  <Search />
                </InputGroupAddon>
                <InputGroupInput
                  ref={searchBox}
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
                  ) : (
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
                top: PANEL_TOP,
                right: GUTTER,
                width: PANEL_WIDTH,
                /* Stops short of the dock rather than running down to it,
                   because the stepper and the basemap picker live in that
                   last band at this same edge. Pushing them sideways was
                   the first try and it put them on top of the metric cards:
                   the panel is the newcomer here, so the panel gives way. */
                maxHeight: `calc(100% - var(--dock) - ${PANEL_TOP + CONTROLS_BAND + 2 * GUTTER}px)`,
              }}
            >
              <DevicePanel
                style={styleOf(picked.provider)}
                reasonColor={styleOf(reportOf(picked)?.reason ?? "").color}
                device={picked}
                report={reportOf(picked)}
                breach={breachOf(picked)}
                onClose={() => setPicked(null)}
              />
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
              className="[&>div:last-child]:h-16 [&>div:last-child>button]:h-auto! [&>div:last-child>button]:flex-1"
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
            <div className="pointer-events-auto flex gap-2">
              <MetricTile
                label={METRIC_LABEL.fleet}
                value={base.length}
                whole={unfiltered.fleet}
                chosen={metric === "fleet"}
                onChoose={() => setMetric("fleet")}
              />
              <MetricTile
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
                label={METRIC_LABEL.reports}
                value={caseCounts["Open report"]}
                whole={unfiltered.reports}
                chosen={metric === "reports"}
                onChoose={() => setMetric("reports")}
              />
            </div>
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
            !dragging && "transition-[height] duration-150 ease-out",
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
                whole={REPORTS.length}
                unit="case"
                active={caseNarrowed.length}
                onClear={clearCases}
                clearLabel={caseClearLabel}
              >
                <FacetFilter
                  exhaustive
                  label="Status"
                  icon={Target}
                  options={REPORT_STATUSES.map((value) => ({
                    value,
                    label: value,
                    mark: (
                      <span
                        aria-hidden
                        className={cn(
                          "size-2 rounded-full",
                          REPORT_FILL[value],
                        )}
                      />
                    ),
                    count: caseCounts[value],
                  }))}
                  value={caseStatuses}
                  onValueChange={setCaseStatuses}
                />
                <FacetFilter
                  exhaustive
                  label="Reason"
                  icon={Tag}
                  scope="the table and the map"
                  options={REPORT_REASONS.map((value) => ({
                    value,
                    label: value,
                    mark: (
                      <span
                        aria-hidden
                        className="size-2 rounded-full"
                        style={{ backgroundColor: styleOf(value).color }}
                      />
                    ),
                    count: REPORTS.filter((r) => r.reason === value).length,
                  }))}
                  value={reasons}
                  onValueChange={setReasons}
                />
                <FacetFilter
                  exhaustive
                  label="Operator"
                  icon={Building2}
                  scope="the table and the map"
                  options={providerOptions}
                  value={providers}
                  onValueChange={setProviders}
                />
                <FacetFilter
                  exhaustive
                  label="Origin"
                  icon={UserRound}
                  options={originOptions}
                  value={origins}
                  onValueChange={setOrigins}
                />
                <FacetFilter
                  exhaustive
                  label="Outcome"
                  icon={Flag}
                  options={outcomeOptions}
                  value={outcomes}
                  onValueChange={setOutcomes}
                />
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
                <FacetFilter
                  exhaustive
                  label="Operator"
                  icon={Building2}
                  scope="the table and the map"
                  options={providerOptions}
                  value={providers}
                  onValueChange={setProviders}
                />
                <FacetFilter
                  exhaustive
                  label="Type"
                  icon={Bike}
                  options={facet(Object.keys(TYPE_ICON))}
                  value={types}
                  onValueChange={setTypes}
                />
                <FacetFilter
                  exhaustive
                  label="Status"
                  icon={Target}
                  options={facet(STATUSES)}
                  value={statuses}
                  onValueChange={setStatuses}
                />
                <FacetFilter
                  exhaustive
                  label="Battery"
                  icon={BatteryMedium}
                  options={batteryOptions}
                  value={bands}
                  onValueChange={setBands}
                />
                <FacetFilter
                  exhaustive
                  label="State"
                  icon={Radar}
                  options={eventOptions}
                  value={events}
                  onValueChange={setEvents}
                />
                {metric === "infringements" ? (
                  <FacetFilter
                    exhaustive
                    label="Regulation"
                    icon={Shield}
                    options={zoneOptions}
                    value={zones}
                    onValueChange={setZones}
                  />
                ) : null}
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
                        label="Operator / vehicle"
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
                    {caseView.shows("outcome") ? (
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
                                    onClick={() => device && flyTo(device)}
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
                                    {caseView.shows("outcome") ? (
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
                    {deviceView.shows("battery") ? (
                      <SortHead
                        style={{ width: deviceWidth.battery }}
                        label="Battery"
                        {...sortedBy("battery")}
                      />
                    ) : null}
                    {deviceView.shows("event") ? (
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
                                const report = reportOf(device);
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
                                    {deviceView.shows("battery") ? (
                                      <TableCell className="whitespace-nowrap">
                                        <span className="text-sm font-medium tabular-nums">
                                          <BatteryBar
                                            percent={battery}
                                            width={60}
                                          />
                                        </span>
                                      </TableCell>
                                    ) : null}
                                    {deviceView.shows("event") ? (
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
  onClose,
}: {
  device: Device;
  style: CategoryStyle;
  /** The colour this vehicle's report is drawn in, if it has one. */
  reasonColor: string;
  report: Report | null;
  breach: string | null;
  onClose: () => void;
}) {
  const [street, setStreet] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const details = React.useId();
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
                {device.position[1].toFixed(5)}, {device.position[0].toFixed(5)}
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
            className="left-15"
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
                <span className="flex items-center justify-end gap-1.5">
                  <span
                    aria-hidden
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: reasonColor }}
                  />
                  <span className="truncate">{report.reason}</span>
                </span>,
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
                {device.position[1].toFixed(5)}, {device.position[0].toFixed(5)}
              </span>
              <CopyButton
                size="icon"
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
        <button
          type="button"
          className="bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:ring-ring flex h-11 min-w-44 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none"
        >
          <Flag aria-hidden className="size-[18px]" />
          Report device
        </button>
      </footer>
    </article>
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
        "focus-visible:ring-ring absolute top-4 z-[3] flex size-9 items-center justify-center rounded-full border border-white/25 bg-black/60 text-white backdrop-blur-sm transition-colors hover:bg-black/80 hover:border-white/55 focus-visible:ring-2 focus-visible:outline-none",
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
/* BELOW 1024px: THE SHEET LAYOUT, AS IT STOOD                                */
/* -------------------------------------------------------------------------- */

/*
 * What follows is the block as it shipped before the desktop was redrawn, and
 * the notes below are its own. Read "the desktop layout" in them as history:
 * from 1024px `ControlDesktop` above is what draws.
 */

/**
 * The Control page.
 *
 * One page per scope, where city staff and field controllers see what is wrong
 * on the street and act on it, and where an operator answers. It replaces the
 * saved map people were sent to for this: a saved map can do all of it, and
 * that is the problem -- 19 clicks to see every regulation in Cologne, a
 * filter to add by hand to find one vehicle.
 *
 * The desktop layout follows Katell's prototype of 23 Nov: a map over a table,
 * four layers to switch on and off, four filters, and a "Manage reported
 * device" dialog. Her prototype stops at the desktop. The phone and the tablet
 * are designed here, because the brief is "phone native" and the controller
 * is the role nobody had drawn a screen for.
 *
 * Decisions behind the shape, from the call of 26 Nov,
 * #munich-reported-device-lifecycle and the review with Miguel:
 *
 * - **Below 1024px the map is the screen and the list rides in a sheet.**
 *   A controller is standing in a street: where am I, what is around me. The
 *   sheet drags between three heights and holds everything that is not the
 *   map -- the work list, a report, the vehicle that was tapped, the form,
 *   the filters -- so nothing ever covers the whole map and there is one
 *   place to look. On a tablet the same sheet is a 380px column.
 * - **44px is the floor wherever the sheet is.** This surface is touched, not
 *   clicked. From 1024px the house ladder returns, and grows back to 44px on
 *   a coarse pointer.
 * - **Four layers, switched, never configured.** Reported devices,
 *   Infringements, Vehicles, Regulations. Each switch carries the mark its
 *   layer draws, so the row of switches is also the legend.
 * - **Every regulation in one press.** The Regulations layer draws every rule
 *   in force, coloured by type with the Regulations page's own colours, and a
 *   multi-parking regulation draws as its parking and no-parking areas. What
 *   someone needs to see is whether a vehicle is inside one.
 * - **The map shows what the list lists.** One set of filters and one
 *   "To handle / Closed / All" choice drive both, so a dot never appears
 *   without a row and the reverse.
 * - **A tap on the map proposes, a row opens.** A tap near three marks needs
 *   confirming, so it shows what was hit and offers the next step. A row names
 *   exactly one case and opens it.
 * - **The photo is the evidence; Street View is a link.** The reporter's
 *   photo leads when there is one. "Open Street View" opens Google Maps at the
 *   spot in a new tab: no key, no cost per load, and it says what it is -- the
 *   place, not the vehicle. `streetView` is the slot for a real panorama.
 * - **Four roles, one page.** Admin and Member are the city's coordinators:
 *   they report a vehicle, pick the operator of a held citizen report, and
 *   delete. A Controller is in the field: sees everything, reports a vehicle
 *   with a photo, and does not review or delete. An Operator sees only its
 *   own vehicles and reports, and answers with "Fixed on site" or "Reject".
 *   See `CAN`.
 * - **Opening a report is what marks it seen.** For an operator, and only by
 *   opening it or by "Mark as seen" on rows of the table -- Jimmy's rule of
 *   26 Nov. Loading the page marks nothing.
 * - **A vehicle with an open report cannot be reported again.** The action
 *   becomes "Open report" on that case, which is the lock said as a way on.
 * - **What a report keeps is what Operator response time will count.** When
 *   it was sent, first seen and closed, by whom and how, and the regulation
 *   and the distance to parking as they were when it was filed.
 *
 * Deliberately NOT here:
 *
 * - **No layer settings.** No colour, size, basemap or saved view. That is the
 *   Map page, and the reason this page exists is that it is not one.
 * - **No fleet rules on the map.** Caps, floors and fees are about how many
 *   vehicles an operator runs, which nobody checks standing in a street.
 * - **No Operator response times.** It is the next page and reads this one's
 *   data. `onOpenResponseTimes` is its way in from the band.
 * - **No street search.** Search finds a case or a vehicle. Finding an address
 *   needs a geocoder, which the host has and a block does not.
 * - **No comments thread.** Munich has not said who may answer whom. A report
 *   carries the reporter's comment and the operator's, once each.
 * - **Nothing only the backend can be the truth about:** whether the e-mail
 *   left, whether the vehicle moved, the 7-day abandon. The sample reports
 *   stand in for all three and say so.
 */

/**
 * The demo's "now", so "35 min open" never drifts. The morning after the last
 * event in the sample feeds, which is also the Regulations sample's today.
 */
export const CONTROL_NOW = "2026-10-01T09:00:00Z";
const NOW = Date.parse(CONTROL_NOW);

/** Baixa, where the sample reports are. */
const CENTER: [number, number] = [-9.1392, 38.7133];
const ZOOM = 15.2;

/**
 * The width the layout switches at. Must match the `lg:` classes below and
 * the `LG` the responsive suite measures against.
 */
const COMPACT_QUERY = "(max-width: 1023.98px)";

/**
 * Whether the sheet layout is in use.
 *
 * Read with useSyncExternalStore, not an effect: the server snapshot says
 * "compact", the browser corrects it during hydration without a mismatch, and
 * a rotation or a resized window is followed with no listener to write.
 */
function useCompact(): boolean {
  return React.useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(COMPACT_QUERY);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(COMPACT_QUERY).matches,
    () => true,
  );
}

/**
 * Control sizes.
 *
 * 44px wherever the sheet layout is, because that layout is only ever
 * touched. From `lg` the house ladder applies, and `pointer-coarse:` takes it
 * back to 44px for a tablet in landscape or a touchscreen laptop.
 */
const TOUCH = "h-11 lg:h-9 lg:pointer-coarse:h-11";
const TOUCH_ICON = "size-11 lg:size-9 lg:pointer-coarse:size-11";
/**
 * A control that sits on the map. The outline button is see-through in the
 * dark themes, which is right on a page and unreadable over tiles.
 */
const ON_MAP = "bg-card hover:bg-muted dark:bg-card dark:hover:bg-muted";
const TOUCH_SELECT =
  "[&_select]:h-11 lg:[&_select]:h-9 lg:pointer-coarse:[&_select]:h-11";

/* -------------------------------------------------------------------------- */
/* Model                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Who is looking.
 *
 * Three of the four are the city's: Admin and Member are VIP's own roles, and
 * Controller is the one this page adds. Operator is not a role inside the
 * city's scope at all -- it is the operator's own scope, which the city's
 * reports are shared into, filtered to that operator. It is a value here so
 * one page can be drawn four ways.
 */
export type ControlRole = "admin" | "member" | "controller" | "operator";

export const ROLE_LABELS: Record<ControlRole, string> = {
  admin: "Admin",
  member: "Member",
  controller: "Controller",
  operator: "Operator",
};

/**
 * What each role may do.
 *
 * Admin and Member are the same here on purpose: nothing in the tender or the
 * channel separates them for reports, and inventing a difference would be a
 * rule nobody asked for. The spec lists it as a question for Katell.
 */
const CAN: Record<
  ControlRole,
  { report: boolean; review: boolean; remove: boolean; respond: boolean }
> = {
  admin: { report: true, review: true, remove: true, respond: false },
  member: { report: true, review: true, remove: true, respond: false },
  controller: { report: true, review: false, remove: false, respond: false },
  operator: { report: false, review: false, remove: false, respond: true },
};

/**
 * Where a report is.
 *
 * `pending_review` is a citizen report filed without an operator, in a scope
 * set to hybrid: nobody has been told, and a coordinator has to pick the
 * operator. `new` is sent. `seen` is opened by the operator. `closed` carries
 * an outcome, and how it closed is the outcome, not a fourth and fifth status.
 */
export type ReportStatus = "pending_review" | "new" | "seen" | "closed";

export type ReportOutcome =
  | "fixed_on_site"
  | "moved"
  | "deleted"
  | "abandoned"
  | "rejected";

export type RejectReason = "legal_parking" | "wrong_vehicle" | "other";

export type ReportOrigin = "officer" | "citizen" | "automatic";

/** The tender's six reasons, the same list the citizen app offers. */
export type ReportReason =
  | "bad_parking"
  | "traffic_obstruction"
  | "traffic_danger"
  | "defect_damage"
  | "vandalism"
  | "other";

export const REASONS: { value: ReportReason; label: string }[] = [
  { value: "bad_parking", label: "Improper parking" },
  { value: "traffic_obstruction", label: "Obstruction of traffic" },
  { value: "traffic_danger", label: "Traffic hazard caused by a vehicle" },
  { value: "defect_damage", label: "Defect or damage" },
  { value: "vandalism", label: "Vandalism" },
  { value: "other", label: "Other" },
];

const REASON_LABEL = Object.fromEntries(
  REASONS.map((r) => [r.value, r.label]),
) as Record<ReportReason, string>;

export const REJECT_REASONS: { value: RejectReason; label: string }[] = [
  { value: "legal_parking", label: "Legal parking" },
  { value: "wrong_vehicle", label: "Wrong vehicle" },
  { value: "other", label: "Other" },
];

const ORIGIN_LABEL: Record<ReportOrigin, string> = {
  officer: "Officer",
  citizen: "Citizen",
  automatic: "Automatic",
};

/** One thing that happened to a report. The timeline is these, in order. */
export type ReportEvent = {
  at: string;
  kind:
    | "reported"
    | "reviewed"
    | "sent"
    | "seen"
    | "fixed_on_site"
    | "rejected"
    | "moved"
    | "deleted"
    | "abandoned";
  /** Who did it, when it was a person: a coordinator, or the operator. */
  by?: string;
  /** What they wrote. */
  note?: string;
};

/**
 * Where the vehicle was, frozen when the report was filed.
 *
 * Computed once by the backend and never again (Jimmy, 25 Nov): a zone
 * redrawn next month must not change what a report from today says.
 */
export type ReportPlace = {
  relation: "inside" | "next_to";
  ruleType: RuleType;
  /** The regulation or the parking the vehicle was in or beside. */
  name: string;
  /** Metres to the nearest place it could have been parked. */
  parkingDistanceM: number;
};

export type ReportedDevice = {
  id: string;
  /** `MVV-182`. One counter per client, never reused. */
  caseNumber: string;
  status: ReportStatus;
  outcome?: ReportOutcome;
  rejectReason?: RejectReason;
  reason: ReportReason;
  /** Null while a citizen report waits for a coordinator to pick it. */
  operator: string | null;
  /** The vehicle's short id, as a plate is read. Null when nobody knows it. */
  vehicleId: string | null;
  vehicleType: string;
  origin: ReportOrigin;
  reportedAt: string;
  closedAt?: string;
  /** [lon, lat]. */
  position: [number, number];
  /** The reporter's words. */
  comment?: string;
  /** How many photos the reporter attached. The files load separately. */
  photos: number;
  /** Photos taken in this session, shown until the page is left. */
  photoUrls?: string[];
  place?: ReportPlace;
  events: ReportEvent[];
};

export type ControlVehicle = {
  /** Short id, the first block of the MDS device id. */
  id: string;
  operator: string;
  type: string;
  state: string;
  battery: number | null;
  lastEventAt: string;
  position: [number, number];
};

export type ControlInfringement = {
  id: string;
  vehicleId: string;
  operator: string;
  vehicleType: string;
  /** The rule being broken, as the infringements stream names it. */
  rule: string;
  since: string;
  position: [number, number];
};

export type ControlLayer = "reports" | "infringements" | "vehicles" | "regulations";

const LAYERS: { id: ControlLayer; label: string }[] = [
  { id: "reports", label: "Reported devices" },
  { id: "infringements", label: "Infringements" },
  { id: "vehicles", label: "Vehicles" },
  { id: "regulations", label: "Regulations" },
];

/**
 * The rule types this page draws: the ones that answer "may a vehicle be
 * here". A multi-parking regulation is drawn as its own parking and
 * no-parking rules, so it needs no entry.
 */
export const CONTROL_RULE_TYPES: RuleType[] = [
  "parking",
  "no_parking",
  "no_go",
  "low_speed",
];

/** One area of one rule in force: its outline, and the type that colours it. */
type RuleArea = { ring: [number, number][]; type: RuleType };

const VEHICLE_LABEL: Record<string, string> = {
  scooter: "Scooter",
  bicycle: "Bike",
  bike: "Bike",
  cargo_bicycle: "Cargo bike",
  moped: "Moped",
  car: "Car",
  unknown: "Unknown",
};

const vehicleLabel = (type: string) =>
  VEHICLE_LABEL[type] ?? type.replace(/_/g, " ");

const STATE_LABEL: Record<string, string> = {
  available: "Available",
  reserved: "Reserved",
  non_operational: "Not in service",
  unknown: "Unknown",
};

/* -------------------------------------------------------------------------- */
/* Sample data                                                                */
/* -------------------------------------------------------------------------- */

const ev = (
  at: string,
  kind: ReportEvent["kind"],
  by?: string,
  note?: string,
): ReportEvent => ({ at, kind, ...(by ? { by } : {}), ...(note ? { note } : {}) });

const HISTORIC: ReportPlace = {
  relation: "inside",
  ruleType: "no_parking",
  name: "No parking · Historic centre",
  parkingDistanceM: 38,
};

/**
 * Reports in Baixa, one for every state the lifecycle has.
 *
 * The open ones sit on real vehicles of the sample fleet, so the dot is on the
 * vehicle it is about and reporting that vehicle again is refused. The closed
 * ones show each way a report ends: fixed, moved, rejected, deleted and
 * abandoned.
 */
export const SAMPLE_REPORTS: ReportedDevice[] = [
  {
    id: "r-159",
    caseNumber: "LIS-159",
    status: "pending_review",
    reason: "traffic_obstruction",
    operator: null,
    vehicleId: null,
    vehicleType: "bicycle",
    origin: "citizen",
    reportedAt: "2026-09-29T08:59:00Z",
    position: [-9.1385, 38.7118],
    comment: "Bike across the tram stop. No brand I can read on it.",
    photos: 1,
    place: HISTORIC,
    events: [ev("2026-09-29T08:59:00Z", "reported")],
  },
  {
    id: "r-160",
    caseNumber: "LIS-160",
    status: "new",
    reason: "bad_parking",
    operator: "Voi",
    vehicleId: "37b9f50d",
    vehicleType: "scooter",
    origin: "officer",
    reportedAt: "2026-09-29T15:00:00Z",
    position: [-9.13945, 38.71291],
    photos: 1,
    place: {
      relation: "next_to",
      ruleType: "parking",
      name: "Parking bays · Baixa",
      parkingDistanceM: 4,
    },
    events: [
      ev("2026-09-29T15:00:00Z", "reported", "Inês Duarte"),
      ev("2026-09-29T15:00:00Z", "sent"),
    ],
  },
  {
    id: "r-184",
    caseNumber: "LIS-184",
    status: "new",
    reason: "bad_parking",
    operator: "Lime",
    vehicleId: "d279f03a",
    vehicleType: "bicycle",
    origin: "automatic",
    reportedAt: "2026-09-28T09:10:00Z",
    position: [-9.14108, 38.71126],
    photos: 0,
    place: { ...HISTORIC, parkingDistanceM: 61 },
    events: [
      ev("2026-09-28T09:10:00Z", "reported"),
      ev("2026-09-28T09:10:00Z", "sent"),
    ],
  },
  {
    id: "r-183",
    caseNumber: "LIS-183",
    status: "seen",
    reason: "bad_parking",
    operator: "Bolt",
    vehicleId: "cb62b199",
    vehicleType: "scooter",
    origin: "citizen",
    reportedAt: "2026-10-01T03:40:00Z",
    position: [-9.1407, 38.71369],
    comment: "Left in front of the pharmacy door.",
    photos: 2,
    place: { ...HISTORIC, parkingDistanceM: 22 },
    events: [
      ev("2026-10-01T03:40:00Z", "reported"),
      ev("2026-10-01T03:40:00Z", "sent"),
      ev("2026-10-01T04:05:00Z", "seen"),
    ],
  },
  {
    id: "r-185",
    caseNumber: "LIS-185",
    status: "new",
    reason: "defect_damage",
    operator: "Dott",
    vehicleId: "ec1ea4cf",
    vehicleType: "bicycle",
    origin: "officer",
    reportedAt: "2026-10-01T07:45:00Z",
    position: [-9.13792, 38.71344],
    comment: "Front wheel bent, lying on the pavement.",
    photos: 1,
    place: { ...HISTORIC, parkingDistanceM: 47 },
    events: [
      ev("2026-10-01T07:45:00Z", "reported", "Rui Antunes"),
      ev("2026-10-01T07:45:00Z", "sent"),
    ],
  },
  {
    id: "r-182",
    caseNumber: "LIS-182",
    status: "new",
    reason: "traffic_danger",
    operator: "Voi",
    vehicleId: "c2ae8a5e",
    vehicleType: "scooter",
    origin: "officer",
    reportedAt: "2026-10-01T08:25:00Z",
    position: [-9.14113, 38.7152],
    comment: "Fallen into the cycle lane on a blind corner.",
    photos: 1,
    place: { ...HISTORIC, parkingDistanceM: 41 },
    events: [
      ev("2026-10-01T08:25:00Z", "reported", "Rui Antunes"),
      ev("2026-10-01T08:25:00Z", "sent"),
    ],
  },
  {
    id: "r-178",
    caseNumber: "LIS-178",
    status: "closed",
    outcome: "fixed_on_site",
    reason: "traffic_danger",
    operator: "Voi",
    vehicleId: "15341204",
    vehicleType: "scooter",
    origin: "officer",
    reportedAt: "2026-09-30T11:04:00Z",
    closedAt: "2026-09-30T11:12:00Z",
    position: [-9.14187, 38.71366],
    photos: 1,
    place: { ...HISTORIC, parkingDistanceM: 41 },
    events: [
      ev("2026-09-30T11:04:00Z", "reported", "Inês Duarte"),
      ev("2026-09-30T11:04:00Z", "sent"),
      ev("2026-09-30T11:06:00Z", "seen"),
      ev("2026-09-30T11:12:00Z", "fixed_on_site", "Voi", "Stood back up and moved to the bay."),
    ],
  },
  {
    id: "r-180",
    caseNumber: "LIS-180",
    status: "closed",
    outcome: "rejected",
    rejectReason: "legal_parking",
    reason: "traffic_danger",
    operator: "Voi",
    vehicleId: "377dcea7",
    vehicleType: "scooter",
    origin: "officer",
    reportedAt: "2026-09-30T11:32:00Z",
    closedAt: "2026-09-30T11:56:00Z",
    position: [-9.14255, 38.71544],
    photos: 0,
    place: {
      relation: "next_to",
      ruleType: "parking",
      name: "Parking bays · Chiado",
      parkingDistanceM: 2,
    },
    events: [
      ev("2026-09-30T11:32:00Z", "reported", "Rui Antunes"),
      ev("2026-09-30T11:32:00Z", "sent"),
      ev("2026-09-30T11:40:00Z", "seen"),
      ev("2026-09-30T11:56:00Z", "rejected", "Voi", "Inside the bay; the GPS point is 2 m off."),
    ],
  },
  {
    id: "r-179",
    caseNumber: "LIS-179",
    status: "closed",
    outcome: "moved",
    reason: "traffic_obstruction",
    operator: "Voi",
    vehicleId: "4c1185e7",
    vehicleType: "scooter",
    origin: "officer",
    reportedAt: "2026-09-30T09:31:00Z",
    closedAt: "2026-09-30T11:31:00Z",
    position: [-9.13496, 38.71106],
    photos: 0,
    place: { ...HISTORIC, parkingDistanceM: 55 },
    events: [
      ev("2026-09-30T09:31:00Z", "reported", "Inês Duarte"),
      ev("2026-09-30T09:31:00Z", "sent"),
      ev("2026-09-30T11:31:00Z", "moved"),
    ],
  },
  {
    id: "r-175",
    caseNumber: "LIS-175",
    status: "closed",
    outcome: "deleted",
    reason: "bad_parking",
    operator: "Bolt",
    vehicleId: "33fc161a",
    vehicleType: "scooter",
    origin: "automatic",
    reportedAt: "2026-09-30T14:00:00Z",
    closedAt: "2026-09-30T14:20:00Z",
    position: [-9.14222, 38.71297],
    photos: 0,
    place: { ...HISTORIC, parkingDistanceM: 18 },
    events: [
      ev("2026-09-30T14:00:00Z", "reported"),
      ev("2026-09-30T14:00:00Z", "sent"),
      ev("2026-09-30T14:20:00Z", "deleted", "Inês Duarte", "Zone was drawn over the bay by mistake."),
    ],
  },
  {
    id: "r-171",
    caseNumber: "LIS-171",
    status: "closed",
    outcome: "abandoned",
    reason: "bad_parking",
    operator: "Gira",
    vehicleId: "a5cc370b",
    vehicleType: "bicycle",
    origin: "automatic",
    reportedAt: "2026-09-22T10:00:00Z",
    closedAt: "2026-09-29T10:00:00Z",
    position: [-9.14136, 38.71021],
    photos: 0,
    place: { ...HISTORIC, parkingDistanceM: 73 },
    events: [
      ev("2026-09-22T10:00:00Z", "reported"),
      ev("2026-09-22T10:00:00Z", "sent"),
      ev("2026-09-29T10:00:00Z", "abandoned"),
    ],
  },
];

/* -------------------------------------------------------------------------- */
/* Words                                                                      */
/* -------------------------------------------------------------------------- */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** "35 min", "5 h", "2 d". How long something has been, or was, open. */
export function durationLabel(ms: number): string {
  if (ms < HOUR) return `${Math.max(1, Math.round(ms / MINUTE))} min`;
  if (ms < DAY) return `${Math.round(ms / HOUR)} h`;
  return `${Math.round(ms / DAY)} d`;
}

/**
 * Dates are written in UTC so the server's markup and the browser's first
 * paint agree. A host passes real times and its own formatter.
 */
const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});
const TIME = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

const dateLabel = (iso: string) => DATE.format(Date.parse(iso));
const timeLabel = (iso: string) => TIME.format(Date.parse(iso));

const isOpen = (report: ReportedDevice) => report.status !== "closed";

function statusOf(report: ReportedDevice): { label: string; tone: StatusTone } {
  switch (report.status) {
    case "pending_review":
      return { label: "Pending review", tone: "warning" };
    case "new":
      return { label: "New", tone: "destructive" };
    case "seen":
      return { label: "Seen", tone: "info" };
    default:
      return report.outcome === "rejected"
        ? { label: "Rejected", tone: "neutral" }
        : report.outcome === "abandoned"
          ? { label: "Abandoned", tone: "neutral" }
          : { label: "Resolved", tone: "success" };
  }
}

function outcomeLabel(report: ReportedDevice): string {
  switch (report.outcome) {
    case "fixed_on_site":
      return "Fixed on site";
    case "moved":
      return "Vehicle moved";
    case "deleted":
      return "Deleted";
    case "abandoned":
      return "Abandoned after 7 days";
    case "rejected": {
      const why = REJECT_REASONS.find((r) => r.value === report.rejectReason);
      return why ? `Rejected · ${why.label.toLowerCase()}` : "Rejected";
    }
    default:
      return "";
  }
}

function eventTitle(event: ReportEvent, report: ReportedDevice): string {
  switch (event.kind) {
    case "reported":
      return report.origin === "automatic"
        ? "Reported automatically, after 2 hours in a no-parking zone"
        : report.origin === "citizen"
          ? "Reported by a citizen"
          : `Reported by ${event.by ?? "an officer"}`;
    case "reviewed":
      return `Reviewed by ${event.by ?? "a coordinator"}`;
    case "sent":
      return `E-mail to ${report.operator ?? "the operator"} with the link to this case`;
    case "seen":
      return `${report.operator ?? "The operator"} opened the case`;
    case "fixed_on_site":
      return `Fixed on site by ${event.by ?? report.operator ?? "the operator"}`;
    case "rejected":
      return `${outcomeLabel(report)}, by ${event.by ?? report.operator ?? "the operator"}`;
    case "moved":
      return "Closed: the vehicle moved";
    case "deleted":
      return `Deleted by ${event.by ?? "a coordinator"}`;
    default:
      return "Abandoned after 7 days with no answer";
  }
}

const EVENT_TONE: Partial<Record<ReportEvent["kind"], StatusTone>> = {
  seen: "info",
  fixed_on_site: "success",
  moved: "success",
};

const placeLine = (place: ReportPlace) =>
  `${place.relation === "inside" ? "Inside" : "Next to"} "${place.name}"`;

/** Google Maps, opened on Street View at the spot. Needs no key. */
const streetViewUrl = ([lon, lat]: [number, number]) =>
  `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lon}`;

/**
 * The work order: what waits on the city first, then the oldest.
 *
 * Katell, 19 Nov: "a default to-handle filter, pending review first, oldest
 * first, so they go row by row, no search." Closed reports go the other way,
 * newest first, because a closed list is read to find the one that just ended.
 */
function workOrder(a: ReportedDevice, b: ReportedDevice): number {
  if (isOpen(a) !== isOpen(b)) return isOpen(a) ? -1 : 1;
  if (!isOpen(a))
    return Date.parse(b.closedAt ?? b.reportedAt) - Date.parse(a.closedAt ?? a.reportedAt);
  const pending = (r: ReportedDevice) => (r.status === "pending_review" ? 0 : 1);
  if (pending(a) !== pending(b)) return pending(a) - pending(b);
  return Date.parse(a.reportedAt) - Date.parse(b.reportedAt);
}

/* -------------------------------------------------------------------------- */
/* Sample feeds                                                               */
/* -------------------------------------------------------------------------- */

async function loadRows(
  file: string,
  signal: AbortSignal,
): Promise<{ row: (column: string) => string; position: [number, number] }[]> {
  const res = await fetch(`${BASE_PATH}/data/${file}`, { signal });
  if (!res.ok) throw new Error(`${file}: ${res.status}`);
  const sample = parseSample(await res.text());
  if (!sample || sample.geometryAt < 0) return [];
  const at = new Map(sample.header.map((name, index) => [name, index]));
  const out: { row: (column: string) => string; position: [number, number] }[] = [];
  for (const cells of sample.rows) {
    const position = firstPosition(cells[sample.geometryAt] ?? "");
    if (!position) continue;
    out.push({ row: (column) => cells[at.get(column) ?? -1] ?? "", position });
  }
  return out;
}

/**
 * The live fleet and the open infringements, from the files the Data Hub
 * lists. A host passes `vehicles` and `infringements` and none of this runs.
 */
async function loadSampleFeeds(signal: AbortSignal): Promise<{
  vehicles: ControlVehicle[];
  infringements: ControlInfringement[];
}> {
  const [vehicles, infringements] = await Promise.all([
    loadRows("mds-vehicles-lisbon.csv", signal),
    loadRows("infringements-lisbon.csv", signal),
  ]);
  return {
    vehicles: vehicles
      // A removed vehicle is not on the street, which is the only place this
      // page looks.
      .filter(({ row }) => row("state") !== "removed")
      .map(({ row, position }) => ({
        id: row("device_id").slice(0, 8),
        operator: row("provider_name"),
        type: row("vehicle_type"),
        state: row("state"),
        battery: row("battery_pct") ? Number(row("battery_pct")) : null,
        lastEventAt: row("last_event_time"),
        position,
      })),
    infringements: infringements
      .filter(({ row }) => row("status") === "Open")
      .map(({ row, position }) => ({
        id: row("infringement_id"),
        vehicleId: row("device_id").slice(0, 8),
        operator: row("provider_name"),
        vehicleType: row("vehicle_type"),
        rule: row("infringement_type"),
        since: row("detected_at"),
        position,
      })),
  };
}

/* -------------------------------------------------------------------------- */
/* Small parts                                                                */
/* -------------------------------------------------------------------------- */

/** The operator's mark where its name is written. Decorative: the name follows. */
function OperatorMark({ operator, size = 18 }: { operator: string; size?: number }) {
  const style = operatorStyle(operator);
  if (!style) return null;
  return (
    <CategoryBadge
      color={badgeColor(style)}
      logo={style.logo}
      logoKind={style.logoKind}
      size={size}
    />
  );
}

function OperatorName({ operator }: { operator: string | null }) {
  if (!operator) return <span className="text-muted-foreground">Not set</span>;
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <OperatorMark operator={operator} />
      <span className="truncate">{operator}</span>
    </span>
  );
}

/**
 * The mark a layer draws, beside the switch that shows it. Four switches that
 * each carry their mark are the legend; a separate legend would say it twice.
 */
function LayerMark({ layer }: { layer: ControlLayer }) {
  if (layer === "reports")
    return <span aria-hidden className="bg-destructive ring-background size-3 rounded-full ring-2" />;
  if (layer === "infringements")
    return (
      <span aria-hidden className="border-destructive-ink bg-background size-3 rounded-full border-[2.5px]" />
    );
  if (layer === "vehicles")
    return <span aria-hidden className="bg-muted-foreground size-2.5 rounded-full" />;
  // The no-parking colour, as the map paints it. A map colour, so it is the
  // literal the Regulations page uses and not a theme token.
  const color = ruleTypeColor("no_parking");
  return (
    <span
      aria-hidden
      className="size-3 rounded-[3px] border-[1.5px]"
      style={{ borderColor: color, backgroundColor: `color-mix(in srgb, ${color} 30%, transparent)` }}
    />
  );
}

/**
 * A switch for one layer. Pressed is shown; not pressed is hidden.
 *
 * The eye is the state and the label never changes, so the name a screen
 * reader hears is the layer's and `aria-pressed` says whether it is drawn.
 */
function LayerToggle({
  layer,
  label,
  pressed,
  onPressedChange,
}: {
  layer: ControlLayer;
  label: string;
  pressed: boolean;
  onPressedChange: (next: boolean) => void;
}) {
  return (
    <Toggle
      variant="outline"
      pressed={pressed}
      onPressedChange={onPressedChange}
      data-slot="control-layer-toggle"
      data-layer={layer}
      className={cn(
        "bg-card aria-pressed:bg-card h-11 shrink-0 gap-2 rounded-full px-3.5 shadow-xs",
        "lg:h-8 lg:rounded-lg lg:px-2.5 lg:shadow-none lg:pointer-coarse:h-11",
        !pressed && "text-muted-foreground",
      )}
    >
      {pressed ? <Eye aria-hidden /> : <EyeOff aria-hidden />}
      <LayerMark layer={layer} />
      {label}
    </Toggle>
  );
}

/** One choice among a few, as a pill a thumb can hit. */
function Chip({
  pressed,
  onPressedChange,
  children,
  className,
}: {
  pressed: boolean;
  onPressedChange: (next: boolean) => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Toggle
      variant="outline"
      pressed={pressed}
      onPressedChange={onPressedChange}
      className={cn(
        "h-11 shrink-0 gap-1.5 rounded-full px-3.5 lg:h-8 lg:px-3 lg:pointer-coarse:h-11",
        "aria-pressed:border-primary-ink aria-pressed:bg-primary-ink/10 aria-pressed:text-foreground",
        className,
      )}
    >
      {children}
    </Toggle>
  );
}

export type ListScope = "open" | "closed" | "all";

/** To handle, Closed, All. One is always chosen, so pressing the chosen one does nothing. */
function ScopeChips({
  value,
  onChange,
  counts,
}: {
  value: ListScope;
  onChange: (next: ListScope) => void;
  counts: Record<ListScope, number>;
}) {
  const items: { value: ListScope; label: string }[] = [
    { value: "open", label: "To handle" },
    { value: "closed", label: "Closed" },
    { value: "all", label: "All" },
  ];
  return (
    <div role="group" aria-label="Which reports" className="flex items-center gap-1.5">
      {items.map((item) => (
        <Chip
          key={item.value}
          pressed={value === item.value}
          onPressedChange={(next) => {
            if (next) onChange(item.value);
          }}
        >
          {item.label}
          <span className="text-muted-foreground tabular-nums">{counts[item.value]}</span>
        </Chip>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Filters                                                                    */
/* -------------------------------------------------------------------------- */

export type ControlFilters = {
  /** Empty means every operator. */
  operators: string[];
  /** Empty means every vehicle type. */
  vehicleTypes: string[];
  /** Empty means every status. */
  statuses: ReportStatus[];
  /** Empty means every regulation type. */
  ruleTypes: RuleType[];
  /**
   * Empty means every kind of infringement.
   *
   * The rule a vehicle broke, as the infringements stream names it, and NOT a
   * `RuleType`. The two are different vocabularies and only part of one maps
   * onto the other: the feed says "Sidewalk parking", "Blocking access" and
   * "Fallen vehicle", none of which is a regulation type, while a regulation
   * type like a fleet cap is nothing a parked vehicle can break.
   *
   * This filter exists because Gothenburg reported the regulation-type filter
   * being "lost" on the Infringements tab. It was not lost; it had never
   * narrowed that table, because there was nothing on an infringement for it
   * to match. The tab needed a filter of its own.
   */
  infringementTypes: string[];
};

const NO_FILTERS: ControlFilters = {
  operators: [],
  vehicleTypes: [],
  statuses: [],
  ruleTypes: [],
  infringementTypes: [],
};

const STATUS_OPTIONS: { value: ReportStatus; label: string; dot: string }[] = [
  { value: "pending_review", label: "Pending review", dot: "bg-warning" },
  { value: "new", label: "New", dot: "bg-destructive" },
  { value: "seen", label: "Seen", dot: "bg-info" },
  { value: "closed", label: "Closed", dot: "bg-muted-foreground" },
];

const countFilters = (filters: ControlFilters) =>
  filters.operators.length +
  filters.vehicleTypes.length +
  filters.statuses.length +
  filters.ruleTypes.length +
  filters.infringementTypes.length;

function toggled<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

type FilterGroup = {
  key: keyof ControlFilters;
  label: string;
  /**
   * What this filter narrows, said in the menu.
   *
   * Not decoration. These five filters have four different reaches: operator
   * and vehicle type narrow all three tables, status narrows reported devices
   * alone, infringement type narrows the infringements, and regulation type
   * narrows no table at all -- it dims the shapes on the map. They all wore
   * the same button and the same count badge, so a reader who set one and saw
   * nothing move concluded the filter was broken. Gothenburg concluded exactly
   * that.
   */
  scope: string;
  options: { value: string; label: string; mark?: React.ReactNode }[];
};

/**
 * Every filter and what each offers, in one list.
 *
 * Two surfaces draw them -- menus over the desktop map, pills in the sheet --
 * and a filter that existed in one and not the other is the kind of gap that
 * is found by a client. It was: the sheet had Clear all and the desktop bar
 * did not, which is half of why somebody re-ticked eight boxes by hand.
 */
function useFilterGroups({
  operators,
  vehicleTypes,
  ruleTypes,
  infringementTypes,
  showOperators,
}: {
  operators: readonly string[];
  vehicleTypes: string[];
  ruleTypes: RuleType[];
  infringementTypes: string[];
  showOperators: boolean;
}): FilterGroup[] {
  return React.useMemo(() => {
    const groups: FilterGroup[] = [];
    // An operator sees one operator: its own. A filter with one value is a
    // control that cannot change anything.
    if (showOperators)
      groups.push({
        key: "operators",
        label: "Operator",
        scope: "every table and the map",
        options: operators.map((o) => ({
          value: o,
          label: o,
          mark: <OperatorMark operator={o} size={16} />,
        })),
      });
    groups.push({
      key: "vehicleTypes",
      label: "Vehicle type",
      scope: "every table and the map",
      options: vehicleTypes.map((v) => ({ value: v, label: vehicleLabel(v) })),
    });
    groups.push({
      key: "statuses",
      label: "Status",
      scope: "reported devices",
      options: STATUS_OPTIONS.map((s) => ({
        value: s.value,
        label: s.label,
        mark: <span aria-hidden className={cn("size-2 rounded-full", s.dot)} />,
      })),
    });
    if (infringementTypes.length)
      groups.push({
        key: "infringementTypes",
        label: "Infringement",
        scope: "infringements",
        options: infringementTypes.map((rule) => ({ value: rule, label: rule })),
      });
    groups.push({
      key: "ruleTypes",
      label: "Regulation type",
      scope: "the regulation areas on the map",
      options: ruleTypes.map((type) => ({
        value: type,
        label: RULE_TYPES[type].label,
        mark: <RuleTypeIcon type={type} size="sm" />,
      })),
    });
    return groups;
  }, [operators, vehicleTypes, ruleTypes, infringementTypes, showOperators]);
}

/**
 * The filters as menus, for a pointer: Katell's bar.
 *
 * A `FacetFilterBar` and not a row of divs, because that is a `Menubar`: five
 * independent menus side by side spend the first click of every move closing
 * the one that was already open, so moving from Operator to Status reads as a
 * menu that needs clicking twice. That is where Gothenburg's five rage clicks
 * landed -- every one of them on opening a filter.
 */
function FilterMenus({
  groups,
  filters,
  onChange,
  onClear,
}: {
  groups: FilterGroup[];
  filters: ControlFilters;
  onChange: (next: ControlFilters) => void;
  onClear: () => void;
}) {
  return (
    <FacetFilterBar active={countFilters(filters)} onClear={onClear}>
      {groups.map((group) => (
        <FacetFilter
          key={group.key}
          label={group.label}
          scope={group.scope}
          options={group.options}
          value={filters[group.key] as string[]}
          onValueChange={(next) => onChange({ ...filters, [group.key]: next })}
          className={ON_MAP}
        />
      ))}
    </FacetFilterBar>
  );
}

/** The filters as pills, for a thumb: the sheet's Filters view. */
function FilterSheet({
  groups,
  filters,
  onChange,
  results,
  onDone,
}: {
  groups: FilterGroup[];
  filters: ControlFilters;
  onChange: (next: ControlFilters) => void;
  results: number;
  onDone: () => void;
}) {
  const active = countFilters(filters);
  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pb-4">
        {groups.map((group) => {
          const chosen = filters[group.key] as string[];
          return (
            <div key={group.key} role="group" aria-label={group.label} className="flex flex-col gap-2">
              <h4 className="text-sm font-medium">{group.label}</h4>
              <div className="flex flex-wrap gap-1.5">
                {group.options.map((option) => (
                  <Chip
                    key={option.value}
                    pressed={chosen.includes(option.value)}
                    onPressedChange={() =>
                      onChange({
                        ...filters,
                        [group.key]: toggled(chosen, option.value),
                      })
                    }
                  >
                    {option.mark}
                    {option.label}
                  </Chip>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex shrink-0 items-center gap-2 border-t p-3">
        <Button
          variant="ghost"
          className="h-11"
          disabled={active === 0}
          onClick={() => onChange(NO_FILTERS)}
        >
          Clear all
        </Button>
        <Button className="h-11 flex-1" onClick={onDone}>
          Show {results} {results === 1 ? "report" : "reports"}
        </Button>
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Map                                                                        */
/* -------------------------------------------------------------------------- */

const REPORT_SOURCE = "control-reports";
const REPORT_LAYER = `${REPORT_SOURCE}-dots`;
const INFRINGEMENT_SOURCE = "control-infringements";
const INFRINGEMENT_LAYER = `${INFRINGEMENT_SOURCE}-rings`;
const RING_SOURCE = "control-selected";
const RING_LAYER = `${RING_SOURCE}-ring`;
const VEHICLE_ID = "control-vehicles";
const VEHICLE_LAYERS = [`${VEHICLE_ID}-dots`, `${VEHICLE_ID}-logos`];
const RULE_SOURCE = "control-regulations";
const RULE_FILL = `${RULE_SOURCE}-fill`;
const RULE_LINE = `${RULE_SOURCE}-line`;
/** Bottom to top. The three this file draws stay above everything a hook adds. */
const OWN_LAYERS = [INFRINGEMENT_LAYER, REPORT_LAYER, RING_LAYER];

/** The zoom the vehicle dots become operator badges at. */
const LOGO_ZOOM = 14.5;

/**
 * Half the side of the box a tap is tested against, in screen pixels.
 *
 * 16 makes a 32px target around the tap, which with the mark's own radius is
 * the 44px a thumb is promised everywhere else on this page. The nearest mark
 * inside the box is the one taken, so a wide box never picks a neighbour.
 */
const HIT_PADDING = 16;

/**
 * The only GeoJSON this file makes: points and areas with an id and a key.
 * Spelled out so the file compiles in a project that has not installed
 * @types/geojson.
 */
type Collection = {
  type: "FeatureCollection";
  features: {
    type: "Feature";
    geometry:
      | { type: "Point"; coordinates: [number, number] }
      | { type: "Polygon"; coordinates: [number, number][][] };
    properties: { id: string; key: string };
  }[];
};

const EMPTY: Collection = { type: "FeatureCollection", features: [] };

const areas = (items: RuleArea[]): Collection => ({
  type: "FeatureCollection",
  features: items.map((item, index) => ({
    type: "Feature",
    geometry: { type: "Polygon", coordinates: [item.ring] },
    properties: { id: String(index), key: item.type },
  })),
});

const points = (
  items: { id: string; position: [number, number]; key?: string }[],
): Collection => ({
  type: "FeatureCollection",
  features: items.map((item) => ({
    type: "Feature",
    geometry: { type: "Point", coordinates: item.position },
    properties: { id: item.id, key: item.key ?? "" },
  })),
});

export type MapHit =
  | { kind: "report"; id: string }
  | { kind: "infringement"; id: string }
  | { kind: "vehicle"; id: string };

/**
 * The map and its four layers.
 *
 * Vehicles are drawn by the house point layer, so a vehicle carries the
 * operator mark the Map page gives it. The rest is this file's own. The
 * regulations use the Regulations page's colours at a fainter fill, because
 * here every rule is on the map at once. Infringements and reported devices
 * are two circle layers, because what tells them apart is shape: a hollow
 * ring is something detected, a filled dot is something reported.
 */
function ControlMap({
  className,
  compact,
  reports,
  infringements,
  vehicles,
  shapes,
  selected,
  focus,
  onSelect,
  onNotice,
}: {
  className?: string;
  compact: boolean;
  reports: ReportedDevice[];
  infringements: ControlInfringement[];
  vehicles: ControlVehicle[];
  shapes: RuleArea[];
  /** Where the ring is drawn, or null. */
  selected: [number, number] | null;
  /** A place to move the camera to. A new `key` moves it again. */
  focus: { position: [number, number]; key: number } | null;
  onSelect: (hit: MapHit | null) => void;
  onNotice: (message: string) => void;
}) {
  const [map, setMap] = React.useState<MapLibreMap | null>(null);
  /** Counts styles, so the layers below are rebuilt after a theme switch. */
  const [epoch, setEpoch] = React.useState(0);
  /** Counts builds, so the data effects run again once there is a source. */
  const [built, setBuilt] = React.useState(0);
  const [locating, setLocating] = React.useState(false);
  const root = React.useRef<HTMLDivElement>(null);
  // Read through a ref by the click handler below. The parent's handler
  // closes over what is open right now, and a listener bound once would go on
  // calling the one from the render it was bound in.
  const onSelectRef = React.useRef(onSelect);
  onSelectRef.current = onSelect;

  /* ---- the house layer -------------------------------------------------- */

  const vehicleStyles = React.useMemo(
    () => resolveStyles([...OPERATORS], undefined, operatorStyles(OPERATORS)),
    [],
  );
  const vehiclePoints = React.useMemo(
    () => vehicles.map((v) => ({ position: v.position, category: v.operator })),
    [vehicles],
  );
  useCategoryPointLayer({
    map,
    enabled: vehiclePoints.length > 0,
    points: vehiclePoints,
    styles: vehicleStyles,
    logoZoom: LOGO_ZOOM,
    radius: 6,
    id: VEHICLE_ID,
  });

  /* ---- this file's layers ----------------------------------------------- */

  React.useEffect(() => {
    if (!map) return;
    // Read from the theme each time the style is rebuilt: MapLibre cannot
    // follow a CSS variable, and these four are the status colours the badges
    // beside the map use.
    const color = {
      pending_review: resolveCssColor("--warning"),
      new: resolveCssColor("--destructive"),
      seen: resolveCssColor("--info"),
      closed: resolveCssColor("--muted-foreground"),
      halo: resolveCssColor("--background"),
      ring: resolveCssColor("--primary"),
    };
    // No fallback colours. A map that cannot read the theme draws no reports
    // rather than reports in a colour that means something else.
    if (Object.values(color).some((value) => !value)) return;
    // The rule colours are the Regulations page's own, as literals: they are
    // map colours and do not change with the theme.
    const ruleColor = [
      "match",
      ["get", "key"],
      ...CONTROL_RULE_TYPES.flatMap((type) => [type, ruleTypeColor(type)]),
      ruleTypeColor("no_parking"),
    ] as unknown as string;
    try {
      for (const id of [RULE_SOURCE, INFRINGEMENT_SOURCE, REPORT_SOURCE, RING_SOURCE])
        if (!map.getSource(id)) map.addSource(id, { type: "geojson", data: EMPTY });
      // Under the vehicles, whichever was added first.
      const under = VEHICLE_LAYERS.find((id) => map.getLayer(id));
      if (!map.getLayer(RULE_FILL))
        map.addLayer(
          {
            id: RULE_FILL,
            type: "fill",
            source: RULE_SOURCE,
            paint: {
              "fill-color": ruleColor,
              /*
                Fainter than the Regulations page fills the same areas. There
                one regulation is on the map; here every rule in force is, and
                a no-parking rule is often a whole district, so at the house
                opacity the city turns amber and the marks drown in it. Parking
                is the exception: it is small, and it is the answer to "where
                should this have been", so it is the one fill that reads.
              */
              "fill-opacity": ["match", ["get", "key"], "parking", 0.4, 0.1],
            },
          },
          under,
        );
      if (!map.getLayer(RULE_LINE))
        map.addLayer(
          {
            id: RULE_LINE,
            type: "line",
            source: RULE_SOURCE,
            paint: {
              "line-color": ruleColor,
              "line-width": 1.5,
              "line-opacity": 0.9,
            },
          },
          under,
        );
      if (!map.getLayer(INFRINGEMENT_LAYER))
        map.addLayer({
          id: INFRINGEMENT_LAYER,
          type: "circle",
          source: INFRINGEMENT_SOURCE,
          paint: {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 2.5, 15, 5.5],
            "circle-color": color.halo!,
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 11, 1.5, 15, 2.5],
            "circle-stroke-color": color.new!,
          },
        });
      if (!map.getLayer(REPORT_LAYER))
        map.addLayer({
          id: REPORT_LAYER,
          type: "circle",
          source: REPORT_SOURCE,
          paint: {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 5, 15, 10],
            "circle-color": [
              "match",
              ["get", "key"],
              "pending_review",
              color.pending_review!,
              "new",
              color.new!,
              "seen",
              color.seen!,
              color.closed!,
            ],
            "circle-stroke-width": 2.5,
            "circle-stroke-color": color.halo!,
          },
        });
      if (!map.getLayer(RING_LAYER))
        map.addLayer({
          id: RING_LAYER,
          type: "circle",
          source: RING_SOURCE,
          paint: {
            "circle-radius": 17,
            // Transparent rather than unset: a circle layer always paints a
            // fill, and the default would hide the mark it points at.
            "circle-color": "rgba(0, 0, 0, 0)",
            "circle-stroke-width": 3,
            "circle-stroke-color": color.ring!,
          },
        });
    } catch {
      return; // the style is not ready, or the map is being torn down
    }
    setBuilt((n) => n + 1);

    /**
     * Keeps the three layers on top.
     *
     * The house hooks add their layers whenever their data arrives, and the
     * operator badges later still, once their images are composed -- so a
     * layer added now is not the last one for long. Checked on idle and moved
     * only when the order is actually wrong: moving a layer repaints, and a
     * repaint ends in another idle.
     */
    const raise = () => {
      try {
        const order = (map.getStyle().layers ?? []).map((layer) => layer.id);
        if (order.slice(-OWN_LAYERS.length).join() === OWN_LAYERS.join()) return;
        for (const id of OWN_LAYERS) if (map.getLayer(id)) map.moveLayer(id);
      } catch {
        /* between styles */
      }
    };
    map.on("idle", raise);
    return () => {
      map.off("idle", raise);
      try {
        for (const id of [...OWN_LAYERS].reverse().concat(RULE_LINE, RULE_FILL))
          if (map.getLayer(id)) map.removeLayer(id);
        for (const id of [RULE_SOURCE, INFRINGEMENT_SOURCE, REPORT_SOURCE, RING_SOURCE])
          if (map.getSource(id)) map.removeSource(id);
      } catch {
        /* the map is gone */
      }
    };
  }, [map, epoch]);

  const setData = React.useCallback(
    (source: string, data: Collection) => {
      try {
        (map?.getSource(source) as GeoJSONSource | undefined)?.setData(data);
      } catch {
        /* the source is not there yet; the build effect will catch up */
      }
    },
    [map],
  );

  React.useEffect(() => {
    setData(
      REPORT_SOURCE,
      points(reports.map((r) => ({ id: r.id, position: r.position, key: r.status }))),
    );
  }, [setData, built, reports]);

  React.useEffect(() => {
    setData(INFRINGEMENT_SOURCE, points(infringements));
  }, [setData, built, infringements]);

  React.useEffect(() => {
    setData(RULE_SOURCE, areas(shapes));
  }, [setData, built, shapes]);

  React.useEffect(() => {
    setData(RING_SOURCE, selected ? points([{ id: "selected", position: selected }]) : EMPTY);
  }, [setData, built, selected]);

  /* ---- camera ----------------------------------------------------------- */

  React.useEffect(() => {
    if (!map || !focus) return;
    map.easeTo({
      center: focus.position,
      zoom: Math.max(map.getZoom(), 16),
      // On a phone the sheet covers the lower half, so the mark is parked in
      // the upper third where it can be seen above it.
      offset: compact ? [0, -Math.round(map.getContainer().clientHeight * 0.22)] : [0, 0],
      duration: 400,
    });
    // Keyed on the request, not on the layout: rotating the phone must not
    // fly the map back to the last thing that was opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, focus?.key]);

  // The block changes height with the viewport and the map is told, or it
  // keeps the canvas it was created with and letterboxes.
  React.useEffect(() => {
    const el = root.current;
    if (!el || !map) return;
    const observer = new ResizeObserver(() => map.resize());
    observer.observe(el);
    return () => observer.disconnect();
  }, [map]);

  /* ---- selection -------------------------------------------------------- */

  // Hit-tested rather than bound per layer: the layers come and go with the
  // style and the data, and a listener bound to an id that is not there yet
  // never fires.
  React.useEffect(() => {
    if (!map) return;

    const hitAt = (point: MapMouseEvent["point"]): MapHit | null => {
      let hits;
      try {
        const layers = [REPORT_LAYER, INFRINGEMENT_LAYER, ...VEHICLE_LAYERS].filter(
          (layer) => map.getLayer(layer),
        );
        if (layers.length === 0) return null;
        hits = map.queryRenderedFeatures(
          [
            [point.x - HIT_PADDING, point.y - HIT_PADDING],
            [point.x + HIT_PADDING, point.y + HIT_PADDING],
          ],
          { layers },
        );
      } catch {
        return null;
      }
      if (!hits || hits.length === 0) return null;

      // A report outranks an infringement outranks a vehicle: the three are
      // often the same vehicle, and the one with a case is the one to open.
      // Within a kind, the nearest to the tap.
      const rank = (layer: string) =>
        layer === REPORT_LAYER ? 0 : layer === INFRINGEMENT_LAYER ? 1 : 2;
      let best: {
        rank: number;
        distance: number;
        id: string;
        at: [number, number];
      } | null = null;
      for (const feature of hits) {
        if (feature.geometry.type !== "Point") continue;
        const coordinates = feature.geometry.coordinates as [number, number];
        const at = map.project(coordinates);
        const distance = (at.x - point.x) ** 2 + (at.y - point.y) ** 2;
        const r = rank(feature.layer.id);
        if (!best || r < best.rank || (r === best.rank && distance < best.distance))
          best = {
            rank: r,
            distance,
            id: String(feature.properties?.id ?? ""),
            at: coordinates,
          };
      }
      if (!best) return null;

      if (best.rank === 0) return { kind: "report", id: best.id };
      if (best.rank === 1) return { kind: "infringement", id: best.id };

      // Nearest, not equal. MapLibre re-encodes the points through its tiler,
      // so what comes back is within a metre of what went in and never the
      // same number.
      const [lon, lat] = best.at;
      let nearest: ControlVehicle | null = null;
      let nearestDistance = Infinity;
      for (const vehicle of vehicles) {
        const d = (vehicle.position[0] - lon) ** 2 + (vehicle.position[1] - lat) ** 2;
        if (d < nearestDistance) {
          nearestDistance = d;
          nearest = vehicle;
        }
      }
      return nearest ? { kind: "vehicle", id: nearest.id } : null;
    };

    const onClick = (event: MapMouseEvent) => onSelectRef.current(hitAt(event.point));
    const onMove = (event: MapMouseEvent) => {
      map.getCanvas().style.cursor = hitAt(event.point) ? "pointer" : "";
    };
    map.on("click", onClick);
    map.on("mousemove", onMove);
    return () => {
      map.off("click", onClick);
      map.off("mousemove", onMove);
      map.getCanvas().style.cursor = "";
    };
  }, [map, vehicles]);

  const locate = () => {
    if (!map || typeof navigator === "undefined" || !navigator.geolocation) {
      onNotice("Your location is not available on this device.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        map.easeTo({
          center: [position.coords.longitude, position.coords.latitude],
          zoom: 16,
        });
      },
      (error) => {
        setLocating(false);
        onNotice(
          error.code === error.PERMISSION_DENIED
            ? "Location is switched off for this page. Allow it in the browser to centre the map on you."
            : "Your location could not be found. Try again outdoors.",
        );
      },
      { timeout: 8_000 },
    );
  };

  return (
    <div ref={root} data-slot="control-map" className={cn("absolute inset-0", className)}>
      {/*
        No `cooperativeGesturesBelow`: this map is the screen, not something a
        page scrolls past, so one finger pans it.
      */}
      <MapCanvas
        className="absolute inset-0"
        workerUrl={WORKER_URL}
        center={CENTER}
        zoom={ZOOM}
        onStyleReady={(ready) => {
          setMap(ready);
          setEpoch((n) => n + 1);
        }}
        aria-label="Map of reported devices, infringements, vehicles and regulations"
        fallback={
          <div className="text-muted-foreground flex h-full items-center justify-center p-4 text-center text-sm">
            The map could not be drawn on this device. The list still works.
          </div>
        }
      />
      {/*
        Top right below lg, clear of the layer switches and above the sheet.
        Bottom right from lg, lifted over the tile attribution.
      */}
      <div className="absolute top-16 right-2 flex flex-col gap-1.5 lg:top-auto lg:right-3 lg:bottom-10">
        <Button
          variant="outline"
          size="icon"
          className={cn(ON_MAP, TOUCH_ICON)}
          aria-label="Zoom in"
          onClick={() => map?.zoomIn()}
        >
          <Plus />
        </Button>
        <Button
          variant="outline"
          size="icon"
          className={cn(ON_MAP, TOUCH_ICON)}
          aria-label="Zoom out"
          onClick={() => map?.zoomOut()}
        >
          <Minus />
        </Button>
        <Button
          variant="outline"
          size="icon"
          className={cn(ON_MAP, TOUCH_ICON)}
          aria-label="Centre the map on me"
          onClick={locate}
        >
          {locating ? <Spinner /> : <LocateFixed />}
        </Button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* A report                                                                   */
/* -------------------------------------------------------------------------- */

/** What a role is doing to a report, beyond reading it. */
type ReportMode = "view" | "fix" | "reject" | "review" | "delete";

export type ReportActions = {
  onReview: (id: string, operator: string) => void;
  onDelete: (id: string, note: string) => void;
  onFix: (id: string, note: string) => void;
  onReject: (id: string, reason: RejectReason, note: string) => void;
};

/**
 * The evidence: the reporter's photo when there is one, and the way to look
 * at the place.
 *
 * The photo files are not in the report. The backend serves them from their
 * own endpoint and wipes them 30 days after a citizen's case closes, so what
 * a report carries is a count, and a host fills `photos` with the images.
 */
function Evidence({
  report,
  streetView,
}: {
  report: ReportedDevice;
  streetView?: React.ReactNode;
}) {
  const urls = report.photoUrls ?? [];
  return (
    <section aria-label="Evidence" className="flex flex-col gap-2">
      {urls.length > 0 ? (
        <div className="flex gap-2 overflow-x-auto">
          {urls.map((url, index) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={url}
              src={url}
              alt={`Reporter's photo ${index + 1} of ${urls.length}`}
              className="h-40 w-auto shrink-0 rounded-lg border object-cover"
            />
          ))}
        </div>
      ) : report.photos > 0 ? (
        <div className="bg-muted text-muted-foreground flex h-32 flex-col items-center justify-center gap-1.5 rounded-lg border text-sm">
          <Camera aria-hidden className="size-5" />
          {report.photos === 1 ? "Reporter's photo" : `${report.photos} photos from the reporter`}
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">No photo was attached.</p>
      )}
      {streetView ?? (
        <div className="flex flex-col gap-1">
          <Button
            variant="outline"
            className={cn("justify-start", TOUCH)}
            nativeButton={false}
            render={
              // eslint-disable-next-line jsx-a11y/anchor-has-content
              <a href={streetViewUrl(report.position)} target="_blank" rel="noreferrer" />
            }
          >
            <ExternalLink data-icon="inline-start" />
            Open Street View
            <span className="sr-only">, in Google Maps, in a new tab</span>
          </Button>
          <p className="text-muted-foreground text-xs">
            Street View shows the place, not the vehicle, and may be years old.
          </p>
        </div>
      )}
    </section>
  );
}

/** A vehicle type's reasons as rows a thumb can hit, one chosen. */
function RadioRows<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T | "";
  onChange: (next: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <RadioGroup
      aria-label={label}
      value={value}
      onValueChange={(next) => onChange(next as T)}
      className="gap-0"
    >
      {options.map((option) => (
        <label key={option.value} className="flex min-h-11 items-center gap-3 text-sm">
          <RadioGroupItem value={option.value} />
          {option.label}
        </label>
      ))}
    </RadioGroup>
  );
}

/**
 * One report: what it is, where, what happened, and what this role can do.
 *
 * Returns the scrolling body and the action bar as two siblings, so the sheet
 * and the dialog can each pin the bar their own way.
 */
function ReportDetail({
  report,
  role,
  operators,
  headingRef,
  showTitle,
  streetView,
  actions,
}: {
  report: ReportedDevice;
  role: ControlRole;
  operators: readonly string[];
  headingRef?: React.RefObject<HTMLHeadingElement | null>;
  /** The dialog has its own title; the sheet does not. */
  showTitle: boolean;
  streetView?: React.ReactNode;
  actions: ReportActions;
}) {
  const [mode, setMode] = React.useState<ReportMode>("view");
  const [note, setNote] = React.useState("");
  const [why, setWhy] = React.useState<RejectReason | "">("");
  const [operator, setOperator] = React.useState("");
  const [tried, setTried] = React.useState(false);
  const status = statusOf(report);
  const open = isOpen(report);

  const leave = () => {
    setMode("view");
    setNote("");
    setWhy("");
    setOperator("");
    setTried(false);
  };

  const age = durationLabel(
    (report.closedAt ? Date.parse(report.closedAt) : NOW) - Date.parse(report.reportedAt),
  );

  // "Other" is the one reason that says nothing on its own.
  const noteRequired = mode === "reject" && why === "other";
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (mode === "fix") actions.onFix(report.id, note.trim());
    if (mode === "delete") actions.onDelete(report.id, note.trim());
    if (mode === "reject") {
      if (!why || (noteRequired && !note.trim())) return;
      actions.onReject(report.id, why, note.trim());
    }
    if (mode === "review") {
      if (!operator) return;
      actions.onReview(report.id, operator);
    }
    leave();
  };

  return (
    <>
      <div data-slot="control-report" className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={status.tone}>
              {report.status === "closed" && report.outcome
                ? `${status.label} · ${outcomeLabel(report).replace(/^Rejected · /, "")}`
                : status.label}
            </StatusBadge>
            <span className="text-muted-foreground text-sm">
              {open ? `Open for ${age}` : `Closed after ${age}`}
            </span>
          </div>
          {showTitle ? (
            <h3
              ref={headingRef}
              tabIndex={-1}
              className="text-base font-semibold tracking-tight outline-none"
            >
              {report.caseNumber} · {REASON_LABEL[report.reason]}
            </h3>
          ) : (
            <p className="text-base font-semibold tracking-tight">{REASON_LABEL[report.reason]}</p>
          )}
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted-foreground">Operator</dt>
            <dd className="min-w-0">
              <OperatorName operator={report.operator} />
            </dd>
            <dt className="text-muted-foreground">Vehicle</dt>
            <dd>
              {vehicleLabel(report.vehicleType)}
              {report.vehicleId ? (
                <span className="font-mono text-xs"> · {report.vehicleId}</span>
              ) : (
                <span className="text-muted-foreground"> · id unknown</span>
              )}
            </dd>
            <dt className="text-muted-foreground">Reported</dt>
            <dd>
              {dateLabel(report.reportedAt)} · {ORIGIN_LABEL[report.origin]}
            </dd>
          </dl>
        </div>

        {report.comment ? (
          <blockquote className="border-border text-muted-foreground border-l-2 pl-3 text-sm">
            {report.comment}
          </blockquote>
        ) : null}

        <Evidence report={report} streetView={streetView} />

        {report.place ? (
          <div className="bg-muted/50 flex items-start gap-3 rounded-lg p-3">
            <RuleTypeIcon type={report.place.ruleType} size="md" />
            <div className="min-w-0 text-sm">
              <p className="font-medium">{placeLine(report.place)}</p>
              <p className="text-muted-foreground">
                {report.place.parkingDistanceM} m from the nearest parking, when it was reported
              </p>
            </div>
          </div>
        ) : null}

        <section aria-label="What happened" className="flex flex-col gap-2">
          <h4 className="text-sm font-medium">What happened</h4>
          <Timeline>
            {report.events.map((event, index) => (
              <TimelineItem
                key={`${event.kind}-${index}`}
                tone={EVENT_TONE[event.kind] ?? "neutral"}
                title={eventTitle(event, report)}
                time={dateLabel(event.at)}
              >
                {event.note ? <span className="text-muted-foreground">{event.note}</span> : null}
              </TimelineItem>
            ))}
            {report.status === "pending_review" ? (
              <TimelineItem
                tone="warning"
                title="Waiting for a coordinator to pick the operator"
                time="Nobody has been told yet"
              />
            ) : null}
          </Timeline>
        </section>
      </div>

      <div data-slot="control-report-actions" className="shrink-0 border-t p-3">
        {mode === "view" ? (
          <ReportActionBar
            report={report}
            role={role}
            onMode={(next) => {
              leave();
              setMode(next);
            }}
          />
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
            {mode === "fix" ? (
              <p className="text-sm">Mark this report fixed on site? It closes the report.</p>
            ) : null}
            {mode === "delete" ? (
              <p className="text-sm">
                Delete this report? It closes as deleted and stays in the history, with your name.
              </p>
            ) : null}
            {mode === "reject" ? (
              <Field data-invalid={tried && !why ? true : undefined}>
                <FieldLabel>Why are you rejecting this report?</FieldLabel>
                <RadioRows
                  label="Why are you rejecting this report?"
                  value={why}
                  onChange={setWhy}
                  options={REJECT_REASONS}
                />
                {tried && !why ? <FieldError>Choose a reason.</FieldError> : null}
              </Field>
            ) : null}
            {mode === "review" ? (
              <Field data-invalid={tried && !operator ? true : undefined}>
                <FieldLabel htmlFor={`review-${report.id}`}>Which operator is it?</FieldLabel>
                <NativeSelect
                  id={`review-${report.id}`}
                  className={cn("w-full", TOUCH_SELECT)}
                  value={operator}
                  onChange={(e) => setOperator(e.target.value)}
                  aria-invalid={tried && !operator ? true : undefined}
                >
                  <NativeSelectOption value="">Choose an operator</NativeSelectOption>
                  {operators.map((o) => (
                    <NativeSelectOption key={o} value={o}>
                      {o}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
                {tried && !operator ? (
                  <FieldError>Choose the operator to send it to.</FieldError>
                ) : (
                  <FieldDescription>
                    The operator gets the e-mail once you send. A vehicle it already has an open
                    report on is refused.
                  </FieldDescription>
                )}
              </Field>
            ) : null}
            {mode !== "review" ? (
              <Field data-invalid={tried && noteRequired && !note.trim() ? true : undefined}>
                <FieldLabel htmlFor={`note-${report.id}`}>
                  {noteRequired ? "Comment" : "Comment (optional)"}
                </FieldLabel>
                <Textarea
                  id={`note-${report.id}`}
                  rows={2}
                  maxLength={500}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  aria-invalid={tried && noteRequired && !note.trim() ? true : undefined}
                />
                {tried && noteRequired && !note.trim() ? (
                  <FieldError>Say why, so the city can check.</FieldError>
                ) : null}
              </Field>
            ) : null}
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" className={cn("flex-1", TOUCH)} onClick={leave}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant={mode === "delete" || mode === "reject" ? "destructive" : "default"}
                className={cn("flex-1", TOUCH)}
              >
                {mode === "fix"
                  ? "Mark fixed"
                  : mode === "reject"
                    ? "Reject report"
                    : mode === "delete"
                      ? "Delete report"
                      : "Send to operator"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </>
  );
}

/** The actions a role has on a report in its current state, or why it has none. */
function ReportActionBar({
  report,
  role,
  onMode,
}: {
  report: ReportedDevice;
  role: ControlRole;
  onMode: (mode: ReportMode) => void;
}) {
  const can = CAN[role];
  if (!isOpen(report))
    return (
      <p className="text-muted-foreground text-sm">
        Closed. {can.report ? "Report the vehicle again to open a new case." : "A new report opens a new case."}
      </p>
    );

  if (can.respond)
    return (
      <div className="flex items-center gap-2">
        <Button variant="outline" className={cn("flex-1", TOUCH)} onClick={() => onMode("reject")}>
          Reject
        </Button>
        <Button className={cn("flex-1", TOUCH)} onClick={() => onMode("fix")}>
          <Check data-icon="inline-start" />
          Fixed on site
        </Button>
      </div>
    );

  if (!can.review && !can.remove)
    return (
      <p className="text-muted-foreground text-sm">
        {report.status === "pending_review"
          ? "A coordinator picks the operator before this is sent."
          : `Sent to ${report.operator ?? "the operator"}. It answers from its own Control page.`}
      </p>
    );

  return (
    <div className="flex items-center gap-2">
      {can.remove ? (
        <Button
          variant="outline"
          className={cn("text-destructive-ink", TOUCH, report.status !== "pending_review" && "flex-1")}
          onClick={() => onMode("delete")}
        >
          Delete
        </Button>
      ) : null}
      {can.review && report.status === "pending_review" ? (
        <Button className={cn("flex-1", TOUCH)} onClick={() => onMode("review")}>
          <Send data-icon="inline-start" />
          Review and send
        </Button>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Reporting a vehicle                                                        */
/* -------------------------------------------------------------------------- */

/** What a new report is about: a vehicle, found on the map or in a table. */
export type ReportTarget = {
  vehicleId: string;
  operator: string;
  vehicleType: string;
  position: [number, number];
  /** The rule it is breaking, when it came from an infringement. */
  rule?: string;
};

type Photo = { id: string; url: string };

/**
 * The report form.
 *
 * Three questions, because the vehicle already answers the rest: the operator
 * and its address come from the vehicle, and the place from where it stands.
 * The saved map's form asked for the operator's e-mail by hand.
 */
function ReportForm({
  target,
  headingRef,
  showTitle,
  onCancel,
  onSend,
}: {
  target: ReportTarget;
  headingRef?: React.RefObject<HTMLHeadingElement | null>;
  showTitle: boolean;
  onCancel: () => void;
  onSend: (report: { reason: ReportReason; comment: string; photos: Photo[] }) => void;
}) {
  const [reason, setReason] = React.useState<ReportReason | "">("");
  const [comment, setComment] = React.useState("");
  const [photos, setPhotos] = React.useState<Photo[]>([]);
  const [tried, setTried] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const file = React.useRef<HTMLInputElement>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const commentRequired = reason === "other";
  const missingComment = commentRequired && !comment.trim();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (!reason || missingComment) return;
    setSending(true);
    // Stands in for the round trip, so the pending state is a screen someone
    // has seen rather than one that only exists in production.
    timer.current = setTimeout(
      () => onSend({ reason, comment: comment.trim(), photos }),
      600,
    );
  };

  return (
    <form
      data-slot="control-report-form"
      onSubmit={submit}
      noValidate
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4">
        {showTitle ? (
          <h3
            ref={headingRef}
            tabIndex={-1}
            className="text-base font-semibold tracking-tight outline-none"
          >
            Report device
          </h3>
        ) : null}
        <div className="bg-muted/50 flex items-center gap-3 rounded-lg p-3 text-sm">
          <OperatorMark operator={target.operator} size={24} />
          <div className="min-w-0">
            <p className="font-medium">
              {target.operator} · <span className="font-mono text-xs">{target.vehicleId}</span>
            </p>
            <p className="text-muted-foreground">
              {vehicleLabel(target.vehicleType)}
              {target.rule ? ` · ${target.rule}` : ""}
            </p>
          </div>
        </div>

        <Field data-invalid={tried && !reason ? true : undefined}>
          <FieldLabel>What is wrong?</FieldLabel>
          <RadioRows label="What is wrong?" value={reason} onChange={setReason} options={REASONS} />
          {tried && !reason ? <FieldError>Choose a reason.</FieldError> : null}
        </Field>

        <Field data-invalid={tried && missingComment ? true : undefined}>
          <FieldLabel htmlFor="control-report-comment">
            {commentRequired ? "Comment" : "Comment (optional)"}
          </FieldLabel>
          <Textarea
            id="control-report-comment"
            rows={3}
            maxLength={500}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            aria-invalid={tried && missingComment ? true : undefined}
          />
          {tried && missingComment ? (
            <FieldError>Say what is wrong, since no reason on the list fits.</FieldError>
          ) : (
            <FieldDescription>The operator reads this in the e-mail.</FieldDescription>
          )}
        </Field>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">Photo (optional)</span>
          {photos.length ? (
            <ul className="flex flex-wrap gap-2">
              {photos.map((photo, index) => (
                <li key={photo.id} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.url}
                    alt={`Photo ${index + 1} of ${photos.length}`}
                    className="size-20 rounded-lg border object-cover"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="bg-card absolute -top-2 -right-2 size-11 rounded-full lg:size-7 lg:pointer-coarse:size-11"
                    aria-label={`Remove photo ${index + 1}`}
                    onClick={() => {
                      URL.revokeObjectURL(photo.url);
                      setPhotos((all) => all.filter((p) => p.id !== photo.id));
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
            // The rear camera on a phone, the file picker on a desktop.
            capture="environment"
            multiple
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              const picked = [...(e.target.files ?? [])].map((f) => {
                const url = URL.createObjectURL(f);
                return { id: url, url };
              });
              setPhotos((all) => [...all, ...picked].slice(0, 5));
              e.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="outline"
            className={cn("self-start", TOUCH)}
            disabled={photos.length >= 5}
            onClick={() => file.current?.click()}
          >
            <Camera data-icon="inline-start" />
            {photos.length ? "Add another photo" : "Take a photo"}
          </Button>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 border-t p-3">
        <Button type="button" variant="outline" className={cn("flex-1", TOUCH)} onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" className={cn("flex-1", TOUCH)} disabled={sending}>
          {sending ? <Spinner data-icon="inline-start" /> : <Send data-icon="inline-start" />}
          {sending ? "Sending" : `Send to ${target.operator}`}
        </Button>
      </div>
    </form>
  );
}

/* -------------------------------------------------------------------------- */
/* A tapped vehicle or infringement                                           */
/* -------------------------------------------------------------------------- */

/**
 * What a tap on the map hit, and the one thing to do next.
 *
 * "Report device" where the role may report and the vehicle has no open case;
 * "Open report" where it has one. The lock is never a disabled button: there
 * is always a way on, and it is the case that already exists.
 */
function MarkSummary({
  title,
  operator,
  facts,
  position,
  openReport,
  canReport,
  headingRef,
  onReport,
  onOpenReport,
}: {
  title: React.ReactNode;
  operator: string;
  facts: { label: string; value: React.ReactNode }[];
  position: [number, number];
  /** The open case on this vehicle, if there is one. */
  openReport?: ReportedDevice;
  canReport: boolean;
  headingRef?: React.RefObject<HTMLHeadingElement | null>;
  onReport: () => void;
  onOpenReport: (id: string) => void;
}) {
  return (
    <div data-slot="control-mark" className="flex flex-col gap-3 px-4 pb-4">
      <div className="flex items-center gap-2.5">
        <OperatorMark operator={operator} size={24} />
        <h3
          ref={headingRef}
          tabIndex={-1}
          className="min-w-0 truncate text-base font-semibold tracking-tight outline-none"
        >
          {title}
        </h3>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        {facts.map((fact) => (
          <React.Fragment key={fact.label}>
            <dt className="text-muted-foreground">{fact.label}</dt>
            <dd className="min-w-0">{fact.value}</dd>
          </React.Fragment>
        ))}
      </dl>
      {openReport ? (
        <p className="text-sm">
          Already reported as <span className="font-medium">{openReport.caseNumber}</span>. It
          cannot be reported again until that case closes.
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        {openReport ? (
          <Button className={cn("flex-1", TOUCH)} onClick={() => onOpenReport(openReport.id)}>
            <FileText data-icon="inline-start" />
            Open report
          </Button>
        ) : canReport ? (
          <Button className={cn("flex-1", TOUCH)} onClick={onReport}>
            <TriangleAlert data-icon="inline-start" />
            Report device
          </Button>
        ) : null}
        <Button
          variant="outline"
          className={cn("flex-1", TOUCH)}
          nativeButton={false}
          render={
            // eslint-disable-next-line jsx-a11y/anchor-has-content
            <a href={streetViewUrl(position)} target="_blank" rel="noreferrer" />
          }
        >
          <ExternalLink data-icon="inline-start" />
          Street View
          <span className="sr-only">, in Google Maps, in a new tab</span>
        </Button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* The work list, as rows                                                     */
/* -------------------------------------------------------------------------- */



function LoadError({ onRetry }: { onRetry?: () => void }) {
  return <DataEmpty reason="error" subject="reports" onRetry={onRetry} className="m-4" />;
}

function NothingHere({
  scope,
  filtered,
  onClear,
}: {
  scope: ListScope;
  filtered: boolean;
  onClear: () => void;
}) {
  // The copy is this page's own, which is the version that was reviewed --
  // "Nothing to handle" says more than "No reports yet" to somebody whose job
  // is the queue. DataEmpty supplies the shape, the reason attribute and the
  // action; the sentences stay here.
  return (
    <DataEmpty
      reason={filtered ? "filtered" : "none"}
      subject="reports"
      className="m-4"
      title={
        filtered
          ? "No report matches"
          : scope === "open"
            ? "Nothing to handle"
            : "No reports yet"
      }
      description={
        filtered
          ? "Try fewer filters, or another case number or vehicle."
          : scope === "open"
            ? "Every report here has been answered or closed."
            : "A report appears here as soon as a vehicle is reported."
      }
      onClear={onClear}
    />
  );
}

/** The work list in the sheet: one row a case, the whole row the control. */
function ReportRows({
  reports,
  onOpen,
}: {
  reports: ReportedDevice[];
  onOpen: (id: string) => void;
}) {
  return (
    <ul className="flex flex-col">
      {reports.map((report) => {
        const status = statusOf(report);
        return (
          <li key={report.id} className="border-b last:border-b-0">
            <button
              type="button"
              data-slot="control-report-link"
              onClick={() => onOpen(report.id)}
              className="hover:bg-muted/60 focus-visible:ring-ring/50 flex min-h-16 w-full items-center gap-3 px-4 py-2.5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-inset"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{report.caseNumber}</span>
                  <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                </div>
                <p className="text-muted-foreground flex min-w-0 items-center gap-1.5 text-sm">
                  {report.operator ? <OperatorMark operator={report.operator} size={16} /> : null}
                  <span className="truncate">
                    {report.operator ?? "Operator not set"} · {REASON_LABEL[report.reason]}
                  </span>
                </p>
              </div>
              <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                {isOpen(report)
                  ? durationLabel(NOW - Date.parse(report.reportedAt))
                  : dateLabel(report.closedAt ?? report.reportedAt)}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/* -------------------------------------------------------------------------- */
/* The tables, from lg                                                        */
/* -------------------------------------------------------------------------- */

export type ControlTable = "vehicles" | "infringements" | "reports";

/** A table shows this many rows and says how many it left out. */
const TABLE_LIMIT = 50;

/** A CSV of what a table is showing, saved by the browser. */
function downloadCsv(name: string, header: string[], rows: string[][]) {
  const cell = (value: string) =>
    /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
  const text = [header, ...rows].map((row) => row.map(cell).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

function RowActions({
  label,
  onFly,
  children,
}: {
  label: string;
  onFly: () => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        variant="ghost"
        size="icon-sm"
        className="pointer-coarse:size-11"
        aria-label={`Show ${label} on the map`}
        title="Show on the map"
        onClick={onFly}
      >
        <Crosshair />
      </Button>
      {children}
    </div>
  );
}

function Truncated({ shown, total, what }: { shown: number; total: number; what: string }) {
  if (total <= shown) return null;
  return (
    <p className="text-muted-foreground border-t px-4 py-2 text-sm">
      Showing {shown} of {total.toLocaleString("en-GB")} {what}. Filter or search to narrow them.
    </p>
  );
}

/* -------------------------------------------------------------------------- */
/* Workspace                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * What the sheet, or the dialog, is showing.
 *
 * One value for both layouts. Below lg every one of these is a view of the
 * sheet; from lg a report is a dialog, a form is a dialog, and a tapped mark
 * is a card on the map. `full` separates a report that was opened from one
 * that was only tapped on the map.
 */
type Panel =
  | { view: "list" }
  | { view: "report"; id: string; full: boolean }
  | { view: "vehicle"; id: string }
  | { view: "infringement"; id: string }
  | { view: "form"; target: ReportTarget }
  | { view: "filters" };

/** What changed, for a host that keeps the reports itself. */
export type ControlChange =
  | "reported"
  | "reviewed"
  | "seen"
  | "fixed_on_site"
  | "rejected"
  | "deleted";

function ControlSheet({
  className,
  reports: initialReports = SAMPLE_REPORTS,
  vehicles: givenVehicles,
  infringements: givenInfringements,
  regulations = SAMPLE_REGULATIONS,
  zones: givenZones,
  role: initialRole = "admin",
  operator = "Voi",
  operators = OPERATORS,
  roleSwitch = true,
  casePrefix = "LIS",
  status = "ready",
  scope = "Lisbon",
  navSlot,
  streetView,
  onRetry,
  onChange,
  onOpenResponseTimes,
}: {
  className?: string;
  reports?: ReportedDevice[];
  /** The live fleet. Left out, the sample feed is loaded. */
  vehicles?: ControlVehicle[];
  /** Open infringements. Left out, the sample feed is loaded. */
  infringements?: ControlInfringement[];
  regulations?: Regulation[];
  /** The zones the regulations point at. Left out, the sample library is loaded. */
  zones?: PickerZone[];
  role?: ControlRole;
  /** Whose view the Operator role is. Its reports and vehicles are the only ones shown. */
  operator?: string;
  /** Every operator in the scope, for the filter and for picking one in review. */
  operators?: readonly string[];
  /**
   * The "View as" control in the band. The demo's own: a host knows who is
   * signed in, passes `role` and switches this off.
   */
  roleSwitch?: boolean;
  /** The client's case-number prefix. Set once per client and never changed. */
  casePrefix?: string;
  status?: "ready" | "loading" | "error";
  /** Names the scope for assistive tech. The host's shell says it on screen. */
  scope?: string;
  /** The host shell's own control -- hiding its navigation. First in the band. */
  navSlot?: React.ReactNode;
  /**
   * A real panorama, in place of the link to Google Maps. Drawn in a report
   * under the photo. The block ships the link because a panorama needs a key
   * and is billed per load.
   */
  streetView?: (position: [number, number]) => React.ReactNode;
  onRetry?: () => void;
  /** Called with the report as it now is, after the workspace has kept it. */
  onChange?: (report: ReportedDevice, change: ControlChange) => void;
  /**
   * Opens Operator response times, the page that reads this one's data. Left
   * out, the band has no button for it. Never offered to an operator.
   */
  onOpenResponseTimes?: () => void;
}) {
  const compact = useCompact();
  const [role, setRole] = React.useState<ControlRole>(initialRole);
  const can = CAN[role];
  const own = role === "operator" ? operator : null;

  const [reports, setReports] = React.useState(initialReports);
  const [layers, setLayers] = React.useState<Record<ControlLayer, boolean>>({
    reports: true,
    infringements: true,
    vehicles: true,
    regulations: true,
  });
  /**
   * Filters survive the visit, keyed by scope.
   *
   * Two cities asked for this in a fortnight -- Atlanta set "parking type =
   * parking", went to Save Map and a dashboard, came back to nothing, and
   * Gothenburg said the same. Enforcement is a shift, not a session: the same
   * four filters go on every morning.
   *
   * Per scope, because a coordinator who works two cities has two sets of
   * operators and would otherwise carry one city's filter into the other and
   * see an empty table. The layers, the search and the chosen table are NOT
   * kept: those are where you are in a piece of work, not how you work.
   */
  const [filters, setFilters, filterStore] = useStickyState<ControlFilters>(
    `control-filters:${scope ?? "default"}`,
    NO_FILTERS,
    {
      accepts: (value): value is ControlFilters =>
        typeof value === "object" &&
        value !== null &&
        Object.keys(NO_FILTERS).every((k) =>
          Array.isArray((value as Record<string, unknown>)[k]),
        ),
    },
  );
  const [listScope, setListScope] = React.useState<ListScope>("open");
  const [query, setQuery] = React.useState("");
  const [searching, setSearching] = React.useState(false);
  const [table, setTable] = React.useState<ControlTable>("reports");
  const [sort, setSort] = React.useState<SortDirection | undefined>(undefined);
  const [picked, setPicked] = React.useState<string[]>([]);
  const [notice, setNotice] = React.useState<string | null>(null);

  const [panel, setPanel] = React.useState<Panel>({ view: "list" });
  const [snap, setSnap] = React.useState<TraySnap>("half");
  /** The height the list was left at, to come back to. */
  const listSnap = React.useRef<TraySnap>("half");
  const [focus, setFocus] = React.useState<{ position: [number, number]; key: number } | null>(
    null,
  );

  /* ---- feeds ------------------------------------------------------------ */

  const [feed, setFeed] = React.useState<{
    vehicles: ControlVehicle[];
    infringements: ControlInfringement[];
    state: "loading" | "ready" | "error";
  }>({ vehicles: [], infringements: [], state: "loading" });
  const [zones, setZones] = React.useState<PickerZone[]>(givenZones ?? []);
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    if (givenVehicles && givenInfringements) return;
    const controller = new AbortController();
    setFeed((f) => ({ ...f, state: "loading" }));
    loadSampleFeeds(controller.signal)
      .then((loaded) => {
        if (!controller.signal.aborted) setFeed({ ...loaded, state: "ready" });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setFeed({ vehicles: [], infringements: [], state: "error" });
      });
    return () => controller.abort();
  }, [givenVehicles, givenInfringements, attempt]);

  React.useEffect(() => {
    if (givenZones) return;
    const controller = new AbortController();
    loadZoneLibrary(BASE_PATH, controller.signal).then((loaded) => {
      if (!controller.signal.aborted) setZones(loaded);
    });
    return () => controller.abort();
  }, [givenZones]);

  const allVehicles = givenVehicles ?? feed.vehicles;
  const allInfringements = givenInfringements ?? feed.infringements;

  /* ---- what this role, these filters and this search leave -------------- */

  const text = query.trim().toLowerCase();
  const byOperator = React.useCallback(
    (name: string | null) =>
      (own === null || name === own) &&
      (filters.operators.length === 0 || (name !== null && filters.operators.includes(name))),
    [own, filters.operators],
  );
  const byType = React.useCallback(
    (type: string) => filters.vehicleTypes.length === 0 || filters.vehicleTypes.includes(type),
    [filters.vehicleTypes],
  );

  /** Everything the role may see, before the To handle / Closed / All choice. */
  const visibleReports = React.useMemo(
    () =>
      reports.filter(
        (r) =>
          // A report nobody has been sent is the city's alone.
          (own === null || r.operator === own) &&
          byOperator(r.operator) &&
          byType(r.vehicleType) &&
          (filters.statuses.length === 0 || filters.statuses.includes(r.status)) &&
          (!text ||
            r.caseNumber.toLowerCase().includes(text) ||
            (r.vehicleId ?? "").toLowerCase().includes(text) ||
            (r.operator ?? "").toLowerCase().includes(text)),
      ),
    [reports, own, byOperator, byType, filters.statuses, text],
  );

  const counts = React.useMemo(
    () => ({
      open: visibleReports.filter(isOpen).length,
      closed: visibleReports.filter((r) => !isOpen(r)).length,
      all: visibleReports.length,
    }),
    [visibleReports],
  );

  const listed = React.useMemo(() => {
    const rows = visibleReports
      .filter((r) => listScope === "all" || isOpen(r) === (listScope === "open"))
      .sort(workOrder);
    if (!sort) return rows;
    const since = (r: ReportedDevice) => Date.parse(r.reportedAt);
    return [...rows].sort((a, b) => (sort === "asc" ? since(a) - since(b) : since(b) - since(a)));
  }, [visibleReports, listScope, sort]);

  const vehicles = React.useMemo(
    () =>
      allVehicles.filter(
        (v) =>
          byOperator(v.operator) &&
          byType(v.type) &&
          (!text || v.id.toLowerCase().includes(text) || v.operator.toLowerCase().includes(text)),
      ),
    [allVehicles, byOperator, byType, text],
  );

  const infringements = React.useMemo(
    () =>
      allInfringements.filter(
        (i) =>
          byOperator(i.operator) &&
          byType(i.vehicleType) &&
          (filters.infringementTypes.length === 0 ||
            filters.infringementTypes.includes(i.rule)) &&
          (!text ||
            i.vehicleId.toLowerCase().includes(text) ||
            i.operator.toLowerCase().includes(text)),
      ),
    [allInfringements, byOperator, byType, filters.infringementTypes, text],
  );

  /**
   * The kinds of infringement this scope actually reports, in the feed's own
   * words and in the order it uses them.
   *
   * Taken from the rows rather than from a list in here, because this
   * vocabulary belongs to the infringements stream and nobody in the UI gets
   * to decide what is in it.
   */
  const infringementTypes = React.useMemo(() => {
    const seen = new Set<string>();
    for (const i of allInfringements) seen.add(i.rule);
    return [...seen].sort();
  }, [allInfringements]);

  /** The rule types in force in this scope, in the order the filter lists them. */
  const ruleTypes = React.useMemo(() => {
    const present = new Set<RuleType>();
    for (const regulation of regulations) {
      if (regulationStatus(regulation) === "inactive") continue;
      if (regulationStatus(regulation) === "scheduled") continue;
      for (const rule of regulation.rules) present.add(rule.type);
    }
    return CONTROL_RULE_TYPES.filter((type) => present.has(type));
  }, [regulations]);

  /** Every area of every rule in force, coloured by its rule's type. */
  const shapes = React.useMemo<RuleArea[]>(() => {
    if (!layers.regulations) return [];
    const zoneById = new Map(zones.map((z) => [z.id, z]));
    const out: RuleArea[] = [];
    for (const regulation of regulations) {
      const state = regulationStatus(regulation);
      if (state === "inactive" || state === "scheduled") continue;
      for (const rule of regulation.rules) {
        if (!CONTROL_RULE_TYPES.includes(rule.type)) continue;
        if (filters.ruleTypes.length > 0 && !filters.ruleTypes.includes(rule.type)) continue;
        for (const id of rule.zoneIds) {
          const zone = zoneById.get(id);
          if (zone) out.push({ ring: zone.ring, type: rule.type });
        }
      }
    }
    return out;
  }, [layers.regulations, zones, regulations, filters.ruleTypes]);

  const vehicleTypes = React.useMemo(() => {
    const seen = new Set<string>();
    for (const v of allVehicles) seen.add(v.type);
    for (const r of reports) seen.add(r.vehicleType);
    return [...seen].filter((type) => type !== "unknown").sort();
  }, [allVehicles, reports]);

  const groups = useFilterGroups({
    operators,
    vehicleTypes,
    ruleTypes,
    infringementTypes,
    showOperators: own === null,
  });

  /** The open case on a vehicle, which is what refuses a second report. */
  const openByVehicle = React.useMemo(() => {
    const map = new Map<string, ReportedDevice>();
    for (const r of reports) if (isOpen(r) && r.vehicleId) map.set(r.vehicleId, r);
    return map;
  }, [reports]);

  /* ---- moving between views --------------------------------------------- */

  const heading = React.useRef<HTMLHeadingElement>(null);
  const firstRender = React.useRef(true);
  React.useEffect(() => {
    // Not on the first render: this block sits on a documentation page, and
    // focusing a heading on load would scroll the page to it.
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    // Each view of the sheet replaces the last, so without moving focus a
    // screen-reader user is left on a control that is no longer there.
    if (compact) heading.current?.focus();
  }, [panel.view, compact]);

  const show = (next: Panel, at: TraySnap) => {
    if (panel.view === "list") listSnap.current = snap;
    setPanel(next);
    setSnap(at);
  };
  const backToList = () => {
    setPanel({ view: "list" });
    setSnap(listSnap.current);
  };

  const flyTo = (position: [number, number]) =>
    setFocus((f) => ({ position, key: (f?.key ?? 0) + 1 }));

  const change = (
    id: string,
    kind: ControlChange,
    patch: (report: ReportedDevice) => ReportedDevice,
  ) => {
    const current = reports.find((r) => r.id === id);
    if (!current) return;
    const next = patch(current);
    setReports((all) => all.map((r) => (r.id === id ? next : r)));
    onChange?.(next, kind);
  };

  /** An operator opening a new report is what marks it seen. */
  const markSeen = (ids: string[]) => {
    const at = new Date(NOW).toISOString();
    for (const id of ids) {
      const report = reports.find((r) => r.id === id);
      if (!report || report.status !== "new") continue;
      change(id, "seen", (r) => ({
        ...r,
        status: "seen",
        events: [...r.events, ev(at, "seen")],
      }));
    }
  };

  const openReport = (id: string, full: boolean) => {
    const report = reports.find((r) => r.id === id);
    if (!report) return;
    // Opened, not merely tapped. On a phone a tap shows the whole report, so
    // it counts; on a desktop the tap is a card and the dialog is the opening.
    if (can.respond && (full || compact)) markSeen([id]);
    show({ view: "report", id, full }, full ? "full" : "half");
    flyTo(report.position);
  };

  const onMapSelect = (hit: MapHit | null) => {
    setNotice(null);
    if (!hit) {
      // A tap on bare map puts away what a tap opened. A form or the filters
      // are left alone: losing a half-written report to a stray tap is worse
      // than a sheet that stays up.
      const tapped =
        panel.view === "vehicle" ||
        panel.view === "infringement" ||
        (panel.view === "report" && !panel.full);
      if (tapped) backToList();
      return;
    }
    if (hit.kind === "report") return openReport(hit.id, false);
    const mark =
      hit.kind === "vehicle"
        ? allVehicles.find((v) => v.id === hit.id)
        : allInfringements.find((i) => i.id === hit.id);
    if (!mark) return;
    show({ view: hit.kind, id: hit.id }, "half");
    flyTo(mark.position);
  };

  const startReport = (target: ReportTarget) => show({ view: "form", target }, "full");

  const actions: ReportActions = {
    onReview: (id, to) => {
      const at = new Date(NOW).toISOString();
      change(id, "reviewed", (r) => ({
        ...r,
        status: "new",
        operator: to,
        events: [...r.events, ev(at, "reviewed", "You"), ev(at, "sent")],
      }));
      setNotice(`Sent to ${to}`);
    },
    onDelete: (id, note) => {
      const at = new Date(NOW).toISOString();
      change(id, "deleted", (r) => ({
        ...r,
        status: "closed",
        outcome: "deleted",
        closedAt: at,
        events: [...r.events, ev(at, "deleted", "You", note || undefined)],
      }));
      setNotice("Report deleted");
      backToList();
    },
    onFix: (id, note) => {
      const at = new Date(NOW).toISOString();
      change(id, "fixed_on_site", (r) => ({
        ...r,
        status: "closed",
        outcome: "fixed_on_site",
        closedAt: at,
        events: [...r.events, ev(at, "fixed_on_site", operator, note || undefined)],
      }));
      setNotice("Marked fixed on site");
    },
    onReject: (id, reason, note) => {
      const at = new Date(NOW).toISOString();
      change(id, "rejected", (r) => ({
        ...r,
        status: "closed",
        outcome: "rejected",
        rejectReason: reason,
        closedAt: at,
        events: [...r.events, ev(at, "rejected", operator, note || undefined)],
      }));
      setNotice("Report rejected");
    },
  };

  const sendReport = (
    target: ReportTarget,
    form: { reason: ReportReason; comment: string; photos: Photo[] },
  ) => {
    const at = new Date(NOW).toISOString();
    const number =
      Math.max(0, ...reports.map((r) => Number(r.caseNumber.split("-").pop()) || 0)) + 1;
    const made: ReportedDevice = {
      id: `r-${number}`,
      caseNumber: `${casePrefix}-${number}`,
      status: "new",
      reason: form.reason,
      operator: target.operator,
      vehicleId: target.vehicleId,
      vehicleType: target.vehicleType,
      origin: "officer",
      reportedAt: at,
      position: target.position,
      ...(form.comment ? { comment: form.comment } : {}),
      photos: form.photos.length,
      photoUrls: form.photos.map((p) => p.url),
      events: [ev(at, "reported", "You"), ev(at, "sent")],
    };
    setReports((all) => [...all, made]);
    onChange?.(made, "reported");
    setNotice(`${made.caseNumber} sent to ${target.operator}`);
    setListScope("open");
    setPanel({ view: "report", id: made.id, full: true });
    setSnap("full");
  };

  // A role that cannot see what is open is taken back to the list, rather
  // than left on a report that is not its own.
  const switchRole = (next: ControlRole) => {
    setRole(next);
    setPicked([]);
    setFilters((f) => ({ ...f, operators: [] }));
    setNotice(null);
    backToList();
  };

  /* ---- what is open ----------------------------------------------------- */

  const report =
    panel.view === "report" ? reports.find((r) => r.id === panel.id) : undefined;
  const vehicle =
    panel.view === "vehicle" ? allVehicles.find((v) => v.id === panel.id) : undefined;
  const infringement =
    panel.view === "infringement"
      ? allInfringements.find((i) => i.id === panel.id)
      : undefined;

  const selected: [number, number] | null =
    report?.position ??
    vehicle?.position ??
    infringement?.position ??
    (panel.view === "form" ? panel.target.position : null);

  const filterCount = countFilters(filters);
  const filtered = filterCount > 0 || text.length > 0;
  const clearAll = () => {
    filterStore.clear();
    setQuery("");
  };

  const vehicleSummary = vehicle ? (
    <MarkSummary
      headingRef={heading}
      title={
        <>
          {vehicle.operator} · <span className="font-mono text-sm">{vehicle.id}</span>
        </>
      }
      operator={vehicle.operator}
      position={vehicle.position}
      facts={[
        { label: "Vehicle type", value: vehicleLabel(vehicle.type) },
        { label: "State", value: STATE_LABEL[vehicle.state] ?? vehicle.state },
        { label: "Battery", value: vehicle.battery === null ? "Unknown" : `${vehicle.battery} %` },
        {
          label: "Last event",
          value: `${durationLabel(NOW - Date.parse(vehicle.lastEventAt))} ago`,
        },
      ]}
      openReport={openByVehicle.get(vehicle.id)}
      canReport={can.report}
      onOpenReport={(id) => openReport(id, true)}
      onReport={() =>
        startReport({
          vehicleId: vehicle.id,
          operator: vehicle.operator,
          vehicleType: vehicle.type,
          position: vehicle.position,
        })
      }
    />
  ) : null;

  const infringementSummary = infringement ? (
    <MarkSummary
      headingRef={heading}
      title={
        <>
          {infringement.operator} ·{" "}
          <span className="font-mono text-sm">{infringement.vehicleId}</span>
        </>
      }
      operator={infringement.operator}
      position={infringement.position}
      facts={[
        { label: "Breaking", value: infringement.rule },
        { label: "Since", value: dateLabel(infringement.since) },
        { label: "Vehicle type", value: vehicleLabel(infringement.vehicleType) },
      ]}
      openReport={openByVehicle.get(infringement.vehicleId)}
      canReport={can.report}
      onOpenReport={(id) => openReport(id, true)}
      onReport={() =>
        startReport({
          vehicleId: infringement.vehicleId,
          operator: infringement.operator,
          vehicleType: infringement.vehicleType,
          position: infringement.position,
          rule: infringement.rule,
        })
      }
    />
  ) : null;

  const reportView = (showTitle: boolean) =>
    report ? (
      <ReportDetail
        // A different report is a different form: nothing half-typed in one
        // may follow into the next.
        key={report.id}
        report={report}
        role={role}
        operators={operators}
        headingRef={heading}
        showTitle={showTitle}
        streetView={streetView?.(report.position)}
        actions={actions}
      />
    ) : null;

  const listBody =
    status === "loading" ? (
      <ListSkeleton rows={4} />
    ) : status === "error" ? (
      <LoadError onRetry={onRetry} />
    ) : listed.length === 0 ? (
      <NothingHere scope={listScope} filtered={filtered} onClear={clearAll} />
    ) : null;

  const roleSelect = roleSwitch ? (
    <NativeSelect
      aria-label="View as"
      className={cn("w-40", TOUCH_SELECT)}
      value={role}
      onChange={(e) => switchRole(e.target.value as ControlRole)}
    >
      {(Object.keys(ROLE_LABELS) as ControlRole[]).map((value) => (
        <NativeSelectOption key={value} value={value}>
          {value === "operator" ? `Operator · ${operator}` : ROLE_LABELS[value]}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  ) : null;

  return (
    <div
      data-slot="control-workspace"
      data-role={role}
      aria-label={`Control, ${scope}`}
      role="region"
      className={cn(
        // Same envelope as the other workspaces, so the docs page does not
        // jump when one block replaces another. Hidden rather than auto: the
        // map is the page, and what scrolls is the sheet or the table.
        "bg-background relative flex h-[max(480px,75svh)] w-full flex-col overflow-hidden rounded-xl border border-border md:h-[700px] lg:h-[760px]",
        className,
      )}
    >
      <ToolBand
        nav={navSlot}
        title="Control"
        className="bg-card border-border px-3 lg:px-6"
        actions={
          <>
            {roleSelect}
            {onOpenResponseTimes && own === null ? (
              <Button variant="outline" className="hidden lg:inline-flex" onClick={onOpenResponseTimes}>
                Operator response times
                <ArrowUpRight data-icon="inline-end" />
              </Button>
            ) : null}
          </>
        }
      >
        {!compact ? (
          <div className="relative ml-3 w-72">
            <Search
              aria-hidden
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
            />
            <Input
              type="search"
              aria-label="Search a case or a vehicle"
              placeholder="LIS-182 or 37b9f50d"
              className="pl-8 pointer-coarse:h-11"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        ) : null}
      </ToolBand>

      <div className="flex min-h-0 flex-1 flex-col">
        <div className="relative min-h-0 flex-1 overflow-hidden lg:flex-[11]">
          <ControlMap
            compact={compact}
            reports={layers.reports && status === "ready" ? listed : NO_REPORTS}
            infringements={layers.infringements ? infringements : NO_INFRINGEMENTS}
            vehicles={layers.vehicles ? vehicles : NO_VEHICLES}
            shapes={shapes}
            selected={selected}
            focus={focus}
            onSelect={onMapSelect}
            onNotice={setNotice}
          />

          {/* ---- layers and filters over the map ------------------------- */}
          {compact ? (
            <div
              data-slot="control-layers"
              className="absolute inset-x-0 top-0 flex items-center gap-1.5 p-2 lg:hidden"
            >
              <Button
                variant="outline"
                className={cn(ON_MAP, "h-11 shrink-0 rounded-full px-3.5 shadow-xs")}
                aria-label={filterCount ? `Filters, ${filterCount} on` : "Filters"}
                onClick={() => show({ view: "filters" }, "full")}
              >
                <ListFilter data-icon="inline-start" />
                {filterCount ? filterCount : "Filter"}
              </Button>
              <div
                role="group"
                aria-label="Layers"
                // The four switches are wider than a phone, so they scroll in
                // a row of their own and the Filter button never leaves.
                // Padded by a focus ring's width, or the row that scrolls
                // also clips the ring of the switch at either end of it.
                className="-m-1 flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto p-1 [scrollbar-width:none]"
              >
                {LAYERS.map((layer) => (
                  <LayerToggle
                    key={layer.id}
                    layer={layer.id}
                    label={layer.label}
                    pressed={layers[layer.id]}
                    onPressedChange={(next) => setLayers((all) => ({ ...all, [layer.id]: next }))}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div
              data-slot="control-layers"
              className="bg-card/95 absolute top-3 left-3 flex max-w-[calc(100%-1.5rem)] flex-col gap-2 rounded-xl border p-2 shadow-sm backdrop-blur"
            >
              <div role="group" aria-label="Layers" className="flex flex-wrap items-center gap-1.5">
                {LAYERS.map((layer) => (
                  <LayerToggle
                    key={layer.id}
                    layer={layer.id}
                    label={layer.label}
                    pressed={layers[layer.id]}
                    onPressedChange={(next) => setLayers((all) => ({ ...all, [layer.id]: next }))}
                  />
                ))}
              </div>
              <FilterMenus
                groups={groups}
                filters={filters}
                onChange={setFilters}
                onClear={clearAll}
              />
            </div>
          )}

          {/* ---- what just happened, and what could not be loaded --------- */}
          {notice || feed.state === "error" ? (
            <div
              role="status"
              className="bg-card absolute top-16 left-2 z-10 flex max-w-[min(20rem,calc(100%-4.5rem))] items-center gap-1 rounded-lg border py-1 pr-1 pl-3 text-sm shadow-sm lg:top-3 lg:right-3 lg:left-auto"
            >
              <span className="min-w-0 flex-1 py-1.5">
                {notice ?? "Vehicles and infringements could not be loaded."}
              </span>
              {notice ? (
                <Button
                  variant="ghost"
                  size="icon"
                  className={TOUCH_ICON}
                  aria-label="Dismiss"
                  onClick={() => setNotice(null)}
                >
                  <X />
                </Button>
              ) : (
                <Button variant="ghost" className={TOUCH} onClick={() => setAttempt((n) => n + 1)}>
                  Try again
                </Button>
              )}
            </div>
          ) : null}

          {/* ---- from lg: the mark that was tapped, as a card ------------ */}
          {!compact && (vehicleSummary || infringementSummary || (report && panel.view === "report" && !panel.full)) ? (
            <div
              data-slot="control-selection"
              className="bg-card absolute top-3 right-3 z-10 w-80 rounded-xl border pt-3 shadow-md"
            >
              <Button
                variant="ghost"
                size="icon-sm"
                className="absolute top-2 right-2 pointer-coarse:size-11"
                aria-label="Close"
                onClick={backToList}
              >
                <X />
              </Button>
              {vehicleSummary ?? infringementSummary}
              {report && panel.view === "report" && !panel.full ? (
                <div className="flex flex-col gap-3 px-4 pb-4">
                  <div className="flex flex-col gap-1.5 pr-8">
                    <StatusBadge tone={statusOf(report).tone} className="self-start">
                      {statusOf(report).label}
                    </StatusBadge>
                    <h3 className="text-base font-semibold tracking-tight">
                      {report.caseNumber} · {REASON_LABEL[report.reason]}
                    </h3>
                    <p className="text-muted-foreground flex items-center gap-1.5 text-sm">
                      <OperatorName operator={report.operator} />
                      <span>· {dateLabel(report.reportedAt)}</span>
                    </p>
                  </div>
                  <Button className="pointer-coarse:h-11" onClick={() => openReport(report.id, true)}>
                    <FileText data-icon="inline-start" />
                    Manage report
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* ---- below lg: the sheet ------------------------------------- */}
          {compact ? (
            <BottomTray
              open
              snap={snap}
              onSnapChange={setSnap}
              label="Reported devices"
              // A 44px handle in the middle of the sheet's first row, with
              // Back and Close on either side of it, rather than a 24px strip
              // across the whole width.
              grabberClassName="inset-x-auto left-1/2 h-11 w-28 -translate-x-1/2"
              className="md:right-auto md:bottom-2 md:left-2 md:w-[380px] lg:hidden"
            >
              <section
                data-slot="control-sheet"
                aria-label={
                  panel.view === "list"
                    ? "Reported devices"
                    : panel.view === "filters"
                      ? "Filters"
                      : panel.view === "form"
                        ? "Report device"
                        : "Details"
                }
                // No shadow below md: the sheet is flush with the box that clips it,
                // so a shadow there is cut on three sides. The border carries
                // the edge instead.
                className="bg-card flex h-full min-h-0 flex-col rounded-t-2xl border border-b-0 md:rounded-2xl md:border-b md:shadow-md"
              >
                {/* The sheet's first row: Back, the handle, Close. */}
                <div className="flex h-11 shrink-0 items-center justify-between px-1">
                  {panel.view === "list" ? (
                    <span aria-hidden className="size-11" />
                  ) : (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-11"
                      aria-label="Back to the list"
                      onClick={backToList}
                    >
                      <ArrowLeft />
                    </Button>
                  )}
                  {panel.view === "list" ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-11"
                      aria-label={searching ? "Close search" : "Search a case or a vehicle"}
                      aria-expanded={searching}
                      onClick={() => {
                        if (searching) setQuery("");
                        else if (snap === "peek") setSnap("half");
                        setSearching((s) => !s);
                      }}
                    >
                      {searching ? <X /> : <Search />}
                    </Button>
                  ) : (
                    <span aria-hidden className="size-11" />
                  )}
                </div>

                {panel.view === "list" ? (
                  <>
                    <div className="flex shrink-0 flex-col gap-1 px-3 pb-1">
                      <h3 ref={heading} tabIndex={-1} className="sr-only">
                        Reported devices
                      </h3>
                      <div className="-mx-1 overflow-x-auto p-1 [scrollbar-width:none]">
                        <ScopeChips value={listScope} onChange={setListScope} counts={counts} />
                      </div>
                      {searching ? (
                        <Input
                          type="search"
                          autoFocus
                          aria-label="Search a case or a vehicle"
                          placeholder="LIS-182 or 37b9f50d"
                          className="h-11"
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                        />
                      ) : null}
                    </div>
                    <div className="min-h-0 flex-1 overflow-y-auto">
                      {listBody ?? (
                        <ReportRows reports={listed} onOpen={(id) => openReport(id, true)} />
                      )}
                    </div>
                  </>
                ) : null}

                {panel.view === "report"
                  ? (reportView(true) ?? (
                      <p className="text-muted-foreground px-4 text-sm">
                        This report is no longer in your list.
                      </p>
                    ))
                  : null}

                {panel.view === "vehicle" || panel.view === "infringement" ? (
                  <div className="min-h-0 flex-1 overflow-y-auto">
                    {vehicleSummary ?? infringementSummary ?? (
                      <p className="text-muted-foreground px-4 text-sm">
                        This vehicle is no longer on the map.
                      </p>
                    )}
                  </div>
                ) : null}

                {panel.view === "form" ? (
                  <ReportForm
                    target={panel.target}
                    headingRef={heading}
                    showTitle
                    onCancel={backToList}
                    onSend={(form) => sendReport(panel.target, form)}
                  />
                ) : null}

                {panel.view === "filters" ? (
                  <>
                    <h3
                      ref={heading}
                      tabIndex={-1}
                      className="shrink-0 px-4 pb-3 text-base font-semibold tracking-tight outline-none"
                    >
                      Filters
                    </h3>
                    <FilterSheet
                      groups={groups}
                      filters={filters}
                      onChange={setFilters}
                      results={listed.length}
                      onDone={backToList}
                    />
                  </>
                ) : null}
              </section>
            </BottomTray>
          ) : null}
        </div>

        {/* ---- from lg: the tables --------------------------------------- */}
        {!compact ? (
          <div data-slot="control-tables" className="flex min-h-0 flex-[9] flex-col border-t">
            <div className="flex shrink-0 flex-wrap items-center gap-3 px-4 py-2.5">
              <SegmentedControl
                aria-label="Table"
                size="sm"
                className="w-[25rem] shrink-0"
                value={table}
                onValueChange={(next) => setTable(next as ControlTable)}
                items={[
                  { value: "vehicles", label: "Vehicles" },
                  { value: "infringements", label: "Infringements" },
                  { value: "reports", label: "Reported devices" },
                ]}
              />
              {table === "reports" ? (
                <ScopeChips value={listScope} onChange={setListScope} counts={counts} />
              ) : null}
              <Button
                variant="outline"
                size="sm"
                className="ml-auto pointer-coarse:h-11"
                onClick={() => {
                  if (table === "reports")
                    downloadCsv(
                      "reported-devices.csv",
                      ["case", "status", "outcome", "reason", "operator", "vehicle", "origin", "reported_at", "closed_at"],
                      listed.map((r) => [
                        r.caseNumber,
                        statusOf(r).label,
                        outcomeLabel(r),
                        REASON_LABEL[r.reason],
                        r.operator ?? "",
                        r.vehicleId ?? "",
                        ORIGIN_LABEL[r.origin],
                        r.reportedAt,
                        r.closedAt ?? "",
                      ]),
                    );
                  else if (table === "vehicles")
                    downloadCsv(
                      "vehicles.csv",
                      ["vehicle", "operator", "type", "state", "battery", "last_event"],
                      vehicles.map((v) => [
                        v.id,
                        v.operator,
                        v.type,
                        v.state,
                        v.battery === null ? "" : String(v.battery),
                        v.lastEventAt,
                      ]),
                    );
                  else
                    downloadCsv(
                      "infringements.csv",
                      ["vehicle", "operator", "type", "rule", "since"],
                      infringements.map((i) => [
                        i.vehicleId,
                        i.operator,
                        i.vehicleType,
                        i.rule,
                        i.since,
                      ]),
                    );
                }}
              >
                <Download data-icon="inline-start" />
                Export CSV
              </Button>
            </div>

            {table === "reports" && can.respond && picked.length > 0 ? (
              <SelectionBar count={picked.length} onClear={() => setPicked([])} className="mx-4 mb-2">
                <Button
                  size="sm"
                  className="pointer-coarse:h-11"
                  onClick={() => {
                    markSeen(picked);
                    setNotice(
                      picked.length === 1 ? "1 report marked as seen" : `${picked.length} reports marked as seen`,
                    );
                    setPicked([]);
                  }}
                >
                  <Eye data-icon="inline-start" />
                  Mark as seen
                </Button>
              </SelectionBar>
            ) : null}

            <div
              data-slot="control-table"
              /*
                The table scrolls inside this box, and the box clips. Tabbing to
                a row at either edge scrolls it in flush, which cuts the 3px
                ring of whatever was focused -- and the row actions are taller
                than the case link, so a margin on the link alone left theirs
                cut. Scroll padding is the one place that covers every control
                in every table here: 4px at the bottom for the ring, and the
                header's height at the top, so a row tabbed back to is not
                left underneath the sticky header. The padding gives the last
                row the same room once the table is scrolled to its end.
              */
              className="min-h-0 flex-1 scroll-pt-12 scroll-pb-1 overflow-auto pb-1"
            >
              {table === "reports" ? (
                (listBody ?? (
                  <Table>
                    <TableHeader className="bg-card sticky top-0 z-10">
                      <TableRow>
                        {can.respond ? (
                          <TableHead className="w-10">
                            <span className="sr-only">Select</span>
                          </TableHead>
                        ) : null}
                        <TableHead>Case</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Reason</TableHead>
                        <TableHead>Operator</TableHead>
                        <TableHead>Vehicle</TableHead>
                        <TableHead>Origin</TableHead>
                        <SortableTableHead
                          direction={sort}
                          onSort={() =>
                            setSort((s) => (s === undefined ? "asc" : s === "asc" ? "desc" : undefined))
                          }
                        >
                          Open since
                        </SortableTableHead>
                        <TableHead>Outcome</TableHead>
                        <TableHead className="bg-card sticky right-0 text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {listed.map((r) => {
                        const state = statusOf(r);
                        const selectable = can.respond && r.status === "new";
                        return (
                          <TableRow
                            key={r.id}
                            data-state={panel.view === "report" && panel.id === r.id ? "selected" : undefined}
                          >
                            {can.respond ? (
                              <TableCell>
                                {selectable ? (
                                  <Checkbox
                                    aria-label={`Select ${r.caseNumber}`}
                                    checked={picked.includes(r.id)}
                                    onCheckedChange={() => setPicked((all) => toggled(all, r.id))}
                                  />
                                ) : null}
                              </TableCell>
                            ) : null}
                            <TableCell>
                              <button
                                type="button"
                                data-slot="control-report-link"
                                className="focus-visible:ring-ring/50 rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-[3px]"
                                onClick={() => openReport(r.id, true)}
                              >
                                {r.caseNumber}
                              </button>
                            </TableCell>
                            <TableCell>
                              <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
                            </TableCell>
                            <TableCell>{REASON_LABEL[r.reason]}</TableCell>
                            <TableCell>
                              <OperatorName operator={r.operator} />
                            </TableCell>
                            <TableCell className="font-mono text-xs">{r.vehicleId ?? "unknown"}</TableCell>
                            <TableCell>{ORIGIN_LABEL[r.origin]}</TableCell>
                            <TableCell className="whitespace-nowrap">
                              {dateLabel(r.reportedAt)}
                              <span className="text-muted-foreground">
                                {" · "}
                                {durationLabel(
                                  (r.closedAt ? Date.parse(r.closedAt) : NOW) - Date.parse(r.reportedAt),
                                )}
                                {r.closedAt ? " open" : ""}
                              </span>
                            </TableCell>
                            <TableCell className="whitespace-nowrap">
                              {r.closedAt ? (
                                <>
                                  {outcomeLabel(r)}
                                  <span className="text-muted-foreground">
                                    {" · "}
                                    {dateLabel(r.closedAt)}
                                  </span>
                                </>
                              ) : null}
                            </TableCell>
                            <TableCell className="bg-card sticky right-0">
                              <RowActions label={r.caseNumber} onFly={() => openReport(r.id, false)}>
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  className="pointer-coarse:size-11"
                                  aria-label={`Manage ${r.caseNumber}`}
                                  title="Manage report"
                                  onClick={() => openReport(r.id, true)}
                                >
                                  <FileText />
                                </Button>
                              </RowActions>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                ))
              ) : feed.state === "loading" && !givenVehicles ? (
                <ListSkeleton rows={4} />
              ) : table === "vehicles" ? (
                <>
                  <Table>
                    <TableHeader className="bg-card sticky top-0 z-10">
                      <TableRow>
                        <TableHead>Vehicle</TableHead>
                        <TableHead>Operator</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>State</TableHead>
                        <TableHead>Battery</TableHead>
                        <TableHead>Last event</TableHead>
                        <TableHead>Reported</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {vehicles.slice(0, TABLE_LIMIT).map((v) => {
                        const open = openByVehicle.get(v.id);
                        return (
                          <TableRow key={v.id}>
                            <TableCell className="font-mono text-xs">{v.id}</TableCell>
                            <TableCell>
                              <OperatorName operator={v.operator} />
                            </TableCell>
                            <TableCell>{vehicleLabel(v.type)}</TableCell>
                            <TableCell>{STATE_LABEL[v.state] ?? v.state}</TableCell>
                            <TableCell className="tabular-nums">
                              {v.battery === null ? "" : `${v.battery} %`}
                            </TableCell>
                            <TableCell className="whitespace-nowrap">
                              {durationLabel(NOW - Date.parse(v.lastEventAt))} ago
                            </TableCell>
                            <TableCell>{open ? open.caseNumber : ""}</TableCell>
                            <TableCell>
                              <RowActions
                                label={`${v.operator} ${v.id}`}
                                onFly={() => {
                                  show({ view: "vehicle", id: v.id }, "half");
                                  flyTo(v.position);
                                }}
                              >
                                {can.report && !open ? (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="pointer-coarse:h-11"
                                    onClick={() =>
                                      startReport({
                                        vehicleId: v.id,
                                        operator: v.operator,
                                        vehicleType: v.type,
                                        position: v.position,
                                      })
                                    }
                                  >
                                    Report
                                    <span className="sr-only">
                                      {" "}
                                      {v.operator} {v.id}
                                    </span>
                                  </Button>
                                ) : null}
                              </RowActions>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                  <Truncated shown={TABLE_LIMIT} total={vehicles.length} what="vehicles" />
                </>
              ) : (
                <>
                  <Table>
                    <TableHeader className="bg-card sticky top-0 z-10">
                      <TableRow>
                        <TableHead>Vehicle</TableHead>
                        <TableHead>Operator</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Regulation broken</TableHead>
                        <TableHead>Since</TableHead>
                        <TableHead>Reported</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {infringements.slice(0, TABLE_LIMIT).map((i) => {
                        const open = openByVehicle.get(i.vehicleId);
                        return (
                          <TableRow key={i.id}>
                            <TableCell className="font-mono text-xs">{i.vehicleId}</TableCell>
                            <TableCell>
                              <OperatorName operator={i.operator} />
                            </TableCell>
                            <TableCell>{vehicleLabel(i.vehicleType)}</TableCell>
                            <TableCell>{i.rule}</TableCell>
                            <TableCell className="whitespace-nowrap">{dateLabel(i.since)}</TableCell>
                            <TableCell>{open ? open.caseNumber : ""}</TableCell>
                            <TableCell>
                              <RowActions
                                label={`${i.operator} ${i.vehicleId}`}
                                onFly={() => {
                                  show({ view: "infringement", id: i.id }, "half");
                                  flyTo(i.position);
                                }}
                              >
                                {can.report && !open ? (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="pointer-coarse:h-11"
                                    onClick={() =>
                                      startReport({
                                        vehicleId: i.vehicleId,
                                        operator: i.operator,
                                        vehicleType: i.vehicleType,
                                        position: i.position,
                                        rule: i.rule,
                                      })
                                    }
                                  >
                                    Report
                                    <span className="sr-only">
                                      {" "}
                                      {i.operator} {i.vehicleId}
                                    </span>
                                  </Button>
                                ) : null}
                              </RowActions>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                  <Truncated shown={TABLE_LIMIT} total={infringements.length} what="infringements" />
                </>
              )}
            </div>
          </div>
        ) : null}
      </div>

      {/* ---- from lg: a report and the form are dialogs ------------------- */}
      {!compact ? (
        <>
          <Dialog
            open={panel.view === "report" && panel.full && !!report}
            onOpenChange={(next) => {
              if (!next) backToList();
            }}
          >
            <DialogContent className="flex max-h-[min(44rem,90vh)] flex-col gap-0 p-0 sm:max-w-xl">
              <DialogHeader className="p-4 pb-3">
                <DialogTitle>Manage reported device · {report?.caseNumber}</DialogTitle>
                <DialogDescription className="sr-only">
                  The report, where it was, what happened and what you can do.
                </DialogDescription>
              </DialogHeader>
              {reportView(false)}
            </DialogContent>
          </Dialog>
          <Dialog
            open={panel.view === "form"}
            onOpenChange={(next) => {
              if (!next) backToList();
            }}
          >
            <DialogContent className="flex max-h-[min(44rem,90vh)] flex-col gap-0 p-0 sm:max-w-lg">
              <DialogHeader className="p-4 pb-3">
                <DialogTitle>Report device</DialogTitle>
                <DialogDescription className="sr-only">
                  Say what is wrong. The operator gets an e-mail with a link to the case.
                </DialogDescription>
              </DialogHeader>
              {panel.view === "form" ? (
                <ReportForm
                  target={panel.target}
                  showTitle={false}
                  onCancel={backToList}
                  onSend={(form) => sendReport(panel.target, form)}
                />
              ) : null}
            </DialogContent>
          </Dialog>
        </>
      ) : null}
    </div>
  );
}

/** Module scope, so an empty layer is the same array on every render. */
const NO_REPORTS: ReportedDevice[] = [];
const NO_INFRINGEMENTS: ControlInfringement[] = [];
const NO_VEHICLES: ControlVehicle[] = [];

/* -------------------------------------------------------------------------- */
/* Which layout                                                                 */
/* -------------------------------------------------------------------------- */

type ControlLayout = "desktop" | "sheet";

/**
 * Which of the two layouts this window gets, or `null` before anybody knows.
 *
 * The server does not know, and says so. Guessing -- the sheet used to be the
 * server's answer -- was harmless while both layouts were one tree with
 * different classes. Now they are two trees with a map each, and a wrong
 * guess would build a map, throw it away and build the other one.
 */
function useControlLayout(): ControlLayout | null {
  return React.useSyncExternalStore<ControlLayout | null>(
    (onChange) => {
      const query = window.matchMedia(COMPACT_QUERY);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => (window.matchMedia(COMPACT_QUERY).matches ? "sheet" : "desktop"),
    () => null,
  );
}

/**
 * The block. See the note at the top of the file for why it is two layouts.
 *
 * The props are the sheet layout's, unchanged, so nothing that renders this
 * block today has to change. The desktop takes `className` and `navSlot` and,
 * for now, nothing else.
 */
export function ControlWorkspace(
  props: React.ComponentProps<typeof ControlSheet>,
) {
  const layout = useControlLayout();
  if (layout === "desktop") {
    return (
      <ControlDesktop className={props.className} navSlot={props.navSlot} />
    );
  }
  if (layout === "sheet") return <ControlSheet {...props} />;
  /* The same box either layout will fill, so the page does not jump. */
  return (
    <div
      aria-hidden
      className={cn(
        "bg-background border-border h-[max(480px,75svh)] w-full rounded-xl border md:h-[700px] lg:h-[760px]",
        props.className,
      )}
    />
  );
}

export default ControlWorkspace;
