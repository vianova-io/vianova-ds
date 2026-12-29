import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

import { settle } from "./examples";

/**
 * The Control page's journeys, driven end to end.
 *
 * The crawls -- a11y, focus ring, touch floor, responsive -- all look at the
 * page as it opens. Everything this page is for happens after that, so each
 * test here finishes one journey and reads the result back.
 *
 * The block is one screen in three layouts, and each is driven here.
 *
 * Below 768px it is the phone: the map is the screen and a sheet holds the
 * three counts, the list, its filters and the vehicle that was opened. The
 * phone tests go through the sheet, which is how everything is reached there.
 *
 * From 768px it is the tablet: the desktop's map over its table, with the
 * columns a narrow table has room for and every target at a thumb's size.
 *
 * From 1024px it is the desktop workspace: a headline tile chooses what the
 * map and the table are about, a row opens a vehicle's card, the key takes a
 * regulation type off the map.
 *
 * In all three the vehicle's card has two more faces, the report form and
 * the case, and they stand where the card stands. The desktop tests send a
 * report and close it; the phone test checks the form opens in the sheet.
 */

/*
 * The block mounts MapLibre and draws a fleet on it, and the longest tests
 * here walk a whole case and scan it with axe on the way -- and one scan of
 * this table is most of seven seconds. Alone they take a dozen seconds to
 * seventeen; beside other workers they have run past the default thirty, on
 * CI and here. The budget is raised for the fixture, to what the
 * map-workspace suites give theirs, and not for any assertion: those keep
 * their own five seconds.
 */
test.describe.configure({ timeout: 90_000 });

const BLOCKING = new Set(["serious", "critical"]);

const PHONE = { width: 390, height: 844 };
const TABLET = { width: 834, height: 1112 };
const DESKTOP = { width: 1440, height: 900 };

async function open(page: Page) {
  await page.goto("/blocks/control-workspace");
  await settle(page);
  const root = page.locator("[data-slot=control-workspace]");
  await expect(root.getByRole("heading", { name: "Control" })).toBeVisible();
  return root;
}

const tile = (root: Locator, name: string) =>
  root.locator("button[aria-pressed]").filter({ hasText: new RegExp(`^${name}`) });

