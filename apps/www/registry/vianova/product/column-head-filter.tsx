"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/vianova/ui/dropdown-menu";
import { TableHead } from "@/registry/vianova/ui/table";
import type { SortDirection } from "@/registry/vianova/patterns/table-card";
import type { FacetFilterOption } from "@/registry/vianova/product/facet-filter";
import { cn } from "@/registry/vianova/lib/utils";

/**
 * A column head that sorts and filters, in one menu.
 *
 * It wears `SortableTableHead`'s anatomy -- the same `-mx-1 px-1` so the label
 * stays lined up with the cells under it, the same focus ring, the same
 * `aria-sort` -- because a reader should not have to learn two kinds of
 * clickable column head.
 *
 * **Sort and filter share one menu.** They are the only two things anyone asks
 * a column for, and giving each its own target puts two of them in a 32px head
 * and makes the 44px touch floor unreachable. The coarse floor is a
 * `min-height`, not a height: on a mouse the head stays the size it always
 * was.
 *
 * A column with no values worth choosing from -- a timestamp, a free-text id
 * -- passes no `options`, and the menu is the sort alone.
 *
 * **`value` lists exactly what is shown, and `[]` means none.** Not every,
 * which is what it used to mean here and still means in `FacetFilter`. The old
 * convention made the boxes cheap to wire -- a caller could read an empty list
 * as "no filter here" -- but it left the master row with nothing to write when
 * everything was ticked, so the one thing a reader most wants from a long
 * column, "clear them all, then tick the two I care about", could not be said.
 *
 * Two things follow for a caller, and neither is optional:
 *
 * 1. Seed the state with every option. `React.useState<string[]>([])` now
 *    means an empty table, not an unfiltered one.
 * 2. Test membership plainly -- `chosen.includes(v)`, never
 *    `chosen.length === 0 || chosen.includes(v)`. That second clause is the
 *    old convention, and left in place it makes "Unselect all" show
 *    everything.
 *
 * **`emptyMeansAll` keeps the old convention**, for a screen whose filter model
 * cannot express "none" -- one where the same list is also written by a toggle
 * group or a chip bar, and emptying it is how a reader says "stop narrowing".
 * The boxes still all tick when nothing is excluded; what the caller gives up
 * is "Unselect all", because there would be nothing to write. New callers
 * should not reach for it.
 *
 * The one thing a head cannot do is say what it narrows: it is sitting on the
 * column it narrows. That is the argument for putting a filter here rather than in a
 * bar over the map, and the price is that it scrolls out of sight sideways --
 * pair it with `FilterChipBar` so a filter nobody can see is still a filter
 * somebody knows is on.
 */
