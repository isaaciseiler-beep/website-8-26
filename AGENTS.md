# Working on this portfolio

## Product direction

**The homepage Ask box is text only.** It replaced the generated-UI Explore window, which was too much. `src/components/AskBox.tsx` sends one question to `api/chat.ts` (server-side `MISTRAL_API_KEY`; `MISTRAL_CHAT_MODEL` defaults to `mistral-small-2603`, with reasoning off for speed) and shows a short answer with at most one link. It sends `brief: true`, so `server/brief.ts` keeps every answer within 200 characters, answers greetings, and supplies published answers when the model is unavailable. The box itself never moves. While it thinks, the card's own grey eases darker and back: no glow, no color, no spinner. A click shows no outline, and keyboard focus draws a line under the text. Do not add cards, tabs, dropdowns, or panels to it. The Explore code (`HomeExplore`, `api/compose.ts`, `api/intent.ts`) is no longer mounted on any page; the guidance about it below applies only if the owner brings it back.

The homepage is one continuous surface, solid black in dark mode, with no panels, cards or section backgrounds: space alone separates the parts. On the right scroll three projects (`HOME_PROJECTS`) with a link to all of them at `/work`, a short first-person bio in the words of the About section, a whole freestanding globe (`<PhotoGlobe whole />`) with a link to all albums, and a stack of records (`<Crate inline />`). The Ask box stays centered in the left pane beside all of it, under a line that names what is beside it (project and year, Photos, or the record in front). Its prompt follows the project, and `about` tells `api/chat.ts` which published project is on screen. Answers open beneath it without moving it, and it leaves as a short résumé is uncovered at the end. On phones the box is a small pill at the foot of the screen that widens when used, with answers above it. The page shows no visible name and no suggested questions; the name stays in the title and in a visually hidden heading. Nothing on the site makes a sound. Do not add decorative cursors or dotted backgrounds. `src/pages/home/homeContent.ts` picks the projects and jobs; the résumé (experience, education, honors) follows the owner’s LinkedIn plus the state AI index and WashU research roles, and the bio states only what LinkedIn, the site, or a company’s own public pages show.

Dark is the default appearance for every first visit. Only a choice made with the switch is stored, under `appearance`; the script in `index.html` and `ThemeProvider` must read it the same way.

Search lives in the sidebar. Typing replaces the menu with results in the same panel, and Escape clears the search before it closes the panel. There is no separate search panel or header search icon.

Keep the homepage quiet: the original header and sidebar, one plain Ask box (`AskBox`) that returns a short written answer. The photo strip is not on the homepage; the owner removed it. Elsewhere it is a level ribbon of stacked photographs inside a centered card up to 800px wide (modeled on devouringdetails.com Mantras) using the hand-picked `featuredPhotos`. Each photo shows only its leading edge. On hover, focus, click, or tap, that slice glides into a centered preview at the same height as the strip. The photographs on either side slide horizontally. Previews share one width and center-crop wide photographs. The location and View album link sit below the card, aligned with its edges. Hovering another visible slice opens it after a short dwell once the rail has mostly settled. The current preview stays open under the pointer and gives visitors time to move from its original slice to the center. Touch users can swipe the ribbon sideways with momentum. The strip drifts slowly and continuously, holds still on hover, and resumes after the pointer leaves. Thin dividers separate the slim slices and fade while a photo is open. It keeps the browsed position when a preview closes, pauses offscreen, and stays still under reduced motion. Strip images are local resized copies in `public/photo-strip` (420px strip, 1400px lifted); never load the R2 originals there. Results stay inside one expanding AI window and use normal page scrolling. The photo globe (`PhotoGlobeFooter`) stands alone on the homepage and sits below the album grid on `/photos`. The Photos location ticker stays available until the globe's controls come into view. `/photos/map` redirects to `/photos#photo-globe`. Globe photos are clear circles from `public/photo-strip` with no lens or gloss. Each stays centered on its real coordinates however the globe turns, and never eases apart. Photos with close neighbors are drawn smaller, and choosing a selected one again moves to the next in its stack. They fade before the rim, show a small name on hover or focus, and use the large title once selected.

