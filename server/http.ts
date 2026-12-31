import type { IncomingMessage, ServerResponse } from "node:http";

export type ApiRequest = IncomingMessage & {
  body?: unknown;
  method?: string;
};

export type ApiResponse = ServerResponse;

export const sendJson = (
  response: ApiResponse,
  status: number,
  payload: Record<string, unknown>,
) => {
  response.statusCode = status;
  response.setHeader("Content-Type", "application/json");
  response.setHeader("Cache-Control", "no-store");
  response.end(JSON.stringify(payload));
};

/** Only the site's own pages may use what costs money or sends mail. */
export const fromThisSite = (request: ApiRequest) => {
  const { origin, host } = request.headers;
  try { return Boolean(origin) && new URL(origin!).host === host; } catch { return false; }
};

/** Another website may not use a visitor's browser to call this one. Terminals send no origin, and are let through. */
export const fromAnotherSite = (request: ApiRequest) => Boolean(request.headers?.origin) && !fromThisSite(request);

/** The request itself was wrong. Its message is safe to log, because it never repeats what was sent. */
export class BadRequest extends Error {}
/** Far more than the longest conversation. */
const MOST_BYTES = 128_000;

/** JSON's own error quotes the text it choked on, which would put a visitor's words in the logs. */
const parse = (text: string) => { try { return JSON.parse(text || "{}"); } catch { throw new BadRequest("The request was not JSON"); } };

export const readJsonBody = async (request: ApiRequest) => {
  if (Number(request.headers?.["content-length"]) > MOST_BYTES) throw new BadRequest("The request was too large");
  // Vercel reads the body itself, and throws its own error when it isn't JSON.
  let body: unknown;
  try { ({ body } = request); } catch { throw new BadRequest("The request was not JSON"); }
  if (body && typeof body === "object") return body;
  if (typeof body === "string") return parse(body);

  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MOST_BYTES) throw new BadRequest("The request was too large");
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  return parse(Buffer.concat(chunks).toString("utf8"));
};
