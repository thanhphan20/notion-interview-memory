export function countQuestions(mcqs: { noteId: number }[]) {
  const counts = new Map<number, number>();
  for (const { noteId } of mcqs) counts.set(noteId, (counts.get(noteId) ?? 0) + 1);
  return counts;
}

export function filterNotes<T extends { title: string; tags: string[] }>(notes: T[], tag: string | null, query: string) {
  const needle = query.trim().toLowerCase();
  return notes.filter(
    (note) =>
      (!tag || note.tags.includes(tag)) &&
      (!needle || [note.title, ...note.tags].some((text) => text.toLowerCase().includes(needle))),
  );
}

/** Nothing starts ticked: one click must never call the AI for the whole library by accident. */
export function isTicked(id: number, choices: ReadonlySet<number>) {
  return choices.has(id);
}

/** One note at a time, so the AI provider is not flooded; a failure does not stop the rest. */
export async function generateEach(ids: number[], generate: (id: number) => Promise<{ drafts: unknown[] }>) {
  let drafts = 0;
  const failed: { id: number; message: string }[] = [];
  for (const id of ids) {
    try {
      drafts += (await generate(id)).drafts.length;
    } catch (error) {
      failed.push({ id, message: error instanceof Error ? error.message : String(error) });
    }
  }
  return { drafts, failed };
}
