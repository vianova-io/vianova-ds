"use client"

import { Tabs as TabsPrimitive } from "@base-ui/react/tabs"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/vianova/lib/utils"

function Tabs({
  className,
  orientation = "horizontal",
  ...props
}: TabsPrimitive.Root.Props) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      className={cn(
        "group/tabs flex gap-2 data-[orientation=horizontal]:flex-col",
        className
      )}
      {...props}
    />
  )
}

const tabsListVariants = cva(
  "group/tabs-list inline-flex items-center justify-center rounded-lg p-[3px] text-muted-foreground group-data-[orientation=horizontal]/tabs:h-8 group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col data-[variant=line]:rounded-none",
  {
    variants: {
      variant: {
        default: "bg-muted",
        line: "gap-1 bg-transparent",
      },
      /**
       * Whether the row spans the space it is given.
       *
       * A tab row hugs its labels by default: a switcher the width of a page
       * reads as a navigation bar, and the eye has to travel to find the
       * second tab. `fill` is for the rows that genuinely own their width --
       * a panel, a dialog, a sheet -- where a hugging row leaves the strip of
       * `bg-muted` ragged against the panel's edge.
       *
       * Filling only changes the row. Each tab already carries `flex-1`, so
       * they take an equal share of it and keep their labels centred, and no
       * label wraps: a tab is `whitespace-nowrap`.
       *
       * `w-auto`, not `w-full`, and the difference is not cosmetic. The row
       * is always a flex item of `Tabs`, so `auto` stretches it to the line
       * MINUS its own margins. `w-full` is 100% of the parent and knows
       * nothing about them -- and the one row in the house that fills sits
       * inside `mx-4`, so it would have hung two rem over its panel.
       */
      fill: {
        true: "w-auto",
        false: "w-fit",
      },
    },
    defaultVariants: {
      variant: "default",
      fill: false,
    },
  }
)

function TabsList({
  className,
  variant = "default",
  fill = false,
  activateOnFocus = true,
  ...props
}: TabsPrimitive.List.Props & VariantProps<typeof tabsListVariants>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      data-fill={fill ? "" : undefined}
      activateOnFocus={activateOnFocus}
      className={cn(tabsListVariants({ variant, fill }), className)}
      {...props}
    />
  )
}

function TabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        // `flex-1` with no `min-w-0`, deliberately. A flex item's floor is its
        // own content, and that floor is what keeps the two widths honest: a
        // FILLED row has width to spare, so every tab clears its floor and the
        // shares come out equal, while a HUGGING row is exactly as wide as its
        // labels, so the floor is all that stops `flex-basis: 0` from carving
        // it into equal slices and clipping the longest word. Measured: adding
        // `min-w-0` squeezed a 81px "Operators" tab to 63px.
        "relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-1.5 py-0.5 text-sm font-medium whitespace-nowrap text-foreground/60 transition-all group-data-[orientation=vertical]/tabs:w-full group-data-[orientation=vertical]/tabs:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 has-data-[icon=inline-end]:pr-1 has-data-[icon=inline-start]:pl-1 aria-disabled:pointer-events-none aria-disabled:opacity-50 dark:text-muted-foreground dark:hover:text-foreground group-data-[variant=default]/tabs-list:data-active:shadow-sm group-data-[variant=line]/tabs-list:data-active:shadow-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        "group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-active:bg-transparent dark:group-data-[variant=line]/tabs-list:data-active:border-transparent dark:group-data-[variant=line]/tabs-list:data-active:bg-transparent",
        "data-active:bg-background data-active:text-foreground dark:data-active:border-input dark:data-active:bg-input/30 dark:data-active:text-foreground",
        "after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-[orientation=horizontal]/tabs:after:inset-x-0 group-data-[orientation=horizontal]/tabs:after:bottom-[-5px] group-data-[orientation=horizontal]/tabs:after:h-0.5 group-data-[orientation=vertical]/tabs:after:inset-y-0 group-data-[orientation=vertical]/tabs:after:-right-1 group-data-[orientation=vertical]/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:data-active:after:opacity-100",
        className
      )}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: TabsPrimitive.Panel.Props) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      className={cn("flex-1 text-sm outline-none", className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
