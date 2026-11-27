import { useCallback, useEffect, useMemo, useState } from 'react';
import { BottomStepNav } from './components/BottomStepNav';
import { GrowthMapView } from './components/GrowthMapView';
import { RecordsView } from './components/RecordsView';
import { StartScreen } from './components/StartScreen';
import { StepDraft } from './components/StepDraft';
import { StepFinish } from './components/StepFinish';
import { StepHint } from './components/StepHint';
import { StepPlan } from './components/StepPlan';
import { StepRewrite } from './components/StepRewrite';
import { TopBar } from './components/TopBar';
import { TOPICS } from './data/topics';
import type {
  AppScreen,
  BuddyStyleId,
  CoachFeedback,
  CoachingMode,
  FinishSummaryResult,
  OutlineDraft,
  PlanAnswers,
  ReflectionAnswers,
  RewriteCheckResult,
  SkillArea,
  StudentProgress,
  WordBankItem,
  WritingLevel,
  WritingRecord,
} from './types';
import { detectPii } from './utils/privacyCheck';
import {
  EMPTY_OUTLINE,
  EMPTY_PLAN,
  EMPTY_REFLECTION,
  getTodayLocalDate,
  loadDraftState,
  loadLocalProgress,
  loadWritingRecords,
  saveDraftState,
  saveLocalProgress,
  saveWritingRecords,
} from './utils/storage';

function evaluateBadges(
  progress: StudentProgress,
  allTopics: typeof TOPICS,
  hasCompletedRevision: boolean,
  hasCompletedPlanAndOutline: boolean
): string[] {
  const next = new Set(progress.unlockedBadges);
  if (progress.completedQuestIds.length >= 1) {
    next.add('first-writing');
  }
  if (hasCompletedRevision) {
    next.add('revision-explorer');
  }
  const totalSavedWords = Object.values(progress.savedWordIdsByTopic).reduce(
    (sum, ids) => sum + ids.length,
    0
  );
  if (totalSavedWords >= 5) {
    next.add('vocabulary-collector');
  }
  if (hasCompletedPlanAndOutline) {
    next.add('idea-builder');
  }
  if (progress.activityDates.length >= 3) {
    next.add('writing-streak');
  }
  const completedCategories = new Set(
    progress.completedQuestIds
      .map((id) => allTopics.find((t) => t.id === id)?.questCategory)
      .filter(Boolean)
  );
  if (
    completedCategories.has('daily') &&
    completedCategories.has('challenge') &&
    completedCategories.has('creative')
  ) {
    next.add('quest-master');
  }
  return Array.from(next);
}

