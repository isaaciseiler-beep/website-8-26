import { expect, test } from '@playwright/test';

test('the roll of projects turns, settles, opens and comes back to its place', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/work');
  const centered = page.locator('.roll li[data-current] h2');
  const stage = page.locator('.roll-stage[data-still]');
  await expect(centered).toHaveText('Leading AI Literacy Efforts in Taiwan');
  await page.waitForTimeout(500);
  await page.mouse.move(800, 300);
  await page.mouse.wheel(0, 100);
  await expect(centered).toHaveText('Mapping the Rise of AI Across State Government');
  await expect(stage).toBeVisible();
  // Up past the first project comes the last.
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect(centered).toHaveText('Building a Congressional Operation from Scratch');
  await expect(stage).toBeVisible();
  await page.locator('.roll-photo').click();
  await page.waitForURL('**/projects/congressional-office-setup-100-day-report');
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await page.goBack();
  await expect(centered).toHaveText('Building a Congressional Operation from Scratch');
});

test('without motion the projects are a plain list', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/work');
  await expect(page.locator('.work-item')).toHaveCount(6);
  await expect(page.locator('.roll')).toHaveCount(0);
});
