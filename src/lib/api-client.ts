import type { AnswerCritique } from './ai';
import type { Countdown } from './countdown';
import type {
  Card, ChecklistItem, ChecklistItemPatch, DbStats, Draft, MCQDiagnostic, MCQQuestion, MCQReview,
  Note, Review, Sprint, SprintTagBreakdown, WeaknessReportEntry,
} from './database';
import type { HeatmapTile } from './heatmap';
import type { Lapse } from './lapses';
import type { WeaknessReport } from './mcq-diagnostic';
import type { Rating } from './scheduler';
import type { SprintMCQAnswer, SprintRating } from './sprint';

export interface AppState {
  stats: DbStats;
  notes: Note[];
  drafts: Draft[];
  dueCards: Card[];
  reviews: Review[];
  mcqs: MCQQuestion[];
  mcqReviews: MCQReview[];
}

export interface DashboardPayload {
  countdown: Countdown;
  heatmap: HeatmapTile[];
  lapses: Lapse[];
  dueQueue: Card[];
}

export interface AiPingResult {
  label: string;
  provider: string;
  ok: boolean;
  message: string;
}

export interface AiModelOption {
  id: string;
  label: string;
  /** USD per 1M input tokens, when the provider reports pricing (e.g. OpenRouter). */
  priceIn?: number;
  /** USD per 1M output tokens, when the provider reports pricing. */
  priceOut?: number;
  /** Context window in tokens, when the provider reports it. */
  contextTokens?: number;
}

async function fetcher(path: string, options?: RequestInit): Promise<any> {
  const res = await fetch(path, {
    headers: { 'content-type': 'application/json' },
    ...options,
  });
  const payload = await res.json();
  if (!res.ok) throw new Error(payload.error || 'Request failed.');
  return payload;
}

function post(path: string, body: unknown = {}): Promise<any> {
  return fetcher(path, { method: 'POST', body: JSON.stringify(body) });
}

export const api = {
  getState(): Promise<AppState> {
    return fetcher('/api/state');
  },
  getChecklist(): Promise<{ items: ChecklistItem[] }> {
    return fetcher('/api/checklist');
  },
  updateChecklistItem(id: number, patch: ChecklistItemPatch): Promise<{ item: ChecklistItem }> {
    return fetcher(`/api/checklist/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
  },
  getSettings(): Promise<any> {
    return fetcher('/api/settings');
  },
  async saveSettings(body: any): Promise<void> {
    await post('/api/settings', body);
  },
  async listAiModels(config: { provider?: string; apiKey?: string; baseUrl?: string }): Promise<AiModelOption[]> {
    const payload = await post('/api/settings/models', config);
    return payload.models || [];
  },
  async pingAiProviders(ai: any): Promise<AiPingResult[]> {
    const payload = await post('/api/settings/ping', { ai });
    return payload.results || [];
  },
  syncNotion(): Promise<{ imported: number }> {
    return post('/api/notion/sync');
  },
  generateFromNote(noteId: number): Promise<{ drafts: Draft[]; mcqs: MCQQuestion[] }> {
    return post(`/api/notes/${noteId}/generate`);
  },
  generateAllNotes(): Promise<{ drafts: Draft[]; mcqs: MCQQuestion[] }> {
    return post('/api/notes/generate-all');
  },
  generateMCQs(topics?: string[]): Promise<{ mcqs: MCQQuestion[] }> {
    return post('/api/mcqs/generate', topics?.length ? { topics } : {});
  },
  approveDraft(id: number): Promise<unknown> {
    return post(`/api/drafts/${id}/approve`);
  },
  async rejectDraft(id: number): Promise<void> {
    await post(`/api/drafts/${id}/reject`);
  },
  critiqueAnswer(cardId: number, answer: string): Promise<{ critique: AnswerCritique }> {
    return post(`/api/cards/${cardId}/critique`, { answer });
  },
  submitReview(cardId: number, data: {
    answer: string;
    aiFeedback: AnswerCritique | null;
    rating: Rating;
    elapsedSeconds: number;
  }): Promise<unknown> {
    return post(`/api/cards/${cardId}/review`, data);
  },
  recordMCQAnswer(mcqId: number, selectedIndex: number): Promise<{ review: MCQReview }> {
    return post(`/api/mcqs/${mcqId}/review`, { selectedIndex });
  },
  getDashboard(): Promise<DashboardPayload> {
    return fetcher('/api/dashboard');
  },
  setInterviewDate(date: string | null): Promise<{ interviewDate: string | null; countdown: Countdown }> {
    return post('/api/interview-date', { date });
  },
  startSprint(): Promise<{ sprint: Sprint; cards: Card[]; mcqs: MCQQuestion[] }> {
    return post('/api/sprints/start');
  },
  completeSprint(sprintId: number, body: { ratings: SprintRating[]; mcqAnswers: SprintMCQAnswer[] }): Promise<{ sprint: Sprint; score: number; tagBreakdown: SprintTagBreakdown[] }> {
    return post(`/api/sprints/${sprintId}/complete`, body);
  },
  startMCQDiagnostic(tag?: string): Promise<{ diagnostic: MCQDiagnostic; mcqs: MCQQuestion[]; tag: string | null }> {
    // Buttons pass their click event straight through, so accept only a real string.
    return post('/api/mcq-diagnostics/start', typeof tag === 'string' && tag ? { tag } : {});
  },
  completeMCQDiagnostic(diagnosticId: number, body: { answers: { mcqId: number; selectedIndex: number }[] }): Promise<{ diagnostic: MCQDiagnostic; score: number; weaknessReport: WeaknessReport | WeaknessReportEntry[] }> {
    return post(`/api/mcq-diagnostics/${diagnosticId}/complete`, body);
  },
};
