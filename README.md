# Isaac Seiler Portfolio

The code behind [seiler.page](https://seiler.page).

![Isaac Seiler portfolio preview](public/share-isaac-seiler.jpg)

## Run it

```bash
npm ci
npm run dev
```

It runs without keys. To add any, copy `.env.example` to `.env.local` and read the notes in it. Keys belong on the server, never in `VITE_` variables, and the live ones are kept in Vercel.

## Commands

```bash
npm run build     # Build the site, its plain HTML pages and the files search and AI tools read
npm run check     # Lint, types, tests, build and browser tests
npm run test      # Tests only
npm run test:e2e  # Browser tests against the built site
ASSISTANT_EVAL_URL=https://your-domain/api/chat npm run eval:assistant   # Ask the live chat 63 questions and score it
```

## What's where

- `src/`: the site, in React and TypeScript. `src/mcp` is the small app shown inside AI tools.
- `api/` and `server/`: the chat, notes to Isaac, Writing, records, visits and the MCP server. Vercel's free plan allows 12 files in `api/`.
- `scripts/`: the build steps and checks.
- `public/`: pictures and files served as they are. The build writes the `.md`, sitemap and feed files.
- `knowledge/`: extra notes the chat reads.
- `supabase/`: the tables for the Fulbright map and chat feedback.

`AGENTS.md` has the design decisions and how each part works. Read it before changing anything.
