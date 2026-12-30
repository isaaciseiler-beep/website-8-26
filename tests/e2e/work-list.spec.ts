import { expect, test } from '@playwright/test';

test('a project’s photo stretches on hover, opens its page, and keeps its place after coming back', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/work');
  const row = page.locator('.work-item').nth(1);
  const window = row.locator('.work-photo-window');
  const photo = row.locator('.work-photo');
  const right = () => window.evaluate(element => Math.round(element.getBoundingClientRect().right));
  await expect(page.locator('.work-item')).toHaveCount(6);
  const closed = await right();
  await row.hover();
  await expect(row.locator('.work-item-chevron')).toHaveCSS('opacity', '1');
  await expect(row.locator('.work-item-year')).toHaveCSS('opacity', '0');
  expect(await right()).toBeGreaterThan(closed + 100);
  await page.mouse.move(300, 300);
  await expect(photo).toHaveAttribute('data-closed', '');
  expect(await right()).toBe(closed);
  await row.focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/projects/artificial-intelligence-in-state-government-index');
  await page.waitForTimeout(900);
  await page.goBack();
  // Keyboard focus returns to the row, so it stays open until focus moves on.
  await expect(row).toBeFocused();
  await expect(photo).not.toHaveAttribute('data-closed', '');
  await page.keyboard.press('Tab');
  await expect(photo).toHaveAttribute('data-closed', '');
});

test('the list ends level with the chat box', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/work');
  const bottom = (selector: string) => page.locator(selector).last().evaluate(element => element.getBoundingClientRect().bottom);
  await page.locator('.work-photo').last().waitFor();
  expect(Math.abs(await bottom('.work-photo') - await bottom('.ask-box-form'))).toBeLessThan(1.5);
});
