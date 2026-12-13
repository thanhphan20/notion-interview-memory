'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import type { AnswerCritique } from '@/lib/ai';
import { api, type AppState } from '@/lib/api-client';
import { generateEach } from '@/lib/notes-view';
import type { Card } from '@/lib/database';
import { createPracticeQueue, getRatingAvailability } from '@/lib/practice-session';
import type { Rating } from '@/lib/scheduler';

export type ViewType = 'dashboard' | 'practice' | 'roadmaps' | 'checklist' | 'sprint' | 'diagnostic' | 'mcqPractice' | 'drafts' | 'notes' | 'history' | 'settings';

function readProviderConfigFromForm(data: FormData, prefix: string) {
  return {
    provider: String(data.get(`${prefix}.provider`) || 'offline'),
    apiKey: String(data.get(`${prefix}.apiKey`) || '').trim(),
    baseUrl: String(data.get(`${prefix}.baseUrl`) || '').trim(),
    model: String(data.get(`${prefix}.model`) || '').trim(),
  };
}

function readAiConfigFromForm(data: FormData) {
  const fallbackIds = String(data.get('fallbackIds') || '').split(',').map((id) => id.trim()).filter(Boolean);
  const maxInputTokensRaw = String(data.get('maxInputTokens') || '').trim();
  return {
    ...readProviderConfigFromForm(data, 'ai'),
    compressInput: data.get('compressInput') === 'on',
    maxInputTokens: maxInputTokensRaw ? Number(maxInputTokensRaw) : undefined,
    fallbackStrategy: data.get('roundRobinFallback') === 'on' ? 'round-robin' : 'failover',
    fallbacks: fallbackIds.map((id) => readProviderConfigFromForm(data, id)),
  };
}

const EMPTY_STATE: AppState = {
  stats: { totalNotes: 0, draftCount: 0, cardCount: 0, reviewCount: 0, mcqReviewCount: 0, dueCount: 0 },
  notes: [],
  drafts: [],
  dueCards: [],
  reviews: [],
  mcqs: [],
  mcqReviews: [],
};