Interactive views are the main experience. Articles and external links belong in collapsed Sources or an explicitly requested reading view. Avoid automatic project lists, introductory marketing copy, repeated headings, repeated scores, nested cards, unnecessary controls, or persistent labels over photographs.

## Design

For UI work, follow GUI.md and the supplied graphical-ui, graphical-convert, and graphical-audit guides in docs/design/untitled-theme/skills/. The theme snapshot is preserved in docs/design/untitled-theme/GUI.md. Use its named tokens, the site's Satoshi font, and the user-approved Lucide outline icons.

Theme tokens are scoped to `.home-genui` in `src/components/canvas/ai-theme.css`; composition styles live in `home-explore.css`. Prefer spacing and typography over additional filled containers. Keep real keyboard focus visible, reduced-motion support, native labels, and accessible names on icon buttons. Keep the assistant focused on Isaac’s background, professional experience, project responsibilities, process, and published outcomes. Classroom utilities are excluded from live schemas, routing, suggestions, and provider output. Taiwan teaching requests open the actual project story.

Photography is excluded from live AI routing, schemas, suggestions, and local results. Keep the `/photos` gallery and photo globe functional. The gallery uses two columns in narrow panes and three when its available width is at least 960px. The sidebar links to Photos; the separate Photo Map page is retired. Album links use `/photos?album=…`; legacy `/?album=…` links redirect there. Photo requests in Explore should not trigger a model call or display a photography notice. Never add album data back to provider prompts.

## Visitor entry points

Homepage suggestions must make sense before a visitor knows the projects. Introduce a subject (AI in government, teaching in Taiwan, career, public service) before specific comparisons or technical controls. Keep the input purpose explicit and examples short. The sidebar’s Work link opens `/work`, a plain list from the owner's sketch: title on the left, a square image, then the year, newest first. On hover or keyboard focus the square stretches right to show more of the image, keeping the same `--site-corner-radius` as the homepage photo strip, and an arrow replaces the year in the same spot, on the list's right edge. Touch devices keep the square and year. Hide the page heading and category tags. Use existing content and known years; do not invent dates or reading times. One spring value, `--open`, drives the photo, year, and arrow through transforms and opacity only, so the image and title never move or scale. Row images are small local crops in `public/work-list` (2.1:1, subject in the left square).

## Implementation map

