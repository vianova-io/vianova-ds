import * as React from "react";

import { Badge } from "@/registry/vianova/ui/badge";
import { cn } from "@/registry/vianova/lib/utils";

export type StatusTone = "success" | "warning" | "info" | "destructive" | "neutral";

/**
 * The dot colour for each tone, from the feedback tokens.
 *
 * Exported so anything else that marks a state with a dot -- a timeline, a
 * legend -- draws the same colour for the same tone. Fills only: `--warning`
 * fails contrast as text on a light surface, which is why the badge keeps its
 * label in the foreground colour and lets the dot carry the state.
 */
export const STATUS_TONE_DOT: Record<StatusTone, string> = {
  success: "bg-success",
  warning: "bg-warning",
  info: "bg-info",
  destructive: "bg-destructive",
  neutral: "bg-muted-foreground",
};

/**
 * The same five colours as ink, for a badge that carries a glyph.
 *
 * Safe for the same reason the dot is: a glyph is a graphic, and 1.4.11 asks
 * it for 3:1 against the surface, which is the bar the dot already clears in
 * these colours. It is NOT the licence the label was denied -- text wants
 * 4.5, `--warning` does not have it, and the label stays in the foreground
 * colour.
 */
export const STATUS_TONE_INK: Record<StatusTone, string> = {
  success: "text-success",
  warning: "text-warning",
  info: "text-info",
  destructive: "text-destructive",
  neutral: "text-muted-foreground",
};

/**
 * A state as a quiet outline badge: a dot in the tone's colour and a plain
 * label. The house way to say "active", "pending", "rejected" in a list --
 * colour alone is never the signal, so the label always says it in words.
 *
 * `icon` puts a glyph where the dot goes, for the lists whose states
 * outnumber their tones. A dot can only say which of five tones a row is in,
 * so eight statuses that roll up into three draw five pairs of identical
 * dots; a glyph tells them apart at the same size and in the same place. It
 * stays `aria-hidden` and the label still says it in words -- the glyph is
 * there to be recognised down a column, not to be the only statement.
 */
export function StatusBadge({
  tone,
  icon,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof Badge>, "variant"> & {
  tone: StatusTone;
  icon?: React.ReactNode;
}) {
  return (
    <Badge
      data-slot="status-badge"
      data-tone={tone}
      variant="outline"
      className={className}
      {...props}
    >
      {icon ? (
        <span
          aria-hidden
          className={cn(
            "flex shrink-0 items-center [&>svg]:size-3.5",
            STATUS_TONE_INK[tone]
          )}
        >
          {icon}
        </span>
      ) : (
        <span aria-hidden className={cn("size-1.5 rounded-full", STATUS_TONE_DOT[tone])} />
      )}
      {children}
    </Badge>
  );
}
