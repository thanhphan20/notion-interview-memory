---
title: Notion Interview Memory Application Specification
version: 1.4
date_created: 2026-06-24
last_updated: 2026-12-13
owner: Local project owner
tags: [architecture, design, app, notion, spaced-repetition, interview-practice]
---

# Introduction

This specification defines the requirements, constraints, interfaces, data contracts, and validation criteria for the Notion Interview Memory application. The application is a private local web app that converts selected Notion knowledge notes into interview-style open-recall practice cards, schedules reviews with a spaced-repetition algorithm, and optionally uses AI providers for draft generation and answer critique.

## 1. Purpose & Scope

The purpose of this specification is to give humans and AI agents a complete, unambiguous source of truth for maintaining and extending the Notion Interview Memory application.

The scope includes:

- Local web app behavior.
- Notion database synchronization.
- AI-assisted card generation.
- AI-assisted answer critique.
- Draft approval workflow.
- SQLite persistence.
- Interview practice and review scheduling.
- API contracts used by the browser UI.
- Testing and validation expectations.

The scope excludes:

- Hosted multi-user SaaS behavior.
- Account management.
- Billing.
- Cloud deployment.
- Multi-device synchronization.
- Writing review state back to Notion.

Intended audience:

- AI coding agents.
- Human maintainers.
- Test automation agents.
- Documentation agents.

Assumptions:

- The app is single-user and private.
- The app runs on the user's local machine.
- Notion is the source of raw learning notes.
- SQLite is the source of learning state, review state, and scheduling state.

## 2. Definitions

| Term | Definition |
| --- | --- |
| AI | Artificial Intelligence. In this app, an external or offline provider that generates card drafts or critiques answers. |
| AI Provider | A module that implements the provider-neutral generation and critique contract. |
| Card | An approved open-recall study item used in interview practice. |
| Draft | An AI-generated candidate card that has not yet been approved or rejected. |
| FSRS | Free Spaced Repetition Scheduler. In this app, the scheduling behavior is FSRS-style and tracks stability, difficulty, reps, lapses, due date, and rating history. |
| Notion Database | The user's source database containing interview, system design, programming, language, and design pattern notes. |
| Note | A local SQLite record synced from one Notion page. |
| Open Recall | A review format where the user answers in their own words before seeing the expected answer. |
| Review | A completed practice attempt with user answer, rating, optional AI feedback, elapsed time, and timestamp. |
| Self-grade | The user's final review rating: `again`, `hard`, `good`, or `easy`. |
| SQLite | Local embedded relational database used for durable state. |
| MCQ | Multiple Choice Question. Auto-approved AI-generated questions with 4 options and one correct answer. No draft queue — MCQs enter practice immediately. |
| MCQ Question | A stored multiple-choice question with options, correct index, explanation, and tags. |
| MCQ Review | A completed MCQ practice attempt recording the user's selected index, correctness, and timestamp. |
| Migration | A numbered SQL migration file in `src/migrations/` applied in order via `_migrations` tracking table. |
| Tag Filter | A control that filters visible items by tag, applied client-side (practice, drafts, notes, history). |

## 3. Requirements, Constraints & Guidelines

