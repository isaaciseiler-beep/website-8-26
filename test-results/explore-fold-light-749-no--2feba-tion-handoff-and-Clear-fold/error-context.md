# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: explore-fold.spec.ts >> light 749 no-preference: suggestion handoff and Clear fold
- Location: tests/e2e/explore-fold.spec.ts:6:3

# Error details

```
Test timeout of 60000ms exceeded.
```

```
Error: locator.click: Test timeout of 60000ms exceeded.
Call log:
  - waiting for getByRole('textbox', { name: 'Explore', exact: true })

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - banner [ref=e2]:
    - link "IIS home" [ref=e3] [cursor=pointer]:
      - /url: /
      - generic [ref=e4]: IIS
    - button "Toggle menu" [ref=e5] [cursor=pointer]:
      - generic:
        - img
  - main [ref=e9]:
    - heading "Isaac Seiler" [level=1] [ref=e10]
    - generic:
      - generic:
        - region "Ask about Isaac":
          - generic [ref=e13]:
            - button "Send" [disabled] [ref=e14]:
              - img [ref=e15]
            - textbox "Ask anything about Isaac" [ref=e17]
            - generic [ref=e18]:
              - img [ref=e19]
              - img [ref=e21]
            - img [ref=e23]
            - button "Ask out loud" [ref=e25] [cursor=pointer]:
              - img [ref=e26]
          - status [ref=e29]
          - group "Questions to ask":
            - button "Where should I start with Isaac?" [ref=e30] [cursor=pointer]:
              - generic [ref=e31]: Where should I start with Isaac?
    - generic [ref=e32]:
      - region "Work" [ref=e33]:
        - generic [ref=e34]:
          - generic [ref=e35]:
            - article [ref=e36]:
              - link "Helping Shape OpenAI’s Products Before Launch, 2025" [ref=e37] [cursor=pointer]:
                - /url: /projects/openai-product-testing-and-feedback
                - generic [ref=e39]:
                  - generic [ref=e40]: Helping Shape OpenAI’s Products Before Launch
                  - generic [ref=e41]: "2025"
            - article [ref=e42]:
              - link "Building a Congressional Operation from Scratch, 2023" [ref=e43] [cursor=pointer]:
                - /url: /projects/congressional-office-setup-100-day-report
                - generic [ref=e45]:
                  - generic [ref=e46]: Building a Congressional Operation from Scratch
                  - generic [ref=e47]: "2023"
            - article [ref=e48]:
              - link "Mapping the Rise of AI Across State Government, 2025" [ref=e49] [cursor=pointer]:
                - /url: /projects/artificial-intelligence-in-state-government-index
                - generic [ref=e51]:
                  - generic [ref=e52]: Mapping the Rise of AI Across State Government
                  - generic [ref=e53]: "2025"
          - link "Projects" [ref=e54] [cursor=pointer]:
            - /url: /work
            - text: Projects
            - generic [ref=e55]:
              - img [ref=e56]
              - img [ref=e58]
      - region "Photos" [ref=e60]:
        - heading "Photos" [level=2] [ref=e61]
        - group "Photo albums. Use the arrow keys to move through them." [ref=e62]:
          - generic [ref=e63]:
            - link "Portugal photos" [ref=e64] [cursor=pointer]:
              - /url: /photos?album=Portugal
            - link "Taiwan photos" [ref=e65] [cursor=pointer]:
              - /url: /photos?album=Taiwan
            - link "New Zealand photos" [ref=e66] [cursor=pointer]:
              - /url: /photos?album=NewZealand
            - link "Thailand photos" [ref=e67] [cursor=pointer]:
              - /url: /photos?album=Thailand
            - link "Korea photos" [ref=e68] [cursor=pointer]:
              - /url: /photos?album=Korea
            - link "Iceland photos" [ref=e69] [cursor=pointer]:
              - /url: /photos?album=Iceland
            - link "Washington, D.C. photos" [ref=e70] [cursor=pointer]:
              - /url: /photos?album=washington-dc
            - link "Kazakhstan & Kyrgyzstan photos" [ref=e71] [cursor=pointer]:
              - /url: /photos?album=kz-kyrgz
            - link "Vietnam photos" [ref=e72] [cursor=pointer]:
              - /url: /photos?album=Vietnam
            - link "Matsu photos" [ref=e73] [cursor=pointer]:
              - /url: /photos?album=TaiwanStrait
            - link "Missouri photos" [ref=e74] [cursor=pointer]:
              - /url: /photos?album=missouri
            - link "British Columbia photos" [ref=e75] [cursor=pointer]:
              - /url: /photos?album=british-columbia
            - link "Hong Kong photos" [ref=e76] [cursor=pointer]:
              - /url: /photos?album=HongKong
            - link "Australia photos" [ref=e77] [cursor=pointer]:
              - /url: /photos?album=Australia
            - link "Indonesia photos" [ref=e78] [cursor=pointer]:
              - /url: /photos?album=Indonesia
            - link "Mongolia photos" [ref=e79] [cursor=pointer]:
              - /url: /photos?album=mongolia
            - link "Japan photos" [ref=e80] [cursor=pointer]:
              - /url: /photos?album=Japan
            - link "Washington State photos" [ref=e81] [cursor=pointer]:
              - /url: /photos?album=washington-state
            - link "Canary Islands photos" [ref=e82] [cursor=pointer]:
              - /url: /photos?album=GranCanaria
        - generic [ref=e83]:
          - paragraph [ref=e84]:
            - generic [ref=e85]: Portugal
            - generic [ref=e86]: Taiwan
            - generic [ref=e87]: New Zealand
            - generic [ref=e88]: Thailand
            - generic [ref=e89]: Korea
            - generic [ref=e90]: Iceland
            - generic [ref=e91]: Washington, D.C.
            - generic [ref=e92]: Kazakhstan & Kyrgyzstan
            - generic [ref=e93]: Vietnam
            - generic [ref=e94]: Matsu
            - generic [ref=e95]: Missouri
            - generic [ref=e96]: British Columbia
            - generic [ref=e97]: Hong Kong
            - generic [ref=e98]: Australia
            - generic [ref=e99]: Indonesia
            - generic [ref=e100]: Mongolia
            - generic [ref=e101]: Japan
            - generic [ref=e102]: Washington State
            - generic [ref=e103]: Canary Islands
          - link "Photos" [ref=e104] [cursor=pointer]:
            - /url: /photos
            - text: Photos
            - generic [ref=e105]:
              - img [ref=e106]
              - img [ref=e108]
      - region "Music" [ref=e110]:
        - generic [ref=e111]:
          - heading "Music" [level=2] [ref=e112]
          - group "Records. Use the arrow keys to flip through them." [ref=e114]:
            - generic [ref=e115]:
              - generic [ref=e116]:
                - link "gutta child by Gabriel Jacoby, on TIDAL" [ref=e117] [cursor=pointer]:
                  - /url: https://tidal.com/search?q=Gabriel%20Jacoby%20gutta%20child
                - link [ref=e119] [cursor=pointer]:
                  - /url: https://tidal.com/search?q=Doja%20Cat%20GIRLJUNK%20MIXTAPE
                - link [ref=e121] [cursor=pointer]:
                  - /url: https://tidal.com/search?q=Isaia%20Huron%20Basement%2C%20floored
                - link [ref=e123] [cursor=pointer]:
                  - /url: https://tidal.com/search?q=Arno%20Sacco%20Blue%20Boy
                - link [ref=e125] [cursor=pointer]:
                  - /url: https://tidal.com/search?q=Ambr%C3%A9%20PEYOTE
              - paragraph:
                - generic: gutta child Gabriel Jacoby
                - generic: GIRLJUNK MIXTAPE Doja Cat
                - generic: Basement, floored Isaia Huron
                - generic: Blue Boy Arno Sacco
                - generic: Gold Cleo Sol
                - generic: A New Thing Madison Ryann Ward
                - generic: linknb Kelela
                - generic: SISTER Frost Children
                - generic: Club Shy Room 2 Shygirl
                - generic: CORINIAN TiaCorine
                - generic: PINE James Savage
                - generic: Mr. Lovebomb Isaia Huron
                - generic: "#N/A Nisennenmondai"
                - generic: Detour Samara Cyn
                - generic: Catch n' Release Fana Hues
                - generic: Algorithm Lucky Daye
                - generic: Forest in the City UMI
                - generic: BACKWARD Jordan Ward
                - generic: we owe you an explanation PARTYOF2, Jadagrace, SWIM
                - generic: I'LL FINISH THE LYRICS LATER Isaia Huron
                - generic: PARADIGM Avara, Deb Fan
                - generic: BARE SUGAR Ragz Originale
                - generic: NEW BITCH Cakes da Killa
                - generic: Break Me In Joyce Wrice
                - generic: PEYOTE Ambré
            - generic [ref=e127]: gutta child by Gabriel Jacoby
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
      |                 ^ Error: locator.click: Test timeout of 60000ms exceeded.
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