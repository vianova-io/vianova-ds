"use client";

import * as React from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import {
  Check,
  ChevronsUpDown,
  Menu,
  Monitor,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Palette,
  Sun,
} from "lucide-react";

import {
  useViewport,
  type Viewport,
} from "@/registry/vianova/hooks/use-viewport";
import { cn } from "@/registry/vianova/lib/utils";
import {
  Avatar,
  type AvatarColor,
  AvatarFallback,
  AvatarImage,
} from "@/registry/vianova/ui/avatar";
import { Button } from "@/registry/vianova/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/vianova/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/registry/vianova/ui/popover";
import { Separator } from "@/registry/vianova/ui/separator";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/registry/vianova/ui/toggle-group";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/registry/vianova/ui/tooltip";

/* -------------------------------------------------------------------------- */
/* The two axes                                                                 */
/* -------------------------------------------------------------------------- */

function remember(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* Ignore: the preference simply does not persist. */
  }
}

export type NavRailState = {
  collapsed: boolean;
  toggle: () => void;
  canToggle: boolean;
  viewport: Viewport;
  hidden: boolean;
  canHide: boolean;
  toggleHidden: () => void;
};

/**
 * The rail's state, which is two questions and not one.
 *
 * **Width.** Collapsing narrows the rail from 256 to 64 and turns every label
 * into a tooltip. One preference for the whole product, so moving between
 * screens does not change the layout under the reader. It only applies where
 * there is a choice: between 640 and 1023px the labels cost more width than a
 * map can spare, so the rail is the icon strip whatever was last picked --
 * and `canToggle` says so, which is what hides the collapse control and stops
 * ⌘B from doing nothing visible.
 *
 * **Visibility.** Hiding takes the rail off the screen entirely, and it is
 * per context rather than one switch for the product: putting the rail away
 * is a judgement about one workspace -- a map wants the width, a capped list
 * does not -- and carrying that judgement everywhere would be guessing. Pass
 * a `hideKey` to turn the axis on; without one there is no hiding, which is
 * the right answer wherever the rail is the only way out of where you are.
 *
 * Hidden means unmounted, not width zero. A rail carries popovers and
 * sometimes a drag-and-drop list, and leaving those behind a zero width is
 * how an invisible drop target or a stray focus stop survives.
 *
 * Using the hook is optional. A rail that is only ever an icon strip -- the
 * shape this pattern shipped as -- needs none of it and can keep passing
 * nothing at all.
 */
export function useNavRail({
  collapseKey = "vianova:nav-rail-collapsed",
  hideKey,
  hiddenStoreKey = "vianova:nav-rail-hidden",
}: {
  /** Where the width preference is kept between visits. */
  collapseKey?: string;
  /** The context whose visibility is remembered, e.g. a workspace id. */
  hideKey?: string;
  /** Where the per-context visibility map is kept. */
  hiddenStoreKey?: string;
} = {}): NavRailState {
  const viewport = useViewport();
  const [preference, setPreference] = React.useState(true);
  const [hiddenFor, setHiddenFor] = React.useState<Record<string, true>>({});

  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem(collapseKey);
      if (saved !== null) setPreference(saved === "1");
      const raw = window.localStorage.getItem(hiddenStoreKey);
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const out: Record<string, true> = {};
        for (const [key, on] of Object.entries(
          parsed as Record<string, unknown>,
        )) {
          if (on) out[key] = true;
        }
        setHiddenFor(out);
      }
    } catch {
      /* Private browsing, or not JSON: the defaults are a fine place to start. */
    }
  }, [collapseKey, hiddenStoreKey]);

  const canToggle = viewport === "desktop";

  const toggle = React.useCallback(() => {
    setPreference((was) => {
      remember(collapseKey, was ? "0" : "1");
      return !was;
    });
  }, [collapseKey]);

  /*
   * On a phone the rail belongs in a drawer behind the host's own menu
   * button, so there is nothing left for a second control to hide.
   */
  const canHide = Boolean(hideKey) && viewport !== "phone";
  const hidden = canHide && Boolean(hiddenFor[hideKey as string]);

  const toggleHidden = React.useCallback(() => {
    if (!hideKey) return;
    setHiddenFor((prev) => {
      const next = { ...prev };
      if (next[hideKey]) delete next[hideKey];
      else next[hideKey] = true;
      remember(hiddenStoreKey, JSON.stringify(next));
      return next;
    });
  }, [hideKey, hiddenStoreKey]);

  React.useEffect(() => {
    if (!canToggle) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "b" || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey)
        return;
      const el = document.activeElement as HTMLElement | null;
      /* Never steal the shortcut from something the reader is typing in. */
      if (
        el &&
        (el.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))
      )
        return;
      e.preventDefault();
      toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle, canToggle]);

  /*
   * Three answers, not two. On a desktop the reader decides. On a tablet the
   * rail is always the icon strip. On a phone it is a drawer with room for
   * labels, so it is never collapsed -- the preference is kept throughout and
   * comes back at full width.
   */
  const collapsed = viewport === "desktop" ? preference : viewport === "tablet";

  return {
    collapsed,
    toggle,
    canToggle,
    viewport,
    hidden,
    canHide,
    toggleHidden,
  };
}

