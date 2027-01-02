import type { LiveName, LiveView } from "@/lib/live";
import { projectItems } from "@/lib/siteContent";
import { byAsk } from "@/lib/suggestions";
import Career from "./Career";
import { doors } from "./Doors";
import Gaps from "./Gaps";
import Guess from "./Guess";
import PhotoStack from "./PhotoStack";
import { press } from "./Press";
import Products from "./Products";
import StateBars from "./StateBars";
import StateMap from "./StateMap";
import StateTable from "./StateTable";
import { swipes } from "./Swipes";
import "./live.css";

/** Everything here is already on the site, and comes from the same data as its page. */
const sections = (id: string) => projectItems.find(project => project.id === id)!.sections;
const linksOf = (heading: string) => sections("congressional-office-setup-100-day-report").find(section => section.heading === heading)!.links!;
const figures = (id: string, label: string) => swipes(sections(id).flatMap(({ stats }) => stats ?? []).map(({ value, label }) => ({ big: value, line: label.replace(/^./, first => first.toUpperCase()) })), label);

const image = (name: string) => `/project-images/${name}.jpg`;
const states = { image: image("aiindex"), focus: "30% 50%", ready: () => byAsk("What did Isaac’s state AI benchmark find?") };
const congress = { image: image("caphill"), ready: () => byAsk("What did Isaac’s Congress report show?") };

const views: Record<LiveName, LiveView> = {
  start: doors([
    { name: "State AI", ...states },
    { name: "Congress", ...congress },
    { name: "Photos", image: "/photo-strip/06-l.jpg", ready: () => byAsk("Where has Isaac taken photos?") },
  ]),
  work: doors([
    { name: "OpenAI", image: image("chatgpt-campaign"), ready: () => byAsk("What did Isaac do at ChatGPT Lab?") },
    { name: "State AI", ...states },
    { name: "Taiwan", image: image("chatlab"), ready: () => byAsk("How did Isaac teach AI in Taiwan?") },
    { name: "Congress", ...congress },
    { name: "Journalism", image: image("ainews"), ready: () => byAsk("What did local journalists tell Isaac?") },
    { name: "Boehringer", image: image("bicares"), ready: () => byAsk("What did Isaac’s Boehringer work achieve?") },
  ]),
  best: doors([
    { name: "Research", ...states },
    { name: "Press", image: image("caphill"), ready: () => byAsk("Who covered Isaac’s child labor story?") },
    { name: "Teaching", image: image("ai-classroom"), ready: () => byAsk("How did Isaac teach AI in Taiwan?") },
  ]),
  career: Career, bars: StateBars, table: StateTable, map: StateMap, gaps: Gaps, guess: Guess, photos: PhotoStack, products: Products,
  report: figures("congressional-office-setup-100-day-report", "Numbers from the 100 Day Report"),
  rebrand: figures("boehringer-cares-foundation-rebrand-strategy-shift", "Results of the rebrand"),
  // The longest first, so the shorter ones never leave a hole that wasn’t there.
  quotes: swipes(sections("senior-thesis-local-journalism").flatMap(({ pullQuote, quoteBy }) => pullQuote ? [{ big: `“${pullQuote.replace(/'/g, "’")}”`, line: quoteBy!.split(",")[0] }] : []).sort((a, b) => b.big.length - a.big.length), "Quotes from the interviews", true),
  story: press(linksOf("The child labor story")),
  coverage: press(linksOf("Other coverage").filter(({ label }) => label.includes(": "))),
};
export default views;
