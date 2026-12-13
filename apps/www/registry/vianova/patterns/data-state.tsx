"use client";

import * as React from "react";
import { FilterX, RotateCcw, TriangleAlert } from "lucide-react";

import { Button } from "@/registry/vianova/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/registry/vianova/ui/empty";
import { Skeleton } from "@/registry/vianova/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableRow,
} from "@/registry/vianova/ui/table";
import { cn } from "@/registry/vianova/lib/utils";

/**
 * Why a region has nothing in it.
 *
 * `filtered` and `none` are a different sentence, not a different wording of
 * the same one. Showing the wrong one sends a reader looking for a filter that
 * is not set, or leaves them pressing Clear on a table that was never going to
 * have rows. The argument is written out in `docs/control-page-spec.md` §11 and
 * `docs/alerts-page-spec.md` §9; this is it as a component, so the choice has
 * to be made rather than defaulted into.
 */
export type DataStateReason = "filtered" | "none" | "error";

/**
 * The empty, filtered-empty and failed states of a data region.
 *
 * `subject` is the plural noun the region holds, lower case: "reports",
 * "vehicles", "rows". It goes into the sentence, so pass what a reader calls
 * them rather than the column name.
 *
 * Nine blocks wrote this by hand and each one spelled it differently. The copy
 * here is the Control page's, which is the version that was reviewed.
 */
export function DataEmpty({
  reason,
  subject = "rows",
  title,
  description,
  onClear,
  onRetry,
  clearLabel = "Clear filters and search",
  retryLabel = "Try again",
  className,
  ...props
}: React.ComponentProps<typeof Empty> & {
  reason: DataStateReason;
  subject?: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Offered on `filtered` only: nothing to clear explains nothing. */
  onClear?: () => void;
  /** Offered on `error` only. */
  onRetry?: () => void;
  clearLabel?: string;
  retryLabel?: string;
}) {
  const copy = {
    filtered: {
      title: `No ${subject} match`,
      description: "Nothing here matches the filters and the search.",
    },
    none: {
      title: `No ${subject} yet`,
      description: undefined as React.ReactNode,
    },
    error: {
      title: `The ${subject} could not be loaded`,
      description: "Nothing was changed. Check the connection and try again.",
    },
  }[reason];

  const action =
    reason === "error" && onRetry ? (
      <Button variant="outline" size="sm" onClick={onRetry}>
        <RotateCcw />
        {retryLabel}
      </Button>
    ) : reason === "filtered" && onClear ? (
      <Button variant="outline" size="sm" onClick={onClear}>
        <FilterX />
        {clearLabel}
      </Button>
    ) : null;

  return (
    <Empty
      data-slot="data-empty"
      data-reason={reason}
      className={cn("min-h-fit flex-none border", className)}
      {...props}
    >
      <EmptyHeader>
        {reason === "error" ? (
          <EmptyMedia variant="icon">
            <TriangleAlert />
          </EmptyMedia>
        ) : null}
        <EmptyTitle>{title ?? copy.title}</EmptyTitle>
        {description ?? copy.description ? (
          <EmptyDescription>{description ?? copy.description}</EmptyDescription>
        ) : null}
      </EmptyHeader>
      {action ? <EmptyContent>{action}</EmptyContent> : null}
    </Empty>
  );
}

/**
 * Skeleton rows, shaped like the table they stand in for.
 *
 * Seven blocks had written their own, which is how a system ends up with seven
 * row heights. `columns` is a count, or a list of widths when the real table's
 * columns are plainly uneven -- a 40-character reason next to a battery
 * percentage looks wrong at equal widths, and a skeleton that does not match
 * the shape it is replacing reads as a second layout rather than as the first
 * one arriving.
 */
export function TableSkeleton({
  rows = 6,
  columns = 4,
  label = "Loading",
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  rows?: number;
  columns?: number | readonly string[];
  /** What a screen reader hears. The bars themselves are hidden from one. */
  label?: string;
}) {
  const widths =
    typeof columns === "number"
      ? Array.from({ length: columns }, () => "w-full")
      : columns;
  return (
    <div
      data-slot="table-skeleton"
      role="status"
      aria-busy="true"
      aria-label={label}
      className={className}
      {...props}
    >
      {/* Hidden, and named by the wrapper instead: the bars say nothing out
          loud, and a table of empty cells read row by row is worse than
          silence. */}
      {/* Fixed layout, or the columns size themselves to their contents --
          which are bars whose width is a percentage of the column. A `w-full`
          bar in an auto-laid table collapses to a stub, and the skeleton
          stops resembling the table it stands in for. */}
      <Table aria-hidden="true" className="table-fixed">
        <TableBody>
          {Array.from({ length: rows }, (_, row) => (
            <TableRow key={row}>
              {widths.map((width, column) => (
                <TableCell key={column}>
                  <Skeleton className={cn("h-4", width)} />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/**
 * Rows of a list, for the places that are a list rather than a table.
 *
 * A badge, two lines of text. The Control work list, the feeds and the reports
 * list all drew exactly this.
 *
 * `role="status"`, not a bare `aria-label`: a label on a `div` with no role is
 * a serious axe violation (`aria-prohibited-attr`) and is dropped on the
 * floor, so the region ends up both illegal and unnamed. `status` is what a
 * loading placeholder is -- a polite live region -- and it makes the name
 * legal. `TableSkeleton` does the same, and for the same reason.
 */
export function ListSkeleton({
  rows = 5,
  label = "Loading",
  className,
  ...props
}: React.ComponentProps<"div"> & { rows?: number; label?: string }) {
  return (
    <div
      data-slot="list-skeleton"
      role="status"
      aria-busy="true"
      aria-label={label}
      className={cn("flex flex-col gap-3 p-4", className)}
      {...props}
    >
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className="flex items-start gap-3">
          <Skeleton className="h-5 w-16 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}
