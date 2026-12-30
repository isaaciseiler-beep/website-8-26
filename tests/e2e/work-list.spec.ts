import { expect, test } from '@playwright/test';

test('a project’s photo stretches on hover, opens its page, and keeps its place after coming back', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/work');
  const row = page.locator('.work-item').nth(1);
  const window = row.locator('.work-photo-window');
  const right = () => window.evaluate(element => Math.round(element.getBoundingClientRect().right));
  await expect(page.locator('.work-item')).toHaveCount(6);
  const closed = await right();
  await row.hover();
  await expect(row.locator('.work-item-chevron')).toHaveCSS('opacity', '1');
  await expect(row.locator('.work-item-year')).toHaveCSS('opacity', '0');
  expect(await right()).toBeGreaterThan(closed + 60);
  await page.mouse.move(300, 300);
  await expect.poll(right).toBe(closed);
  await row.focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/projects/artificial-intelligence-in-state-government-index');
  await page.waitForTimeout(900);
  await page.goBack();
  // Keyboard focus returns to the row, so it stays open until focus moves on.
  await expect(row).toBeFocused();
  await expect.poll(right).toBeGreaterThan(closed + 60);
  await page.keyboard.press('Tab');
  await expect.poll(right).toBe(closed);
});

test('the taller list ends level with the chat box', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/work?view=tall');
  const bottom = (selector: string) => page.locator(selector).last().evaluate(element => element.getBoundingClientRect().bottom);
  await page.locator('.work-photo').last().waitFor();
  expect(Math.abs(await bottom('.work-photo') - await bottom('.ask-box-form'))).toBeLessThan(1.5);
});

test('projects open and close with a fade, and nothing flies between the pages', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/work');
  await page.evaluate(() => {
    const seen = { strays: 0, moved: 0, faded: false };
    Object.assign(window, { seen });
    const look = () => {
      seen.strays += document.querySelectorAll('.picture-flight').length;
      for (const animation of document.getAnimations()) {
        const effect = animation.effect as KeyframeEffect;
        if (!effect.target?.matches('main, .project-side')) continue;
        seen.faded = true;
        if (effect.getKeyframes().some(frame => 'transform' in frame)) seen.moved++;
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
});

test('in the joined column, only the outer corners and an open photo are round', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/work');
  const corners = (index: number) => page.locator('.work-photo-window').nth(index).evaluate(element => {
    const style = getComputedStyle(element);
    return [style.borderTopRightRadius, style.borderBottomRightRadius].map(parseFloat);
  });
  await page.locator('.work-photo').last().waitFor();
  expect(await corners(0)).toEqual([10, 0]);
  expect(await corners(2)).toEqual([0, 0]);
  expect(await corners(5)).toEqual([0, 10]);
  await page.locator('.work-item').nth(2).hover();
  await expect.poll(() => corners(2)).toEqual([10, 10]);
  const height = (selector: string) => page.locator(selector).last().evaluate(element => element.getBoundingClientRect());
  const [photo, box] = [await height('.work-photo'), await height('.ask-box-form')];
  expect(Math.abs(photo.top - box.top)).toBeLessThan(1.5);
  expect(Math.abs(photo.bottom - box.bottom)).toBeLessThan(1.5);
  await page.mouse.move(300, 200);
  await expect.poll(() => corners(2)).toEqual([0, 0]);
});
