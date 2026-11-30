import * as React from "react";

import { cn } from "@/registry/vianova/lib/utils";

/**
 * The band at the top of a page: what you are looking at, and what you can do
 * to it.
 *
 * Actions sit in a slot rather than as children so they stay on the title's
 * baseline row at every width while the description wraps beneath both. Laying
 * this out ad hoc per page is how heading levels drift apart across a product.
 *
 * `media`, `badge` and `meta` are here for the headers that name a *thing*
 * rather than a section — the catalogue's tool page, which hand-rolled this
 * whole component to get them and agreed with it only by luck. All three are
 * optional and inert when omitted, and the markup a header without them
 * produces is unchanged.
 */
export function PageHeader({
  title,
  description,
  meta,
  media,
  badge,
  breadcrumb,
  actions,
  headingLevel = 1,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"header">, "title"> & {
  title: React.ReactNode;
  description?: React.ReactNode;
  /**
   * Facts about the thing, rather than prose about it: who published it, what
   * version, when it was last touched. An inline row under the title, muted,
   * with no reading measure, and it may hold badges — which is what separates
   * it from `description`, a sentence in a `<p>` capped at a measure.
   *
   * Both may be given. Most pages want neither or only the description.
   */
  meta?: React.ReactNode;
  /**
   * A mark for the thing the page is about — a tool's tile, an avatar — to
   * the left of the title and whatever is under it.
   */
  media?: React.ReactNode;
  /** A status pill on the title's own line, after the name. */
  badge?: React.ReactNode;
  breadcrumb?: React.ReactNode;
  actions?: React.ReactNode;
  /** Drop to 2 when the shell already renders an h1 above the page. */
  headingLevel?: 1 | 2;
}) {
  const Heading = headingLevel === 1 ? "h1" : "h2";

  /*
   * The title and everything stacked under it. `badge` shares the heading's
   * line but sits outside the heading element, because the heading truncates
   * and a pill inside it is the first thing a long name clips away.
   */
  const titleBlock = (
    <div className="min-w-0 space-y-1">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Heading className="truncate text-2xl font-semibold tracking-tight">
          {title}
        </Heading>
        {badge}
      </div>
      {description ? (
        <p className="text-muted-foreground max-w-2xl text-sm">{description}</p>
      ) : null}
      {meta ? (
        <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          {meta}
        </div>
      ) : null}
    </div>
  );

  return (
    <header
      data-slot="page-header"
      className={cn("flex flex-col gap-4 border-b pb-4", className)}
      {...props}
    >
      {breadcrumb}
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        {/* Only wrapped when there is a mark to wrap it with, so a header
            without one lays out exactly as it did before `media` existed. */}
        {media ? (
          <div className="flex min-w-0 items-center gap-4">
            <div className="shrink-0">{media}</div>
            {titleBlock}
          </div>
        ) : (
          titleBlock
        )}
        {actions ? (
          <div className="flex shrink-0 items-center gap-2">{actions}</div>
        ) : null}
      </div>
      {children}
    </header>
  );
}
