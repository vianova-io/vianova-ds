import { expect, test, type Page } from "@playwright/test";

import { settle } from "./examples";

/**
 * The street search, and the three states it used to draw identically.
 *
 * Before this, the field did nothing until Enter and then flew to the first
 * matching segment in file order, silently. Nothing typed gave a sign that
 * Enter was wanted, a hit gave no sign it had been found, and a miss looked
 * exactly like a search not yet run. A test would have caught all three,
 * because none of them can be asserted -- there was nothing to assert.
 *
 * The block fetches a 2MB GeoJSON and mounts MapLibre, so the budget is
 * raised for the fixture rather than for the assertions.
 */
test.describe.configure({ timeout: 90_000 });

const WIDE = { width: 1500, height: 950 };

/** Scoped to the block: the docs page prints its source under the demo. */
const block = (page: Page) => page.locator("[data-map-scheme]").first();

const field = (page: Page) =>
  block(page).getByRole("combobox", { name: "Search streets and junctions" });

async function open(page: Page) {
  await page.setViewportSize(WIDE);
  await page.goto("/blocks/map-workspace");
  await expect(page.getByRole("tab", { name: "Data" })).toBeVisible();
  await settle(page);
  // The list is built from the flows, so there is nothing to offer until they
  // have landed. The meta line under the layer's name is what says they have.
  // Parsing 2MB can outlast the default 5s on a slow runner.
  await expect(block(page).getByText(/of 7,205 segments/)).toBeVisible({
    timeout: 30_000,
  });
}

/** Where the block's opening flight ends. */
const LISBON: [number, number] = [-9.14, 38.735];
/**
 * The middle of Weststrasse. The map is created 0.05 degrees from here, so
 * "somewhere over Zurich" would pass without the camera having moved.
 */
const WESTSTRASSE: [number, number] = [8.5774, 47.4123];

async function pickWeststrasse(page: Page) {
  await field(page).fill("weststrasse");
  const first = block(page).getByRole("option").first();
  await expect(first).toBeVisible();
  await first.click();
  await expect(block(page).getByRole("listbox")).toHaveCount(0);
}

test.describe("the street search", () => {
  test("typing opens a list of streets, busiest first", async ({ page }) => {
    await open(page);
    await field(page).fill("strasse");

    const list = block(page).getByRole("listbox", { name: "Streets" });
    await expect(list).toBeVisible();
    const options = list.getByRole("option");
    // Capped, and the cap is the point: 7,205 segments carry 1,574 names.
    await expect(options).toHaveCount(8);

    /*
     * One row per NAME, not per segment. Badenerstrasse is 75 segments in the
     * export and it must appear once -- the regression this guards is a list
     * that offers the same street eight times.
     */
    const names = await options.evaluateAll((rows) =>
      rows.map((row) => row.firstElementChild?.textContent?.trim() ?? ""),
    );
    expect(new Set(names).size).toBe(names.length);

    // Busiest first: the volumes read down the list without rising.
    const volumes = await options.evaluateAll((rows) =>
      rows.map((row) =>
        Number(
          (row.lastElementChild?.textContent ?? "")
            .split("·")[0]!
            .replace(/[^\d]/g, ""),
        ),
      ),
    );
    expect(volumes).toEqual([...volumes].sort((a, b) => b - a));
  });

  test("choosing one moves the camera to it", async ({ page }) => {
    await open(page);

    /*
     * The map is created over Zurich, where the flows are, and flies to Lisbon
     * once it is ready, because the sample layers it opens with are there. Let
     * that land first: a pick made before it does starts from Zurich, and then
     * there is no distance to measure. The wait is for the fixture, so it gets
     * a slow runner's budget; the assertions below keep theirs.
     */
    await expect
      .poll(() => distanceFrom(page, LISBON), {
        message: "the opening flight never reached Lisbon",
        timeout: 30_000,
      })
      .toBeLessThan(0.01);

    const before = page.url();
    await pickWeststrasse(page);

    // Read off the map rather than the URL: this block does not write the view
    // into the address bar. Polled until it arrives, not until it leaves.
    await expect
      .poll(() => distanceFrom(page, WESTSTRASSE), {
        message: "the camera never arrived at the street",
        timeout: 10_000,
      })
      .toBeLessThan(0.01);

    expect(page.url()).toBe(before);
  });

  test("a street chosen before the map is ready is still where it goes", async ({
    page,
  }) => {
    // The list needs only the flows, so on a slow connection it is usable well
    // before the basemap. Holding the basemap makes that order certain.
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route(/cartocdn\.com/, async (route) => {
      await held;
      await route.continue();
    });

    await open(page);
    await pickWeststrasse(page);
    release();

    // The pick used to be dropped, and the opening flight went to Lisbon.
    await expect
      .poll(() => distanceFrom(page, WESTSTRASSE), {
        message: "the early pick never reached the camera",
        timeout: 30_000,
      })
      .toBeLessThan(0.01);
  });

  test("a miss says so, rather than looking like a search not yet run", async ({
    page,
  }) => {
    await open(page);
    await field(page).fill("qqqq");
    await expect(block(page).getByRole("listbox")).toHaveCount(0);
    await expect(
      block(page).getByText("No street or junction matches."),
    ).toBeVisible();
  });

  test("one letter is not a search", async ({ page }) => {
    await open(page);
    await field(page).fill("s");
    // Matching a third of the city is not an offer worth drawing.
    await expect(block(page).getByRole("listbox")).toHaveCount(0);
    await expect(field(page)).toHaveAttribute("aria-expanded", "false");
  });
});

/** How far the camera is from a point, in degrees. */
async function distanceFrom(page: Page, [lng, lat]: [number, number]) {
  const now = await mapCentre(page);
  return Math.hypot(now[0] - lng, now[1] - lat);
}

/** Where the map is looking, from MapLibre itself. */
async function mapCentre(page: Page): Promise<[number, number]> {
  return page.evaluate(() => {
    const el = document.querySelector(".maplibregl-map") as HTMLElement | null;
    if (!el) return [0, 0] as [number, number];
    const key = Object.keys(el).find((k) => k.startsWith("__reactFiber$"));
    let fiber = key ? (el as never as Record<string, any>)[key] : null;
    const isMap = (o: any) =>
      o && typeof o.getCenter === "function" && typeof o.flyTo === "function";
    for (let hop = 0; fiber && hop < 60; hop += 1) {
      for (
        let s = fiber.memoizedState, i = 0;
        s && i < 80;
        s = s.next, i += 1
      ) {
        const v = s.memoizedState;
        if (isMap(v)) return [v.getCenter().lng, v.getCenter().lat];
        if (v && isMap(v.current))
          return [v.current.getCenter().lng, v.current.getCenter().lat];
      }
      fiber = fiber.return;
    }
    return [0, 0] as [number, number];
  });
}
