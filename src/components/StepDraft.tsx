import { useState } from 'react';
import { CheckCircle2, ShieldAlert, Sparkles } from 'lucide-react';
import type { OutlineDraft, PlanAnswers, Topic, WordBankItem, WritingLevel } from '../types';
import { detectPii } from '../utils/privacyCheck';

interface StepDraftProps {
  topic: Topic;
  level: WritingLevel;
  plan: PlanAnswers;
  outline: OutlineDraft;
  savedWords: WordBankItem[];
  draft: string;
  onChangeDraft: (text: string) => void;
  privacyError: string | null;
}

type RefTab = 'support' | 'plan' | 'words' | 'outline';

export function StepDraft({
  topic,
  level,
  plan,
  outline,
  savedWords,
  draft,
  onChangeDraft,
  privacyError,
}: StepDraftProps) {
  const [refTab, setRefTab] = useState<RefTab>('support');

  const trimmed = draft.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;
  const sentenceCount = trimmed
    ? trimmed
        .split(/[.!?]+/)
        .map((s) => s.trim())
        .filter(Boolean).length
    : 0;

  const livePii = detectPii(draft);
  const activePrivacyMessage = privacyError || (livePii.hasPii ? livePii.message : null);
  const goalReached = sentenceCount >= 5;

  function handleInsertFrames() {
    const starter = topic.level1Frames.join('\n');
    if (!draft.trim()) {
      onChangeDraft(starter);
    } else {
      onChangeDraft(`${draft.trim()}\n\n${starter}`);
    }
  }

  function handleInsertWord(word: string) {
    if (!draft.trim()) {
      onChangeDraft(word);
    } else {
      const needsSpace = !/\s$/.test(draft);
      onChangeDraft(`${draft}${needsSpace ? ' ' : ''}${word}`);
    }
  }

  function handleCopyOutlineToDraft() {
    const parts = [outline.introduction, outline.details, outline.conclusion].filter((s) => s.trim());
    if (parts.length === 0) return;
    const joined = parts.join('\n');
    onChangeDraft(draft.trim() ? `${draft.trim()}\n\n${joined}` : joined);
  }

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-10">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-teal-700">
            Step 2 · Draft · Level {level}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Write your independent draft
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {topic.title} — write your own sentences. Your draft saves automatically.
          </p>
        </div>

        <div className="text-xs text-slate-500 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 text-teal-700" />
          <span>Auto-saved</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Reference Deck: Support / Plan / Word Bank / Outline */}
        <aside className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-xl">
            {(
              [
                { id: 'support', label: 'Guide' },
                { id: 'plan', label: 'Ideas' },
                { id: 'words', label: 'Words' },
                { id: 'outline', label: 'Outline' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRefTab(tab.id)}
                className={`min-h-[38px] px-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  refTab === tab.id
                    ? 'bg-white text-teal-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {refTab === 'support' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-slate-900">
                  {level === 1
                    ? 'Level 1 · Sentence Frames'
                    : level === 2
                    ? 'Level 2 · Keyword Hints'
                    : 'Level 3 · Free Writing'}
                </h2>
                <span className="text-xs text-slate-500">
                  {level === 1 ? '문장 틀' : level === 2 ? '단어 힌트' : '자유 쓰기'}
                </span>
              </div>

              {level === 1 && (
                <div className="space-y-3">
                  <ul className="space-y-1.5 text-sm text-slate-700 bg-slate-50 rounded-xl p-3.5 border border-slate-200">
                    {topic.level1Frames.map((frame, idx) => (
                      <li key={idx} className="leading-snug">
                        {frame}
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={handleInsertFrames}
                    className="min-h-[44px] w-full px-4 py-2 rounded-xl border border-teal-300 bg-teal-50 text-teal-800 text-xs sm:text-sm font-semibold hover:bg-teal-100 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Copy frames into writing box</span>
                  </button>
                </div>
              )}

              {level === 2 && (
                <div className="space-y-2">
                  <p className="text-xs text-slate-600">Try using these keywords and connectors:</p>
                  <div className="text-sm font-medium text-slate-800 bg-slate-50 rounded-xl p-3.5 border border-slate-200 leading-relaxed">
                    {topic.level2Keywords.join(' · ')}
                  </div>
                </div>
              )}

              {level === 3 && (
                <p className="text-sm text-slate-600 leading-relaxed">
                  Write freely without sentence frames! Try connecting your ideas with{' '}
                  <strong className="text-slate-900">and, but, because, so</strong>.
                </p>
              )}
            </div>
          )}

          {refTab === 'plan' && (
            <div className="space-y-2 text-xs sm:text-sm text-slate-600">
              <h2 className="font-display text-sm font-bold text-slate-900">Your Brainstorming Notes</h2>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <p>
                  <strong className="text-slate-800">Q1:</strong> {plan.what || '—'}
                </p>
                <p>
                  <strong className="text-slate-800">Q2:</strong> {plan.where || '—'}
                </p>
                <p>
                  <strong className="text-slate-800">Q3:</strong> {plan.whoWith || '—'}
                </p>
                <p>
                  <strong className="text-slate-800">Q4:</strong> {plan.feeling || '—'}
                </p>
              </div>
            </div>
          )}

          {refTab === 'words' && (
            <div className="space-y-2.5">
              <h2 className="font-display text-sm font-bold text-slate-900">Your Saved Word Bank</h2>
              {savedWords.length === 0 ? (
                <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  No words saved yet. Go back to Plan → Word Bank to save useful words!
                </p>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-slate-500">Tap a word to add it to your draft:</p>
                  <div className="flex flex-wrap gap-2">
                    {savedWords.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => handleInsertWord(w.word)}
                        className="min-h-[38px] px-3 py-1 rounded-lg border border-teal-300 bg-teal-50 text-teal-800 text-xs font-semibold hover:bg-teal-100 cursor-pointer"
                        title={w.korean}
                      >
                        + {w.word} ({w.korean})
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {refTab === 'outline' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-sm font-bold text-slate-900">Your Outline</h2>
                {(outline.introduction || outline.details || outline.conclusion) && (
                  <button
                    type="button"
                    onClick={handleCopyOutlineToDraft}
                    className="min-h-[34px] px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Copy to Draft
                  </button>
                )}
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs text-slate-700">
                <p>
                  <strong className="text-slate-900">Intro:</strong> {outline.introduction || '—'}
                </p>
                <p>
                  <strong className="text-slate-900">Details:</strong> {outline.details || '—'}
                </p>
                <p>
                  <strong className="text-slate-900">Conclusion:</strong> {outline.conclusion || '—'}
                </p>
              </div>
            </div>
          )}
        </aside>

        {/* Main Writing Editor */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="draft-textarea" className="font-display text-base font-bold text-slate-900">
              Your Paragraph
            </label>
            <div className="font-mono text-xs text-slate-600 tabular-nums flex items-center gap-2">
              <span>{wordCount} words</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className={goalReached ? 'text-teal-700 font-semibold' : ''}>
                {sentenceCount} sentences
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span>Goal: 5–7</span>
            </div>
          </div>

          <textarea
            id="draft-textarea"
            rows={11}
            maxLength={3000}
            value={draft}
            onChange={(e) => onChangeDraft(e.target.value)}
            placeholder="Write your paragraph here in English. Do not write your real name or school..."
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
                  {livePii.koreanMessage || '실명이나 학교 이름을 지우고 다시 시도해 주세요.'}
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