const NavRailContext = React.createContext<{
  collapsed: boolean;
  state: NavRailState | null;
}>({ collapsed: true, state: null });

/**
 * The surrounding rail's state, or null where there is none -- a rail that
 * never collapses, or anything rendered outside one. Read by the control a
 * workspace puts in its own first row; see `NavRailToggle`.
 */
export function useOptionalNavRail(): NavRailState | null {
  return React.useContext(NavRailContext).state;
}

/** Whether the surrounding rail is showing icons alone. */
export function useNavRailCollapsed(): boolean {
  return React.useContext(NavRailContext).collapsed;
}

/* -------------------------------------------------------------------------- */
/* The rail                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * The rail's side insets, the same in both widths, so nothing can move.
 *
 * The rail is 64 with a 1px border, so 10 on the left and 9 on the right leave
 * exactly 44: collapsed, an item is a square. Open, the same insets hold and
 * only the row's right edge travels, with the rail's.
 */
const INSET = "pr-[9px] pl-2.5";

/** A row. The padding around its 36px icon column is each row's own: 4px in
 *  all, less the border where the row has one. */
const ROW_BOX = "w-full gap-2.5 overflow-hidden";

/** What a narrow rail has no room for. Faded, not unmounted, so the rail
 *  closes over it instead of emptying first. */
const rowText = (collapsed: boolean) =>
  cn(
    "transition-opacity duration-150 motion-reduce:transition-none",
    collapsed && "pointer-events-none opacity-0",
  );

/**
 * The standing rail down the left of a Solution: the few places you can go,
 * always visible, never more than one click away.
 *
 * Two widths, not one. This pattern shipped as an icon strip only, on the
 * argument that a rail has no wide state to return to -- which was true of
 * the rail it was drawn from and stopped being true when VIP Solutions grew
 * one. The product now remembers a width per reader and a visibility per
 * workspace, and a design system that could only draw half of that would send
 * every application to build the other half itself. `useNavRail` holds both;
 * pass its `collapsed` here, or pass nothing and get the icon strip, which is
 * still the default and still the shape most screens want.
 *
 * It is not `Sidebar collapsible="icon"`. That component's narrow state is a
 * labelled sidebar squeezed, with an active treatment designed for a 256px
 * row and a provider, a cookie and a width the reader is expected to drag.
 * This one is a rail that can show labels, which is the other way round: the
 * collapsed form is the canonical one and the expanded form borrows from it.
 *
 * The active destination is a `sidebar-accent` tile with its icon in the
 * item's own colour: a 44px square in the strip, the whole row when open.
 * VIP Solutions adds a bar on the leading edge. That was tried here and
 * dropped by choice, as were a tinted tile and a solid one.
 * The cost is known. The tile is about 1.2:1 against a dark rail and 1.05:1
 * against a light one, so in the strip the icon's colour does most of the
 * work. `aria-current="page"` carries the state for anyone not looking.
 *
 * Every row has one 36px icon column, the size of the avatars at the two ends
 * of the rail, so identities and destinations share an axis in both widths.
 *
 * Items are 44px, not the 36px control ladder. The rail is the one piece of
 * chrome that gets used on a tablet in a van, and 44px is the touch target
 * that survives that; the ladder exists to line controls up in a toolbar row,
 * which a vertical rail never has to do.
 */
