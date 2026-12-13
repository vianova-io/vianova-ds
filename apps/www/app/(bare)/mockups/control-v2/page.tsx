"use client";

/**
 * Control, rebuilt from the product rather than from an idea of it.
 *
 * The arrangement is Cityscope's own: a map that fills the window, the menu
 * and the screen's name standing on it at the top left with the city's
 * counts under them, the fleet's headline numbers across the bottom of the
 * map, and a table docked below that the divider resizes. Everything inside
 * that arrangement is the design system's -- its tokens, its table, its
 * column heads, its floating panel, its table card, its badges, its map
 * furniture -- and the places where it departs from the product are
 * deliberate:
 *
 * 1. **The rail has a surface.** In the product the word "Control" and the
 *    three status counts stand directly on the basemap, and over Bordeaux's
 *    pale streets they are legible by luck. A panel costs nothing and holds
 *    on satellite. There is no header strip: a 56px bar would come out of
 *    the one thing this screen is.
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
import type { MapMouseEvent, Map as MapLibreMap } from "maplibre-gl";
import {
  Bike,
  BookOpen,
  Car,
  ChevronRight,
  Copy,
  Crosshair,
  Database,
  Eye,
  EyeOff,
  BatteryLow,
  BatteryMedium,
  BatteryFull,
  Flag,
  FileText,
  GripHorizontal,
  LayoutDashboard,
  LayoutGrid,
  Layers,
  LogOut,
  Map as MapIcon,
  Plus,
  Radar,
  ScrollText,
  Search,
  Settings,
  Shield,
  TriangleAlert,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";

import { useTheme } from "next-themes";

import type { AvatarColor } from "@/registry/vianova/ui/avatar";
import { Button } from "@/registry/vianova/ui/button";
import {
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/registry/vianova/ui/dropdown-menu";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/registry/vianova/ui/input-group";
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
import {
  TableCard,
  type SortDirection,
} from "@/registry/vianova/patterns/table-card";
import {
  NavRail,
  NavRailAccount,
  NavRailAccountRow,
  NavRailCollapse,
  NavRailFooter,
  NavRailGroup,
  NavRailHeader,
  NavRailItem,
  NavRailSeparator,
  NavRailSwitcher,
  NavRailSwitcherItem,
  NavRailToggle,
  useNavRail,
  type NavRailState,
  type ThemeMode,
} from "@/registry/vianova/patterns/nav-rail";
import { CopyButton } from "@/registry/vianova/patterns/copy-button";
import { CategoryBadge } from "@/registry/vianova/product/category-badge";
import { CategoryStylePicker } from "@/registry/vianova/product/category-style-picker";
import { ColumnHeadFilter } from "@/registry/vianova/product/column-head-filter";
import {
  FloatingPanel,
  FloatingPanelActions,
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
  DEVICES,
  FLEET_SIZE,
  PROVIDER_STYLES,
  REPORTS,
  REPORT_REASONS,
  REPORT_STATUSES,
  STATUSES,
  STATUS_BUCKET,
  batteryOf,
  eventStamp,
  reportOf,
  tallyReports,
  breachOf,
  bucketOf,
  sinceLabel,
  type Availability,
  type Device,
  type DeviceStatus,
  type DeviceType,
  type Report,
  type ReportStatus,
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

/**
 * Where the reader's colours are kept between visits.
 *
 * The browser, not the fleet data: a colour is how one person wants to read
 * the map, not a fact about Bolt. In the product this would hang off the
 * saved view, which is the same idea with a server behind it.
 */
const PAINT_KEY = "vianova.control-v2.colours";

/** Storage can be switched off or full -- a logo is a data URL and not small. */
function keep(paint: Record<string, CategoryStyle>) {
  try {
    window.localStorage.setItem(PAINT_KEY, JSON.stringify(paint));
  } catch {
    /* The colours still hold for this visit, which is the part that matters. */
  }
}

/**
 * Where the menu button goes, which is every Solution this city has.
 *
 * Written down rather than taken from a router, because the mockup has no
 * router: the point of the list is that the header's menu is a real control
 * with somewhere to go, not a hamburger drawn for the look of it.
 */
/*
 * The tools, in the product's own order.
 *
 * Two groups, because the rail has two: the six a city opens every day, then
 * the three it sets up once. The gap between them is the only grouping an
 * icon rail can carry, so it is spent on the distinction that matters.
 */
type Tool = { label: string; icon: LucideIcon };

/** The six a city opens every day. */
const TOOLS: Tool[] = [
  { label: "Maps", icon: MapIcon },
  { label: "Dashboards", icon: LayoutDashboard },
  { label: "Reports", icon: FileText },
  { label: "Data", icon: Database },
  { label: "Control", icon: Radar },
  { label: "Regulations", icon: ScrollText },
];

/**
 * The other solutions this city runs, and the other cities this account can
 * see. Both are made up for the mockup; the point is the shape of the menu,
 * not the list. Two solutions over the same territory are ordinary, so each
 * carries the territory underneath it -- the name alone does not separate
 * "Mobility" from "Parking" for someone who has not opened either.
 */
const SOLUTIONS = [
  { name: "Mobility", caption: "Bordeaux Métropole", initials: "MO", color: 1 },
  { name: "Parking", caption: "Bordeaux centre", initials: "PA", color: 5 },
  {
    name: "Air quality",
    caption: "Bordeaux Métropole",
    initials: "AQ",
    color: 8,
  },
] satisfies {
  name: string;
  caption: string;
  initials: string;
  color: AvatarColor;
}[];

/*
 * Each city keeps one colour wherever it appears. It is the only thing in the
 * menu that is the same shape at a glance as it is at a read: three names that
 * all end in "Métropole" are one word apart until you give them colours.
 */
const ORGS = [
  { name: "Bordeaux Métropole", initials: "BM", color: 2 },
  { name: "Gemeente Almere", initials: "GA", color: 3 },
  { name: "Rennes Métropole", initials: "RM", color: 7 },
] satisfies { name: string; initials: string; color: AvatarColor }[];

