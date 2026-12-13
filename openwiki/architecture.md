# Architecture

```
src/components/   React views (props and callbacks)
src/hooks/        useAppState.ts: client state, handlers
src/lib/          api-client.ts, business logic, database.ts
src/app/api/      Next.js route handlers
data/app.sqlite   SQLite via bun:sqlite
```

The browser calls API routes through `src/lib/api-client.ts`. Database routes are wrapped by
`withDb` (`src/lib/with-db.ts`), which opens SQLite, closes it, and turns a thrown error into a
400 with `{ error }`. There is no authentication and no mock-data mode.

## UI

`src/app/page.tsx` maps the current view to a component. There is no URL routing.

- `Sidebar`: grouped navigation, theme switch, collapse toggle (choices kept in `localStorage`;
  `src/lib/theme.ts` sets the theme before first paint).
- `DashboardView` with `Countdown`, `HeatmapTile`, `LapsesTile`.
- `OpenRecallView`, `McqTopicPracticeView`, `MCQPracticeView` (Diagnostic), `SprintView`.
- `NotesView`, `DraftsView`, `RoadmapsView`, `ChecklistView` (loads its own data), `HistoryView`,
  `SettingsView`.
- `ProgressFab`: cards reviewed today; hidden on Notes and the practice screens.

## Logic (`src/lib`)

| Module | Purpose |
| --- | --- |
| `scheduler.ts` | FSRS-style grading and `applyInterviewDateClamp` |
| `heatmap.ts`, `dashboard.ts` | Topic retention, status, ordering |
| `lapses.ts`, `countdown.ts`, `daily-progress.ts` | Dashboard figures |
| `sprint.ts`, `mcq-diagnostic.ts` | Question selection and scoring |
| `practice-session.ts`, `notes-view.ts`, `checklist-view.ts`, `roadmap-content.ts`, `roadmaps.ts` | View logic |
| `ai.ts`, `ai-models.ts`, `model-recommend.ts`, `compress.ts` | AI providers |
| `notion.ts`, `checklist.ts` | Notion sync, checklist parsing |
| `database.ts`, `migrate.ts` | Persistence |

## Key decisions

- The interview-date clamp is a step composed after `gradeReview` in `recordReview`.
- MCQs inform what to drill; only open-recall cards are scheduled.
- Notion is read-only.
