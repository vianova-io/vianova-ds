import { expect, test, type Page } from "@playwright/test";

/**
 * The three things Gothenburg's 391 actions found, pinned so they cannot come
 * back.
 *
 * Every one of them was a default rather than a bug in a page: a checkbox menu
 * that shut on the first tick, sibling menus that spent a click closing each
 * other, and a grid that said "no rows match the current filter" while it was
 * still loading. None of the three had a test.
 */

/**
 * The triggers are `menuitem`s, not buttons: inside a `Menubar` that is what
 * Base UI gives them, and it is the whole reason a sibling opens on one
 * click. The bar carries roving focus, so only one of them is tabbable.
 */
const trigger = (page: Page, label: string) =>
  page.getByRole("menuitem", { name: new RegExp(`^${label}`) });

async function openBar(page: Page) {
  await page.goto("/preview/facet-filter-bar");
  await expect(trigger(page, "Operator")).toBeVisible();
}

test("a checkbox menu stays open, so eight values take eight ticks and not eight trips", async ({
  page,
}) => {
  await openBar(page);
  await trigger(page, "Operator").click();

  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();

  // Three ticks without reopening. Before the default changed, the first tick
  // closed the menu and the second click landed on the map underneath.
  for (const name of ["Bolt", "Dott", "Lime"]) {
    await menu
      .getByRole("menuitemcheckbox", { name: new RegExp(name) })
      .click();
    await expect(menu).toBeVisible();
  }

  await page.keyboard.press("Escape");
  // Three operators plus the status the example opens with.
  await expect(page.getByText("4 filters on")).toBeVisible();
});