export function NavRail({
  collapsed,
  rail,
  className,
  children,
  ...props
}: React.ComponentProps<"nav"> & {
  /** Icons alone. Defaults to true, or to `rail.collapsed` when given. */
  collapsed?: boolean;
  /** The state from `useNavRail`, which also feeds `NavRailToggle`. */
  rail?: NavRailState;
}) {
  const narrow = collapsed ?? rail?.collapsed ?? true;
  const value = React.useMemo(
    () => ({ collapsed: narrow, state: rail ?? null }),
    [narrow, rail],
  );
  return (
    <NavRailContext.Provider value={value}>
      <nav
        data-slot="nav-rail"
        data-collapsed={narrow ? "" : undefined}
        className={cn(
          // The colour an active item takes, unless the item names its own.
          // Declared here rather than on each item so a rail whose Tools have
          // no colours of their own needs to say nothing at all.
          //
          // `-ink`, not `--sidebar-primary`: the glyph is ink on the rail, and
          // `--sidebar-primary` is the FILL half of the role -- teal-700 in every
          // theme, which on a dark rail is 3.2:1 and on the accent tile under it
          // closer to 2.8. The ink half is the per-theme value that stays
          // readable on both, and that distinction is the whole reason it exists.
          "[--nav-rail-accent:var(--sidebar-primary-ink)]",
          "bg-sidebar text-sidebar-foreground border-sidebar-border flex h-full shrink-0 flex-col gap-1 border-r py-2 transition-[width] duration-200 motion-reduce:transition-none",
          narrow ? "w-16" : "w-64",
          className,
        )}
        {...props}
      >
        {children}
      </nav>
    </NavRailContext.Provider>
  );
}

/**
 * The mark, or whatever identifies the Solution. Sized to the rail rather
 * than to an item: it is not a destination and must not look like one.
 */
export function NavRailHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const collapsed = useNavRailCollapsed();
  return (
    <div
      data-slot="nav-rail-header"
      className={cn(
        "flex h-11 w-full shrink-0 items-center",
        INSET,
        // For a bare mark. A switcher fills the row, so this never moves it.
        collapsed && "justify-center",
        className,
      )}
      {...props}
    />
  );
}

/** Two letters from a name, for an avatar with no image behind it: one from
 *  each of the first two words, or the first two of a single word. */
function autoInitials(name: string) {
  const words = name.trim().split(/\s+/);
  const letters =
    words.length > 1 ? words.map((word) => word[0]).join("") : (words[0] ?? "");
  return letters.slice(0, 2).toUpperCase();
}

/* -------------------------------------------------------------------------- */
/* The switcher                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * What the rail belongs to, and the way out of it: the organisation, the
 * workspace, the tenant -- whatever the rail below it is scoped by.
 *
 * It takes the box of an item on purpose. The identity then sits on the same
 * axis and at the same row height as the destinations under it, so the rail
 * reads as one column rather than a badge with a list beneath. The menu's
 * contents are the host's, because what you can switch to is application
 * data; `NavRailSwitcherItem` gives those rows the shape that matches.
 *
 * Collapsed, the mark is all that is left and the menu opens to the side.
 * The chevron goes with the text: an arrow with nothing to point at is
 * clutter, and the whole 44px box is still the target.
 */
