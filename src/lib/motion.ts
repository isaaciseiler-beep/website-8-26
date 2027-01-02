export const MOTION_EASE: [number, number, number, number] = [0.2, 0.78, 0.22, 1];
export const MOTION_EASE_ENTER: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const MOTION_EASE_NAVIGATION: [number, number, number, number] = [0.12, 1, 0.22, 1];

export const MOTION_DURATION = {
  exit: 0.12,
  instant: 0.16,
  fast: 0.22,
  base: 0.34,
  reveal: 0.46,
  exploreReveal: 0.56,
  panel: 0.42,
  fold: 0.56,
  navigationClose: 0.56,
  swap: 0.32,
} as const;

export const shouldFoldChatForPageScroll = ({
  currentScrollY,
  initialScrollY,
  keyboardOpen,
  threshold = 40,
}: {
  currentScrollY: number;
  initialScrollY: number;
  keyboardOpen: boolean;
  threshold?: number;
}) => !keyboardOpen && Math.abs(currentScrollY - initialScrollY) >= threshold;

/** The menu slides in from the left while the page makes room for it. Both run on this one timing, so the menu's edge never catches up with the page's. */
export const MENU_SLIDE = { duration: 520, easing: "cubic-bezier(.4, 0, .1, 1)" } as const;

/** The next project, or the next album, comes up into place. */
export const GLIDE = { duration: 680, easing: "cubic-bezier(.3, .2, .1, 1)", fill: "forwards" } as const;
