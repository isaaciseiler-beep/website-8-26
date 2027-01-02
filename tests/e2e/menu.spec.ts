import { expect, test, type Page } from '@playwright/test';
import { standInPhotos } from './photos';

const toggle = (page: Page) => page.getByRole('button', { name: 'Toggle menu' });

/** Notes, on every frame, how far the menu's bar reaches over what is beside it. Anything above 0 is an overlap. */
const watchGap = (page: Page, beside: string) => page.evaluate(beside => {
  const over: number[] = [];
  Object.assign(window, { over });
  const look = () => {
    const bar = document.querySelector('.sidebar-bar')!;
    const shown = getComputedStyle(bar).visibility === 'visible';
    const right = bar.getBoundingClientRect().right;
    if (shown && right > 0) for (const part of document.querySelectorAll<HTMLElement>(beside)) {
      if (Number(getComputedStyle(part).opacity) > .2) over.push(right - part.getBoundingClientRect().left);
    }
    requestAnimationFrame(look);
  };
  look();
}, beside);
const worst = (page: Page) => page.evaluate(() => { const { over } = window as unknown as { over: number[] }; return { frames: over.length, most: Math.max(...over) }; });

for (const [name, url, width] of [['an album', '/photos?album=Korea', 1280], ['the albums', '/photos', 1280], ['the albums on a tablet', '/photos', 820]] as const) test(`the menu slides in beside ${name} and never covers a photo`, async ({ page }) => {
  await standInPhotos(page);
  await page.setViewportSize({ width, height: 800 });
  await page.goto(url);
  await expect(page.locator('.photo-tile').first()).toBeVisible();
  await watchGap(page, '.photo-tile, .photo-location-ticker');
  await toggle(page).click();
  await page.waitForTimeout(700);
  await toggle(page).click();
  await page.waitForTimeout(700);
  // Changing your mind halfway turns both around together.
  await toggle(page).click();
  await page.waitForTimeout(220);
  await toggle(page).click();
  await page.waitForTimeout(150);
  await toggle(page).click();
  await page.waitForTimeout(700);
  const { frames, most } = await worst(page);
  expect(frames).toBeGreaterThan(20);
  expect(most).toBeLessThanOrEqual(0);
  await expect(page.locator('.sidebar-bar')).toBeInViewport({ ratio: 1 });
});

for (const scheme of ['light', 'dark']) for (const width of [390, 1280]) test(`everything in the menu is grey until pointed at, ${scheme} at ${width}px`, async ({ page }) => {
  await standInPhotos(page);
  await page.addInitScript(theme => localStorage.setItem('appearance', theme), scheme);
  await page.setViewportSize({ width, height: 844 });
  for (const [url, current] of [['/', null], ['/about', 'About'], ['/work', 'Work'], ['/photos', 'Photos'], ['/photos?album=Korea', 'Photos'], ['/privacy', null]] as const) {
    await page.goto(url);
    await toggle(page).click();
    await page.mouse.move(width - 2, 420);
    await page.waitForTimeout(700);
    const lit = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement('i'));
      probe.style.color = 'hsl(var(--primary))';
      const full = getComputedStyle(probe).color;
      probe.remove();
      return [...document.querySelectorAll<HTMLElement>('.site-sidebar-panel .sidebar-destination, .sidebar-bar :is(a, button)')].filter(item => getComputedStyle(item).color === full).map(item => item.textContent || item.ariaLabel);
    });
    expect(lit, url).toEqual(current ? [current] : []);
  }
  const item = page.locator('.site-sidebar-panel .sidebar-destination', { hasText: 'Work' });
  const grey = await item.evaluate(el => getComputedStyle(el).color);
  await item.hover();
  await expect.poll(() => item.evaluate(el => getComputedStyle(el).color)).not.toBe(grey);
});

for (const width of [390, 1280]) test(`the next album slides up into place with no wipe at ${width}px, and Back returns`, async ({ page }) => {
  await standInPhotos(page);
  await page.setViewportSize({ width, height: 844 });
  await page.goto('/photos?album=Korea');
  await expect(page.locator('.album-photo-tile').first()).toBeVisible();
  await page.evaluate(() => {
    Object.assign(window, { wipes: 0 });
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = (update => { (window as unknown as { wipes: number }).wipes++; return start(update); }) as typeof document.startViewTransition;
    window.scrollTo(0, document.documentElement.scrollHeight);
  });
  await page.waitForTimeout(300);
  const from = await page.evaluate(() => scrollY);
  const href = await page.locator('.album-next').getAttribute('href');
  await page.locator('.album-next-title').click();
  await expect(page).toHaveURL(new RegExp(`${href!.split('?')[1].replace(/[+]/g, '\\+')}$`));
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  expect(await page.evaluate(() => (window as unknown as { wipes: number }).wipes)).toBe(0);
  await page.goBack();
  await expect(page).toHaveURL(/album=Korea$/);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(from);
});
