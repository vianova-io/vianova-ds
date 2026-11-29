import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

import { settle } from "./examples";

/**
 * The Control page's journeys, driven end to end.
 *
 * The crawls -- a11y, focus ring, touch floor, responsive -- all look at the
 * page as it opens. Everything this page is for happens after that: a held
 * report is sent, an operator answers, a controller reports a vehicle. So
 * each test here finishes one of those and reads the result back, per role,
 * because the roles are the design: the same report offers four different
 * things to four different people.
 *
 * The phone tests go through the sheet's rows, which is how a case is opened
 * on a phone. One desktop test goes through the map, because a mark that
 * draws and cannot be tapped passes every other suite in this folder.
 */

const BLOCKING = new Set(["serious", "critical"]);

const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1440, height: 900 };

/** Must match `CENTER` and `ZOOM` in the block. */
const CENTER: [number, number] = [-9.1392, 38.7133];
const ZOOM = 15.2;
/** MapLibre's tile size, which sets the scale `project` works in. */
const TILE = 512;
/** LIS-159, the held citizen report. Must match `SAMPLE_REPORTS`. */
const PENDING: [number, number] = [-9.1385, 38.7118];

async function open(page: Page) {
  await page.goto("/blocks/control-workspace");
  await settle(page);
  const root = page.locator("[data-slot=control-workspace]");
  await expect(root.getByRole("heading", { name: "Control" })).toBeVisible();
  return root;
}

const row = (root: Locator, caseNumber: string) =>
  root.locator("[data-slot=control-report-link]").filter({ hasText: caseNumber });

const viewAs = (root: Locator, role: string) =>
  root.getByLabel("View as").selectOption(role);

/** Web Mercator at the block's zoom: the arithmetic MapLibre does. */
function project([lon, lat]: readonly [number, number]) {
  const scale = TILE * 2 ** ZOOM;
  const sin = Math.sin((lat * Math.PI) / 180);
  return {
    x: ((lon + 180) / 360) * scale,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale,
  };
}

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

  test("the list opens on what waits on the city, held reports first", async ({ page }) => {
    const root = await open(page);
    const rows = root.locator("[data-slot=control-report-link]");
    await expect(rows.first()).toContainText("LIS-159");
    await expect(rows.first()).toContainText("Pending review");
    // Closed reports are a choice, not the default.
    await expect(row(root, "LIS-178")).toHaveCount(0);
    await root.getByRole("button", { name: /^Closed/ }).click();
    await expect(row(root, "LIS-178")).toBeVisible();
  });

  test("a coordinator picks the operator of a held report and it is sent", async ({ page }) => {
    const root = await open(page);
    await row(root, "LIS-159").click();

    const report = root.locator("[data-slot=control-report]");
    await expect(report.getByText("Pending review")).toBeVisible();
    await root.getByRole("button", { name: "Review and send" }).click();

    // Sending with no operator is refused, and says why.
    await root.getByRole("button", { name: "Send to operator" }).click();
    await expect(root.getByText("Choose the operator to send it to.")).toBeVisible();

    await root.getByLabel("Which operator is it?").selectOption("Dott");
    await root.getByRole("button", { name: "Send to operator" }).click();

    await expect(report.locator("[data-slot=status-badge]").first()).toHaveText("New");
    await expect(report.getByText("E-mail to Dott with the link to this case")).toBeVisible();
    await expectNoBlockingViolations(page);
  });

  test("an operator sees only its own reports, and opening one marks it seen", async ({ page }) => {
    const root = await open(page);
    await viewAs(root, "operator");

    // Voi's two open reports, and nobody else's.
    await expect(root.locator("[data-slot=control-report-link]")).toHaveCount(2);
    await expect(row(root, "LIS-184")).toHaveCount(0);

    await row(root, "LIS-182").click();
    const report = root.locator("[data-slot=control-report]");
    await expect(report.locator("[data-slot=status-badge]").first()).toHaveText("Seen");
    await expect(report.getByText("Voi opened the case")).toBeVisible();
  });

  test("an operator marks a report fixed on site and it leaves the work list", async ({ page }) => {
    const root = await open(page);
    await viewAs(root, "operator");
    await row(root, "LIS-182").click();

    await root.getByRole("button", { name: "Fixed on site" }).click();
    await root.getByLabel("Comment (optional)").fill("Moved to the bay on Rua Garrett.");
    await root.getByRole("button", { name: "Mark fixed" }).click();

    const report = root.locator("[data-slot=control-report]");
    await expect(report.locator("[data-slot=status-badge]").first()).toContainText("Resolved");
    await expect(report.getByText("Moved to the bay on Rua Garrett.")).toBeVisible();
    // Nothing more to do to it, and it says how to carry on.
    await expect(root.getByRole("button", { name: "Fixed on site" })).toHaveCount(0);

    await root.getByRole("button", { name: "Back to the list" }).click();
    await expect(row(root, "LIS-182")).toHaveCount(0);
    await expect(root.locator("[data-slot=control-report-link]")).toHaveCount(1);
  });

  test("a rejection needs a reason, and 'Other' needs a comment", async ({ page }) => {
    const root = await open(page);
    await viewAs(root, "operator");
    await row(root, "LIS-160").click();

    await root.getByRole("button", { name: "Reject", exact: true }).click();
    await root.getByRole("button", { name: "Reject report" }).click();
    await expect(root.getByText("Choose a reason.")).toBeVisible();

    await root.getByRole("radio", { name: "Other" }).click();
    await root.getByRole("button", { name: "Reject report" }).click();
    await expect(root.getByText("Say why, so the city can check.")).toBeVisible();

    await root.getByRole("radio", { name: "Legal parking" }).click();
    await root.getByRole("button", { name: "Reject report" }).click();
    await expect(
      root.locator("[data-slot=control-report] [data-slot=status-badge]").first(),
    ).toContainText("Rejected");
    await expectNoBlockingViolations(page);
  });

  test("a controller can read a report and cannot review or delete it", async ({ page }) => {
    const root = await open(page);
    await viewAs(root, "controller");
    await row(root, "LIS-159").click();

    await expect(root.getByRole("button", { name: "Review and send" })).toHaveCount(0);
    await expect(root.getByRole("button", { name: "Delete" })).toHaveCount(0);
    await expect(
      root.getByText("A coordinator picks the operator before this is sent."),
    ).toBeVisible();
  });

  test("the filters narrow the list and say how many are left", async ({ page }) => {
    const root = await open(page);
    await root.getByRole("button", { name: "Filters" }).click();
    await root.getByRole("button", { name: "Voi", exact: true }).click();
    await root.getByRole("button", { name: "Show 2 reports" }).click();

    await expect(root.locator("[data-slot=control-report-link]")).toHaveCount(2);
    // The count rides on the button, so a filtered list is never mistaken
    // for a short one.
    await expect(root.getByRole("button", { name: "Filters, 1 on" })).toBeVisible();
  });
});

