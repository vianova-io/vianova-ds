import { expect, test, type Locator } from "@playwright/test";

import { settle } from "./examples";

/**
 * The switcher's menu, against the row that opens it.
 *
 * It was wider than the rail, drew the same organisation with a smaller mark,
 * and let the row's hover repaint the initials black on a violet tile. The
 * last only shows in light, and none of it shows until the menu is open.
 */
const mark = (avatar: Locator) =>
  avatar.evaluate((el) => {
    const text = getComputedStyle(el.querySelector('[data-slot="avatar-fallback"]')!);
    return {
      // Layout size, not the box on screen: the menu scales in.
      size: [(el as HTMLElement).offsetWidth, (el as HTMLElement).offsetHeight],
      initials: el.textContent,
      font: [text.fontSize, text.fontWeight],
      ink: text.color,
    };
  });

for (const theme of ["light", "dark"]) {
  test(`the switcher's menu fits the rail and keeps the marks (${theme})`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await page.goto("/preview/nav-rail-expanded");
    await settle(page);

    const trigger = page.locator('[data-slot="nav-rail-switcher"]');
    const current = await mark(trigger.locator('[data-slot="avatar"]'));
    await trigger.click();
    const menu = page.getByRole("menu");
    const rows = menu.getByRole("menuitem");
    await expect(rows).toHaveCount(2);

    expect(await mark(rows.nth(0).locator('[data-slot="avatar"]'))).toEqual(current);

    const other = rows.nth(1).locator('[data-slot="avatar"]');
    const atRest = await mark(other);
    await rows.nth(1).hover();
    await expect(rows.nth(1)).toBeFocused();
    expect(await mark(other)).toEqual(atRest);

    // Polled: it scales in, and measures small until it has.
    const row = (await trigger.boundingBox())!;
    await expect
      .poll(async () => {
        const box = (await menu.boundingBox())!;
        return [Math.round(box.x), Math.round(box.width)];
      })
      .toEqual([Math.round(row.x), Math.round(row.width)]);
  });
}
