"use client";

import * as React from "react";

/**
 * Where a shell changes shape, in CSS pixels.
 *
 * Both numbers come from arithmetic rather than taste. A data panel is 320px
 * and the icon rail is 64px, so 640px is the first width that leaves 256px of
 * map beside a docked panel -- below it, a panel and a usable map cannot share
 * the screen. 1024 is where the full 256px rail and both panels fit, which is
 * the layout the product already has.
 */
export const VIEWPORTS = { tablet: 640, desktop: 1024 } as const;

export type Viewport = "phone" | "tablet" | "desktop";

const measure = (): Viewport => {
  if (window.innerWidth >= VIEWPORTS.desktop) return "desktop";
  if (window.innerWidth >= VIEWPORTS.tablet) return "tablet";
  return "phone";
};

/**
 * The band the window is currently in.
 *
 * Reports "desktop" on the server and for the first paint, then corrects after
 * mount. Measuring during render would give the server a different answer from
 * the browser and hydrate wrong.
 *
 * This is for layout that cannot be expressed in CSS: which component renders,
 * whether a label becomes a tooltip, whether a rail becomes a drawer. Plain
 * responsive classes are still the right tool for anything CSS can do alone.
 */
export function useViewport(): Viewport {
  const [viewport, setViewport] = React.useState<Viewport>("desktop");

  React.useEffect(() => {
    const sync = () => setViewport(measure());
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);

  return viewport;
}

/**
 * Whether the pointer can hover -- a mouse or a trackpad rather than a finger.
 *
 * The band tells you how wide the window is, not what is pointing at it: a
 * tablet in landscape and a small laptop both report "tablet", and only one of
 * them can reveal anything on hover. So anything that exists *only* on hover
 * asks this instead, and every such thing has to be reachable another way.
 *
 * Optimistic before mount, like `useViewport`: the server has no pointer to
 * ask, and starting at `true` means a desktop renders its final shape on the
 * first paint rather than after a correction.
 */
export function useHoverPointer(): boolean {
  const [canHover, setCanHover] = React.useState(true);

  React.useEffect(() => {
    const query = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setCanHover(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  return canHover;
}