- **REQ-001**: The app shall run as a local localhost web application.
- **REQ-002**: The app shall sync pages from exactly one configured Notion database for v1.
- **REQ-003**: The app shall support selected topic filtering during Notion sync.
- **REQ-004**: The app shall persist synced notes locally in SQLite.
- **REQ-005**: The app shall generate open-recall card drafts from synced notes.
- **REQ-006**: The app shall keep generated drafts out of review until approved.
- **REQ-007**: The app shall allow users to approve draft cards.
- **REQ-008**: The app shall allow users to reject draft cards.
- **REQ-009**: The app shall create a schedule when a draft is approved.
- **REQ-010**: The app shall show due cards in interview practice mode.
- **REQ-011**: The app shall allow users to type an answer before grading.
- **REQ-012**: The app shall optionally request AI critique for a user answer.
- **REQ-013**: The app shall store AI critique with the review when provided.
- **REQ-014**: The app shall use the user's final self-grade as the only scheduling input.
- **REQ-015**: The app shall support ratings `again`, `hard`, `good`, and `easy`.
- **REQ-016**: The app shall update the schedule after every completed review.
- **REQ-017**: The app shall expose a review history.
- **REQ-018**: The app shall provide an offline deterministic AI provider for local testing.
- **REQ-019**: The app shall provide an OpenAI-compatible provider mode for real AI generation and critique.
- **REQ-020**: The app shall keep raw Notion content and review state separate.
- **REQ-021**: The app shall generate MCQs alongside open-recall card drafts from synced notes.
- **REQ-022**: The app shall auto-approve generated MCQs — no draft queue, available immediately for practice.
- **REQ-023**: The app shall track MCQ review history (selected index, correct/incorrect, timestamp) in `mcq_reviews`.
- **REQ-024**: The app shall merge MCQ reviews and open-recall card reviews into a unified history view with type badges.
- **REQ-025**: MCQ options are shown in stored order. Topic MCQ practice shuffles question order.
- **REQ-026**: MCQ sessions shall show a segmented progress bar with current, correct, incorrect and upcoming states, and advance after each answer.
- **REQ-027**: The app shall support tag filtering across all views: Practice (open recall + MCQs), Drafts, and History.
- **REQ-028**: The app shall use a numbered SQL migration system (`src/migrations/`) with a `_migrations` tracking table.
- **REQ-029**: The app shall import the four-part revision checklist from an external Markdown file into a local SQLite snapshot without copying that personal source into tracked app files.
- **REQ-030**: The app shall persist checklist completion and user-written takeaways independently from authored source status marks.
- **REQ-031**: Checklist data shall load through dedicated API routes and shall not be added to the general `/api/state` response.
- **REQ-032**: Re-importing the revision checklist shall preserve state for matching items and soft-archive removed items without deleting their takeaways.

- **SEC-001**: The app shall not commit real Notion tokens, AI API keys, or SQLite data files.
- **SEC-002**: Secrets shall be stored only in local settings, local environment variables, or local ignored files.
- **SEC-003**: The app shall not expose network listeners other than the local HTTP server.
- **SEC-004**: The app shall not send note content to an AI provider unless the user selects or configures an AI provider that performs network requests.

- **CON-001**: The app shall use TypeScript and ESM module system supported by Bun and Next.js.
- **CON-002**: The app shall run on Bun `>=1.1.0`.
- **CON-003**: The app shall minimize mandatory external npm dependencies for v1. ESLint and config packages are excluded from this constraint.
- **CON-004**: The app shall use `bun:sqlite` for local persistence.
- **CON-005**: The browser UI shall be implemented as a Next.js frontend running on the Bun runtime.
- **CON-006**: Tests shall run through `bun test`.
- **CON-007**: Tests shall run using Bun's built-in test runner.

- **GUD-001**: Prefer small modules with single responsibilities.
- **GUD-002**: Keep business logic testable without the HTTP server.
- **GUD-003**: Keep API dispatch testable without browser automation.
- **GUD-004**: Preserve user control over scheduling decisions.
- **GUD-005**: Use explicit JSON contracts for AI provider input and output.

- **PAT-001**: Put pure scheduling behavior in `src/lib/scheduler.ts`.
- **PAT-002**: Put AI parsing and provider creation in `src/lib/ai.ts`.
- **PAT-003**: Put Notion mapping and sync logic in `src/lib/notion.ts`.
- **PAT-004**: Put SQLite schema and persistence methods in `src/lib/database.ts`.
- **PAT-005**: Put Next.js API route handlers in `src/app/api/`.
- **PAT-006**: Put Next.js pages and page-level React components in `src/app/`.
- **PAT-007**: Keep application entry and runtime setup controlled by Next.js configuration.
- **PAT-008**: Put reusable UI components in `src/components/ui/`.
- **PAT-009**: Put view-level components in `src/components/` (OpenRecallView, MCQPracticeView, DraftsView, etc.).
- **PAT-011**: Put shared state and event handlers in a custom hook at `src/hooks/useAppState.ts`.
- **PAT-012**: Put typed API fetch wrappers in `src/lib/api-client.ts`.
- **PAT-013**: Route tests shall isolate the database to a temp directory via `DATA_DIR` — never write to the real `data/app.sqlite`.

## 4. Interfaces & Data Contracts

### 4.1 Runtime Commands

