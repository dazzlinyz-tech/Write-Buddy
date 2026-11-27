import { useState } from 'react';
import { motion } from 'motion/react';
import { BookOpen, CheckCircle2, Eye, EyeOff, RotateCcw, Save, Sparkles, TrendingUp } from 'lucide-react';
import type {
  FinishSummaryResult,
  ReflectionAnswers,
  StudentProgress,
  Topic,
  WritingLevel,
} from '../types';
import { computeWordDiff } from '../utils/textDiff';
import { BuddyAvatar } from './BuddyAvatar';

interface StepFinishProps {
  topic: Topic;
  startingLevel: WritingLevel;
  endingLevel: WritingLevel;
  firstDraft: string;
  finalText: string;
  hintStepsOpened: number[];
  reflection: ReflectionAnswers;
  onChangeReflection: (updated: ReflectionAnswers) => void;
  aiSummary: FinishSummaryResult | null;
  loadingSummary: boolean;
  progress: StudentProgress;
  sessionXpEarned: number;
  onSaveRecord: () => void;
  saved: boolean;
  onViewRecords: () => void;
  onOpenGrowth: () => void;
  onStartNextTopic: () => void;
}

export function StepFinish({
  topic,
  startingLevel,
  endingLevel,
  firstDraft,
  finalText,
  hintStepsOpened,
  reflection,
  onChangeReflection,
  aiSummary,
  loadingSummary,
  progress,
  sessionXpEarned,
  onSaveRecord,
  saved,
  onViewRecords,
  onOpenGrowth,
  onStartNextTopic,
}: StepFinishProps) {
  const [showSample, setShowSample] = useState(false);
  const [highlightChanges, setHighlightChanges] = useState(true);

  const hintsUsed = hintStepsOpened.length;
  const diffSegments = computeWordDiff(firstDraft, finalText);

  const aiHelpedText =
    hintsUsed === 0
      ? `Buddy gave 1 feedback point. Used 0 extra hints (Level ${startingLevel} → Level ${endingLevel}).`
      : `Buddy gave 1 feedback point and ${hintsUsed} hint(s) (Hint ${hintStepsOpened
          .slice()
          .sort((a, b) => a - b)
          .join(', ')}) at Level ${startingLevel} → Level ${endingLevel}.`;

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-10 space-y-6">
      <div>
        <p className="text-xs font-medium text-teal-700">Step 5 · Finish ({topic.title})</p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
          Final Draft, Changes & Reflection
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Compare your first draft with your final writing, reflect on what you learned, and save!
        </p>
      </div>

      {/* Positive AI Improvement Summary */}
      <section className="bg-white rounded-2xl border border-teal-200 p-5 flex items-start gap-4">
        <BuddyAvatar
          styleId={progress.selectedBuddyStyle}
          mood={saved ? 'celebrating' : 'happy'}
          size="md"
        />
        <div className="space-y-1 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-teal-900">
              Buddy’s Improvement Note
            </h2>
            <span className="font-mono text-xs font-semibold text-amber-700 tabular-nums">
              +{sessionXpEarned} XP earned so far
            </span>
          </div>
          {loadingSummary ? (
            <p className="text-sm text-slate-500">Buddy is reading your revision...</p>
          ) : (
            <>
              <p className="text-sm sm:text-base font-medium text-slate-900">
                {aiSummary?.summary || 'You completed your draft and revised carefully. Great job!'}
              </p>
              {aiSummary?.koreanSummary && (
                <p className="text-xs sm:text-sm text-slate-600">{aiSummary.koreanSummary}</p>
              )}
            </>
          )}
        </div>
      </section>

      {/* Before / After Comparison with Highlighted Changes */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-slate-900">
            Before & After Comparison
          </h2>
          <button
            type="button"
            onClick={() => setHighlightChanges((prev) => !prev)}
            className="min-h-[36px] px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {highlightChanges ? 'Hide word highlights' : 'Highlight changes'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-slate-800">Before (First Draft)</h3>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                Level {startingLevel}
              </span>
            </div>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-wrap bg-slate-50 rounded-xl p-4 border border-slate-200">
              {firstDraft}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-teal-200 p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-teal-900">After (Final Writing)</h3>
              <span className="font-mono text-xs text-teal-700 font-semibold tabular-nums">
                Level {endingLevel}
              </span>
            </div>
            <div className="text-sm sm:text-base text-slate-900 leading-relaxed whitespace-pre-wrap bg-teal-50/50 rounded-xl p-4 border border-teal-200">
              {highlightChanges ? (
                <>
                  {diffSegments.map((seg, idx) => {
                    if (seg.type === 'added') {
                      return (
                        <mark
                          key={idx}
                          className="bg-teal-100 text-teal-950 font-semibold px-1 rounded mx-0.5"
                        >
                          {seg.text}{' '}
                        </mark>
                      );
                    }
                    if (seg.type === 'removed') {
                      return (
                        <span key={idx} className="line-through text-slate-400 text-xs mx-0.5">
                          {seg.text}{' '}
                        </span>
                      );
                    }
                    return <span key={idx}>{seg.text} </span>;
                  })}
                </>
              ) : (
                finalText
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 4 Structured Reflection Questions + Save */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Self-Reflection (오늘의 성찰)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Answer these short questions to earn reflection XP and track your growth.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="ref-improved" className="block text-xs font-semibold text-slate-800 mb-1">
                1. What did I improve today?
              </label>
              <input
                id="ref-improved"
                type="text"
                maxLength={250}
                value={reflection.improved}
                onChange={(e) => onChangeReflection({ ...reflection, improved: e.target.value })}
                placeholder="e.g., Added a reason with because"
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-slate-50/40 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label htmlFor="ref-word" className="block text-xs font-semibold text-slate-800 mb-1">
                2. What new word did I learn?
              </label>
              <input
                id="ref-word"
                type="text"
                maxLength={150}
                value={reflection.newWord}
                onChange={(e) => onChangeReflection({ ...reflection, newWord: e.target.value })}
                placeholder="e.g., creative, relaxed"
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-slate-50/40 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label htmlFor="ref-difficult" className="block text-xs font-semibold text-slate-800 mb-1">
                3. What was difficult?
              </label>
              <input
                id="ref-difficult"
                type="text"
                maxLength={250}
                value={reflection.difficult}
                onChange={(e) => onChangeReflection({ ...reflection, difficult: e.target.value })}
                placeholder="e.g., Choosing the right verb form"
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-slate-50/40 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label htmlFor="ref-next" className="block text-xs font-semibold text-slate-800 mb-1">
                4. What do I want to try next time?
              </label>
              <input
                id="ref-next"
                type="text"
                maxLength={250}
                value={reflection.nextGoal}
                onChange={(e) => onChangeReflection({ ...reflection, nextGoal: e.target.value })}
                placeholder="e.g., Write 6 sentences with 'so'"
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-slate-50/40 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <h3 className="text-xs font-semibold text-slate-700">AI helped me with (AI 도움 기록)</h3>
            <p className="text-xs sm:text-sm text-slate-800">{aiHelpedText}</p>
          </div>

          {!saved ? (
            <button
              type="button"
              onClick={onSaveRecord}
              className="w-full min-h-[48px] px-5 rounded-xl bg-teal-700 text-white font-semibold text-sm sm:text-base hover:bg-teal-800 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Complete Quest & Save (+{topic.xpReward} XP)</span>
            </button>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25 }}
              className="p-4 rounded-xl bg-teal-50 border border-teal-200 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 text-teal-900 font-semibold text-sm">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-teal-700" />
                  <span>Quest Complete! Saved to My Records & Growth Map.</span>
                </div>
                <span className="font-mono text-xs text-amber-700 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>+{topic.xpReward} XP</span>
                </span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={onOpenGrowth}
                  className="min-h-[44px] px-4 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <TrendingUp className="w-4 h-4" />
                  <span>View Growth Map</span>
                </button>
                <button
                  type="button"
                  onClick={onViewRecords}
                  className="min-h-[44px] px-4 rounded-xl border border-teal-600 bg-white text-teal-800 text-sm font-semibold hover:bg-teal-50 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Revision History</span>
                </button>
                <button
                  type="button"
                  onClick={onStartNextTopic}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Next Quest (Level {endingLevel})</span>
                </button>
              </div>
            </motion.div>
          )}
        </section>

        {/* See a sample (ONLY available at Finish!) */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">Sample Paragraph</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Now that you finished your own revision, compare with an A2 example for {topic.title}.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowSample((prev) => !prev)}
            className="w-full min-h-[44px] px-4 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {showSample ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            <span>{showSample ? 'Hide sample' : 'See a sample'}</span>
          </button>

          {showSample && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <p className="text-sm sm:text-base text-slate-900 leading-relaxed">{topic.sampleParagraph}</p>
              <p className="text-xs text-slate-600 pt-2 border-t border-slate-200">{topic.sampleKoreanNote}</p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