/**
 * The foot of the rail, which is not a fourth tool.
 *
 * Feeds and Zones used to sit here and have gone back where they belong --
 * both are things you do inside Data and Maps, and putting them at the foot
 * made the rail promise two destinations that were really tabs somewhere
 * else. What is left is the way to get more tools and the way to configure
 * the ones you have, which is what the solution shell already does.
 */
const SETUP: Tool[] = [
  { label: "Add tools", icon: Plus },
  { label: "Settings", icon: Settings },
];

/**
 * The tools, pinned to the left edge, drawn by the design system.
 *
 * This used to be a hand-rolled 48px strip. It is now `NavRail`, which is the
 * same rail VIP Solutions ships: two widths the reader chooses between with
 * ⌘B, a visibility the workspace owns, labels that become tooltips when there
 * is no room for them, and the account at the foot with the theme inside it.
 * Nothing about Control's navigation was special enough to justify a second
 * implementation of it, and the two had already drifted -- the strip had no
 * expanded state, no account, and a 36px target on a screen used from a
 * tablet in a van.
 *
 * The identity at the top is the city, not the tool: the rail is the
 * application and the screen is what is inside it, so the screen's own name
 * belongs in the row above the map, beside the control that puts this away.
 */
function ControlRail({ rail, here }: { rail: NavRailState; here: string }) {
  const { theme, setTheme } = useTheme();
  return (
    /*
     * `pt-3`, not the rail's own `py-2`, so its first row and the work's
     * first row share a centre line.
     *
     * The two rows are different heights -- the rail's is 44, the touch
     * target every entry gets, and the chrome on the map is a 36px control
     * on the 16px frame. Centres at 16 + 18 = 34, so the rail needs
     * 34 - 22 = 12 above it. The rail cannot work this out: it does not know
     * what the workspace beside it is doing, and the screen that composes
     * both does. If a second workspace needs the same sum, it belongs in the
     * DS instead of being written twice.
     */
    <NavRail rail={rail} className="pt-3" aria-label="Tools">
      <NavRailHeader className="px-1.5">
        <NavRailSwitcher
          name="Bordeaux Métropole"
          caption="Mobility"
          initials="BM"
          color={2}
          label="Bordeaux Métropole, Mobility. Switch solution or city"
        >
          <DropdownMenuGroup>
            <DropdownMenuLabel>
              Solutions in Bordeaux Métropole
            </DropdownMenuLabel>
            {SOLUTIONS.map((solution) => (
              <NavRailSwitcherItem
                key={solution.name}
                name={solution.name}
                caption={solution.caption}
                initials={solution.initials}
                color={solution.color}
                checked={solution.name === "Mobility"}
              />
            ))}
          </DropdownMenuGroup>

          <DropdownMenuSeparator />

          <DropdownMenuGroup>
            <DropdownMenuLabel>Cities</DropdownMenuLabel>
            {ORGS.map((org) => (
              <NavRailSwitcherItem
                key={org.name}
                name={org.name}
                initials={org.initials}
                color={org.color}
                checked={org.name === "Bordeaux Métropole"}
              />
            ))}
            <DropdownMenuItem>
              <LayoutGrid /> All cities
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </NavRailSwitcher>
      </NavRailHeader>

      <NavRailGroup>
        {TOOLS.map(({ label, icon: Icon }) => (
          <NavRailItem
            key={label}
            icon={<Icon />}
            label={label}
            active={label === here}
          />
        ))}
      </NavRailGroup>

      {/* The three a city sets up once, then the rail's own width control --
        chrome last, so it never reads as another place you can go. */}
      <NavRailFooter>
        {SETUP.map(({ label, icon: Icon }) => (
          <NavRailItem key={label} icon={<Icon />} label={label} />
        ))}
        <NavRailCollapse rail={rail} />
      </NavRailFooter>

      <NavRailSeparator />
      <div className="flex w-full shrink-0 justify-center px-1.5">
        <NavRailAccount
          name="Duty operator"
          email="operator@example.org"
          initials="DO"
          avatarUrl={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/avatar.png`}
          color={4}
          version="1.0.0"
          /* next-themes has not read the browser yet during prerender, so the
             mode is briefly undefined and no segment is pressed. The popover
             only mounts its contents when opened, which is long after. */
          mode={theme as ThemeMode | undefined}
          onModeChange={(next) => setTheme(next)}
          footer={
            <Button variant="outline" className="w-full">
              Sign out <LogOut />
            </Button>
          }
        >
          {/* Everything a screen with no header bar has nowhere else to put.
            The theme sits between them, drawn by the component itself. */}
          <NavRailAccountRow
            icon={<UserRound />}
            title="Personal settings"
            description="Manage your personal info"
          />
          <NavRailAccountRow
            icon={<Shield />}
            title="Security settings"
            description="Manage your security preferences"
          />
          <NavRailAccountRow
            icon={<BookOpen />}
            title="Documentation"
            description="API reference and service status"
          />
        </NavRailAccount>
      </div>
    </NavRail>
  );
}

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
const REPORT_TONE: Record<ReportStatus, StatusTone> = {
  "Open report": "warning",
  Resolved: "success",
  Rejected: "neutral",
};

const REPORT_FILL: Record<ReportStatus, string> = {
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

/** One line of the map's key, which is also the filter for that value. */
type LegendRow = {
  key: string;
  label: string;
  count: number;
  /** Whether its dots are in view: false only when another row is soloed. */
  on: boolean;
  toggle: () => void;
  mark: React.ReactNode;
};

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

/** What the key is a key TO, said once above it. */
const LEGEND_LABEL: Record<Metric, string> = {
  fleet: "Operators",
  infringements: "Current status",
  reports: "Reported for",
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
      className={cn(
        "flex h-1.5 gap-px overflow-hidden rounded-full",
        className,
      )}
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
  context,
  parts,
  chosen,
  onChoose,
}: {
  label: string;
  value: string;
  /**
   * What the headline is a count OUT OF, in one line.
   *
   * The bar underneath splits the headline and nothing else, so the share it
   * used to carry -- 86 of how many? -- has to be said somewhere. Every tile
   * gets one, including the fleet tile that does not strictly need it: three
   * bars at three different heights is a worse problem than one line that is
   * merely useful.
   */
  context: string;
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
      </span>
      <span className="text-muted-foreground/80 -mt-1 truncate text-[11px] leading-none">
        {context}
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
  const [providers, setProviders] = React.useState<string[]>([]);
  const [types, setTypes] = React.useState<string[]>([]);
  const [statuses, setStatuses] = React.useState<string[]>([]);
  const [sort, setSort] = React.useState<{
    column: "plate" | "since";
    direction: SortDirection;
  }>({ column: "since", direction: "asc" });

  /*
   * The rail's two axes. `hideKey` turns visibility on for this workspace
   * alone -- a map wants the width back, and that judgement should not follow
   * the reader into a screen that is all table.
   */
  const rail = useNavRail({
    collapseKey: "vianova.control-v2.rail",
    hideKey: "control-v2",
    hiddenStoreKey: "vianova.control-v2.rail-hidden",
  });
  const [layersOpen, setLayersOpen] = React.useState(false);
  const [showDevices, setShowDevices] = React.useState(true);
  const [showRules, setShowRules] = React.useState<RegulationType[]>([
    ...REGULATION_TYPES,
  ]);

  const [picked, setPicked] = React.useState<Device | null>(null);

  /**
   * The colours the reader has changed, over the defaults.
   *
   * Keyed by the category value itself -- "Bolt", "Low battery", "Abandoned"
   * -- which is the same word the map layer carries, so a colour picked in
   * the key is the colour the dots are drawn in with nothing in between. The
   * three dimensions share one map because their values cannot collide.
   */
  const [paint, setPaint] = React.useState<Record<string, CategoryStyle>>({});

  /* Read after mounting rather than in the initial state: the page is
     prerendered, and a first render that read storage would not match the
     HTML that was shipped. One frame in the defaults is the price. */
  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PAINT_KEY);
      if (saved) setPaint(JSON.parse(saved) as Record<string, CategoryStyle>);
    } catch {
      /* Unreadable or not JSON: the defaults are a fine place to start. */
    }
  }, []);

  const repaint = (value: string, next: CategoryStyle) => {
    const merged = { ...paint, [value]: next };
    setPaint(merged);
    keep(merged);
  };

  /** Back to the palette the screen shipped with. */
  const forget = () => {
    setPaint({});
    keep({});
  };

  /** How the case list is narrowed, when the Reported tile is the one on. */
  const [caseStatuses, setCaseStatuses] = React.useState<string[]>([]);
  /** Which regulations the infringement list is narrowed to. */
  const [zones, setZones] = React.useState<string[]>([]);
  const [reasons, setReasons] = React.useState<string[]>([]);

  /* ---------------------------------------------------------------------- */
  /* What the screen is showing                                              */
  /* ---------------------------------------------------------------------- */

  /*
   * The fleet the filters have left, with one filter liftable.
   *
   * Every number on this screen is drawn through here, so that the three
   * headline tiles, the key beside them, the facets in the column heads and
   * the table all count the same fleet. A tile that went on saying 3,658
   * while the table under it showed 180 would be the screen's one unarguable
   * lie.
   *
   * `except` lifts one filter for the control that owns it: a facet counts
   * what each of its own values WOULD give, not what it gives now, or every
   * row in the Operator menu reads 0 the moment you pick one operator.
   */
  const sift = React.useCallback(
    (except?: "providers" | "types" | "statuses") => {
      const needle = query.trim().toUpperCase();
      return DEVICES.filter((device) => {
        if (
          except !== "providers" &&
          providers.length &&
          !providers.includes(device.provider)
        )
          return false;
        if (except !== "types" && types.length && !types.includes(device.type))
          return false;
        if (
          except !== "statuses" &&
          statuses.length &&
          !statuses.includes(device.status)
        )
          return false;
        if (needle && !device.plate.includes(needle)) return false;
        return true;
      });
    },
    [providers, types, statuses, query],
  );

  /** The fleet under the filters, before a layer narrows it any further. */
  const base = React.useMemo(() => sift(), [sift]);

  const rows = React.useMemo(() => {
    const kept = base.filter((device) => {
      if (metric === "infringements") {
        const zone = breachOf(device);
        if (zone === null) return false;
        if (zones.length && !zones.includes(zone)) return false;
      }
      if (metric === "reports") {
        const report = reportOf(device);
        if (report === null) return false;
        if (reasons.length && !reasons.includes(report.reason)) return false;
      }
      return true;
    });
    const way = sort.direction === "asc" ? 1 : -1;
    return [...kept].sort((a, b) =>
      sort.column === "plate"
        ? a.plate.localeCompare(b.plate) * way
        : (a.since - b.since) * way,
    );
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
      (report) =>
        kept.has(report.plate) &&
        (reasons.length === 0 || reasons.includes(report.reason)),
    );
  }, [base, reasons]);

  const cases = React.useMemo(
    () =>
      openCases
        .filter(
          (report) =>
            caseStatuses.length === 0 || caseStatuses.includes(report.status),
        )
        .sort((a, b) => a.since - b.since),
    [openCases, caseStatuses],
  );

  /* The split under the Reported tile, and the counts in its Status facet:
     every case the filters have left, by state, with the state filter itself
     lifted so the bar still has three parts to show. */
  const caseCounts = React.useMemo(() => tallyReports(openCases), [openCases]);

  const breachers = React.useMemo(
    () =>
      base.filter((device) => {
        const zone = breachOf(device);
        if (zone === null) return false;
        return zones.length === 0 || zones.includes(zone);
      }),
    [base, zones],
  );
  const breaching = breachers.length;

  /** How many operators the kept fleet belongs to, for the fleet tile's line. */
  const operators = React.useMemo(
    () => new Set(base.map((device) => device.provider)).size,
    [base],
  );

  /*
   * Every category's look, defaults first and the reader's changes over them.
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
        return [
          key,
          {
            color:
              (tokensReadable ? resolveCssColor(BUCKET_VAR[bucket]) : null) ??
              BUCKET_FALLBACK[bucket],
          } as CategoryStyle,
        ];
      }),
    );
    const reasons = Object.fromEntries(
      REPORT_REASONS.map((key) => [
        key,
        { color: REASON_COLOR[key] ?? "#dc7702" } as CategoryStyle,
      ]),
    );
    return {
      ...triad,
      ...reasons,
      ...PROVIDER_STYLES,
      ...paint,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [epoch, paint, tokensReadable]);

  /** One category's look, however it was arrived at. */
  const styleOf = React.useCallback(
    (value: string): CategoryStyle =>
      styles[value] ?? { color: "var(--muted-foreground)" },
    [styles],
  );

  /** The swatch that changes a category's colour, which is also its mark. */
  const swatch = React.useCallback(
    (value: string) => (
      <CategoryStylePicker
        value={value}
        style={styleOf(value)}
        logoZoom={LOGO_ZOOM}
        onChange={(next) => repaint(value, next)}
      />
    ),
    // `repaint` closes over the current paint, which is what makes one change
    // at a time correct; it is deliberately not a dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [styleOf, paint],
  );

  /*
   * The key to the layer that is drawn, and the filter for it.
   *
   * One panel instead of four, because the three counts it used to show were
   * only ever the key to ONE of the four colourings -- it sat there naming
   * green, amber and red while the map was painted by operator. What it says
   * now is whatever the lit tile has the map saying, which is the only thing
   * a legend can honestly be.
   *
   * Counts are of the fleet the OTHER filters have left, with the key's own
   * dimension lifted -- the same rule the column facets follow. Counting its
   * own dimension would make every row read 0 the moment you switched one
   * on; ignoring the others would make the key disagree with the tile it is
   * the key to.
   */
  const legend = React.useMemo((): LegendRow[] => {
    const toggle = (
      value: string,
      list: string[],
      set: (next: string[]) => void,
    ) =>
      set(
        list.includes(value)
          ? list.filter((item) => item !== value)
          : [...list, value],
      );

    if (metric === "fleet") {
      const pool = sift("providers");
      return Object.keys(PROVIDER_STYLES).map((name) => ({
        key: name,
        label: name,
        count: pool.filter((device) => device.provider === name).length,
        on: providers.length === 0 || providers.includes(name),
        toggle: () => toggle(name, providers, setProviders),
        mark: swatch(name),
      }));
    }

    /*
     * What state the breaching vehicles are in.
     *
     * The eight statuses, not the three buckets they roll up into: the three
     * are what the removed Availability tile said, and saying it again here
     * would be the same coarse thing in a new place. The swatch is still the
     * bucket's colour, because that is what the map can draw -- the label is
     * the precise status, which is what the reader came for.
     *
     * Rows with nothing in them are dropped: a key is for what is on the map.
     */
    if (metric === "infringements") {
      const pool = sift("statuses").filter((device) => {
        const zone = breachOf(device);
        if (zone === null) return false;
        return zones.length === 0 || zones.includes(zone);
      });
      return STATUSES.map((status) => ({
        key: status,
        label: status,
        count: pool.filter((device) => device.status === status).length,
        on: statuses.length === 0 || statuses.includes(status),
        toggle: () => toggle(status, statuses, setStatuses),
        mark: swatch(status),
      })).filter((row) => row.count > 0);
    }

    const raised = base
      .map(reportOf)
      .filter((report): report is Report => report !== null);
    return REPORT_REASONS.map((reason) => ({
      key: reason,
      label: reason,
      count: raised.filter((report) => report.reason === reason).length,
      on: reasons.length === 0 || reasons.includes(reason),
      toggle: () => toggle(reason, reasons, setReasons),
      mark: swatch(reason),
    }));
  }, [metric, sift, base, swatch, providers, statuses, zones, reasons]);

  /** Put the lit layer's key back to showing everything. */
  const reset = () => {
    if (metric === "fleet") return setProviders([]);
    if (metric === "infringements") return setStatuses([]);
    setReasons([]);
  };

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
  const points: CategoryPoint[] = React.useMemo(
    () =>
      showDevices
        ? rows.map((device) => ({
            position: device.position,
            category:
              metric === "fleet"
                ? device.provider
                : metric === "infringements"
                  ? device.status
                  : (reportOf(device)?.reason ?? "Fallen over"),
          }))
        : [],
    [rows, metric, showDevices],
  );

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
    setLayersOpen(false);
    map?.flyTo({ center: device.position, zoom: Math.max(16, map.getZoom()) });
  };

  /*
   * Where the middle of the map is, now that the bottom of it is covered.
   *
   * Without this, flying to a vehicle centres it on the canvas -- which is
   * under the table, where nobody can see it. Padding moves MapLibre's idea
   * of the centre into the band that is actually on show, and every camera
   * move after it inherits that. Set once, on the map rather than on each
   * flight: re-padding while the divider is being dragged would slide the
   * city around under the reader's hand.
   */
  React.useEffect(() => {
    if (!map) return;
    map.setPadding({ top: 0, right: 0, bottom: PANE_OPEN + DIVIDER, left: 0 });
  }, [map]);

  /*
   * Clicking a dot is the same act as clicking its row.
   *
   * The hit test is done here against `rows` rather than by asking MapLibre
   * what it rendered, because the layer's features carry only the category
   * they are coloured by -- there is no plate on them to look a device up by.
   * Projecting the rows costs one pass over the list per click, which is
   * nothing next to the render that just drew them.
   *
   * No flight: the dot is already under the pointer, and recentring the map
   * on a click would move the thing being clicked out from under it.
   */
  React.useEffect(() => {
    if (!map) return;
    const canvas = map.getCanvas();
    /* A badge is wider than the dot it replaced, so what counts as a hit
       grows with it -- otherwise a logo is clickable only at its middle. */
    const reach = () => (map.getZoom() >= LOGO_ZOOM ? 15 : POINT_RADIUS + 5);

    const nearest = (point: { x: number; y: number }) => {
      let best: Device | null = null;
      let far = Infinity;
      for (const device of rows) {
        const at = map.project(device.position);
        const away = Math.hypot(at.x - point.x, at.y - point.y);
        if (away < far) {
          far = away;
          best = device;
        }
      }
      return far <= reach() ? best : null;
    };

    const pick = (event: MapMouseEvent) => {
      const hit = nearest(event.point);
      /* A click on bare basemap puts the panel away, the way clicking off a
         selection does everywhere else. */
      setPicked(hit);
      if (hit) setLayersOpen(false);
    };
    /* The cursor asks MapLibre rather than scanning the rows: this runs on
       every pointer move, and a pass over thousands of devices per move is
       work the browser does not have the frame budget for. */
    const hover = (event: MapMouseEvent) => {
      const drawn = [`${POINT_ID}-dots`, `${POINT_ID}-logos`].filter((layer) =>
        map.getLayer(layer),
      );
      const over =
        drawn.length > 0 &&
        map.queryRenderedFeatures(event.point, { layers: drawn }).length > 0;
      canvas.style.cursor = over ? "pointer" : "";
    };

    map.on("click", pick);
    map.on("mousemove", hover);
    return () => {
      map.off("click", pick);
      map.off("mousemove", hover);
      canvas.style.cursor = "";
    };
  }, [map, rows]);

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
  const [dragging, setDragging] = React.useState(false);
  const drag = React.useRef<{ y: number; from: number } | null>(null);
  const clamp = (h: number) =>
    Math.min(
      Math.max(h, PANE_MIN),
      Math.max(PANE_MIN, window.innerHeight - MAP_MIN),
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
  const shown = React.useMemo(() => {
    const head = rows.slice(0, PAGE);
    if (!picked) return head;
    if (head.some((device) => device.plate === picked.plate)) return head;
    const full = rows.find((device) => device.plate === picked.plate);
    return full ? [full, ...head.slice(0, PAGE - 1)] : head;
  }, [rows, picked]);

  const facet = <T extends string>(values: readonly T[]) =>
    values.map((value) => ({ value, label: value }));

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
            <CategoryBadge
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
        mark: (
          <RuleTypeIcon
            size="sm"
            type={
              RULE_TYPE_KEY[ZONE_RULE[name] ?? "No parking"] ?? "no_parking"
            }
          />
        ),
      }));
  }, [base]);

  return (
    <div className="bg-background flex h-dvh w-full overflow-hidden">
      {rail.hidden ? null : <ControlRail rail={rail} here="Control" />}

      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* ------------------------------------------------------------- */}
        {/* The map, and everything standing on it                         */}
        {/* ------------------------------------------------------------- */}
        {/*
         * The map is the whole area, not the part above the table.
         *
         * It used to be a flex child that stopped where the dock began, which
         * drew a hard horizontal edge across the city and left the dots in the
         * bottom band of Bordeaux unseeable at any zoom. Now the canvas runs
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
          <div className="absolute top-4 left-4 z-20 flex w-72 flex-col items-start gap-4">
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
              <NavRailToggle
                rail={rail}
                className="bg-card/95 size-9 shadow-lg backdrop-blur"
              />
              <FloatingPanel className="h-9 w-auto">
                <FloatingPanelHeader className="h-full gap-0 p-0 px-3">
                  <FloatingPanelTitle className="px-0 text-sm font-semibold">
                    Control
                  </FloatingPanelTitle>
                </FloatingPanelHeader>
              </FloatingPanel>
            </div>

            <FloatingPanel className="w-full">
              <FloatingPanelBody className="p-2 pt-2">
                <p className="text-muted-foreground px-1 pb-1.5 text-xs">
                  {LEGEND_LABEL[metric]}
                </p>
                <div className="flex flex-col gap-0.5">
                  {/*
                   * Two controls on one row, because the swatch and the name
                   * answer two different questions: what colour is this, and
                   * is it on the map. Nesting the picker inside the filter
                   * button would make neither of them clickable.
                   */}
                  {legend.map((row) => (
                    <div
                      key={row.key}
                      className={cn(
                        "flex items-center gap-1 rounded-lg pr-1.5 transition-colors",
                        row.on ? "hover:bg-muted" : "hover:bg-muted",
                      )}
                    >
                      <span
                        className={cn(
                          "flex shrink-0 items-center",
                          !row.on && "opacity-40",
                        )}
                      >
                        {row.mark}
                      </span>
                      <button
                        type="button"
                        title={row.label}
                        aria-pressed={!row.on}
                        onClick={row.toggle}
                        className={cn(
                          "pointer-coarse:h-11 flex h-8 min-w-0 flex-1 items-center gap-2 text-sm transition-colors",
                          row.on
                            ? "text-foreground"
                            : "text-muted-foreground/60 hover:text-muted-foreground",
                        )}
                      >
                        <span className="flex-1 truncate text-left">
                          {row.label}
                        </span>
                        <span className="text-sm font-medium tabular-nums">
                          {row.count.toLocaleString("en")}
                        </span>
                      </button>
                    </div>
                  ))}
                </div>
                {/* Two ways back, each shown only once there is something
                    to go back from: colours are kept between visits, so a
                    palette somebody muddled on Tuesday is still muddled on
                    Wednesday unless this is here. */}
                <div className="mt-1.5 flex flex-wrap gap-3 px-1.5">
                  {legend.some((row) => !row.on) ? (
                    <button
                      type="button"
                      onClick={reset}
                      className="text-primary-ink text-xs hover:underline"
                    >
                      Show them all
                    </button>
                  ) : null}
                  {Object.keys(paint).length > 0 ? (
                    <button
                      type="button"
                      onClick={forget}
                      className="text-muted-foreground hover:text-foreground text-xs hover:underline"
                    >
                      Reset the colours
                    </button>
                  ) : null}
                </div>
              </FloatingPanelBody>
            </FloatingPanel>
          </div>

          {/* The search, which here looks for a device rather than a place:
            a plate is what somebody rings up about. */}
          <div className="pointer-events-none absolute inset-x-0 top-4 z-10 flex justify-center px-4">
            {/*
             * `InputGroup`, not a field with an icon positioned over it. The
             * icon used to be an absolutely placed glyph with the field's
             * padding hand-tuned around it, which is the thing the group
             * exists to stop: it owns the inset, keeps the glyph out of the
             * text's way, and makes the clear button part of the control
             * rather than something floating on top of it.
             */}
            <InputGroup className="bg-card/95 pointer-events-auto w-full max-w-sm shadow-lg backdrop-blur">
              <InputGroupAddon>
                <Search />
              </InputGroupAddon>
              <InputGroupInput
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search a plate"
                aria-label="Search a plate"
              />
              {query ? (
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    aria-label="Clear the search"
                    onClick={() => setQuery("")}
                  >
                    <X />
                  </InputGroupButton>
                </InputGroupAddon>
              ) : null}
            </InputGroup>
          </div>

          {/*
           * The right edge, top down: what you turn on, then what you were
           * shown, in one column so the two can never land on top of one
           * another. The map's own furniture -- zoom and basemap -- stays at
           * the bottom, where the product keeps it and where it is out of the
           * way of the city.
           *
           * One slot, two occupants, and the last one in wins: between the
           * layers panel and a device's card there is not the height for
           * both, and a column that scrolls would put a scrollbar over the
           * map to solve a problem nobody has -- you open layers to change
           * what the map draws, and you open a card to read one vehicle.
           * Each is a click away from the other.
           */}
          <div className="absolute top-4 right-4 z-20 flex max-h-[calc(100%-var(--dock)-2rem)] flex-col items-end gap-2">
            <Button
              variant={layersOpen ? "default" : "outline"}
              size="icon"
              aria-expanded={layersOpen}
              aria-label="Layers"
              onClick={() => {
                if (!layersOpen) setPicked(null);
                setLayersOpen((was) => !was);
              }}
              className={cn(
                "pointer-coarse:size-11 shrink-0 shadow-lg",
                layersOpen ? "" : "bg-card/95 backdrop-blur",
              )}
            >
              <Layers />
            </Button>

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
                              size="sm"
                              type={RULE_TYPE_KEY[kind] ?? "no_parking"}
                            />
                          }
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
                  </LayerGroup>
                </FloatingPanelBody>
              </FloatingPanel>
            ) : null}

            {/* The device somebody asked about, from a dot or from a row. */}
            {picked ? (
              <DevicePanel
                style={styleOf(picked.provider)}
                reasonColor={styleOf(reportOf(picked)?.reason ?? "").color}
                device={picked}
                report={reportOf(picked)}
                breach={breachOf(picked)}
                onClose={() => setPicked(null)}
                onFly={() => flyTo(picked)}
              />
            ) : null}
          </div>

          {/* The house stepper and the house picker, not two more buttons
            written here. */}
          <div
            className="absolute right-4 z-20"
            style={{ bottom: `calc(var(--dock) + ${GUTTER}px)` }}
          >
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

          {/* The four numbers, which are also the choice of what the map says. */}
          <div
            className="pointer-events-none absolute inset-x-0 z-10 flex justify-center px-4"
            style={{ bottom: `calc(var(--dock) + ${GUTTER}px)` }}
          >
            <div className="pointer-events-auto flex gap-2">
              <MetricTile
                label={METRIC_LABEL.fleet}
                value={base.length.toLocaleString("en")}
                context={`across ${operators} operator${operators === 1 ? "" : "s"}`}
                chosen={metric === "fleet"}
                onChoose={() => setMetric("fleet")}
                parts={Object.keys(PROVIDER_STYLES).map((name) => ({
                  key: name,
                  label: name,
                  color: styleOf(name).color,
                  value: base.filter((d) => d.provider === name).length,
                }))}
              />
              <MetricTile
                label={METRIC_LABEL.infringements}
                value={breaching.toLocaleString("en")}
                context={`of ${base.length.toLocaleString("en")} on the map`}
                chosen={metric === "infringements"}
                onChoose={() => setMetric("infringements")}
                /*
                 * By status, in the colours the status layer is drawn in, and
                 * not red-against-grey: red-against-grey was the one bar on
                 * this row that named a category the map never paints. Eight
                 * statuses resolve to three colours by default, so the bar
                 * still reads as three blocks -- but a status the reader has
                 * repainted moves here too, which is the point.
                 *
                 * No grey tail for the 3,572 in the clear. At the real ratio
                 * it took 134px of a 150px bar and left the five statuses on
                 * the 2px floor, where Available 73 and Low battery 1 drew the
                 * same width -- a bar that lies to make room for a figure the
                 * line above already gives exactly.
                 */
                parts={STATUSES.map((status) => ({
                  key: status,
                  label: status,
                  color: styleOf(status).color,
                  value: breachers.filter((device) => device.status === status)
                    .length,
                }))}
              />
              {/*
               * Open cases, not every case. The other three tiles count a state
               * the city is in right now, and a case closed last Tuesday is not
               * one of those -- the bar underneath is where the closed ones are,
               * which is also what says whether the open pile is growing.
               */}
              <MetricTile
                label={METRIC_LABEL.reports}
                value={caseCounts["Open report"].toLocaleString("en")}
                context={`of ${openCases.length.toLocaleString("en")} cases`}
                chosen={metric === "reports"}
                onChoose={() => setMetric("reports")}
                /*
                 * By reason, because reason is what the Reported layer paints.
                 * The case states this bar used to show are still on screen --
                 * every row of the case table wears one, and the Status facet
                 * counts them -- but they were never a colour on the map.
                 *
                 * Only the open ones are split: those are what the headline
                 * counts. The closed 115 get no tail of their own, for the
                 * reason the tile to the left has none -- the line above says
                 * "of 184 cases", and one rule for all three bars is worth
                 * more than one card carrying a second reading.
                 */
                parts={REPORT_REASONS.map((reason) => ({
                  key: reason,
                  label: reason,
                  color: styleOf(reason).color,
                  value: openCases.filter(
                    (report) =>
                      report.status === "Open report" &&
                      report.reason === reason,
                  ).length,
                }))}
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
            <div className="flex h-9 shrink-0 items-center gap-2 px-4">
              {metric === "reports" ? (
                <span className="text-muted-foreground text-xs tabular-nums">
                  {cases.length.toLocaleString("en")} case
                  {cases.length === 1 ? "" : "s"}
                  {cases.length < REPORTS.length ? (
                    <span className="text-muted-foreground/70">
                      {" "}
                      of {REPORTS.length.toLocaleString("en")}
                    </span>
                  ) : null}
                </span>
              ) : (
                <span className="text-muted-foreground text-xs tabular-nums">
                  {rows.length.toLocaleString("en")} device
                  {rows.length === 1 ? "" : "s"}
                  {rows.length < FLEET_SIZE ? (
                    <span className="text-muted-foreground/70">
                      {" "}
                      of {FLEET_SIZE.toLocaleString("en")}
                    </span>
                  ) : null}
                  {rows.length > PAGE ? (
                    <span className="text-muted-foreground/70">
                      {" "}
                      · first {PAGE} shown
                    </span>
                  ) : null}
                </span>
              )}
            </div>

            {metric === "reports" ? (
              <Table
                inset
                containerClassName="min-h-0 flex-1"
                className="[&_td]:py-1.5"
              >
                <TableHeader className="[&_th]:bg-card [&_th]:sticky [&_th]:top-0 [&_th]:z-10">
                  <TableRow>
                    <TableHead>Case #</TableHead>
                    <ColumnHeadFilter
                      label="Status"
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
                    <ColumnHeadFilter
                      label="Reason"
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
                    <ColumnHeadFilter
                      label="Operator"
                      options={providerOptions}
                      value={providers}
                      onValueChange={setProviders}
                    />
                    <TableHead>Vehicle</TableHead>
                    <TableHead>Origin</TableHead>
                    <TableHead>Open since</TableHead>
                    <TableHead>Closed on</TableHead>
                    <TableHead>Outcome</TableHead>
                    <TableHead className="w-10">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cases.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={10}
                        className="text-muted-foreground h-24 text-center text-sm"
                      >
                        No reported device matches these filters.
                      </TableCell>
                    </TableRow>
                  ) : (
                    cases.slice(0, PAGE).map((report) => {
                      const device = deviceByPlate[report.plate];
                      const style = styleOf(report.provider);
                      const on = picked?.plate === report.plate;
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
                          <TableCell className="font-mono text-xs whitespace-nowrap">
                            {report.id}
                          </TableCell>
                          <TableCell>
                            <StatusBadge tone={REPORT_TONE[report.status]}>
                              {report.status}
                            </StatusBadge>
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            <span className="flex items-center gap-1.5">
                              <span
                                aria-hidden
                                className="size-2 shrink-0 rounded-full"
                                style={{
                                  backgroundColor: styleOf(report.reason).color,
                                }}
                              />
                              {report.reason}
                            </span>
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            <span className="flex items-center gap-2">
                              <CategoryBadge
                                color={style.color}
                                logo={style.logo}
                                logoKind={style.logoKind}
                                size={18}
                              />
                              {report.provider}
                            </span>
                          </TableCell>
                          <TableCell className="font-mono text-xs whitespace-nowrap">
                            {report.plate}
                          </TableCell>
                          <TableCell className="text-muted-foreground whitespace-nowrap">
                            {report.origin}
                          </TableCell>
                          <TableCell className="tabular-nums whitespace-nowrap">
                            {sinceLabel(report.since)}
                          </TableCell>
                          <TableCell className="text-muted-foreground tabular-nums whitespace-nowrap">
                            {report.closed === null
                              ? "—"
                              : `${sinceLabel(report.closed)} ago`}
                          </TableCell>
                          <TableCell className="text-muted-foreground whitespace-nowrap">
                            {report.outcome ?? "—"}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Centre the map on ${report.plate}`}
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
                    })
                  )}
                </TableBody>
              </Table>
            ) : (
              <Table
                inset
                containerClassName="min-h-0 flex-1"
                className="[&_td]:py-1.5"
              >
                <TableHeader className="[&_th]:bg-card [&_th]:sticky [&_th]:top-0 [&_th]:z-10">
                  <TableRow>
                    <ColumnHeadFilter
                      label="Vehicle"
                      direction={
                        sort.column === "plate" ? sort.direction : undefined
                      }
                      onSort={(direction) =>
                        setSort({ column: "plate", direction })
                      }
                    />
                    <ColumnHeadFilter
                      label="Operator"
                      options={providerOptions}
                      value={providers}
                      onValueChange={setProviders}
                    />
                    <ColumnHeadFilter
                      label="Vehicle type"
                      options={facet(Object.keys(TYPE_ICON))}
                      value={types}
                      onValueChange={setTypes}
                    />
                    {/* Only the infringement list has one, and it is the whole
                      reason that list is worth looking at separately. */}
                    {metric === "infringements" ? (
                      <ColumnHeadFilter
                        label="Regulation"
                        options={zoneOptions}
                        value={zones}
                        onValueChange={setZones}
                      />
                    ) : null}
                    <TableHead>State</TableHead>
                    <ColumnHeadFilter
                      label="Current status"
                      options={facet(STATUSES)}
                      value={statuses}
                      onValueChange={setStatuses}
                    />
                    <TableHead>Battery</TableHead>
                    <ColumnHeadFilter
                      label="Last event"
                      direction={
                        sort.column === "since" ? sort.direction : undefined
                      }
                      onSort={(direction) =>
                        setSort({ column: "since", direction })
                      }
                    />
                    <TableHead>Reported</TableHead>
                    <TableHead className="w-20">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shown.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={metric === "infringements" ? 10 : 9}
                        className="text-muted-foreground h-24 text-center text-sm"
                      >
                        No device matches these filters.
                      </TableCell>
                    </TableRow>
                  ) : (
                    shown.map((device) => {
                      const Icon = TYPE_ICON[device.type];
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
                          <TableCell className="font-mono text-xs whitespace-nowrap">
                            {device.plate}
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            <span className="flex items-center gap-2">
                              <CategoryBadge
                                color={style.color}
                                logo={style.logo}
                                logoKind={style.logoKind}
                                size={18}
                              />
                              {device.provider}
                            </span>
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            <span className="text-muted-foreground flex items-center gap-1.5">
                              <Icon className="size-4" />
                              <span className="text-foreground">
                                {device.type}
                              </span>
                            </span>
                          </TableCell>
                          {metric === "infringements" ? (
                            <TableCell className="whitespace-nowrap">
                              <span className="flex items-center gap-1.5">
                                <RuleTypeIcon
                                  size="sm"
                                  type={
                                    RULE_TYPE_KEY[
                                      ZONE_RULE[zone ?? ""] ?? "No parking"
                                    ] ?? "no_parking"
                                  }
                                />
                                {zone}
                              </span>
                            </TableCell>
                          ) : null}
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
                          <TableCell
                            className={cn(
                              "tabular-nums whitespace-nowrap",
                              battery < 20
                                ? "text-destructive"
                                : "text-muted-foreground",
                            )}
                          >
                            {battery}%
                          </TableCell>
                          <TableCell className="text-muted-foreground tabular-nums whitespace-nowrap">
                            {eventStamp(device.since)}
                            <span className="text-muted-foreground/70">
                              {" "}
                              · {sinceLabel(device.since)}
                            </span>
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            {report ? (
                              <span className="flex items-center gap-1.5">
                                <span
                                  aria-hidden
                                  className="size-2 shrink-0 rounded-full"
                                  style={{
                                    backgroundColor: styleOf(report.reason)
                                      .color,
                                  }}
                                />
                                <span>{report.reason}</span>
                              </span>
                            ) : (
                              <span className="text-muted-foreground/60">
                                —
                              </span>
                            )}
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
            )}
          </TableCard>
        </div>
      </div>
    </div>
  );
}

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
 * No bell. The product puts an alert button here and the mockup has no
 * alerts to raise, and a control that does nothing is worse than an absent
 * one -- the two here both work.
 */