async function expectNoBlockingViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .include("[data-slot=control-workspace]")
    // MapLibre's own canvas and controls are not ours to fix.
    .exclude(".maplibregl-canvas, .maplibregl-ctrl")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const blocking = results.violations.filter((v) => BLOCKING.has(v.impact ?? ""));
  expect(blocking.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

test.describe("on a phone", () => {
  test.use({ viewport: PHONE, hasTouch: true });

  async function openPhone(page: Page) {
    const root = await open(page);
    await expect(root).toHaveAttribute("data-layout", "phone");
    await root.locator("[data-plate]").first().waitFor();
    return root;
  }

  const sheet = (root: Locator) => root.locator("[data-slot=bottom-tray]");

  test("the map is the screen, and the sheet opens on the fleet", async ({ page }) => {
    const root = await openPhone(page);

    await expect(root.locator("canvas.maplibregl-canvas")).toBeVisible();
    await expect(sheet(root)).toHaveAttribute("data-snap", "half");
    await expect(tile(root, "Fleet size")).toHaveAttribute("aria-pressed", "true");
    await expect(tile(root, "Fleet size")).toContainText("3,200");
    // Unfiltered, the line says how many and stops: "of 3,200" would be a
    // ratio drawn to say nothing has been taken away.
    await expect(root.getByRole("status")).toHaveText("3,200 devices");
    // No table on a phone. The list is rows a thumb can hit.
    await expect(root.locator("[data-slot=table]")).toHaveCount(0);
  });

  test("a tile changes what the sheet lists", async ({ page }) => {
    const root = await openPhone(page);

    await tile(root, "Infringements").click();
    await expect(tile(root, "Infringements")).toHaveAttribute("aria-pressed", "true");
    await expect(root.getByRole("status")).toHaveText("27 of 3,200 devices");
    await expect(root.locator("[data-plate]")).toHaveCount(27);

    // The Reported tile lists cases, not vehicles.
    await tile(root, "Reported").click();
    await expect(root.getByRole("status")).toContainText("cases");
  });

  test("a row opens the vehicle in the sheet, and closing it brings the list back", async ({ page }) => {
    const root = await openPhone(page);

    const first = root.locator("[data-plate]").first();
    const plate = (await first.getAttribute("data-plate")) ?? "";
    expect(plate).not.toBe("");
    await first.click();

    const card = root.getByRole("region", { name: `${plate}, details` });
    await expect(card).toBeVisible();
    await expect(card.getByRole("button", { name: "Report device" })).toBeVisible();
    // The one height that shows both the card and the street it is about.
    await expect(sheet(root)).toHaveAttribute("data-snap", "half");
    // One thing in the sheet at a time: the list is not under the card.
    await expect(root.locator("[data-plate]")).toHaveCount(0);

    await card.getByRole("button", { name: `Close ${plate}` }).click();
    await expect(card).toHaveCount(0);
    await expect(root.locator("[data-plate]").first()).toBeVisible();
  });

  test("the report form opens in the sheet, and Cancel goes back to the card", async ({ page }) => {
    const root = await openPhone(page);

    const first = root.locator("[data-plate]").first();
    const plate = (await first.getAttribute("data-plate")) ?? "";
    await first.click();
    const card = root.getByRole("region", { name: `${plate}, details` });
    await card.getByRole("button", { name: "Report device" }).click();

    // The face has replaced the card, so the reading starts at its name --
    // and six reasons, a comment and a photo want the tall sheet.
    await expect(card.getByRole("heading", { name: "Report device" })).toBeFocused();
    await expect(card.getByRole("radio")).toHaveCount(6);
    await expect(sheet(root)).toHaveAttribute("data-snap", "full");
    await expectNoBlockingViolations(page);

    // Back where they were, on the button they pressed.
    await card.getByRole("button", { name: "Cancel" }).click();
    await expect(card.getByRole("button", { name: "Report device" })).toBeFocused();
  });

  test("the sheet goes down to the three numbers and up to the whole list", async ({ page }) => {
    const root = await openPhone(page);
    const handle = root.getByRole("slider", { name: "List height" });

    await handle.focus();
    await page.keyboard.press("ArrowDown");
    await expect(sheet(root)).toHaveAttribute("data-snap", "peek");
    // Dragged down, the numbers are still there and still work.
    await expect(tile(root, "Reported")).toBeInViewport();

    await page.keyboard.press("End");
    await expect(sheet(root)).toHaveAttribute("data-snap", "full");
  });

  test("the filters are a page of the sheet, and its button says what is left", async ({ page }) => {
    const root = await openPhone(page);

    await root.getByRole("button", { name: "Filters", exact: true }).click();
    await root.getByRole("checkbox", { name: /^Lime/ }).click();
    // The list behind is live, so the number on the button is the real one.
    await root.getByRole("button", { name: "Show 2,350 devices" }).click();

    await expect(root.getByRole("status")).toHaveText("2,350 of 3,200 devices");
    // The count rides on the button, so a filtered list is never mistaken
    // for a short one.
    const filters = root.getByRole("button", { name: "Filters, 1 narrowing the list" });
    await expect(filters).toBeVisible();

    await filters.click();
    await root.getByRole("button", { name: "Clear", exact: true }).click();
    await root.getByRole("button", { name: "Show 3,200 devices" }).click();
    await expect(root.getByRole("status")).toHaveText("3,200 devices");
  });

  test("the key is behind a button, and takes a regulation type off the map", async ({ page }) => {
    const root = await openPhone(page);

    const key = root.getByRole("button", { name: "Map key and regulations" });
    await expect(key).toHaveAttribute("aria-expanded", "false");
    await key.click();
    await expect(key).toHaveAttribute("aria-expanded", "true");
    // The key wants the map it is the key to, so the sheet gets out of it.
    await expect(sheet(root)).toHaveAttribute("data-snap", "peek");

    await root.getByRole("tab", { name: "Regulations" }).click();
    const noGo = root
      .getByRole("tabpanel")
      .locator("button[aria-pressed]")
      .filter({ hasText: /^No go/ });
    await expect(noGo).toHaveAttribute("aria-pressed", "true");
    await noGo.click();
    await expect(noGo).toHaveAttribute("aria-pressed", "false");
  });

  test("the basemap stands on the map, not in the key", async ({ page }) => {
    const root = await openPhone(page);

    // A control of the map, one tap away: under the key's button.
    const tile = root.getByRole("button", { name: "Basemap: Plan" });
    await expect(tile).toBeVisible();
    await tile.click();
    await page.getByRole("radio", { name: /Satellite/ }).click();
    await expect(root.getByRole("button", { name: "Basemap: Satellite" })).toBeVisible();

    // And the key is the key: what the marks mean, and nothing about what
    // they are drawn on.
    await root.getByRole("button", { name: "Map key and regulations" }).click();
    await expect(root.getByRole("tab", { name: "Regulations" })).toBeVisible();
    await expect(root.getByRole("button", { name: /^Basemap:/ })).toHaveCount(0);
    await expect(root.getByText("Basemap", { exact: true })).toHaveCount(0);
  });

  test("the phone has no blocking accessibility violations, list, card and filters", async ({ page }) => {
    const root = await openPhone(page);
    await expectNoBlockingViolations(page);

    await root.locator("[data-plate]").first().click();
    await expect(root.getByRole("region", { name: /, details$/ })).toBeVisible();
    await expectNoBlockingViolations(page);

    await root.getByRole("button", { name: /^Close / }).click();
    await root.getByRole("button", { name: "Filters", exact: true }).click();
    await expect(root.getByRole("checkbox", { name: /^Lime/ })).toBeVisible();
    await expectNoBlockingViolations(page);
  });
});

test.describe("on a tablet", () => {
  test.use({ viewport: TABLET, hasTouch: true });

  async function openTablet(page: Page) {
    const root = await open(page);
    await expect(root).toHaveAttribute("data-layout", "tablet");
    await root.locator("[data-slot=table] tbody tr").first().waitFor();
    return root;
  }

  test("it is the desktop's map over its table, without the columns it has no room for", async ({ page }) => {
    const root = await openTablet(page);

    await expect(root.locator("canvas.maplibregl-canvas")).toBeVisible();
    await expect(root.getByRole("status")).toContainText("3,200 of 3,200 devices");
    // The key stays open on a tablet: there is a corner of the map for it.
    await expect(root.getByRole("tab", { name: "Fleet size" })).toBeVisible();
    await expect(root.getByRole("columnheader", { name: /Current status/ })).toBeVisible();
    // Whether a vehicle was reported is the Reported tile's question here.
    await expect(root.getByRole("columnheader", { name: /^Reported/ })).toHaveCount(0);
  });

  test("the column a tablet opens without is one tick away", async ({ page }) => {
    const root = await openTablet(page);

    await root.getByRole("button", { name: "Table settings" }).click();
    await page.getByRole("menuitemcheckbox", { name: "Reported" }).click();
    await expect(root.getByRole("columnheader", { name: /^Reported/ })).toBeVisible();
  });

  test("a row opens the card beside the key, and neither covers the other", async ({ page }) => {
    const root = await openTablet(page);

    const first = root.locator("[data-slot=table] tbody tr").first();
    const plate = (await first.getAttribute("data-plate")) ?? "";
    expect(plate).not.toBe("");
    await first.click();

    const card = root.getByRole("region", { name: `${plate}, details` });
    await expect(card).toBeVisible();
    const key = root.getByRole("tab", { name: "Fleet size" });
    await expect(key).toBeVisible();

    const cardBox = (await card.boundingBox())!;
    const keyBox = (await key.boundingBox())!;
    expect(keyBox.x + keyBox.width).toBeLessThan(cardBox.x);

    await card.getByRole("button", { name: `Close ${plate}` }).click();
    await expect(card).toHaveCount(0);
  });

  test("the tablet has no blocking accessibility violations, card open", async ({ page }) => {
    const root = await openTablet(page);
    await root.locator("[data-slot=table] tbody tr").first().click();
    await expect(root.getByRole("region", { name: /, details$/ })).toBeVisible();
    await expectNoBlockingViolations(page);
  });
});

test.describe("on a tablet-sized window, with a mouse", () => {
  // No `hasTouch`: the width is a tablet's and the pointer is not a finger.
  test.use({ viewport: TABLET });

  const height = async (locator: Locator) => (await locator.boundingBox())!.height;

  test("the arrangement is the tablet's and the sizes are the desktop's", async ({ page }) => {
    const root = await open(page);
    await expect(root).toHaveAttribute("data-layout", "tablet");
    await root.locator("[data-slot=table] tbody tr").first().waitFor();

    // The width chooses where things stand; the pointer chooses how big they
    // are. A 44px tab strip under a mouse was a tablet's size in a window
    // nobody was touching.
    expect(await height(root.locator("[data-slot=tabs-list]"))).toBe(32);
    expect(await height(root.getByRole("combobox", { name: /Search/ }))).toBeLessThan(40);
  });

  test("in the preview frame it fills the height, and the table keeps its share of it", async ({ page }) => {
    // The frame route, not the docs page: there the block is a figure with a
    // height of its own, and here it is given the whole viewport.
    await page.goto("/workspace/control-workspace");
    await settle(page);
    const root = page.locator("[data-slot=control-workspace]");
    const table = root.locator("[data-slot=table]").first();
    await table.locator("tbody tr").first().waitFor();

    expect(await height(root)).toBe(TABLET.height);
    const dock = async () => (await height(root)) - (await table.boundingBox())!.y;
    const before = await dock();
    // A little under half the block, less the toolbar above the table.
    expect(before).toBeGreaterThan(TABLET.height * 0.3);

    await page.setViewportSize({ width: TABLET.width, height: TABLET.height + 240 });
    await expect.poll(() => height(root)).toBe(TABLET.height + 240);
    // 45% of 240px more window is 108px more table -- and none at all while
    // the height was only read on the way in.
    await expect.poll(dock).toBeGreaterThan(before + 80);
  });
});

test.describe("on a desktop", () => {
  test.use({ viewport: DESKTOP });

  async function openDesktop(page: Page) {
    const root = await open(page);
    await expect(root).toHaveAttribute("data-layout", "desktop");
    // The rows are the last thing in: the fleet is generated, then windowed.
    await root.locator("[data-slot=table] tbody tr").first().waitFor();
    return root;
  }

  test("it opens on the whole fleet, and says how much of it is drawn", async ({ page }) => {
    const root = await openDesktop(page);

    await expect(tile(root, "Fleet size")).toHaveAttribute("aria-pressed", "true");
    await expect(tile(root, "Fleet size")).toContainText("3,200");
    // The count line is the truth about the table: all of them match, and a
    // page of them is in the document.
    await expect(root.getByRole("status")).toContainText("3,200 of 3,200 devices");
    await expect(root.locator("[data-slot=table] tbody tr[aria-selected]")).toHaveCount(0);
    await expect(root.locator("canvas.maplibregl-canvas")).toBeVisible();
  });

  test("a headline tile changes what the table lists and what the key counts", async ({ page }) => {
    const root = await openDesktop(page);

    await tile(root, "Infringements").click();
    await expect(tile(root, "Infringements")).toHaveAttribute("aria-pressed", "true");
    await expect(tile(root, "Fleet size")).toHaveAttribute("aria-pressed", "false");

    // The key's first tab is named after the tile, and the table narrows to
    // the vehicles breaking a rule -- with the column that says which rule.
    await expect(root.getByRole("tab").first()).toHaveText("Infringements");
    await expect(root.getByRole("status")).toContainText("27 of 3,200 devices");
    await expect(root.getByRole("menuitem", { name: /^Regulation/ })).toBeVisible();
  });

  test("a row opens the vehicle's card, and closing it lets go", async ({ page }) => {
    const root = await openDesktop(page);

    const first = root.locator("[data-slot=table] tbody tr").first();
    const locate = first.getByRole("button", { name: /^Show .+ on the map$/ });
    const plate = ((await locate.getAttribute("aria-label")) ?? "").replace(
      /^Show (.+) on the map$/,
      "$1",
    );
    expect(plate).not.toBe("");
    await first.click();

    const card = root.getByRole("region", { name: `${plate}, details` });
    await expect(card).toBeVisible();
    await expect(card.getByRole("button", { name: "Report device" })).toBeVisible();

    await card.getByRole("button", { name: `Close ${plate}` }).click();
    await expect(card).toHaveCount(0);
  });

  test("a report is sent from the card, counted, and then resolved", async ({ page }) => {
    const root = await openDesktop(page);
    await expect(tile(root, "Reported")).toContainText("71");

    const first = root.locator("[data-slot=table] tbody tr").first();
    const locate = first.getByRole("button", { name: /^Show .+ on the map$/ });
    const plate = ((await locate.getAttribute("aria-label")) ?? "").replace(
      /^Show (.+) on the map$/,
      "$1",
    );
    await first.click();
    const card = root.getByRole("region", { name: `${plate}, details` });
    await card.getByRole("button", { name: "Report device" }).click();

    // Nothing is sent without a reason, and the form says which answer is
    // missing rather than going quiet.
    await card.getByRole("button", { name: /^Send to / }).click();
    await expect(card.getByRole("alert")).toHaveText("Choose a reason.");
    await expect(tile(root, "Reported")).toContainText("71");

    await card.getByRole("radio", { name: "Blocking a ramp" }).click();
    await card.getByLabel("Comment (optional)").fill("Across the dropped kerb.");
    await card.getByRole("button", { name: /^Send to / }).click();

    // Sent: the card turns to the new case, and the case is one more on the
    // tile -- the same case, not a message about one.
    await expect(card.getByRole("heading", { name: /^Report C-\d+$/ })).toBeVisible();
    await expect(card.getByText("Open report", { exact: true })).toBeVisible();
    await expect(card.getByText("Across the dropped kerb.")).toBeVisible();
    await expect(card.getByRole("status")).toContainText(/^Report C-\d+ sent to /);
    await expect(tile(root, "Reported")).toContainText("72");
    await expectNoBlockingViolations(page);

    // Sending is not closing. The one who has just reported it is told who
    // it is waiting for and offered Done -- not Resolve and Reject, which
    // are somebody's next job and usually somebody else's.
    // The words stand twice, as the confirmation and as the first line of
    // the history; it is the confirmation that is being asked about.
    await expect(card.locator("[data-slot=control-case-sent]")).toHaveText(
      /^Sent to /,
    );
    await expect(card.getByText(/^Waiting for /)).toBeVisible();
    await expect(card.getByRole("button", { name: "Resolve" })).toHaveCount(0);
    await expect(card.getByRole("button", { name: "Reject" })).toHaveCount(0);
    // Still one press away, for when it is the same person after all.
    await expect(card.getByRole("button", { name: "Update status" })).toBeVisible();

    // A vehicle with a case open cannot be reported twice. The button is not
    // greyed out: it is the way to the case.
    await card.getByRole("button", { name: "Done" }).click();
    await expect(card.getByRole("button", { name: "Report device" })).toHaveCount(0);
    // By its exact name: the reading above it is also a way to the case.
    await card.getByRole("button", { name: "View report", exact: true }).click();

    // Opened on purpose, the case has its two answers ready. Closing asks
    // once, and needs to know how it ended.
    await card.getByRole("button", { name: "Resolve" }).click();
    await card.getByRole("button", { name: "Mark resolved" }).click();
    await expect(card.getByRole("alert")).toHaveText("Choose how it ended.");
    await card.getByRole("radio", { name: "Removed by the city" }).click();
    await card.getByRole("button", { name: "Mark resolved" }).click();

    await expect(card.getByText("Resolved · Removed by the city")).toBeVisible();
    await expect(tile(root, "Reported")).toContainText("71");
    await expect(card.getByRole("button", { name: "Report again" })).toBeVisible();
  });

  test("a row of the case list opens its case, not the vehicle's card", async ({ page }) => {
    const root = await openDesktop(page);
    await tile(root, "Reported").click();

    const row = root.locator("[data-slot=table] tbody tr[data-plate]").first();
    const plate = (await row.getAttribute("data-plate")) ?? "";
    await row.click();

    const card = root.getByRole("region", { name: `${plate}, details` });
    await expect(card.getByRole("heading", { name: /^Report C-\d+$/ })).toBeVisible();
    await expect(card.getByRole("heading", { name: "What happened" })).toBeVisible();
    await expectNoBlockingViolations(page);

    // The card is one step back, and it knows the vehicle has a case.
    await card.getByRole("button", { name: `Back to ${plate}` }).click();
    await expect(card.getByRole("heading", { name: plate })).toBeVisible();
  });

  test("the key takes a regulation type off the map, and puts it back", async ({ page }) => {
    const root = await openDesktop(page);

    await root.getByRole("tab", { name: "Regulations" }).click();
    const panel = root.getByRole("tabpanel");
    const noGo = panel.locator("button[aria-pressed]").filter({ hasText: /^No go/ });
    const all = panel.locator("button[aria-pressed]").filter({ hasText: /^All regulations/ });

    await expect(noGo).toHaveAttribute("aria-pressed", "true");
    await noGo.click();
    await expect(noGo).toHaveAttribute("aria-pressed", "false");
    // One type off is neither all nor none, and the row that sums them says so.
    await expect(all).toHaveAttribute("aria-pressed", "mixed");

    await all.click();
    await expect(noGo).toHaveAttribute("aria-pressed", "true");
    await expect(all).toHaveAttribute("aria-pressed", "true");
  });

  test("the desktop has no blocking accessibility violations, card open", async ({ page }) => {
    const root = await openDesktop(page);
    await root.locator("[data-slot=table] tbody tr").first().click();
    await expect(root.getByRole("region", { name: /, details$/ })).toBeVisible();
    await expectNoBlockingViolations(page);
  });
});
