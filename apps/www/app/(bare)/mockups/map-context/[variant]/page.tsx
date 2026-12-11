import { notFound } from "next/navigation";

import { MapWorkspace } from "@/registry/vianova/blocks/map-workspace";

/**
 * The map workspace filling the viewport, with and without the context panel.
 *
 * A route rather than two boxes on a page, for the reason the size harness
 * gives: the panel under review docks to the right edge from lg up and takes
 * the bottom of the block below it, and that resolves against the VIEWPORT.
 * A 340px div on a desktop page renders the docked branch at every width and
 * never shows the tray, which is the tier the panel is tightest at.
 *
 * A third rung lived here while the arrangement was open: the pick as a
 * column of its own, docked over the charts. It lost, and the block carries
 * the reasons in `contextPanel`'s docblock.
 *
 * TEMPORARY, with the `contextPanel` prop it exercises: deleted when the
 * behaviour lands in production as the only one.
 */
const VARIANTS = ["shipped", "tabs"] as const;

export function generateStaticParams() {
  return VARIANTS.map((variant) => ({ variant }));
}

export default async function MapContextPage({
  params,
}: {
  params: Promise<{ variant: string }>;
}) {
  const { variant } = await params;
  if (!VARIANTS.includes(variant as (typeof VARIANTS)[number])) notFound();

  // The block sizes itself off svh with a 760px ceiling at lg; the route is
  // what makes it a screen rather than a panel on a scrolling page. No border
  // and no radius here on purpose -- both belong to the docs page.
  return (
    <div className="h-dvh w-full [&>div]:h-full [&>div]:rounded-none [&>div]:border-0">
      <MapWorkspace contextPanel={variant as (typeof VARIANTS)[number]} />
    </div>
  );
}
