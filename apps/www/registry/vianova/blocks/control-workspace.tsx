"use client";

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

import * as React from "react";
import type {
  GeoJSONSource,
  Map as MapLibreMap,
  MapMouseEvent,
} from "maplibre-gl";
import {
  ArrowLeft,
  ArrowUpRight,
  Camera,
  Check,
  Crosshair,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  ListFilter,
  LocateFixed,
  Minus,
  Plus,
  Search,
  Send,
  TriangleAlert,
  X,
} from "lucide-react";

import { Button } from "@/registry/vianova/ui/button";
import { Checkbox } from "@/registry/vianova/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/registry/vianova/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuTrigger,
} from "@/registry/vianova/ui/dropdown-menu";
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
import {
  RadioGroup,
  RadioGroupItem,
} from "@/registry/vianova/ui/radio-group";
import { Spinner } from "@/registry/vianova/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/registry/vianova/ui/table";
import { Textarea } from "@/registry/vianova/ui/textarea";
import { Toggle } from "@/registry/vianova/ui/toggle";
import { BottomTray, type TraySnap } from "@/registry/vianova/patterns/bottom-tray";
import { SelectionBar } from "@/registry/vianova/patterns/selection-bar";
import {
  StatusBadge,
  type StatusTone,
} from "@/registry/vianova/patterns/status-badge";
import {
  SortableTableHead,
  type SortDirection,
} from "@/registry/vianova/patterns/table-card";
import { Timeline, TimelineItem } from "@/registry/vianova/patterns/timeline";
import { ToolBand } from "@/registry/vianova/patterns/tool-band";
import { CategoryBadge } from "@/registry/vianova/product/category-badge";
import { MapCanvas } from "@/registry/vianova/product/map-canvas";
import {
  RULE_TYPES,
  RuleTypeIcon,
  ruleTypeColor,
  type RuleType,
} from "@/registry/vianova/product/rule-type-icon";
import { SegmentedControl } from "@/registry/vianova/product/segmented-control";
import {
  DataEmpty,
  ListSkeleton,
} from "@/registry/vianova/patterns/data-state";
import {
  FacetFilter,
  FacetFilterBar,
} from "@/registry/vianova/product/facet-filter";
import { useStickyState } from "@/registry/vianova/hooks/use-sticky-state";
import type { PickerZone } from "@/registry/vianova/product/zone-picker";
import { useCategoryPointLayer } from "@/registry/vianova/hooks/use-category-point-layer";
import {
  badgeColor,
  resolveStyles,
} from "@/registry/vianova/lib/category-style";
import { resolveCssColor } from "@/registry/vianova/lib/css-color";
import {
  OPERATORS,
  firstPosition,
  operatorStyle,
  operatorStyles,
  parseSample,
} from "@/registry/vianova/lib/sample-datasets";
import {
  SAMPLE_REGULATIONS,
  loadZoneLibrary,
  regulationStatus,
  type Regulation,
} from "@/registry/vianova/lib/sample-regulations";
import { cn } from "@/registry/vianova/lib/utils";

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

export function ControlWorkspace({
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

export default ControlWorkspace;
