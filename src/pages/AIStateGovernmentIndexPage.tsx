import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from "recharts";
import ProjectSourceLinks from "@/components/ProjectSourceLinks";
import { useMotionPreference } from "@/hooks/useMotionPreference";
import { HEADINGS, budgets, counts, gaps, leader, medianBudget, medianScore, method, missing, money, ranked, recommendations, score, stats, toneOf } from "@/lib/aiIndexFindings";
import { aiIndexCriteria, type AiIndexParty, type AiIndexRegion } from "@/lib/aiStateGovIndex";
import { projectItems } from "@/lib/siteContent";
import ProjectLayout, { ProjectPicture, ProjectSection, ProjectStats, ProjectText } from "./project/ProjectLayout";
import "./project/ai-index.css";

const project = projectItems.find(item => item.id === "artificial-intelligence-in-state-government-index")!;
const [overview] = project.sections;
const sources = project.sections.find(section => section.links)!.links!;

const parties: Record<AiIndexParty, string> = { D: "Democratic", R: "Republican" };
const regions: AiIndexRegion[] = ["East", "South", "Midwest", "West"];
const categories = [...new Set(aiIndexCriteria.map(criterion => criterion.category))];
type Ranked = (typeof ranked)[number];

const scatter = ranked.map(state => ({ ...state, budget: Math.log10(state.budgetBillions) }));

const axis = { tickLine: false, axisLine: false, tick: { fontSize: 13, fill: "hsl(var(--foreground) / .56)" } } as const;
const GRID = "hsl(var(--foreground) / .1)";

function Tip({ active, payload }: { active?: boolean; payload?: { payload?: Ranked }[] }) {
  const state = payload?.[0]?.payload;
  if (!active || !state) return null;
  return <div className="index-tip"><strong>{state.state}</strong><span>{score(state.compositeScore)} · {money(state.budgetBillions)} budget</span></div>;
}

function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T | ""; options: readonly (readonly [T, string])[]; onChange: (value: T | "") => void }) {
  return (
    <label className="index-choice"><span className="sr-only">{label}</span>
      <select value={value} onChange={event => onChange(event.target.value as T | "")}>
        <option value="">{label}</option>
        {options.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select>
    </label>
  );
}

const FIRST = 10;

function Rankings() {
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState<AiIndexRegion | "">("");
  const [party, setParty] = useState<AiIndexParty | "">("");
  const [open, setOpen] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const matches = ranked.filter(state => (!region || state.region === region) && (!party || state.party === party) && state.state.toLowerCase().includes(query.trim().toLowerCase()));
  const shown = all ? matches : matches.slice(0, FIRST);
  return (
    <div className="index-table">
      <div className="index-filters">
        <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Find a state or territory" aria-label="Find a state or territory" />
        <Choice<AiIndexRegion> label="All regions" value={region} options={regions.map(name => [name, name] as const)} onChange={setRegion} />
        <Choice<AiIndexParty> label="All parties" value={party} options={Object.entries(parties) as [AiIndexParty, string][]} onChange={setParty} />
      </div>
      <div>
        {shown.map(state => {
          const expanded = open === state.state;
          return (
            <div key={state.state} className="index-row">
              <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : state.state)}>
                <span>{state.rank}</span><span>{state.state}</span>
                <span className="index-track" aria-hidden="true"><span style={{ width: `${Math.max(0, state.compositeScore)}%`, background: toneOf(state.compositeScore) }} /></span>
                <span>{score(state.compositeScore)}</span>
              </button>
              {expanded && (
                <dl>
                  {categories.map(category => {
                    const criteria = aiIndexCriteria.filter(criterion => criterion.category === category);
                    return <div key={category}><dt>{category}</dt><dd>{criteria.reduce((sum, { key }) => sum + state.criteria[key], 0)} of {criteria.reduce((sum, { max }) => sum + max, 0)}</dd></div>;
                  })}
                  <div><dt>Budget</dt><dd>{money(state.budgetBillions)}</dd></div>
                  <div><dt>Workforce</dt><dd>{state.workforce.toLocaleString("en-US")}</dd></div>
                  <div><dt>Governor’s party</dt><dd>{parties[state.party]}</dd></div>
                </dl>
              )}
            </div>
          );
        })}
        {!shown.length && <p>No match.</p>}
      </div>
      {matches.length > FIRST && <button type="button" className="index-more" onClick={() => setAll(value => !value)}>{all ? "Show fewer" : `Show all ${matches.length}`}</button>}
    </div>
  );
}


