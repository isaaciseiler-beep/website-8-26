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

export const readJsonBody = async (request: ApiRequest) => {
  if (request.body && typeof request.body === "object") return request.body;
  if (typeof request.body === "string") return JSON.parse(request.body || "{}");

  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
};
