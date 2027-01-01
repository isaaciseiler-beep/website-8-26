import { expect, test } from '@playwright/test';

test('a project’s photo stretches on hover, opens its page, and keeps its place after coming back', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/work');
  const row = page.locator('.work-item').nth(1);
  const window = row.locator('.work-photo-window');
  const left = () => window.evaluate(element => Math.round(element.getBoundingClientRect().left));
  await expect(page.locator('.work-item')).toHaveCount(6);
  const closed = await left();
  await row.hover();
  await expect(row.locator('.work-item-chevron')).toHaveCSS('opacity', '1');
  await expect(row.locator('.work-item-year')).toHaveCSS('opacity', '1');
  // The open photo stays clear of the words.
  const words = await row.locator('.work-item-chevron').evaluate(element => element.getBoundingClientRect().right);
  expect(await left()).toBeGreaterThan(words);
  expect(await left()).toBeLessThan(closed - 60);
  await page.mouse.move(300, 300);
  await expect.poll(left).toBe(closed);
  await row.focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/projects/artificial-intelligence-in-state-government-index');
  await page.waitForTimeout(900);
  await page.goBack();
  // Keyboard focus returns to the row, so it stays open until focus moves on.
  await expect(row).toBeFocused();
  await expect.poll(left).toBeLessThan(closed - 60);
  await page.keyboard.press('Tab');
  await expect.poll(left).toBe(closed);
});

test('projects open and close in one wipe, and nothing flies between the pages', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/work');
  await page.evaluate(() => {
    const seen = { strays: 0, moved: 0, faded: false };
    Object.assign(window, { seen });
    const look = () => {
      seen.strays += document.querySelectorAll('.picture-flight').length;
      for (const animation of document.getAnimations()) {
        const effect = animation.effect as KeyframeEffect;
        if (!effect.pseudoElement?.startsWith('::view-transition') && !effect.target?.matches('main, .project-side')) continue;
        if (effect.pseudoElement === '::view-transition-image-pair(page-new)') seen.faded = true;
        // The wipe's own window slides. Nothing on a page does.
        if (!effect.pseudoElement && effect.getKeyframes().some(frame => 'transform' in frame)) seen.moved++;
      }
      requestAnimationFrame(look);
    };
    look();
  });
  await page.locator('.work-item').nth(3).click();
  await page.waitForURL('**/projects/**');
  await page.waitForTimeout(700);
  await page.locator('.project-next').click();
  await page.waitForTimeout(900);
  await page.goBack();
  await page.waitForTimeout(700);
  await page.goBack();
  await expect(page.locator('.work-item')).toHaveCount(6);
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => (window as unknown as { seen: object }).seen)).toEqual({ strays: 0, moved: 0, faded: true });
  await expect(page.locator('main')).toHaveCSS('opacity', '1');
  await expect(page.locator('html')).not.toHaveAttribute('data-page-change');
});

test('the next project glides into place, and the pages trade without a jump or a blink', async ({ page }) => {
  for (const [width, height] of [[1440, 800], [390, 760]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/projects/senior-thesis-local-journalism');
    const end = () => page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await end();
    await page.waitForTimeout(800);
    await end();
    await page.waitForTimeout(300);
    const { last, landed, wiped } = await page.evaluate(() => new Promise<{ last: number[]; landed: number[][]; wiped: boolean }>(resolve => {
      const link = document.querySelector<HTMLElement>('.project-next')!;
      let last: number[] = [], wiped = false;
      const landed: number[][] = [];
      const read = (opening: Element) => {
        const title = opening.querySelector('h1, .project-opening-title')!;
        const boxes = [opening.querySelector('.project-opening-picture')!, title].flatMap(part => { const { left, top, width, height } = part.getBoundingClientRect(); return [left, top, width, height].map(Math.round); });
        return [...boxes, Number(getComputedStyle(title).opacity)];
      };
      const look = () => {
        wiped ||= document.documentElement.hasAttribute('data-page-change');
        if (link.isConnected) last = read(link.querySelector('.project-opening')!);
        else landed.push(read(document.querySelector('.project-opening')!));
        if (landed.length < 12) requestAnimationFrame(look); else resolve({ last, landed, wiped });
      };
      link.click();
      requestAnimationFrame(look);
    }));
    expect(wiped).toBe(false);
    for (const frame of landed) expect(frame).toEqual(last);
    await expect(page).toHaveURL(/boehringer/);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  }
});

test('in the joined column, only the outer corners and an open photo are round', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/work');
  const corners = (index: number) => page.locator('.work-photo-window').nth(index).evaluate(element => {
    const style = getComputedStyle(element);
    return [style.borderTopLeftRadius, style.borderBottomLeftRadius].map(parseFloat);
  });
  await page.locator('.work-photo').last().waitFor();
  expect(await corners(0)).toEqual([10, 0]);
  expect(await corners(2)).toEqual([0, 0]);
  expect(await corners(5)).toEqual([0, 10]);
  await page.locator('.work-item').nth(2).hover();
  await expect.poll(() => corners(2)).toEqual([10, 10]);
  const height = (selector: string) => page.locator(selector).last().evaluate(element => element.getBoundingClientRect());
  const [photo, box] = [await height('.work-photo'), await height('.ask-box-form')];
  expect(Math.abs(photo.bottom - box.bottom)).toBeLessThan(1.5);
  await page.mouse.move(300, 200);
  await expect.poll(() => corners(2)).toEqual([0, 0]);
});

test('the list fills the window at any height, and scrolls when it is too short', async ({ page }) => {
  for (const [width, height] of [[1440, 900], [1640, 1230], [1280, 720], [1100, 1300], [1440, 400]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/work');
    await page.locator('.work-photo').last().waitFor();
    const { first, last, box, scroll } = await page.evaluate(() => {
      const photos = [...document.querySelectorAll('.work-photo')].map(element => element.getBoundingClientRect());
      return { first: photos[0].top, last: photos[5].bottom, box: document.querySelector('.ask-box-form')!.getBoundingClientRect().bottom, scroll: document.documentElement.scrollHeight - innerHeight };
    });
    expect(Math.abs(first - 24)).toBeLessThan(1);
    if (height > 500) {
      expect(Math.abs(last - box)).toBeLessThan(1);
      expect(scroll).toBeLessThanOrEqual(1);
    } else expect(scroll).toBeGreaterThan(50);
  }
});