- `src/components/PhotoStrip.tsx` and `photo-strip.css` own the photo strip, including its card sizing and motion. The strip and preview share a front-facing plane. Slices are a fixed 46px and use the sharp `-c.webp` crops; the small `-s.jpg` files look grainy there. `src/lib/photoStripMotion.ts` lays the photos edge to edge: each left edge is the sum of the widths before it, and one spring moves the strip and every opening. Every position is drawn in the same frame, and each photo runs under the next. Do not add CSS transitions or clip-paths to the slides; separate animations fall out of step and flash gaps.
- `src/pages/HomePage.tsx`, `src/pages/home/`: homepage content picks and layout.
- `src/components/SidebarSearch.tsx`: search inside the sidebar.
- `src/pages/PhotosPage.tsx`, `src/lib/photoAlbums.ts`, `src/lib/photoMap.ts`: `/photos` albums and globe footer, North America filtering, and map placement.
- `src/pages/WorkPage.tsx`, `src/pages/work-page.css`: Work list.
- `src/pages/home/home.css`: one 24px edge, two text sizes (`--home-large`, `--home-small`), and one distance between parts (`--home-space`). Keep it to those.
- `src/lib/pictureFlight.ts`: a project picture grows into its page and shrinks back. Frames that share a picture carry the same `data-picture` project id; `PageTransitions` does the rest. It steps aside under reduced motion, or when either frame is off screen.
- The whole globe turns slowly by itself and rests while someone points at it, uses it, or has picked a place. It is lit from the upper left with a thin line of air at the edge, and each photo stands on a short stem whose foot is the exact place. It draws NASA imagery in summer color (`NativeSatelliteGlobe color`), never Mapbox: Mapbox requires its logo on the map itself, and the owner wants credits only in the page footer, collapsed behind “Globe credits” (`.home-credits`). `/photos` still uses the monochrome Mapbox globe.
- `src/components/Crate.tsx`, `crate.css`, `src/lib/crateMotion.ts`, `src/pages/MusicPage.tsx`: a silent stack of record sleeves from `musicAlbums.ts`, on the homepage and at `/photos/music`. The stack is an endless loop that never moves by itself: only scrolling, dragging, swiping or the arrow keys move it. The front sleeve falls toward you to show the next; the front one links to Spotify. With `inline`, up-and-down scrolling and swiping belong to the page. Every length follows the sleeve width. The earlier portable radio is kept on the branch `claude/project-thread-ktinym` (PR 6).
- `src/lib/layouts.ts`: the 16 live portfolio layout IDs, names, prompts, and kinds.
- `src/lib/genui.ts`: bounded schema, local composition, layout selection, reference validation.
- `src/lib/portfolioConnections.ts`, `ConnectionsExplorer.tsx`: reviewed cross-project threads; one shared contribution/process/outcomes lens, published supporting passages, portable `connectionId` control.
- `server/jev-composition-advice.ts`: optional closed-set Jev hints for Mistral, with a 750ms deadline and fail-open behavior.
- `src/lib/canvas.ts`: public project/album records, request revisions, content version, routing.
- `src/components/canvas/HomeExplore.tsx`: composer, request cancellation, history, streamed results.
- `ExplorationCanvas.tsx`, `BenchmarkExplorer.tsx`, `LayoutViews.tsx`: interactive views.
- `api/intent.ts`: local preview and control routing; direct Mistral composition when configured, with Typesafe/Jev as the optional routing fallback.
- `api/compose.ts`: Mistral returns a validated composition, never executable UI code.
- `api/public-content.ts`, `api/mcp.ts`: public read-only representations and tools.

Models may choose known IDs and controls. They must not invent facts, scores, photo metadata, routes, or arbitrary HTML. Preserve current controls on follow-up requests. Manual edits cancel pending responses; stale revisions and mismatched content versions must never overwrite them. The government benchmark is an August 2025 snapshot, not current government activity. Never offer lesson planners, feedback generators, language practice, or other general-purpose teaching tools.

## Providers and secrets

The homepage uses server-side `TYPESAFE_API_KEY` and `MISTRAL_API_KEY`; optional `JEV_MODEL` and `MISTRAL_MODEL` select models. Current Mistral default: `mistral-large-4`. No OpenAI model is used anywhere on the site.

The owner keeps provider keys in Vercel. OpenAI and Typesafe keys were explicitly removed from local `.env.local`; do not restore them without instruction. Never display secret values, put them in VITE-prefixed variables, commit them, or infer live service health from mere key presence. `/api/compose` GET reports configuration only.

Typing only edits the draft. Enter, the submit button, or a suggestion commits a request. Local matching supplies an immediate preview; configured Mistral interprets and composes directly. Jev can supply optional, time-bounded advice on known evidence, experience kinds, and cross-project connections; Mistral may disagree and continues when that advice is unavailable. Jev provides optional routing when Mistral is not configured. Greetings and unmatched requests offer starting points instead of inheriting a project. Keep the composer vertically anchored while results expand below it, preserve committed results while editing, and provide Back when opening a project from the work explorer. Local controls update without a model. Process-local caches and quotas are bounded development safeguards, not distributed spending limits. Local authored UI, mocked provider checks, live provider behavior, and deployed behavior are separate verification claims.

## Working and verifying

Use the Desktop checkout; inspect existing edits before changing files. Preserve unrelated work. Local preview: `npm run dev -- --host 127.0.0.1 --port 8080`. Reuse an existing server where possible. `/?layouts` is a development-only review selector for the 16 live portfolio presets.

Run focused tests:

```sh
npx vitest run src/test/canvas.test.ts src/test/genui.test.ts src/test/ExplorationCanvas.test.tsx src/test/HomeExplore.test.tsx src/test/composeApi.test.ts
npm run build
```

