# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: explore-fold.spec.ts >> light 1440 reduce: suggestion handoff and Clear fold
- Location: tests/e2e/explore-fold.spec.ts:6:3

# Error details

```
Error: locator.click: Target page, context or browser has been closed
Call log:
  - waiting for getByRole('textbox', { name: 'Explore', exact: true })

```

# Test source

```ts
  1   | import { expect, test } from '@playwright/test';
  2   | 
  3   | test.use({ launchOptions: process.env.PLAYWRIGHT_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH } : {} });
  4   | 
  5   | for (const theme of ['light', 'dark']) for (const width of [375, 749, 1440]) for (const reducedMotion of ['reduce', 'no-preference'] as const) {
  6   |   test(`${theme} ${width} ${reducedMotion}: suggestion handoff and Clear fold`, async ({ page }) => {
  7   |     await page.setViewportSize({ width, height: 1000 });
  8   |     await page.emulateMedia({ reducedMotion });
  9   |     await page.addInitScript(value => localStorage.setItem('appearance', value), theme);
  10  |     // Authored UI motion, independent of provider latency or live availability.
  11  |     await page.route('**/api/compose', route => route.fulfill({ json: { configured: false } }));
  12  |     await page.route('**/api/intent', route => route.fulfill({ status: 503, json: {} }));
  13  |     await page.goto('/');
  14  |     await page.evaluate(() => Promise.all(document.getAnimations().filter(animation => animation.effect?.getTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => {}))));
  15  |     const input = page.getByRole('textbox', { name: 'Explore', exact: true });
> 16  |     await input.click();
      |                 ^ Error: locator.click: Target page, context or browser has been closed
  17  |     await expect(page.getByRole('listbox')).toBeVisible();
  18  |     await expect.poll(() => page.locator('.experience-autocomplete').evaluate(el => Math.abs(el.getBoundingClientRect().height - el.scrollHeight))).toBeLessThan(1);
  19  |     const top = (await input.boundingBox())!.y;
  20  |     const surfaceTop = (await page.locator('.home-window-surface').boundingBox())!.y;
  21  |     const initialSurfaceHeight = (await page.locator('.home-window-surface').boundingBox())!.height;
  22  |     const initialWidth = (await page.locator('.home-genui-window').boundingBox())!.width;
  23  |     await page.getByRole('option').filter({ hasText: 'Taiwan' }).first().click();
  24  |     // Sample the rendered geometry, rather than only checking the final preset.
  25  |     const opening = await page.evaluate(async () => {
  26  |       const frames: { top: number; resultTop: number; opacity: number; overflow: boolean; surfaceTop: number; surfaceHeight: number; width: number }[] = [];
  27  |       const start = performance.now();
  28  |       do {
  29  |         const reveal = document.querySelector<HTMLElement>('.home-genui-reveal')!;
  30  |         frames.push({ top: document.querySelector('#home-explore')!.getBoundingClientRect().top,
  31  |           resultTop: reveal.getBoundingClientRect().top, opacity: Number(getComputedStyle(reveal).opacity),
  32  |           surfaceTop: document.querySelector('.home-window-surface')!.getBoundingClientRect().top,
  33  |           surfaceHeight: document.querySelector('.home-window-surface')!.getBoundingClientRect().height,
  34  |           width: document.querySelector('.home-genui-window')!.getBoundingClientRect().width,
  35  |           overflow: document.documentElement.scrollWidth > innerWidth });
  36  |         await new Promise(requestAnimationFrame);
  37  |       } while (performance.now() - start < 950);
  38  |       return frames;
  39  |     });
  40  |     expect(opening.every(frame => Math.abs(frame.top - top) < 1 && !frame.overflow), JSON.stringify({top, frames:opening.filter(frame=>Math.abs(frame.top-top)>=1||frame.overflow)})).toBe(true);
  41  |     if (reducedMotion === 'no-preference') {
  42  |       const expandedTop = opening.at(-1)!.surfaceTop;
  43  |       expect(opening.some(frame => frame.surfaceTop < surfaceTop - .5 && frame.surfaceTop > expandedTop + .5)).toBe(true);
  44  |     }
  45  |     const visible = opening.filter(frame => frame.opacity > .5);
  46  |     expect(visible.length).toBeGreaterThan(0);
  47  |     if (reducedMotion === 'no-preference') {
  48  |       const final = opening.at(-1)!;
  49  |       // Opening transfers the existing suggestion space into results without
  50  |       // a preliminary collapse or a width-first / height-second sequence.
  51  |       expect(Math.min(...opening.map(frame => frame.surfaceHeight))).toBeGreaterThan(initialSurfaceHeight - 2);
  52  |       if (final.width - initialWidth > 2 && final.surfaceHeight - initialSurfaceHeight > 2) {
  53  |         const progress = opening.map(frame => Math.abs(
  54  |           (frame.width - initialWidth) / (final.width - initialWidth) -
  55  |           (frame.surfaceHeight - initialSurfaceHeight) / (final.surfaceHeight - initialSurfaceHeight)));
  56  |         // CSS and Motion may start a paint apart under load; a staged reveal
  57  |         // would produce a much larger gap throughout the first half.
  58  |         expect(Math.max(...progress)).toBeLessThan(.2);
  59  |       }
  60  |     }
  61  |     await expect.poll(() => page.locator('.home-genui-reveal').evaluate(el => Math.abs(el.getBoundingClientRect().height - el.firstElementChild!.getBoundingClientRect().height))).toBeLessThan(2);
  62  |     const openWidth = (await page.locator('.home-genui-window').boundingBox())!.width;
  63  |     const openHeight = (await page.locator('.home-genui-reveal').boundingBox())!.height;
  64  |     await page.getByRole('button', { name: 'Clear exploration', exact: true }).click();
  65  |     const closing = await page.evaluate(async () => {
  66  |       const frames: { width: number; remaining: number; hidden: boolean; opacity: number; phase: string | undefined; surfaceHeight: number; surfaceTop: number; formHeight: number; formTop: number; utilityPresent: boolean; fullDepth: number }[] = [];
  67  |       const start = performance.now();
  68  |       do {
  69  |         const reveal = document.querySelector('.home-genui-reveal');
  70  |         const shell = document.querySelector<HTMLElement>('.home-genui-window')!;
  71  |         const surface = document.querySelector('.home-window-surface')!.getBoundingClientRect();
  72  |         const form = document.querySelector('.home-genui-composer form')!.getBoundingClientRect();
  73  |         frames.push({ width: document.querySelector('.home-genui-window')!.getBoundingClientRect().width,
  74  |           remaining: reveal?.getBoundingClientRect().height ?? 0,
  75  |           opacity: reveal ? Number(getComputedStyle(reveal).opacity) : 0,
  76  |           phase: shell.dataset.motion, surfaceHeight: surface.height, surfaceTop: surface.top, formHeight: form.height, formTop: form.top,
  77  |           utilityPresent: !!document.querySelector('.home-idle-actions'),
  78  |           fullDepth: Number(getComputedStyle(document.querySelector('.home-window-depth')!).opacity),
  79  |           hidden: !reveal || reveal.getAttribute('aria-hidden') === 'true' && reveal.hasAttribute('inert') });
  80  |         await new Promise(requestAnimationFrame);
  81  |       } while (performance.now() - start < 950);
  82  |       return frames;
  83  |     });
  84  |     expect(closing.every(frame => frame.hidden)).toBe(true);
  85  |     if (reducedMotion === 'no-preference') {
  86  |       const folding = closing.filter(frame => frame.phase === 'folding');
  87  |       expect(folding.length).toBeGreaterThan(0);
  88  |       expect(folding.every(frame => !frame.utilityPresent)).toBe(true);
  89  |       const compactWidth = closing.at(-1)!.width;
  90  |       if (openWidth - compactWidth > 2) {
  91  |         // Width and height progress together, without a second width-only squeeze.
  92  |         expect(folding.some(frame => frame.remaining > openHeight * .2 && frame.width < openWidth - 2)).toBe(true);
  93  |         const progress = folding.filter(frame => frame.remaining > 2).map(frame => Math.abs(
  94  |           (frame.width - compactWidth) / (openWidth - compactWidth) - frame.remaining / openHeight));
  95  |         expect(Math.max(...progress)).toBeLessThan(.15);
  96  |       }
  97  |       expect(closing.filter(frame => frame.remaining < 1).every(frame => Math.abs(frame.width - compactWidth) < 2)).toBe(true);
  98  |     }
  99  |     expect(closing.at(-1)!.phase).toBe('idle');
  100 |     // The content must not disappear while most of its empty surface remains.
  101 |     expect(closing.filter(frame => frame.remaining > openHeight * .3).every(frame => frame.opacity > .1)).toBe(true);
  102 |     await expect(page.locator('.home-genui-reveal')).toHaveCount(0);
  103 |     await expect(input).toBeFocused();
  104 |     expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  105 |     await expect(page.getByRole('button', { name: 'Undo clear', exact: true })).toHaveCount(0);
  106 |     await page.getByRole('button', { name: 'How to explore', exact: true }).click();
  107 |     await expect(page.getByRole('region', { name: 'Explore guide' })).toBeVisible();
  108 |     await expect(page.getByRole('heading', { name: 'How to explore', exact: true })).toBeFocused();
  109 |     const starters = page.getByRole('list', { name: 'Questions to try' });
  110 |     await expect(starters.getByRole('button')).toHaveCount(4);
  111 |     const boxes = await starters.getByRole('button').evaluateAll(buttons => buttons.map(button => { const r = button.getBoundingClientRect(); return { x: r.x, y: r.y }; }));
  112 |     expect(Math.abs(boxes[0].y - boxes[1].y)).toBeLessThan(1);
  113 |     expect(boxes[2].y).toBeGreaterThan(boxes[0].y);
  114 |     expect(Math.abs(boxes[0].x - boxes[2].x)).toBeLessThan(1);
  115 |     await expect(page.getByRole('heading', { name: 'How it works' })).toBeVisible();
  116 |     await expect(page.getByRole('link', { name: 'Send feedback' })).toBeVisible();
```