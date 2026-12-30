# Terminal

Chat with Isaac Seiler's site from Claude Code, Codex, or any agent, with a skill, an MCP server, or a read-only API.

## Claude Code

Add the skill once, then ask.

```
mkdir -p ~/.claude/skills/ask-isaac && curl -fsSL https://seiler.page/skills/ask-isaac/SKILL.md -o ~/.claude/skills/ask-isaac/SKILL.md
/ask-isaac what did Isaac do in Taiwan?
```

## Codex

The same skill, in the folder Codex reads.

```
mkdir -p ~/.agents/skills/ask-isaac && curl -fsSL https://seiler.page/skills/ask-isaac/SKILL.md -o ~/.agents/skills/ask-isaac/SKILL.md
$ask-isaac what did Isaac do in Taiwan?
```

## Other agents

Finds the agents on your computer and adds the skill to the ones you pick.

```
npx skills add https://seiler.page
```

## MCP

Read-only, with no sign-in. In other apps, add the address on its own.

```
claude mcp add --scope user --transport http isaac https://seiler.page/mcp
codex mcp add isaac --url https://seiler.page/mcp
```

## API

Ask a question, or get the projects and albums as JSON. There’s no key.

```
curl "https://seiler.page/ask?q=What+did+Isaac+do+in+Taiwan"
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
