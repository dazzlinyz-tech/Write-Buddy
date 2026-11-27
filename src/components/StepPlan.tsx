import { useState, type FormEvent } from 'react';
import { Bookmark, BookmarkCheck, Lightbulb, ListTree, Plus, Sparkles } from 'lucide-react';
import type {
  BrainstormPromptResult,
  OutlineDraft,
  PlanAnswers,
  Topic,
  WordBankItem,
} from '../types';
import { detectPii } from '../utils/privacyCheck';

interface StepPlanProps {
  topic: Topic;
  plan: PlanAnswers;
  onChangePlan: (updated: PlanAnswers) => void;
  outline: OutlineDraft;
  onChangeOutline: (updated: OutlineDraft) => void;
  savedWordIds: string[];
  customWords: WordBankItem[];
  onToggleSaveWord: (wordId: string) => void;
  onAddCustomWord: (word: string, korean: string) => void;
}

type PlanTab = 'brainstorm' | 'wordbank' | 'outline';

export function StepPlan({
  topic,
  plan,
  onChangePlan,
  outline,
  onChangeOutline,
  savedWordIds,
  customWords,
  onToggleSaveWord,
  onAddCustomWord,
}: StepPlanProps) {
  const [activeTab, setActiveTab] = useState<PlanTab>('brainstorm');
  const [aiQuestions, setAiQuestions] = useState<BrainstormPromptResult | null>(null);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [questionError, setQuestionError] = useState('');

  const [newWord, setNewWord] = useState('');
  const [newKorean, setNewKorean] = useState('');
  const [activeOutlineField, setActiveOutlineField] = useState<keyof OutlineDraft>('details');

  const allWords = [...topic.wordBank, ...customWords];
  const savedWords = allWords.filter((w) => savedWordIds.includes(w.id));

  const fields: Array<{
    key: keyof PlanAnswers;
    num: string;
    label: string;
    korean: string;
    placeholder: string;
  }> = [
    {
      key: 'what',
      num: '1',
      label: topic.planQuestions.what.label,
      korean: topic.planQuestions.what.korean,
      placeholder: topic.planQuestions.what.placeholder,
    },
    {
      key: 'where',
      num: '2',
      label: topic.planQuestions.where.label,
      korean: topic.planQuestions.where.korean,
      placeholder: topic.planQuestions.where.placeholder,
    },
    {
      key: 'whoWith',
      num: '3',
      label: topic.planQuestions.whoWith.label,
      korean: topic.planQuestions.whoWith.korean,
      placeholder: topic.planQuestions.whoWith.placeholder,
    },
    {
      key: 'feeling',
      num: '4',
      label: topic.planQuestions.feeling.label,
      korean: topic.planQuestions.feeling.korean,
      placeholder: topic.planQuestions.feeling.placeholder,
    },
  ];

  async function handleGetMoreQuestions() {
    setQuestionError('');
    const combinedNotes = [plan.what, plan.where, plan.whoWith, plan.feeling].filter(Boolean).join(' / ');
    if (combinedNotes && detectPii(combinedNotes).hasPii) {
      setQuestionError('Please remove your real name or school before asking Buddy for idea questions.');
      return;
    }

    setLoadingQuestions(true);
    try {
      const res = await fetch('/api/coach/brainstorm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topicTitle: topic.title,
          existingNotes: combinedNotes,
        }),
      });
      const data = (await res.json()) as BrainstormPromptResult & { error?: string; message?: string };
      if (!res.ok) {
        setQuestionError(data.message || data.error || 'Could not load idea questions.');
        return;
      }
      setAiQuestions(data);
    } catch {
      setAiQuestions({
        questions: [
          { english: 'What is one fun memory about this?', korean: '이것과 관련된 재미있는 기억 하나가 있나요?' },
          { english: 'Why do you want to tell a friend about it?', korean: '친구에게 왜 이야기하고 싶나요?' },
          { english: 'What happened first and next?', korean: '처음과 그다음에 무슨 일이 있었나요?' },
        ],
        isFallback: true,
      });
    } finally {
      setLoadingQuestions(false);
    }
  }

  function handleAddWordSubmit(e: FormEvent) {
    e.preventDefault();
    const w = newWord.trim();
    const k = newKorean.trim();
    if (!w) return;
    onAddCustomWord(w, k || '직접 추가한 표현');
    setNewWord('');
    setNewKorean('');
  }

  function insertWordIntoOutline(word: string) {
    const current = outline[activeOutlineField];
    const nextValue = current.trim() ? `${current.trim()} ${word}` : word;
    onChangeOutline({ ...outline, [activeOutlineField]: nextValue });
  }

  const brainstormDoneCount = [plan.what, plan.where, plan.whoWith, plan.feeling].filter((v) => v.trim()).length;
  const outlineDoneCount = [outline.introduction, outline.details, outline.conclusion].filter((v) => v.trim()).length;

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-10 space-y-5">
      <div>
        <p className="text-xs font-medium text-teal-700">Step 1 · Plan ({topic.title})</p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
          Brainstorm, collect words & organize
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Use these three planning tools at your own pace. Everything saves automatically.
        </p>
      </div>

      {/* Interactive 3-Tool Segmented Tabs */}
      <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-200/70 rounded-xl">
        <button
          type="button"
          onClick={() => setActiveTab('brainstorm')}
          className={`min-h-[44px] px-2 sm:px-4 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'brainstorm'
              ? 'bg-white text-teal-800 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Lightbulb className="w-4 h-4 hidden sm:inline" />
          <span>1. Brainstorm ({brainstormDoneCount}/4)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('wordbank')}
          className={`min-h-[44px] px-2 sm:px-4 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'wordbank'
              ? 'bg-white text-teal-800 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Bookmark className="w-4 h-4 hidden sm:inline" />
          <span>2. Word Bank ({savedWords.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('outline')}
          className={`min-h-[44px] px-2 sm:px-4 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'outline'
              ? 'bg-white text-teal-800 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ListTree className="w-4 h-4 hidden sm:inline" />
          <span>3. Outline ({outlineDoneCount}/3)</span>
        </button>
      </div>

      {/* Tool A: Brainstorming */}
      {activeTab === 'brainstorm' && (
        <section className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {fields.map((field) => (
              <div
                key={field.key}
                className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col justify-between"
              >
                <label htmlFor={`plan-${field.key}`} className="block">
                  <span className="font-mono text-xs font-semibold text-teal-700 tabular-nums">
                    Q{field.num}
                  </span>
                  <span className="block font-display text-base font-semibold text-slate-900 mt-0.5">
                    {field.label}
                  </span>
                  <span className="block text-xs text-slate-500 mt-0.5">{field.korean}</span>
                </label>
                <textarea
                  id={`plan-${field.key}`}
                  rows={3}
                  maxLength={300}
                  value={plan[field.key]}
                  onChange={(e) => onChangePlan({ ...plan, [field.key]: e.target.value })}
                  placeholder={field.placeholder}
                  className="mt-3 w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50/50 text-slate-900 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600 resize-none"
                />
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-sm sm:text-base font-bold text-slate-900">
                  Need more ideas? Ask Buddy for extra questions
                </h2>
                <p className="text-xs text-slate-500">
                  Buddy asks helpful questions—you write your own ideas!
                </p>
              </div>
              <button
                type="button"
                disabled={loadingQuestions}
                onClick={() => void handleGetMoreQuestions()}
                className="min-h-[44px] px-4 rounded-xl border border-teal-600 bg-teal-50 text-teal-800 text-xs sm:text-sm font-semibold hover:bg-teal-100 disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{loadingQuestions ? 'Thinking...' : 'Get Buddy Questions'}</span>
              </button>
            </div>

            {questionError && (
              <p className="text-xs sm:text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2">
                {questionError}
              </p>
            )}

            {aiQuestions && (
              <ul className="space-y-2 pt-1">
                {aiQuestions.questions.map((q, idx) => (
                  <li
                    key={idx}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm"
                  >
                    <p className="font-medium text-slate-900">{q.english}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{q.korean}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* Tool B: Personal Word Bank */}
      {activeTab === 'wordbank' && (
        <section className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Useful Words & Expressions for {topic.title}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tap “Save” on words you want to try in your draft. You do not need to use all of them!
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {allWords.map((item) => {
                const isSaved = savedWordIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 ${
                      isSaved ? 'border-teal-500 bg-teal-50/50' : 'border-slate-200 bg-slate-50/40'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-semibold text-sm text-slate-900">{item.word}</span>
                        <span className="text-xs text-slate-600">{item.korean}</span>
                      </div>
                      {item.example && (
                        <p className="text-xs text-slate-500 mt-1">{item.example}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleSaveWord(item.id)}
                      className={`min-h-[40px] px-3 rounded-lg border text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                        isSaved
                          ? 'bg-teal-700 border-teal-700 text-white'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {isSaved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                      <span>{isSaved ? 'Saved' : 'Save'}</span>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Add Custom Word */}
            <form onSubmit={handleAddWordSubmit} className="pt-4 border-t border-slate-100 space-y-2">
              <h3 className="text-sm font-semibold text-slate-800">Add Your Own Word (나만의 단어 추가)</h3>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  maxLength={50}
                  value={newWord}
                  onChange={(e) => setNewWord(e.target.value)}
                  placeholder="English word or phrase (e.g., exciting)"
                  className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
                <input
                  type="text"
                  maxLength={60}
                  value={newKorean}
                  onChange={(e) => setNewKorean(e.target.value)}
                  placeholder="Korean meaning (e.g., 신나는)"
                  className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-4 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Word</span>
                </button>
              </div>
            </form>
          </div>
        </section>
      )}

      {/* Tool C: Outline Builder */}
      {activeTab === 'outline' && (
        <section className="space-y-4">
          {savedWords.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
              <p className="text-xs font-semibold text-slate-700">
                Tap a saved word to add it to{' '}
                <span className="text-teal-700">
                  {activeOutlineField === 'introduction'
                    ? 'Introduction'
                    : activeOutlineField === 'details'
                    ? 'Supporting Details'
                    : 'Conclusion'}
                </span>
                :
              </p>
              <div className="flex flex-wrap gap-2">
                {savedWords.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => insertWordIntoOutline(w.word)}
                    className="min-h-[36px] px-3 py-1 rounded-lg border border-teal-300 bg-teal-50 text-teal-800 text-xs font-semibold hover:bg-teal-100 cursor-pointer"
                  >
                    + {w.word}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-4">
            {(
              [
                {
                  key: 'introduction' as const,
                  label: topic.outlineGuides.introLabel,
                  frame: topic.outlineGuides.introFrame,
                },
                {
                  key: 'details' as const,
                  label: topic.outlineGuides.detailsLabel,
                  frame: topic.outlineGuides.detailsFrame,
                },
                {
                  key: 'conclusion' as const,
                  label: topic.outlineGuides.conclusionLabel,
                  frame: topic.outlineGuides.conclusionFrame,
                },
              ]
            ).map((part) => (
              <div key={part.key} className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor={`outline-${part.key}`} className="font-display text-base font-bold text-slate-900">
                    {part.label}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const curr = outline[part.key].trim();
                      onChangeOutline({
                        ...outline,
                        [part.key]: curr ? `${curr}\n${part.frame}` : part.frame,
                      });
                    }}
                    className="min-h-[36px] px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Use A2 Frame
                  </button>
                </div>
                <p className="text-xs text-slate-500">Frame idea: {part.frame}</p>
                <textarea
                  id={`outline-${part.key}`}
                  rows={2}
                  maxLength={500}
                  value={outline[part.key]}
                  onFocus={() => setActiveOutlineField(part.key)}
                  onChange={(e) => onChangeOutline({ ...outline, [part.key]: e.target.value })}
                  placeholder="Write a short outline note..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50/40 text-slate-900 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