export function useAppState() {
  const statusTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [view, setView] = useState<ViewType>('dashboard');
  const [dashboard, setDashboard] = useState<any>(null);
  const [sprintSession, setSprintSession] = useState<any>(null);
  const [sprintResult, setSprintResult] = useState<any>(null);
  const [diagnosticSession, setDiagnosticSession] = useState<any>(null);
  const [diagnosticResult, setDiagnosticResult] = useState<any>(null);
  const [data, setData] = useState<AppState>(EMPTY_STATE);
  const [settings, setSettings] = useState<any>({ notion: {}, ai: { provider: 'offline' } });
  const [mcqPracticeSession, setMcqPracticeSession] = useState<{ tag: string; mcqs: any[] } | null>(null);
  const [mcqPracticeResult, setMcqPracticeResult] = useState<{ tag: string; correct: number; total: number } | null>(null);
  const [status, setStatus] = useState<{ message: string; isError?: boolean } | null>(null);
  const [activeStartedAt, setActiveStartedAt] = useState<number | null>(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [showAnswerKey, setShowAnswerKey] = useState(false);
  const [aiCritique, setAiCritique] = useState<AnswerCritique | null>(null);
  const [cardFilterTag, setCardFilterTag] = useState<string | null>(null);
  const [sessionQueue, setSessionQueue] = useState<Card[] | null>(null);
  const [sessionRatings, setSessionRatings] = useState<Rating[]>([]);
  const [reviewPending, setReviewPending] = useState(false);
  const [critiquePending, setCritiquePending] = useState(false);
  const reviewInFlight = useRef(false);
  const critiqueRequest = useRef<symbol | null>(null);
  const [providerCheckResults, setProviderCheckResults] = useState<any[] | null>(null);
  const [providerCheckPending, setProviderCheckPending] = useState(false);

  const { stats, notes, drafts, dueCards, reviews, mcqs, mcqReviews } = data;

  const practiceQueue = useMemo(
    () => sessionQueue ?? createPracticeQueue(dueCards, cardFilterTag),
    [sessionQueue, dueCards, cardFilterTag],
  );
  const activeCard = practiceQueue[sessionRatings.length] ?? null;

  const triggerStatus = useCallback((msg: string, isErr = false) => {
    setStatus({ message: msg, isError: isErr });
    // A newer message gets its own full five seconds.
    clearTimeout(statusTimer.current);
    statusTimer.current = setTimeout(() => setStatus(null), 5000);
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      const data = await api.getSettings();
      setSettings(data);
    } catch (e: any) {
      triggerStatus(e.message, true);
    }
  }, [triggerStatus]);

  const loadState = useCallback(async () => {
    try {
      setData(await api.getState());
    } catch (e: any) {
      triggerStatus(e.message, true);
    }
  }, [triggerStatus]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadSettings();
    loadState();
  }, [loadSettings, loadState]);

  const handleSaveSettings = useCallback(async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);

    const body = {
      notion: {
        token: String(data.get('token') || '').trim(),
        databaseId: String(data.get('databaseId') || '').trim(),
        titleProperty: String(data.get('titleProperty') || '').trim() || 'Name',
        topicProperty: String(data.get('topicProperty') || '').trim() || 'Technology',
        topics: String(data.get('topics') || '').split(',').map((t) => t.trim()).filter(Boolean),
      },
      ai: readAiConfigFromForm(data),
    };
    try {
      await api.saveSettings(body);
      triggerStatus('Settings saved.');
      await loadSettings();
    } catch (err: any) {
      triggerStatus(err.message, true);
    }
  }, [triggerStatus, loadSettings]);

  const handlePingProviders = useCallback(async (form: HTMLFormElement) => {
    const aiConfig = readAiConfigFromForm(new FormData(form));
    setProviderCheckResults(null);
    setProviderCheckPending(true);
    try {
      const results = await api.pingAiProviders(aiConfig);
      setProviderCheckResults(results);
      const failed = results.filter((r: any) => !r.ok);
      triggerStatus(
        failed.length === 0
          ? `All ${results.length} AI provider(s) responded.`
          : `${failed.length}/${results.length} AI provider(s) failed — see details below.`,
        failed.length > 0
      );
    } catch (e: any) {
      triggerStatus(e.message, true);
    } finally {
      setProviderCheckPending(false);
    }
  }, [triggerStatus]);

  const handleSyncNotion = useCallback(async () => {
    triggerStatus('Syncing Notion...');
    try {
      const result = await api.syncNotion();
      triggerStatus(`Synced ${result.imported} notes.`);
      await loadState();
    } catch (err: any) {
      triggerStatus(err.message, true);
    }
  }, [triggerStatus, loadState]);

  const handleGenerateAllDrafts = useCallback(async () => {
    triggerStatus('Generating drafts from all notes...');
    try {
      const result = await api.generateAllNotes();
      triggerStatus(`Generated ${result.drafts.length} drafts.`);
      await loadState();
      setView('drafts');
    } catch (err: any) {
      triggerStatus(err.message, true);
    }
  }, [triggerStatus, loadState]);

  const handleGenerateDrafts = useCallback(async (noteId: number) => {
    triggerStatus('Generating drafts...');
    try {
      const result = await api.generateFromNote(noteId);
      triggerStatus(`Generated ${result.drafts.length} drafts.`);
      await loadState();
      setView('drafts');
    } catch (err: any) {
      triggerStatus(err.message, true);
    }
  }, [triggerStatus, loadState]);

  const handleGenerateForNotes = useCallback(async (ids: number[]) => {
    triggerStatus(`Generating drafts for ${ids.length} note(s)...`);
    const { drafts, failed } = await generateEach(ids, api.generateFromNote);
    await loadState();
    if (failed.length) {
      triggerStatus(`Generated ${drafts} drafts. ${failed.length} note(s) failed: ${failed[0].message}`, true);
    } else {
      triggerStatus(`Generated ${drafts} drafts.`);
    }
    if (failed.length < ids.length) setView('drafts');
  }, [triggerStatus, loadState]);

  const handleGenerateMoreMCQs = useCallback(async (topics?: string[]) => {
    triggerStatus(
      topics?.length
        ? `Generating more MCQs for ${topics.length} topic(s)...`
        : 'Generating more multiple choice questions...'
    );
    try {
      const result = await api.generateMCQs(topics);
      triggerStatus(`Generated ${result.mcqs.length} new MCQs.`);
      await loadState();
    } catch (err: any) {
      triggerStatus(err.message, true);
    }
  }, [triggerStatus, loadState]);

  const handleApproveDraft = useCallback(async (id: number) => {
    try {
      await api.approveDraft(id);
      triggerStatus('Draft approved.');
      await loadState();
    } catch (err: any) {
      triggerStatus(err.message, true);
    }
  }, [triggerStatus, loadState]);

  const handleRejectDraft = useCallback(async (id: number) => {
    try {
      await api.rejectDraft(id);
      triggerStatus('Draft rejected.');
      await loadState();
    } catch (err: any) {
      triggerStatus(err.message, true);
    }
  }, [triggerStatus, loadState]);

  const resetRecallAnswer = useCallback(() => {
    critiqueRequest.current = null;
    setCritiquePending(false);
    setUserAnswer('');
    setShowAnswerKey(false);
    setAiCritique(null);
    setActiveStartedAt(Date.now());
  }, []);

  const handleCardFilterChange = useCallback((tag: string | null, firstCardId?: number) => {
    if (reviewInFlight.current) return;
    setCardFilterTag(tag);
    setSessionQueue(dueCards.length ? createPracticeQueue(dueCards, tag, firstCardId) : null);
    setSessionRatings([]);
    resetRecallAnswer();
  }, [dueCards, resetRecallAnswer]);

  const handleViewChange = useCallback((nextView: ViewType) => {
    if (nextView === 'practice' && view !== 'practice') {
      handleCardFilterChange(cardFilterTag);
    }
    setView(nextView);
  }, [view, cardFilterTag, handleCardFilterChange]);

  const handleRequestCritique = useCallback(async () => {
    if (!activeCard || critiqueRequest.current || reviewInFlight.current) return;
    const answer = userAnswer.trim();
    if (!answer) {
      triggerStatus('Write an answer before requesting critique.', true);
      return;
    }
    const request = Symbol();
    critiqueRequest.current = request;
    setCritiquePending(true);
    try {
      const result = await api.critiqueAnswer(activeCard.id, answer);
      if (critiqueRequest.current === request) setAiCritique(result.critique);
    } catch (err: any) {
      if (critiqueRequest.current === request) triggerStatus(err.message, true);
    } finally {
      if (critiqueRequest.current === request) {
        critiqueRequest.current = null;
        setCritiquePending(false);
      }
    }
  }, [triggerStatus, activeCard, userAnswer]);

  const handleSubmitReview = useCallback(async (rating: Rating) => {
    if (!activeCard || reviewInFlight.current) return;
    const availability = getRatingAvailability(showAnswerKey, userAnswer);
    if (availability === 'hidden') return;
    if (availability === 'needs-answer') {
      triggerStatus('Write an answer before grading the card.', true);
      return;
    }
    reviewInFlight.current = true;
    setReviewPending(true);
    try {
      await api.submitReview(activeCard.id, {
        answer: userAnswer.trim(),
        aiFeedback: aiCritique,
        rating,
        elapsedSeconds: Math.round((Date.now() - (activeStartedAt || Date.now())) / 1000),
      });
      setSessionQueue(practiceQueue);
      setSessionRatings(ratings => [...ratings, rating]);
      setData(current => ({ ...current, dueCards: current.dueCards.filter(card => card.id !== activeCard.id) }));
      resetRecallAnswer();
      triggerStatus('Review saved.');
      await loadState();
    } catch (err: any) {
      triggerStatus(err.message, true);
    } finally {
      reviewInFlight.current = false;
      setReviewPending(false);
    }
  }, [triggerStatus, activeCard, userAnswer, aiCritique, activeStartedAt, practiceQueue, showAnswerKey, resetRecallAnswer, loadState]);

  const loadDashboard = useCallback(async () => {
    try {
      const data = await api.getDashboard();
      setDashboard(data);
    } catch (e: any) {
      triggerStatus(e.message, true);
    }
  }, [triggerStatus]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSetInterviewDate = useCallback(async (date: string | null) => {
    try {
      await api.setInterviewDate(date);
      triggerStatus(date ? `Interview date set to ${date}.` : 'Interview date cleared.');
      await loadDashboard();
      await loadState();
    } catch (e: any) {
      triggerStatus(e.message, true);
    }
  }, [triggerStatus, loadDashboard, loadState]);

  const handleTagClick = useCallback((tag: string) => {
    handleCardFilterChange(tag);
    setView('practice');
  }, [handleCardFilterChange]);

  const handleStartSprint = useCallback(async () => {
    setSprintResult(null);
    setView('sprint');
    try {
      const data = await api.startSprint();
      setSprintSession({ sprintId: data.sprint.id, cards: data.cards, mcqs: data.mcqs });
    } catch (e: any) {
      triggerStatus(e.message, true);
      setView('dashboard');
    }
  }, [triggerStatus]);

  const handleCompleteSprint = useCallback(async (payload: { ratings: any[]; mcqAnswers: any[] }) => {
    if (!sprintSession) return;
    try {
      const data = await api.completeSprint(sprintSession.sprintId, payload);
      setSprintResult({ score: data.score, tagBreakdown: data.tagBreakdown });
      setSprintSession(null);
      await Promise.all([loadDashboard(), loadState()]);
    } catch (e: any) {
      triggerStatus(e.message, true);
    }
  }, [sprintSession, triggerStatus, loadDashboard, loadState]);

  const handleExitSprint = useCallback(() => {
    setSprintSession(null);
    setSprintResult(null);
    setView('dashboard');
  }, []);

  const handleStartDiagnostic = useCallback(async (tag?: string) => {
    setDiagnosticResult(null);
    setView('diagnostic');
    try {
      const data = await api.startMCQDiagnostic(tag);
      setDiagnosticSession({ diagnosticId: data.diagnostic.id, mcqs: data.mcqs, tag: data.tag ?? null });
    } catch (e: any) {
      triggerStatus(e.message, true);
      setView('dashboard');
    }
  }, [triggerStatus]);

  const handleCompleteDiagnostic = useCallback(async (payload: { answers: any[] }) => {
    if (!diagnosticSession) return;
    try {
      const data = await api.completeMCQDiagnostic(diagnosticSession.diagnosticId, payload);
      setDiagnosticResult({ score: data.score, weaknessReport: data.weaknessReport });
      await Promise.all([loadDashboard(), loadState()]);
    } catch (e: any) {
      triggerStatus(e.message, true);
    }
  }, [diagnosticSession, triggerStatus, loadDashboard, loadState]);

  const handleExitDiagnostic = useCallback(() => {
    setDiagnosticSession(null);
    setDiagnosticResult(null);
    setView('dashboard');
  }, []);

  const handleDrillTags = useCallback((tags: string[]) => {
    setDiagnosticSession(null);
    setDiagnosticResult(null);
    handleCardFilterChange(tags[0] ?? null);
    setView('practice');
  }, [handleCardFilterChange]);

  const handleStartMcqPractice = useCallback((tag: string) => {
    const pool = mcqs.filter((m: any) => m.tags?.includes(tag));
    if (pool.length === 0) {
      triggerStatus(`No MCQs tagged "${tag}" yet.`, true);
      return;
    }
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    setMcqPracticeResult(null);
    setMcqPracticeSession({ tag, mcqs: shuffled });
  }, [mcqs, triggerStatus]);

  const handleCompleteMcqPractice = useCallback(async (payload: { answers: { mcqId: number; selectedIndex: number }[] }) => {
    if (!mcqPracticeSession) return;
    try {
      const results = await Promise.all(
        payload.answers.map((a) => api.recordMCQAnswer(a.mcqId, a.selectedIndex))
      );
      const correct = results.filter((r: any) => r.review?.correct).length;
      setMcqPracticeResult({ tag: mcqPracticeSession.tag, correct, total: payload.answers.length });
      await Promise.all([loadDashboard(), loadState()]);
    } catch (e: any) {
      triggerStatus(e.message, true);
    }
  }, [mcqPracticeSession, triggerStatus, loadDashboard, loadState]);

  const handleChangeMcqPracticeTopic = useCallback(() => {
    setMcqPracticeSession(null);
    setMcqPracticeResult(null);
  }, []);

  const handleExitMcqPractice = useCallback(() => {
    setMcqPracticeSession(null);
    setMcqPracticeResult(null);
    setView('dashboard');
  }, []);

  const handleDrillLapses = useCallback(() => {
    if (!dashboard?.lapses?.length) return;
    handleCardFilterChange(null, dashboard.lapses[0].cardId);
    setView('practice');
  }, [dashboard, handleCardFilterChange]);

  return {
    view, setView: handleViewChange,
    stats, notes, drafts, dueCards, reviews, settings,
    mcqs, mcqReviews, status, activeCard,
    userAnswer, setUserAnswer, showAnswerKey, setShowAnswerKey,
    aiCritique,
    cardFilterTag, sessionRatings, practiceTotal: practiceQueue.length, reviewPending, critiquePending,
    providerCheckResults, providerCheckPending,
    dashboard,
    sprintSession, sprintResult,
    diagnosticSession, diagnosticResult,
    mcqPracticeSession, mcqPracticeResult,
    handleSaveSettings, handlePingProviders, handleSyncNotion,
    handleGenerateDrafts, handleGenerateForNotes, handleGenerateAllDrafts, handleGenerateMoreMCQs,
    handleApproveDraft, handleRejectDraft,
    handleRequestCritique, handleSubmitReview,
    handleCardFilterChange,
    handleSetInterviewDate, handleTagClick, handleDrillLapses,
    handleStartSprint, handleCompleteSprint, handleExitSprint,
    handleStartDiagnostic, handleCompleteDiagnostic, handleExitDiagnostic, handleDrillTags,
    handleStartMcqPractice, handleCompleteMcqPractice, handleChangeMcqPracticeTopic, handleExitMcqPractice,
    loadState, loadDashboard,
  };
}
