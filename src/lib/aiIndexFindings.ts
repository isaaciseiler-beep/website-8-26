import { aiIndexStates, type AiIndexCriterionKey } from "./aiStateGovIndex.js";

/** What the state AI index page says, kept apart from its charts so the plain HTML and the .md file say it too. */
export const HEADINGS = ["Overview", "Rankings", "How scores spread", "What’s missing", "Score and budget", "Recommendations", "How it was scored"];

/** Governments with the same score share a place, so the last six are all 51st. */
export const ranked = [...aiIndexStates].sort((a, b) => b.compositeScore - a.compositeScore).map((state, _, all) => ({ ...state, rank: all.findIndex(({ compositeScore }) => compositeScore === state.compositeScore) + 1 }));

const middle = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.ceil((sorted.length - 1) / 2)]) / 2;
};
export const medianScore = middle(ranked.map(state => state.compositeScore));
export const medianBudget = middle(ranked.map(state => state.budgetBillions));
export const leader = ranked.find(state => state.budgetBillions < 15)!;
export const score = (value: number) => value.toFixed(1);
export const money = (billions: number) => (billions < 1 ? `$${Math.round(billions * 1000)}M` : `$${Number(billions.toFixed(1))}B`);
const share = (key: AiIndexCriterionKey) => `${Math.round((ranked.filter(state => state.criteria[key] > 0).length / ranked.length) * 100)}%`;

// One color, brighter for a higher score.
const bands = [
  { label: "80 and up", min: 80, tone: 0.95 },
  { label: "60 to 79", min: 60, tone: 0.72 },
  { label: "40 to 59", min: 40, tone: 0.52 },
  { label: "20 to 39", min: 20, tone: 0.36 },
  { label: "Under 20", min: -Infinity, tone: 0.24 },
];
// By the score the page shows, so a 79.96, shown as 80.0, counts as 80.
const bandOf = (value: number) => bands.find(band => Number(score(value)) >= band.min)!;
export const toneOf = (value: number) => `hsl(var(--foreground) / ${bandOf(value).tone})`;
export const counts = bands.map(band => ({ ...band, count: ranked.filter(state => bandOf(state.compositeScore) === band).length }));

export const stats = [
  { value: String(ranked.length), label: "governments scored" },
  { value: String(Math.round(medianScore)), label: "median score out of 100" },
  { value: String(counts[0].count), label: "scored above 80" },
  { value: String(ranked.filter(state => state.compositeScore < 50).length), label: "scored below 50" },
];
export const gaps = [
  { value: share("guidance"), label: "have public guidance for employees" },
  { value: share("training"), label: "show employee training" },
  { value: share("aiPlan"), label: "have a public action plan" },
  { value: share("enterprisePilot"), label: "have a public enterprise pilot" },
];
export const budgets = [
  { value: money(medianBudget), label: "median budget" },
  { value: score(leader.compositeScore), label: `best score under $15B, in ${leader.state}` },
  { value: String(ranked.filter(state => state.budgetBillions >= 50 && state.compositeScore < 50).length), label: "budgets of $50B or more that scored below 50" },
];
export const recommendations = [
  ["Publish clear guidance", "Employees need to know what is allowed before they can experiment safely."],
  ["Train the workforce", "Teach practical skills as well as the risks."],
  ["Run public pilots", "Sandboxes and trials show what works before a full rollout."],
  ["Write a roadmap", "A public plan connects separate experiments."],
  ["Make someone responsible", "Dedicated staff and offices keep what they learn."],
  ["Show the work", "Publish what is in use so people can check it."],
];
export const missing = "Public guidance is fairly common. Training, action plans, and enterprise pilots are much rarer. Governments are writing rules faster than they are preparing people to use the tools.";
export const method = [
  "There are 15 criteria worth 20 points, covering adoption, infrastructure, and employee policy in the executive branch. The composite score then adjusts for each government’s resources.",
  "Only public evidence about generative AI counts. Internal tools, private memos, and other kinds of machine learning do not. The data is from August 2025 and is not updated live.",
];
