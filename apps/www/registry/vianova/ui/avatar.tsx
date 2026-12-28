"use client";

import * as React from "react";
import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar";

import { cn } from "@/registry/vianova/lib/utils";

/**
 * The eight identity colours, and the ink each one can carry.
 *
 * The fills are `--chart-categorical-*`, which is the only palette in the DS
 * that holds the same value in every theme. That matters here: a chart series
 * may change colour when the lights go out, but an organisation may not. The
 * city whose tile is green is the green one at 9am and at midnight, and a
 * palette that re-resolves per theme would have broken that.
 *
 * The ink is not one colour, because the eight fills are not one lightness.
 * White on them runs from 6.61:1 down to 3.01:1 -- fine on the violet, a
 * failure on the green and the amber. So each fill carries whichever of the
 * two reads on it, and the worst pair in the set is 4.77:1. Measured against
 * the digest of 2026-09-29; these are literals rather than tokens because the
 * fill they sit on is a literal too, and an `--foreground` would flip to white
 * in the dark theme over a fill that had not moved.
 *
 *   1 #0f766e 5.47 white   2 #2c63ec 5.12 white   3 #dc7702 5.64 ink
 *   4 #dc0075 4.88 white   5 #8339b0 6.61 white   6 #76a151 5.89 ink
 *   7 #dd2824 4.77 white   8 #0f91b2 4.82 ink
 */
const IDENTITY_INK = [
  "#ffffff",
  "#ffffff",
  "#18181b",
  "#ffffff",
  "#ffffff",
  "#18181b",
  "#ffffff",
  "#18181b",
] as const;

/** How many identity colours there are. A caller hashing a name mods by this. */
export const AVATAR_COLORS = IDENTITY_INK.length;

export type AvatarColor = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

/** The two custom properties the fallback reads. Plain strings, because a
 *  custom property is not a known key of `CSSProperties`. */
function identityVars(color: AvatarColor): Record<string, string> {
  return {
    "--avatar-fill": `var(--chart-categorical-${color})`,
    "--avatar-ink": IDENTITY_INK[color - 1] ?? "#ffffff",
  };
}

/**
 * `shape` is here because the corner is not one radius but four things that
 * have to agree: the root, the image, the fallback and the hairline ring the
 * root draws in `::after`. Overriding the root with `rounded-md` from outside
 * moves one of them and leaves a circular ring around a square tile. A person
 * is a circle and an organisation is a square, and both are avatars, so the
 * component owns the difference rather than leaving it to the caller.
 *
 * `color` tints the fallback, and only the fallback: an avatar with a picture
 * covers it, so the colour is what you see until the picture loads and what
 * you keep when there is none. The same identity therefore reads the same
 * either way round, which is the whole point of giving one a colour.
 *
 * `size` follows the button's scale, so an avatar can stand on a line of
 * controls: `default` is 32, `md` is 36 -- the height of a default Button and
 * an Input -- and `lg` is 40. `default` stays 32 rather than moving to the
 * control height, because every avatar already placed in the system is sized
 * against it.
 */
function Avatar({
  className,
  size = "default",
  shape = "circle",
  color,
  style,
  ...props
}: AvatarPrimitive.Root.Props & {
  size?: "default" | "sm" | "md" | "lg";
  shape?: "circle" | "square";
  color?: AvatarColor;
}) {
  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      data-size={size}
      data-shape={shape}
      data-color={color ?? undefined}
      style={
        color
          ? ({ ...identityVars(color), ...style } as React.CSSProperties)
          : style
      }
      className={cn(
        "group/avatar relative flex size-8 shrink-0 rounded-full select-none after:absolute after:inset-0 after:rounded-full after:border after:border-border after:mix-blend-darken data-[size=lg]:size-10 data-[size=md]:size-9 data-[size=sm]:size-6 dark:after:mix-blend-lighten",
        "data-[shape=square]:rounded-md data-[shape=square]:after:rounded-md",
        className,
      )}
      {...props}
    />
  );
}

function AvatarImage({ className, ...props }: AvatarPrimitive.Image.Props) {
  return (
    <AvatarPrimitive.Image
      data-slot="avatar-image"
      className={cn(
        "aspect-square size-full rounded-full object-cover",
        "group-data-[shape=square]/avatar:rounded-md",
        className,
      )}
      {...props}
    />
  );
}

function AvatarFallback({
  className,
  ...props
}: AvatarPrimitive.Fallback.Props) {
  return (
    <AvatarPrimitive.Fallback
      data-slot="avatar-fallback"
      className={cn(
        "flex size-full items-center justify-center rounded-full bg-muted text-sm text-muted-foreground group-data-[size=sm]/avatar:text-xs",
        "group-data-[shape=square]/avatar:rounded-md",
        // Set by `color` on the root, so the tint lands on the one element
        // that is actually behind the initials.
        // The ink is important because it belongs to the fill, not to the
        // surroundings: a menu recolours everything in the row under the
        // pointer, and in light that put black initials on a violet tile.
        "group-data-[color]/avatar:bg-(--avatar-fill) group-data-[color]/avatar:text-(--avatar-ink)!",
        className,
      )}
      {...props}
    />
  );
}

function AvatarBadge({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="avatar-badge"
      className={cn(
        "absolute right-0 bottom-0 z-10 inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground bg-blend-color ring-2 ring-background select-none",
        "group-data-[size=sm]/avatar:size-2 group-data-[size=sm]/avatar:[&>svg]:hidden",
        "group-data-[size=default]/avatar:size-2.5 group-data-[size=default]/avatar:[&>svg]:size-2",
        "group-data-[size=lg]/avatar:size-3 group-data-[size=lg]/avatar:[&>svg]:size-2",
        className,
      )}
      {...props}
    />
  );
}

function AvatarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="avatar-group"
      className={cn(
        "group/avatar-group flex -space-x-2 *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-background",
        className,
      )}
      {...props}
    />
  );
}

function AvatarGroupCount({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="avatar-group-count"
      className={cn(
        "relative flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm text-muted-foreground ring-2 ring-background group-has-data-[size=lg]/avatar-group:size-10 group-has-data-[size=sm]/avatar-group:size-6 [&>svg]:size-4 group-has-data-[size=lg]/avatar-group:[&>svg]:size-5 group-has-data-[size=sm]/avatar-group:[&>svg]:size-3",
        className,
      )}
      {...props}
    />
  );
}

export {
  Avatar,
  AvatarImage,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarBadge,
};
