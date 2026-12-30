# Terminal

Chat with Isaac Seiler's site from Claude, Codex, Gemini, Grok Build, or any agent, with a skill, an MCP server, or a read-only API.

## Claude Code

Installs the ask-isaac skill, then starts it.

```sh
npx -y skills add https://seiler.page -g -a claude-code -y && claude "/ask-isaac"
```

## Codex

Installs the ask-isaac skill, then starts it.

```sh
npx -y skills add https://seiler.page -g -a codex -y && codex '$ask-isaac'
```

## Grok Build

Installs the ask-isaac skill, then starts it.

```sh
npx -y skills add https://seiler.page -g -a grok -y && grok "Use the ask-isaac skill"
```

## Any other agent

```sh
npx skills add https://seiler.page
```

Or save https://seiler.page/skills/ask-isaac/SKILL.md where your agent keeps its skills.

## MCP

https://seiler.page/mcp is read-only, uses Streamable HTTP, and needs no sign-in.

Claude Code:

```sh
claude mcp add -s user -t http isaac https://seiler.page/mcp
```

Codex:

```sh
codex mcp add isaac --url https://seiler.page/mcp
```

- `read_site`: The whole site as Markdown
- `ask_site` (question): A short answer from the site’s chat
- `search_content` (query, type?, limit?, cursor?): Projects and albums that match
- `get_project` (id): One project in full
- `get_profile`: Bio and contact links
- `list_albums` (limit?, cursor?): Photo albums
- `get_album` (id, limit?, cursor?): The photographs in one album
- `get_portfolio_catalog`: What an interactive view can show
- `create_portfolio_view` (modules): An interactive view of the work
- `apply_portfolio_action` (view, action): A change to that view

## API

No key needed. Up to five questions a minute, 300 characters each.

```sh
curl "https://seiler.page/ask?q=What+does+Isaac+do"
```

- `/ask` (q): A short answer from the site’s chat
- `/api/public/profile`: Bio and contact links
- `/api/public/content` (type?, limit?, cursor?): Projects and photo albums
- `/api/public/search` (q, type?, limit?, cursor?): Projects and albums that match
- `/api/public/content/{id}`: One project or album in full
- `/api/public/albums` (limit?, cursor?): Photo albums
- `/api/public/albums/{id}` (limit?, cursor?): The photographs in one album

## Files

- [The whole site in one file](https://seiler.page/site.md)
- [The ask-isaac skill](https://seiler.page/skills/ask-isaac/SKILL.md)
- [The API, described for machines](https://seiler.page/openapi.json)
- [Where everything is](https://seiler.page/llms.txt)

Every page also has its own Markdown version: add .md to its address, or ask for text/markdown.

## Interactive interfaces

MCP endpoint: https://seiler.page/mcp

Connect with Streamable HTTP at /mcp. Read the portfolio catalog before choosing exact project IDs and layouts. Create a view with up to three approved modules, then apply focused actions to its latest state. Compatible MCP Apps hosts can display the interactive view; other clients receive structured state and a website link.

Tools: read_site · ask_site · get_profile · search_content · get_project · list_albums · get_album · get_portfolio_catalog · create_portfolio_view · apply_portfolio_action

On supported browsers, the homepage exposes get_portfolio_catalog, get_portfolio_view, change_portfolio_view, and navigate_portfolio_history. Read the current revision before changing the view. Stale actions are rejected; manual edits cancel pending generation. These tools do not read unsubmitted input.

All displayed project facts come from published work. Models choose approved layouts and controls, never arbitrary HTML or invented outcomes. Photography remains in its dedicated gallery and map. The government benchmark is an August 2025 snapshot.

Views can be shared with a versioned URL fragment. Links include committed controls, not unfinished prompts or provider metadata. Public tools do not write content, send messages, or access private accounts.