export default function AIStateGovernmentIndexPage() {
  const animate = !useMotionPreference();
  return (
    <ProjectLayout id={project.id} title={project.title} ask={project.ask} question={project.question} headings={HEADINGS}>
      <p className="project-summary">{project.summary}</p>
      <div className="project-hero"><ProjectPicture src={project.image} alt="Pennsylvania Governor Josh Shapiro speaking at Carnegie Mellon University" picture={project.id} eager /></div>

      <ProjectSection heading={HEADINGS[0]}>
        <ProjectText paragraphs={overview.paragraphs!} />
        <ProjectStats stats={stats} />
      </ProjectSection>

      <ProjectSection heading={HEADINGS[1]} layout="aside">
        <div className="project-text"><p>Choose a government to see its details.</p></div>
        <Rankings />
      </ProjectSection>

      <ProjectSection heading={HEADINGS[2]} layout="aside">
        <div className="project-text"><p>The leaders have public plans, employee resources, and enough transparency for anyone to check what they are doing. Each bar is one government, from highest score to lowest.</p></div>
        <div className="index-chart" role="img" aria-label={`Scores for all ${ranked.length} governments, from ${score(ranked[0].compositeScore)} down to ${score(ranked.at(-1)!.compositeScore)}`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={ranked} margin={{ top: 8, right: 0, left: -32, bottom: 0 }} barCategoryGap="18%">
              <CartesianGrid stroke={GRID} vertical={false} />
              <XAxis dataKey="state" hide />
              <YAxis domain={[0, 100]} {...axis} />
              <Tooltip content={<Tip />} cursor={{ fill: "hsl(var(--foreground) / .08)" }} isAnimationActive={false} />
              <Bar dataKey="compositeScore" radius={[2, 2, 0, 0]} isAnimationActive={animate} animationDuration={400} animationEasing="ease-out">
                {ranked.map(state => <Cell key={state.state} fill={toneOf(state.compositeScore)} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <ProjectStats stats={counts.map(({ label, count }) => ({ label, value: String(count) }))} />
      </ProjectSection>

      <ProjectSection heading={HEADINGS[3]} layout="aside">
        <div className="project-text"><p>{missing}</p></div>
        <dl className="index-gaps">
          {gaps.map(({ value, label }) => <div key={label}><dt>{label}</dt><dd>{value}</dd><span className="index-track" aria-hidden="true"><span style={{ width: value }} /></span></div>)}
        </dl>
      </ProjectSection>

      <ProjectSection heading={HEADINGS[4]} layout="aside">
        <div className="project-text"><p>Smaller governments can still score well. {leader.state} came sixth with a budget of {money(leader.budgetBillions)}.</p></div>
        <ProjectStats stats={budgets} />
        <div className="index-chart index-chart--tall" role="img" aria-label="Each government’s score against its budget.">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 8, right: 8, bottom: 0, left: -32 }}>
              <CartesianGrid stroke={GRID} />
              <XAxis dataKey="budget" type="number" domain={[-1, 2.5]} ticks={[-1, 0, 1, 2]} tickFormatter={(value: number) => money(10 ** value)} {...axis} />
              <YAxis dataKey="compositeScore" type="number" domain={[0, 100]} {...axis} />
              <ZAxis dataKey="workforce" type="number" range={[48, 320]} />
              <ReferenceLine x={Math.log10(medianBudget)} stroke="hsl(var(--foreground) / .3)" strokeDasharray="3 4" />
              <ReferenceLine y={medianScore} stroke="hsl(var(--foreground) / .3)" strokeDasharray="3 4" />
              <Tooltip content={<Tip />} cursor={false} isAnimationActive={false} />
              <Scatter data={scatter} isAnimationActive={animate} animationDuration={400} animationEasing="ease-out">
                {scatter.map(state => <Cell key={state.state} fill={toneOf(state.compositeScore)} stroke="hsl(var(--background))" />)}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>
        <p className="index-note">Score by annual budget. Bigger circles have more employees. Dashed lines mark the medians.</p>
      </ProjectSection>

      <ProjectSection heading={HEADINGS[5]}>
        <dl className="index-steps">{recommendations.map(([title, text]) => <div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}</dl>
      </ProjectSection>

      <ProjectSection heading={HEADINGS[6]}>
        <div className="project-text">
          {method.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
        </div>
        <ProjectSourceLinks links={sources} />
      </ProjectSection>
    </ProjectLayout>
  );
}