test("a sibling filter opens on one click while another is open", async ({
  page,
}) => {
  await openBar(page);

  await trigger(page, "Operator").click();
  await expect(
    page.getByRole("menuitemcheckbox", { name: /Bolt/ }),
  ).toBeVisible();

  // One click, not two. Four independent menus would have spent this one
  // closing Operator, which is where the five rage clicks came from.
  await trigger(page, "Status").click();
  await expect(
    page.getByRole("menuitemcheckbox", { name: /Pending review/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("menuitemcheckbox", { name: /Bolt/ }),
  ).toHaveCount(0);
});

test("All is a row of its own, ticked when nothing else is", async ({
  page,
}) => {
  await openBar(page);

  // Status opens with one value set, so All is not ticked and the trigger
  // names the value rather than counting it.
  await expect(trigger(page, "Status")).toHaveAccessibleName("Status: New");

  await trigger(page, "Status").click();
  const all = page.getByRole("menuitemcheckbox", { name: "All" });
  await expect(all).toHaveAttribute("aria-checked", "false");

  // One press clears the lot, which is the whole point: "keep only parking"
  // out of eight is All then one tick, never seven unticks.
  await all.click();
  await expect(all).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("Escape");
  await expect(trigger(page, "Status")).toHaveAccessibleName("Status: All");
});

test("a loading grid shows skeleton rows, and never blames the filter", async ({
  page,
}) => {
  await page.goto("/preview/data-grid-states");

  // It opens in `loading`, which is the state that produced the report: rows
  // arrived a second after an empty state had already said why there were
  // none.
  await expect(page.locator('[data-slot="table-skeleton"]')).toBeVisible();
  await expect(page.getByText(/match/i)).toHaveCount(0);

  await page.getByRole("button", { name: "filtered", exact: true }).click();
  await expect(
    page.locator('[data-slot="data-empty"][data-reason="filtered"]'),
  ).toBeVisible();
  await expect(page.getByText("No infringements match")).toBeVisible();

  // The other sentence, for the same empty array. The grid is handed rows
  // that are already filtered, so it has to be told which this is.
  await page.getByRole("button", { name: "none", exact: true }).click();
  await expect(
    page.locator('[data-slot="data-empty"][data-reason="none"]'),
  ).toBeVisible();
  await expect(page.getByText("No infringements yet")).toBeVisible();

  await page.getByRole("button", { name: "error", exact: true }).click();
  await expect(
    page.locator('[data-slot="data-empty"][data-reason="error"]'),
  ).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("gridcell", { name: "VOI-2831" })).toBeVisible();
});

test("the bar is reachable by keyboard, and the arrows move along it", async ({
  page,
}) => {
  await openBar(page);

  // A menubar uses roving focus: exactly one trigger is tabbable, and the
  // arrows walk the rest. If every one of them were tabindex -1 the whole
  // filter bar would be unreachable without a mouse.
  await page.keyboard.press("Tab");
  await expect(trigger(page, "Operator")).toBeFocused();

  await page.keyboard.press("ArrowRight");
  await expect(trigger(page, "Vehicle type")).toBeFocused();

  // Clear all sits after the filters and is an ordinary button, so Tab
  // leaves the bar rather than cycling inside it.
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Clear all" })).toBeFocused();
});

test("a trigger holding several values names one of them, and says all of them aloud", async ({
  page,
}) => {
  await openBar(page);

  // One value: the value itself, because there is room and it is the whole
  // answer.
  await expect(trigger(page, "Status")).toHaveAccessibleName("Status: New");

  await trigger(page, "Operator").click();
  const menu = page.getByRole("menu");
  for (const name of ["Bolt", "Dott", "Lime"]) {
    await menu
      .getByRole("menuitemcheckbox", { name: new RegExp(name) })
      .click();
  }
  await page.keyboard.press("Escape");

  // Three values: the first and a tally. A trigger reading "3" is the thing
  // Baymard found readers could not act on -- to learn WHICH three they had
  // to open the menu, which is the work the trigger exists to save.
  await expect(trigger(page, "Operator")).toContainText("Bolt +2");

  // In full for anyone who cannot hover, in the menu's order rather than the
  // order they were ticked.
  await expect(trigger(page, "Operator")).toHaveAccessibleName(
    "Operator: Bolt, Dott, Lime",
  );
  await expect(trigger(page, "Operator")).toHaveAttribute(
    "title",
    "Operator: Bolt, Dott, Lime",
  );
});

test("a ticked box unticks, so the set needs no button to empty it", async ({
  page,
}) => {
  await openBar(page);

  // Regulation is the closed-set mode: every value really is ticked, so a box
  // is honest and an empty one means that value is off.
  await trigger(page, "Regulation").click();
  const menu = page.getByRole("menu");
  const selectAll = menu.getByRole("menuitemcheckbox", { name: "Select all" });
  await expect(selectAll).toHaveAttribute("aria-checked", "true");
  await expect(
    menu.getByRole("menuitemcheckbox", { checked: true }),
  ).toHaveCount(15);

  // Passing `aria-checked={... : undefined}` instead of spreading it wipes
  // the attribute Base UI computed, and the box above reports nothing at all.
  // It looked right on screen, which is why this is pinned.
  await expect(selectAll).not.toHaveAttribute("aria-checked", "mixed");

  // The press that used to need a row of prose to explain it. A tick a reader
  // can see is a tick a reader can take off.
  await selectAll.click();
  await expect(selectAll).toHaveAttribute("aria-checked", "false");
  await expect(
    menu.getByRole("menuitemcheckbox", { checked: true }),
  ).toHaveCount(0);

  // Still open, because empty is where "keep only these two" starts.
  await menu.getByRole("menuitemcheckbox", { name: "Bus lane" }).click();

  // One of fourteen is neither of the two answers the box has, so it says so
  // rather than picking the nearer lie. `false` here would draw an empty box
  // over a set that is not empty.
  await expect(selectAll).toHaveAttribute("aria-checked", "mixed");
  await page.keyboard.press("Escape");
  await expect(trigger(page, "Regulation")).toHaveAccessibleName(
    "Regulation: Bus lane",
  );
});

test("All steps aside while a search term is narrowing the list", async ({
  page,
}) => {
  await openBar(page);
  await trigger(page, "Regulation").click();
  const menu = page.getByRole("menu");

  const selectAll = menu.getByRole("menuitemcheckbox", { name: "Select all" });
  await expect(selectAll).toBeVisible();

  // Fourteen values is over the threshold, so this menu has a search box.
  await menu.getByRole("textbox").fill("lane");
  await expect(
    menu.getByRole("menuitemcheckbox", { name: "Cycle lane" }),
  ).toBeVisible();

  // Gone. Select all ticks every option, including the twelve the search is
  // hiding -- a reader who typed "lane" is asking about the two in front of
  // them and would be handed all fourteen without being told.
  await expect(selectAll).toHaveCount(0);

  await menu.getByRole("textbox").fill("");
  await expect(selectAll).toBeVisible();
});
