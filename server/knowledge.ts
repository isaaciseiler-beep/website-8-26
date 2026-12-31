import fs from "node:fs";
import path from "node:path";
import type { NormalizedPageContext } from "./assistant.js";
import { pageContextToText } from "./assistant.js";
import { publicKnowledge, type KnowledgeChunk } from "./public-knowledge.js";

export type { EvidenceMetadata, KnowledgeChunk } from "./public-knowledge.js";

export interface RetrievedChunk extends KnowledgeChunk {
  score: number;
  scoreBreakdown?: {
    lexical: number;
    page: number;
  };
}

interface RetrievalOptions {
  limit?: number;
  pageContext?: NormalizedPageContext | null;
}

const STOP_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "by", "can", "did", "do", "does", "for", "from", "has",
  "have", "how", "i", "in", "is", "it", "me", "my", "of", "on", "or", "that", "the", "this", "to", "was",
  "what", "when", "where", "which", "who", "why", "with", "would", "you",
]);

const CONCEPT_GROUPS = [
  ["current", "now", "today", "present"],
  ["hire", "hiring", "recruiter", "candidate", "role", "position", "fit", "strength"],
  ["marketing", "communications", "positioning", "messaging", "brand", "storytelling", "press", "media"],
  ["product", "feedback", "testing", "user", "customer", "ux", "launch", "go-to-market"],
  ["strategy", "judgment", "ambiguity", "decision", "planning", "advising"],
  ["ai", "artificial", "chatgpt", "openai", "genai", "technology", "llm"],
  ["government", "public", "policy", "congress", "state", "civic"],
  ["research", "analysis", "data", "methodology", "interview", "qualitative", "benchmark"],
  ["leadership", "led", "founded", "managed", "built", "facilitated", "directed"],
  ["execution", "shipped", "implemented", "delivered", "produced", "operations"],
  ["education", "educator", "teacher", "classroom", "curriculum", "learning", "workshop"],
  ["impact", "outcome", "result", "metric", "scale", "evidence", "proof", "demonstrate"],
  ["summary", "summarize", "overview", "recap", "takeaway", "page", "article", "project"],
  ["project", "projects", "work", "portfolio", "case", "cases", "study", "studies"],
];

const tokenize = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word));

const expandTerms = (terms: string[]) => {
  const expanded = new Set(terms);
  for (const group of CONCEPT_GROUPS) {
    if (group.some((term) => expanded.has(term))) group.forEach((term) => expanded.add(term));
  }
  return [...expanded];
};

const metadataText = (chunk: KnowledgeChunk) => {
  const metadata = chunk.metadata;
  if (!metadata) return "";
  return [
    metadata.role,
    ...(metadata.skills ?? []),
    ...(metadata.outcomes ?? []),
    ...(metadata.metrics ?? []),
    ...(metadata.tags ?? []),
    ...(metadata.limitations ?? []),
  ]
    .filter(Boolean)
    .join(" ");
};

const lexicalScores = (query: string, corpus: KnowledgeChunk[]) => {
  const queryTerms = expandTerms(tokenize(query));
  if (!queryTerms.length) return corpus.map(() => 0);

  const documents = corpus.map((chunk) => {
    const metadata = metadataText(chunk);
    const fields = [
      { tokens: tokenize(chunk.title), weight: 4 },
      { tokens: tokenize(metadata), weight: 2.4 },
      { tokens: tokenize(chunk.content), weight: 1 },
    ];
    return {
      fields,
      phraseText: `${chunk.title} ${metadata}`.toLowerCase(),
      terms: new Set(fields.flatMap((field) => field.tokens)),
    };
  });
  const documentFrequency = new Map(
    queryTerms.map((term) => [
      term,
      documents.reduce((count, document) => count + Number(document.terms.has(term)), 0),
    ]),
  );
  const phrase = query.toLowerCase().trim();

  return documents.map((document) => {
    const score = queryTerms.reduce((total, term) => {
      const frequency = documentFrequency.get(term) ?? 0;
      const inverseDocumentFrequency = Math.log(1 + (corpus.length + 1) / (frequency + 1));
      const fieldScore = document.fields.reduce((fieldTotal, field) => {
        const termFrequency = field.tokens.reduce((count, token) => count + Number(token === term), 0);
        return fieldTotal + (termFrequency ? (1 + Math.log(termFrequency)) * field.weight : 0);
      }, 0);
      return total + fieldScore * inverseDocumentFrequency;
    }, 0);
    const phraseBoost = phrase.length > 5 && document.phraseText.includes(phrase) ? 8 : 0;
    return score + phraseBoost;
  });
};

