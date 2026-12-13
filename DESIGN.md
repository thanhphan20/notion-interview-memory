# DESIGN.md — Interview Memory UI

Status: **approved by Carter on 2026-12-13.** Follow this file for every UI change.
It replaces the visual rules in `docs/design-guide.md` (old theme). For behaviour, data and scheduling, `spec.md` stays canonical, and the workflow in `agent.md` still applies.

**Visual reference:** open [docs/design/dashboard.html](docs/design/dashboard.html), [practice.html](docs/design/practice.html), [roadmaps.html](docs/design/roadmaps.html), [checklist.html](docs/design/checklist.html) and [notes.html](docs/design/notes.html) in a browser. Each has a dark/light switch (or add `?theme=light`); Practice shows the answer and AI critique on click. They are static mockups with sample data: take the look and layout from them, not their inline-style markup or script. Where they and this file disagree, this file wins.

Canvas source of the mockups: https://claude.ai/artifact/6rUJJB8evJicEfbXCMV5cH , pages "Bố cục 3 + 5", "Roadmaps + Checklist" and "5 phương án Notes + Drafts" (row 5 only, Notes only). The canvas is private to Carter, so this file is written to stand on its own.

## 1. Principles

- Personal daily-practice tool: clean, calm, focused. Desktop only.
- One primary action per screen.
- Red, yellow and green mean retention status or self-rating. Blue means "act here" or "you are here". Do not use these four as decoration.
- Never rely on colour alone: pair it with a label, number or icon.
- Keep all existing features. UI copy is English.

## 2. Colour tokens

Set `data-theme="dark"` or `data-theme="light"` on the app root and use only these variables. No raw hex in components.

```css
[data-theme="dark"] {
  --bg:#17181C;
  --panel:#1E2025;
  --raise:#272A30;
  --line:#32353C;
  --edge:#72757D;
  --text:#E3E4E8;
  --body:#C6C8CE;
  --muted:#A0A3AB;
  --primary:#E3E4E8;
  --primary-hover:#D3D5DA;
  --on:#17181C;
  --focus:#9CC3F0;
  --weak-fill:#A84248;
  --on-weak:#FFFFFF;
  --shaky-fill:#D3AD5C;
  --on-shaky:#1F1805;
  --strong-fill:#347556;
  --on-strong:#FFFFFF;
  --blue-fill:#426CAB;
  --blue-hover:#385D96;
  --weak:#E8949A;
  --shaky:#DCBD7A;
  --strong:#84C4A2;
  --blue:#93B8E8;
  --weak-bar:#CF727A;
  --shaky-bar:#CCA85C;
  --strong-bar:#63A886;
  --blue-bar:#759FD6;
  --weak-soft:rgba(232,148,154,.11);
  --shaky-soft:rgba(220,189,122,.10);
  --strong-soft:rgba(132,196,162,.10);
  --blue-soft:rgba(147,184,232,.11);
  --weak-line:rgba(232,148,154,.38);
  --shaky-line:rgba(220,189,122,.38);
  --strong-line:rgba(132,196,162,.38);
  color-scheme:dark;
}

[data-theme="light"] {
  --bg:#F4F4F6;
  --panel:#FFFFFF;
  --raise:#ECEDF0;
  --line:#DFE0E4;
  --edge:#808185;
  --text:#07080A;
  --body:#333436;
  --muted:#57585B;
  --primary:#121212;
  --primary-hover:#333436;
  --on:#FFFFFF;
  --focus:#0B66B8;
  --weak-fill:#D4202A;
  --on-weak:#FFFFFF;
  --shaky-fill:#FFC20E;
  --on-shaky:#1A1200;
  --strong-fill:#0E7C3F;
  --on-strong:#FFFFFF;
  --blue-fill:#1560D4;
  --blue-hover:#0F4EB0;
  --shaky-bar:#F2AE00;
  --strong-bar:#14A652;
  --weak-bar:#E0222D;
  --blue-bar:#1560D4;
  --weak:#C9141F;
  --shaky:#8A5800;
  --strong:#0B7A3B;
  --blue:#1560D4;
  --weak-soft:rgba(212,32,42,.09);
  --shaky-soft:rgba(255,194,14,.18);
  --strong-soft:rgba(14,124,63,.10);
  --blue-soft:rgba(21,96,212,.09);
  color-scheme:light;
  --weak-line:var(--weak);
  --shaky-line:var(--shaky);
  --strong-line:var(--strong);
}

[data-theme="dark"] section[aria-label="Due cards"] { border-color: #454952; }
```

