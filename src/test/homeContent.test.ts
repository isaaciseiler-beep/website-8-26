import { expect, it } from "vitest";
import { projectItems } from "@/lib/siteContent";
import { homeProjects, leadRoles, otherRoles } from "@/pages/home/homeContent";

it("finds every project and job the homepage names", () => {
  expect(homeProjects).toHaveLength(3);
  const known = new Set(projectItems.map(project => `/projects/${project.id}`));
  for (const { href } of [...leadRoles, ...otherRoles]) if (href) expect(known).toContain(href);
});
