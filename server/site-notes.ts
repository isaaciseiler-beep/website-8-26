import { musicAlbums } from "../src/lib/musicAlbums.js";
import { albumPhotos, albums } from "../src/lib/photoAlbums.js";
import { education, honors, otherRoles, roles, type Line } from "../src/lib/resume.js";
import { hiddenProjectIds, newsItems, projectItems } from "../src/lib/siteContent.js";
import { SETUP_NOTES } from "../src/lib/agentPages.mjs";
import { WRITING_OPEN } from "../src/lib/writing.mjs";

const projects = projectItems.filter(({ id }) => !hiddenProjectIds.has(id));
const line = ({ name, full, detail, years }: Line) => `${full ? `${full} (${name})` : name}: ${[detail, years].filter(Boolean).join(", ")}`;
const press = projects.flatMap(({ sections }) => sections.flatMap(({ links = [] }) => links)).map(({ label }) => label).filter((label) => /^[A-Z][^:]{2,30}: ./.test(label));
const places = [...new Set(albums.map(({ continent }) => continent))].map((continent) =>
  `${continent}: ${albums.filter((album) => album.continent === continent).map((album) => `${album.location} (${albumPhotos(album).length} photos)`).join(", ")}`);

/**
 * Everything on the site in short, always in front of the chat. It is built from the same data the pages use,
 * so a new project, role, album, or record is known here the moment it is on the site.
 */
export const SITE_NOTES = `Pages on this site: the homepage (selected projects, photos, and music), Work (every project), Photos (every album), About (bio and résumé), Plain Text (the whole site as one file, at /site.md), and Terminal (ways for AI agents to use this site, which opens beside any page, at /agents). ${WRITING_OPEN ? "Writing has Isaac's posts." : "There is no writing page yet."}

Projects on the Work page
${projects.map(({ title, year, summary }) => `- ${title} (${year}): ${summary}`).join("\n")}

Résumé
${roles.map((role) => `- ${line(role)}`).join("\n")}
Education: ${education.map(line).join("; ")}
Honors: ${honors.map(line).join("; ")}
Other jobs, which the résumé leaves out. Mention them when they fit. They say nothing about Isaac's own politics.
${otherRoles.map(({ name, detail, years, said }) => `- ${name} (${detail}, ${years}): ${said}`).join("\n")}
Isaac is most interested in interface design, local AI models and model alignment.
OpenAI's ChatGPT Lab was a program Isaac took part in, not a job there.

Photo albums, all taken by Isaac
${places.map((place) => `- ${place}`).join("\n")}

Favorite records on the homepage: ${musicAlbums.map(({ album, artist }) => `${album} by ${artist}`).join("; ")}

In the news: ${[...newsItems.map(({ source, title }) => `${source}: ${title}`), ...press].join("; ")}

Elsewhere: Isaac is on LinkedIn, GitHub, Substack, and Goodreads. The site has links to all four.

Using this site from an AI agent
${SETUP_NOTES}`;
