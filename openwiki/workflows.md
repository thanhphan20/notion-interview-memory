# Workflows

## From Notion to practice

1. Settings: Notion token and database ID; AI provider (default `offline`).
2. Notes: Sync Notion, then generate for ticked notes, one note, or all.
3. Drafts: Approve (card is due immediately) or Reject.
4. Practice: write an answer, Show answer, optionally AI critique, rate. Rating buttons appear only
   after Show answer, and a written answer is required. Again is due in 5 minutes.

## Finding weak topics

- **Dashboard**: topics are Weak (under 50%), Shaky (50-79%) or Strong (80% and up). Retention is
  the share of cards with 3+ reviews whose latest rating was Good or Easy. Topics averaging fewer
  than 3 reviews per card are listed as new. "Practice" opens Practice filtered to that topic.
- **Diagnostic**: 15 MCQs (fewer for a single topic with fewer questions). Tags with 2+ wrong
  answers (at most 3) are drill targets; "Drill" opens Practice on the first of them.
- **Sprint**: 10 cards and 10 MCQs, about 70% from Weak and Shaky topics when possible. Ratings
  update schedules on completion. Abandoning records nothing.
- **Recent lapses**: cards whose latest review in the last 7 days was Again or Hard. "Drill now"
  opens Practice on the due queue, starting with the newest lapse if it is due.

## Interview date

Set it on the Dashboard. Reviews made afterwards are scheduled at most (days until - 1) days out.
Existing due dates are not rewritten. A passed date stops clamping.

## Roadmaps and checklist

See [README.md](../README.md#study-roadmaps).

## Development

Follow [AGENTS.md](../AGENTS.md): test first, then `bun test`, `bun run lint`, `bun tsc`.