export function NavRailSwitcher({
  name,
  caption,
  initials,
  avatarUrl,
  color,
  label,
  align = "start",
  className,
  children,
}: {
  name: string;
  /** The line under the name: a role, a territory, the parent org. */
  caption?: string;
  /** Shown when there is no image; two letters read best. */
  initials?: string;
  /** A logo. It covers the tile, so `color` is what shows until it loads. */
  avatarUrl?: string;
  /** One of the eight identity colours. Without it the tile is grey. */
  color?: AvatarColor;
  /**
   * What the trigger announces. Say what the menu does, not just the name --
   * "Bordeaux Metropole" alone leaves a screen reader user with no idea the
   * thing is a menu at all.
   */
  label?: string;
  align?: "start" | "center" | "end";
  className?: string;
  children: React.ReactNode;
}) {
  const collapsed = useNavRailCollapsed();
  const fallback = initials ?? autoInitials(name);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        data-slot="nav-rail-switcher"
        className={cn(
          "hover:bg-sidebar-accent focus-visible:ring-sidebar-ring/50 flex h-11 min-w-0 items-center rounded-md px-1 text-left transition-colors outline-none focus-visible:ring-3",
          ROW_BOX,
          className,
        )}
        aria-label={label ?? `${name}. Switch`}
      >
        {/*
          Square, not round: an organisation is not a person.

          `md` is 36, the height of a default Button -- so the mark on the
          rail stands on the same line as the chrome across the top of the
          work, and the two read as one row rather than as a rail that
          happens to start near a toolbar.
        */}
        <Avatar shape="square" size="md" color={color} className="shrink-0">
          {avatarUrl ? <AvatarImage src={avatarUrl} alt="" /> : null}
          <AvatarFallback className="text-sm font-semibold">
            {fallback}
          </AvatarFallback>
        </Avatar>
        <span
          aria-hidden={collapsed || undefined}
          className={cn("min-w-0 flex-1 leading-tight", rowText(collapsed))}
        >
          <span className="block truncate text-sm font-semibold">{name}</span>
          {caption ? (
            <span className="text-sidebar-foreground/70 block truncate text-xs">
              {caption}
            </span>
          ) : null}
        </span>
        <ChevronsUpDown
          className={cn(
            "text-sidebar-foreground/70 size-3.5 shrink-0",
            rowText(collapsed),
          )}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={align}
        side={collapsed ? "right" : "bottom"}
        // The open rail's row, 256 less its border and insets. Not the anchor's
        // width: collapsed, the anchor is a 44px square with no room for names.
        className="w-59"
      >
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * A row in the switcher's menu. Two lines rather than one, because the names
 * of two things over the same territory often differ only in the second.
 */
export function NavRailSwitcherItem({
  name,
  caption,
  initials,
  avatarUrl,
  color,
  checked = false,
  className,
  ...props
}: {
  name: string;
  caption?: string;
  initials?: string;
  avatarUrl?: string;
  /** Same colour the thing wears everywhere else, or the row is a stranger. */
  color?: AvatarColor;
  /** The one you are already in. */
  checked?: boolean;
} & React.ComponentProps<typeof DropdownMenuItem>) {
  const fallback = initials ?? autoInitials(name);
  return (
    <DropdownMenuItem className={cn("gap-2.5", className)} {...props}>
      {/* The trigger's avatar exactly: picking one must not change its mark. */}
      <Avatar shape="square" size="md" color={color} className="shrink-0">
        {avatarUrl ? <AvatarImage src={avatarUrl} alt="" /> : null}
        <AvatarFallback className="text-sm font-semibold">
          {fallback}
        </AvatarFallback>
      </Avatar>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate text-sm">{name}</span>
        {caption ? (
          <span className="text-muted-foreground block truncate text-xs">
            {caption}
          </span>
        ) : null}
      </span>
      {checked ? <Check className="text-primary shrink-0" /> : null}
    </DropdownMenuItem>
  );
}

/**
 * A run of destinations. Scrolls on its own if there are more than fit, so a
 * long list never pushes the footer off the bottom of the rail.
 *
 * `overflow-y-auto` would clip a focus ring, which e2e/focus-ring.spec.ts
 * treats as a defect and is right to -- the ring is the keyboard user's only
 * position indicator. The horizontal padding gives it room to paint inside
 * the scrollport.
 */
export function NavRailGroup({
  className,
  ...props
}: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="nav-rail-group"
      className={cn(
        "flex min-h-0 w-full flex-col gap-0.5 overflow-x-hidden overflow-y-auto py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        INSET,
        className,
      )}
      {...props}
    />
  );
}

