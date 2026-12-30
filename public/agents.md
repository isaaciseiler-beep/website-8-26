# Terminal

Chat with Isaac Seiler's site from Claude Code, Codex, or any agent, with a skill, an MCP server, or a read-only API.

## Claude Code

Adds one small skill.

```sh
npx skills add https://seiler.page -g -a claude-code
```

Without Node:

```sh
mkdir -p ~/.claude/skills/ask-isaac && curl -fsSL https://seiler.page/skills/ask-isaac/SKILL.md -o ~/.claude/skills/ask-isaac/SKILL.md
```

## Codex

The same skill, for Codex.

```sh
npx skills add https://seiler.page -g -a codex
```

Without Node:

```sh
mkdir -p ~/.agents/skills/ask-isaac && curl -fsSL https://seiler.page/skills/ask-isaac/SKILL.md -o ~/.agents/skills/ask-isaac/SKILL.md
```

## Other agents

Finds the agents on your computer.

```sh
npx skills add https://seiler.page
```

## MCP

Read-only. Other apps just need the address.

```sh
claude mcp add -s user -t http isaac https://seiler.page/mcp
```

Codex:

```sh
codex mcp add isaac --url https://seiler.page/mcp
```

## API

No key.

```sh
curl "https://seiler.page/ask?q=What+does+Isaac+do"
```

Projects and albums as JSON:

```sh
curl https://seiler.page/api/public/content
```

## Files

- [The whole site](https://seiler.page/site.md)
- [The skill](https://seiler.page/skills/ask-isaac/SKILL.md)
- [API description](https://seiler.page/openapi.json)

Every page also has its own Markdown version: add .md to its address, or ask for text/markdown.

## Interactive interfaces

MCP endpoint: https://seiler.page/mcp

Connect with Streamable HTTP at /mcp. Read the portfolio catalog before choosing exact project IDs and layouts. Create a view with up to three approved modules, then apply focused actions to its latest state. Compatible MCP Apps hosts can display the interactive view; other clients receive structured state and a website link.

Tools: read_site · ask_site · get_profile · search_content · get_project · list_albums · get_album · get_portfolio_catalog · create_portfolio_view · apply_portfolio_action

On supported browsers, the homepage exposes get_portfolio_catalog, get_portfolio_view, change_portfolio_view, and navigate_portfolio_history. Read the current revision before changing the view. Stale actions are rejected; manual edits cancel pending generation. These tools do not read unsubmitted input.

All displayed project facts come from published work. Models choose approved layouts and controls, never arbitrary HTML or invented outcomes. Photography remains in its dedicated gallery and map. The government benchmark is an August 2025 snapshot.

Views can be shared with a versioned URL fragment. Links include committed controls, not unfinished prompts or provider metadata. Public tools do not write content, send messages, or access private accounts.
