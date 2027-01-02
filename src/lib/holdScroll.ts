/** Keeps the page from being scrolled while it glides into the next one. Returns what lets it go. */
export function holdScroll() {
  const root = document.documentElement;
  const still = (scroll: Event) => scroll.preventDefault();
  const scrolls = ["wheel", "touchmove"];
  // The page grows as the next one comes out, and the browser would scroll to make up for it.
  root.style.overflowAnchor = "none";
  scrolls.forEach(name => window.addEventListener(name, still, { passive: false }));
  return () => {
    scrolls.forEach(name => window.removeEventListener(name, still));
    root.style.removeProperty("overflow-anchor");
  };
}
