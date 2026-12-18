"use client";

import * as React from "react";
import { RotateCcw, Settings2 } from "lucide-react";

import { cn } from "@/registry/vianova/lib/utils";
import { Button } from "@/registry/vianova/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/vianova/ui/dropdown-menu";

/** A column a list can show or hide. */
export type ViewColumn = {
  id: string;
  label: string;
  /** Always shown: the list cannot be read without it. Listed, but disabled. */
  locked?: boolean;
};

/** How a list writes its dates: how long ago, or the day and time. */
export type DateDisplay = "relative" | "exact";

/** How much of itself a row shows: one line, or every line it has. */
export type Density = "compact" | "expanded";

/** A field a list can be gathered by. */
export type GroupOption = { id: string; label: string };

/** What `grouping` holds when the list is one run of rows. */
export const UNGROUPED = "none";

/**
 * How one person wants to look at one list, and the menu that sets it.
 *
 * The first version of this was a lone button that turned tick boxes on. It
 * read as odd, and it was: a control with one job, at the end of a toolbar,
 * with nothing to say what else might live there. Three things belong
 * together because they are the same kind of thing -- none of them changes
 * the data, all of them change how this reader sees it:
 *
 * - **Select rows.** Tick boxes are a column a list pays for on every row for
 *   something it is occasionally used for, so they are off until asked for.
 * - **Columns.** Which ones are worth their width depends on the job. Someone
 *   checking who gets an alert does not need to know who made it.
 * - **Dates.** An age is right for scanning what is recent and wrong for an
 *   audit, where "3 d ago" has to be turned back into a date. The reader
 *   knows which they are doing; the list does not.
 * - **Grouping.** The same rows, gathered by a field. It answers "how many of
 *   these are mine" without a second screen, and it is a view and not a
 *   filter: nothing leaves the list, it only arrives in piles.
 * - **Density.** Whether a row shows its second line. Expanded is for reading
 *   a few, compact for scanning many, and both are the same rows -- which is
 *   why this is here and not a pair of tabs over the table.
 *
 * A menu and not a popover of form controls, because every item is a single
 * toggle or a single choice and the menu roles say exactly that. It stays
 * open while items are ticked, so three columns are three presses and not
 * three trips.
 *
 * Locked columns are listed and disabled rather than left out, as
 * `ColumnManager` does, so the menu always matches the table and nobody
 * hunts for a column that was quietly withheld.
 */
