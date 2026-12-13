# Notion Interview Memory

A local-first, single-user web app for interview practice. It turns pages from a Notion database
into open-recall cards and multiple-choice questions, schedules reviews with spaced repetition,
and keeps all learning state in a SQLite file on your machine.

![Dashboard with sample data](public/home.png)

## Features

- **Notion sync** (read-only): import pages from one database, optionally filtered by topic.
- **AI generation**: open-recall card drafts and MCQs from each note. Drafts need your approval;
  MCQs are available immediately. An offline provider works without any API key.
- **Dashboard**: due cards, topics ranked weakest first, days to the interview, sprint average,
  and recent lapses.
- **Practice**: write an answer, reveal the expected answer and rubric, optionally ask for an AI
  critique, then grade yourself (Again, Hard, Good, Easy). Only your grade drives the schedule.
- **MCQ Practice**: drill one topic at your own pace.
- **Diagnostic**: 15 MCQs weighted toward cold or stale topics (or all of one topic, up to 15),
  ending in a weakness report.
- **Sprint**: a timed benchmark of 10 open-recall cards and 10 MCQs, weighted toward weak and
  shaky topics. Needs at least 10 of each.
- **Interview date**: set one and review intervals are capped so they land before it.
- **Library**: Notes, Drafts, study Roadmaps, a revision Checklist with key takeaways, and a
  merged review History.
- **UI**: light and dark themes (follows the OS until you choose), a collapsible sidebar, and a
  floating ring showing cards reviewed today. Designed for desktop.

## Setup

Requires [Bun](https://bun.sh).

```sh
bun install
bun run dev
```

Open <http://localhost:3000>.

To try it without Notion or AI credentials, seed the bundled roadmaps as notes, then generate
drafts from the **Roadmaps** screen with the default `offline` provider:

```sh
bun scripts/seed-roadmaps.ts
```

## Configuration

Use the **Settings** screen. Saved settings take priority over environment variables.

**Notion**

1. Create a Notion integration and copy its token.
2. Share your database with the integration.
3. Enter the token and database ID. Set the title property (default `Name`), the topic property
   (default `Technology`) and optional topic filters. Filtering expects a multi-select property.

**AI**

Providers: `offline`, `groq`, `openrouter`, `gemini`, `openai`, `openai-compatible` (any
`/chat/completions` endpoint). Network providers need an API key. Settings can also fetch the
model list, test the connection, add fallback providers (failover or round robin) and compress
input. Note content is sent to the network provider you choose.

**Environment variables**

| Variable | Purpose |
| --- | --- |
| `DATA_DIR` | SQLite directory. Default `./data` |
| `NOTION_TOKEN`, `NOTION_DATABASE_ID` | Notion credentials |
| `NOTION_TOPIC_PROPERTY`, `NOTION_TOPIC_FILTERS` | Topic property and comma-separated filters |
| `AI_PROVIDER`, `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL` | AI provider |
| `CHECKLIST_FILE` | Source file for the checklist import |

See [.env.example](.env.example). Copy only the lines you need: its values are placeholders.

Secrets saved in Settings are stored unencrypted in `data/app.sqlite`, and the app has no
authentication. Keep it on your own machine and do not commit `data/`.

## Using it

1. **Notes**: Sync Notion, tick notes and generate (or generate from all).
2. **Drafts**: approve the cards worth keeping.
3. **Practice**: review due cards.
4. **Diagnostic** and **Sprint**: find weak topics and measure progress.

Generating again for a note replaces that note's MCQs and adds new drafts without de-duplicating.
"Generate More MCQs" on the Drafts screen adds to the existing ones.

### Study roadmaps

```sh
bun scripts/seed-roadmaps.ts [path-to-markdown]   # default: docs/roadmaps.md
```

Each `# R<n> — Title` section becomes a local note tagged `Roadmap`. Re-running updates the notes
in place; Notion sync never removes them.

### Revision checklist

```sh
bun scripts/import-checklist.ts [path-to-markdown]
```

The file can also be set with `CHECKLIST_FILE`; the fallback path is defined in
[scripts/import-checklist.ts](scripts/import-checklist.ts). Re-importing keeps completion and
takeaways for unchanged items and archives removed ones.

## Project layout

```
src/app/          Page shell, styles, API routes (api/)
src/components/   Views; ui/ holds Button, Icons, TagFilter, Toast
src/hooks/        useAppState: client state and handlers
src/lib/          Database, scheduler, AI, Notion and dashboard logic
src/migrations/   Numbered SQLite migrations
scripts/          Roadmap seeding and checklist import
test/             bun test suite
```

Built with Next.js 16 (App Router), React 19, TypeScript and `bun:sqlite`.

## More documentation

- [spec.md](spec.md): product specification
- [openwiki/quickstart.md](openwiki/quickstart.md): architecture, data model, API and testing
- [AGENTS.md](AGENTS.md): instructions for AI agents and maintainers