/**
 * The same run of destinations, pushed to the bottom: settings, help, the
 * account. A list rather than a plain box, because what goes in it is
 * `NavRailItem`s and an `li` outside a `ul` is not markup anyone should have
 * to debug.
 */
export function NavRailFooter({
  className,
  ...props
}: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="nav-rail-footer"
      className={cn(
        "mt-auto flex w-full shrink-0 flex-col gap-0.5 pt-1",
        INSET,
        // Setup and chrome, a step quieter than the places above. An item
        // that is active keeps its colour.
        "[&_:not([aria-current])>[data-slot=nav-rail-glyph]]:text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

export function NavRailSeparator({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="nav-rail-separator"
      role="separator"
      aria-orientation="horizontal"
      className={cn(
        "bg-sidebar-border my-1 mr-[9px] ml-2.5 h-px shrink-0",
        className,
      )}
      {...props}
    />
  );
}

/**
 * One destination.
 *
 * `label` is required and is doing three jobs: the tooltip, the accessible
 * name, and the thing that stops an icon-only rail from being a guessing
 * game. An item without one is not an item worth having in a rail. Expanded,
 * the same string is the visible label and the tooltip goes away -- a tooltip
 * repeating a label that is already on screen is noise.
 *
 * Renders a `button` by default and a link through `render` -- Base UI's
 * composition prop, not `asChild`:
 *
 *   <NavRailItem render={<Link href="/map" />} icon={<Map />} label="Map" />
 *
 * `color` is the Tool's own colour, for a product that gives each Tool one.
 * It arrives as a CSS custom property rather than a class, because the set of
 * Tools is the product's to decide and Tailwind cannot build a class for a
 * colour it has never seen. A rail that passes nothing falls back to the
 * sidebar primary, which is the whole of the single-colour case.
 *
 * Only the ACTIVE item spends it, on its icon. A rail that paints all
 * eight Tools in all eight colours at rest has no colour left to say which one you are in.
 *
 * Use `--tool-accent-1` through `--tool-accent-8`. They exist for exactly
 * this and nothing else, and they are theme-aware, which a Tool colour has to
 * be: the glyph sits on the accent TILE, not on the rail, and the light tile
 * and the white-label themes' 700-step tiles are at opposite ends of the
 * range, so one fixed hex cannot clear 3:1 on both.
 *
 * Do NOT reach for `--chart-categorical-*`, which is the set everyone tries
 * first. Those eight were derived to separate from each other as marks on a
 * plot, never to be read against a surface; several fall under 3:1 on the
 * light tile, and they are persisted in saved `CategoryStyle` records, so
 * they are not free to change.
 *
 * Eight is the ceiling, not a round number: once a Tool colour has to clear
 * the tile in all six themes, hold an even visual weight, stay separable
 * under two colour-deficiency models, and keep clear of `destructive`, the
 * wheel has room for about eight. A product with more Tools than that repeats
 * them, which costs nothing here -- only the ACTIVE item is coloured, so two
 * Tools sharing a hue are never on screen in colour at the same time.
 */
export function NavRailItem({
  icon,
  label,
  active = false,
  color,
  badge,
  hint,
  render,
  className,
  style,
  ...props
}: useRender.ComponentProps<"button"> &
  Omit<React.ComponentProps<"button">, "children" | "color"> & {
    icon: React.ReactNode;
    label: string;
    active?: boolean;
    /** Any CSS colour, including `var(--tool-accent-3)`. */
    color?: string;
    /** A count worth acting on, such as requests waiting for a decision. */
    badge?: number;
    /**
     * A keyboard shortcut, at the end of the row while there is room for it
     * and in the tooltip once there is not. A shortcut nobody can find is
     * half a shortcut, and the row is the only place it can be found.
     */
    hint?: string;
  }) {
  const collapsed = useNavRailCollapsed();

  const count = badge ? (
    <span
      className={cn(
        "bg-sidebar-primary text-sidebar-primary-foreground inline-flex items-center justify-center rounded-full text-[10px] leading-none font-semibold tabular-nums",
        /* Collapsed there is no room in the row, so it sits on the icon. */
        collapsed ? "absolute top-0.5 right-0.5 size-4" : "ml-auto size-5",
      )}
    >
      {badge}
    </span>
  ) : null;

  const glyph = (
    <span
      data-slot="nav-rail-glyph"
      className={cn(
        "flex size-9 shrink-0 items-center justify-center [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4.5",
        active && "text-[var(--nav-rail-accent)]",
      )}
    >
      {icon}
    </span>
  );

  const element = useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        className: cn(
          // `scroll-my-1.5` is the focus ring's, not the layout's. Focusing an
          // item in a rail long enough to scroll makes the browser align it to
          // the scrollport edge, which cuts the ring off flush -- the exact
          // defect e2e/focus-ring.spec.ts exists to catch, and it caught this.
          // The scroll margin keeps the ring inside the group's own padding.
          "relative flex h-11 scroll-my-1.5 items-center rounded-md border border-transparent px-[3px] transition-colors outline-none",
          "text-sm font-medium",
          ROW_BOX,
          "text-sidebar-foreground hover:bg-sidebar-accent",
          "focus-visible:border-sidebar-ring focus-visible:ring-sidebar-ring/50 focus-visible:ring-3",
          "disabled:pointer-events-none disabled:opacity-50",
          active && "bg-sidebar-accent text-sidebar-accent-foreground",
          className,
        ),
        children: (
          <>
            {glyph}
            {/* Hidden from assistive tech while faded: `aria-label` names it. */}
            <span
              aria-hidden={collapsed || undefined}
              className={cn("truncate", rowText(collapsed))}
            >
              {label}
            </span>
            {hint ? (
              <kbd
                aria-hidden={collapsed || undefined}
                className={cn(
                  "text-sidebar-foreground/60 ml-auto text-xs font-normal",
                  rowText(collapsed),
                )}
              >
                {hint}
              </kbd>
            ) : null}
            {count}
          </>
        ),
        "aria-label": label,
        ...(active ? { "aria-current": "page" as const } : {}),
        style: {
          ...(color
            ? ({ "--nav-rail-accent": color } as React.CSSProperties)
            : null),
          ...style,
        },
      },
      props,
    ),
    render: <TooltipTrigger render={render} />,
    state: { slot: "nav-rail-item", active },
  });

  /* The same tree in both widths, with the tooltip switched off while the
     label is on screen. A tree that differed would remount the item, and the
     button that collapses the rail would lose the focus that pressed it. */
  return (
    <li className="flex w-full">
      <Tooltip disabled={!collapsed}>
        {element}
        <TooltipContent side="right" align="center" sideOffset={8}>
          {label}
          {hint ? <kbd className="ml-1.5 opacity-70">{hint}</kbd> : null}
        </TooltipContent>
      </Tooltip>
    </li>
  );
}

