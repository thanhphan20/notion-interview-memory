# API reference

Base URL `http://localhost:3000/api`. JSON in and out. The full route table is in
[spec.md, section 4.14](../spec.md#414-http-api); handlers are in `src/app/api/`, client types in
`src/lib/api-client.ts`.

## Errors

`{ "error": "message" }`, usually 400. Missing note or card (generate, critique): 404. Sprint and
diagnostic starts include `code`: `INSUFFICIENT_DECK` or `INSUFFICIENT_MCQS` (400), `INTERNAL` (500).

## Notes on behaviour

- `GET /state` and `GET /dashboard` accept `?now=<ISO date>` to override the clock.
- `POST /interview-date`: `{ "date": "YYYY-MM-DD" }` sets it; `null` or `""` clears it.
- `PATCH /checklist/:id`: only `done` (boolean) and `takeaway` (string).
- `POST /drafts/:id/reject` marks the draft `rejected`; it is not deleted.
- `POST /notes/:id/generate` replaces the note's MCQs; `POST /mcqs/generate` (optional
  `{ "topics": [] }`) appends.
- Completing a sprint or diagnostic records its answers.
