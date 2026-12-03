"use client";

/**
 * Operator response times.
 *
 * One page per scope, opened from Control. A city reports a vehicle to its
 * operator; this page says how each operator answers: how many it looked at,
 * how they ended, how many closed inside the city's deadline, and how long
 * that took. It reads what Control writes and changes nothing.
 *
 * It follows Jimmy's plan of 26 Nov block for block -- that plan lists every
 * block of Katell's mockup and what each one means -- with the design
 * system's parts, and the decisions the plan left to the page.
 *
 * Decisions behind the shape, from the plan, the call of 26 Nov and
 * #munich-reported-device-lifecycle:
 *
 * - **A page of its own, not a panel of Control.** Control is worked in,
 *   standing in a street; this is read at a desk before a meeting with an
 *   operator, and exported. Katell asked which it should be; the plan and
 *   Control's own band button settled it. `onOpenControl` is the way back.
 * - **Two choices drive every number: the period and the deadline.** One row
 *   above everything, so no block can be looking at a different month from
 *   its neighbour. The deadline opens on the city's own (24 h by default) and
 *   can be moved to see the same reports against 1 h, 4 h, 48 h, 7 days or
 *   any value in between.
 * - **The target is only drawn against its own deadline.** A city's target is
 *   a pair -- 80 % within 24 h. Held against 4 h the 80 % means nothing, so
 *   away from the city's deadline the target line and the "under target"
 *   words go, and the page says how to get back.
 * - **A percentage never stands without its count.** "100 %" of three reports
 *   is not a fast operator. Every share on the page has "n of m" beside it.
 * - **An operator who is not in VIP is "Not connected", never 0 %.** Nobody
 *   there can open a report, so Reviewed is not measured for them and they
 *   are left out of the Reviewed total. Their reports still count as sent and
 *   still close -- when the vehicle moves, or after 7 days.
 * - **Volume is not the verdict.** The operator who gets the most reports can
 *   be the one who answers best (the call's own example). So the table opens
 *   sorted by the share closed in time, not by how many were sent.
 * - **One hue per outcome, the same everywhere.** Two greens for the two ways
 *   a report ends well, amber for a rejection, grey for one nobody answered.
 *   Checked for colour-blind separation; the counts are always in words too.
 * - **Operators are compared in rows, not in one chart of five lines.** Each
 *   row carries its own small week-by-week line. The large chart shows one
 *   operator at a time against all of them and the target, so identity never
 *   rests on telling five colours apart.
 * - **Below 1024px the table becomes cards.** Seven columns do not fit a
 *   phone, and a table that scrolls sideways hides the column that matters.
 *   Controls are 44px there, and grow back to 44px on a touch screen above it.
 *
 * Deliberately NOT here:
 *
 * - **No operator view.** v1 is for cities. An operator answers its reports
 *   on Control and does not get this page. Comparing operators with each
 *   other from the operator's side is a later, paid extra (VIA-1880).
 * - **No editing the target.** Vianova sets it per city. The page states it.
 * - **No list of reports.** A number here is a question; the reports that
 *   answer it are in Control, and "Open in Control" goes there.
 * - **No "share to another page".** Open in the plan until someone says who
 *   would read it.
 * - **No fines or fees.** The call raised it as a possible later module.
 * - **Nothing only the backend can be the truth about.** One route will
 *   compute every figure, so the page and the PDF cannot disagree (VIA-1879).
 *   `responseFigures` stands in for it here and says how it counts, so the
 *   route has something exact to agree or disagree with.
 */

import * as React from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Download,
  Info,
  Loader2,
  MapPinned,
  RotateCcw,
  SearchX,
  Send,
  TriangleAlert,
  Unplug,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";

import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/registry/vianova/ui/alert";
import { Button } from "@/registry/vianova/ui/button";
import { ChartContainer, ChartTooltip } from "@/registry/vianova/ui/chart";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/registry/vianova/ui/dialog";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/registry/vianova/ui/empty";
import { Input } from "@/registry/vianova/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/registry/vianova/ui/native-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/registry/vianova/ui/select";
import { Skeleton } from "@/registry/vianova/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/registry/vianova/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/registry/vianova/ui/tooltip";
import { StatTile } from "@/registry/vianova/patterns/stat-tile";
import { StatusBadge } from "@/registry/vianova/patterns/status-badge";
import {
  SortableTableHead,
  TableCard,
  type SortDirection,
} from "@/registry/vianova/patterns/table-card";
import { ToolBand } from "@/registry/vianova/patterns/tool-band";
import { CategoryBadge } from "@/registry/vianova/product/category-badge";
import { RankedBars } from "@/registry/vianova/product/ranked-bars";
import { SegmentedControl } from "@/registry/vianova/product/segmented-control";
import { badgeColor } from "@/registry/vianova/lib/category-style";
import { operatorStyle } from "@/registry/vianova/lib/sample-datasets";
import { OPERATORS } from "@/registry/vianova/lib/sample-regulations";
import { cn } from "@/registry/vianova/lib/utils";

/* -------------------------------------------------------------------------- */
/*                                   Model                                    */
/* -------------------------------------------------------------------------- */

/**
 * How a reported device ended. Control's own five, so the two pages cannot
 * name the same ending two ways.
 *
 * `fixed_on_site` is the operator saying so. `moved` is the feed showing the
 * vehicle gone, whoever moved it. `abandoned` is the platform closing a report
 * nobody answered, 7 days after it was filed. `deleted` is the city taking a
 * report back; it is carried so the model matches Control's, and counted
 * nowhere on this page.
 */
export type ResponseOutcome =
  | "fixed_on_site"
  | "moved"
  | "rejected"
  | "abandoned"
  | "deleted";

export type RejectReason = "legal_parking" | "wrong_vehicle" | "other";

export type ReportOrigin = "officer" | "citizen" | "automatic";

/**
 * The part of a reported device this page reads: who it went to, and the four
 * moments that time an answer.
 */
export type ResponseReport = {
  id: string;
  /** `LIS-182`. */
  caseNumber: string;
  operator: string;
  origin: ReportOrigin;
  /**
   * The district the vehicle was in, frozen when the report was filed.
   * Absent until the city's districts are loaded as map areas.
   */
  district?: string;
  reportedAt: string;
  /**
   * When the operator's e-mail went out, and the start of every clock on
   * this page. Absent means it never left, and the report is not counted.
   */
  sentAt?: string;
  /** First opened, or marked as seen, by the operator in VIP. */
  seenAt?: string;
  closedAt?: string;
  outcome?: ResponseOutcome;
  rejectReason?: RejectReason;
};

export type ResponseOperator = {
  name: string;
  /**
   * Whether the operator has its own space in VIP for this city. Without it
   * nobody there can open a report, so Reviewed cannot be measured.
   */
  connected: boolean;
};

/** A city's own bar: this share of reports closed within this long. */
export type ResponseTarget = {
  deadlineHours: number;
  /** 0 to 1. */
  share: number;
};

/** The plan's default for a city that has not asked for another. */
export const DEFAULT_RESPONSE_TARGET: ResponseTarget = {
  deadlineHours: 24,
  share: 0.8,
};

/** The deadlines offered without typing one. From the plan, 26 Nov. */
export const DEADLINE_SHORTCUTS = [1, 4, 24, 48, 168] as const;

/** A report closes as abandoned this long after it was filed. */
const ABANDON_HOURS = 7 * 24;

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/**
 * The demo's "now", so no figure drifts. The same morning as Control's and
 * the Regulations sample's today.
 */
export const RESPONSE_NOW = "2026-10-01T09:00:00Z";

/* -------------------------------------------------------------------------- */
/*                                Sample data                                 */
/* -------------------------------------------------------------------------- */

export const SAMPLE_RESPONSE_OPERATORS: ResponseOperator[] = OPERATORS.map(
  (name) => ({
    name,
    // The city's own bike share has no VIP space: the case the plan calls
    // "not connected", in the sample so the page is seen handling it.
    connected: name !== "Gira",
  }),
);

/**
 * How one operator behaves in the sample. The call's own contrast is in here:
 * the operator sent the most reports is the one that answers best, and the
 * one sent fewest is the slowest.
 */
type Profile = {
  perWeek: number;
  /** Median hours to "Fixed on site", at the start of the year and now. */
  medianHours: [number, number];
  fixed: number;
  moved: number;
  rejected: number;
  /** Share seen among the reports the operator did not answer itself. */
  seenOtherwise: number;
};

const PROFILES: Record<string, Profile> = {
  Voi: {
    perWeek: 9,
    medianHours: [3.6, 3.1],
    fixed: 0.64,
    moved: 0.18,
    rejected: 0.09,
    seenOtherwise: 0.7,
  },
  Dott: {
    perWeek: 5,
    medianHours: [9, 4.4],
    fixed: 0.58,
    moved: 0.2,
    rejected: 0.08,
    seenOtherwise: 0.6,
  },
  Lime: {
    perWeek: 6.5,
    medianHours: [7, 7.5],
    fixed: 0.5,
    moved: 0.22,
    rejected: 0.11,
    seenOtherwise: 0.5,
  },
  Bolt: {
    perWeek: 4,
    medianHours: [10, 13],
    fixed: 0.36,
    moved: 0.2,
    rejected: 0.2,
    seenOtherwise: 0.25,
  },
  Gira: {
    perWeek: 2.5,
    medianHours: [0, 0],
    fixed: 0,
    moved: 0.48,
    rejected: 0,
    seenOtherwise: 0,
  },
};