export default function App() {
  const initialDraft = useMemo(() => loadDraftState(), []);
  const initialProgress = useMemo(() => loadLocalProgress(), []);
  const initialRecords = useMemo(() => loadWritingRecords(), []);

  const [screen, setScreen] = useState<AppScreen>('start');
  const [selectedTopicId, setSelectedTopicId] = useState<string>(
    initialDraft?.topicId && TOPICS.some((t) => t.id === initialDraft.topicId)
      ? initialDraft.topicId
      : TOPICS[0].id
  );
  const [startingLevel, setStartingLevel] = useState<WritingLevel>(
    initialDraft?.startingLevel || initialProgress.currentLevel || 1
  );
  const [currentLevel, setCurrentLevel] = useState<WritingLevel>(initialProgress.currentLevel || 1);

  // Local student progress & saved records (localStorage + in-memory fallback)
  const [progress, setProgress] = useState<StudentProgress>(initialProgress);
  const [records, setRecords] = useState<WritingRecord[]>(initialRecords);

  // Writing flow state (auto-saved & preserved across Back/Next transitions)
  const [plan, setPlan] = useState<PlanAnswers>(initialDraft?.plan || EMPTY_PLAN);
  const [outline, setOutline] = useState<OutlineDraft>(initialDraft?.outline || EMPTY_OUTLINE);
  const [draft, setDraft] = useState(initialDraft?.draft || '');
  const [rewrittenText, setRewrittenText] = useState(initialDraft?.rewrittenText || '');
  const [coachingMode, setCoachingMode] = useState<CoachingMode>(initialDraft?.coachingMode || 'grammar');
  const [feedback, setFeedback] = useState<CoachFeedback | null>(null);
  const [hintStepsOpened, setHintStepsOpened] = useState<number[]>([]);
  const [rewriteResult, setRewriteResult] = useState<RewriteCheckResult | null>(null);
  const [studentNote, setStudentNote] = useState(initialDraft?.studentNote || '');
  const [reflection, setReflection] = useState<ReflectionAnswers>(initialDraft?.reflection || EMPTY_REFLECTION);
  const [finishSummary, setFinishSummary] = useState<FinishSummaryResult | null>(null);

  // Per-session XP milestones so repeated clicks never award duplicate XP
  const [sessionXpMilestones, setSessionXpMilestones] = useState<string[]>([]);
  const [sessionXpEarned, setSessionXpEarned] = useState(0);

  // Loading & error states
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [checkingRewrite, setCheckingRewrite] = useState(false);
  const [loadingFinishSummary, setLoadingFinishSummary] = useState(false);
  const [draftPrivacyError, setDraftPrivacyError] = useState<string | null>(null);
  const [rewritePrivacyError, setRewritePrivacyError] = useState<string | null>(null);
  const [savedRecord, setSavedRecord] = useState(false);

  const selectedTopic = TOPICS.find((t) => t.id === selectedTopicId) || TOPICS[0];

  const customWordsForTopic = progress.customWordsByTopic[selectedTopic.id] || [];
  const savedWordIdsForTopic = progress.savedWordIdsByTopic[selectedTopic.id] || [];
  const savedWordsForTopic: WordBankItem[] = [
    ...selectedTopic.wordBank,
    ...customWordsForTopic,
  ].filter((w) => savedWordIdsForTopic.includes(w.id));

  // Auto-save active writing work locally
  useEffect(() => {
    saveDraftState({
      topicId: selectedTopic.id,
      startingLevel,
      plan,
      outline,
      draft,
      rewrittenText,
      coachingMode,
      studentNote,
      reflection,
    });
  }, [selectedTopic.id, startingLevel, plan, outline, draft, rewrittenText, coachingMode, studentNote, reflection]);

  const updateProgress = useCallback((updater: (prev: StudentProgress) => StudentProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveLocalProgress(next);
      return next;
    });
  }, []);

  const awardMilestoneXp = useCallback(
    (
      milestoneKey: string,
      xpAmount: number,
      skillBump?: SkillArea,
      extra?: { revisionCompleted?: boolean; planCompleted?: boolean }
    ) => {
      if (sessionXpMilestones.includes(milestoneKey)) return;
      setSessionXpMilestones((prev) => [...prev, milestoneKey]);
      setSessionXpEarned((prev) => prev + xpAmount);

      updateProgress((prev) => {
        const today = getTodayLocalDate();
        const activityDates = prev.activityDates.includes(today)
          ? prev.activityDates
          : [...prev.activityDates, today];
        const nextSkills = { ...prev.skillCounts };
        if (skillBump) {
          nextSkills[skillBump] = (nextSkills[skillBump] || 0) + 1;
        }
        const updated: StudentProgress = {
          ...prev,
          xp: prev.xp + xpAmount,
          activityDates,
          skillCounts: nextSkills,
        };
        updated.unlockedBadges = evaluateBadges(
          updated,
          TOPICS,
          Boolean(extra?.revisionCompleted),
          Boolean(extra?.planCompleted)
        );
        return updated;
      });
    },
    [sessionXpMilestones, updateProgress]
  );

  function resetCurrentTopicSession(newTopicId: string, nextStartingLevel: WritingLevel) {
    setSelectedTopicId(newTopicId);
    setStartingLevel(nextStartingLevel);
    setCurrentLevel(nextStartingLevel);
    setPlan(EMPTY_PLAN);
    setOutline(EMPTY_OUTLINE);
    setDraft('');
    setRewrittenText('');
    setFeedback(null);
    setHintStepsOpened([]);
    setRewriteResult(null);
    setStudentNote('');
    setReflection(EMPTY_REFLECTION);
    setFinishSummary(null);
    setSessionXpMilestones([]);
    setSessionXpEarned(0);
    setSavedRecord(false);
    setDraftPrivacyError(null);
    setRewritePrivacyError(null);
  }

  function handleSelectTopic(topicId: string) {
    if (topicId === selectedTopicId) return;
    resetCurrentTopicSession(topicId, currentLevel);
  }

  function handleStartQuestImmediately(topicId: string) {
    if (topicId !== selectedTopicId) {
      resetCurrentTopicSession(topicId, currentLevel);
    }
    setScreen('plan');
  }

  function handleSelectLevel(lvl: WritingLevel) {
    setStartingLevel(lvl);
    setCurrentLevel(lvl);
    updateProgress((prev) => ({ ...prev, currentLevel: lvl }));
  }

  function handleToggleSaveWord(wordId: string) {
    updateProgress((prev) => {
      const existingIds = prev.savedWordIdsByTopic[selectedTopic.id] || [];
      const nextIds = existingIds.includes(wordId)
        ? existingIds.filter((id) => id !== wordId)
        : [...existingIds, wordId];
      const nextProgress: StudentProgress = {
        ...prev,
        savedWordIdsByTopic: {
          ...prev.savedWordIdsByTopic,
          [selectedTopic.id]: nextIds,
        },
        skillCounts: {
          ...prev.skillCounts,
          vocabulary: !existingIds.includes(wordId)
            ? (prev.skillCounts.vocabulary || 0) + 1
            : prev.skillCounts.vocabulary || 0,
        },
      };
      nextProgress.unlockedBadges = evaluateBadges(nextProgress, TOPICS, false, false);
      return nextProgress;
    });
  }

  function handleAddCustomWord(word: string, korean: string) {
    const newItem: WordBankItem = {
      id: `custom-${Date.now()}`,
      word,
      korean,
      example: '',
      isCustom: true,
    };
    updateProgress((prev) => {
      const existingCustom = prev.customWordsByTopic[selectedTopic.id] || [];
      const existingSaved = prev.savedWordIdsByTopic[selectedTopic.id] || [];
      const nextProgress: StudentProgress = {
        ...prev,
        customWordsByTopic: {
          ...prev.customWordsByTopic,
          [selectedTopic.id]: [...existingCustom, newItem],
        },
        savedWordIdsByTopic: {
          ...prev.savedWordIdsByTopic,
          [selectedTopic.id]: [...existingSaved, newItem.id],
        },
        skillCounts: {
          ...prev.skillCounts,
          vocabulary: (prev.skillCounts.vocabulary || 0) + 1,
        },
      };
      nextProgress.unlockedBadges = evaluateBadges(nextProgress, TOPICS, false, false);
      return nextProgress;
    });
  }

  function handlePlanNext() {
    const brainstormCount = [plan.what, plan.where, plan.whoWith, plan.feeling].filter((v) => v.trim()).length;
    const outlineCount = [outline.introduction, outline.details, outline.conclusion].filter((v) => v.trim()).length;
    if (brainstormCount >= 2) {
      awardMilestoneXp('plan-brainstorm', 10, 'ideas', {
        planCompleted: brainstormCount === 4 && outlineCount >= 2,
      });
    }
    if (outlineCount >= 2) {
      awardMilestoneXp('plan-outline', 5, 'structure', {
        planCompleted: brainstormCount === 4 && outlineCount >= 2,
      });
    }
    setScreen('draft');
  }

  async function requestCoachFeedback(requestedMode?: CoachingMode) {
    setDraftPrivacyError(null);
    const trimmed = draft.trim();
    if (!trimmed) {
      setDraftPrivacyError('Please write at least one sentence before going to AI Coach.');
      return;
    }

    const pii = detectPii(trimmed);
    if (pii.hasPii) {
      setDraftPrivacyError(pii.message);
      return;
    }

    setFeedbackLoading(true);
    try {
      const res = await fetch('/api/coach/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          draft: trimmed,
          topicTitle: selectedTopic.title,
          level: startingLevel,
          requestedMode,
        }),
      });
      const data = (await res.json()) as CoachFeedback & { error?: string; message?: string };

      if (!res.ok) {
        if (data.error === 'PII_DETECTED') {
          setDraftPrivacyError(data.message || 'Please do not write your real name or school. Rewrite without them.');
          return;
        }
        throw new Error(data.error || 'Feedback request failed');
      }

      setFeedback(data);
      setCoachingMode(data.mode);
      if (!rewrittenText.trim()) {
        setRewrittenText(trimmed);
      }
      awardMilestoneXp('draft-complete', 15);
      setScreen('hint');
    } catch {
      const fallbackMode: CoachingMode = requestedMode || coachingMode || 'grammar';
      setFeedback({
        mode: fallbackMode,
        recommendedMode: fallbackMode,
        recommendationReason: 'Buddy prepared a helpful single-point hint for your draft.',
        highlightedSentence: trimmed.split(/(?<=[.!?])\s+/)[0] || trimmed,
        praise: 'You wrote clear ideas for your topic. Good start!',
        fix: 'Look closely at your first or second sentence.',
        question: 'Can you add one small detail using "because" or "so"?',
        koreanPraise: '주제에 맞는 좋은 생각을 잘 썼어요!',
        koreanFix: '첫 번째나 두 번째 문장을 다시 천천히 살펴보세요.',
        koreanQuestion: '"because"나 "so"를 써서 이유나 결과를 한 번 더해 볼까요?',
        hint1: `Look at this part: "${trimmed.split(/(?<=[.!?])\s+/)[0] || trimmed}"`,
        hint2: 'What detail about when, where, or why can you add?',
        hint3: 'Look at a different sentence: "I like reading because it is fun." What pattern do you see?',
        koreanHint1: '이 문장을 다시 읽어 보세요.',
        koreanHint2: '언제, 어디서, 왜에 대한 설명을 한 단어 더 넣어 볼까요?',
        koreanHint3: '다른 예시 문장: "I like reading because it is fun." 어떤 연결어가 쓰였나요?',
        isFallback: true,
      });
      if (!rewrittenText.trim()) {
        setRewrittenText(trimmed);
      }
      awardMilestoneXp('draft-complete', 15);
      setScreen('hint');
    } finally {
      setFeedbackLoading(false);
    }
  }

  function handleOpenHint(step: number) {
    if (step === 2 && !hintStepsOpened.includes(1)) return;
    if (step === 3 && !hintStepsOpened.includes(2)) return;
    setHintStepsOpened((prev) => (prev.includes(step) ? prev : [...prev, step]));
  }

  async function handleCheckRewrite() {
    setRewritePrivacyError(null);
    const trimmedRewrite = rewrittenText.trim();
    if (!trimmedRewrite) return;

    const pii = detectPii(trimmedRewrite);
    if (pii.hasPii) {
      setRewritePrivacyError(pii.message);
      return;
    }

    setCheckingRewrite(true);
    const modeToSkill: Record<CoachingMode, SkillArea> = {
      grammar: 'grammar',
      vocabulary: 'vocabulary',
      idea: 'ideas',
      structure: 'structure',
    };

    try {
      const res = await fetch('/api/coach/check-rewrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstDraft: draft.trim(),
          rewrittenText: trimmedRewrite,
          fixPoint: feedback?.fix || '',
          question: feedback?.question || '',
          currentLevel: startingLevel,
          hintsUsed: hintStepsOpened.length,
          mode: feedback?.mode || coachingMode,
        }),
      });
      const data = (await res.json()) as RewriteCheckResult & { error?: string; message?: string };
      if (!res.ok) {
        if (data.error === 'PII_DETECTED') {
          setRewritePrivacyError(data.message || 'Please do not write your real name or school. Rewrite without them.');
          return;
        }
        throw new Error(data.error || 'Check rewrite failed');
      }
      setRewriteResult(data);
      setCurrentLevel(data.nextLevel);
      updateProgress((prev) => ({ ...prev, currentLevel: data.nextLevel }));

      if (draft.trim() !== trimmedRewrite) {
        awardMilestoneXp('rewrite-revised', 15, modeToSkill[feedback?.mode || coachingMode], {
          revisionCompleted: true,
        });
      }
    } catch {
      const changed = draft.trim() !== trimmedRewrite;
      const nextLvl: WritingLevel =
        changed && hintStepsOpened.length <= 1 && startingLevel < 3
          ? ((startingLevel + 1) as WritingLevel)
          : !changed && hintStepsOpened.length >= 2 && startingLevel > 1
          ? ((startingLevel - 1) as WritingLevel)
          : startingLevel;
      setRewriteResult({
        fixed: changed,
        feedback: changed ? 'Nice revision! You improved your writing.' : 'Try changing one sentence using the hints.',
        koreanFeedback: changed ? '문장을 스스로 잘 고쳤어요!' : '힌트를 보고 한 문장을 고쳐 보세요.',
        nextLevel: nextLvl,
        levelChangeDirection: nextLvl > startingLevel ? 'up' : nextLvl < startingLevel ? 'down' : 'same',
        levelChangeReason: `Next quest level: Level ${nextLvl}.`,
        isFallback: true,
      });
      setCurrentLevel(nextLvl);
      updateProgress((prev) => ({ ...prev, currentLevel: nextLvl }));
      if (changed) {
        awardMilestoneXp('rewrite-revised', 15, modeToSkill[feedback?.mode || coachingMode], {
          revisionCompleted: true,
        });
      }
    } finally {
      setCheckingRewrite(false);
    }
  }

  async function handleRewriteNext() {
    setRewritePrivacyError(null);
    const trimmedFinal = rewrittenText.trim() || draft.trim();
    const pii = detectPii(trimmedFinal);
    if (pii.hasPii) {
      setRewritePrivacyError(pii.message);
      return;
    }

    setScreen('finish');
    setLoadingFinishSummary(true);
    try {
      const res = await fetch('/api/coach/finish-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstDraft: draft.trim(),
          finalText: trimmedFinal,
          topicTitle: selectedTopic.title,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as FinishSummaryResult;
        setFinishSummary(data);
      }
    } catch {
      setFinishSummary({
        summary: 'You worked through every step and improved your paragraph. Great job!',
        koreanSummary: '모든 글쓰기 단계를 차근차근 완주하고 글을 발전시켰어요!',
        isFallback: true,
      });
    } finally {
      setLoadingFinishSummary(false);
    }
  }

  function handleSaveRecord() {
    const hintsUsed = hintStepsOpened.length;
    const aiHelpedSummary =
      hintsUsed === 0
        ? `1 feedback point (${coachingMode}) · 0 extra hints · Level ${startingLevel} → ${currentLevel}`
        : `1 feedback point (${coachingMode}) · ${hintsUsed} hint(s) (Hint ${hintStepsOpened
            .slice()
            .sort((a, b) => a - b)
            .join(', ')}) · Level ${startingLevel} → ${currentLevel}`;

    const hasReflection =
      Boolean(reflection.improved.trim()) ||
      Boolean(reflection.newWord.trim()) ||
      Boolean(reflection.difficult.trim()) ||
      Boolean(reflection.nextGoal.trim());
    const questBonusXp = selectedTopic.xpReward + (hasReflection ? 15 : 0);
    const totalSessionXp = sessionXpEarned + questBonusXp;

    const newRecord: WritingRecord = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `rec-${Date.now()}`,
      date: new Date().toISOString(),
      topicId: selectedTopic.id,
      topicTitle: selectedTopic.title,
      questCategory: selectedTopic.questCategory,
      coachingMode,
      startingLevel,
      endingLevel: currentLevel,
      hintsUsed,
      hintStepsOpened,
      firstDraft: draft.trim(),
      finalText: rewrittenText.trim() || draft.trim(),
      studentNote: reflection.improved.trim() || studentNote.trim(),
      reflection,
      aiHelpedSummary,
      aiImprovementSummary: finishSummary?.summary,
      xpEarned: totalSessionXp,
      wordBankCount: savedWordsForTopic.length,
    };

    setRecords((prev) => {
      const nextRecords = [newRecord, ...prev];
      saveWritingRecords(nextRecords);
      return nextRecords;
    });

    setSavedRecord(true);
    if (!sessionXpMilestones.includes('quest-saved')) {
      setSessionXpMilestones((prev) => [...prev, 'quest-saved']);
      setSessionXpEarned((prev) => prev + questBonusXp);
      updateProgress((prev) => {
        const today = getTodayLocalDate();
        const activityDates = prev.activityDates.includes(today)
          ? prev.activityDates
          : [...prev.activityDates, today];
        const completedQuestIds = prev.completedQuestIds.includes(selectedTopic.id)
          ? prev.completedQuestIds
          : [...prev.completedQuestIds, selectedTopic.id];
        const next: StudentProgress = {
          ...prev,
          xp: prev.xp + questBonusXp,
          currentLevel,
          completedQuestIds,
          activityDates,
        };
        next.unlockedBadges = evaluateBadges(
          next,
          TOPICS,
          draft.trim() !== (rewrittenText.trim() || draft.trim()),
          Boolean(plan.what.trim() && outline.introduction.trim())
        );
        return next;
      });
    }
  }

  function handleStartNextTopic() {
    const currentIndex = TOPICS.findIndex((t) => t.id === selectedTopicId);
    const nextTopic = TOPICS[(currentIndex + 1) % TOPICS.length];
    resetCurrentTopicSession(nextTopic.id, currentLevel);
    setScreen('plan');
  }

  function handleSelectBuddyStyle(styleId: BuddyStyleId) {
    updateProgress((prev) => ({ ...prev, selectedBuddyStyle: styleId }));
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        currentScreen={screen}
        currentLevel={currentLevel}
        xp={progress.xp}
        onGoHome={() => setScreen('start')}
        onNavigate={setScreen}
      />

      <div className="flex-1">
        {screen === 'start' && (
          <StartScreen
            topics={TOPICS}
            selectedTopicId={selectedTopic.id}
            onSelectTopic={handleSelectTopic}
            currentLevel={currentLevel}
            onSelectLevel={handleSelectLevel}
            progress={progress}
            records={records}
            onStartWriting={() => setScreen('plan')}
            onStartDailyQuest={handleStartQuestImmediately}
            onOpenGrowth={() => setScreen('growth')}
            onOpenRecords={() => setScreen('records')}
            hasInProgressDraft={Boolean(draft.trim() || plan.what.trim())}
          />
        )}

        {screen === 'plan' && (
          <StepPlan
            topic={selectedTopic}
            plan={plan}
            onChangePlan={setPlan}
            outline={outline}
            onChangeOutline={setOutline}
            savedWordIds={savedWordIdsForTopic}
            customWords={customWordsForTopic}
            onToggleSaveWord={handleToggleSaveWord}
            onAddCustomWord={handleAddCustomWord}
          />
        )}

        {screen === 'draft' && (
          <StepDraft
            topic={selectedTopic}
            level={startingLevel}
            plan={plan}
            outline={outline}
            savedWords={savedWordsForTopic}
            draft={draft}
            onChangeDraft={(val) => {
              setDraft(val);
              if (draftPrivacyError) setDraftPrivacyError(null);
            }}
            privacyError={draftPrivacyError}
          />
        )}

        {screen === 'hint' && feedback && (
          <StepHint
            topic={selectedTopic}
            draft={draft}
            feedback={feedback}
            progress={progress}
            selectedMode={coachingMode}
            onSelectMode={(mode) => {
              setCoachingMode(mode);
              void requestCoachFeedback(mode);
            }}
            loadingMode={feedbackLoading}
          />
        )}

        {screen === 'rewrite' && feedback && (
          <StepRewrite
            topic={selectedTopic}
            level={startingLevel}
            firstDraft={draft}
            rewrittenText={rewrittenText}
            onChangeRewrite={(val) => {
              setRewrittenText(val);
              if (rewritePrivacyError) setRewritePrivacyError(null);
            }}
            feedback={feedback}
            savedWords={savedWordsForTopic}
            hintStepsOpened={hintStepsOpened}
            onOpenHint={handleOpenHint}
            rewriteResult={rewriteResult}
            onCheckRewrite={() => void handleCheckRewrite()}
            checking={checkingRewrite}
            privacyError={rewritePrivacyError}
          />
        )}

        {screen === 'finish' && (
          <StepFinish
            topic={selectedTopic}
            startingLevel={startingLevel}
            endingLevel={currentLevel}
            firstDraft={draft}
            finalText={rewrittenText.trim() || draft.trim()}
            hintStepsOpened={hintStepsOpened}
            reflection={reflection}
            onChangeReflection={setReflection}
            aiSummary={finishSummary}
            loadingSummary={loadingFinishSummary}
            progress={progress}
            sessionXpEarned={sessionXpEarned}
            onSaveRecord={handleSaveRecord}
            saved={savedRecord}
            onViewRecords={() => setScreen('records')}
            onOpenGrowth={() => setScreen('growth')}
            onStartNextTopic={handleStartNextTopic}
          />
        )}

        {screen === 'growth' && (
          <GrowthMapView
            progress={progress}
            records={records}
            topics={TOPICS}
            onSelectBuddyStyle={handleSelectBuddyStyle}
            onStartSuggestedQuest={handleStartQuestImmediately}
          />
        )}

        {screen === 'records' && (
          <RecordsView
            records={records}
            onStartWriting={() => setScreen('start')}
          />
        )}
      </div>

      {/* Bottom navigation bar for Steps */}
      {screen === 'plan' && (
        <BottomStepNav
          onBack={() => setScreen('start')}
          backLabel="Home"
          onNext={handlePlanNext}
          nextLabel="Next: Draft"
        />
      )}

      {screen === 'draft' && (
        <BottomStepNav
          onBack={() => setScreen('plan')}
          onNext={() => void requestCoachFeedback()}
          nextLabel="Next: AI Coach"
          nextLoading={feedbackLoading}
          nextDisabled={detectPii(draft).hasPii}
        />
      )}

      {screen === 'hint' && (
        <BottomStepNav
          onBack={() => setScreen('draft')}
          onNext={() => setScreen('rewrite')}
          nextLabel="Next: Rewrite"
        />
      )}

      {screen === 'rewrite' && (
        <BottomStepNav
          onBack={() => setScreen('hint')}
          onNext={() => void handleRewriteNext()}
          nextLabel="Next: Finish"
          nextDisabled={detectPii(rewrittenText).hasPii || !rewrittenText.trim()}
        />
      )}

      {screen === 'finish' && (
        <BottomStepNav
          onBack={() => setScreen('rewrite')}
          onNext={() => setScreen('growth')}
          nextLabel="Next: Growth Map"
        />
      )}
    </div>
  );
}
