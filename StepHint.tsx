import { useState } from 'react';
import { AlertCircle, BookA, CheckCircle2, Languages, Layers, Lightbulb, SpellCheck } from 'lucide-react';
import type { CoachFeedback, CoachingMode, StudentProgress, Topic } from '../types';
import { BuddyAvatar } from './BuddyAvatar';

interface StepHintProps {
  topic: Topic;
  draft: string;
  feedback: CoachFeedback;
  progress: StudentProgress;
  selectedMode: CoachingMode;
  onSelectMode: (mode: CoachingMode) => void;
  loadingMode: boolean;
}

export function renderHighlightedDraft(draft: string, target: string) {
  const cleanTarget = target.trim();
  if (!cleanTarget) {
    return <span>{draft}</span>;
  }
  const idx = draft.indexOf(cleanTarget);
  if (idx === -1) {
    return <span>{draft}</span>;
  }
  const before = draft.slice(0, idx);
  const match = draft.slice(idx, idx + cleanTarget.length);
  const after = draft.slice(idx + cleanTarget.length);
  return (
    <>
      <span>{before}</span>
      <mark className="bg-amber-100 text-slate-900 underline decoration-amber-500 decoration-2 underline-offset-4 rounded px-1 py-0.5">
        {match}
      </mark>
      <span>{after}</span>
    </>
  );
}

const COACHING_MODES: Array<{
  id: CoachingMode;
  label: string;
  korean: string;
  icon: typeof SpellCheck;
}> = [
  { id: 'grammar', label: 'Grammar', korean: '문법', icon: SpellCheck },
  { id: 'vocabulary', label: 'Vocabulary', korean: '어휘', icon: BookA },
  { id: 'idea', label: 'Ideas', korean: '내용', icon: Lightbulb },
  { id: 'structure', label: 'Structure', korean: '구조', icon: Layers },
];

export function StepHint({
  topic,
  draft,
  feedback,
  progress,
  selectedMode,
  onSelectMode,
  loadingMode,
}: StepHintProps) {
  const [showKorean, setShowKorean] = useState(false);

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-10 space-y-5">
      <div>
        <p className="text-xs font-medium text-teal-700">Step 3 · AI Coach ({topic.title})</p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
          Choose your Buddy Coach mode
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Buddy focuses on one improvement at a time so you can revise independently.
        </p>
      </div>

      {/* Four Specialized Coaching Mode Selector */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {COACHING_MODES.map((mode) => {
            const Icon = mode.icon;
            const isActive = selectedMode === mode.id;
            const isRecommended = feedback.recommendedMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                disabled={loadingMode}
                onClick={() => onSelectMode(mode.id)}
                className={`min-h-[54px] p-2.5 rounded-xl border text-left transition-all flex items-center justify-between gap-2 cursor-pointer ${
                  isActive
                    ? 'border-teal-600 bg-teal-50 text-teal-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-teal-700' : 'text-slate-500'}`} />
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-semibold truncate">{mode.label}</div>
                    <div className="text-[11px] text-slate-500">{mode.korean}</div>
                  </div>
                </div>
                {isRecommended && (
                  <span className="text-[10px] font-semibold text-teal-700 shrink-0">Best</span>
                )}
              </button>
            );
          })}
        </div>

        {feedback.recommendationReason && (
          <p className="text-xs text-slate-600 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-teal-700 shrink-0" />
            <span>{feedback.recommendationReason}</span>
          </p>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Draft with One Highlighted Part */}
        <section className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-slate-900">Your Draft</h2>
            <span className="text-xs font-medium text-amber-800">Highlighted = Focus Area</span>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-base text-slate-800 leading-relaxed whitespace-pre-wrap">
            {renderHighlightedDraft(draft, feedback.highlightedSentence)}
          </div>
          {feedback.highlightedSentence && (
            <p className="text-xs text-slate-500">
              Focus sentence: <span className="font-medium text-slate-700">“{feedback.highlightedSentence}”</span>
            </p>
          )}
        </section>

        {/* Buddy AI Feedback Card */}
        <section className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <BuddyAvatar
                styleId={progress.selectedBuddyStyle}
                mood={loadingMode ? 'thinking' : 'happy'}
                size="sm"
              />
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Buddy ({COACHING_MODES.find((m) => m.id === feedback.mode)?.label} Coach)
                </h2>
                <p className="text-xs text-slate-500">1 Praise · 1 Fix · 1 Question</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowKorean((prev) => !prev)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showKorean
                  ? 'bg-teal-700 text-white border-teal-700'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Languages className="w-4 h-4" />
              <span>한국어 도움</span>
            </button>
          </div>

          {loadingMode ? (
            <div className="p-8 text-center text-sm text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
              Buddy is checking with {COACHING_MODES.find((m) => m.id === selectedMode)?.label} Coach...
            </div>
          ) : (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-teal-50/70 border border-teal-200">
                <p className="text-xs font-semibold text-teal-800">1. Praise</p>
                <p className="text-sm sm:text-base font-medium text-slate-900 mt-0.5">{feedback.praise}</p>
                {showKorean && <p className="text-xs sm:text-sm text-teal-900 mt-1.5">{feedback.koreanPraise}</p>}
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
                <p className="text-xs font-semibold text-amber-800">2. Fix</p>
                <p className="text-sm sm:text-base font-medium text-slate-900 mt-0.5">{feedback.fix}</p>
                {showKorean && <p className="text-xs sm:text-sm text-amber-900 mt-1.5">{feedback.koreanFix}</p>}
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-xs font-semibold text-slate-700">3. Question</p>
                <p className="text-sm sm:text-base font-medium text-slate-900 mt-0.5">{feedback.question}</p>
                {showKorean && <p className="text-xs sm:text-sm text-slate-700 mt-1.5">{feedback.koreanQuestion}</p>}
              </div>

              {feedback.vocabularyOptions && feedback.vocabularyOptions.length > 0 && (
                <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200 space-y-2">
                  <p className="text-xs font-semibold text-sky-900">Word Ideas (Choose one to try in Rewrite)</p>
                  <div className="space-y-1.5">
                    {feedback.vocabularyOptions.map((opt, idx) => (
                      <div key={idx} className="text-xs sm:text-sm text-slate-800">
                        <strong>{opt.word}</strong> ({opt.korean}) — {opt.tip}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="pt-2 border-t border-slate-100 flex items-start gap-2 text-xs text-slate-500">
            <AlertCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <div>
              <span>AI can be wrong. If you are not sure, check a dictionary or textbook.</span>
              {feedback.isFallback && (
                <span className="block text-amber-700 mt-0.5">
                  Prepared guide hint shown (offline or busy mode).
                </span>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