/** The districts of the Lisbon sample, weighted towards the centre. */
const DISTRICT_WEIGHTS: [string, number][] = [
  ["Baixa", 24],
  ["Chiado", 17],
  ["Cais do Sodré", 15],
  ["Alfama", 11],
  ["Avenidas Novas", 10],
  ["Arroios", 8],
  ["Parque das Nações", 6],
  ["Alvalade", 5],
  ["Campo de Ourique", 4],
];

/** Seeded, so the sample is the same reports on every load and in every test. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function buildSampleReports(now: number, weeks: number): ResponseReport[] {
  const rand = mulberry32(20261126);
  /** A duration around `median` hours, with the long tail real answers have. */
  const around = (median: number, spread: number) => {
    const z =
      Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
    return median * Math.exp(spread * z) * HOUR;
  };
  const pick = <T,>(weighted: [T, number][]): T => {
    const total = weighted.reduce((s, [, w]) => s + w, 0);
    let at = rand() * total;
    for (const [value, w] of weighted) {
      at -= w;
      if (at <= 0) return value;
    }
    return weighted[weighted.length - 1]![0];
  };

  const start = now - weeks * 7 * DAY;
  const drafts: Omit<ResponseReport, "id" | "caseNumber">[] = [];

  for (let w = 0; w < weeks; w++) {
    const progress = w / (weeks - 1);
    for (const [operator, p] of Object.entries(PROFILES)) {
      const count = Math.round(p.perWeek * (0.55 + rand() * 0.9));
      for (let i = 0; i < count; i++) {
        const reportedAt = start + (w + rand()) * 7 * DAY;
        if (reportedAt >= now) continue;
        const origin = pick<ReportOrigin>([
          ["officer", 55],
          ["citizen", 25],
          ["automatic", 20],
        ]);
        const district = pick(DISTRICT_WEIGHTS);
        const base = {
          operator,
          origin,
          district,
          reportedAt: new Date(reportedAt).toISOString(),
        };
        // About one in sixty never leaves: no contact on file that day.
        if (rand() < 1 / 60) {
          drafts.push(base);
          continue;
        }
        // A citizen report waits for a coordinator to pick its operator.
        const wait =
          origin === "citizen" ? (10 + rand() * 110) * 60_000 : (1 + rand() * 3) * 60_000;
        const sentAt = reportedAt + wait;
        const abandonAt = reportedAt + ABANDON_HOURS * HOUR;
        const median =
          p.medianHours[0] + (p.medianHours[1] - p.medianHours[0]) * progress;

        // An automatic report rests on GPS alone, and is the one an operator
        // most often answers with "it was parked legally".
        const rejectBias = origin === "automatic" ? 1.9 : origin === "citizen" ? 1.2 : 0.8;
        const rejected = Math.min(0.6, p.rejected * rejectBias);
        const roll = rand();
        let outcome: ResponseOutcome = "abandoned";
        let closedAt = abandonAt;
        let rejectReason: RejectReason | undefined;
        if (roll < p.fixed) {
          outcome = "fixed_on_site";
          closedAt = sentAt + around(median, 0.95);
        } else if (roll < p.fixed + p.moved) {
          outcome = "moved";
          closedAt = sentAt + around(operator === "Gira" ? 30 : median * 2.4, 1);
        } else if (roll < p.fixed + p.moved + rejected) {
          outcome = "rejected";
          closedAt = sentAt + around(Math.max(1, median * 0.6), 0.8);
          rejectReason = pick<RejectReason>(
            origin === "automatic"
              ? [["legal_parking", 78], ["wrong_vehicle", 8], ["other", 14]]
              : origin === "citizen"
                ? [["legal_parking", 38], ["wrong_vehicle", 42], ["other", 20]]
                : [["legal_parking", 52], ["wrong_vehicle", 22], ["other", 26]],
          );
        }
        // Anything that would have taken longer than 7 days was abandoned first.
        if (closedAt >= abandonAt) {
          outcome = "abandoned";
          closedAt = abandonAt;
          rejectReason = undefined;
        }
        const answered = outcome === "fixed_on_site" || outcome === "rejected";
        const seen = answered || rand() < p.seenOtherwise;
        const seenAt = seen
          ? answered
            ? sentAt + (closedAt - sentAt) * (0.1 + rand() * 0.6)
            : sentAt + Math.min(around(median * 0.7 || 1, 0.9), closedAt - sentAt - 60_000)
          : undefined;

        drafts.push({
          ...base,
          sentAt: new Date(sentAt).toISOString(),
          // Whatever has not happened yet, as of the demo's now, has not happened.
          seenAt: seenAt && seenAt < now ? new Date(seenAt).toISOString() : undefined,
          ...(closedAt < now
            ? { closedAt: new Date(closedAt).toISOString(), outcome, rejectReason }
            : {}),
        });
      }
    }
  }

  return drafts
    .sort((a, b) => Date.parse(a.reportedAt) - Date.parse(b.reportedAt))
    .map((r, i) => ({ ...r, id: `r-${1000 + i}`, caseNumber: `LIS-${1000 + i}` }));
}

/** A year of reported devices in the Lisbon sample scope, ending at the demo's now. */
export const SAMPLE_RESPONSE_REPORTS: ResponseReport[] = buildSampleReports(
  Date.parse(RESPONSE_NOW),
  52,
);

/* -------------------------------------------------------------------------- */
/*                                  Figures                                   */
/* -------------------------------------------------------------------------- */

/** The four endings the page draws, and "still open". */
export type OutcomeKey = "fixed_on_site" | "moved" | "rejected" | "abandoned" | "open";

export type ResponseFigures = {
  /** Reports whose e-mail went out in the period. Every share is out of these. */
  sent: number;
  /** Of `sent`, the ones that went to an operator who can open them in VIP. */
  reviewable: number;
  /** Of `reviewable`, seen by the operator before the report closed. */
  reviewed: number;
  /**
   * Of `sent`, the ones the deadline can be judged on: closed, or open for
   * longer than the deadline. A report sent an hour ago has neither met nor
   * missed a 24 h deadline, and is not counted either way yet.
   */
  due: number;
  /** Of `due`, closed within the deadline by something other than the 7 days running out. */
  inTime: number;
  /** Reports the median is taken over: closed, and not abandoned. */
  answered: number;
  /** Median time from sent to closed, in ms. Null when nothing was answered. */
  medianMs: number | null;
  outcomes: Record<OutcomeKey, number>;
  rejections: Record<RejectReason, number>;
};

export type FigureOptions = {
  /** The period, by when the report was sent: from inclusive, to exclusive. */
  from: number;
  to: number;
  /** The moment the figures are read at. */
  now: number;
  deadlineHours: number;
  /** Names of the operators who can open their reports in VIP. */
  connected: ReadonlySet<string>;
};

/**
 * Every figure on the page, for one set of reports.
 *
 * Stands in for the route of VIA-1879. Each rule below is this page's reading
 * of the plan where the plan is silent, and each is an open question in the
 * spec -- written as code so the backend has something exact to answer:
 *
 * - A report is in the period by when it was SENT, not filed or closed.
 * - A report whose e-mail never went out is not counted anywhere.
 * - A deleted report is not counted anywhere.
 * - Abandoned is not an answer: it is never "closed in time", even at 7 days,
 *   and it is left out of the median.
 * - Rejected is an answer, and counts as closed.
 * - A report still open inside its deadline is not judged yet.
 */
export function responseFigures(
  reports: readonly ResponseReport[],
  { from, to, now, deadlineHours, connected }: FigureOptions,
): ResponseFigures {
  const deadline = deadlineHours * HOUR;
  const outcomes: Record<OutcomeKey, number> = {
    fixed_on_site: 0,
    moved: 0,
    rejected: 0,
    abandoned: 0,
    open: 0,
  };
  const rejections: Record<RejectReason, number> = {
    legal_parking: 0,
    wrong_vehicle: 0,
    other: 0,
  };
  const times: number[] = [];
  let sent = 0;
  let reviewable = 0;
  let reviewed = 0;
  let due = 0;
  let inTime = 0;

  for (const r of reports) {
    if (!r.sentAt || r.outcome === "deleted") continue;
    const sentAt = Date.parse(r.sentAt);
    if (sentAt < from || sentAt >= to) continue;
    sent++;

    const closedAt = r.closedAt ? Date.parse(r.closedAt) : null;
    if (connected.has(r.operator)) {
      reviewable++;
      if (r.seenAt && (closedAt === null || Date.parse(r.seenAt) <= closedAt)) {
        reviewed++;
      }
    }

    if (closedAt === null || !r.outcome) {
      outcomes.open++;
      if (now - sentAt > deadline) due++;
      continue;
    }
    outcomes[r.outcome]++;
    due++;
    if (r.outcome === "abandoned") continue;
    const took = closedAt - sentAt;
    times.push(took);
    if (took <= deadline) inTime++;
    if (r.outcome === "rejected") rejections[r.rejectReason ?? "other"]++;
  }

  times.sort((a, b) => a - b);
  const mid = times.length >> 1;
  const medianMs =
    times.length === 0
      ? null
      : times.length % 2
        ? times[mid]!
        : (times[mid - 1]! + times[mid]!) / 2;

  return {
    sent,
    reviewable,
    reviewed,
    due,
    inTime,
    answered: times.length,
    medianMs,
    outcomes,
    rejections,
  };
}