/**
 * The rail's own width control, last in the footer so it reads as chrome
 * rather than as a place you can go. Draws nothing where the width is not the
 * reader's to choose -- narrower than a laptop the rail has none to give, and
 * a control that promised otherwise would be a button that does nothing.
 */
export function NavRailCollapse({ rail }: { rail: NavRailState }) {
  const collapsed = useNavRailCollapsed();
  if (!rail.canToggle) return null;
  const label = collapsed ? "Expand sidebar" : "Collapse sidebar";
  return (
    <NavRailItem
      icon={collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
      label={label}
      hint="⌘B"
      onClick={rail.toggle}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* The account                                                                  */
/* -------------------------------------------------------------------------- */

export type ThemeMode = "light" | "dark" | "system";

const MODES: { value: ThemeMode; label: string; icon: React.ReactNode }[] = [
  { value: "light", label: "Light", icon: <Sun /> },
  { value: "dark", label: "Dark", icon: <Moon /> },
  { value: "system", label: "System", icon: <Monitor /> },
];

/**
 * A row in the account popover: somewhere to go, said in two lines.
 *
 * The description is not decoration. These destinations are near-synonyms
 * out of context -- "Personal settings" and "Security settings" are both
 * "your settings" to most people -- and the second line is what separates
 * them at a glance.
 *
 * A button by default; pass `render` to make it a link, which is what it
 * usually wants to be.
 */
export function NavRailAccountRow({
  icon,
  title,
  description,
  render,
  className,
  ...props
}: useRender.ComponentProps<"button"> & {
  icon?: React.ReactNode;
  title: string;
  description?: string;
}) {
  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        className: cn(
          "hover:bg-accent focus-visible:ring-ring/50 flex w-full items-start gap-2.5 rounded-md px-3 py-2 text-left transition-colors outline-none focus-visible:ring-3",
          className,
        ),
        children: (
          <>
            {icon ? (
              <span className="text-muted-foreground mt-0.5 [&>svg]:size-4">
                {icon}
              </span>
            ) : null}
            <span className="min-w-0">
              <span className="block text-sm font-medium">{title}</span>
              {description ? (
                <span className="text-muted-foreground block text-xs">
                  {description}
                </span>
              ) : null}
            </span>
          </>
        ),
      },
      props,
    ),
    render,
  });
}

