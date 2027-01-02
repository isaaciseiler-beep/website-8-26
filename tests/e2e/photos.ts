import type { Page } from "@playwright/test";

/** Albums keep their photos on another host, and Vercel makes the copies. Neither is there in a test. */
export const PHOTOS = /\.r2\.dev\/|\/_vercel\/image|\/small-photos\//;

/** Stands one of the site's own pictures in for every album photo. */
export const standInPhotos = (page: Page) => page.route(PHOTOS, route => route.fulfill({ path: "public/project-images/devday-group.jpg" }));