/** A share, or null when there is nothing to take it of. */
const share = (part: number, whole: number) => (whole > 0 ? part / whole : null);

/** Monday 00:00 of the week `t` falls in. UTC here; the scope's clock in production. */
function weekStart(t: number) {
  const d = new Date(t);
  const day = (d.getUTCDay() + 6) % 7;
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day);
}

export type WeekPoint = {
  start: number;
  /** 0 to 1, or null in a week with nothing to judge. */
  share: number | null;
  inTime: number;
  due: number;
};

/** The share closed in time, one point per week of the period. */
export function weeklyShares(
  reports: readonly ResponseReport[],
  options: FigureOptions,
): WeekPoint[] {
  const points: WeekPoint[] = [];
  for (let start = weekStart(options.from); start < options.to; start += 7 * DAY) {
    const f = responseFigures(reports, {
      ...options,
      from: Math.max(start, options.from),
      to: Math.min(start + 7 * DAY, options.to),
    });
    points.push({ start, share: share(f.inTime, f.due), inTime: f.inTime, due: f.due });
  }
  return points;
}

/* -------------------------------------------------------------------------- */
/*                                  Wording                                   */
/* -------------------------------------------------------------------------- */

const count = new Intl.NumberFormat("en-GB");
const dayFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** "78 %", with the space that keeps the sign on the number's line. */
const percent = (value: number) => `${Math.round(value * 100)} %`;

/** "45 min", "3 h 10 min", "2 d 4 h". Two units at most: a median is not a stopwatch. */
export function formatDuration(ms: number): string {
  const minutes = Math.round(ms / 60_000);
  if (minutes < 60) return `${Math.max(1, minutes)} min`;
  if (minutes < 48 * 60) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m ? `${h} h ${m} min` : `${h} h`;
  }
  const hours = Math.round(minutes / 60);
  const d = Math.floor(hours / 24);
  const h = hours % 24;
  return h ? `${d} d ${h} h` : `${d} d`;
}

/**
 * "24 h", "7 days". Whole days are said as days from three of them. The space
 * does not break, so a wrapped label never leaves the unit on its own line.
 */
export function formatDeadline(hours: number): string {
  if (hours >= 72 && hours % 24 === 0) return `${hours / 24}\u00a0days`;
  return `${hours}\u00a0h`;
}

const OUTCOMES: { key: OutcomeKey; label: string; short: string; className: string }[] = [
  {
    key: "fixed_on_site",
    label: "Fixed by the operator",
    short: "fixed by the operator",
    className: "bg-success",
  },
  {
    key: "moved",
    label: "Vehicle moved",
    short: "vehicle moved",
    // The lighter step of the same green: it ended well, without an answer.
    className: "bg-success/45",
  },
  {
    key: "rejected",
    label: "Rejected",
    short: "rejected",
    className: "bg-warning",
  },
  {
    key: "abandoned",
    label: "Abandoned after 7 days",
    short: "abandoned after 7 days",
    className: "bg-muted-foreground",
  },
  {
    key: "open",
    label: "Still open",
    short: "still open",
    // Not an outcome: the empty track, so it reads as "not yet".
    className: "bg-muted ring-border ring-1 ring-inset",
  },
];

const REJECT_LABELS: Record<RejectReason, string> = {
  legal_parking: "Legal parking",
  wrong_vehicle: "Wrong vehicle",
  other: "Other",
};

const ORIGIN_LABELS: Record<ReportOrigin, string> = {
  officer: "Officer",
  citizen: "Citizen",
  automatic: "Automatic",
};

const PERIODS: Record<string, string> = {
  "30": "Last 30 days",
  "90": "Last 3 months",
  "180": "Last 6 months",
};

/** How a period is said in a sentence, and what it is compared with. */
const PERIOD_PHRASES: Record<string, { during: string; before: string }> = {
  "30": { during: "In the last 30 days", before: "the 30 days before" },
  "90": { during: "In the last 3 months", before: "the 3 months before" },
  "180": { during: "In the last 6 months", before: "the 6 months before" },
};

/**
 * 44px wherever a finger is the pointer: always below `lg`, and again above
 * it on a touch screen. The house ladder (36px) is for a mouse.
 */
const TOUCH_H = "h-11 lg:h-9 lg:pointer-coarse:h-11";

/** Two tiles share a phone's width, so each gives up a little padding there. */
const TILE = "max-sm:p-3";

/* -------------------------------------------------------------------------- */
/*                                 Small parts                                */
/* -------------------------------------------------------------------------- */

/** The operator's mark, beside its name. Nothing for one without a shipped look. */
function OperatorMark({ operator }: { operator: string }) {
  const style = operatorStyle(operator);
  if (!style) return null;
  return (
    <CategoryBadge
      color={badgeColor(style)}
      logo={style.logo}
      logoKind={style.logoKind}
      size={20}
    />
  );
}

function outcomeSentence(outcomes: Record<OutcomeKey, number>) {
  return OUTCOMES.filter((o) => outcomes[o.key] > 0)
    .map((o) => `${count.format(outcomes[o.key])} ${o.short}`)
    .join(", ");
}

/**
 * How a set of reports ended, as one bar split into its parts.
 *
 * A figure, not a chart: no axis, because the whole is the reports sent and
 * each part is its share of them. The 2px gaps do the separating. Decorative
 * on its own -- the caller says the counts in words beside it or on hover.
 */
function OutcomeBar({
  outcomes,
  className,
}: {
  outcomes: Record<OutcomeKey, number>;
  className?: string;
}) {
  const total = OUTCOMES.reduce((s, o) => s + outcomes[o.key], 0);
  return (
    <span
      aria-hidden
      data-slot="outcome-bar"
      className={cn("flex h-2.5 w-full gap-0.5", className)}
    >
      {total === 0 ? (
        <span className="bg-muted h-full w-full rounded-full" />
      ) : (
        OUTCOMES.filter((o) => outcomes[o.key] > 0).map((o) => (
          <span
            key={o.key}
            className={cn("h-full min-w-1 rounded-xs first:rounded-l-full last:rounded-r-full", o.className)}
            style={{ flexGrow: outcomes[o.key], flexBasis: 0 }}
          />
        ))
      )}
    </span>
  );
}

/** The key to the outcome bar. With `outcomes`, each entry carries its count. */
function OutcomeLegend({
  outcomes,
  className,
}: {
  outcomes?: Record<OutcomeKey, number>;
  className?: string;
}) {
  const shown = outcomes ? OUTCOMES.filter((o) => outcomes[o.key] > 0) : OUTCOMES;
  return (
    <ul
      data-slot="outcome-legend"
      className={cn("text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs", className)}
    >
      {shown.map((o) => (
        <li key={o.key} className="flex items-center gap-1.5">
          <span aria-hidden className={cn("size-2 shrink-0 rounded-xs", o.className)} />
          {outcomes ? (
            <>
              <span className="text-foreground font-medium tabular-nums">
                {count.format(outcomes[o.key])}
              </span>{" "}
              {o.short}
            </>
          ) : (
            o.label
          )}
        </li>
      ))}
    </ul>
  );
}

/**
 * A share against the target: the fill is the share, the tick is the bar to
 * clear. Green at or over it, amber under. The words beside it say which, so
 * the colour is never the only signal.
 */
function TargetMeter({
  value,
  target,
  className,
}: {
  value: number;
  /** Left out, the meter is a plain share with no bar to clear. */
  target?: number;
  className?: string;
}) {
  const met = target === undefined ? null : value >= target;
  return (
    <span
      aria-hidden
      data-slot="target-meter"
      className={cn("bg-muted relative block h-1.5 w-full rounded-full", className)}
    >
      <span
        className={cn(
          "absolute inset-y-0 left-0 rounded-full",
          met === null ? "bg-primary" : met ? "bg-success" : "bg-warning",
        )}
        style={{ width: `${Math.min(100, value * 100)}%` }}
      />
      {target !== undefined ? (
        <span
          className="bg-foreground absolute -inset-y-0.5 w-0.5 rounded-full"
          style={{ left: `calc(${target * 100}% - 1px)` }}
        />
      ) : null}
    </span>
  );
}

/** "On target", "3 points over target", "19 points under target". */
function targetWords(value: number, target: number, name = "target") {
  const gap = Math.round(value * 100) - Math.round(target * 100);
  if (gap === 0) return `On ${name}`;
  const points = `${Math.abs(gap)} point${Math.abs(gap) === 1 ? "" : "s"}`;
  return gap > 0 ? `${points} over ${name}` : `${points} under ${name}`;
}

/**
 * One operator's weeks as a small line, with the target as a hairline.
 *
 * Small multiples in place of five coloured lines on one chart: a row is read
 * against its own line, so nothing depends on telling five hues apart.
 * Decorative: the large chart below draws the same weeks with a tooltip.
 */
