import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  Flame,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { BUDDY_STYLES } from '../data/topics';
import type {
  QuestCategory,
  StudentProgress,
  Topic,
  WritingLevel,
  WritingRecord,
} from '../types';
import { BuddyAvatar } from './BuddyAvatar';

interface StartScreenProps {
  topics: Topic[];
  selectedTopicId: string;
  onSelectTopic: (topicId: string) => void;
  currentLevel: WritingLevel;
  onSelectLevel: (level: WritingLevel) => void;
  progress: StudentProgress;
  records: WritingRecord[];
  onStartWriting: () => void;
  onStartDailyQuest: (topicId: string) => void;
  onOpenGrowth: () => void;
  onOpenRecords: () => void;
  hasInProgressDraft: boolean;
}

const LEVEL_DESCRIPTIONS: Record<WritingLevel, { title: string; korean: string; detail: string }> = {
  1: {
    title: 'Level 1 · Sentence Frames',
    korean: '문장 틀 도움',
    detail: 'Helpful sentence starters guide each line.',
  },
  2: {
    title: 'Level 2 · Keyword Hints',
    korean: '핵심 단어 힌트',
    detail: 'Key words and connectors help you build sentences.',
  },
  3: {
    title: 'Level 3 · Free Writing',
    korean: '자유 글쓰기',
    detail: 'Write your 5–7 sentence paragraph independently.',
  },
};

const QUEST_TABS: Array<{ id: QuestCategory; label: string; korean: string }> = [
  { id: 'daily', label: 'Daily Quest', korean: '오늘의 미션' },
  { id: 'challenge', label: 'Challenge Quest', korean: '도전 미션' },
  { id: 'creative', label: 'Creative Quest', korean: '상상 미션' },
];

function getWeekDays(): Array<{ label: string; iso: string }> {
  const today = new Date();
  const dayOfWeek = today.getDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(today);
  monday.setDate(today.getDate() + diffToMonday);

  const labels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  return labels.map((label, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return { label, iso: `${y}-${m}-${day}` };
  });
}

