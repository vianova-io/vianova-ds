"use client";

import * as React from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ListFilter,
} from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/vianova/ui/dropdown-menu";
import { TableHead } from "@/registry/vianova/ui/table";
import type { SortDirection } from "@/registry/vianova/patterns/table-card";
import type { FacetFilterOption } from "@/registry/vianova/product/facet-filter";
import { cn } from "@/registry/vianova/lib/utils";

/**
 * A column head that does neither, drawn to stand in the same row.
 *
 * Once the heads that sort and filter wear a chip, the ones that do nothing
 * read as a gap rather than as a column -- the row looks half-finished, and a
 * reader counting controls finds a hole where "Battery" is. This puts them on
 * the same geometry so the row is level.
 *
 * The border is the live chip's, solid and the same weight. A dashed one was
 * the obvious answer -- keep the slot, drop the promise -- and it was tried
 * and measured on the screen: at 1px on `--border`, dashes vanish, and the
 * head reads as having no chip at all, which is the hole this component
 * exists to fill. Darkening it to make the dashes tell would have made these
 * heads louder than the ones that actually do something.
 *
 * So the chip is not what says "this opens": the marks are. It has no funnel
 * and no arrows, no hover, no focus ring and no tab stop, and that is the rule
 * the row is read by -- every head bearing a mark opens a menu, every head
 * bearing none does nothing. The chrome levels the row; the marks carry the
 * promise.
 *
 * A head with no visible label -- a column of row actions -- wants a plain
 * `TableHead` instead: an empty chip is a box around nothing.
 */
export function ColumnHeadLabel({
  label,
  className,
  ...props
}: Omit<React.ComponentProps<typeof TableHead>, "children"> & {
  label: string;
}) {
  return (
    <TableHead className={className} {...props}>
      <span className="border-border text-muted-foreground inline-flex items-center rounded-md border px-1.5 py-0.5 whitespace-nowrap pointer-coarse:min-h-11 pointer-coarse:px-2">
        {label}
      </span>
    </TableHead>
  );
}

/**
 * A column head that sorts and filters, in one menu.
 *
 * It keeps `SortableTableHead`'s behaviour -- the same focus ring, the same
 * `aria-sort` -- but not its anatomy: this head is drawn as a chip, so its
 * border sits where a plain head's label would, and the label itself is
 * indented by the funnel in front of it. A table that mixes the two will show
 * that step in its head row.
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
 *    old convention, and left in place it makes "Hide all" show
 *    everything.
 *
 * **`emptyMeansAll` keeps the old convention**, for a screen whose filter model
 * cannot express "none" -- one where the same list is also written by a toggle
 * group or a chip bar, and emptying it is how a reader says "stop narrowing".
 * The boxes still all tick when nothing is excluded; what the caller gives up
 * is "Hide all", because there would be nothing to write. New callers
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
  /** Read `[]` as every value, the old convention. No "Hide all". */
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
    onValueChange?.(
      emptyMeansAll && next.length === options.length ? [] : next,
    );
  };

  /* Under the old convention "all" is written `[]`: a caller that reads an
     empty list as unfiltered also draws its chips from it, and a chip naming
     all six operators is not a filter anyone set. */
  const showAll = emptyMeansAll ? [] : everyValue;

  /*
   * A bulk row is only drawn when it has somewhere to go. Everything is
   * already shown, and "Show all" is a row that answers a click with
   * nothing; at the ends there is one of these, in between there are both,
   * and a caller on the old convention never sees "Hide all" because it
   * has no way to store none.
   */
  const canShowAll = !allShown;
  const canHideAll = !emptyMeansAll && !noneShown;

  const Glyph =
    direction === "asc" ? ArrowUp : direction === "desc" ? ArrowDown : null;

  /*
   * The head is drawn as the control it is, and says which kind.
   *
   * A label with a chevron is a label that might do anything; a bordered chip
   * is the shape every toolbar uses for "this opens", so the head stops
   * needing to be discovered. The two marks divide the work: the funnel in
   * front says the menu narrows the column, the arrows behind say it also
   * sorts it, and when the column is sorted that same mark carries the
   * direction. A head that only sorts has no funnel, and one that only
   * filters falls back to a chevron -- the mark is the promise, so it is
   * never drawn over a menu that cannot keep it.
   *
   * The tint is reserved for narrowing. A sort is visible in the rows
   * themselves and costs nothing to undo; a filter is rows you cannot see,
   * so it is the one that earns colour down a row of nine heads.
   */
  const narrowed = filterable && !allShown;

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
              className={cn(
                "focus-visible:ring-ring inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:outline-none pointer-coarse:min-h-11 pointer-coarse:px-2",
                narrowed
                  ? "border-primary/40 bg-primary/5 text-primary-ink"
                  : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            />
          }
        >
          {filterable ? (
            <ListFilter className="size-3.5 shrink-0 opacity-70" aria-hidden />
          ) : null}
          {label}
          {narrowed ? (
            <span className="text-[11px] tabular-nums opacity-80">
              {showing}/{options.length}
            </span>
          ) : null}
          {Glyph ? (
            <Glyph className="text-foreground size-3 shrink-0" aria-hidden />
          ) : onSort ? (
            <ArrowUpDown className="size-3 shrink-0 opacity-50" aria-hidden />
          ) : (
            <ChevronDown className="size-3 shrink-0 opacity-50" aria-hidden />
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
              {canShowAll || canHideAll ? (
                <>
                  <DropdownMenuGroup>
                    {/*
                      Two rows rather than one that flips, because the one
                      that flips can only ever offer the move you are
                      furthest from: at three of four ticked it would say
                      "Show all", and a reader who wants none has to show
                      them all first to be allowed to hide them. Both ends
                      are one click from anywhere they are offered.

                      Show and hide, not select and unselect: a tick here
                      does not pick a row out of the table, it decides
                      whether that value's rows are in it. The column head
                      says the same thing -- "4 of 6 shown".

                      Commands, not checkbox items: a row that is only here
                      when it would change something is never the state you
                      are in, so a tick on it could only ever be empty. They
                      keep the menu open all the same, because "hide them
                      all, then tick the two I care about" is the move this
                      whole contract was flipped to allow, and it is three
                      clicks in one visit to the menu.

                      They are also the way back, so there is no "Clear this
                      filter" row under the list any more.
                    */}
                    {canShowAll ? (
                      <DropdownMenuItem
                        closeOnClick={false}
                        onClick={() => onValueChange?.(showAll)}
                      >
                        Show all
                      </DropdownMenuItem>
                    ) : null}
                    {canHideAll ? (
                      <DropdownMenuItem
                        closeOnClick={false}
                        onClick={() => onValueChange?.([])}
                      >
                        Hide all
                      </DropdownMenuItem>
                    ) : null}
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                </>
              ) : null}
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
