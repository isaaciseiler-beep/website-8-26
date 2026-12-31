import type { Ready } from "@/lib/aboutTalk";
import Career from "./Career";
import { doors } from "./Doors";
import Figures from "./Figures";
import Guess from "./Guess";
import PhotoStack from "./PhotoStack";
import StateBars from "./StateBars";
import StateTable from "./StateTable";
import "./live.css";

/** A prototype: written answers with something to touch under them. Every number and photo is already on the site. */
const bars: Ready = { id: "live-bars", ask: "What did Isaac’s state AI index find?", text: "Five of 56 governments scored above 80.", view: StateBars };
const table: Ready = { id: "live-table", ask: "Which states lead Isaac’s AI index?", text: "Maryland came first.", view: StateTable };
const career: Ready = { id: "live-career", ask: "What does Isaac’s career look like?", text: "Journalism, then Congress, then AI.", view: Career };
const photos: Ready = { id: "live-photos", ask: "Where has Isaac taken photos?", text: "Swipe through a few places.", view: PhotoStack };
const figures: Ready = { id: "live-figures", ask: "What did Isaac’s 100 Day Report show?", text: "The numbers belong to the whole team. Isaac checked them, and wrote and designed the report.", view: Figures };
const guess: Ready = { id: "live-guess", ask: "Can I guess Isaac’s top states?", text: "Which one scored higher?", view: Guess };
const start: Ready = {
  id: "live-start", ask: "Where should I start with Isaac?", text: "Pick one.",
  view: doors([
    { name: "State AI", image: "/project-images/aiindex.jpg", focus: "30% 50%", ready: () => bars },
    { name: "Congress", image: "/project-images/caphill.jpg", ready: () => figures },
    { name: "Photos", image: "/photo-strip/06-l.jpg", ready: () => photos },
  ]),
};
export const LIVE: Ready[] = [start, career, guess, bars, table, photos, figures];
