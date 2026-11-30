"use client";

import * as React from "react";
import { ArrowLeft } from "lucide-react";

import { cn } from "@/registry/vianova/lib/utils";
import { Button } from "@/registry/vianova/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/registry/vianova/ui/tooltip";

/**
 * The name of the screen, inside the band.
 *
 * One type size for every tool's first row, written once. Five blocks used to
 * write it out by hand and five blocks disagreed — `text-base` in Alerts,
 * `text-lg` in the Data Hub and Feeds, `text-xl` in the dashboard editor and
 * the regulation editor — so the row that is meant to be the same row in
 * every tool changed height and weight as you moved between them.
 *
 * The `title` prop renders through this. A band whose title is edited in
 * place, or carries a badge or a second line, passes its own children and
 * wraps them in this instead, so there is still only one place the size
 * lives.
 */
export function ToolBandTitle({
  className,
  ...props
}: React.ComponentProps<"h2">) {
  return (
    <h2
      data-slot="tool-band-title"
      className={cn(
        "min-w-0 truncate text-base font-semibold tracking-tight",
        className,
      )}
      {...props}
    />
  );
}

/**
 * What the band's back control looks like, apart from the component below, for
 * the two places that need a link rather than a button — the map's way out and
 * the standalone solution's header. `render={<Link/>}` on a `Button` hydrates
 * wrong, so those spread this onto a `LinkButton` instead of reaching for
 * `ToolBandBack` itself.
 */
export const toolBandBackProps = {
  variant: "outline",
  size: "icon",
  className: "shrink-0",
} as const;

/**
 * The way back out of one item, into the list of them.
 *
 * Second in the row, straight after the shell's own control, in every tool
 * that opens a row over a list. An outlined icon button at the row's size
 * (36px, the ladder's default) and never a text button: the four blocks that
 * drew one had settled on three different controls — a 36px outlined icon in
 * Alerts, a 32px one in the Data Hub, Feeds and the dashboard editor, and a
 * ghost button reading "← Regulations" in the regulation editor — which made
 * the same move look like three different ones.
 *
 * `label` names the list, not the control: "alerts", "dashboards". It becomes
 * the accessible name and the tooltip.
 */
export function ToolBandBack({
  label,
  className,
  ...props
}: React.ComponentProps<typeof Button> & { label: string }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            {...toolBandBackProps}
            aria-label={`Back to ${label}`}
            className={cn(toolBandBackProps.className, className)}
            {...props}
          />
        }
      >
        <ArrowLeft />
      </TooltipTrigger>
      <TooltipContent>Back to {label}</TooltipContent>
    </Tooltip>
  );
}

/**
 * The first row of a tool: what you are looking at, and what you can do to it.
 *
 * Not a `PageHeader`. A page is read from the top, so its header can take two
 * lines and a description and then get out of the way. A tool is *worked in*,
 * and the row that names it has to survive scrolling, so it is one 56px line
 * and nothing else — the title, whatever acts on it, and the control that
 * puts the shell's navigation away.
 *
 * At rest it draws nothing at all: no fill, no rule. The workspace starts at
 * the top of the card and the band sits on it, which is why a map can run
 * under it edge to edge. It only becomes a surface once there is something
 * underneath it to separate itself from — the moment the content scrolls, it
 * takes a translucent fill, a blur and its bottom rule, and keeps them until
 * you come back to the top.
 *
 * The description does not travel here. It belongs to the first screen of a
 * tool, not to every screen of it, and a line of explanation pinned to the top
 * of a workspace for the rest of the session is an advert, not help.
 */
export function ToolBand({
  nav,
  title,
  actions,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"header">, "title"> & {
  /**
   * The shell's own control — hiding the rail. First in the row and hard
   * left, in every tool, so it is one place rather than seven.
   *
   * It used to be followed by a hairline, on the reasoning that the control
   * leaves the tool and everything after it stays inside. The rule never held
   * up on screen: the map's bar, where the same control sits beside the same
   * back arrow, has never drawn one, so the division it was meant to describe
   * was only ever visible on half the screens that have it — and on the
   * screens that did draw it, it fenced off a back arrow that belongs to the
   * tool from a toggle that is one button wide. Nothing marks it now. The gap
   * does the work.
   */
  nav?: React.ReactNode;
  title?: React.ReactNode;
  /** Pushed to the right end of the row. */
  actions?: React.ReactNode;
}) {
  const ref = React.useRef<HTMLElement>(null);
  const [scrolled, setScrolled] = React.useState(false);

  React.useEffect(() => {
    const scroller = scrollParent(ref.current);
    if (!scroller) return;
    const read = () =>
      setScrolled(
        (scroller instanceof Window ? window.scrollY : scroller.scrollTop) > 4,
      );
    read();
    scroller.addEventListener("scroll", read, { passive: true });
    return () => scroller.removeEventListener("scroll", read);
  }, []);

  return (
    <header
      ref={ref}
      data-slot="tool-band"
      data-scrolled={scrolled || undefined}
      className={cn(
        "sticky top-0 z-30 flex h-14 w-full shrink-0 items-center gap-2 border-b border-transparent bg-transparent px-4 transition-[background-color,border-color,backdrop-filter] duration-200 md:px-6",
        scrolled && "bg-card/80 border-border backdrop-blur-md",
        className,
      )}
      {...props}
    >
      {/* `empty:hidden` is for the bands that ask for the control on a
          viewport that has none: `NavToggle` renders nothing below 1024 and in
          a standalone solution, and an empty flex item would still take the
          row's gap. */}
      {nav ? <div className="shrink-0 empty:hidden">{nav}</div> : null}
      {title ? <ToolBandTitle>{title}</ToolBandTitle> : null}
      {children}
      {actions ? (
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {actions}
        </div>
      ) : null}
    </header>
  );
}

/**
 * The box the band is actually stuck to. A tool scrolls inside the shell's
 * card rather than inside the window, so `window.scrollY` is always 0 and
 * there is nothing to listen to on `document`.
 */
function scrollParent(node: HTMLElement | null): HTMLElement | Window | null {
  let el = node?.parentElement ?? null;
  while (el) {
    const overflow = getComputedStyle(el).overflowY;
    if (overflow === "auto" || overflow === "scroll") return el;
    el = el.parentElement;
  }
  return typeof window === "undefined" ? null : window;
}
