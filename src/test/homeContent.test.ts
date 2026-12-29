import { expect, it } from "vitest";
import { homeProjects, resume } from "@/pages/home/homeContent";

it("finds every project and job the homepage names", () => {
  expect(homeProjects).toHaveLength(3);
  expect(resume.map(row => [row.id, row.years])).toEqual([
    ["summation-ai", "2026–Now"], ["fulbright-taiwan", "2025–2026"], ["csg-ai-index", "2025"], ["openai-chatgpt-lab", "2025"],
    ["boehringer-communications-strategy", "2024–2025"], ["washu-ai-journalism", "2024–2025"], ["us-house", "2022–2023"],
  ]);
});
