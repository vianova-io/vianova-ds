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
 * The block is two layouts. Below 1024px it is the sheet: a held report is
 * sent, an operator answers, a controller reads a case -- per role, because
 * there the roles are the design. The phone tests go through the sheet's
 * rows, which is how a case is opened on a phone.
 *
 * From 1024px it is the desktop workspace, which reads the whole fleet: a
 * headline tile chooses what the map and the table are about, a row opens a
 * vehicle's card, the key takes a regulation type off the map. Those are the
 * desktop tests. The desktop has no report form yet, so nothing here files or
 * manages a report above 1024px.
 */

const BLOCKING = new Set(["serious", "critical"]);

const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1440, height: 900 };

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

  async function openDesktop(page: Page) {
    const root = await open(page);
    await expect(root).toHaveAttribute("data-layout", "desktop");
    // The rows are the last thing in: the fleet is generated, then windowed.
    await root.locator("[data-slot=table] tbody tr").first().waitFor();
    return root;
  }

  const tile = (root: Locator, name: string) =>
    root.locator("button[aria-pressed]").filter({ hasText: new RegExp(`^${name}`) });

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