Dark mode is deliberately soft (dark grey, off-white text, muted status colours). Do not push it back to near-black or saturated colours.

| Token | Use |
| --- | --- |
| `--bg`, `--panel`, `--raise` | page, panel, hover / selected / tag |
| `--line` | dividers and panel borders |
| `--edge` | control borders (buttons, inputs) |
| `--text`, `--body`, `--muted` | headings, running text, secondary text |
| `--{weak,shaky,strong,blue}-fill` + `--on-*` | solid badges and buttons (`--blue-fill` takes white text) |
| `--{weak,shaky,strong,blue}` | coloured text |
| `--{weak,shaky,strong,blue}-bar` | progress bars, row stripes, session bar |
| `--{…}-soft`, `--{…}-line` | tinted blocks and their borders |

`--primary` / `--on` are not used for the main button; the main button is blue.

**Accent (added 2026-12-13, replaces blue for "act here" / "you are here"):** `--accent*` is teal in light and orange in dark; text on `--accent-fill` uses `--on-accent`. Wherever this file says blue for buttons, selection, focus or progress, read accent. `--blue*` remains only for the Easy rating. Values live in `globals.css`.

**Colour in the shell:** every sidebar icon uses `--accent` (teal in light, orange in dark). Practice carries an accent badge with the due count, Drafts a `--shaky-fill` badge. Non-focus screens except Notes (the ring covered row buttons) have a 64px floating ring, bottom right, showing cards reviewed today out of today's total; it opens Practice.

## 3. Type, shape, motion

- Font: Inter (400, 500, 600). Numbers, counters and key badges: JetBrains Mono with `tabular-nums`. Both replace Geist.
- Sizes: due headline 40/600; question 28/600, line-height 1.35; page title 20/500; panel title 16/500; body 14; table and meta labels 12 with 0.4px tracking; textarea 16/1.6.
- Radius: practice window 16; panels 12; status chips 10; buttons, inputs, nav items 8; badges 5; tags 4.
- Depth comes from 1px borders. No shadows, except the row stripe (`inset 4px 0 0`).
- Gaps: 16 between panels. Page padding 16px 24px 24px. Content max-width 1200.
- Controls are at least 44px high (48 in the practice action bar, 52 for the main dashboard button).
- Motion: 120ms colour and press transitions; 160ms fade-and-rise for revealed content; none under `prefers-reduced-motion`.
- States: hover = `--raise` background (blue button: `--blue-hover`; solid rating buttons: `brightness(1.1)`); `:focus-visible` = 2px solid `--focus`, offset 2px; active = 1px press.
- Icons: 18px line icons, stroke 1.8. No emoji.

## 4. App shell

**Sidebar**, 232px, 1px right border, brand "Interview Memory" on top:

- Today: Dashboard
- Train: Practice, MCQ Practice, Diagnostic, Sprint
- Library: Notes, Drafts (with count badge), Roadmaps, Checklist
- Pinned to the bottom: Dark mode switch, History, Settings

Active item: `--raise` background, `--line` border, weight 600, `aria-current="page"`.

**Icon rail:** 64px, with `aria-label` and `title` on each item. It never opens or closes by itself, including on focus screens.

**Collapse toggle:** a button next to the brand switches between the full sidebar and the icon rail. The choice is remembered and applies to every screen.

**Top stats bar is removed.** Drafts count moves to the sidebar badge and Refresh to the Dashboard header. The "Reviews" count has no place in the approved design (History is the natural home if wanted).

**Theme:** one app-wide switch. Proposed default, not yet confirmed: remember the choice; on first run follow the OS setting.

## 5. Dashboard

