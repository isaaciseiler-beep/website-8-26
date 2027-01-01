import { PREVIEW_IMAGE, projectSeo, projectYear, topLevelPages, SAME_AS } from "../../scripts/seo-data.mjs";
import { projectItems, hiddenProjectIds } from "./siteContent";
import { SITE_URL, SITE_NAME, SITE_TITLE, SITE_DESCRIPTION, PREVIEW_IMAGE_URL } from "./site";
import { TERMINAL } from "./agentPages.mjs";
import { ABOUT_PHOTO, PROFILE_UPDATED, personNode } from "./siteIdentity.mjs";

export function metadataForPath(pathname: string) {
  const path = pathname.replace(/\/+$/, "") || "/";
  const page = topLevelPages.find((entry) => entry.path === path);
  const project = projectItems.find((entry) => path === `/projects/${entry.id}` && !hiddenProjectIds.has(entry.id));
  const override = project ? projectSeo[project.id] : undefined;
  const agentPage = path === TERMINAL.path ? TERMINAL : undefined;
  const title = page?.title ?? (project ? override?.title ?? `${project.title} | ${SITE_NAME}` : agentPage?.title ?? (path === "/privacy" ? `Privacy | ${SITE_NAME}` : path === "/terms" ? `Terms | ${SITE_NAME}` : path === "/admin" ? `Admin | ${SITE_NAME}` : SITE_TITLE));
  const description = page?.description ?? (project ? override?.description ?? project.summary : agentPage?.description ?? SITE_DESCRIPTION);
  const image = new URL(override?.image?.url ?? project?.image ?? page?.image?.url ?? PREVIEW_IMAGE_URL, SITE_URL).href;
  // What a shared link shows, which for a project has its name on it. `image` is the plain photo.
  const card = override?.card ?? page?.card ?? PREVIEW_IMAGE;
  const canonical = new URL(path, SITE_URL).href;
  const indexable = Boolean(page && !page.hidden || project || agentPage);
  const personId = `${SITE_URL}/#person`;
  const workId = `${canonical}#creativework`;
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: `${SITE_URL}/`, name: SITE_NAME, description: SITE_DESCRIPTION, inLanguage: "en-US", publisher: { "@id": personId } },
      path === "/about" ? personNode(SAME_AS, [ABOUT_PHOTO.src]) : personNode(SAME_AS),
      ...(project ? [{ "@type": "CreativeWork", "@id": workId, name: project.title, description, url: canonical, image, dateCreated: projectYear(project.year), ...override?.schema, author: { "@id": personId }, citation: project.sections.flatMap(section => (section.links ?? []).map(link => ({ "@type": "CreativeWork", name: link.label, url: link.href }))) }] : []),
      { "@type": path === "/about" ? "ProfilePage" : path === "/work" ? "CollectionPage" : "WebPage", "@id": `${canonical}#webpage`, url: canonical, name: title, description, isPartOf: { "@id": `${SITE_URL}/#website` }, about: { "@id": project ? workId : personId }, ...(path === "/about" ? { dateModified: PROFILE_UPDATED } : {}), ...(path === "/about" || project ? { mainEntity: { "@id": project ? workId : personId } } : {}) },
    ],
  };
  return { title, shareTitle: page?.shareTitle ?? title, description, card: { url: new URL(card.url, SITE_URL).href, alt: card.alt }, canonical, structuredData, robots: indexable ? "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1" : "noindex,follow" };
}
