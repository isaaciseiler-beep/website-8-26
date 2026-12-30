/** Bigger files for photos that are stored small. The owner is replacing them over time (docs/small-photos.md lists them).
 *
 * To swap one in: upload the bigger file under a new name, then add a line here with the photo's ID (the start of the old
 * filename, up to "_1_105_c") and the new address. Albums, covers, the homepage row and links all follow. Keep it under
 * 8192 pixels wide, the most that Vercel can resize.
 *
 *   "084E90AE-5E4B-4982-BE65-5A9CEAA675A8": "https://pub-….r2.dev/kz-kyrgz/full/IMG_0412.jpg",
 */
export const photoReplacements: Record<string, string> = {};
