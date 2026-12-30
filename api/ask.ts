import { askSite } from "../server/ask-site.js";
import type { ApiRequest, ApiResponse } from "../server/http.js";

/** The site's chat as plain text, for terminals and other people's agents: GET /ask?q=… */
export default async function handler(request: ApiRequest, response: ApiResponse) {
  const get = request.method === "GET";
  const { status, text } = get
    ? await askSite(request, new URL(request.url ?? "/", "http://localhost").searchParams.get("q") ?? "")
    : { status: 405, text: "Use GET with ?q=your question." };
  response.statusCode = status;
  if (!get) response.setHeader("Allow", "GET");
  if (status === 429) response.setHeader("Retry-After", "60");
  response.setHeader("Content-Type", "text/plain; charset=utf-8");
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("X-Robots-Tag", "noindex, nofollow");
  response.end(`${text}\n`);
}