test.describe("on a desktop", () => {
  test.use({ viewport: DESKTOP });

  test("a report tapped on the map can be managed from there", async ({ page }) => {
    const root = await open(page);
    const canvas = root.locator("canvas.maplibregl-canvas");
    await canvas.waitFor();
    // The report layer is added once the style and the theme colours are in.
    await page.waitForTimeout(2_500);

    const box = await canvas.boundingBox();
    if (!box) throw new Error("the map canvas never laid out");
    const centre = project(CENTER);
    const point = project(PENDING);
    await page.mouse.click(
      box.x + box.width / 2 + (point.x - centre.x),
      box.y + box.height / 2 + (point.y - centre.y),
    );

    const card = root.locator("[data-slot=control-selection]");
    await expect(card).toContainText("LIS-159");
    await card.getByRole("button", { name: "Manage report" }).click();
    await expect(
      page.getByRole("dialog", { name: "Manage reported device · LIS-159" }),
    ).toBeVisible();
  });

  test("a controller reports a vehicle, and it cannot be reported twice", async ({ page }) => {
    const root = await open(page);
    await viewAs(root, "controller");
    await root.locator('label[title="Vehicles"]').click();

    const table = root.locator("[data-slot=control-table]");
    // The first vehicle that can still be reported: one with no open case.
    const vehicleRow = table
      .getByRole("row")
      .filter({ has: page.getByRole("button", { name: /^Report / }) })
      .first();
    await vehicleRow.waitFor();
    const vehicleId = (await vehicleRow.getByRole("cell").first().innerText()).trim();
    await vehicleRow.getByRole("button", { name: /^Report / }).click();

    const form = page.getByRole("dialog", { name: "Report device" });
    await form.getByRole("button", { name: /^Send to/ }).click();
    await expect(form.getByText("Choose a reason.")).toBeVisible();
    await form.getByRole("radio", { name: "Improper parking" }).click();
    await form.getByRole("button", { name: /^Send to/ }).click();

    // The new case opens, numbered after the last one.
    const report = page.getByRole("dialog", { name: /Manage reported device · LIS-186/ });
    await expect(report).toBeVisible();
    await expect(report.getByText("Reported by You")).toBeVisible();
    await page.keyboard.press("Escape");

    // The vehicle now carries its case and has no Report button.
    const reported = table.getByRole("row").filter({ hasText: vehicleId });
    await expect(reported).toContainText("LIS-186");
    await expect(reported.getByRole("button", { name: /^Report / })).toHaveCount(0);
  });

  test("an operator marks several reports as seen in one go", async ({ page }) => {
    const root = await open(page);
    await viewAs(root, "operator");

    await root.getByRole("checkbox", { name: "Select LIS-160" }).click();
    await root.getByRole("checkbox", { name: "Select LIS-182" }).click();
    await root.getByRole("button", { name: "Mark as seen" }).click();

    const table = root.locator("[data-slot=control-table]");
    await expect(table.getByRole("row").filter({ hasText: "LIS-160" })).toContainText("Seen");
    await expect(table.getByRole("row").filter({ hasText: "LIS-182" })).toContainText("Seen");
  });
});
