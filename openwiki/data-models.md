# Data models

SQLite file `data/app.sqlite` (`DATA_DIR` overrides the directory). The column definitions in
`src/migrations/` are authoritative; TypeScript shapes are in `src/lib/database.ts`.

| Table | Contents |
| --- | --- |
| `settings` | JSON values under `notion`, `ai`, `interview_date` |
| `notes` | Pages keyed by unique `notion_page_id` (roadmaps use `local:roadmap-*`) |
| `card_drafts` | Generated drafts; `status` is `draft`, `approved` or `rejected` |
| `cards` | Approved cards |
| `schedules` | One per card: due date, stability, difficulty, reps, lapses, state |
| `reviews` | Open-recall attempts: answer, rating, optional AI feedback, elapsed seconds |
| `mcq_questions` | Questions, options, correct index, explanation, tags |
| `mcq_reviews` | Selected index and correctness |
| `sprints` | Sprint item IDs, score, tag breakdown |
| `mcq_diagnostics` | Diagnostic item IDs, score, weakness report |
| `checklist_items` | Imported checklist with local `done`, `takeaway`, soft-delete `archived_at` |
| `_migrations` | Applied migrations |

Notes own drafts, cards and MCQs; cards own schedules and reviews (cascading deletes). Secrets
saved in Settings are stored unencrypted.

## Migrations

Add `src/migrations/NNN-name.ts` exporting `{ id, description, sql }` and register it in
`src/lib/migrate.ts`. Never edit an applied migration.
