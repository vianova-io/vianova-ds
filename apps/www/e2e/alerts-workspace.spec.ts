import { expect, test, type Page } from "@playwright/test";

import { settle } from "./examples";

/**
 * What Katell asked of the Alerts page on 30 Nov, read back from the page.
 *
 * The crawls -- a11y, focus ring, touch floor, responsive -- look at the page
 * as it opens, as an admin. Three of her four points only show after that:
 * who a bin is drawn for is a matter of who is looking, a batch delete asks
 * only once ticks exist, and a tag is only the same as the dialog's chip if
 * it still does what the text it replaced did.
 *
 * The sample these lean on: six rows, one of them made by a no-parking rule,
 * and one -- "Monday summary for the council" -- made by the viewer.
 */

const DESKTOP = { width: 1440, height: 900 };

const MINE = "Monday summary for the council";
const THEIRS = "Low battery scooters";
const RULES = "No parking · Historic centre";

async function open(page: Page) {
  await page.goto("/blocks/alerts-workspace");
  await settle(page);
  const root = page.locator("[data-slot=alerts-workspace]");
  await expect(root.getByRole("heading", { name: "Alerts" })).toBeVisible();
  return root;
}

test.use({ viewport: DESKTOP });

test("Source is a column: Regulations for a rule's alert, Alerts for the rest", async ({
  page,
}) => {
  const root = await open(page);
  await expect(root.getByRole("columnheader", { name: "Source" })).toBeVisible();

  const rule = root.getByRole("row").filter({ hasText: RULES });
  await expect(rule.locator("[data-slot=alert-source]")).toHaveText("Regulations");
  const other = root.getByRole("row").filter({ hasText: THEIRS });
  await expect(other.locator("[data-slot=alert-source]")).toHaveText("Alerts");

  await expect(root.locator("[data-source=report]")).toHaveCount(1);
  // The badge it replaces is gone, not kept beside it.
  await expect(root.getByText("Reported device", { exact: true })).toHaveCount(0);
});

test("an admin has a bin on every alert but the rule's", async ({ page }) => {
  const root = await open(page);
  await expect(root.locator("[data-slot=alert-delete]")).toHaveCount(5);
  const rule = root.getByRole("row").filter({ hasText: RULES });
  await expect(rule.locator("[data-slot=alert-delete]")).toHaveCount(0);
});

test("a member has a bin on their own alert and no other", async ({ page }) => {
  const root = await open(page);
  await root.getByLabel("View as").selectOption("member");

  await expect(root.locator("[data-slot=alert-delete]")).toHaveCount(1);
  await expect(
    root.getByRole("button", { name: `Delete ${MINE}`, exact: true }),
  ).toBeVisible();

  // The switch is not the bin: turning an alert off stays open to everyone.
  await expect(
    root.getByRole("switch", { name: `Turn off ${THEIRS}`, exact: true }),
  ).toBeEnabled();
});

test("a member cannot tick, or delete from its editor, an alert that is not theirs", async ({
  page,
}) => {
  const root = await open(page);
  await root.getByLabel("View as").selectOption("member");

  await root.locator("[data-slot=table-settings]").click();
  await page.getByRole("menuitemcheckbox", { name: "Select rows" }).click();
  await page.keyboard.press("Escape");
  await expect(
    root.getByRole("checkbox", { name: `Select ${MINE}`, exact: true }),
  ).toBeEnabled();
  await expect(
    root.getByRole("checkbox", {
      name: `${THEIRS} can be deleted by Anja Reiter or an admin`,
      exact: true,
    }),
  ).toBeDisabled();

  await root.getByRole("button", { name: THEIRS, exact: true }).click();
  const bar = root.locator("[data-slot=alert-save-bar]");
  await expect(bar).toBeVisible();
  await expect(bar.getByRole("button", { name: "Delete" })).toHaveCount(0);
});

test("a ticked batch asks before it deletes", async ({ page }) => {
  const root = await open(page);
  await root.locator("[data-slot=table-settings]").click();
  await page.getByRole("menuitemcheckbox", { name: "Select rows" }).click();
  await page.keyboard.press("Escape");

  await root.getByRole("checkbox", { name: `Select ${MINE}`, exact: true }).click();
  await root.getByRole("checkbox", { name: `Select ${THEIRS}`, exact: true }).click();
  await root.getByRole("button", { name: "Delete", exact: true }).click();

  const dialog = page.getByRole("alertdialog");
  await expect(dialog.getByRole("heading")).toHaveText("Delete 2 alerts?");
  // Nothing has gone yet: asking is the point. By slot, not by role: the
  // page behind an open dialog is hidden from the accessibility tree.
  await expect(
    root.locator("[data-slot=alert-open-link]").filter({ hasText: MINE }),
  ).toHaveCount(1);

  await dialog.getByRole("button", { name: "Delete 2 alerts" }).click();
  await expect(root.getByRole("button", { name: MINE, exact: true })).toHaveCount(0);
  await expect(root.getByRole("button", { name: THEIRS, exact: true })).toHaveCount(0);
  await expect(root.getByText("2 alerts deleted")).toBeVisible();
});

test("Recipients lists the alerts someone gets as tags, and a tag opens its alert", async ({
  page,
}) => {
  const root = await open(page);
  await root.getByRole("tab", { name: /Recipients/ }).click();

  const tags = root.locator("[data-slot=recipient-alert]");
  await expect(tags.first()).toBeVisible();
  // A tag, not a word in a comma-separated sentence.
  await expect(tags.first().locator("[data-slot=tag]")).toBeVisible();
  await expect(tags.first()).not.toContainText(",");

  await tags.filter({ hasText: THEIRS }).first().click();
  await expect(root.locator("[data-slot=alert-save-bar]")).toBeVisible();
  await expect(root.locator("[data-slot=alert-panel]")).toBeVisible();
});
