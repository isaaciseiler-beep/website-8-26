import { sendJson, type ApiRequest, type ApiResponse } from "../server/http.js";
import { findPost, listPosts, SLUG } from "../server/substack.js";

/** sendJson marks everything no-store. A new post shows within minutes, and a slow Substack never holds up a visitor. */
const cached = (response: ApiResponse) => {
  const setHeader = response.setHeader.bind(response);
  response.setHeader = (name, value) => setHeader(name, name === "Cache-Control" ? "public, max-age=60, s-maxage=300, stale-while-revalidate=604800" : value);
  return response;
};

/** Isaac's Substack posts. No query: all of them, newest first. ?post=slug: one, with its words. */
export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    return sendJson(response, 405, { error: "Use GET." });
  }
  const slug = new URL(request.url ?? "/", "http://localhost").searchParams.get("post");
  if (slug !== null && !SLUG.test(slug)) return sendJson(response, 404, { error: "No such post." });
  try {
    if (slug === null) return sendJson(cached(response), 200, { posts: await listPosts() });
    const post = await findPost(slug);
    return post ? sendJson(cached(response), 200, { post }) : sendJson(response, 404, { error: "No such post." });
  } catch (error) {
    console.error("Substack failed", error instanceof Error ? error.message : "unknown");
    return sendJson(response, 502, { error: "Substack is unavailable." });
  }
}