export function StartScreen({
  topics,
  selectedTopicId,
  onSelectTopic,
  currentLevel,
  onSelectLevel,
  progress,
  records,
  onStartWriting,
  onStartDailyQuest,
  onOpenGrowth,
  onOpenRecords,
  hasInProgressDraft,
}: StartScreenProps) {
  const [heroImgError, setHeroImgError] = useState(false);

  const selectedTopic = topics.find((t) => t.id === selectedTopicId) || topics[0];
  const [activeCategory, setActiveCategory] = useState<QuestCategory>(selectedTopic.questCategory);

  const filteredTopics = useMemo(
    () => topics.filter((t) => t.questCategory === activeCategory),
    [topics, activeCategory]
  );

  const dailyQuests = topics.filter((t) => t.questCategory === 'daily');
  const todayIndex = new Date().getDate() % dailyQuests.length;
  const todaysQuest = dailyQuests[todayIndex] || dailyQuests[0];
  const isTodaysQuestDone = progress.completedQuestIds.includes(todaysQuest.id);

  const currentStyle =
    BUDDY_STYLES.find((s) => s.id === progress.selectedBuddyStyle) || BUDDY_STYLES[0];
  const nextStyle = BUDDY_STYLES.find((s) => s.requiredXp > progress.xp);
  const prevThreshold =
    BUDDY_STYLES.filter((s) => s.requiredXp <= progress.xp).slice(-1)[0]?.requiredXp ?? 0;
  const xpProgressPercent = nextStyle
    ? Math.min(
        100,
        Math.round(((progress.xp - prevThreshold) / Math.max(1, nextStyle.requiredXp - prevThreshold)) * 100)
      )
    : 100;

  const weekDays = useMemo(() => getWeekDays(), []);
  const practicedThisWeek = weekDays.filter((d) => progress.activityDates.includes(d.iso)).length;

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Top Hero Row: Daily Quest & Buddy Status */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Buddy Status, XP & Weekly Progress */}
        <section className="lg:col-span-5 flex flex-col justify-between bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
          <div className="space-y-4">
            <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 aspect-video">
              {!heroImgError ? (
                <img
                  src="/src/assets/images/hero_writing_desk_1795741618481.jpg"
                  alt="Student study desk with an open English notebook"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-teal-50 to-slate-100 text-teal-800 p-4 text-center">
                  <BookOpen className="w-8 h-8 mb-2" />
                  <span className="font-display font-semibold text-sm">Write Buddy Study Desk</span>
                </div>
              )}
            </div>

            {/* Buddy Character & XP */}
            <div className="flex items-center gap-4">
              <BuddyAvatar styleId={progress.selectedBuddyStyle} mood="happy" size="lg" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-teal-700">{currentStyle.name}</p>
                  <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                    Level {currentLevel} · {progress.xp} XP
                  </span>
                </div>
                <h1
                  className="font-display text-xl sm:text-2xl font-bold text-slate-900 mt-0.5 tracking-tight"
                  style={{ textWrap: 'balance' }}
                >
                  Ready to write with Buddy?
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">{currentStyle.koreanName}</p>
              </div>
            </div>

            {/* XP Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>
                  {nextStyle
                    ? `Next Buddy unlock: ${nextStyle.name}`
                    : 'All Buddy styles unlocked!'}
                </span>
                <span className="font-mono tabular-nums">
                  {nextStyle ? `${progress.xp} / ${nextStyle.requiredXp} XP` : `${progress.xp} XP`}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden border border-slate-200/80">
                <div
                  className="h-full bg-teal-600 rounded-full transition-all duration-300"
                  style={{ width: `${xpProgressPercent}%` }}
                />
              </div>
            </div>

            {/* Weekly Writing Progress */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-amber-600" />
                  <span>Weekly Writing Progress</span>
                </span>
                <span className="font-mono text-slate-600 tabular-nums">
                  {practicedThisWeek} / 7 days
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {weekDays.map((day) => {
                  const done = progress.activityDates.includes(day.iso);
                  return (
                    <div
                      key={day.iso}
                      className={`h-9 rounded-lg flex flex-col items-center justify-center text-xs font-mono border ${
                        done
                          ? 'bg-teal-700 border-teal-700 text-white font-semibold'
                          : 'bg-white border-slate-200 text-slate-500'
                      }`}
                    >
                      <span>{day.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Saved automatically on this device</span>
            <span>CEFR A2 · 5–7 sentences</span>
          </div>
        </section>

        {/* Right: Daily Writing Quest Spotlight + Quest Picker */}
        <section className="lg:col-span-7 flex flex-col justify-between bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
          {/* Today's Quest Card */}
          <div className="p-4 sm:p-5 rounded-xl bg-teal-50/70 border border-teal-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-teal-800">
                <Compass className="w-4 h-4" />
                <span>Daily Writing Quest</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">+{todaysQuest.xpReward} XP</span>
              </div>
              {isTodaysQuestDone && (
                <span className="text-xs font-semibold text-teal-800 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Completed</span>
                </span>
              )}
            </div>

            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                {todaysQuest.title}
              </h2>
              <p className="text-sm text-slate-700 mt-1">{todaysQuest.questGoal}</p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onStartDailyQuest(todaysQuest.id)}
                className="min-h-[48px] flex-1 px-5 rounded-xl bg-teal-700 text-white font-semibold text-sm sm:text-base hover:bg-teal-800 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Start Today’s Quest</span>
              </button>

              {hasInProgressDraft && (
                <button
                  type="button"
                  onClick={onStartWriting}
                  className="min-h-[48px] px-5 rounded-xl border border-teal-600 bg-white text-teal-800 font-semibold text-sm sm:text-base hover:bg-teal-50 transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <span>Continue Writing</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Quest Browser (Daily / Challenge / Creative) */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-slate-900">
                Explore Quests & Topics
              </h2>
              <span className="text-xs text-slate-500">
                {progress.completedQuestIds.length} / {topics.length} completed
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
              {QUEST_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveCategory(tab.id)}
                  className={`min-h-[42px] px-2 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    activeCategory === tab.id
                      ? 'bg-white text-teal-800 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {filteredTopics.map((topic) => {
                const isSelected = topic.id === selectedTopic.id;
                const isDone = progress.completedQuestIds.includes(topic.id);
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => onSelectTopic(topic.id)}
                    className={`min-h-[68px] p-3.5 rounded-xl border text-left transition-all flex items-start justify-between gap-2 cursor-pointer ${
                      isSelected
                        ? 'border-teal-600 bg-teal-50/70 text-slate-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">{topic.title}</div>
                      <div className="text-xs text-slate-500 mt-0.5 truncate">{topic.koreanTitle}</div>
                      <div className="font-mono text-[11px] text-teal-700 mt-1 tabular-nums">
                        +{topic.xpReward} XP {isDone ? '· Done' : ''}
                      </div>
                    </div>
                    {isSelected ? (
                      <Check className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                    ) : isDone ? (
                      <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-sm font-medium text-slate-900">{selectedTopic.prompt}</p>
              <p className="text-xs text-slate-600 mt-1">{selectedTopic.koreanPrompt}</p>
            </div>
          </div>

          {/* Scaffolding Level Selector */}
          <div>
            <div className="flex items-baseline justify-between gap-2 mb-2">
              <h2 className="font-display text-sm font-bold text-slate-900">Writing Support Level</h2>
              <span className="text-xs text-slate-500">실력에 따라 자동 조절돼요</span>
            </div>
            <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl">
              {([1, 2, 3] as WritingLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onSelectLevel(lvl)}
                  className={`min-h-[42px] px-2 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    currentLevel === lvl
                      ? 'bg-white text-teal-800 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Level {lvl}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-600 mt-2">
              <span className="font-semibold text-slate-800">{LEVEL_DESCRIPTIONS[currentLevel].title}</span>
              {' · '}
              {LEVEL_DESCRIPTIONS[currentLevel].korean} — {LEVEL_DESCRIPTIONS[currentLevel].detail}
            </p>
          </div>

          {/* Privacy Warning & Start CTA */}
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-950">
                <strong>Privacy Warning:</strong> Do not write your real name, school name, phone number, or address.
                Texts with personal information are never sent to AI.
              </p>
            </div>

            <button
              type="button"
              onClick={onStartWriting}
              className="w-full min-h-[50px] px-6 rounded-xl bg-slate-900 text-white font-semibold text-sm sm:text-base hover:bg-slate-800 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>
                {hasInProgressDraft ? 'Continue Selected Topic' : `Start "${selectedTopic.title}"`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </div>

      {/* Bottom Strip: Recent Writing Activities & Growth Map shortcut */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">Recent Writing Activities</h2>
            <p className="text-xs text-slate-500">
              Review your saved revisions or check your personal Growth Map.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenGrowth}
              className="min-h-[42px] px-4 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs sm:text-sm font-semibold hover:bg-slate-50 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <TrendingUp className="w-4 h-4 text-teal-700" />
              <span>Writing Growth Map</span>
            </button>
            <button
              type="button"
              onClick={onOpenRecords}
              className="min-h-[42px] px-4 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs sm:text-sm font-semibold hover:bg-slate-50 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-teal-700" />
              <span>Revision History</span>
            </button>
          </div>
        </div>

        {records.length === 0 ? (
          <p className="text-sm text-slate-600 bg-slate-50 rounded-xl p-4 border border-slate-200">
            No saved writings yet. Finish a quest to see your Before & After progress here!
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {records.slice(0, 3).map((rec) => (
              <button
                key={rec.id}
                type="button"
                onClick={onOpenRecords}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 text-left transition-colors cursor-pointer space-y-1.5"
              >
                <div className="text-sm font-semibold text-slate-900 truncate">{rec.topicTitle}</div>
                <div className="font-mono text-xs text-slate-500 tabular-nums">
                  {new Date(rec.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · Level{' '}
                  {rec.startingLevel} → {rec.endingLevel}
                </div>
                <p className="text-xs text-slate-600 line-clamp-2">{rec.finalText}</p>
              </button>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
