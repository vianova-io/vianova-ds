"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, X } from "lucide-react";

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
 * Empty `value` means every value, as it does in `FacetFilter`; the **All** row
 * carries the ticked state so an unticked box never reads as excluded. The one
 * thing a head cannot do is say what it narrows: it is sitting on the column
 * it narrows. That is the argument for putting a filter here rather than in a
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
  allLabel = "All",
  menuAlign = "start",
  className,
  ...props
}: Omit<React.ComponentProps<typeof TableHead>, "onSort" | "value" | "align"> & {
  label: string;
  options?: readonly FacetFilterOption[];
  /** The chosen values. Empty means every one of them. */
  value?: readonly string[];
  onValueChange?: (next: string[]) => void;
  /** The direction this column is sorted in, or nothing when it is not. */
  direction?: SortDirection;
  onSort?: (next: SortDirection) => void;
  allLabel?: string;
  menuAlign?: React.ComponentProps<typeof DropdownMenuContent>["align"];
}) {
  const chosen = React.useMemo(() => new Set(value), [value]);
  const filterable = options.length > 0 && Boolean(onValueChange);

  const toggle = (option: string) =>
    onValueChange?.(
      chosen.has(option)
        ? value.filter((v) => v !== option)
        : [...value, option],
    );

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
                value.length
                  ? `${label}, ${value.length} of ${options.length} shown`
                  : label
              }
              className="hover:text-foreground focus-visible:ring-ring -mx-1 inline-flex items-center gap-1.5 rounded px-1 whitespace-nowrap focus-visible:ring-2 focus-visible:outline-none pointer-coarse:min-h-11 pointer-coarse:px-2"
            />
          }
        >
          {label}
          {value.length ? (
            <span className="bg-primary text-primary-foreground rounded-full px-1.5 text-[11px] tabular-nums">
              {value.length}
            </span>
          ) : null}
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
                <DropdownMenuCheckboxItem
                  checked={value.length === 0}
                  onCheckedChange={() => onValueChange?.([])}
                >
                  {allLabel}
                </DropdownMenuCheckboxItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup className="max-h-72 overflow-y-auto">
                {options.map((option) => (
                  <DropdownMenuCheckboxItem
                    key={option.value}
                    checked={chosen.has(option.value)}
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
              {value.length ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem onClick={() => onValueChange?.([])}>
                      <X />
                      Clear this filter
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </>
              ) : null}
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    </TableHead>
  );
}
