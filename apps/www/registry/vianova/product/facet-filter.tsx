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
  icon: Icon = ListFilter,
  options,
  value,
  onValueChange,
  allLabel = "All",
  noneLabel = "None",
  selectAllLabel = "Select all",
  exhaustive = false,
  scope,
  searchThreshold = 12,
  align = "start",
  className,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "value" | "onChange"> & {
  /** The field, named as a reader would say it: "Operator", "Status". */
  label: string;
  /**
   * The mark on the button. A row of these filters reads faster when each
   * field wears its own icon than when four identical funnels sit above four
   * different words -- the funnel says "a filter", which the row already
   * said. One filter alone keeps the default, because there is no row for it
   * to be told apart in.
   */
  icon?: React.ElementType;
  options: readonly FacetFilterOption[];
  /** The chosen values. Empty means every one of them. */
  value: readonly string[];
  onValueChange: (next: string[]) => void;
  /** What a whole selection is called, in the trigger and the top row. */
  allLabel?: string;
  /** What an empty selection is called. Only read when `exhaustive`. */
  noneLabel?: string;
  /**
   * The row that holds every value at once. Only read when `exhaustive`,
   * where it is a two-way box rather than the state `allLabel` reports.
   */
  selectAllLabel?: string;
  /**
   * Hold the selection in full, rather than treating empty as everything.
   *
   * The short way round cannot say "none". That is fine for a facet that
   * only ever narrows, and wrong for one over a table where hiding every
   * value of a field is a thing a reader does on purpose -- unticking the
   * last operator should empty the list, not quietly restore all six. In
   * this mode `value` names every chosen option, the trigger reads All at
   * `options.length` and None at nought, and the menu offers both in one
   * press.
   */
  exhaustive?: boolean;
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

  const searching = searchable && query.trim().length > 0;

  /* Boxes are for the mode that holds a set: every value really is ticked, so
     an empty box means that value is off and a reader can act on it. Under
     `empty means all` the rows sit unticked while the filter is off, and
     drawing fourteen empty boxes under a ticked `All` would state the
     contradiction that convention quietly lives with. There the tick stays a
     tick -- a report, not a control. */
  const boxes = exhaustive;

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

  /*
   * Judged against the options on offer, not against the length of `value`.
   *
   * A held selection outlives the menu: a list of zones keeps every zone a
   * city has, while the menu only offers the ones something happened in
   * today. Comparing lengths called that filter narrowed when it was holding
   * everything, which lit Clear on a bar nobody had touched. Where `value`
   * holds nothing but what the menu offers -- the ordinary case -- this is
   * the same test as before.
   */
  const on = options.filter((option) => value.includes(option.value));
  const whole = exhaustive && on.length === options.length;
  const empty = exhaustive ? on.length === 0 : false;
  const quiet = exhaustive ? whole : value.length === 0;
  /* Part-way: some on, not all. The dash is for this and not for `whole` --
     a full box is a full set, which is what every checkbox anywhere says. */
  const part = boxes && !whole && !empty;
  /* Only an exhaustive facet is judged against the options; a narrowing one
     keeps counting what it was given, stale entries included. */
  const counted = exhaustive ? on.map((option) => option.value) : value;

  /* In the menu's order, not the order they were ticked: a button whose
     words rearrange themselves as a reader works down the list is a button
     they have to re-read every time. */
  const names = counted.map(
    (chosen) => options.find((o) => o.value === chosen)?.label ?? chosen,
  );

  /*
   * The first value and a tally, never a tally alone.
   *
   * A trigger reading "3" is the thing Baymard found users could not act on:
   * to learn WHICH three they had to open the menu, which is the work the
   * trigger exists to save. "Open report +2" fits the same width and answers
   * most of the question; the full list is a hover and a screen reader away.
   */
  const text = whole
    ? allLabel
    : empty
      ? noneLabel
      : !exhaustive && value.length === 0
        ? allLabel
        : names.length === 1
          ? names[0]!
          : `${names[0]} +${names.length - 1}`;

  /* Said in full, because audio has no hover. Four is where a spoken list
     stops being a list and starts being a recitation. */
  const spoken =
    names.length > 4
      ? `${names.slice(0, 4).join(", ")} and ${names.length - 4} more`
      : names.join(", ");
  const full = whole || empty || names.length === 0 ? text : spoken;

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
            aria-label={`${label}: ${full}`}
            /* The same list for a pointer. Only where it says something the
               button does not already say in full. */
            title={names.length > 1 ? `${label}: ${spoken}` : undefined}
            {...props}
          />
        }
      >
        <Icon data-icon="inline-start" />
        {label}
        <span
          className={cn(
            /* Wider than it was: "Open report +2" is the point of the change
               above, and 112px cut it to "Open repor…". */
            "max-w-40 truncate",
            quiet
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

        {/*
         * Both ends in one press. Ticking eight boxes to see eight things, or
         * unticking eight to see none, is the work these rows exist to take
         * off the reader, and it is the move a long menu invites most often.
         *
         * Gone while a search term is being typed, which is Dell's rule and
         * the only safe one. These rows mean every value of the field, and
         * the list under them is showing three of forty: a reader who presses
         * All having typed "park" is asking about the three in front of them,
         * and would be handed all forty without being told. Scoping the rows
         * to the matches instead reads no better -- a row called All that
         * leaves most values untouched is the same lie the other way round.
         * So the rows wait until the list is whole again.
         */}
        {searching ? null : (
          <>
            <DropdownMenuGroup>
              {/* Ticked, it empties; unticked or part-way, it fills. Which is
                  the whole argument for drawing a box here: a reader who can
                  SEE the tick as a tick reaches for it to turn the set off,
                  and never needs a row of prose telling them they may.

                  Part-way counts as unticked, so from three-of-fourteen the
                  way to none is fill-then-empty. Two presses, both obvious,
                  rather than one press whose direction you have to guess --
                  which is the thing four design systems disagree about. */}
              <DropdownMenuCheckboxItem
                indicator={boxes ? "checkbox" : "check"}
                mixed={part}
                /* Spread, not `aria-checked={... : undefined}`: an undefined
                   prop still lands on the element and wipes the attribute
                   Base UI had computed, leaving a checkbox that reports no
                   state at all. */
                {...(part ? { "aria-checked": "mixed" as const } : {})}
                checked={exhaustive ? whole : value.length === 0}
                onCheckedChange={(next) =>
                  onValueChange(
                    !exhaustive ? [] : next ? options.map((o) => o.value) : [],
                  )
                }
              >
                {boxes ? selectAllLabel : allLabel}
              </DropdownMenuCheckboxItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
          </>
        )}

        <DropdownMenuGroup className="max-h-72 overflow-y-auto">
          {shown.length === 0 ? (
            <p className="text-muted-foreground px-2 py-1.5 text-sm">
              No {label.toLowerCase()} matches.
            </p>
          ) : (
            shown.map((option) => (
              <DropdownMenuCheckboxItem
                key={option.value}
                indicator={boxes ? "checkbox" : "check"}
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
