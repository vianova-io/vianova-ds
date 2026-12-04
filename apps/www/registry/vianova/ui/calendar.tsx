"use client"

import * as React from "react"
import {
  DayPicker,
  defaultDateLib,
  getDefaultClassNames,
  type DayButton,
  type Locale,
} from "react-day-picker"

import { cn } from "@/registry/vianova/lib/utils"
import { Button, buttonVariants } from "@/registry/vianova/ui/button"
import { ChevronLeftIcon, ChevronRightIcon, ChevronDownIcon } from "lucide-react"

/**
 * How wide the year dropdown reaches when the caller sets no bounds.
 *
 * Ten calendar years back through the end of next year. react-day-picker's own
 * default is 100 years back, which is 101 `<option>` nodes in the prerendered
 * HTML and a list nobody can scan -- VIA-1987 asked for 2020, and a client had
 * to scroll past 1926 to find it.
 */
const YEARS_BACK = 9
const YEARS_FORWARD = 1

/**
 * Navigation bounds, defaulted here rather than left to react-day-picker.
 *
 * Two things make this less trivial than it looks:
 *
 *   - The docs site is a static export, so these are baked at build time and
 *     recomputed in the visitor's browser. Aligning them to whole years means
 *     the value is constant for a calendar year, so the only build/visit pair
 *     that can disagree is one straddling 1 January. Surfaces that must be
 *     exactly reproducible -- the examples, and so the visual baselines -- pass
 *     `startMonth`/`endMonth` explicitly.
 *   - A month the caller PINNED only ever WIDENS the window. `getInitialMonth`
 *     clamps `defaultMonth` up to `navStart` without saying so, and
 *     `date-compare-panel` feeds it a saved period -- the 2020 range from the
 *     bug report. Bounding the years without widening would have made the very
 *     period this change exists to reach unreachable.
 */