| Command | Purpose |
| --- | --- |
| `bun run dev` | Start Next.js local development server at `http://localhost:3000` or configured `PORT`. |
| `bun run build` | Create production build. |
| `bun run start` | Start production server. |
| `bun run lint` | Run ESLint. |
| `bun test` | Run all automated tests using Bun's native test runner. |

### 4.2 Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | Local HTTP port. Default: `3000`. |
| `DATA_DIR` | No | Directory for SQLite data. Default: `./data`. |
| `NOTION_TOKEN` | For Notion sync if not configured in UI | Notion integration token. |
| `NOTION_DATABASE_ID` | For Notion sync if not configured in UI | Source database ID. |
| `NOTION_TOPIC_PROPERTY` | No | Topic property used for filtering. Default: `Technology`. |
| `NOTION_TOPIC_FILTERS` | No | Comma-separated topic filters. |
| `AI_PROVIDER` | No | `offline` (default), `groq`, `openrouter`, `gemini`, `openai` or `openai-compatible`. |
| `AI_API_KEY` | For network AI provider | API key for network providers. |
| `AI_BASE_URL` | No | Chat completions base URL. |
| `AI_MODEL` | No | Model name. Each provider has a default. |
| `CHECKLIST_FILE` | No | Source file for the checklist import. |

Settings saved in the UI take priority over these variables.

### 4.3 AI Provider Contract

```js
{
  async generateCards(note) {
    return CardDraft[];
  },
  async generateMCQs(note) {
    return MCQ[];
  },
  async critiqueAnswer({ card, answer }) {
    return AnswerCritique;
  }
}
```

### 4.4 Note Contract

```json
{
  "id": 1,
  "notionPageId": "page-id",
  "title": "Load Balancing",
  "content": "Layer 4 vs Layer 7...",
  "sourceUrl": "https://notion.so/page-id",
  "tags": ["System Design"],
  "notionLastEditedTime": "2026-06-24T08:00:00.000Z",
  "syncedAt": "2026-06-24T08:05:00.000Z"
}
```

### 4.5 Card Draft Contract

```json
{
  "id": 1,
  "noteId": 1,
  "question": "Explain load balancing as you would in an interview.",
  "expectedAnswer": "Load balancing distributes traffic across healthy backends.",
  "rubric": ["Defines load balancing", "Mentions health checks", "Explains tradeoffs"],
  "tags": ["System Design"],
  "status": "draft",
  "createdAt": "2026-06-24T08:10:00.000Z"
}
```

### 4.6 Card Contract

```json
{
  "id": 1,
  "noteId": 1,
  "sourceDraftId": 1,
  "question": "Explain load balancing as you would in an interview.",
  "expectedAnswer": "Load balancing distributes traffic across healthy backends.",
  "rubric": ["Defines load balancing", "Mentions health checks", "Explains tradeoffs"],
  "tags": ["System Design"],
  "createdAt": "2026-06-24T08:12:00.000Z"
}
```

### 4.7 Schedule Contract

```json
{
  "cardId": 1,
  "dueAt": "2026-06-25T08:12:00.000Z",
  "stability": 1,
  "difficulty": 4.85,
  "elapsedDays": 0,
  "scheduledDays": 1,
  "reps": 1,
  "lapses": 0,
  "state": "review",
  "lastReviewedAt": "2026-06-24T08:12:00.000Z"
}
```

### 4.8 MCQ Contract

```json
{
  "question": "What is the primary function of a load balancer?",
  "options": [
    "Distribute traffic across healthy backends",
    "Encrypt network packets",
    "Compress database queries",
    "Cache static assets"
  ],
  "correctIndex": 0,
  "explanation": "A load balancer distributes incoming traffic across healthy backend servers.",
  "tags": ["System Design"]
}
```

### 4.9 MCQQuestion Contract

```json
{
  "id": 1,
  "noteId": 1,
  "question": "What is the primary function of a load balancer?",
  "options": ["Distribute traffic...", "Encrypt...", "Compress...", "Cache..."],
  "correctIndex": 0,
  "explanation": "A load balancer distributes...",
  "tags": ["System Design"],
  "createdAt": "2026-06-27T08:10:00.000Z"
}
```

### 4.10 MCQReview Contract

