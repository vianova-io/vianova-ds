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
  await expect(block(page).getByText(/of 7,205 segments/)).toBeVisible();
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

    const before = page.url();
    await field(page).fill("weststrasse");
    const first = block(page).getByRole("option").first();
    await expect(first).toBeVisible();

    /*
     * The camera, read off the canvas rather than off the URL -- this block
     * does not write the view into the address bar, and the map is Zurich
     * while the opening view is Lisbon, so a flight is the only way the
     * Zurich tiles can be on screen at all.
     */
    const centreBefore = await mapCentre(page);
    await first.click();
    await expect(block(page).getByRole("listbox")).toHaveCount(0);

    await expect
      .poll(
        async () => {
          const now = await mapCentre(page);
          return Math.hypot(now[0] - centreBefore[0], now[1] - centreBefore[1]);
        },
        {
          message: "the camera never left the opening view",
          timeout: 10_000,
        },
      )
      .toBeGreaterThan(1);

    /*
     * Zurich, give or take the framing: 8.5E, 47.4N -- polled, because the
     * poll above answers a different question. It asks whether the camera has
     * left Lisbon, and that is true the moment the flight begins; a read taken
     * straight after it catches the camera wherever that frame put it, which
     * on half the runs here was somewhere over France. Arriving is the thing
     * being tested, so wait for arrival.
     */
    await expect
      .poll(
        async () => {
          const [lng, lat] = await mapCentre(page);
          return Math.max(Math.abs(lng - 8.5), Math.abs(lat - 47.4));
        },
        {
          message: "the camera never arrived over Zurich",
          timeout: 10_000,
        },
      )
      .toBeLessThan(1);

    expect(page.url()).toBe(before);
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