function Sparkline({
  points,
  target,
  className,
}: {
  points: WeekPoint[];
  target?: number;
  className?: string;
}) {
  const w = 96;
  const h = 28;
  const pad = 3;
  const x = (i: number) =>
    points.length < 2 ? w / 2 : pad + (i * (w - pad * 2)) / (points.length - 1);
  const y = (v: number) => pad + (1 - v) * (h - pad * 2);
  // A week with nothing to judge breaks the line; it is not a week at 0 %.
  const runs: string[][] = [[]];
  points.forEach((p, i) => {
    if (p.share === null) {
      if (runs[runs.length - 1]!.length) runs.push([]);
    } else runs[runs.length - 1]!.push(`${x(i).toFixed(1)},${y(p.share).toFixed(1)}`);
  });
  let last = -1;
  points.forEach((p, i) => {
    if (p.share !== null) last = i;
  });
  return (
    <svg
      aria-hidden
      data-slot="sparkline"
      viewBox={`0 0 ${w} ${h}`}
      className={cn("h-7 w-24 shrink-0 overflow-visible", className)}
    >
      {target !== undefined ? (
        <line x1={0} x2={w} y1={y(target)} y2={y(target)} stroke="var(--border)" strokeWidth={1} />
      ) : null}
      {runs
        .filter((run) => run.length > 0)
        .map((run) =>
          run.length === 1 ? (
            <circle
              key={run[0]}
              cx={Number(run[0]!.split(",")[0])}
              cy={Number(run[0]!.split(",")[1])}
              r={1.5}
              fill="var(--chart-2)"
            />
          ) : (
            <polyline
              key={run[0]}
              points={run.join(" ")}
              fill="none"
              stroke="var(--chart-2)"
              strokeWidth={1.5}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ),
        )}
      {last >= 0 ? (
        <circle
          cx={x(last)}
          cy={y(points[last]!.share!)}
          r={2.5}
          fill="var(--chart-2)"
          stroke="var(--card)"
          strokeWidth={1.5}
        />
      ) : null}
    </svg>
  );
}