```json
{
  "id": 1,
  "mcqId": 1,
  "question": "What is the primary function of a load balancer?",
  "options": ["Distribute traffic...", "Encrypt...", "Compress...", "Cache..."],
  "correctIndex": 0,
  "selectedIndex": 0,
  "correct": true,
  "reviewedAt": "2026-06-27T08:20:00.000Z",
  "tags": ["System Design"]
}
```

### 4.11 Migration System

Each migration is a file in `src/migrations/` exporting `{ id, description, sql }`, registered in `src/lib/migrate.ts`.
Migrations are applied in order by `src/lib/migrate.ts` via a `_migrations` tracking table.
New migrations should be sequenced after the highest existing migration ID.

### 4.12 Review Contract

```json
{
  "id": 1,
  "cardId": 1,
  "userAnswer": "It distributes requests across servers and checks health.",
  "aiFeedback": {
    "summary": "Good answer. Add tradeoffs.",
    "missingKeyPoints": ["tradeoffs"],
    "suggestedRating": "hard"
  },
  "rating": "good",
  "elapsedSeconds": 45,
  "reviewedAt": "2026-06-24T08:20:00.000Z"
}
```

### 4.14 HTTP API

| Method | Path | Request Body | Response |
| --- | --- | --- | --- |
| `GET` | `/api/state` | None | `{ stats, notes, drafts, cards, dueCards, reviews, mcqs, mcqReviews }` |
| `GET` | `/api/dashboard` | None | `{ countdown, heatmap, lapses, dueQueue }` |
| `GET` / `POST` | `/api/settings` | `{ notion, ai }` (POST) | `{ notion, ai }` / `{ saved: true }` |
| `POST` | `/api/settings/models` | `{ provider, apiKey, baseUrl }` | `{ models }` |
| `POST` | `/api/settings/ping` | `{ ai }` | `{ results }` |
| `POST` | `/api/notion/sync` | Optional Notion config override | `{ imported, notes }` |
| `POST` | `/api/notes/:id/generate` | None | `{ drafts, mcqs }` (replaces the note's MCQs) |
| `POST` | `/api/notes/generate-all` | None | `{ drafts, mcqs }` |
| `POST` | `/api/drafts/:id/approve` | Optional `{ now }` | `{ card }` |
| `POST` | `/api/drafts/:id/reject` | None | `{ draft }` |
| `POST` | `/api/cards/:id/critique` | `{ answer }` | `{ critique }` |
| `POST` | `/api/cards/:id/review` | `{ answer, aiFeedback, rating, elapsedSeconds, reviewedAt }` | `{ review, schedule }` |
| `POST` | `/api/mcqs/generate` | Optional `{ topics }` | `{ mcqs }` (appended) |
| `POST` | `/api/mcqs/:id/review` | `{ selectedIndex }` | `{ review }` |
| `POST` | `/api/sprints/start` | None | `{ sprint, cards, mcqs }` |
| `POST` | `/api/sprints/:id/complete` | `{ ratings, mcqAnswers }` | `{ sprint, score, tagBreakdown }` |
| `POST` | `/api/mcq-diagnostics/start` | Optional `{ tag }` | `{ diagnostic, mcqs, tag }` |
| `POST` | `/api/mcq-diagnostics/:id/complete` | `{ answers }` | `{ diagnostic, score, weaknessReport }` |
| `GET` / `POST` | `/api/interview-date` | `{ date }` (POST) | `{ interviewDate, countdown }` |
| `GET` | `/api/checklist` | None | `{ items }` |
| `PATCH` | `/api/checklist/:id` | `{ done?, takeaway? }` | `{ item }` |

### 4.13 Revision Checklist Item Contract

Checklist items are stored in `checklist_items`, created by migration 005. Each row keeps source hierarchy, text, authored status/claim markers, and a stable `item_key`, plus local `done` and `takeaway` fields. Re-imports preserve user state for matching keys and soft-archive removed items. The source path is selected from the CLI argument, `CHECKLIST_FILE`, or the documented sibling-repository default.

## 5. Acceptance Criteria

- **AC-001**: Given a configured Notion database, When the user syncs selected topics, Then the app stores matching pages as local notes.
- **AC-002**: Given a synced note, When the user generates drafts, Then the app creates draft cards with question, expected answer, rubric, and tags.
- **AC-003**: Given a draft card, When the user approves it, Then the app creates a card and an initial schedule due immediately.
- **AC-004**: Given a draft card, When the user rejects it, Then the app shall not create a card or schedule.
- **AC-005**: Given a due card, When the user opens practice mode, Then the app shows the question before the expected answer.
- **AC-006**: Given a written answer, When the user requests AI critique, Then the app returns structured critique without automatically grading the review.
- **AC-007**: Given a written answer and selected self-grade, When the user submits review, Then the app stores the review and updates the schedule.
- **AC-008**: Given AI suggests a rating, When the user selects a different self-grade, Then the user-selected grade controls scheduling.
- **AC-009**: Given the app restarts, When state is loaded, Then notes, drafts, cards, schedules, and reviews remain available from SQLite.
- **AC-010**: Given no AI API key is configured, When the offline provider is selected, Then the app can still generate deterministic drafts and critique answers.
- **AC-011**: Given Practice mode, When the answer has not been revealed, Then rating buttons are not shown; a written answer is required before grading.
- **AC-012**: Given synced notes, When MCQs are generated, Then they are immediately available for practice (no draft queue).
- **AC-013**: Given an MCQ, When the user selects an option, Then the answer is marked correct or incorrect, and answers are recorded in `mcq_reviews` when the session completes.
- **AC-014**: Given both open-recall and MCQ reviews exist, When viewing history, Then the user sees a merged timeline with type badges (`Open Recall` / `Multiple Choice`).
- **AC-015**: Given tag filter controls, When the user selects a tag, Then visible items are filtered to only those matching the selected tag.
- **AC-016**: Given a valid career-ops revision checklist file, When the user runs the import command, Then all supported Part, section, category, bullet, ordered-list, and table items are stored locally with source order and authored markers.
- **AC-017**: Given an imported checklist item, When the user checks it or saves a key takeaway, Then the state persists in SQLite independently of the source status mark.
- **AC-018**: Given a source re-import, When item text and hierarchy are unchanged, Then the app updates source metadata while preserving completion and takeaways; removed items are archived rather than deleted.
- **AC-019**: Given the Checklist screen, When it loads or updates checklist data, Then it uses dedicated API routes and leaves `/api/state` unchanged.

## 6. Test Automation Strategy

- **Test Levels**: Unit tests for pure modules, integration tests for persistence and API dispatch, HTTP adapter tests for static and API routing.
- **Frameworks**: Bun's native test runner `bun:test` and `bun:assert`.
- **Test Data Management**: Use SQLite `:memory:` databases for persistence tests. Do not depend on local `data/app.sqlite`.
- **CI/CD Integration**: `.github/workflows/ci.yml` runs `bun tsc`, `bun lint` and `bun test`.
- **Coverage Requirements**: Each new module or behavior shall have automated tests. No numeric coverage threshold is defined for v1.
- **Performance Testing**: No load testing is required for v1 because the app is single-user local software.
- **Network Test Policy**: Automated tests shall not require real Notion or AI network calls. Use injected fakes for external integrations.
- **Lint Policy**: `bun run lint` shall pass without errors before merging changes.

## 7. Rationale & Context

The product goal is long-term interview memory, not passive note browsing. Open-recall interview practice is prioritized because interview performance requires explaining concepts in the user's own words. Draft approval is required because AI-generated cards can be incorrect, vague, duplicated, or misaligned with the user's intent. The review schedule is stored locally because Notion is optimized for notes, not review history or spaced-repetition state.

The app is local-first to keep personal knowledge private, reduce setup scope, and avoid account management. The AI layer is provider-neutral so the user can start offline, use OpenAI-compatible APIs, or add other providers later without rewriting review logic.

## 8. Dependencies & External Integrations

### External Systems

- **EXT-001**: Notion API - Required for reading selected pages from the configured Notion database.
- **EXT-002**: OpenAI-compatible Chat Completions API - Optional network AI provider for card generation and answer critique.

### Third-Party Services

- **SVC-001**: Notion - Must support database query and block children retrieval for shared pages.
- **SVC-002**: AI Provider - Must accept chat-style prompts and return JSON-compatible text for generation and critique workflows.

### Infrastructure Dependencies

- **INF-001**: Local filesystem - Required for SQLite database storage and static asset serving.
- **INF-002**: Local HTTP loopback - Required for browser access at localhost.

### Data Dependencies

- **DAT-001**: Notion database pages - Source note data with title, content blocks, topic tags, URL, and last edited timestamp.
- **DAT-002**: SQLite database file - Local durable data store for notes, drafts, cards, schedules, reviews, and settings.
- **DAT-003**: Career-ops revision checklist Markdown - External local source imported explicitly into SQLite; never copied into tracked app files.

### Technology Platform Dependencies

- **PLT-001**: Bun `>=1.1.0` - Required for `bun:sqlite` and fast TypeScript execution.
- **PLT-002**: Modern browser - Required for `fetch`, standard DOM APIs, and CSS custom properties.
- **PLT-003**: Inter and JetBrains Mono fonts - Loaded with `next/font/google`.

### Compliance Dependencies

- **COM-001**: Personal data handling - Notes may contain sensitive personal learning data; agents shall avoid uploading, logging, or committing private content unless explicitly required by the user.

## 9. Examples & Edge Cases

### 9.1 AI Card Generation Output

```json
{
  "cards": [
    {
      "question": "Explain database indexing tradeoffs.",
      "expectedAnswer": "Indexes improve read performance but add write cost and storage overhead.",
      "rubric": ["Mentions read speed", "Mentions write cost", "Mentions storage overhead"],
      "tags": ["Database"]
    }
  ]
}
```

### 9.2 AI Critique Output

```json
{
  "summary": "The answer defines the concept but misses the operational tradeoff.",
  "missingKeyPoints": ["write amplification", "storage overhead"],
  "suggestedRating": "hard"
}
```

### 9.3 Empty Notion Page

If a Notion page has a title but no extractable content, the app may sync it as a note. AI generation should still validate output and reject malformed drafts before saving.

### 9.4 Duplicate Notion Sync

If the same Notion page is synced more than once, the app shall update the existing note row by `notionPageId` and shall not create duplicate notes.

### 9.5 Double Approval

If a draft is already approved or rejected, a second approval attempt shall fail with an explicit error.

### 9.6 AI Rating Disagreement

If AI suggests `hard` and the user selects `good`, the schedule shall use `good`.

## 10. Error Handling & Edge Cases

- API errors are `{ "error": "message" }`, usually with status 400. A missing note or card on generate or critique returns 404. Sprint and diagnostic starts add `code` (`INSUFFICIENT_DECK`, `INSUFFICIENT_MCQS`, or `INTERNAL` with status 500). There are no other error codes and no automatic retries.
- The UI reports errors in a toast.
- Card drafts require a question, an expected answer and at least one rubric item. MCQs require a question, at least two options and an in-range `correctIndex`. Invalid AI output is rejected.
- Notion sync fetches all pages before writing, so a failed fetch saves nothing. Notes are upserted by `notionPageId`; a re-sync replaces title, content and tags and keeps the note's cards and history. Blocks of unchanged pages are not re-fetched. Blocks without text are skipped.
- Only cards with `dueAt <= now` are due. Negative elapsed days are clamped to 0.
- AI base URLs must be http(s) and may not target link-local addresses.

## 11. Dependencies

See `package.json` for versions and overrides; `bun.lock` is committed.

---

## 14. Validation Criteria

- `bun test`, `bun run lint` and `bun tsc` shall pass.
- The app shall start with `bun run dev`.
- Tests shall cover scheduler behavior for new cards, `again`, and repeated successful reviews.
- Tests shall cover AI output parsing and malformed output rejection.
- Tests shall cover Notion filter construction and Notion block text extraction.
- Tests shall cover note upsert, draft approval, schedule creation, review recording, and AI feedback persistence.
- Tests shall cover API sync, draft generation, approval, critique, and review submission.
- Tests shall not require real API credentials.

## 15. Related Specifications / Further Reading

- [README.md](./README.md)
- [AGENTS.md](./AGENTS.md)
- [DESIGN.md](./DESIGN.md) — UI design
- [Notion API documentation](https://developers.notion.com/)
- [Bun SQLite documentation](https://bun.sh/docs/api/sqlite)
