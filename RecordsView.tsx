import { useState } from 'react';
import { ArrowLeft, BookOpen } from 'lucide-react';
import type { WritingRecord } from '../types';
import { computeWordDiff } from '../utils/textDiff';

interface RecordsViewProps {
  records: WritingRecord[];
  onStartWriting: () => void;
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function RecordsView({ records, onStartWriting }: RecordsViewProps) {
  const [showDiffs, setShowDiffs] = useState(true);

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            My Records · Revision History
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Compare your first draft and final writing side by side to see how your English grew.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {records.length > 0 && (
            <button
              type="button"
              onClick={() => setShowDiffs((prev) => !prev)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              {showDiffs ? 'Hide Highlights' : 'Highlight Changes'}
            </button>
          )}
          <button
            type="button"
            onClick={onStartWriting}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 text-white text-xs sm:text-sm font-semibold hover:bg-teal-800 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>
        </div>
      </div>

      {records.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
          <h2 className="font-display text-lg font-semibold text-slate-900">No saved records yet</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Finish a writing quest and click Save to view your Before & After comparison here.
          </p>
        </div>
      )}

      <div className="space-y-4">
        {records.map((rec) => {
          const diffSegments = computeWordDiff(rec.firstDraft, rec.finalText);
          return (
            <article key={rec.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
                <h2 className="font-display text-lg font-bold text-slate-900">{rec.topicTitle}</h2>
                <div className="font-mono text-xs text-slate-500 tabular-nums flex flex-wrap items-center gap-2">
                  <span>{formatDate(rec.date)}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Level {rec.startingLevel} → {rec.endingLevel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{rec.hintsUsed} hint(s)</span>
                  {rec.coachingMode && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{rec.coachingMode} coach</span>
                    </>
                  )}
                </div>
              </div>

              {rec.aiImprovementSummary && (
                <p className="text-xs sm:text-sm font-medium text-teal-900 bg-teal-50/70 border border-teal-200 rounded-xl px-3.5 py-2.5">
                  Buddy: {rec.aiImprovementSummary}
                </p>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold text-slate-500">Before (First Draft)</h3>
                  <p className="text-sm text-slate-700 bg-slate-50 rounded-xl p-3.5 border border-slate-200 whitespace-pre-wrap leading-relaxed">
                    {rec.firstDraft}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold text-teal-800">After (Final Writing)</h3>
                  <div className="text-sm text-slate-900 bg-teal-50/50 rounded-xl p-3.5 border border-teal-200 whitespace-pre-wrap leading-relaxed">
                    {showDiffs
                      ? diffSegments.map((seg, idx) => {
                          if (seg.type === 'added') {
                            return (
                              <mark key={idx} className="bg-teal-100 text-teal-950 font-semibold px-1 rounded mx-0.5">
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
                        })
                      : rec.finalText}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm text-slate-600 pt-1">
                <p>
                  <strong className="text-slate-800">Reflection:</strong>{' '}
                  {rec.reflection?.improved || rec.studentNote || 'No reflection note added.'}
                  {rec.reflection?.newWord ? ` (New word: ${rec.reflection.newWord})` : ''}
                </p>
                <p>
                  <strong className="text-slate-800">AI helped me with:</strong> {rec.aiHelpedSummary}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