/** A titled card: the edge every block below the tiles sits in. */
function Block({
  title,
  description,
  action,
  children,
  className,
  ...props
}: Omit<React.ComponentProps<"section">, "title"> & {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section
      className={cn("bg-card min-w-0 rounded-xl border", className)}
      {...props}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b px-4 py-3">
        <div className="min-w-0 space-y-0.5">
          <h3 className="text-sm font-medium">{title}</h3>
          {description ? (
            <p className="text-muted-foreground text-xs text-pretty">{description}</p>
          ) : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*                                By operator                                 */
/* -------------------------------------------------------------------------- */

type OperatorRow = {
  /** Null for the "All operators" row. */
  operator: string | null;
  connected: boolean;
  figures: ResponseFigures;
  weeks: WeekPoint[];
};

type SortKey = "sent" | "reviewed" | "inTime" | "median";

/** What a column sorts by. Null sorts last whichever way the column runs. */
function sortValue(row: OperatorRow, key: SortKey): number | null {
  const f = row.figures;
  if (key === "sent") return f.sent;
  if (key === "reviewed") return row.connected ? share(f.reviewed, f.reviewable) : null;
  if (key === "inTime") return share(f.inTime, f.due);
  return f.medianMs;
}

/** Faster is better for a time; more is better for everything else. */
const FIRST_DIRECTION: Record<SortKey, SortDirection> = {
  sent: "desc",
  reviewed: "desc",
  inTime: "desc",
  median: "asc",
};

function ReviewedCell({ row }: { row: OperatorRow }) {
  const f = row.figures;
  if (!row.connected) {
    // The total has no one to be "not connected": it simply has no measure.
    return row.operator === null ? (
      <span className="text-muted-foreground">Not measured</span>
    ) : (
      <StatusBadge tone="neutral">Not connected</StatusBadge>
    );
  }
  const value = share(f.reviewed, f.reviewable);
  if (value === null) return <span className="text-muted-foreground">No reports</span>;
  return (
    <span className="tabular-nums">
      {percent(value)}
      <span className="text-muted-foreground block text-xs">
        {count.format(f.reviewed)} of {count.format(f.reviewable)}
      </span>
    </span>
  );
}

function InTimeCell({
  row,
  target,
}: {
  row: OperatorRow;
  target?: number;
}) {
  const f = row.figures;
  const value = share(f.inTime, f.due);
  if (value === null) return <span className="text-muted-foreground">Nothing due yet</span>;
  return (
    <span className="grid gap-1 tabular-nums">
      <span className="flex items-baseline justify-between gap-2">
        <span>{percent(value)}</span>
        <span className="text-muted-foreground text-xs">
          {count.format(f.inTime)} of {count.format(f.due)}
        </span>
      </span>
      <TargetMeter value={value} target={target} />
      {target !== undefined ? (
        <span className="text-muted-foreground text-xs">{targetWords(value, target)}</span>
      ) : null}
    </span>
  );
}

function OperatorName({ row }: { row: OperatorRow }) {
  return (
    <span className="flex min-w-0 items-center gap-2 font-medium">
      {row.operator ? <OperatorMark operator={row.operator} /> : null}
      <span className="truncate">{row.operator ?? "All operators"}</span>
    </span>
  );
}

/** The table, from 1024px. */
function OperatorTable({
  rows,
  all,
  deadlineLabel,
  target,
  sort,
  onSort,
  onOpenControl,
}: {
  rows: OperatorRow[];
  all: OperatorRow;
  deadlineLabel: string;
  target?: number;
  sort: { id: SortKey; dir: SortDirection };
  onSort: (key: SortKey) => void;
  onOpenControl?: (filter?: { operator?: string }) => void;
}) {
  const head = (key: SortKey) => ({
    direction: sort.id === key ? sort.dir : undefined,
    onSort: () => onSort(key),
  });
  // The header buttons are text-sized; on a touch screen they grow to 44px.
  const sortable = "[&_button]:pointer-coarse:min-h-11";
  return (
    <Table inset className="hidden lg:table">
      <caption className="sr-only">
        Response to reported devices, by operator, with every operator together first.
      </caption>
      <TableHeader>
        <TableRow className="bg-muted/50 hover:bg-muted/50">
          <TableHead>Operator</TableHead>
          <SortableTableHead {...head("sent")} className={cn("w-20", sortable)}>
            Sent
          </SortableTableHead>
          <SortableTableHead {...head("reviewed")} className={cn("w-32", sortable)}>
            Reviewed
          </SortableTableHead>
          <SortableTableHead {...head("inTime")} className={cn("w-44", sortable)}>
            Closed within {deadlineLabel}
          </SortableTableHead>
          <SortableTableHead {...head("median")} className={cn("w-36", sortable)}>
            Median time
          </SortableTableHead>
          <TableHead className="w-52">How they ended</TableHead>
          <TableHead className="w-28">Week by week</TableHead>
          {onOpenControl ? <TableHead className="w-12" /> : null}
        </TableRow>
      </TableHeader>
      <TableBody>
        {[all, ...rows].map((row) => {
          const f = row.figures;
          const name = row.operator ?? "All operators";
          return (
            <TableRow
              key={name}
              data-slot="operator-row"
              className={cn(row.operator === null && "bg-muted/30 hover:bg-muted/30")}
            >
              <TableCell className="max-w-40 py-3 align-top">
                <OperatorName row={row} />
              </TableCell>
              <TableCell className="py-3 align-top tabular-nums">
                {count.format(f.sent)}
              </TableCell>
              <TableCell className="py-3 align-top">
                <ReviewedCell row={row} />
              </TableCell>
              <TableCell className="py-3 align-top">
                <InTimeCell row={row} target={target} />
              </TableCell>
              <TableCell className="py-3 align-top tabular-nums">
                {f.medianMs === null ? (
                  <span className="text-muted-foreground">No answers</span>
                ) : (
                  <>
                    {formatDuration(f.medianMs)}
                    <span className="text-muted-foreground block text-xs">
                      over {count.format(f.answered)}
                    </span>
                  </>
                )}
              </TableCell>
              <TableCell className="py-1 align-top">
                {/* The counts are one hover or one Tab away; the bar alone
                    would leave amber on white to be read by eye. */}
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <button
                        type="button"
                        aria-label={`How ${name === "All operators" ? "all" : `${name}'s`} reports ended: ${outcomeSentence(f.outcomes) || "none sent"}`}
                        className="focus-visible:ring-ring flex h-10 w-full scroll-m-1 items-center rounded focus-visible:ring-2 focus-visible:outline-none pointer-coarse:h-11"
                      >
                        <OutcomeBar outcomes={f.outcomes} />
                      </button>
                    }
                  />
                  <TooltipContent className="block max-w-56">
                    <ul className="grid gap-0.5">
                      {OUTCOMES.filter((o) => f.outcomes[o.key] > 0).map((o) => (
                        <li key={o.key} className="flex justify-between gap-4 tabular-nums">
                          <span>{o.label}</span>
                          <span>{count.format(f.outcomes[o.key])}</span>
                        </li>
                      ))}
                    </ul>
                  </TooltipContent>
                </Tooltip>
              </TableCell>
              <TableCell className="py-3 align-top">
                <Sparkline points={row.weeks} target={target} />
              </TableCell>
              {onOpenControl ? (
                <TableCell className="py-1.5 align-top">
                  {row.operator ? (
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Open ${row.operator}'s reported devices in Control`}
                            onClick={() => onOpenControl({ operator: row.operator! })}
                            className="scroll-m-1 pointer-coarse:size-11"
                          >
                            <ArrowUpRight />
                          </Button>
                        }
                      />
                      <TooltipContent>Open in Control</TooltipContent>
                    </Tooltip>
                  ) : null}
                </TableCell>
              ) : null}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

/** The same rows as cards, below 1024px. */
function OperatorCards({
  rows,
  all,
  deadlineLabel,
  target,
  onOpenControl,
}: {
  rows: OperatorRow[];
  all: OperatorRow;
  deadlineLabel: string;
  target?: number;
  onOpenControl?: (filter?: { operator?: string }) => void;
}) {
  return (
    <ul className="grid gap-3 p-3 md:grid-cols-2 lg:hidden">
      {[all, ...rows].map((row) => {
        const f = row.figures;
        const name = row.operator ?? "All operators";
        return (
          <li
            key={name}
            data-slot="operator-card"
            className={cn(
              "grid content-start gap-3 rounded-lg border p-3",
              row.operator === null && "bg-muted/30 md:col-span-2",
            )}
          >
            <div className="flex min-h-11 items-center justify-between gap-2">
              <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                <OperatorName row={row} />
                {row.operator && !row.connected ? (
                  <StatusBadge tone="neutral">Not connected</StatusBadge>
                ) : null}
              </span>
              {row.operator && onOpenControl ? (
                <Button
                  variant="outline"
                  className="h-11 shrink-0"
                  onClick={() => onOpenControl({ operator: row.operator! })}
                >
                  Control
                  <ArrowUpRight data-icon="inline-end" />
                </Button>
              ) : null}
            </div>

            <div>
              <p className="text-muted-foreground mb-1 text-xs">
                Closed within {deadlineLabel}
              </p>
              <div className="text-sm">
                <InTimeCell row={row} target={target} />
              </div>
            </div>

            <dl className="grid grid-cols-3 gap-2 text-sm">
              <div>
                <dt className="text-muted-foreground text-xs">Sent</dt>
                <dd className="tabular-nums">{count.format(f.sent)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs">Reviewed</dt>
                <dd className="tabular-nums">
                  {!row.connected
                    ? "Not measured"
                    : share(f.reviewed, f.reviewable) === null
                      ? "No reports"
                      : percent(share(f.reviewed, f.reviewable)!)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs">Median time</dt>
                <dd className="tabular-nums">
                  {f.medianMs === null ? "No answers" : formatDuration(f.medianMs)}
                </dd>
              </div>
            </dl>

            <div className="grid gap-2">
              <p className="sr-only">How they ended</p>
              <OutcomeBar outcomes={f.outcomes} />
              <OutcomeLegend outcomes={f.outcomes} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Week by week                                */
/* -------------------------------------------------------------------------- */

type TrendRow = {
  week: string;
  selected: number | null;
  all: number | null;
  selectedCount: string;
  allCount: string;
};

function TrendTooltip({
  active,
  payload,
  names,
}: {
  active?: boolean;
  payload?: { payload?: TrendRow }[];
  names: { selected: string; all?: string };
}) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  const lines: [string, number | null, string, string][] = [
    [names.selected, row.selected, row.selectedCount, "bg-chart-2"],
  ];
  if (names.all) lines.push([names.all, row.all, row.allCount, "bg-muted-foreground"]);
  return (
    <div className="bg-background grid min-w-40 gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs shadow-xl">
      <p className="font-medium">Week of {row.week}</p>
      {lines.map(([name, value, counts, dot]) => (
        <p key={name} className="flex items-center gap-2">
          <span aria-hidden className={cn("size-2 shrink-0 rounded-xs", dot)} />
          <span className="text-muted-foreground flex-1">{name}</span>
          <span className="font-medium tabular-nums">
            {value === null ? "Nothing due" : `${value} % · ${counts}`}
          </span>
        </p>
      ))}
    </div>
  );
}

function TrendChart({
  selected,
  all,
  names,
  target,
}: {
  selected: WeekPoint[];
  /** Drawn behind as the reference, when one operator is picked. */
  all?: WeekPoint[];
  names: { selected: string; all?: string };
  target?: number;
}) {
  const toPercent = (p?: WeekPoint) =>
    !p || p.share === null ? null : Math.round(p.share * 100);
  const data: TrendRow[] = selected.map((p, i) => ({
    week: dayFormat.format(p.start),
    selected: toPercent(p),
    all: toPercent(all?.[i]),
    selectedCount: `${p.inTime} of ${p.due}`,
    allCount: all?.[i] ? `${all[i]!.inTime} of ${all[i]!.due}` : "",
  }));
  return (
    <ChartContainer
      config={{
        selected: { label: names.selected, color: "var(--chart-2)" },
        all: { label: names.all ?? "All operators", color: "var(--muted-foreground)" },
      }}
      className="aspect-auto h-56 w-full"
    >
      <LineChart data={data} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="week"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          minTickGap={24}
        />
        <YAxis
          width={40}
          domain={[0, 100]}
          ticks={[0, 25, 50, 75, 100]}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v: number) => `${v}%`}
        />
        <ChartTooltip
          cursor={{ stroke: "var(--border)" }}
          content={<TrendTooltip names={names} />}
        />
        {target !== undefined ? (
          <ReferenceLine
            y={Math.round(target * 100)}
            stroke="var(--foreground)"
            strokeOpacity={0.55}
            strokeDasharray="4 4"
            ifOverflow="extendDomain"
          />
        ) : null}
        {all ? (
          <Line
            dataKey="all"
            type="linear"
            stroke="var(--color-all)"
            strokeWidth={1.5}
            dot={false}
            connectNulls
            isAnimationActive={false}
          />
        ) : null}
        <Line
          dataKey="selected"
          type="linear"
          stroke="var(--color-selected)"
          strokeWidth={2}
          dot={{ r: 3, fill: "var(--color-selected)", stroke: "var(--card)", strokeWidth: 1.5 }}
          activeDot={{ r: 4 }}
          connectNulls
          isAnimationActive={false}
        />
      </LineChart>
    </ChartContainer>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Deadline, by hand                             */
/* -------------------------------------------------------------------------- */

/** Any deadline from 1 hour to 7 days, for a city whose own is not a shortcut. */
function DeadlineDialog({
  open,
  initialHours,
  onOpenChange,
  onApply,
}: {
  open: boolean;
  initialHours: number;
  onOpenChange: (open: boolean) => void;
  onApply: (hours: number) => void;
}) {
  const inDays = initialHours >= 48 && initialHours % 24 === 0;
  const [value, setValue] = React.useState(String(inDays ? initialHours / 24 : initialHours));
  const [unit, setUnit] = React.useState<"hours" | "days">(inDays ? "days" : "hours");
  const number = Number(value);
  const hours = unit === "days" ? number * 24 : number;
  const valid = Number.isInteger(number) && hours >= 1 && hours <= ABANDON_HOURS;
  const id = React.useId();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) onApply(hours);
          }}
        >
          <DialogHeader>
            <DialogTitle>Closed within</DialogTitle>
            <DialogDescription>
              Any deadline from 1 hour to 7 days. Every number on the page is
              counted again against it.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-1.5">
            <div className="flex gap-2">
              <Input
                id={id}
                type="number"
                inputMode="numeric"
                min={1}
                max={unit === "days" ? 7 : ABANDON_HOURS}
                step={1}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                aria-label="Deadline"
                aria-invalid={!valid}
                aria-describedby={`${id}-hint`}
                className="h-11 w-24 lg:h-9 lg:pointer-coarse:h-11"
              />
              <NativeSelect
                value={unit}
                onChange={(e) => setUnit(e.target.value as "hours" | "days")}
                aria-label="Unit"
                // The height is the select's own; the class lands on its wrapper.
                className="[&_select]:h-11 lg:[&_select]:h-9 lg:pointer-coarse:[&_select]:h-11"
              >
                <NativeSelectOption value="hours">hours</NativeSelectOption>
                <NativeSelectOption value="days">days</NativeSelectOption>
              </NativeSelect>
            </div>
            <p
              id={`${id}-hint`}
              className={cn("text-xs", valid ? "text-muted-foreground" : "text-destructive-ink")}
            >
              {valid
                ? "A report is abandoned after 7 days, so there is nothing to count past that."
                : "Enter a whole number between 1 hour and 7 days."}
            </p>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className={TOUCH_H}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" className={TOUCH_H} disabled={!valid}>
              Apply
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------------------------------------------------- */
/*                            How this is counted                             */
/* -------------------------------------------------------------------------- */

/**
 * The definitions, one press away.
 *
 * A city takes these numbers into a meeting with an operator, and the first
 * thing the operator asks is what counts. The answer has to be on the page
 * that makes the claim, in the words the export carries too.
 */
function CountingDialog({
  open,
  onOpenChange,
  deadlineLabel,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deadlineLabel: string;
}) {
  const rules: [string, string][] = [
    [
      "Sent",
      "Reported devices whose e-mail went out to the operator in the period. One that was never sent, or that the city deleted, is not counted.",
    ],
    [
      "Reviewed",
      "The operator opened the report in VIP, or marked it as seen, before it closed. Loading the page does not count, and neither does a city user opening it. E-mail opens are not tracked.",
    ],
    [
      `Closed within ${deadlineLabel}`,
      "The report closed inside the deadline: fixed by the operator, vehicle moved, or rejected. Abandoned after 7 days is not an answer and never counts. A report still open inside its deadline is not judged yet.",
    ],
    [
      "Median time",
      "From the moment the operator was sent the report to the moment it closed. Half the answered reports were faster, half slower. Abandoned reports are left out.",
    ],
    [
      "Not connected",
      "The operator has no space in VIP for this city yet, so nobody there can open a report. Reviewed is not measured for them, and they are left out of the Reviewed total.",
    ],
  ];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>How this is counted</DialogTitle>
          <DialogDescription>
            Every clock starts when the operator is sent the report, not when
            the vehicle was first seen.
          </DialogDescription>
        </DialogHeader>
        <dl className="grid gap-3 text-sm">
          {rules.map(([term, rule]) => (
            <div key={term} className="grid gap-0.5">
              <dt className="font-medium">{term}</dt>
              <dd className="text-muted-foreground text-pretty">{rule}</dd>
            </div>
          ))}
        </dl>
        <DialogFooter>
          <Button className={TOUCH_H} onClick={() => onOpenChange(false)}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  Loading                                   */
/* -------------------------------------------------------------------------- */

function LoadingBody() {
  return (
    <div data-slot="response-loading" className="space-y-4" aria-busy>
      <span className="sr-only">Loading response times</span>
      <Skeleton className="h-10 w-full max-w-2xl" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="bg-card space-y-3 rounded-lg border p-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-7 w-20" />
            <Skeleton className="h-3 w-28" />
          </div>
        ))}
      </div>
      <div className="bg-card rounded-xl border">
        <div className="border-b px-4 py-3">
          <Skeleton className="h-4 w-28" />
        </div>
        <div className="divide-y">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-4 px-4 py-4">
              <Skeleton className="size-5 rounded-full" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="ml-auto h-2.5 w-1/3" />
            </div>
          ))}
        </div>
      </div>
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 Workspace                                  */
/* -------------------------------------------------------------------------- */

export function OperatorResponseTimesWorkspace({
  className,
  reports = SAMPLE_RESPONSE_REPORTS,
  operators = SAMPLE_RESPONSE_OPERATORS,
  target = DEFAULT_RESPONSE_TARGET,
  now: nowIso = RESPONSE_NOW,
  status = "ready",
  scope = "Lisbon",
  navSlot,
  onRetry,
  onExport,
  onOpenControl,
}: {
  className?: string;
  /** Every reported device of the scope. The page counts the ones in the period. */
  reports?: ResponseReport[];
  /** The scope's operators, and whether each one is in VIP. */
  operators?: ResponseOperator[];
  /** The city's own bar. Set by Vianova; the page states it and does not edit it. */
  target?: ResponseTarget;
  /** The moment the figures are read at. Fixed in the demo so nothing drifts. */
  now?: string;
  status?: "ready" | "loading" | "error";
  /** Names the city in the page's sentences and in the export's file name. */
  scope?: string;
  /** The host shell's own control, first in the band. */
  navSlot?: React.ReactNode;
  onRetry?: () => void;
  /**
   * Asks for the PDF of what is on screen. The page and the PDF read the same
   * figures, so the host needs only the two choices that make them.
   */
  onExport?: (view: { from: string; to: string; deadlineHours: number }) => void;
  /**
   * Opens Control, on one operator's reported devices when a row asks. Left
   * out, the page still reads; it just cannot take you to the reports.
   */
  onOpenControl?: (filter?: { operator?: string }) => void;
}) {
  const now = Date.parse(nowIso);
  const [period, setPeriod] = React.useState("90");
  const [deadline, setDeadline] = React.useState(target.deadlineHours);
  const [customOpen, setCustomOpen] = React.useState(false);
  const [customCount, setCustomCount] = React.useState(0);
  const [counting, setCounting] = React.useState(false);
  const [sort, setSort] = React.useState<{ id: SortKey; dir: SortDirection }>({
    id: "inTime",
    dir: "desc",
  });
  const [trendOperator, setTrendOperator] = React.useState("all");
  const [rejectBy, setRejectBy] = React.useState<"operator" | "origin">("operator");
  const [exporting, setExporting] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);

  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const periodId = React.useId();
  const deadlineId = React.useId();

  const days = Number(period);
  const from = now - days * DAY;
  const onTarget = deadline === target.deadlineHours;
  const targetShare = onTarget ? target.share : undefined;
  const deadlineLabel = formatDeadline(deadline);
  const phrase = PERIOD_PHRASES[period]!;

  const connected = React.useMemo(
    () => new Set(operators.filter((o) => o.connected).map((o) => o.name)),
    [operators],
  );

  const view = React.useMemo(() => {
    const options: FigureOptions = { from, to: now, now, deadlineHours: deadline, connected };
    const all = responseFigures(reports, options);
    const previous = responseFigures(reports, { ...options, from: from - days * DAY, to: from });
    const byOperator = new Map<string, ResponseReport[]>();
    for (const o of operators) byOperator.set(o.name, []);
    for (const r of reports) byOperator.get(r.operator)?.push(r);

    const rows: OperatorRow[] = operators
      .map((o) => {
        const own = byOperator.get(o.name) ?? [];
        return {
          operator: o.name,
          connected: o.connected,
          figures: responseFigures(own, options),
          weeks: weeklyShares(own, options),
        };
      })
      // An operator sent nothing in the period has nothing to be compared on.
      .filter((row) => row.figures.sent > 0);

    const allRow: OperatorRow = {
      operator: null,
      connected: connected.size > 0,
      figures: all,
      weeks: weeklyShares(reports, options),
    };

    const unsent = reports.filter((r) => {
      const at = Date.parse(r.reportedAt);
      return !r.sentAt && at >= from && at < now;
    }).length;

    const origins = (Object.keys(ORIGIN_LABELS) as ReportOrigin[]).map((origin) => ({
      origin,
      figures: responseFigures(
        reports.filter((r) => r.origin === origin),
        options,
      ),
    }));

    const districts = new Map<string, number>();
    let placed = 0;
    for (const r of reports) {
      if (!r.sentAt || r.outcome === "deleted" || !r.district) continue;
      const at = Date.parse(r.sentAt);
      if (at < from || at >= now) continue;
      districts.set(r.district, (districts.get(r.district) ?? 0) + 1);
      placed++;
    }

    return { all, previous, rows, allRow, unsent, origins, districts, placed };
  }, [reports, operators, connected, from, now, deadline, days]);

  const sortedRows = React.useMemo(() => {
    const sign = sort.dir === "asc" ? 1 : -1;
    return [...view.rows].sort((a, b) => {
      const av = sortValue(a, sort.id);
      const bv = sortValue(b, sort.id);
      if (av === null && bv === null) return a.operator!.localeCompare(b.operator!);
      if (av === null) return 1;
      if (bv === null) return -1;
      return (av - bv) * sign || a.operator!.localeCompare(b.operator!);
    });
  }, [view.rows, sort]);

  // An operator picked for the chart may have nothing in a shorter period.
  const trendRow =
    trendOperator === "all"
      ? null
      : (view.rows.find((r) => r.operator === trendOperator) ?? null);

  const unconnected = operators.filter(
    (o) => !o.connected && view.rows.some((r) => r.operator === o.name),
  );
  const noneConnected = operators.length > 0 && connected.size === 0;

  const deadlineItems = React.useMemo(() => {
    const hours = new Set<number>([...DEADLINE_SHORTCUTS, target.deadlineHours, deadline]);
    const items: Record<string, string> = {};
    for (const h of [...hours].sort((a, b) => a - b)) {
      items[String(h)] =
        h === target.deadlineHours ? `${formatDeadline(h)} · city target` : formatDeadline(h);
    }
    items.custom = "Custom…";
    return items;
  }, [target.deadlineHours, deadline]);

  const trendItems = React.useMemo(() => {
    const items: Record<string, string> = { all: "All operators" };
    for (const row of view.rows) items[row.operator!] = row.operator!;
    return items;
  }, [view.rows]);

  const exportPdf = () => {
    const range = {
      from: new Date(from).toISOString(),
      to: new Date(now).toISOString(),
      deadlineHours: deadline,
    };
    setNotice(null);
    setExporting(true);
    // The servers build the file; the page waits and says so.
    timer.current = setTimeout(() => {
      setExporting(false);
      setNotice(
        `PDF ready · Operator-response-times_${scope.replace(/\s+/g, "-")}_${range.from.slice(0, 10)}_${range.to.slice(0, 10)}.pdf`,
      );
      onExport?.(range);
    }, 900);
  };

  const a = view.all;
  const p = view.previous;
  const inTime = share(a.inTime, a.due);
  const reviewed = share(a.reviewed, a.reviewable);
  const hasData = a.sent > 0;
  const everSent = reports.some((r) => r.sentAt);

  /** "+4 pts" against the period before, or nothing when there is no before. */
  const pointsDelta = (cur: number | null, prev: number | null) => {
    if (cur === null || prev === null) return undefined;
    const d = Math.round(cur * 100) - Math.round(prev * 100);
    return {
      delta: `${d > 0 ? "+" : d < 0 ? "−" : ""}${Math.abs(d)}\u00a0pt${Math.abs(d) === 1 ? "" : "s"}`,
      trend: d > 0 ? ("up" as const) : d < 0 ? ("down" as const) : ("flat" as const),
    };
  };
  const sentDelta =
    p.sent > 0
      ? (() => {
          const d = Math.round(((a.sent - p.sent) / p.sent) * 100);
          return {
            delta: `${d > 0 ? "+" : d < 0 ? "−" : ""}${Math.abs(d)} %`,
            trend: d > 0 ? ("up" as const) : d < 0 ? ("down" as const) : ("flat" as const),
          };
        })()
      : undefined;
  const medianDelta =
    a.medianMs !== null && p.medianMs !== null
      ? (() => {
          const d = a.medianMs - p.medianMs;
          const flat = Math.abs(d) < 60_000;
          return {
            delta: flat
              ? "no\u00a0change"
              : `${d > 0 ? "+" : "−"}${formatDuration(Math.abs(d)).replace(/ /g, "\u00a0")}`,
            trend: flat ? ("flat" as const) : d > 0 ? ("up" as const) : ("down" as const),
            // Slower is worse: up is the bad direction here.
            intent: flat ? ("neutral" as const) : d > 0 ? ("negative" as const) : ("positive" as const),
          };
        })()
      : undefined;

  const rejectRows =
    rejectBy === "operator"
      ? sortedRows.map((r) => ({ key: r.operator!, operator: r.operator, figures: r.figures }))
      : view.origins.map((o) => ({
          key: ORIGIN_LABELS[o.origin],
          operator: null as string | null,
          figures: o.figures,
        }));
  const rejectedTotal = a.outcomes.rejected;

  const districtItems = [...view.districts.entries()]
    .sort((x, y) => y[1] - x[1])
    .slice(0, 8)
    .map(([label, n]) => ({
      label,
      percent: Math.round((n / view.placed) * 100),
      count: count.format(n),
    }));

  return (
    <TooltipProvider>
      <div
        data-slot="operator-response-times-workspace"
        className={cn(
          // Same envelope as the other workspaces, so the docs page does not
          // jump when one block replaces another.
          "bg-background relative h-[max(480px,75svh)] w-full overflow-auto rounded-xl border border-border md:h-[700px] lg:h-[760px]",
          className,
        )}
      >
        <ToolBand
          nav={navSlot}
          actions={
            <Button
              variant="outline"
              onClick={exportPdf}
              disabled={status !== "ready" || !hasData || exporting}
              aria-label="Export PDF"
              className={cn(TOUCH_H, "max-sm:w-11 max-sm:px-0")}
            >
              {exporting ? (
                <Loader2 data-icon="inline-start" className="animate-spin" />
              ) : (
                <Download data-icon="inline-start" />
              )}
              <span className="max-sm:hidden">{exporting ? "Building…" : "Export PDF"}</span>
            </Button>
          }
        >
          {onOpenControl ? (
            <Button
              variant="outline"
              size="icon"
              aria-label="Back to Control"
              onClick={() => onOpenControl()}
              className="size-11 shrink-0 lg:size-9 lg:pointer-coarse:size-11"
            >
              <ArrowLeft />
            </Button>
          ) : null}
          <h2 className="truncate text-base font-semibold tracking-tight">
            Operator response times
          </h2>
        </ToolBand>

        <div className="mx-auto w-full max-w-6xl space-y-4 p-4 pt-1 md:p-6 md:pt-1">
          {/* The two choices every number below is counted from. One row, so
              no block can be reading a different month from its neighbour. */}
          <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
            <div className="grid min-w-36 flex-1 gap-1 sm:flex-none">
              <span id={periodId} className="text-muted-foreground text-xs">
                Period
              </span>
              <Select
                items={PERIODS}
                value={period}
                onValueChange={(v) => setPeriod((v ?? "90") as string)}
              >
                <SelectTrigger
                  aria-labelledby={periodId}
                  className={cn(TOUCH_H, "w-full sm:w-44")}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.keys(PERIODS).map((k) => (
                    <SelectItem key={k} value={k} className="pointer-coarse:min-h-11">
                      {PERIODS[k]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid min-w-36 flex-1 gap-1 sm:flex-none">
              <span id={deadlineId} className="text-muted-foreground text-xs">
                Closed within
              </span>
              <Select
                items={deadlineItems}
                value={String(deadline)}
                onValueChange={(v) => {
                  if (v === "custom") {
                    setCustomCount((n) => n + 1);
                    setCustomOpen(true);
                  } else if (v) setDeadline(Number(v));
                }}
              >
                <SelectTrigger
                  aria-labelledby={deadlineId}
                  className={cn(TOUCH_H, "w-full sm:w-48")}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.keys(deadlineItems).map((k) => (
                    <SelectItem key={k} value={k} className="pointer-coarse:min-h-11">
                      {deadlineItems[k]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button
              variant="ghost"
              onClick={() => setCounting(true)}
              className={cn(TOUCH_H, "sm:ml-auto")}
            >
              <Info data-icon="inline-start" />
              How this is counted
            </Button>
          </div>

          {notice ? (
            <Alert>
              <Check />
              <AlertTitle>{notice}</AlertTitle>
              <AlertAction>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => setNotice(null)}
                  // The house hit slop: 44px to land on, 24px to look at.
                  className="relative after:absolute after:-inset-2.5"
                >
                  Dismiss
                </Button>
              </AlertAction>
            </Alert>
          ) : null}

          {status === "loading" ? (
            <LoadingBody />
          ) : status === "error" ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <TriangleAlert />
                </EmptyMedia>
                <EmptyTitle>We could not load the response times</EmptyTitle>
                <EmptyDescription>
                  The reported devices themselves are untouched, and operators
                  can still answer them. This is the page that failed to load.
                </EmptyDescription>
              </EmptyHeader>
              {onRetry ? (
                <EmptyContent>
                  <Button variant="outline" className={TOUCH_H} onClick={onRetry}>
                    <RotateCcw data-icon="inline-start" />
                    Try again
                  </Button>
                </EmptyContent>
              ) : null}
            </Empty>
          ) : !hasData ? (
            // Two different empties. "Nothing in this period" has a way out;
            // "nothing ever sent" is a scope where the lifecycle has just
            // been switched on. Showing the wrong one sends someone hunting
            // through periods for reports that do not exist.
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon">{everSent ? <SearchX /> : <Send />}</EmptyMedia>
                <EmptyTitle>
                  {everSent
                    ? `Nothing was sent to an operator ${phrase.during.replace(/^In /, "in ")}`
                    : "No reported device has been sent yet"}
                </EmptyTitle>
                <EmptyDescription>
                  {everSent
                    ? "Try a longer period."
                    : "The figures start with the first reported device sent to an operator: one filed in Control, or made by a no-parking rule with Alerts switched on."}
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                {everSent ? (
                  <Button variant="outline" className={TOUCH_H} onClick={() => setPeriod("180")}>
                    Show the last 6 months
                  </Button>
                ) : onOpenControl ? (
                  <Button variant="outline" className={TOUCH_H} onClick={() => onOpenControl()}>
                    Open Control
                  </Button>
                ) : null}
              </EmptyContent>
            </Empty>
          ) : (
            <>
              {/* The page in one sentence, built from the same figures as the
                  tiles, so it cannot disagree with them. */}
              <p data-slot="response-summary" className="max-w-3xl text-sm text-pretty">
                {phrase.during}, {scope} sent{" "}
                <strong className="font-semibold">
                  {count.format(a.sent)} reported device{a.sent === 1 ? "" : "s"}
                </strong>{" "}
                to {view.rows.length} operator{view.rows.length === 1 ? "" : "s"}.{" "}
                {inTime === null ? (
                  <>None of them has reached its {deadlineLabel} deadline yet.</>
                ) : (
                  <>
                    <strong className="font-semibold">{percent(inTime)}</strong> were
                    closed within {deadlineLabel}
                    {targetShare !== undefined
                      ? `, ${targetWords(inTime, targetShare, `the ${percent(targetShare)} target`).toLowerCase()}.`
                      : "."}
                  </>
                )}{" "}
                {!onTarget ? (
                  <>
                    The city&apos;s target is {percent(target.share)} within{" "}
                    {formatDeadline(target.deadlineHours)}.{" "}
                    <button
                      type="button"
                      onClick={() => setDeadline(target.deadlineHours)}
                      className="text-primary-ink focus-visible:ring-ring rounded underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:outline-none pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:items-center"
                    >
                      Back to {formatDeadline(target.deadlineHours)}
                    </button>
                  </>
                ) : (
                  <span className="text-muted-foreground">
                    Changes are against {phrase.before}.
                  </span>
                )}
              </p>

              {noneConnected ? (
                <Alert>
                  <Unplug />
                  <AlertTitle>No operator is connected to VIP yet</AlertTitle>
                  <AlertDescription>
                    Reports are sent by e-mail, but nobody at an operator can
                    open or answer one here. Until an operator is set up,
                    Reviewed is not measured, and a report closes when its
                    vehicle moves or after 7 days.
                  </AlertDescription>
                </Alert>
              ) : unconnected.length > 0 ? (
                <Alert>
                  <Unplug />
                  <AlertTitle>
                    {unconnected.map((o) => o.name).join(" and ")}{" "}
                    {unconnected.length === 1 ? "is" : "are"} not connected to VIP
                  </AlertTitle>
                  <AlertDescription>
                    Nobody there can open a report, so Reviewed is not measured
                    for {unconnected.length === 1 ? "it" : "them"}.{" "}
                    {unconnected.length === 1 ? "Its" : "Their"} reports still
                    count as sent, and close when the vehicle moves or after 7
                    days.
                  </AlertDescription>
                </Alert>
              ) : null}

              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatTile
                  className={TILE}
                  label="Sent to operators"
                  value={count.format(a.sent)}
                  {...sentDelta}
                  // More reports is neither good nor bad news about an operator.
                  intent="neutral"
                  hint={`${view.rows.length} operator${view.rows.length === 1 ? "" : "s"}`}
                />
                <StatTile
                  className={TILE}
                  label="Reviewed"
                  value={reviewed === null ? "—" : percent(reviewed)}
                  {...pointsDelta(reviewed, share(p.reviewed, p.reviewable))}
                  hint={
                    reviewed === null
                      ? "No operator connected"
                      : `${count.format(a.reviewed)} of ${count.format(a.reviewable)}`
                  }
                />
                <StatTile
                  className={TILE}
                  // The one label that carries a number the city chose, so it
                  // wraps on a narrow phone rather than losing the deadline.
                  label={
                    <span className="whitespace-normal">
                      Closed within {deadlineLabel}
                    </span>
                  }
                  value={inTime === null ? "—" : percent(inTime)}
                  {...pointsDelta(inTime, share(p.inTime, p.due))}
                  hint={
                    inTime === null
                      ? "Nothing due yet"
                      : targetShare !== undefined
                        ? `target ${percent(targetShare)}`
                        : `${count.format(a.inTime)} of ${count.format(a.due)}`
                  }
                />
                <StatTile
                  className={TILE}
                  label="Median time"
                  value={a.medianMs === null ? "—" : formatDuration(a.medianMs)}
                  {...medianDelta}
                  hint={
                    a.medianMs === null
                      ? "No answers yet"
                      : `over ${count.format(a.answered)}`
                  }
                />
              </div>

              <Block
                data-slot="response-by-operator"
                title="By operator"
                description="The same reports, split by who they were sent to."
                action={<OutcomeLegend className="hidden lg:flex" />}
              >
                <OperatorTable
                  rows={sortedRows}
                  all={view.allRow}
                  deadlineLabel={deadlineLabel}
                  target={targetShare}
                  sort={sort}
                  onSort={(key) =>
                    setSort((cur) =>
                      cur.id === key
                        ? { id: key, dir: cur.dir === "asc" ? "desc" : "asc" }
                        : { id: key, dir: FIRST_DIRECTION[key] },
                    )
                  }
                  onOpenControl={onOpenControl}
                />
                <OperatorCards
                  rows={sortedRows}
                  all={view.allRow}
                  deadlineLabel={deadlineLabel}
                  target={targetShare}
                  onOpenControl={onOpenControl}
                />
                {view.unsent > 0 ? (
                  <p className="text-muted-foreground border-t px-4 py-2.5 text-xs">
                    {count.format(view.unsent)} reported device
                    {view.unsent === 1 ? " was" : "s were"} filed in this period
                    and never sent to an operator. {view.unsent === 1 ? "It is" : "They are"}{" "}
                    not counted.
                  </p>
                ) : null}
              </Block>

              <Block
                data-slot="response-trend"
                title={`Closed within ${deadlineLabel}, week by week`}
                description="By the week the report was sent. The latest week only counts the reports whose deadline has passed."
                action={
                  <Select
                    items={trendItems}
                    value={trendRow ? trendOperator : "all"}
                    onValueChange={(v) => setTrendOperator((v ?? "all") as string)}
                  >
                    <SelectTrigger
                      aria-label="Operator shown in the chart"
                      className={cn(TOUCH_H, "w-full sm:w-44")}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.keys(trendItems).map((k) => (
                        <SelectItem key={k} value={k} className="pointer-coarse:min-h-11">
                          {trendItems[k]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                }
              >
                <div className="space-y-3 p-4">
                  <TrendChart
                    selected={trendRow ? trendRow.weeks : view.allRow.weeks}
                    all={trendRow ? view.allRow.weeks : undefined}
                    names={{
                      selected: trendRow ? trendRow.operator! : "All operators",
                      all: trendRow ? "All operators" : undefined,
                    }}
                    target={targetShare}
                  />
                  <ul className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
                    <li className="flex items-center gap-1.5">
                      <span aria-hidden className="bg-chart-2 h-0.5 w-4 rounded-full" />
                      {trendRow ? trendRow.operator : "All operators"}
                    </li>
                    {trendRow ? (
                      <li className="flex items-center gap-1.5">
                        <span aria-hidden className="bg-muted-foreground h-0.5 w-4 rounded-full" />
                        All operators
                      </li>
                    ) : null}
                    {targetShare !== undefined ? (
                      <li className="flex items-center gap-1.5">
                        <span
                          aria-hidden
                          className="border-foreground/55 w-4 border-t-2 border-dashed"
                        />
                        Target, {percent(targetShare)}
                      </li>
                    ) : null}
                  </ul>
                </div>
              </Block>

              <div className="grid gap-4 lg:grid-cols-2">
                <Block
                  data-slot="response-rejections"
                  title="Who rejects, and why"
                  description={
                    rejectedTotal === 0
                      ? "No report was rejected in this period."
                      : `${count.format(rejectedTotal)} of ${count.format(a.sent)} reports were rejected.`
                  }
                  action={
                    // Nothing rejected, nothing to split.
                    rejectedTotal === 0 ? null : (
                    <SegmentedControl
                      aria-label="Split rejections by"
                      size="sm"
                      value={rejectBy}
                      onValueChange={(v) => setRejectBy(v as "operator" | "origin")}
                      items={[
                        { value: "operator", label: "By operator" },
                        { value: "origin", label: "By origin" },
                      ]}
                      className="w-full sm:w-56 [&_label]:min-h-11 lg:[&_label]:min-h-0 lg:pointer-coarse:[&_label]:min-h-11"
                    />
                    )
                  }
                >
                  {rejectedTotal === 0 ? (
                    // One line, not five rows of "none": there is nothing to
                    // split, and with nobody connected there cannot be.
                    <p className="text-muted-foreground p-4 text-sm text-pretty">
                      {noneConnected
                        ? "An operator rejects a report from VIP, and none is connected yet."
                        : "Nothing to split. A rejection shows here with the reason the operator gave: legal parking, wrong vehicle or other."}
                    </p>
                  ) : (
                  <ul className="divide-y">
                    {rejectRows.map((row) => {
                      const n = row.figures.outcomes.rejected;
                      const of = row.figures.sent;
                      const part = share(n, of) ?? 0;
                      return (
                        <li key={row.key} className="grid gap-1.5 px-4 py-3 text-sm">
                          <div className="flex items-center justify-between gap-3">
                            <span className="flex min-w-0 items-center gap-2 font-medium">
                              {row.operator ? <OperatorMark operator={row.operator} /> : null}
                              <span className="truncate">{row.key}</span>
                            </span>
                            <span className="shrink-0 tabular-nums">
                              {percent(part)}
                              <span className="text-muted-foreground text-xs">
                                {" "}
                                · {count.format(n)} of {count.format(of)}
                              </span>
                            </span>
                          </div>
                          {/* Scaled to half the reports, so the difference
                              between 8 % and 20 % is something you can see. */}
                          <span aria-hidden className="bg-muted block h-1.5 rounded-full">
                            <span
                              className="bg-warning block h-full rounded-full"
                              style={{ width: `${Math.min(100, part * 200)}%` }}
                            />
                          </span>
                          <p className="text-muted-foreground text-xs">
                            {n === 0
                              ? row.operator && !connected.has(row.operator)
                                ? "Cannot reject: not connected to VIP"
                                : "None rejected"
                              : (Object.keys(REJECT_LABELS) as RejectReason[])
                                  .filter((reason) => row.figures.rejections[reason] > 0)
                                  .map(
                                    (reason) =>
                                      `${REJECT_LABELS[reason]} ${count.format(row.figures.rejections[reason])}`,
                                  )
                                  .join(" · ")}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                  )}
                </Block>

                <Block
                  data-slot="response-districts"
                  title="Where reports come from"
                  description={
                    view.placed > 0
                      ? "Share of the period's reports, by the district the vehicle was in when it was reported."
                      : undefined
                  }
                >
                  {view.placed > 0 ? (
                    <div className="p-4">
                      <RankedBars items={districtItems} />
                    </div>
                  ) : (
                    // Not an error and not an empty period: the block is
                    // waiting on something the city gives, and says what.
                    <Empty className="border-0">
                      <EmptyHeader>
                        <EmptyMedia variant="icon">
                          <MapPinned />
                        </EmptyMedia>
                        <EmptyTitle>Needs {scope}&apos;s districts</EmptyTitle>
                        <EmptyDescription>
                          This fills in once the city&apos;s districts are
                          loaded as map areas. Send them to your Vianova
                          contact; reports filed from then on are placed.
                        </EmptyDescription>
                      </EmptyHeader>
                    </Empty>
                  )}
                </Block>
              </div>

              <p className="text-muted-foreground text-xs">
                {dateFormat.format(from)} to {dateFormat.format(now)} · target{" "}
                {percent(target.share)} within {formatDeadline(target.deadlineHours)}, set by
                Vianova for {scope}
              </p>
            </>
          )}
        </div>

        <DeadlineDialog
          // A fresh one each opening, so a cancelled value does not come back.
          key={customCount}
          open={customOpen}
          initialHours={deadline}
          onOpenChange={setCustomOpen}
          onApply={(hours) => {
            setDeadline(hours);
            setCustomOpen(false);
          }}
        />
        <CountingDialog
          open={counting}
          onOpenChange={setCounting}
          deadlineLabel={deadlineLabel}
        />
      </div>
    </TooltipProvider>
  );
}

export default OperatorResponseTimesWorkspace;