export function TableSettings({
  columns,
  hidden,
  onToggleColumn,
  selecting,
  onSelectingChange,
  dates,
  onDatesChange,
  grouping,
  groupOptions,
  onGroupingChange,
  density,
  onDensityChange,
  changed,
  onReset,
  label = "Table settings",
  className,
}: {
  columns?: ViewColumn[];
  /** Ids of the columns not shown. */
  hidden?: ReadonlySet<string>;
  onToggleColumn?: (id: string, visible: boolean) => void;
  /** Omit both to leave row selection out, for a list with no bulk action. */
  selecting?: boolean;
  onSelectingChange?: (selecting: boolean) => void;
  /** Omit both for a list with no dates in it. */
  dates?: DateDisplay;
  onDatesChange?: (dates: DateDisplay) => void;
  /** The field the rows are gathered by, or `UNGROUPED`. */
  grouping?: string;
  /** The fields worth gathering by. Omit, with the two above, for no grouping. */
  groupOptions?: GroupOption[];
  onGroupingChange?: (id: string) => void;
  /** Omit both for a list whose rows are one line whatever happens. */
  density?: Density;
  onDensityChange?: (density: Density) => void;
  /** Anything differs from how the list opens. Marks the button. */
  changed?: boolean;
  onReset?: () => void;
  /** Names the button. It has no visible text. */
  label?: string;
  className?: string;
}) {
  const hasSelection = selecting !== undefined && onSelectingChange;
  const hasColumns = columns && columns.length > 0 && onToggleColumn;
  const hasDates = dates !== undefined && onDatesChange;
  const hasGrouping =
    grouping !== undefined &&
    groupOptions &&
    groupOptions.length > 0 &&
    onGroupingChange;
  const hasDensity = density !== undefined && onDensityChange;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="icon"
            aria-label={changed ? `${label}, changed` : label}
            title={label}
            data-slot="table-settings"
            className={cn("relative", className)}
          />
        }
      >
        <Settings2 />
        {/* Says the list is not as it opens -- a column is hidden, the boxes
            are on. Without it, a missing column looks like missing data. */}
        {changed ? (
          <span
            aria-hidden
            className="bg-primary ring-background absolute -top-0.5 -right-0.5 size-2 rounded-full ring-2"
          />
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {hasSelection ? (
          <>
            <DropdownMenuGroup>
              <DropdownMenuLabel>Rows</DropdownMenuLabel>
              <DropdownMenuCheckboxItem
                checked={selecting}
                onCheckedChange={(next) => onSelectingChange(Boolean(next))}
              >
                Select rows
              </DropdownMenuCheckboxItem>
            </DropdownMenuGroup>
            {hasColumns || hasDates ? <DropdownMenuSeparator /> : null}
          </>
        ) : null}

        {hasColumns ? (
          <>
            <DropdownMenuGroup>
              <DropdownMenuLabel>Columns</DropdownMenuLabel>
              {columns.map((column) => (
                <DropdownMenuCheckboxItem
                  key={column.id}
                  checked={column.locked || !hidden?.has(column.id)}
                  disabled={column.locked}
                  onCheckedChange={(next) =>
                    onToggleColumn(column.id, Boolean(next))
                  }
                >
                  {column.label}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuGroup>
            {hasGrouping || hasDensity || hasDates ? (
              <DropdownMenuSeparator />
            ) : null}
          </>
        ) : null}

        {hasGrouping ? (
          <>
            <DropdownMenuRadioGroup
              value={grouping}
              onValueChange={(value: string) => onGroupingChange(value)}
            >
              <DropdownMenuLabel>Group by</DropdownMenuLabel>
              {/* The off switch is a value in the list, not a separate row:
                  grouping is one choice with one answer at a time, and "no
                  grouping" is one of the answers. */}
              <DropdownMenuRadioItem value={UNGROUPED}>
                Nothing
              </DropdownMenuRadioItem>
              {groupOptions.map((option) => (
                <DropdownMenuRadioItem key={option.id} value={option.id}>
                  {option.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            {hasDensity || hasDates ? <DropdownMenuSeparator /> : null}
          </>
        ) : null}

        {hasDensity ? (
          <>
            <DropdownMenuRadioGroup
              value={density}
              onValueChange={(value: string) =>
                onDensityChange(value as Density)
              }
            >
              <DropdownMenuLabel>Rows</DropdownMenuLabel>
              <DropdownMenuRadioItem value="compact">
                Compact
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="expanded">
                Expanded
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
            {hasDates ? <DropdownMenuSeparator /> : null}
          </>
        ) : null}

        {hasDates ? (
          // The label goes INSIDE the radio group: Base UI's GroupLabel
          // labels the group it is in, and throws without one around it.
          <DropdownMenuRadioGroup
            value={dates}
            onValueChange={(value: string) =>
              onDatesChange(value as DateDisplay)
            }
          >
            <DropdownMenuLabel>Dates</DropdownMenuLabel>
            <DropdownMenuRadioItem value="relative">
              How long ago
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="exact">
              Date and time
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        ) : null}

        {onReset ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled={!changed} onClick={onReset}>
              <RotateCcw />
              Reset view
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * The state behind `TableSettings`, for a list that owns its own view.
 *
 * Held per list and per visit: this is how somebody wants to look right now,
 * not a saved preference. A host that wants it remembered keeps the three
 * values itself and passes them to `TableSettings` directly.
 *
 * The split is deliberate, and `useStickyState` is the other half of it:
 * Grouping and density live here with the rest: both are ways of looking,
 * both are cheap to undo, and both are forgotten between visits for the same
 * reason a hidden column is.
 *
 * **filters persist, the view does not.** A reader who filtered to one
 * operator and came back expects that filter still on — two cities asked for
 * it — while one who hid a column for a minute does not expect the column
 * gone tomorrow. Which columns are showing is also the kind of state that
 * strands somebody: a column hidden last month and forgotten is a column they
 * will swear the table never had.
 */
export function useTableView(
  columns: ViewColumn[],
  {
    selection = false,
    dates: withDates = false,
    groups,
    density: withDensity = false,
    defaultDensity = "expanded",
    defaultHidden,
  }: {
    selection?: boolean;
    dates?: boolean;
    /** The fields this list can be gathered by. Omit for no grouping. */
    groups?: GroupOption[];
    density?: boolean;
    defaultDensity?: Density;
    /**
     * Columns the list opens without, by id.
     *
     * For a table that is narrower in one place than another: the column is
     * still in the menu and one tick away, and "as it opens" -- what the dot
     * on the button measures and what Reset goes back to -- means with these
     * off. Read once, like every other default here.
     */
    defaultHidden?: readonly string[];
  } = {},
) {
  const [selecting, setSelecting] = React.useState(false);
  const [opensWithout] = React.useState<ReadonlySet<string>>(
    () => new Set(defaultHidden),
  );
  const [hidden, setHidden] = React.useState<ReadonlySet<string>>(opensWithout);
  const [dates, setDates] = React.useState<DateDisplay>("relative");
  const [grouping, setGrouping] = React.useState<string>(UNGROUPED);
  const [density, setDensity] = React.useState<Density>(defaultDensity);

  const changed =
    selecting ||
    hidden.size !== opensWithout.size ||
    [...hidden].some((id) => !opensWithout.has(id)) ||
    dates !== "relative" ||
    grouping !== UNGROUPED ||
    density !== defaultDensity;

  return {
    /** Tick boxes are showing. Always false without `selection`. */
    selecting: selection && selecting,
    dates,
    /** The field the rows are gathered by. `UNGROUPED` when they are not. */
    grouping: groups ? grouping : UNGROUPED,
    density: withDensity ? density : defaultDensity,
    /** Whether a column is on screen. */
    shows: (id: string) => !hidden.has(id),
    /** Spread onto `TableSettings`. */
    settings: {
      columns,
      hidden,
      onToggleColumn: (id: string, visible: boolean) =>
        setHidden((current) => {
          const next = new Set(current);
          if (visible) next.delete(id);
          else next.add(id);
          return next;
        }),
      ...(selection ? { selecting, onSelectingChange: setSelecting } : {}),
      ...(withDates ? { dates, onDatesChange: setDates } : {}),
      ...(groups
        ? { grouping, groupOptions: groups, onGroupingChange: setGrouping }
        : {}),
      ...(withDensity ? { density, onDensityChange: setDensity } : {}),
      changed,
      onReset: () => {
        setSelecting(false);
        setHidden(opensWithout);
        setDates("relative");
        setGrouping(UNGROUPED);
        setDensity(defaultDensity);
      },
    },
  };
}