Header: title "Today"; right side: Refresh (ghost), Run diagnostic, Start sprint (outlined).

Two columns: main (`flex: 999 1 640px`) and side (`flex: 1 1 320px`); the side column wraps under the main one when narrow.

Main column:

1. **Due block** (one bordered panel):
   - "N cards are due" and the blue button "Review N due cards →".
   - Three status chips: count of Weak (under 50%), Shaky (50–79%), Strong (80% and up) topics, each on its `-soft` tint with `-line` border.
   - The first 3 due questions as numbered rows.
2. **Topics, weakest first** (table: Topic, Retention, Trend, Cards, Practice):
   - Row: 56px, 4px status stripe on the left; percentage in the status colour; 8px bar (140px) with threshold ticks at 50% and 80%; solid badge Weak / Shaky / Strong; trend as arrow plus word (improving, stable, declining).
   - Topics without enough history collapse into one expandable line: "N new topics · not enough reviews yet".

Side column:

1. Interview: days left and date, Clear date; below, sprint average and % topics strong (in `--strong`).
2. Recent lapses: solid badge (Again = weak, Hard = shaky) plus question; "Drill now".

## 6. Practice (focus screen)

One centred "window": max-width 860px, 1120px once the answer is shown.

- Header: Exit (back to Dashboard), "Card X of N", topic filter dropdown "All topics" (replaces the row of tag chips).
- Session bar: one 6px segment per card. Rated cards take the rating's `-bar` colour, the current card `--blue-bar`, the rest `--line`.
- Body: topic tags, question, "Your answer" textarea (260px).
- After **Show answer**: "Expected answer" and "Rubric" appear in a `--strong-soft` panel to the **right** of the user's answer. AI critique appears below both, with its suggested rating.
- Bottom action bar: "AI critique" (outlined) on the left; "Show answer" (blue) on the right. Once shown, it is replaced by "How well did you recall it?" with four solid buttons: Again (weak), Hard (shaky), Good (strong), Easy (blue).
- Empty state keeps the existing message inside the same window.

## 6a. Roadmaps

Full sidebar. Header: "Study roadmaps" / "Pick a roadmap, work through its topics." Two columns that wrap when narrow; one roadmap is open at a time (R1 first).

- **List** (272px panel): one button per roadmap with key badge (R1…), title and "N topics". Selected: `--raise` background, `--line` border, `--blue-fill` badge, `aria-pressed`.
- **Summary** (panel, radius 16): "R1 · N TOPICS", title 28/600, intro, "Generate drafts" (blue, the one primary action, same behaviour as today), then a "Done when" block on `--strong-soft` with `--strong-line` border.
- **Topics:** card grid (min 260px). Each card: chip, name 15/600, description 13. The chip is the day label when the name starts with one ("Day 1–2 · …"), otherwise the number 01, 02…; it is `--blue` on `--blue-soft`.
- Source is the roadmap note: text before the list is the intro, the "Done when:" line fills that block, each `**Name** — description` bullet is one card. A bullet without a bold name still renders, headed "Note".
- Empty state: keep the existing message.

## 6b. Checklist

Full sidebar. Header: "Revision checklist" with overall "done / total complete" and a 200px bar on the right.

- **Part tabs:** a row of cards ("PART n", done / total, title, bar). Selected: `--blue-soft` background, `--blue-bar` border, `aria-pressed`.
- **Search** field under the tabs, searching all parts.
- **Topic column** (272px panel): one button per group with title, done/total, section title, "N open" in `--weak` when there are Still open items, and a thin bar.
- **Items** of the selected group: heading 20/600 with "N of M done", then a card grid (min 360px). Card: checkbox and text; solid status badge and claim flags (CV, JD, FUND in mono, outlined, full meaning in `title`); saved takeaway preview with a `--blue-bar` left line; a disclosure "+ Add key takeaway" / "Edit key takeaway" holding the textarea, "Saves on blur or with Save" and the Save button.
- Status badges: Still open = `weak`, Drilled shallow = `shaky`, Drilled strong = `strong`, Decision = `shaky`, each with its text label.
- Progress bars are `--blue-bar` (completion, not retention).
- Keep today's "Key takeaway saved.", loading, error with Retry, empty and "No topics match this search." states.
- **Search results have no mockup.** Proposed: replace the topic column with all matches as item cards under their group headings, after "N matches across all parts". Show Carter before treating it as final.
- The mockup uses sample data.

