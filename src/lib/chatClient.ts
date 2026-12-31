export const MAX_CHAT_USER_MESSAGES = 5;
/** The chat beside the page remembers further back, so a tangent can go somewhere. */
export const MAX_TEXTS = 8;
export const CHAT_LIMIT_MESSAGE = "Interactions with this AI assistant are limited to 5 messages.";

export type ChatRole = "user" | "assistant";

export interface ChatRequestMessage {
  role: ChatRole;
  content: string;
}

export interface ChatSource {
  id: string;
  title: string;
  source: string;
  url?: string;
  role?: string;
  metrics?: string[];
  score?: number;
}

export interface ChatPageContext {
  route: string;
  pageType: string;
  title: string;
  summary: string;
  headings: string[];
  facts: string[];
  visibleText: string;
  links: Array<{ label: string; href: string }>;
}

/** A link shown as a card, built from what the site already knows about it. */
export interface LinkPreview { url: string; title: string; site: string; image?: string; /** The visitor asked for this page, so it shows even if it already has. */ asked?: boolean }
export type Tapback = "heart" | "like" | "haha" | "wow";

export interface ChatApiResponse {
  message?: string;
  /** The name of a written answer the page already has (answerChoices.ts), which is shown instead. */
  answer?: string;
  /** The same reply as the texts it arrives in. */
  parts?: string[];
  /** The chat's reaction to what the visitor said. */
  reaction?: Tapback;
  previews?: LinkPreview[];
  error?: string;
  sources?: ChatSource[];
  confidence?: "high" | "medium" | "low";
  intent?: string;
  suggestedQuestions?: string[];
  requestId?: string;
  model?: string;
  mode?: "reasoning" | "fallback";
  verified?: boolean;
  latencyMs?: number;
  pageAware?: boolean;
  /** Whether to bring out the email form, or offer it. */
  contact?: "form" | "offer";
}

const GENERIC_CHAT_ERROR = "The AI assistant is temporarily unavailable. Please try again shortly.";

export const countUserMessages = (messages: ChatRequestMessage[]) =>
  messages.filter((message) => message.role === "user").length;

export const isChatLimitReached = (messages: ChatRequestMessage[]) =>
  countUserMessages(messages) >= MAX_CHAT_USER_MESSAGES;

const getAssistantSessionId = () => {
  const key = "isaac-assistant-session";
  const existing = window.sessionStorage.getItem(key);
  if (existing) return existing;
  const created = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  window.sessionStorage.setItem(key, created);
  return created;
};

export const askSiteAssistant = async (messages: ChatRequestMessage[], pageContext?: ChatPageContext, options: { brief?: boolean; about?: string; shown?: string[] } = {}) => {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, pageContext, sessionId: getAssistantSessionId(), ...options }),
  });

  const text = await response.text();
  let data: ChatApiResponse = {};

  try {
    data = text ? (JSON.parse(text) as ChatApiResponse) : {};
  } catch {
    throw new Error(GENERIC_CHAT_ERROR);
  }

  if (!response.ok) {
    throw new Error(data.error || GENERIC_CHAT_ERROR);
  }

  if (!data.message) {
    throw new Error(data.error || GENERIC_CHAT_ERROR);
  }

  return data;
};

export type AssistantFeedbackRating = "up" | "down";

export const sendAssistantFeedback = async (feedback: {
  requestId: string;
  rating: AssistantFeedbackRating;
  reason?: string;
  route: string;
  intent?: string;
  model?: string;
  latencyMs?: number;
  sourceIds: string[];
  question: string;
  answer: string;
}) => {
  const response = await fetch("/api/chat-feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...feedback, sessionId: getAssistantSessionId() }),
  });
  if (!response.ok) throw new Error("Feedback could not be recorded.");
};

export interface ContactNote { id: string; name: string; email: string; message: string; website: string; took: number }

/** Resolves only once the note has really been sent. */
export const sendContactNote = async (note: ContactNote) => {
  const response = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(note) });
  const result = await response.json().catch(() => ({})) as { sent?: boolean };
  if (!response.ok || result.sent !== true) throw new Error("The message could not be sent.");
};

/** Whether the site can send a note. Only a clear no counts, and it is asked again next time unless the answer was yes. */
let canSend = false;
export const notesCanSend = async () => {
  if (canSend) return true;
  try {
    const response = await fetch("/api/contact", { signal: AbortSignal.timeout(3000) });
    const { ready } = await response.json() as { ready?: boolean };
    canSend = ready === true;
    return ready !== false;
  } catch {
    return true;
  }
};
