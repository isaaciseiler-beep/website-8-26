import { expect, it } from "vitest";
import { photoRows, projectRows, resume } from "@/pages/home/homeContent";

it("finds every project, photograph and job the homepage names", () => {
  expect(projectRows.map(row => row.length)).toEqual([1, 1, 2, 1, 1]);
  expect(photoRows.map(row => row.length)).toEqual([1, 2]);
  expect(resume.map(row => [row.id, row.years])).toEqual([
    ["summation-ai", "2026–Now"], ["fulbright-taiwan", "2025–2026"], ["csg-ai-index", "2025"], ["openai-chatgpt-lab", "2025"],
    ["boehringer-communications-strategy", "2024–2025"], ["washu-ai-journalism", "2024–2025"], ["us-house", "2022–2023"],
  ]);
});
