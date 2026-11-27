import { ArrowRight, Award, BookA, CheckCircle2, Layers, Lightbulb, Lock, SpellCheck } from 'lucide-react';
import { BADGES, BUDDY_STYLES } from '../data/topics';
import type { BuddyStyleId, SkillArea, StudentProgress, Topic, WritingRecord } from '../types';
import { BuddyAvatar } from './BuddyAvatar';

interface GrowthMapViewProps {
  progress: StudentProgress;
  records: WritingRecord[];
  topics: Topic[];
  onSelectBuddyStyle: (styleId: BuddyStyleId) => void;
  onStartSuggestedQuest: (topicId: string) => void;
}

const SKILL_META: Array<{
  id: SkillArea;
  label: string;
  korean: string;
  description: string;
  suggestedTopicId: string;
  icon: typeof SpellCheck;
}> = [
  {
    id: 'grammar',
    label: 'Grammar',
    korean: '문법 & 문장 형태',
    description: 'Practiced verb forms, tenses, and clean sentences.',
    suggestedTopicId: 'hobby',
    icon: SpellCheck,
  },
  {
    id: 'vocabulary',
    label: 'Vocabulary',
    korean: '어휘력',
    description: 'Saved Word Bank words and upgraded simple words.',
    suggestedTopicId: 'food',
    icon: BookA,
  },
  {
    id: 'ideas',
    label: 'Ideas',
    korean: '아이디어 & 내용',
    description: 'Built brainstorming details, reasons, and feelings.',
    suggestedTopicId: 'creative-hero',
    icon: Lightbulb,
  },
  {
    id: 'structure',
    label: 'Structure',
    korean: '글의 구조 & 연결어',
    description: 'Organized outlines and used transitions like because, so, first.',
    suggestedTopicId: 'challenge-sequence',
    icon: Layers,
  },
];

export function GrowthMapView({
  progress,
  records,
  topics,
  onSelectBuddyStyle,
  onStartSuggestedQuest,
}: GrowthMapViewProps) {
  const sortedByLeastPracticed = [...SKILL_META].sort(
    (a, b) => (progress.skillCounts[a.id] || 0) - (progress.skillCounts[b.id] || 0)
  );
  const focusSkill = sortedByLeastPracticed[0];
  const suggestedTopic = topics.find((t) => t.id === focusSkill.suggestedTopicId) || topics[0];

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-teal-700">Step 6 · Writing Growth Map</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Your Personal Writing Growth
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Track your own practice across Grammar, Vocabulary, Ideas, and Structure — no rankings, just your progress.
          </p>
        </div>

        <div className="font-mono text-xs sm:text-sm font-semibold text-slate-700 tabular-nums">
          Level {progress.currentLevel} · {progress.xp} XP · {records.length} Saved Writings
        </div>
      </div>

      {/* 4 Skill Progress Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {SKILL_META.map((skill) => {
          const Icon = skill.icon;
          const count = progress.skillCounts[skill.id] || 0;
          const pct = Math.min(100, count * 20);
          return (
            <div
              key={skill.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col justify-between space-y-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
                    <Icon className="w-4 h-4 text-teal-700" />
                    <span>{skill.label}</span>
                  </span>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">{count} practiced</span>
                </div>
                <p className="text-xs text-slate-500">{skill.korean}</p>
                <p className="text-xs text-slate-600 leading-relaxed">{skill.description}</p>
              </div>

              <div className="space-y-1">
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-teal-600 rounded-full transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                  {count === 0 ? 'Not practiced yet' : `Milestone: ${Math.min(5, count)} / 5`}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Buddy Growth & Appearance Customizer */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center gap-4">
            <BuddyAvatar styleId={progress.selectedBuddyStyle} mood="celebrating" size="lg" />
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">Buddy Growth</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Earn XP by planning, drafting, revising, and reflecting to unlock new Buddy styles.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {BUDDY_STYLES.map((style) => {
              const unlocked = progress.xp >= style.requiredXp;
              const selected = progress.selectedBuddyStyle === style.id;
              return (
                <button
                  key={style.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onSelectBuddyStyle(style.id)}
                  className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                    selected
                      ? 'border-teal-600 bg-teal-50 text-teal-900 cursor-pointer'
                      : unlocked
                      ? 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer'
                      : 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <div>
                    <div className="text-sm font-semibold">{style.name}</div>
                    <div className="text-xs opacity-80">{style.koreanName}</div>
                  </div>
                  <div className="font-mono text-xs flex items-center gap-1.5 shrink-0">
                    {!unlocked ? (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>{style.badgeText}</span>
                      </>
                    ) : selected ? (
                      <span className="font-semibold text-teal-700">Equipped</span>
                    ) : (
                      <span>Select</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Badges & Suggested Next Quest */}
        <div className="lg:col-span-7 space-y-5">
          {/* Achievement Badges */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-slate-900">Achievement Badges</h2>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {progress.unlockedBadges.length} / {BADGES.length} unlocked
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {BADGES.map((badge) => {
                const earned = progress.unlockedBadges.includes(badge.id);
                return (
                  <div
                    key={badge.id}
                    className={`p-3.5 rounded-xl border flex items-start gap-3 ${
                      earned ? 'border-amber-300 bg-amber-50/50' : 'border-slate-200 bg-slate-50/50 opacity-75'
                    }`}
                  >
                    {earned ? (
                      <Award className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="w-5 h-5 text-slate-300 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="text-sm font-semibold text-slate-900">{badge.title}</div>
                      <div className="text-xs text-slate-500">{badge.koreanTitle}</div>
                      <p className="text-xs text-slate-600 mt-1">{badge.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Suggested Next Quest based on least practiced skill */}
          <section className="bg-teal-50/70 rounded-2xl border border-teal-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-teal-800">
                Suggested Next Quest · Practice {focusSkill.label}
              </p>
              <h3 className="font-display text-lg font-bold text-slate-900">{suggestedTopic.title}</h3>
              <p className="text-xs sm:text-sm text-slate-700">{suggestedTopic.questGoal}</p>
            </div>
            <button
              type="button"
              onClick={() => onStartSuggestedQuest(suggestedTopic.id)}
              className="min-h-[48px] px-5 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Try This Quest</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </section>
        </div>
      </div>
    </main>
  );
}