## 6c. Notes

Full sidebar. Header: "Notion notes" / "N notes, N without questions." No New / Edited state: Carter removed it.

- **Sticky bar:** topic filter chips ("All" plus the tags on synced notes; selected: accent border and soft tint, `aria-pressed`), a search field over titles and topics, "Generate from All" and "Sync Notion" (outlined), "Generate for N notes" (the one primary action). With nothing ticked, the primary button is replaced by "Select notes to generate".
- **"Needs questions (N)":** notes with no MCQs. One bordered panel, one row per note (52px, divider between rows): checkbox, title, one-line excerpt (ellipsis), tags, "Generate", "Open Notion". None ticked by default, so one click cannot call the AI for every note.
- **"Has questions (N)":** same rows, collapsed by default; each shows its MCQ count as "N questions" in mono.
- **Preview:** clicking a title opens a 520px drawer on the right: "No questions" or "N questions", tags, title, content, "Open Notion", "Generate drafts", "Close". Escape closes it and focus returns to the title. The list does not move.
- Roadmap notes stay excluded from the list. Keep today's empty and no-match messages.
- **Behaviour** (no new API or database change; TDD per `agent.md`):
  - The two groups come from `mcqs[].noteId` in the state the app already loads.
  - "Generate from All" keeps today's handler and behaviour.
  - "Generate for N notes" calls the existing per-note generate for each ticked note, one at a time, then reloads and opens Drafts as today. A failure on one note keeps the others and is reported.
  - Generating again replaces that note's MCQs (`createMCQs` deletes the old ones) and adds drafts without de-duplicating. This is current behaviour.

## 7. Screens without a mockup

Not yet designed or approved. Build them from the tokens and components above, and show Carter the result before treating it as final.

- **MCQ Practice:** focus screen like Practice ("Question X of Y", same window and action bar). Correct option uses `strong`, wrong pick uses `weak`, each with an icon or word.
- **Diagnostic, Sprint:** focus screens; timer and score in JetBrains Mono.
- **Drafts:** Carter chose to leave it as it is. The Drafts mockups on the canvas are not approved; do not build from them. Its colours stay Approve = `strong`, Reject = `weak`.
- **History, Settings:** full sidebar, page title header, bordered panels and tables.
- **Countdown with no date or a passed date:** same side panel, with the date input.

## 8. Implementation notes

- Tokens and component styles live in `src/app/globals.css`; replace the old orange variables rather than adding a parallel set. Update the favicon colour in `src/app/layout.tsx`.
- Main files: `page.tsx` (TopBar, Practice heading), `Sidebar.tsx` (groups, order, rail, theme switch), `DashboardView.tsx`, `RoadmapsView.tsx`, `ChecklistView.tsx`, `NotesView.tsx`, `Countdown.tsx`, `HeatmapTile.tsx` (grid becomes table), `LapsesTile.tsx`, `OpenRecallView.tsx`, `ui/Button.tsx` (rating variants).
- Status mapping from `lib/heatmap.ts`: `red` = Weak, `yellow` = Shaky, `green` = Strong, cold tags = the collapsed line. Thresholds already match. Sort measured tags by `retentionRate` ascending. Cold tags include both "New" and "In progress" (some reviews, not enough to measure).
- Behaviour changes this design needs (use TDD, per `agent.md`):
  - Rating buttons show only after "Show answer" (today they are always visible).
  - "Card X of N" and the coloured session bar need the ratings given in the current session kept in client state.
  - The dashboard shows 3 due questions (today 5).
- Keep the existing rule that a written answer is required before grading.

## 9. Check before calling it done

- Both themes, at 1440px wide and around 1200px.
- Text contrast at least 4.5:1; control borders at least 3:1.
- Keyboard: every control reachable with a visible focus ring.
- `bun test` and `bun run lint` pass.
