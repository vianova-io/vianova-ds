"use client";

import * as React from "react";
import { ChevronDown, ListFilter, Search } from "lucide-react";

import { Button } from "@/registry/vianova/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/vianova/ui/dropdown-menu";
import { Input } from "@/registry/vianova/ui/input";
import { Menubar } from "@/registry/vianova/ui/menubar";
import { cn } from "@/registry/vianova/lib/utils";

export type FacetFilterOption = {
  value: string;
  label: string;
  /** A badge, dot or icon drawn before the label. */
  mark?: React.ReactNode;
  /** How many rows carry this value. Shown muted, right of the label. */
  count?: number;
};

/**
 * One field's values, behind a button that says which are on.
 *
 * **Empty means all.** Six places in this system had written their own version
 * of this control and every one of them agreed on that, for a reason worth
 * keeping: a feed that starts sending a ninth regulation type shows it, rather
 * than hiding it until somebody notices a box they never ticked. The cost is
 * that an unticked box could read as "excluded", so an **All** row carries the
 * ticked state while nothing else does, and the trigger says `All` in words.
 *
 * That also makes "keep only parking" one click -- tick parking -- instead of
 * unticking the other seven. Gothenburg did the seven, twice in one day, and
 * Brisbane did it before them.
 *
 * What this is not: a condition builder (`FilterBuilder`), a row of what is
 * already applied (`FilterChipBar`), or one typed control per field of a layer
 * (`FilterFacets`, whose enum facet is a combobox with chips and needs no All
 * row, since clearing it is one press on the chip). This is the menu you hang
 * over a table or a map when the fields are few and known.
 */
export function FacetFilter({
  label,
  options,
  value,
  onValueChange,
  allLabel = "All",
  scope,
  searchThreshold = 12,
  align = "start",
  className,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "value" | "onChange"> & {
  /** The field, named as a reader would say it: "Operator", "Status". */
  label: string;
  options: readonly FacetFilterOption[];
  /** The chosen values. Empty means every one of them. */
  value: readonly string[];
  onValueChange: (next: string[]) => void;
  /** What an empty selection is called, in the trigger and the top row. */
  allLabel?: string;
  /**
   * What this filter narrows, when that is not obvious -- "the table and the
   * map", "reported devices only". A filter that reaches one surface and not
   * its neighbours, wearing the same button as the ones that reach both, is
   * read as broken rather than as narrow.
   */
  scope?: string;
  /** Above this many options the menu gets a search box. */
  searchThreshold?: number;
  align?: React.ComponentProps<typeof DropdownMenuContent>["align"];
}) {
  const [query, setQuery] = React.useState("");
  const searchable = options.length > searchThreshold;
  const chosen = React.useMemo(() => new Set(value), [value]);

  const shown = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query]);

  const toggle = (option: string) =>
    onValueChange(
      chosen.has(option)
        ? value.filter((v) => v !== option)
        : [...value, option],
    );

  const text =
    value.length === 0
      ? allLabel
      : value.length === 1
        ? (options.find((o) => o.value === value[0])?.label ?? value[0]!)
        : String(value.length);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            data-slot="facet-filter"
            // VIP is read on a tablet in the street, where 32px is a miss.
            className={cn("pointer-coarse:h-11", className)}
            aria-label={`${label}: ${text}`}
            {...props}
          />
        }
      >
        <ListFilter data-icon="inline-start" />
        {label}
        <span
          className={cn(
            "max-w-28 truncate",
            value.length === 0
              ? "text-muted-foreground"
              : "bg-primary text-primary-foreground rounded-full px-1.5 text-xs tabular-nums",
          )}
        >
          {text}
        </span>
        <ChevronDown data-icon="inline-end" className="text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="w-60">
        {scope ? (
          // Inside a Group on purpose: DropdownMenuLabel renders Base UI's
          // Menu.GroupLabel, which throws (#31) with no Group around it.
          <>
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-muted-foreground text-xs font-normal">
                Narrows {scope}
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
          </>
        ) : null}

        {searchable ? (
          <div className="relative p-1">
            <Search
              aria-hidden
              className="text-muted-foreground absolute top-1/2 left-3 size-3.5 -translate-y-1/2"
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Find a ${label.toLowerCase()}`}
              aria-label={`Find a ${label.toLowerCase()}`}
              className="h-8 pl-8"
              // The menu's own typeahead would otherwise eat the letters and
              // jump the highlight around the list while you type.
              onKeyDown={(e) => e.stopPropagation()}
            />
          </div>
        ) : null}

        <DropdownMenuGroup>
          <DropdownMenuCheckboxItem
            checked={value.length === 0}
            onCheckedChange={() => onValueChange([])}
          >
            {allLabel}
          </DropdownMenuCheckboxItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />

        <DropdownMenuGroup className="max-h-72 overflow-y-auto">
          {shown.length === 0 ? (
            <p className="text-muted-foreground px-2 py-1.5 text-sm">
              No {label.toLowerCase()} matches.
            </p>
          ) : (
            shown.map((option) => (
              <DropdownMenuCheckboxItem
                key={option.value}
                checked={chosen.has(option.value)}
                onCheckedChange={() => toggle(option.value)}
              >
                {option.mark}
                <span className="truncate">{option.label}</span>
                {option.count === undefined ? null : (
                  <span className="text-muted-foreground ml-auto pr-2 text-xs tabular-nums">
                    {option.count.toLocaleString("en-GB")}
                  </span>
                )}
              </DropdownMenuCheckboxItem>
            ))
          )}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * A row of `FacetFilter`s that behave as one bar.
 *
 * This is a `Menubar`, and that is the whole point. Four independent menus
 * side by side spend the first click of every move closing the one that was
 * open -- so switching from Operator to Status reads as a menu that needs
 * clicking twice, which is where Gothenburg's five rage clicks landed. Inside
 * a menubar the pointer moves between triggers in one click, as a desktop
 * menu bar has always done.
 *
 * `Clear all` belongs here rather than in each menu: it is one press for the
 * lot, and the phone sheet had it while the desktop bar did not.
 */
export function FacetFilterBar({
  active,
  onClear,
  clearLabel = "Clear all",
  children,
  className,
  ...props
}: React.ComponentProps<typeof Menubar> & {
  /** How many values are set across every filter. Hides Clear at nought. */
  active?: number;
  onClear?: () => void;
  clearLabel?: string;
}) {
  return (
    // Clear all sits OUTSIDE the menubar, in a plain row with it. A
    // `role="menubar"` admits menuitems and groups and nothing else, so an
    // ordinary button among the filters is a critical violation -- and a
    // reader arrowing along the bar would land on a button that does not
    // behave like the rest of them. Outside, it is the next Tab stop, which
    // is where a reader expects "and clear the lot" to be.
    <div
      data-slot="facet-filter-bar"
      className={cn("flex flex-wrap items-center gap-1.5", className)}
    >
      <Menubar
        data-slot="facet-filter-menus"
        // The menubar's own border and height are for an application menu
        // bar. Here the children are buttons that carry their own.
        className="h-auto flex-wrap gap-1.5 rounded-none border-none bg-transparent p-0"
        {...props}
      >
        {children}
      </Menubar>
      {onClear && active ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={onClear}
          className="text-muted-foreground pointer-coarse:h-11"
        >
          {clearLabel}
        </Button>
      ) : null}
    </div>
  );
}
