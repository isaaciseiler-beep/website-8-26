import { expect, test } from "@playwright/test";

const routes = [
  { path: "/", text: /Helping Shape OpenAI/i },
  { path: "/work", text: /Mapping the Rise of AI/i },
  { path: "/photos", text: /Australia/i },
  { path: "/photos/map", text: /Australia/i },
  { path: "/site-card", text: /The AI checks its facts/i },
];

for (const route of routes) {
  test(`${route.path} renders without page errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    await page.goto(route.path);
    await expect(page.locator("body")).toContainText(route.text);
    await expect(page.locator("#root")).toBeVisible();

    expect(errors.filter((message) => !message.includes("Failed to load resource"))).toEqual([]);
  });
}

test("light mode stays white and overflow-free at representative widths", async ({ page }) => {
  test.setTimeout(60_000);
  await page.addInitScript(() => localStorage.setItem("appearance", "light"));
  const paths = [
    "/",
    "/about",
    "/work",
    "/photos",
    "/projects/artificial-intelligence-in-state-government-index",
    "/photos/map",
  ];
  const viewports = [
    { width: 320, height: 568 },
    { width: 768, height: 1024 },
    { width: 1440, height: 900 },
  ];

  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    for (const path of paths) {
      await page.goto(path);
      const result = await page.evaluate(() => ({
        bodyBackground: getComputedStyle(document.body).backgroundColor,
        htmlBackground: getComputedStyle(document.documentElement).backgroundColor,
        rootBackground: getComputedStyle(document.querySelector<HTMLElement>("#root")!).backgroundColor,
        bodyFont: getComputedStyle(document.body).fontFamily,
        scrollWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
      }));

      expect(result.bodyBackground, `${path} body at ${viewport.width}px`).toBe("rgb(255, 255, 255)");
      expect(result.htmlBackground, `${path} html at ${viewport.width}px`).toBe("rgb(255, 255, 255)");
      expect(result.rootBackground, `${path} root at ${viewport.width}px`).toBe("rgb(255, 255, 255)");
      expect(result.bodyFont, `${path} font at ${viewport.width}px`).toContain("Satoshi");
      expect(result.scrollWidth, `${path} overflow at ${viewport.width}px`).toBeLessThanOrEqual(result.viewportWidth);
    }
  }
});

test("homepage does not preload the route-only charts bundle", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const resources = await page.evaluate(() => performance.getEntriesByType("resource").map((entry) => entry.name));
  expect(resources.some((name) => /\/assets\/charts-[^/]+\.js/.test(name))).toBe(false);
});

test("the homepage leads to the site card, and its foot to Privacy and Terms", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.getByRole("link", { name: /Designing for People/ }).click();
  await expect(page).toHaveURL(/\/site-card$/);
  await expect(page.locator(".site-card .card")).toHaveCount(8);
  await page.getByRole("link", { name: "Privacy" }).click();
  await expect(page).toHaveURL(/\/privacy$/);
  await page.goBack();
  await page.getByRole("link", { name: "Terms" }).click();
  await expect(page).toHaveURL(/\/terms$/);
  await expect(page.getByRole("heading", { level: 1, name: "Terms" })).toBeVisible();
});

test("the site card's cover turns to face the mouse on the homepage, and still opens the card", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const cover = page.locator(".home-card .pointer-cover");
  await expect(cover).toHaveAttribute("data-live", "");
  const drawn = () => cover.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  const rest = await drawn();
  const box = (await cover.boundingBox())!;
  await page.mouse.move(box.x + 40, box.y + 40);
  await expect.poll(drawn).not.toBe(rest);
  await page.mouse.click(box.x + 200, box.y + 200);
  await expect(page).toHaveURL(/\/site-card$/);
});