Check the idle homepage, an active comparison, Taiwan project exploration, photo navigation, and narrow layouts in a real browser. Confirm no horizontal overflow or controls escaping the AI window. Check both light and dark modes and restore the user's appearance afterward. A preset rendering successfully does not establish that natural-language routing selected it correctly.

The build generates public/feed.xml, public/sitemap.xml, and public/image-sitemap.xml; review generated changes separately. Publish or push only when the owner requests it. Keep the local preview available for review.

The AI window has a faint inset shadow that fades on hover/focus and remains during exploration. Use the panel well/shadow theme tokens; the input itself stays flat within that shared surface. No exterior halo, lift, pulsing light, or focus outline. Animate opacity only and honor reduced motion; pause suggestions when offscreen or the tab is hidden. Suggestion text shares a fixed measured footprint and crossfades without blank frames; pause cycling while its button is hovered or focused.

Album interiors use continuous alternating landscape/square pairs with the existing 3px seams and site corners. Shuffle album order and each album’s photos once per document load; preserve that order through filtering, opening, closing, and lightbox navigation. Reveal only the known location at the bottom left on hover/focus; never derive scene titles from filenames.

Header IIS/menu use white `mix-blend-mode: difference` layers portaled to document.body. This provides per-pixel inversion over photos, outside route transforms. Do not restore canvas luminance sampling or synchronized whole-header color switching.

Explore autocomplete uses curated portfolio questions in `src/lib/experiencePrompts.ts`, matched locally with prefixes, aliases, and bounded typo tolerance. Keep suggestions about Isaac’s actual experience. Arrow keys select, Enter commits, Escape/Tab dismiss; never replace a draft on highlight or call providers while typing. Preserve IME input and the freeform submit path. `ExperienceAutocomplete.tsx` owns a native multiline textbox with listbox suggestions. Keep its valid textbox semantics; do not assign a combobox role to a textarea. The same editable element stays mounted through focus, results, and help. A hidden copy measures wrapping for a bounded height animation, including width and font changes. Escape restores native vertical caret movement; Alt+Down reopens suggestions.

AI result height follows a measured inner container, including project rollouts and view changes. Keep exiting content inert and hidden from assistive technology. Expansion and retraction move the shell width, surface edges, and measured result height on one continuous curve. Autocomplete transfers its space directly into results, without folding first. Keep outgoing content laid out at its measured width until it exits. Preserve component state during resizing; do not scale text with layout transforms.

The resting Explore bar must be flat, with zero shadow/glow opacity. Before results, hover/focus depth is clipped to the compact input surface, never the surrounding padded window. Suggestions sit clearly below the input. Expanded results retain faint whole-panel inset depth.

Autocomplete expands in normal flow inside the composer form, sharing its surface and frame; never render it as a floating shadowed card. Hover uses a simple opacity fade with no sweep or colored glow. Honor reduced motion and preserve a flat resting state.

All portfolio interface corners now use `--site-corner-radius` (7px), including the AI panel and controls. Text uses a shared neutral dark gray in light mode and white in dark mode; solid control ink is black/white, never olive. Keep photo-overlay captions white. About and meeting scheduling are absent. Only Light and Dark are offered, and stored Skull preferences migrate to the previous normal theme. The recess uses one faint shadow layer with a simple fade and no resting shadow.

Never soften the globe's rim with a masked `backdrop-filter`: inside a rounded, clipped parent Chrome blurs the whole map. The rim uses a mask on the canvas.

Search and AI tools read plain HTML: `scripts/generate-project-preview-pages.mjs` writes each page's real content into `#root` as `<div data-static-page>`, hidden by the first script in `index.html` and replaced by React. Keep it to what the visible page says: no keyword lists and no claims that aren't on the page. Facts live once, in `src/lib/siteIdentity.mjs` (bio, summary, `personNode`, `llmsText`) and `homeContent.ts` (roles, education, honors). Update `PROFILE_UPDATED` by hand when they change, and run `node scripts/verify-seo.mjs` after a build.
