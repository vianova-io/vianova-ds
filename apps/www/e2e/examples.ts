import { expect, type Page } from "@playwright/test";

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
 * The scope a suite measures a block by: the block's own markup, never the
 * docs shell around it.
 *
 * Shared because three suites need the same answer and two of them had it
 * written out separately -- and because `waitForBlock` has to wait for exactly
 * what those suites go on to measure.
 */
export function blockRoots(block: string): string[] {
  return NON_MAP_BLOCKS.includes(block)
    ? [`[data-slot=${block}]`]
    : ["[data-slot=map-toolbar]", "[data-slot=floating-panel]"];
}

/**
 * The controls a block is waited for. Natively interactive tags plus the
 * interactive roles, which is the same family `touch-target-floor.spec.ts`
 * measures.
 *
 * It does not have to match that file's selector exactly, and the direction of
 * the inexactness is the safe one. Too BROAD and the poll resolves a moment
 * early, leaving the suite's own assertion to fail exactly as it does today --
 * no worse than no wait at all. Too NARROW and it would wait for something
 * that never arrives and report a timeout on a block that was fine. So this
 * list errs wide on purpose.
 */
const BLOCK_CONTROL = [
  "a[href]",
  "button",
  "input:not([type=hidden])",
  "select",
  "textarea",
  "summary",
  "[role=button]",
  "[role=link]",
  "[role=checkbox]",
  "[role=radio]",
  "[role=switch]",
  "[role=tab]",
  "[role=menuitem]",
  "[role=menuitemcheckbox]",
  "[role=menuitemradio]",
  "[role=option]",
  "[role=slider]",
  "[role=combobox]",
  "[role=spinbutton]",
].join(",");

/**
 * Waits for a block to be mounted AND laid out, which `settle` cannot do.
 *
 * The blocks render inside a React.Suspense boundary, and while that boundary
 * hydrates React keeps the server-rendered markup in the DOM but hides its
 * container -- so a scope selector can match while every control inside it
 * measures 0. `settle` returns inside that window because `main` is genuinely
 * visible, and the window grows with the size of the block's chunk. A suite
 * that measures the DOM straight after `settle` therefore reads an empty
 * subtree, on whichever block the machine happened to be slow for, which is
 * why the block that failed kept moving.
 *
 * `readShape` in responsive.spec.ts waits the same way for the same reason and
 * documents the two failures that first identified it; this is that wait, made
 * reusable for the suites that measure a block rather than its geometry.
 *
 * The condition is a laid-out CONTROL, not a matching selector. Selector
 * presence alone is not enough, precisely because the hidden server markup
 * satisfies it. Presence is still checked, for every root rather than for one:
 * axe's `.include()` throws when a selector matches nothing, so `a11y.spec.ts`
 * needs all of them there, and checking the weak condition as well cannot
 * cause a timeout where axe would have been happy.
 */
export async function waitForBlock(page: Page, block: string) {
  const roots = blockRoots(block);
  await expect
    .poll(
      () =>
        page.evaluate(
          ([selectors, control]) => {
            if (!selectors.every((s) => document.querySelector(s))) return 0;
            return selectors
              .flatMap((s) => [...document.querySelectorAll(s)])
              .flatMap((root) => [...root.querySelectorAll(control)])
              .filter((el) => {
                const b = el.getBoundingClientRect();
                return b.width >= 1 && b.height >= 1;
              }).length;
          },
          [roots, BLOCK_CONTROL] as const,
        ),
      {
        timeout: 15_000,
        message:
          `the ${block} block never mounted: ${roots.join(", ")} matched no ` +
          `laid-out control, so there was nothing to measure`,
      },
    )
    .toBeGreaterThan(0);
}
