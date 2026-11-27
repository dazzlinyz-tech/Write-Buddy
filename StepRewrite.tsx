import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Languages,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type {
  CoachFeedback,
  RewriteCheckResult,
  Topic,
  WordBankItem,
  WritingLevel,
} from '../types';
import { detectPii } from '../utils/privacyCheck';
import { renderHighlightedDraft } from './StepHint';

interface StepRewriteProps {
  topic: Topic;
  level: WritingLevel;
  firstDraft: string;
  rewrittenText: string;
  onChangeRewrite: (text: string) => void;
  feedback: CoachFeedback;
  savedWords: WordBankItem[];
  hintStepsOpened: number[];
  onOpenHint: (step: number) => void;
  rewriteResult: RewriteCheckResult | null;
  onCheckRewrite: () => void;
  checking: boolean;
  privacyError: string | null;
}

export function StepRewrite({
  topic,
  level,
  firstDraft,
  rewrittenText,
  onChangeRewrite,
  feedback,
  savedWords,
  hintStepsOpened,
  onOpenHint,
  rewriteResult,
  onCheckRewrite,
  checking,
  privacyError,
}: StepRewriteProps) {
  const [showKorean, setShowKorean] = useState(false);

  const trimmed = rewrittenText.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;
  const sentenceCount = trimmed
    ? trimmed
        .split(/[.!?]+/)
        .map((s) => s.trim())
        .filter(Boolean).length
    : 0;

  const livePii = detectPii(rewrittenText);
  const activePrivacyMessage = privacyError || (livePii.hasPii ? livePii.message : null);

  const hint1Unlocked = true;
  const hint2Unlocked = hintStepsOpened.includes(1);
  const hint3Unlocked = hintStepsOpened.includes(2);

  function insertWordIntoRewrite(word: string) {
    if (!rewrittenText.trim()) {
      onChangeRewrite(word);
    } else {
      const needsSpace = !/\s$/.test(rewrittenText);
      onChangeRewrite(`${rewrittenText}${needsSpace ? ' ' : ''}${word}`);
    }
  }

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-10">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-teal-700">
            Step 4 · Rewrite · Level {level}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Revise your own writing
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {topic.title} — edit your paragraph yourself. Your original draft stays safe on the left.
          </p>
        </div>

        <div className="text-xs text-slate-500 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 text-teal-700" />
          <span>Auto-saved</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Original First Draft + Hint Ladder */}
        <aside className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-slate-900">
                Original First Draft (Unchanged)
              </h2>
              <span className="text-xs text-slate-500 capitalize">{feedback.mode} coach</span>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 rounded-xl p-3.5 border border-slate-200 whitespace-pre-wrap">
              {renderHighlightedDraft(firstDraft, feedback.highlightedSentence)}
            </p>
            <p className="text-xs text-slate-600">
              <strong className="text-slate-900">Buddy’s question:</strong> {feedback.question}
            </p>
          </div>

          {/* Hint 1-3 Ladder */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">Hint Ladder</h2>
                <p className="text-xs text-slate-500">Request hints in order (1 → 2 → 3)</p>
              </div>
              <button
                type="button"
                onClick={() => setShowKorean((prev) => !prev)}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showKorean
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Languages className="w-3.5 h-3.5" />
                <span>한국어 도움</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={!hint1Unlocked}
                onClick={() => onOpenHint(1)}
                className={`min-h-[44px] px-2 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  hintStepsOpened.includes(1)
                    ? 'bg-amber-50 border-amber-400 text-amber-900'
                    : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                }`}
              >
                Hint 1
              </button>
              <button
                type="button"
                disabled={!hint2Unlocked}
                onClick={() => onOpenHint(2)}
                className={`min-h-[44px] px-2 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                  hintStepsOpened.includes(2)
                    ? 'bg-amber-50 border-amber-400 text-amber-900 cursor-pointer'
                    : hint2Unlocked
                    ? 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50 cursor-pointer'
                    : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                Hint 2
              </button>
              <button
                type="button"
                disabled={!hint3Unlocked}
                onClick={() => onOpenHint(3)}
                className={`min-h-[44px] px-2 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                  hintStepsOpened.includes(3)
                    ? 'bg-amber-50 border-amber-400 text-amber-900 cursor-pointer'
                    : hint3Unlocked
                    ? 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50 cursor-pointer'
                    : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                Hint 3
              </button>
            </div>

            {hintStepsOpened.length === 0 ? (
              <p className="text-xs text-slate-500 pt-1">
                Try revising first, or tap <strong>Hint 1</strong> to mark the focus area.
              </p>
            ) : (
              <div className="space-y-2.5 pt-1">
                {hintStepsOpened.includes(1) && (
                  <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs sm:text-sm">
                    <p className="font-semibold text-amber-900">Hint 1 · Problem Area</p>
                    <p className="text-slate-800 mt-0.5">{feedback.hint1}</p>
                    {showKorean && <p className="text-amber-900 mt-1">{feedback.koreanHint1}</p>}
                  </div>
                )}
                {hintStepsOpened.includes(2) && (
                  <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs sm:text-sm">
                    <p className="font-semibold text-amber-900">Hint 2 · Guiding Question</p>
                    <p className="text-slate-800 mt-0.5">{feedback.hint2}</p>
                    {showKorean && <p className="text-amber-900 mt-1">{feedback.koreanHint2}</p>}
                  </div>
                )}
                {hintStepsOpened.includes(3) && (
                  <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs sm:text-sm">
                    <p className="font-semibold text-amber-900">Hint 3 · Similar Example</p>
                    <p className="text-slate-800 mt-0.5">{feedback.hint3}</p>
                    {showKorean && <p className="text-amber-900 mt-1">{feedback.koreanHint3}</p>}
                  </div>
                )}
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 flex items-start gap-2 text-xs text-slate-500">
              <AlertCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <span>AI can be wrong. Check a dictionary or textbook if unsure.</span>
            </div>
          </div>
        </aside>

        {/* Right Column: Revision Editor + Word Options + Check Button */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="rewrite-textarea" className="font-display text-base font-bold text-slate-900">
              Your Revision
            </label>
            <div className="font-mono text-xs text-slate-600 tabular-nums">
              <span>{wordCount} words</span>
              <span className="mx-1.5 text-slate-300">·</span>
              <span>{sentenceCount} sentences</span>
            </div>
          </div>

          {(feedback.vocabularyOptions?.length || savedWords.length > 0) && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-slate-500 mr-1">Word ideas:</span>
              {feedback.vocabularyOptions?.map((opt, idx) => (
                <button
                  key={`v-${idx}`}
                  type="button"
                  onClick={() => insertWordIntoRewrite(opt.word)}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg border border-sky-300 bg-sky-50 text-sky-900 font-medium hover:bg-sky-100 cursor-pointer"
                  title={opt.korean}
                >
                  + {opt.word}
                </button>
              ))}
              {savedWords.slice(0, 4).map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => insertWordIntoRewrite(w.word)}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg border border-teal-300 bg-teal-50 text-teal-800 font-medium hover:bg-teal-100 cursor-pointer"
                  title={w.korean}
                >
                  + {w.word}
                </button>
              ))}
            </div>
          )}

          <textarea
            id="rewrite-textarea"
            rows={10}
            maxLength={3000}
            value={rewrittenText}
            onChange={(e) => onChangeRewrite(e.target.value)}
            placeholder="Revise your paragraph here..."
            className="w-full p-4 rounded-xl border border-slate-300 bg-slate-50/40 text-slate-900 text-base leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
          />

          {activePrivacyMessage && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-rose-900"
            >
              <ShieldAlert className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm space-y-0.5">
                <p className="font-semibold">{activePrivacyMessage}</p>
                <p className="text-rose-800">
                  {livePii.koreanMessage || '개인정보를 빼고 다시 작성해 주세요.'}
                </p>
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={checking || !trimmed || livePii.hasPii}
            onClick={onCheckRewrite}
            className="w-full min-h-[48px] px-5 rounded-xl border border-teal-600 bg-teal-50 text-teal-800 font-semibold text-sm sm:text-base hover:bg-teal-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {checking ? 'Buddy is checking your rewrite...' : 'Check My Rewrite with Buddy'}
          </button>

          {rewriteResult && (
            <div
              className={`p-4 rounded-xl border space-y-2 ${
                rewriteResult.fixed
                  ? 'bg-teal-50/70 border-teal-200 text-slate-900'
                  : 'bg-amber-50/70 border-amber-200 text-slate-900'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {rewriteResult.fixed ? (
                  <CheckCircle2 className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
                ) : (
                  <HelpCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <p className="text-sm sm:text-base font-semibold">{rewriteResult.feedback}</p>
                  {showKorean && <p className="text-xs sm:text-sm text-slate-700">{rewriteResult.koreanFeedback}</p>}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200/70 flex items-center gap-2 text-xs font-medium text-slate-700">
                {rewriteResult.levelChangeDirection === 'up' && <TrendingUp className="w-4 h-4 text-teal-700" />}
                {rewriteResult.levelChangeDirection === 'down' && <TrendingDown className="w-4 h-4 text-amber-700" />}
                <span>{rewriteResult.levelChangeReason}</span>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