function navBounds(
  startMonth: Date | undefined,
  endMonth: Date | undefined,
  anchor: Date,
  pinned: Date
) {
  const start =
    startMonth ??
    new Date(
      Math.min(
        +new Date(anchor.getFullYear() - YEARS_BACK, 0, 1),
        +new Date(pinned.getFullYear(), pinned.getMonth(), 1)
      )
    )
  const end =
    endMonth ??
    new Date(
      Math.max(
        +new Date(anchor.getFullYear() + YEARS_FORWARD, 11, 31),
        +new Date(pinned.getFullYear(), pinned.getMonth() + 1, 0)
      )
    )
  return [start, end] as const
}

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = "dropdown",
  buttonVariant = "ghost",
  locale,
  formatters,
  components,
  startMonth,
  endMonth,
  ...props
}: React.ComponentProps<typeof DayPicker> & {
  buttonVariant?: React.ComponentProps<typeof Button>["variant"]
}) {
  const defaultClassNames = getDefaultClassNames()

  const anchor = props.today ?? new Date()
  const [navStart, navEnd] = navBounds(
    startMonth,
    endMonth,
    anchor,
    props.month ?? props.defaultMonth ?? anchor
  )

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn(
        "group/calendar bg-background p-2 [--cell-radius:var(--radius-md)] [--cell-size:--spacing(7)] in-data-[slot=card-content]:bg-transparent in-data-[slot=popover-content]:bg-transparent",
        String.raw`rtl:**:[.rdp-button\_next>svg]:rotate-180`,
        String.raw`rtl:**:[.rdp-button\_previous>svg]:rotate-180`,
        className
      )}
      captionLayout={captionLayout}
      startMonth={navStart}
      endMonth={navEnd}
      locale={locale}
      formatters={{
        // `dateLib.format`, not `toLocaleString`: the latter resolves to the
        // RUNTIME locale when no `locale` is passed -- en-US on the build box,
        // whatever the browser is set to in the visitor's -- which on a static
        // export is a hydration mismatch on every calendar. Now that dropdown
        // is the default caption, that would be the default path. Same short
        // month names, taken from the date-fns locale OBJECT instead.
        formatMonthDropdown: (month, dateLib = defaultDateLib) =>
          dateLib.format(month, "LLL"),
        ...formatters,
      }}
      classNames={{
        root: cn("w-fit", defaultClassNames.root),
        months: cn(
          "relative flex flex-col gap-4 md:flex-row",
          defaultClassNames.months
        ),
        month: cn("flex w-full flex-col gap-4", defaultClassNames.month),
        nav: cn(
          "absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1",
          defaultClassNames.nav
        ),
        // `size-7`, not `size-(--cell-size)`, and the difference is a bug fix.
        //
        // tailwind-merge cannot parse Tailwind v4's `(--custom-property)`
        // shorthand, so it does not recognise `size-(--cell-size)` as a height
        // and leaves `buttonVariants`' own `h-9` in place. Tailwind then emits
        // `h-*` after `size-*`, so `h-9` won and these buttons rendered 36px
        // tall and 28px wide -- not even square, and hanging 8px below a 28px
        // caption row. Nothing showed it while the caption was plain text;
        // giving the month and year chrome put the two side by side.
        //
        // `size-7` is the same 28px -- the root sets `--cell-size` to
        // `--spacing(7)` -- but on the standard scale, which tailwind-merge
        // does understand, so `h-9` is dropped. KEEP THE TWO IN STEP: if
        // `--cell-size` moves off `--spacing(7)`, this has to move with it.
        button_previous: cn(
          buttonVariants({ variant: buttonVariant }),
          "size-7 p-0 select-none aria-disabled:opacity-50",
          defaultClassNames.button_previous
        ),
        button_next: cn(
          buttonVariants({ variant: buttonVariant }),
          "size-7 p-0 select-none aria-disabled:opacity-50",
          defaultClassNames.button_next
        ),
        month_caption: cn(
          "flex h-(--cell-size) w-full items-center justify-center px-(--cell-size)",
          defaultClassNames.month_caption
        ),
        dropdowns: cn(
          // `tabular-nums` is the width guard that matters: short month names
          // are all one width, but proportional figures are not, so the year
          // box would jump as you scrub -- which is the whole interaction.
          "flex h-(--cell-size) w-full items-center justify-center gap-1 text-sm font-medium tabular-nums",
          defaultClassNames.dropdowns
        ),
        dropdown_root: cn(
          // The month and year are native `<select>`s rendered at `opacity-0`
          // over this span. Until it had chrome, the only thing on screen was
          // the caption text, so four client orgs read it as a label and used
          // the arrows instead -- dozens of clicks each, back to 2020
          // (VIA-1987). The chrome goes HERE, not on `caption_label`: this is
          // the one box that can `:has()` the select, so the border and the
          // focus ring paint on the same rectangle.
          //
          // `inline-flex` is load-bearing. rdp renders this as a `<span>`, and
          // a border, a height and a background do nothing useful on an inline
          // box.
          //
          // Surface and ring are the house recipe for exactly this shape --
          // chrome around a native select -- taken from `native-select.tsx`
          // rather than reinvented.
          //
          // `pl-2 pr-1.5` -- asymmetric, like `native-select`'s `pl-3 pr-8`,
          // and for the same reason: the label is what must not sit against
          // the border, and a chevron reads fine nearer the edge than text
          // does. It doubles the label's old 4px without spending the room
          // twice.
          //
          // The room is genuinely scarce. `month_caption` is `w-full` minus
          // `px-(--cell-size)` either side -- 28px reserved for each arrow,
          // which is a hard floor, because `nav` is absolutely positioned on
          // top and an overlapping chip would have its clicks swallowed by the
          // arrow. That leaves 140px for both chips at the grid's natural
          // 196px. Symmetric `px-2` needed 147 and widened the whole calendar;
          // `aspect-square` on the day cells means a wider grid is also a
          // taller one, so this is not a free 7px.
          "relative inline-flex h-(--cell-size) items-center rounded-(--cell-radius) border border-input bg-transparent pl-2 pr-1.5 transition-colors hover:bg-muted has-[>select:focus-visible]:border-ring has-[>select:focus-visible]:ring-3 has-[>select:focus-visible]:ring-ring/50 has-[>select:disabled]:pointer-events-none has-[>select:disabled]:opacity-50 dark:bg-input/30 dark:hover:bg-input/50",
          defaultClassNames.dropdown_root
        ),
        dropdown: cn(
          // `outline-none` because the select is invisible: the UA outline
          // paints nothing a person can see, but `focus-ring.spec.ts` still
          // measures it as ring reach on the focused element and then audits
          // it for clipping. The ring a person sees is on the root above.
          "absolute inset-0 bg-popover opacity-0 outline-none",
          defaultClassNames.dropdown
        ),
        caption_label: cn(
          "font-medium select-none",
          captionLayout === "label"
            ? "text-sm"
            : "flex items-center gap-1 text-sm [&>svg]:size-3.5 [&>svg]:text-muted-foreground",
          defaultClassNames.caption_label
        ),
        month_grid: cn("w-full border-collapse", defaultClassNames.month_grid),
        weekdays: cn("flex", defaultClassNames.weekdays),
        weekday: cn(
          "flex-1 rounded-(--cell-radius) text-[0.8rem] font-normal text-muted-foreground select-none",
          defaultClassNames.weekday
        ),
        week: cn("mt-2 flex w-full", defaultClassNames.week),
        week_number_header: cn(
          "w-(--cell-size) select-none",
          defaultClassNames.week_number_header
        ),
        week_number: cn(
          // The width is stated rather than left to the inner div, so the
          // column matches its header whatever the cell happens to contain.
          "w-(--cell-size) text-[0.8rem] text-muted-foreground select-none",
          defaultClassNames.week_number
        ),
        day: cn(
          "group/day relative aspect-square h-full w-full rounded-(--cell-radius) p-0 text-center select-none [&:last-child[data-selected=true]_button]:rounded-r-(--cell-radius)",
          props.showWeekNumber
            ? "[&:nth-child(2)[data-selected=true]_button]:rounded-l-(--cell-radius)"
            : "[&:first-child[data-selected=true]_button]:rounded-l-(--cell-radius)",
          defaultClassNames.day
        ),
        range_start: cn(
          "relative isolate z-0 rounded-l-(--cell-radius) bg-muted after:absolute after:inset-y-0 after:right-0 after:w-4 after:bg-muted",
          defaultClassNames.range_start
        ),
        range_middle: cn("rounded-none", defaultClassNames.range_middle),
        range_end: cn(
          "relative isolate z-0 rounded-r-(--cell-radius) bg-muted after:absolute after:inset-y-0 after:left-0 after:w-4 after:bg-muted",
          defaultClassNames.range_end
        ),
        today: cn(
          "rounded-(--cell-radius) bg-muted text-foreground data-[selected=true]:rounded-none",
          defaultClassNames.today
        ),
        outside: cn(
          "text-muted-foreground aria-selected:text-muted-foreground",
          defaultClassNames.outside
        ),
        disabled: cn(
          "text-muted-foreground opacity-50",
          defaultClassNames.disabled
        ),
        hidden: cn("invisible", defaultClassNames.hidden),
        ...classNames,
      }}
      components={{
        Root: ({ className, rootRef, ...props }) => {
          return (
            <div
              data-slot="calendar"
              ref={rootRef}
              className={cn(className)}
              {...props}
            />
          )
        },
        Chevron: ({ className, orientation, ...props }) => {
          if (orientation === "left") {
            return (
              <ChevronLeftIcon className={cn("size-4", className)} {...props} />
            )
          }

          if (orientation === "right") {
            return (
              <ChevronRightIcon className={cn("size-4", className)} {...props} />
            )
          }

          return (
            <ChevronDownIcon className={cn("size-4", className)} {...props} />
          )
        },
        DayButton: ({ ...props }) => (
          <CalendarDayButton locale={locale} {...props} />
        ),
        // A row header, so `th`, not `td`.
        //
        // react-day-picker hands this `week`, `scope="row"` and
        // `role="rowheader"`. Spreading all of it onto a `td` put the week
        // OBJECT on a DOM attribute (`week="[object Object]"`) and `scope` on
        // an element that cannot carry it, which is why `week` is pulled out
        // here. rdp's own WeekNumber renders a `th` for the same reason.
        //
        // Nothing caught this because nothing used `showWeekNumber`: the axe
        // rules that would have (`scope-attr-valid`, `aria-allowed-role`) are
        // best-practice-tagged, and the crawl filters to wcag2a/2aa/21a/21aa.
        WeekNumber: ({ week: _week, children, ...props }) => {
          return (
            <th {...props}>
              <div className="flex size-(--cell-size) items-center justify-center text-center">
                {children}
              </div>
            </th>
          )
        },
        ...components,
      }}
      {...props}
    />
  )
}

