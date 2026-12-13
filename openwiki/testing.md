# Testing

```sh
bun test
bun test test/scheduler.test.ts
bun run lint
bun tsc
```

CI (`.github/workflows/ci.yml`) runs `bun tsc`, `bun lint` and `bun test`.

- Tests live in `test/` and use `bun:test`. They cover pure logic, the database, API routes,
  scripts and server-rendered markup of some views (`*.test.tsx`).
- Database tests use `:memory:`; route tests set `DATA_DIR` to a temporary directory.
- No test may call real Notion or AI services, or read `data/app.sqlite`.
- Checklist tests use inline Markdown fixtures.
