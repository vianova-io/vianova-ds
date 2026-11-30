import { fileURLToPath } from "node:url";

import { expect, test, type Locator, type Page } from "@playwright/test";

import { settle } from "./examples";

/**
 * The Data Hub's preview table sorts by what a column's values are, not by
 * what `inferColumns` called it.
 *
 * Both cases here need REAL rows, which only an upload provides: a sample
 * dataset carries no `preview`, so `previewRows` generates filler, and its
 * filler for an id column is numeric -- which is exactly the case that never
 * had the bug. So the MDS sample is uploaded, as a reader would.
 */

/** Resolved from this file, so the run's working directory does not matter. */
const CSV = fileURLToPath(new URL("../public/data/mds-trips-lisbon.csv", import.meta.url));

async function openWithUpload(page: Page) {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/blocks/datahub-workspace");
  await settle(page);
  const root = page.locator("[data-slot=datahub-workspace]");

  // The input is `sr-only` and always mounted, so it takes files directly.
  await root.getByLabel("Choose a CSV file to upload").setInputFiles(CSV);

  // Uploading opens the new dataset's detail view by itself.
  await expect(root.getByRole("tab", { name: /Data preview/ })).toBeVisible();
  await root.getByRole("tab", { name: /Data preview/ }).click();
  await expect(root.locator("tbody tr").first()).toBeVisible();
  return root;
}

/** The index of a named column, so the test does not hard-code the CSV's order. */
async function columnIndex(root: Locator, name: string) {
  const names = await root.locator("thead th").allInnerTexts();
  const i = names.findIndex((t) => t.trim() === name);
  expect(i, `a ${name} column`).toBeGreaterThanOrEqual(0);
  return i;
}

async function columnValues(root: Locator, index: number) {
  return (
    await root.locator(`tbody tr td:nth-child(${index + 1})`).allInnerTexts()
  ).map((t) => t.trim());
}

function header(root: Locator, name: string) {
  return root.getByRole("columnheader").filter({ hasText: name });
}

test("a UUID id column reorders, and aria-sort tells the truth about it", async ({
  page,
}) => {
  const root = await openWithUpload(page);
  const i = await columnIndex(root, "trip_id");
  const fileOrder = await columnValues(root, i);

  // `trip_id` is typed `id` from its NAME, but holds UUIDs. The old comparator
  // did `Number(uuid) - Number(uuid)`, so every pair compared equal and the
  // rows never moved while the header claimed they had.
  await header(root, "trip_id").getByRole("button").click();
  await expect(header(root, "trip_id")).toHaveAttribute("aria-sort", "ascending");

  const ascending = await columnValues(root, i);
  expect(ascending).not.toEqual(fileOrder);
  expect(ascending).toEqual([...ascending].sort((a, b) => a.localeCompare(b)));

  await header(root, "trip_id").getByRole("button").click();
  await expect(header(root, "trip_id")).toHaveAttribute("aria-sort", "descending");
  expect(await columnValues(root, i)).toEqual([...ascending].reverse());

  // The third click is the third state: back to the order the file arrived in.
  await header(root, "trip_id").getByRole("button").click();
  await expect(header(root, "trip_id")).toHaveAttribute("aria-sort", "none");
  expect(await columnValues(root, i)).toEqual(fileOrder);
});

test("a number column sorts numerically, not as text", async ({ page }) => {
  const root = await openWithUpload(page);
  const i = await columnIndex(root, "trip_duration");

  await header(root, "trip_duration").getByRole("button").click();
  const ascending = (await columnValues(root, i)).map(Number);

  // The sample mixes two-, three- and four-digit durations, so text order
  // would open on a 1xxx and this would fail rather than pass by luck.
  expect(ascending).toEqual([...ascending].sort((a, b) => a - b));
  expect(ascending.some((n) => n < 1000)).toBe(true);
  expect(ascending.some((n) => n >= 1000)).toBe(true);
  expect(ascending[0]).toBeLessThan(1000);
});

test("a semicolon export's decimal commas sort as numbers", async ({ page }) => {
  // The other half of the same bug, and it needs its own file: `NUMBER` calls
  // `1,5` a number because a semicolon delimiter exists to parse French and
  // Belgian exports, which write decimals that way -- and `Number("1,5")` is
  // NaN. Built here rather than committed, since three rows is the whole case.
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/blocks/datahub-workspace");
  await settle(page);
  const root = page.locator("[data-slot=datahub-workspace]");

  await root.getByLabel("Choose a CSV file to upload").setInputFiles({
    name: "brussels-export.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("duration;name\n1,5;a\n10,25;b\n2,75;c\n"),
  });
  await root.getByRole("tab", { name: /Data preview/ }).click();

  const i = await columnIndex(root, "duration");
  await header(root, "duration").getByRole("button").click();

  // Numeric: 1,5 · 2,75 · 10,25. As text it would be 1,5 · 10,25 · 2,75.
  expect(await columnValues(root, i)).toEqual(["1,5", "2,75", "10,25"]);
});