function CalendarDayButton({
  className,
  day,
  modifiers,
  locale,
  ...props
}: React.ComponentProps<typeof DayButton> & { locale?: Partial<Locale> }) {
  const defaultClassNames = getDefaultClassNames()

  const ref = React.useRef<HTMLButtonElement>(null)
  React.useEffect(() => {
    if (modifiers.focused) ref.current?.focus()
  }, [modifiers.focused])

  return (
    <Button
      ref={ref}
      variant="ghost"
      size="icon"
      data-day={day.date.toLocaleDateString(locale?.code)}
      data-selected-single={
        modifiers.selected &&
        !modifiers.range_start &&
        !modifiers.range_end &&
        !modifiers.range_middle
      }
      data-range-start={modifiers.range_start}
      data-range-end={modifiers.range_end}
      data-range-middle={modifiers.range_middle}
      className={cn(
        "relative isolate z-10 flex aspect-square size-auto w-full min-w-(--cell-size) flex-col gap-1 border-0 leading-none font-normal group-data-[focused=true]/day:relative group-data-[focused=true]/day:z-10 group-data-[focused=true]/day:border-ring group-data-[focused=true]/day:ring-[3px] group-data-[focused=true]/day:ring-ring/50 data-[range-end=true]:rounded-(--cell-radius) data-[range-end=true]:rounded-r-(--cell-radius) data-[range-end=true]:bg-primary data-[range-end=true]:text-primary-foreground data-[range-middle=true]:rounded-none data-[range-middle=true]:bg-muted data-[range-middle=true]:text-foreground data-[range-start=true]:rounded-(--cell-radius) data-[range-start=true]:rounded-l-(--cell-radius) data-[range-start=true]:bg-primary data-[range-start=true]:text-primary-foreground data-[selected-single=true]:bg-primary data-[selected-single=true]:text-primary-foreground dark:hover:text-foreground [&>span]:text-xs [&>span]:opacity-70",
        defaultClassNames.day,
        className
      )}
      {...props}
    />
  )
}

export { Calendar, CalendarDayButton }
