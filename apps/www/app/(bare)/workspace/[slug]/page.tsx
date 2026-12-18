import * as React from "react";
import { notFound } from "next/navigation";

import { EnableMapSnapshots } from "@/components/enable-map-snapshots";
import { Blocks } from "@/__registry__";

/**
 * Chrome-less render target for one block, at the iframe's own viewport.
 *
 * This exists because of how the workspaces decide their layout. They do it
 * from the VIEWPORT -- 42 `lg:`/`max-lg:` classes in `map-workspace`, 27 in
 * `regulations-workspace`, and `useIsMobile()` reading `window.innerWidth`.
 * A width-constrained `div` on the docs page, which is what `PreviewFrame`
 * gives the components, leaves every one of those resolving against the
 * reader's window instead: the docked panel stays docked at 375px wide and
 * the bottom tray never appears. The preview would show a phone layout that
 * does not exist.
 *
 * An iframe has a viewport of its own, so the media queries and `innerWidth`
 * both resolve against the frame. That is the whole reason for the extra
 * route.
 *
 * It is deliberately NOT `/preview/[name]`. That route's params come from the
 * registry's `examples`, and `a11y.spec.ts` and `visual.spec.ts` both iterate
 * that same list -- folding blocks into it would silently enrol seven heavy
 * workspaces into the a11y crawl and mint two visual baselines apiece. This
 * route is reachable only from the docs page that embeds it.
 *
 * Note that blocks render here exactly as published, without the docs-page
 * wrappers: `regulations-workspace` ships no geocoder, so its search field is
 * inert here where `RegulationsWorkspaceDemo` would have lent it one.
 */
export function generateStaticParams() {
  return Object.keys(Blocks).map((slug) => ({ slug }));
}

export default async function WorkspaceFramePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const block = Blocks[slug];
  if (!block) notFound();

  const Demo = block.component;

  return (
    /*
     * The block fills the frame, top to bottom.
     *
     * A block ships with a height of its own -- 75svh on a phone, 700px on a
     * tablet -- because on a docs page it is a figure among paragraphs. Here
     * it is the whole viewport of a device, and at its own height it stopped
     * 200px short of a phone's foot and 324px short of a tablet's, which read
     * as a layout that does not respond to height. An application gives the
     * block the screen through `className`; this frame does the same from
     * outside, for every block at once, and squares the corners a screen
     * does not have.
     */
    <main className="h-dvh [&>*]:h-full! [&>*]:rounded-none! [&>*]:border-0!">
      {/* Before <Demo/>, so the flag is set by the time a map constructs. */}
      <EnableMapSnapshots />
      <React.Suspense fallback={null}>
        <Demo />
      </React.Suspense>
    </main>
  );
}
