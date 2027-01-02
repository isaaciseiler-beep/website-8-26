/** Isaac's own page has an address to itself, admin.seiler.page. The site proper doesn't serve it, and previews keep it at /admin. */
export const AT_ADMIN = location.hostname.startsWith("admin.");
export const HAS_ADMIN = !/^(?:www\.)?seiler\.page$/.test(location.hostname);
/** Where IIS leads from there. */
export const SITE = "https://seiler.page/";
