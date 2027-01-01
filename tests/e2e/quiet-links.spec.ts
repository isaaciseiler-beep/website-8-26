import { expect, test, type Page } from "@playwright/test";

/** The browser prints a hovered link's address in the corner of the window. src/lib/quietLinks.ts takes it off meanwhile. */

const row = (page: Page) => page.locator("main .work-item").nth(2);
const ROW = "/projects/artificial-intelligence-in-state-government-index";

async function rest(page: Page) {
  await page.goto("/work");
  await expect(row(page)).toBeVisible();
  const box = (await row(page).boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 10);
  await page.mouse.move(box.x + 30, box.y + 14, { steps: 3 });
  await expect(row(page)).not.toHaveAttribute("href");
}

test("a link gives up its address only while the mouse rests on it", async ({ page }) => {
  await rest(page);
  await expect(page.getByRole("link", { name: /Mapping the Rise/ })).toHaveCount(1);
  await expect(row(page)).toHaveCSS("cursor", "pointer");
  await page.mouse.move(640, 5);
  await expect(row(page)).toHaveAttribute("href", ROW);
  for (const extra of ["data-href", "role", "tabindex"]) await expect(row(page)).not.toHaveAttribute(extra);
  expect(await page.locator("a:not([href])").count()).toBe(0);
});

test("hovering still fetches the page ahead of the click", async ({ page }) => {
  await page.goto("/work");
  await expect(row(page)).toBeVisible();
  await page.evaluate(() => {
    const seen: (string | null)[] = [];
    Object.assign(window, { seen });
    document.addEventListener("pointerover", event => { const link = (event.target as Element).closest(".work-item"); if (link) seen.push(link.getAttribute("href")); });
  });
  const box = (await row(page).boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 10);
  expect(await page.evaluate(() => (window as unknown as { seen: string[] }).seen[0])).toBe(ROW);
});

test("clicks, new tabs, the right-click menu and drags see a real link", async ({ page, context }) => {
  await rest(page);
  for (const press of [{ button: "middle" as const }, { modifiers: ["ControlOrMeta" as const] }]) {
    const opened = context.waitForEvent("page");
    await row(page).click({ ...press, position: { x: 30, y: 14 } });
    const tab = await opened;
    await expect(tab).toHaveURL(new RegExp(`${ROW}$`));
    await tab.close();
    await expect(page).toHaveURL(/\/work$/);
  }
  await page.evaluate(() => {
    const seen: Record<string, string | null> = {};
    Object.assign(window, { seen });
    const link = document.querySelectorAll<HTMLElement>("main .work-item")[2];
    link.draggable = true;
    document.addEventListener("contextmenu", event => { seen.menu = link.getAttribute("href"); event.preventDefault(); });
    document.addEventListener("dragstart", event => { seen.drag = event.dataTransfer!.getData("text/uri-list"); });
  });
  await row(page).click({ button: "right", position: { x: 30, y: 14 } });
  const box = (await row(page).boundingBox())!;
  await page.mouse.move(box.x + 40, box.y + 14);
  await page.mouse.down();
  await page.mouse.move(box.x + 120, box.y + 40, { steps: 6 });
  await page.mouse.up();
  const seen = await page.evaluate(() => (window as unknown as { seen: Record<string, string> }).seen);
  expect(seen.menu).toBe(ROW);
  expect(seen.drag).toMatch(new RegExp(`${ROW}$`));
  await page.reload();
  await row(page).click();
  await expect(page).toHaveURL(new RegExp(`${ROW}$`));
});

test("a focused link keeps focus under the mouse, and Enter opens it", async ({ page }) => {
  await page.goto("/work");
  await expect(row(page)).toBeVisible();
  await page.locator("main .work-item").first().focus();
  await page.keyboard.press("Tab");
  await expect(row(page)).toBeFocused();
  await row(page).evaluate(link => link.addEventListener("blur", () => link.setAttribute("data-blurred", "")));
  const box = (await row(page).boundingBox())!;
  await page.mouse.move(box.x + 30, box.y + 14, { steps: 3 });
  await expect(row(page)).not.toHaveAttribute("href");
  await expect(row(page)).toBeFocused();
  await page.mouse.move(640, 5);
  await expect(row(page)).toHaveAttribute("href", ROW);
  await page.mouse.move(box.x + 30, box.y + 14, { steps: 3 });
  await expect(row(page)).toBeFocused();
  await expect(row(page)).not.toHaveAttribute("data-blurred");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(new RegExp(`${ROW}$`));
});

test("an address rewritten under the mouse stays quiet and is the one put back", async ({ page }) => {
  await rest(page);
  await row(page).evaluate(link => link.setAttribute("href", "/about"));
  await expect(row(page)).not.toHaveAttribute("href");
  await page.mouse.move(640, 5);
  await expect(row(page)).toHaveAttribute("href", "/about");
});

test.describe("touch", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test("a tap never takes the address off", async ({ page }) => {
    await page.goto("/work");
    await expect(row(page)).toBeVisible();
    await page.evaluate(() => {
      const seen: string[] = [];
      Object.assign(window, { seen });
      new MutationObserver(all => all.forEach(each => seen.push(each.attributeName!))).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["href", "data-href"] });
    });
    await row(page).tap();
    await expect(page).toHaveURL(new RegExp(`${ROW}$`));
    expect(await page.evaluate(() => (window as unknown as { seen: string[] }).seen)).not.toContain("data-href");
  });
});
