'use client';

import { ReactNode } from 'react';
import Sidebar, { FOCUS_VIEWS } from '@/components/Sidebar';
import ProgressFab from '@/components/ProgressFab';
import { dailyProgress } from '@/lib/daily-progress';
import Toast from '@/components/ui/Toast';
import OpenRecallView from '@/components/OpenRecallView';
import MCQPracticeView from '@/components/MCQPracticeView';
import McqTopicPracticeView from '@/components/McqTopicPracticeView';
import SprintView from '@/components/SprintView';
import RoadmapsView from '@/components/RoadmapsView';
import ChecklistView from '@/components/ChecklistView';
import DraftsView from '@/components/DraftsView';
import NotesView from '@/components/NotesView';
import HistoryView from '@/components/HistoryView';
import SettingsView from '@/components/SettingsView';
import DashboardView from '@/components/DashboardView';
import { useAppState, ViewType } from '@/hooks/useAppState';

export default function SPA() {
  const {
    view, setView, stats, notes, drafts, dueCards, reviews, settings,
    mcqs, mcqReviews, status, activeCard,
    userAnswer, setUserAnswer, showAnswerKey, setShowAnswerKey,
    aiCritique,
    cardFilterTag, sessionRatings, practiceTotal, reviewPending, critiquePending,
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
  } = useAppState();

  const views: Record<ViewType, ReactNode> = {
    dashboard: (
      <DashboardView
        dashboard={dashboard}
        onSetInterviewDate={handleSetInterviewDate}
        onStartPractice={() => {
          // The headline counts every due card, so drop any topic filter first.
          if (cardFilterTag) handleCardFilterChange(null);
          setView('practice');
        }}
        onTagClick={handleTagClick}
        onDrillLapses={handleDrillLapses}
        onStartSprint={handleStartSprint}
        onStartDiagnostic={handleStartDiagnostic}
        onRefresh={() => { loadState(); loadDashboard(); }}
      />
    ),
    practice: (
      <section className="practice-view view-enter" aria-labelledby="practice-title">
        <h1 id="practice-title" className="practice-title">Practice</h1>
        <OpenRecallView
          activeCard={activeCard}
          answer={{
            text: userAnswer,
            revealed: showAnswerKey,
            critique: aiCritique,
            onChange: setUserAnswer,
            onReveal: () => setShowAnswerKey(true),
          }}
          session={{
            total: practiceTotal,
            ratings: sessionRatings,
            dueCards,
            topic: cardFilterTag,
            onTopicChange: handleCardFilterChange,
          }}
          reviewPending={reviewPending}
          critiquePending={critiquePending}
          onCritique={handleRequestCritique}
          onReview={handleSubmitReview}
          onExit={() => setView('dashboard')}
        />
      </section>
    ),
    roadmaps: (
      <RoadmapsView notes={notes} onGenerate={handleGenerateDrafts} />
    ),
    checklist: <ChecklistView />,
    sprint: (
      <SprintView
        session={sprintSession}
        result={sprintResult}
        onStart={handleStartSprint}
        onComplete={handleCompleteSprint}
        onExit={handleExitSprint}
      />
    ),
    diagnostic: (
      <MCQPracticeView
        session={diagnosticSession}
        result={diagnosticResult}
        allMcqs={mcqs}
        onStart={handleStartDiagnostic}
        onComplete={handleCompleteDiagnostic}
        onDrillTags={handleDrillTags}
        onExit={handleExitDiagnostic}
      />
    ),
    mcqPractice: (
      <McqTopicPracticeView
        allMcqs={mcqs}
        session={mcqPracticeSession}
        result={mcqPracticeResult}
        onStart={handleStartMcqPractice}
        onComplete={handleCompleteMcqPractice}
        onChangeTopic={handleChangeMcqPracticeTopic}
        onExit={handleExitMcqPractice}
      />
    ),
    drafts: (
      <DraftsView
        drafts={drafts}
        notes={notes}
        onApprove={handleApproveDraft}
        onReject={handleRejectDraft}
        onGenerateMCQs={handleGenerateMoreMCQs}
      />
    ),
    notes: (
      <NotesView
        notes={notes}
        mcqs={mcqs}
        onGenerate={handleGenerateDrafts}
        onGenerateMany={handleGenerateForNotes}
        onGenerateAll={handleGenerateAllDrafts}
        onSync={handleSyncNotion}
      />
    ),
    history: <HistoryView reviews={reviews} mcqReviews={mcqReviews} />,
    settings: (
      <SettingsView
        settings={settings}
        onSave={handleSaveSettings}
        onPingProviders={handlePingProviders}
        providerCheckResults={providerCheckResults}
        providerCheckPending={providerCheckPending}
      />
    ),
  };

  const progress = dailyProgress(reviews, dueCards);

  return (
    <main className="shell">
      <Sidebar view={view} onViewChange={setView} draftCount={stats.draftCount} dueCount={dueCards.length} />
      <section className="content">
        <div className="main-panel">
          {status && <Toast message={status.message} isError={status.isError} />}
          {views[view]}
        </div>
        {!FOCUS_VIEWS.has(view) && view !== 'notes' && progress.total > 0 && (
          <ProgressFab {...progress} onClick={() => setView('practice')} />
        )}
      </section>
    </main>
  );
}