const KNOWLEDGE_DIR = "knowledge";
const ASSISTANT_GUIDANCE_FILE = "isaac-ai-agent-training.md";
const ASSISTANT_GUIDANCE_HEADINGS = new Set([
  "Canonical Public Identity", "Source and Freshness Rules", "Privacy and Safety Policy",
]);

const chunkMarkdown = (filePath: string, text: string): KnowledgeChunk[] => {
  const relativePath = path.relative(process.cwd(), filePath);
  const title = text.match(/^#\s+(.+)$/m)?.[1]?.trim() || path.basename(filePath).replace(/\.mdx?$/i, "");
  const sections = text.split(/\n(?=#{1,3}\s+)/g).map((section) => section.trim()).filter(Boolean);
  return (sections.length ? sections : [text]).map((section, index) => ({
    id: `${relativePath}:${index}`,
    title,
    source: relativePath,
    content: section.replace(/\s+/g, " ").trim(),
    metadata: { kind: "document", tags: [title, relativePath] },
  }));
};

const getKnowledgeDir = () => path.join(process.cwd(), KNOWLEDGE_DIR);

const readMarkdownKnowledge = () => {
  const knowledgeDir = getKnowledgeDir();
  if (!fs.existsSync(knowledgeDir)) return [];
  return fs.readdirSync(knowledgeDir)
    .filter((file) => /\.mdx?$/i.test(file) && !["readme.md", ASSISTANT_GUIDANCE_FILE].includes(file.toLowerCase()))
    .sort()
    .flatMap((file) => {
      const filePath = path.join(knowledgeDir, file);
      return chunkMarkdown(filePath, fs.readFileSync(filePath, "utf8"));
    });
};

const extractAssistantGuidance = (text: string) =>
  text.split(/\n(?=##\s+)/g).map((section) => section.trim()).filter((section) => {
    const heading = section.match(/^##\s+(.+)$/m)?.[1]?.trim();
    return heading ? ASSISTANT_GUIDANCE_HEADINGS.has(heading) : false;
  }).join("\n\n");

let cachedKnowledgeChunks: KnowledgeChunk[] | undefined;

export const getKnowledgeChunks = (): KnowledgeChunk[] => {
  cachedKnowledgeChunks ??= [
    ...publicKnowledge,
    ...readMarkdownKnowledge(),
  ];
  return cachedKnowledgeChunks;
};

export const getAssistantGuidance = () => {
  const filePath = path.join(getKnowledgeDir(), ASSISTANT_GUIDANCE_FILE);
  return fs.existsSync(filePath) ? extractAssistantGuidance(fs.readFileSync(filePath, "utf8")) : "";
};

export const createPageKnowledgeChunk = (page: NormalizedPageContext): KnowledgeChunk => ({
  id: "current-page",
  title: page.title || "Current page",
  source: `Current ${page.pageType || "page"}`,
  content: pageContextToText(page),
  url: page.route || undefined,
  metadata: {
    kind: "page",
    tags: [page.pageType, ...page.headings, "current page"].filter(Boolean),
  },
});

export const retrieveKnowledge = (query: string, limit = 5): RetrievedChunk[] => {
  const chunks = getKnowledgeChunks();
  const scores = lexicalScores(query, chunks);
  return chunks
    .map((chunk, index) => ({ ...chunk, score: scores[index] }))
    .filter((chunk) => chunk.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
};

export const retrieveEvidence = async (
  query: string,
  options: RetrievalOptions = {},
): Promise<RetrievedChunk[]> => {
  const limit = options.limit ?? 6;
  const pageChunk = options.pageContext ? createPageKnowledgeChunk(options.pageContext) : null;
  const chunks = [...getKnowledgeChunks(), ...(pageChunk ? [pageChunk] : [])];
  const lexical = lexicalScores(query, chunks);
  const lexicalMax = Math.max(...lexical, 1);
  return chunks
    .map((chunk, index) => {
      const lexicalNormalized = lexical[index] / lexicalMax;
      const pageScore = chunk.id === "current-page" ? 1 : 0;
      const score = lexicalNormalized * 0.82 + pageScore * 0.18;
      return {
        ...chunk,
        score,
        scoreBreakdown: { lexical: lexicalNormalized, page: pageScore },
      };
    })
    .filter((chunk) => chunk.score > 0.02 || chunk.id === "current-page")
    .sort((left, right) => right.score - left.score)
    .slice(0, limit);
};
