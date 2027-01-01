/** Copies of a mark that sit right under it, in this order (`data-xray` in index.css). They turn what is behind it grey, then nearly black or
 * white, so the mark on top, which shows the opposite, stands out over mid-grey too. */
export const XRAY_UNDER = ["grey", "lighter", "darker"] as const;