function DevicePanel({
  device,
  style,
  reasonColor,
  report,
  breach,
  onClose,
  onFly,
}: {
  device: Device;
  style: CategoryStyle;
  /** The colour this vehicle's report is drawn in, if it has one. */
  reasonColor: string;
  report: Report | null;
  breach: string | null;
  onClose: () => void;
  onFly: () => void;
}) {
  const Icon = TYPE_ICON[device.type];
  const bucket = bucketOf(device);
  const battery = batteryOf(device);
  const Battery =
    battery < 20 ? BatteryLow : battery < 55 ? BatteryMedium : BatteryFull;
  const charge =
    battery < 20
      ? "bg-destructive"
      : battery < 55
        ? "bg-warning"
        : "bg-success";

  const field = (label: string, value: React.ReactNode) => (
    <div className="flex items-baseline justify-between gap-3 py-1">
      <dt className="text-muted-foreground shrink-0 text-xs">{label}</dt>
      <dd className="min-w-0 text-right text-xs font-medium">{value}</dd>
    </div>
  );

  return (
    <FloatingPanel className="max-h-full w-80 shrink">
      {/* The vehicle, as large as the card can draw it. */}
      <div className="bg-muted relative flex h-28 shrink-0 items-center justify-center">
        <Icon className="text-muted-foreground/70 size-20" strokeWidth={1.1} />
        <Button
          variant="secondary"
          size="icon-sm"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-2 right-2 rounded-full"
        >
          <X />
        </Button>
      </div>

      <FloatingPanelHeader className="items-start p-3 pb-2">
        <span className="flex min-w-0 items-center gap-2">
          <CategoryBadge
            color={style.color}
            logo={style.logo}
            logoKind={style.logoKind}
            size={28}
          />
          <span className="min-w-0">
            <FloatingPanelTitle className="block px-0 font-mono text-sm">
              {device.plate}
            </FloatingPanelTitle>
            <span className="text-muted-foreground block text-xs capitalize">
              {device.type} · {device.provider}
            </span>
          </span>
        </span>
        <FloatingPanelActions>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onFly}
            aria-label="Centre the map on this device"
            title="Centre the map on this device"
          >
            <Crosshair />
          </Button>
        </FloatingPanelActions>
      </FloatingPanelHeader>

      <FloatingPanelBody className="px-3 pb-3">
        <dl className="divide-border/60 divide-y">
          {field(
            "Status",
            <StatusBadge tone={BUCKET_TONE[bucket]}>
              {device.status}
            </StatusBadge>,
          )}
          {field(
            "Last event type",
            <span className="text-muted-foreground font-mono text-[11px]">
              {device.event}
            </span>,
          )}
          {field("Last status change", sinceLabel(device.since))}
          {field(
            "Battery",
            <span className="flex items-center justify-end gap-1.5">
              <Battery
                className={cn(
                  "size-4 shrink-0",
                  battery < 20 ? "text-destructive" : "text-muted-foreground",
                )}
              />
              <span className="bg-muted h-1.5 w-12 overflow-hidden rounded-full">
                <span
                  className={cn("block h-full rounded-full", charge)}
                  style={{ width: `${battery}%` }}
                />
              </span>
              <span className="tabular-nums">{battery}%</span>
            </span>,
          )}
          {report
            ? field(
                "Reported",
                <span className="flex items-center justify-end gap-1.5">
                  <Flag className="text-muted-foreground size-3.5 shrink-0" />
                  <span
                    aria-hidden
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: reasonColor }}
                  />
                  <span>{report.reason}</span>
                  <StatusBadge tone={REPORT_TONE[report.status]}>
                    {report.status}
                  </StatusBadge>
                </span>,
              )
            : null}
          {breach
            ? field(
                "Infringement",
                <span
                  title={breach}
                  className="text-destructive flex items-center justify-end gap-1.5"
                >
                  <TriangleAlert className="size-3.5 shrink-0" />
                  <span className="truncate">{breach}</span>
                </span>,
              )
            : null}
          {field(
            "Position",
            <span className="flex items-center justify-end gap-1">
              <span className="text-muted-foreground font-mono text-[11px]">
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
      </FloatingPanelBody>
    </FloatingPanel>
  );
}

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
