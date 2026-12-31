import type { Page } from "@playwright/test";

import { Blocks, Index } from "../__registry__";

export type ExampleCase = { component: string; example: string };

/**
 * Every example, read from the generated registry index — the same source the
 * docs render from. A hand-maintained list here would quietly stop covering
 * new components, which is exactly when coverage matters.
 */
export const EXAMPLES: ExampleCase[] = Object.values(Index).flatMap((c) =>
  c.examples.map((e) => ({ component: c.name, example: e.name })),
);

/**
 * Examples whose pixels are not reproducible: they draw a live WebGL map from
 * network tiles. They are still crawled for accessibility; only their
 * screenshots are skipped.
 */
export const NON_DETERMINISTIC = new Set(["map-canvas-default", "map-draw-control-default"]);

/**
 * Waits for an example to be ready to inspect.
 *
 * Bounded on purpose: `networkidle` alone never resolves for the map example,
 * which streams vector tiles for as long as it is on screen, so the test times
 * out rather than failing on anything real.
 */
export async function settle(page: Page) {
  await page.waitForLoadState("domcontentloaded");
  await page.locator("main").first().waitFor({ state: "visible" });
  await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => {});
}

/**
 * Blocks, which have no example files and therefore no `/preview/` route.
 *
 * They are the whole point of a component library -- primitives composed into
 * something real -- and were invisible to every suite here until a clipped
 * focus ring turned up in one by hand. Their own route is crawled instead.
 */
export const BLOCKS: string[] = Object.values(Blocks).map((b) => b.name);

/**
 * Blocks that are not built around a map. The map suites assume two floating
 * panels, a toolbar and an attribution badge, so they must not be pointed at
 * these -- each gets its own checks instead.
 */
export const NON_MAP_BLOCKS: string[] = [
  "datahub-workspace",
  "dashboard-workspace",
  // Has a map, but only inside a regulation; it opens on a list, and its
  // editor is a panel beside a map rather than the two floating panels the
  // map suites measure.
  "regulations-workspace",
  // A list and a detail view; no map anywhere.
  "feeds-workspace",
  // Has a map, but it is a phone surface inside a PhoneFrame -- no toolbar, no
  // floating panels, and never a desktop layout to switch to. See
  // LIST_DETAIL_BLOCKS: it opens on a start card, so there is no table row for
  // the responsive suite's "dataset" step to drill into. Its own flows -- the
  // map, the QR scan, the search -- are driven by citizen-workspace.spec.ts.
  "citizen-workspace",
  // A list and a download dialog; no map anywhere. Also kept out of
  // LIST_DETAIL_BLOCKS: clicking a report name opens the download choice, not
  // a detail view, because the product decision is download-only. The
  // "dataset" step would wait for a detail link that is deliberately absent.
  "reports-workspace",
  // Figures, a table and a chart; no map anywhere, and nothing to drill into:
  // a number here is answered by the reports in Control, not by a detail view
  // of its own. Kept out of LIST_DETAIL_BLOCKS for that reason.
  "operator-response-times-workspace",
  // A list, a second list behind a tab, and an editor that is one sentence;
  // no map anywhere. It IS in LIST_DETAIL_BLOCKS: a name opens the editor, so
  // the responsive suite measures the sentence too -- the one view here made
  // of inline controls that have to wrap rather than run off a phone.
  "alerts-workspace",
  // Built around a map, but not the map workspace's shape: no toolbar and no
  // floating panels. Below lg it is a map under a sheet, from lg a map over a
  // table. It IS in LIST_DETAIL_BLOCKS: a row of the sheet, or a case number
  // in the table, opens a report, so the responsive suite measures that too.
  // Its own flows are driven by control-workspace.spec.ts.
  "control-workspace",
  // A map with one road on it, and a dashboard behind a switch. No toolbar and
  // no layers, so not the map workspace's shape. Nothing drills into a detail
  // view: a part of the road opens a card beside the map. Its own flows are
  // driven by rearview-mirror-workspace.spec.ts.
  "rearview-mirror-workspace",
];

/**
 * Of the non-map blocks, the ones that open on a list and drill into a detail.
 * The responsive suite measures both views; a block that has only the one is
 * measured once rather than waiting forever for a row that never arrives.
 */
const NO_DETAIL_VIEW = [
  "rearview-mirror-workspace",
  "citizen-workspace",
  "reports-workspace",
  "operator-response-times-workspace",
];

export const LIST_DETAIL_BLOCKS: string[] = NON_MAP_BLOCKS.filter(
  (b) => !NO_DETAIL_VIEW.includes(b),
);
export const MAP_BLOCKS: string[] = BLOCKS.filter((b) => !NON_MAP_BLOCKS.includes(b));

/**
 * Blocks whose pixels are pinned, not just crawled.
 *
 * These five are the ones that traded a plain page header for the 56px band.
 * Nothing about that change was visible to any suite: the band is 56px where
 * the header was 92px, so every list below it moved up 36px, and the only way
 * to say so was a table of measurements in a pull request. A baseline says it
 * in one image.
 *
 * The route is `/workspace/[slug]`, not the docs page. The docs page is an
 * article -- an `h1`, the breakpoint frame, the install tabs, and a code block
 * holding the block's ENTIRE source -- so its baseline would churn on every
 * edit to the block, which is the opposite of a regression test. The bare
 * route renders the block and nothing else.
 *
 * Measured at the config's 900x700: each of the five fills the viewport
 * exactly (`scrollHeight` 700) and scrolls internally, so `fullPage` captures
 * the frame rather than a tall strip. None of them puts a `canvas` in its
 * default view -- the maps in `datahub` and `regulations` are behind a detail
 * view -- so these baselines carry no WebGL. The mask stays anyway, so that
 * surfacing a map in a list view cannot quietly mint a flaky baseline.
 *
 * Deliberately five and not all nine non-map blocks. The other four were not
 * touched here, and enrolling them would mint baselines nobody has looked at,
 * which is how a stale PNG gets frozen in. They are worth adding; they are
 * worth adding on purpose.
 */
export const VISUAL_BLOCKS: string[] = [
  "dashboard-workspace",
  "datahub-workspace",
  "feeds-workspace",
  "regulations-workspace",
  "reports-workspace",
];
