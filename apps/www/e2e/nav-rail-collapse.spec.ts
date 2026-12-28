import { expect, test } from "@playwright/test";

import { settle } from "./examples";

/**
 * Collapsing the rail, which is a movement and not two pictures.
 *
 * Both ends looked right while the middle was wrong: rows were re-centred the
 * instant the rail began to narrow, so every icon jumped 95px and slid back,
 * and each row was remounted, so the button that collapsed the rail lost the
 * focus that had pressed it. Then the icons held still and the selected tile
 * did not: it swapped padding for margin and its edge snapped 4px. No screenshot at rest can see either.
 */
test("collapsing the rail moves no icon or tile and keeps the focus", async ({ page }) => {
  await page.goto("/preview/nav-rail-expanded");
  await settle(page);
  const rail = page.locator('[data-slot="nav-rail"]');

  for (const [from, to, width] of [
    ["Collapse sidebar", "Expand sidebar", 64],
    ["Expand sidebar", "Collapse sidebar", 256],
  ] as const) {
    await rail.getByRole("button", { name: from }).focus();
    const frames = await rail.evaluate(async (nav, name) => {
      const seen: { width: number; marks: number[] }[] = [];
      const look = () =>
        seen.push({
          width: nav.getBoundingClientRect().width,
          marks: [
            ...[
              ...nav.querySelectorAll(
                '[data-slot="nav-rail-glyph"], [data-slot="avatar"], button',
              ),
            ].map((mark) => mark.getBoundingClientRect().left),
            // The selected tile's other edge: it follows the rail's, at one
            // distance, or it is changing width by itself.
            nav.getBoundingClientRect().right -
              nav.querySelector('[aria-current="page"]')!.getBoundingClientRect().right,
          ],
        });
      look();
      nav.querySelector<HTMLElement>(`button[aria-label="${name}"]`)!.click();
      const end = performance.now() + 400;
      while (performance.now() < end) {
        await new Promise(requestAnimationFrame);
        look();
      }
      return seen;
    }, from);

    // It did move, or the rest of this proves nothing.
    expect(new Set(frames.map((f) => Math.round(f.width))).size).toBeGreaterThan(3);
    expect(Math.round(frames.at(-1)!.width)).toBe(width);

    const start = frames[0]!.marks;
    const drift = frames.flatMap((f) => f.marks.map((x, i) => Math.abs(x - start[i]!)));
    expect(Math.max(...drift)).toBeLessThanOrEqual(1);

    await expect(rail.getByRole("button", { name: to })).toBeFocused();
    // Collapsed, the selected item is a square.
    const tile = (await rail.locator('[aria-current="page"]').boundingBox())!;
    expect(tile.height).toBe(44);
    if (width === 64) expect(tile.width).toBe(44);

    for (const mark of await rail.locator('[data-slot="avatar"]').all())
      await expect(mark).toBeInViewport({ ratio: 1 });
  }
});