export function ColumnHeadFilter({
  label,
  options = [],
  value = [],
  onValueChange,
  direction,
  onSort,
  emptyMeansAll = false,
  menuAlign = "start",
  className,
  ...props
}: Omit<React.ComponentProps<typeof TableHead>, "onSort" | "value" | "align"> & {
  label: string;
  options?: readonly FacetFilterOption[];
  /** Exactly what is shown. Empty means none of them, not all. */
  value?: readonly string[];
  onValueChange?: (next: string[]) => void;
  /** The direction this column is sorted in, or nothing when it is not. */
  direction?: SortDirection;
  onSort?: (next: SortDirection) => void;
  /** Read `[]` as every value, the old convention. No "Unselect all". */
  emptyMeansAll?: boolean;
  menuAlign?: React.ComponentProps<typeof DropdownMenuContent>["align"];
}) {
  const chosen = React.useMemo(() => new Set(value), [value]);
  const filterable = options.length > 0 && Boolean(onValueChange);
  const everyValue = React.useMemo(
    () => options.map((option) => option.value),
    [options],
  );

  /*
   * Membership, not length. A caller whose `options` are counted from the rows
   * on screen -- so the list shrinks as other filters narrow it -- can then
   * seed `value` from the wider vocabulary those options are drawn from and
   * still read as unfiltered here.
   */
  const allShown = emptyMeansAll
    ? value.length === 0
    : everyValue.every((v) => chosen.has(v));
  const noneShown = !emptyMeansAll && !everyValue.some((v) => chosen.has(v));

  /* What the boxes draw. Under the old convention the all-state is written
     `[]`, so the list has to be filled in before anything can be unticked from
     it -- otherwise the first click would read as "only this one". */
  const shown = emptyMeansAll && allShown ? new Set(everyValue) : chosen;

  /* What the badge counts: the options on offer that are shown, never a seeded
     value that is not among them. */
  const showing = everyValue.filter((v) => shown.has(v)).length;

  const toggle = (option: string) => {
    const next = shown.has(option)
      ? everyValue.filter((v) => v !== option && shown.has(v))
      : /* Rebuilt from `options` rather than appended to, so a box that goes
           back on returns to its place in the column's own order instead of to
           the end of the list. */
        everyValue.filter((v) => v === option || shown.has(v));
    onValueChange?.(emptyMeansAll && next.length === options.length ? [] : next);
  };

  /* Under the old convention every path back to "all" writes `[]`, including
     the one from a narrowed state: a caller that reads an empty list as
     unfiltered also draws its chips from it, and a chip naming all six
     operators is not a filter anyone set. */
  const toggleAll = () =>
    onValueChange?.(emptyMeansAll || allShown ? [] : everyValue);

  const Glyph = direction === "asc" ? ArrowUp : direction === "desc" ? ArrowDown : null;

  return (
    <TableHead
      aria-sort={
        direction ? (direction === "asc" ? "ascending" : "descending") : "none"
      }
      className={className}
      {...props}
    >
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <button
              type="button"
              data-slot="column-head-filter"
              aria-label={
                allShown
                  ? label
                  : noneShown
                    ? `${label}, none shown`
                    : `${label}, ${showing} of ${options.length} shown`
              }
              className="hover:text-foreground focus-visible:ring-ring -mx-1 inline-flex items-center gap-1.5 rounded px-1 whitespace-nowrap focus-visible:ring-2 focus-visible:outline-none pointer-coarse:min-h-11 pointer-coarse:px-2"
            />
          }
        >
          {label}
          {allShown ? null : (
            <span className="bg-primary text-primary-foreground rounded-full px-1.5 text-[11px] tabular-nums">
              {showing}
            </span>
          )}
          {Glyph ? (
            <Glyph className="size-3" aria-hidden />
          ) : onSort ? (
            <ArrowUpDown className="size-3 opacity-50" aria-hidden />
          ) : (
            <ChevronDown className="size-3 opacity-50" aria-hidden />
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align={menuAlign} className="w-56">
          {onSort ? (
            <>
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={() => onSort("asc")}>
                  <ArrowUp />
                  Sort ascending
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onSort("desc")}>
                  <ArrowDown />
                  Sort descending
                </DropdownMenuItem>
              </DropdownMenuGroup>
              {filterable ? <DropdownMenuSeparator /> : null}
            </>
          ) : null}

          {filterable ? (
            <>
              <DropdownMenuGroup>
                <DropdownMenuLabel className="text-muted-foreground text-xs font-normal">
                  Show
                </DropdownMenuLabel>
                {/*
                  Binary, not tri-state: the menu's checkbox item draws one
                  indicator and nothing in Base UI's API offers a third. The
                  label carries the part the box cannot -- it names which way
                  the next click goes, which is what a half-filled box leaves
                  you guessing at anyway.

                  It is also the way back, so there is no "Clear this filter"
                  row under the list any more: from any narrowed state this row
                  reads "Select all" and does exactly that.
                */}
                <DropdownMenuCheckboxItem
                  checked={allShown}
                  onCheckedChange={toggleAll}
                >
                  {allShown && !emptyMeansAll ? "Unselect all" : "Select all"}
                </DropdownMenuCheckboxItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup className="max-h-72 overflow-y-auto">
                {options.map((option) => (
                  <DropdownMenuCheckboxItem
                    key={option.value}
                    checked={shown.has(option.value)}
                    onCheckedChange={() => toggle(option.value)}
                  >
                    {option.mark}
                    <span className={cn("truncate")}>{option.label}</span>
                    {option.count === undefined ? null : (
                      <span className="text-muted-foreground ml-auto pr-2 text-xs tabular-nums">
                        {option.count.toLocaleString("en-GB")}
                      </span>
                    )}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuGroup>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    </TableHead>
  );
}
