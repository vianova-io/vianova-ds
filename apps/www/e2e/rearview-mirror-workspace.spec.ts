import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { settle } from "./examples";

/**
 * The Rearview Mirror page's journeys: a question picked over the map, the
 * time changed in the sentence, and the dashboard's filters, on a desktop and
 * on a phone.
 */

/* The block mounts MapLibre: the budget is the fixture's, as Control's is. */
test.describe.configure({ timeout: 90_000 });

const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 800 };

async function open(page: Page, size: { width: number; height: number }) {
  await page.setViewportSize(size);
  await page.goto("/workspace/rearview-mirror-workspace");
  const root = page.locator("[data-slot=rearview-mirror-workspace]");
  await expect(root).toBeVisible();
  await settle(page);
  return root;
}

const time = (page: Page) => page.getByRole("textbox", { name: "Time" });

async function hasNoBlockingViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .include("[data-slot=rearview-mirror-workspace]")
    .analyze();
  const blocking = violations.filter((v) =>
    ["serious", "critical"].includes(v.impact ?? ""),
  );
  expect(
    blocking.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`),
  ).toEqual([]);
}

test("the time is changed from the bar over it, and typed", async ({
  page,
}) => {
  await open(page, DESKTOP);
  await expect(time(page)).toHaveValue("5:50 PM");
  await time(page).click();
  const bar = page.getByRole("group", { name: "Change the time" });
  await bar.getByRole("button", { name: "AM" }).click();
  await expect(time(page)).toHaveValue("5:50 AM");
  await bar.getByRole("button", { name: "5 minutes later" }).click();
  await expect(time(page)).toHaveValue("5:55 AM");

  await page.keyboard.type("17:10");
  await page.keyboard.press("Enter");
  await expect(time(page)).toHaveValue("5:10 PM");
  await expect(bar).toBeHidden();
});

test("the block leaves the page's address alone", async ({ page }) => {
  await open(page, DESKTOP);
  await time(page).click();
  await page.getByRole("button", { name: "5 minutes later" }).click();
  // Longer than the wait before an address would be written.
  await page.waitForTimeout(600);
  expect(new URL(page.url()).search).toBe("");
});

test("the blue is the workspace's own, and its popups'", async ({ page }) => {
  await open(page, DESKTOP);
  const primary = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((el) => getComputedStyle(el).getPropertyValue("--primary"));
  expect(await primary("html")).not.toBe("#2563eb");
  expect(await primary("[data-slot=rearview-mirror-workspace]")).toBe(
    "#2563eb",
  );
  await page.getByRole("button", { name: "How it works" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(await primary("[role=dialog]")).toBe("#2563eb");
});

test("on a phone the arrows change the question and the tray opens", async ({
  page,
}) => {
  await open(page, PHONE);
  await page.getByRole("button", { name: /^Next question/ }).click();
  await expect(page.getByText("Where was it slow?").first()).toBeVisible();
  await page.getByRole("button", { name: "Show the chart" }).click();
  await expect(
    page.getByRole("button", { name: "Hide the chart" }),
  ).toBeVisible();
  await hasNoBlockingViolations(page);
});

test("on a phone the dashboard's filters are in the tray", async ({ page }) => {
  await open(page, PHONE);
  await page.getByRole("radio", { name: "Dashboard" }).check({ force: true });
  await page.getByRole("button", { name: /^Filters, none/ }).click();
  await page.getByRole("button", { name: "Crash", exact: true }).click();
  await expect(page.getByText("1 filter applied")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByText("No filters applied")).toBeVisible();
  await hasNoBlockingViolations(page);
});

test("both views pass axe on a desktop", async ({ page }) => {
  await open(page, DESKTOP);
  await hasNoBlockingViolations(page);
  await page.getByRole("radio", { name: "Dashboard" }).check({ force: true });
  await settle(page);
  await hasNoBlockingViolations(page);
});

test("the dashboard opens with the answer, in halves on a wide screen", async ({
  page,
}) => {
  const root = await open(page, DESKTOP);
  await page.getByRole("radio", { name: "Dashboard" }).check({ force: true });
  const card = (name: string) => root.getByRole("region", { name });
  const answer = card("Time saved");
  await expect(answer.getByRole("heading", { level: 2 })).toHaveText(
    "The express lanes saved 21 min",
  );
  // The chart says the same two trips the large number is between.
  await expect(answer.getByText("GP lanes 44 min")).toBeVisible();
  await expect(answer.getByText("Express lanes 23 min")).toBeVisible();

  const box = async (name: string) => (await card(name).boundingBox())!;
  const beside = async () => {
    const left = await box("Time saved");
    return (await box("Speed through the day")).x >= left.x + left.width;
  };
  expect(await beside()).toBe(true);
  await page.setViewportSize({ width: 1100, height: 800 });
  await expect.poll(beside).toBe(false);
});

test("full screen covers the page, keeps the moment, and comes back", async ({
  page,
}) => {
  await page.setViewportSize(DESKTOP);
  await page.goto("/blocks/rearview-mirror-workspace");
  const root = page.locator("[data-slot=rearview-mirror-workspace]");
  await expect(root).toBeVisible();
  await settle(page);
  await page.evaluate(() => window.scrollTo(0, 120));
  const before = (await root.boundingBox())!;

  await time(page).click();
  await page.keyboard.type("17:10");
  await page.keyboard.press("Enter");
  await root.getByRole("button", { name: "Full screen", exact: true }).click();
  const exit = root.getByRole("button", { name: "Exit full screen" });
  await expect(exit).toBeVisible();
  const covers = () =>
    root.evaluate((el) => {
      const { x, y, width, height } = el.getBoundingClientRect();
      return [x, y, width - innerWidth, height - innerHeight];
    });
  await expect.poll(covers).toEqual([0, 0, 0, 0]);
  await expect(time(page)).toHaveValue("5:10 PM");
  // The site's own header is behind, and out of the keyboard's reach.
  const reachable = () =>
    page
      .getByRole("link", { name: "Vianova DS" })
      .evaluate((el) => !el.closest("[inert]"));
  expect(await reachable()).toBe(false);

  // What opens over the tool is still on top of it.
  await root.getByRole("button", { name: "How it works" }).click();
  const close = page.getByRole("dialog").getByRole("button", { name: "Close" });
  await close.click();
  await expect(page.getByRole("dialog")).toBeHidden();

  await exit.click();
  await expect
    .poll(async () => (await root.boundingBox())!.y)
    .toBeCloseTo(before.y, 0);
  expect((await root.boundingBox())!.height).toBe(before.height);
  expect(await reachable()).toBe(true);
  await expect(time(page)).toHaveValue("5:10 PM");
});

test("on a phone the full screen button fits in the bar", async ({ page }) => {
  // As narrow as the design system's own page leaves it.
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/blocks/rearview-mirror-workspace");
  const root = page.locator("[data-slot=rearview-mirror-workspace]");
  await expect(root).toBeVisible();
  await settle(page);
  const button = (await root
    .getByRole("button", { name: "Full screen", exact: true })
    .boundingBox())!;
  const block = (await root.boundingBox())!;
  expect(button.x + button.width).toBeLessThanOrEqual(block.x + block.width);
});
