import { ANY_AGENT, CLAUDE_CONNECTOR, GROK_CONNECTOR, details, MCP_URL, mcpCommands, skillCommands } from './agentPages.mjs';

/** A fixed reply with one thing to copy. It never goes to the AI. */
export interface SetupReply { id: string; text: string; copy: string; link?: { label: string; href: string }; /** The question its tile sends. */ ask?: string }

export const tileReply = (id: string): SetupReply | undefined => details.find(tile => tile.id === id);

const named = (rows: { id: string; command: string }[], id: string) => rows.find(row => row.id === id)!.command;
const HOW = /^(?:(?:ok(?:ay)?|and|so|cool|great)\W+)*(?:how (?:do|can|would|should|to)\b(?: (?:i|you|we|one))?|can i|could i|what about|and|(?:help me )?(?:add|install|connect|use|set up|hook up)\b)/;
const DOES = /\b(?:add|install|connect|use|set up|setup|hook up|run|get|plug|what about)\b|^and\b/;
/** Only words that point at this site's own setup, so "how do I use Codex?" on its own is left to the chat. */
const SITE = /\b(?:mcp|skill|this|your|the) (?:server|site|website|skill|mcp)\b|\bmcp\b|\bask-isaac\b/;

/** "How do I add it to Codex?" has one right answer, so the site gives it exactly. */
export function setupAsked(question: string, before?: SetupReply): SetupReply | undefined {
  const text = question.toLowerCase().replace(/[^a-z\s'-]/g, ' ').replace(/\s+/g, ' ').trim();
  const tile = details.find(({ ask }) => ask === question.trim());
  if (tile) return tile;
  if (text.length > 120 || !HOW.test(text) || !DOES.test(text) || !before && !SITE.test(text) || /\b(?:isaac|he|they) (?:use|add|get|run)\b/.test(text)) return;
  const mcp = /\bmcp\b/.test(text) || before?.id.startsWith('mcp') && !/\bskill\b/.test(text);
  if (/\bclaude code\b/.test(text)) return { id: `${mcp ? 'mcp' : 'skill'}-claude-code`, text: 'Paste this in a terminal.', copy: named(mcp ? mcpCommands : skillCommands, 'claude-code') };
  if (/\bcodex\b/.test(text)) return { id: `${mcp ? 'mcp' : 'skill'}-codex`, text: 'Paste this in a terminal.', copy: named(mcp ? mcpCommands : skillCommands, 'codex') };
  if (/\bcursor\b|\bgrok build\b/.test(text)) return { id: 'mcp-grok', text: 'Grok Build opens a form with this filled in. You just approve it.', copy: MCP_URL, link: { label: 'Add to Grok Build', href: GROK_CONNECTOR } };
  if (/\bclaude\b/.test(text)) return { id: 'mcp-claude', text: 'Claude opens a form with this filled in. You just approve it.', copy: MCP_URL, link: { label: 'Add to Claude', href: CLAUDE_CONNECTOR } };
  if (/\b(?:gemini|chatgpt|vs code|copilot|windsurf|grok|another|other|any)\b/.test(text)) return mcp
    ? { id: 'mcp-any', text: 'Add this address wherever it keeps its MCP servers. It needs no sign-in.', copy: MCP_URL }
    : { id: 'skill-any', text: 'If it runs in a terminal, paste this and pick it from the list.', copy: ANY_AGENT };
}