/**
 * The account at the foot of the rail, and the popover behind it.
 *
 * It carries what a screen with no header bar has nowhere else to put. The
 * theme is switched in place rather than behind another click, because that
 * is the thing people open this for; everything else is a row that leads
 * somewhere, and the host supplies those as `children`.
 *
 * It sits last, under the host's rows. The trigger is at the foot of the rail
 * and the popover opens upward from it, so the bottom row is the one the
 * pointer is already beside.
 *
 * The mode is a prop, not state. Which library owns the theme is the host
 * application's business, and a design system that reached for one would be
 * making that choice on its behalf.
 */
export function NavRailAccount({
  name,
  email,
  avatarUrl,
  initials,
  color,
  mode,
  onModeChange,
  version,
  children,
  footer,
  className,
}: {
  name: string;
  email?: string;
  avatarUrl?: string;
  /** Shown when there is no image; two letters read best. */
  initials?: string;
  /** One of the eight identity colours, for the tile behind the initials. */
  color?: AvatarColor;
  mode?: ThemeMode;
  onModeChange?: (mode: ThemeMode) => void;
  /** A build number, shown small in the popover's corner. */
  version?: string;
  /** Rows above the theme, such as personal settings or documentation. */
  children?: React.ReactNode;
  /** Anything below the separator, such as a sign-out button. */
  footer?: React.ReactNode;
  className?: string;
}) {
  const collapsed = useNavRailCollapsed();
  const fallback = initials ?? autoInitials(name);

  return (
    <Popover>
      {/* Its own inset, so a host cannot set it off the rail's axis. */}
      <div
        data-slot="nav-rail-account"
        className={cn("w-full shrink-0", INSET)}
      >
        <PopoverTrigger
          className={cn(
            /* The same box as an item: the account is the last entry in the
               rail and sits on its axis, at its row height. */
            "hover:bg-sidebar-accent focus-visible:ring-sidebar-ring/50 flex h-11 min-w-0 items-center rounded-md px-1 transition-colors outline-none focus-visible:ring-3",
            ROW_BOX,
            className,
          )}
          aria-label="Account"
        >
          {/* Round rather than square, and 36 like the switcher at the other
              end of the rail: the two identities are the same kind of thing,
              and the rail should not say one matters more. */}
          <Avatar size="md" color={color} className="shrink-0">
            {avatarUrl ? <AvatarImage src={avatarUrl} alt="" /> : null}
            <AvatarFallback className="text-sm">{fallback}</AvatarFallback>
          </Avatar>
          <span
            aria-hidden={collapsed || undefined}
            className={cn(
              "min-w-0 text-left leading-tight",
              rowText(collapsed),
            )}
          >
            <span className="block truncate text-sm">{name}</span>
            {email ? (
              <span className="text-sidebar-foreground/70 block truncate text-xs">
                {email}
              </span>
            ) : null}
          </span>
        </PopoverTrigger>
      </div>

      <PopoverContent
        align="start"
        side={collapsed ? "right" : "top"}
        className="w-80 p-0"
      >
        <div className="bg-muted/60 relative flex flex-col items-center gap-2 rounded-t-lg px-4 py-6">
          {version ? (
            <span className="text-muted-foreground absolute top-2 right-3 text-[11px] tabular-nums">
              {version}
            </span>
          ) : null}
          <Avatar color={color} className="size-14">
            {avatarUrl ? <AvatarImage src={avatarUrl} alt="" /> : null}
            <AvatarFallback className="text-lg font-medium">
              {fallback}
            </AvatarFallback>
          </Avatar>
          <p className="text-base font-semibold">{name}</p>
          {email ? (
            <p className="text-muted-foreground text-xs">{email}</p>
          ) : null}
        </div>

        {children || onModeChange ? (
          <div className="flex flex-col gap-0.5 p-2">
            {children}
            {onModeChange ? (
              <div className="hover:bg-accent flex items-center gap-2.5 rounded-md px-3 py-2 transition-colors">
                {/* The same icon column as the rows around it, or the whole
                    block loses its left edge the moment one row has an icon. */}
                <span className="text-muted-foreground [&>svg]:size-4">
                  <Palette />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">Theme</span>
                  <span className="text-muted-foreground block text-xs">
                    Colour and appearance
                  </span>
                </span>
                <ToggleGroup
                  variant="outline"
                  size="sm"
                  spacing={0}
                  value={mode ? [mode] : []}
                  onValueChange={(next: unknown[]) => {
                    const picked = next[0] as ThemeMode | undefined;
                    if (picked) onModeChange(picked);
                  }}
                  aria-label="Theme mode"
                >
                  {MODES.map((m) => (
                    <ToggleGroupItem
                      key={m.value}
                      value={m.value}
                      aria-label={m.label}
                      title={m.label}
                    >
                      {m.icon}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </div>
            ) : null}
          </div>
        ) : null}

        {footer ? (
          <>
            <Separator />
            <div className="p-2">{footer}</div>
          </>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

/* -------------------------------------------------------------------------- */
/* The control the work draws                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Shows and hides the rail, from inside the work.
 *
 * It is not chrome the shell draws over the workspace: it is the first item
 * of the workspace's own first row, on that row's baseline and at that row's
 * control size. A slot the host fills, so every tool puts it in the same
 * place relative to its own content rather than at the same pixel -- tools'
 * first rows do not agree on a y, and pretending otherwise would mean every
 * workspace reserving a corner it does not use.
 *
 * Always outlined, never ghost: every block draws its own controls as
 * outlined buttons, and a ghost control beside an outlined one reads as two
 * kinds of thing rather than two members of a set. One glyph in both states,
 * because it is a toggle and not a direction -- `aria-pressed` carries the
 * state and the icon stays still.
 *
 * Renders nothing where there is nothing to hide, which is the organization,
 * a standalone screen, and the phone band.
 *
 * It reads the rail from context when it is inside one, and takes it as a
 * prop when the work is a sibling of the rail rather than a child -- which is
 * the usual arrangement, since the rail and the work sit side by side.
 */
export function NavRailToggle({
  rail: given,
  className,
}: {
  rail?: NavRailState;
  className?: string;
}) {
  const fromContext = useOptionalNavRail();
  const rail = given ?? fromContext;
  if (!rail?.canHide) return null;

  const label = rail.hidden ? "Show navigation" : "Hide navigation";
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={label}
            aria-pressed={!rail.hidden}
            onClick={rail.toggleHidden}
            className={className}
          />
        }
      >
        <Menu />
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}
