import { SITE_URL } from "./siteIdentity.mjs";

const query = (name, description, schema = { type: "string" }, required = false) => ({ name, in: "query", description, required, schema });
const inPath = (name, description) => ({ name, in: "path", description, required: true, schema: { type: "string" } });
const paging = [query("limit", "How many to return.", { type: "integer", minimum: 1, maximum: 20, default: 5 }), query("cursor", "The nextCursor from the page before.")];
const kind = query("type", "Only projects, or only albums.", { type: "string", enum: ["project", "album"] });
const json = (description) => ({ description, content: { "application/json": { schema: { type: "object" } } } });
const text = (description) => ({ description, content: { "text/plain": { schema: { type: "string" } } } });
const get = (operationId, summary, parameters = [], missing) => ({ get: { operationId, summary, parameters, responses: { 200: json(summary), ...(missing ? { 404: json(missing) } : {}) } } });

/** The public API, served at /openapi.json. */
export const openApi = {
  openapi: "3.1.0",
  info: { title: "Isaac Seiler's website", version: "1.0.0", description: `Read-only and free to use, with no key. For everything at once, read ${SITE_URL}/site.md. The same content is an MCP server at ${SITE_URL}/mcp.` },
  servers: [{ url: SITE_URL }],
  paths: {
    "/ask": { get: {
      operationId: "askSite", summary: "A short answer about Isaac from the site's own chat",
      description: "Each question stands alone; nothing is remembered between calls.",
      parameters: [query("q", "The question.", { type: "string", maxLength: 300 }, true)],
      responses: { 200: text("The answer, then any links"), 400: text("No question, or one that is too long"), 429: text("Too many questions. Wait a minute, or read /site.md") },
    } },
    "/api/public/profile": get("getProfile", "Bio and contact links"),
    "/api/public/content": get("listContent", "Projects and photo albums", [kind, ...paging]),
    "/api/public/search": get("searchContent", "Projects and albums that match some words", [query("q", "Words to look for.", { type: "string", maxLength: 500 }, true), kind, ...paging]),
    "/api/public/content/{id}": get("getContent", "One project or album in full", [inPath("id", "An id from the list or search.")], "Unknown id"),
    "/api/public/albums": get("listAlbums", "Photo albums", paging),
    "/api/public/albums/{id}": get("getAlbum", "The photographs in one album", [inPath("id", "An id from the album list."), ...paging], "Unknown album"),
  },
};
