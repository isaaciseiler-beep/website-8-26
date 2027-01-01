/** The site card as an entry in the lists of work. It has no project page: the entry opens the card itself. */
export const SITE_CARD_ENTRY = { id: "site-card", title: "Designing for People in the Agentic Age", year: "2026", image: "/project-images/site-card.jpg", href: "/site-card" };

/** The owner's essay above the cards, one string for each paragraph, in his own words only. While it is empty the page is just the cards.
 * @type {string[]} */
export const SITE_ESSAY = [];

/** What each card on /site-card says. The page and its plain-text copy (site-card.md) both read it from here. */
export const SITE_CARDS = {
  laptop: { title: "Your questions can stay on your laptop", text: "Move the model over, and nothing you ask goes to the cloud. Each square is about a megabyte of it." },
  facts: { title: "The AI checks its facts", text: "Small models make things up. So what this one says about me is checked against my notes before you see a word." },
  privacy: { title: "Your data stays yours", text: "It’s never sold, and there are no ads. In Europe, the law backs you up." },
  routes: { title: "Every question takes the fastest route", text: "A router sends each question to the quickest thing that can answer it. The big model is the last resort." },
  layers: {
    title: "A small model thinks deeper",
    text: "That last resort is Inkling 2 Mini, an open model from Thinking Machines. It runs its middle layers three times for every word, so 24 layers do the work of 48.",
  },
  agents: {
    title: "Optimized for your agent",
    text: "Read the whole site from a terminal. Connect with one line, ask a question, and the answer comes straight from my pages. Even the photos come back as text.",
  },
  search: { title: "AI search can read every page", text: "Most AI crawlers can’t see a page the way you do. So each one has a twin in plain text." },
  motion: {
    title: "Every move feels smooth",
    text: "Point at a photo and it opens on a critically damped spring, so it stops without a bounce. Click to turn the page: 320 milliseconds, at about 120 frames a second on my Mac.",
  },
  lost: { title: "Even getting lost is fun", text: "Ask for a page that isn’t here, and my photos turn to look at you." },
};
