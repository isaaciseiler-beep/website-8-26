import { expect, it } from "vitest";
import { projectItems } from "@/lib/siteContent";
import { homeProjects, roles } from "@/pages/home/homeContent";

it("finds every project and job the homepage names", () => {
  expect(homeProjects.at(-1)?.href).toBe("/site-card");
  expect(homeProjects).toHaveLength(4);
  const known = new Set(projectItems.map(project => `/projects/${project.id}`));
  for (const { href } of roles) if (href) expect(known).toContain(href);
});
