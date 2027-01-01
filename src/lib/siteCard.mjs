/** What each card on /site-card says. The page and its plain-text copy (site-card.md) both read it from here. */
export const SITE_CARDS = {
  laptop: { title: "Your questions can stay on your laptop", text: "Move the model over, and nothing you ask goes to the cloud. Each square is about a megabyte of it." },
  facts: { title: "The AI checks its facts", text: "Small models make things up. So the one on your laptop, LFM2.5, answers from my notes, and plain code looks up every number and name it writes." },
  privacy: { title: "Your data stays yours", text: "It’s never sold, and there are no ads. In Europe, the law backs you up." },
  routes: { title: "Every question takes the fastest route", text: "A router sends each question to the quickest thing that can answer it. The big model is the last resort." },
  layers: {
    title: "A small model thinks deeper",
    text: "That last resort is Inkling 2 Mini, an open model from Thinking Machines. Its 12 middle layers run three times per word, so 24 stored layers do the work of 48.",
  },
  agents: {
    title: "Optimized for your agent",
    text: "Read the whole site from a terminal. Connect with one line, ask a question, and the answer comes straight from my pages. It can look through my photos too.",
  },
  search: { title: "AI search can read every page", text: "Most AI crawlers can’t see a page the way you do. So each one has a twin in plain text." },
  motion: {
    title: "Every move feels smooth",
    text: "Point at a photo and it opens on a critically damped spring, so it stops without a bounce. Click to turn the page: 320 milliseconds, at about 120 frames a second on my Mac.",
  },
  lost: { title: "Even getting lost is fun", text: "Ask for a page that isn’t here, and my photos turn to look at you." },
};
