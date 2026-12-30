import { expect, test } from "@playwright/test";

import { settle } from "./examples";

/** The arrows are written by hand: `role="radio"` on a button brings none. */
for (const example of ["basemap-switcher-open-up", "basemap-switcher-open-left"]) {
  test(`${example}: arrows move and wrap, Enter chooses`, async ({ page }) => {
    await page.goto(`/preview/${example}`);
    await settle(page);
    const radio = (name: string) => page.getByRole("radio", { name });

    // Opens on the current basemap, not on the first in the list.
    await expect(radio("Satellite")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(radio("Terrain")).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(radio("Plan")).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(radio("Terrain")).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(radio("Satellite")).toBeFocused();

    // Moving is not choosing.
    await page.keyboard.press("ArrowUp");
    await expect(radio("Satellite")).toBeChecked();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("radiogroup")).toBeHidden();
    await expect(page.getByRole("button", { name: "Basemap: Plan" })).toBeFocused();
  });
}
