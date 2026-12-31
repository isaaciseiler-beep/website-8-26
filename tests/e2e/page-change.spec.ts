import { expect, test, type Page } from '@playwright/test';

/** Notes how long every wipe ran, and any the browser refused. */
const watch = (page: Page) => page.addInitScript(() => {
  const seen: { ran: number[]; refused: string[] } = { ran: [], refused: [] };
  Object.assign(window, { seen });
  const start = document.startViewTransition.bind(document);
  document.startViewTransition = ((update: () => Promise<void>) => {
    const wipe = start(update);
    let from = 0;
    wipe.ready.then(() => { from = performance.now(); }, error => seen.refused.push(String(error)));
    wipe.finished.then(() => seen.ran.push(performance.now() - from));
    return wipe;
  }) as typeof document.startViewTransition;
});
const seen = (page: Page) => page.evaluate(() => (window as unknown as { seen: { ran: number[]; refused: string[] } }).seen);

for (const width of [390, 1280]) test(`every page change wipes to its end at ${width}px`, async ({ page }) => {
  await watch(page);
  await page.setViewportSize({ width, height: 844 });
  await page.goto('/');
  await page.locator('main a[href^="/projects/"]').first().click();
  await expect.poll(async () => (await seen(page)).ran.length).toBe(1);
  await page.goBack();
  await expect.poll(async () => (await seen(page)).ran.length).toBe(2);
  await page.getByRole('button', { name: 'Toggle menu' }).click();
  await page.waitForTimeout(700);
  await page.locator('.site-sidebar-panel a[href="/photos"]').click();
  await expect.poll(async () => (await seen(page)).ran.length).toBe(3);
  await page.locator('#photo-gallery a').first().click();
  await expect.poll(async () => (await seen(page)).ran.length).toBe(4);
  await page.goBack();
  await expect.poll(async () => (await seen(page)).ran.length).toBe(5);
  const { ran, refused } = await seen(page);
  expect(refused).toEqual([]);
  for (const time of ran) expect(time).toBeGreaterThan(600);
});

test('a click during a wipe still counts, and a double click opens one page', async ({ page }) => {
  await watch(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/photos');
  const place = (name: string) => page.locator('.photo-location-ticker').getByText(name, { exact: true });
  await expect(place('Asia')).toBeVisible();
  const at = async (name: string) => { const box = (await place(name).boundingBox())!; return [box.x + box.width / 2, box.y + box.height / 2] as const; };
  const [asia, oceania] = [await at('Asia'), await at('Oceania')];
  const all = await page.locator('#photo-gallery a').count();
  await page.mouse.click(...asia);
  await page.waitForFunction(() => document.documentElement.dataset.pageChange === 'new');
  await page.waitForTimeout(100);
  await page.mouse.click(...oceania);
  await expect.poll(async () => (await seen(page)).ran.length).toBe(2);
  const oceaniaCount = await page.locator('#photo-gallery a').count();
  expect(oceaniaCount).toBeLessThan(all);
  await page.mouse.click(...asia);
  await expect.poll(async () => (await seen(page)).ran.length).toBe(3);
  expect(await page.locator('#photo-gallery a').count()).not.toBe(oceaniaCount);

  await page.goto('/work');
  const row = (await page.locator('.work-item').first().boundingBox())!;
  await page.mouse.dblclick(row.x + 60, row.y + row.height / 2, { delay: 40 });
  await page.waitForTimeout(1500);
  expect((await seen(page)).ran.length).toBe(1);
});
