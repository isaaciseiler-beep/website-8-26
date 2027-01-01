import { expect, test } from '@playwright/test';

for (const width of [320, 1280]) test(`${width}: modal keyboard loops and Escape restore their opener`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/photos?album=Korea');
  if (width === 320) {
    const toggle = page.getByRole('button', { name: 'Toggle menu' });
    await toggle.click();
    for (const key of ['Shift+Tab', 'Tab', 'Tab', 'Tab']) {
      await page.keyboard.press(key);
      expect(await page.evaluate(() => Boolean(document.activeElement?.closest('[data-site-overlay="sidebar"],[data-overlay-trigger="sidebar"]')))).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(toggle).toBeFocused();
  }
  const tile = page.locator('.album-photo-tile').first();
  await tile.click();
  const viewer = page.getByRole('dialog', { name: /Photograph \d+ of/ });
  await expect(viewer).toBeVisible();
  for (const key of ['Shift+Tab', 'Tab', 'Tab', 'Tab', 'Tab']) {
    await page.keyboard.press(key);
    expect(await viewer.evaluate(el => el.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(viewer).toHaveCount(0);
  await expect(tile).toBeFocused();
});

test('a first photograph communicates loading and recovers from an unavailable image', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/photos?album=Korea');
  const first = page.locator('.album-photo-tile').first();
  const src = await first.locator('img').getAttribute('src');
  expect(src).toBeTruthy();
  // Reload with this image held before the browser can warm its cache.
  let release!: () => void;
  const waiting = new Promise<void>(resolve => { release = resolve; });
  await page.route(url => url.pathname === new URL(src!, page.url()).pathname, async route => {
    await waiting; await route.abort('failed');
  });
  await page.reload();
  try {
    // Album order is shuffled per load, so open the same held source by its image.
    const held = page.locator('.album-photo-tile').filter({ has: page.locator(`img[src=${JSON.stringify(src)}]`) });
    await held.click();
    await expect(page.getByText('Loading photograph…', { exact: true })).toBeVisible();
    const status = page.getByRole('status');
    await expect(status).toHaveText('Loading photograph…');
    await status.evaluate(el => { el.dataset.photoStatus = 'persistent'; });
    expect(await status.evaluate(el => Boolean(el.closest('[aria-busy="true"]')))).toBe(false);
    release();
    await expect(page.getByText('This photograph could not load. Try another photograph.', { exact: true })).toBeVisible();
    await expect(status).toHaveAttribute('data-photo-status', 'persistent');
    await page.getByRole('button', { name: 'Close photograph' }).click();
    await expect(held).toBeFocused();
  } finally { release(); }
});
