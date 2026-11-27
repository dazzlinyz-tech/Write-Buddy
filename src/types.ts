export type WritingLevel = 1 | 2 | 3;

export type AppScreen =
  | 'start'
  | 'plan'
  | 'draft'
  | 'hint'
  | 'rewrite'
  | 'finish'
  | 'growth'
  | 'records';

export type QuestCategory = 'daily' | 'challenge' | 'creative';

export type CoachingMode = 'grammar' | 'vocabulary' | 'idea' | 'structure';

export type SkillArea = 'grammar' | 'vocabulary' | 'ideas' | 'structure';

export interface WordBankItem {
  id: string;
  word: string;
  korean: string;
  example: string;
  isCustom?: boolean;
}

export interface OutlineDraft {
  introduction: string;
  details: string;
  conclusion: string;
}

export interface Topic {
  id: string;
  questCategory: QuestCategory;
  xpReward: number;
  title: string;
  koreanTitle: string;
  questGoal: string;
  prompt: string;
  koreanPrompt: string;
  planQuestions: {
    what: { label: string; korean: string; placeholder: string };
    where: { label: string; korean: string; placeholder: string };
    whoWith: { label: string; korean: string; placeholder: string };
    feeling: { label: string; korean: string; placeholder: string };
  };
  wordBank: WordBankItem[];
  outlineGuides: {
    introLabel: string;
    introFrame: string;
    detailsLabel: string;
    detailsFrame: string;
    conclusionLabel: string;
    conclusionFrame: string;
  };
  level1Frames: string[];
  level2Keywords: string[];
  sampleParagraph: string;
  sampleKoreanNote: string;
}

export interface PlanAnswers {
  what: string;
  where: string;
  whoWith: string;
  feeling: string;
}

export interface ReflectionAnswers {
  improved: string;
  newWord: string;
  difficult: string;
  nextGoal: string;
}

export interface CoachFeedback {
  mode: CoachingMode;
  recommendedMode?: CoachingMode;
  recommendationReason?: string;
  highlightedSentence: string;
  praise: string;
  fix: string;
  question: string;
  koreanPraise: string;
  koreanFix: string;
  koreanQuestion: string;
  hint1: string;
  hint2: string;
  hint3: string;
  koreanHint1: string;
  koreanHint2: string;
  koreanHint3: string;
  vocabularyOptions?: Array<{ word: string; korean: string; tip: string }>;
  isFallback: boolean;
}

export interface BrainstormPromptResult {
  questions: Array<{ english: string; korean: string }>;
  isFallback: boolean;
}

export interface RewriteCheckResult {
  fixed: boolean;
  feedback: string;
  koreanFeedback: string;
  nextLevel: WritingLevel;
  levelChangeDirection: 'up' | 'same' | 'down';
  levelChangeReason: string;
  isFallback: boolean;
}

export interface FinishSummaryResult {
  summary: string;
  koreanSummary: string;
  isFallback: boolean;
}

export interface WritingRecord {
  id: string;
  date: string;
  topicId: string;
  topicTitle: string;
  questCategory?: QuestCategory;
  coachingMode?: CoachingMode;
  startingLevel: WritingLevel;
  endingLevel: WritingLevel;
  hintsUsed: number;
  hintStepsOpened: number[];
  firstDraft: string;
  finalText: string;
  studentNote: string;
  reflection?: ReflectionAnswers;
  aiHelpedSummary: string;
  aiImprovementSummary?: string;
  xpEarned?: number;
  wordBankCount?: number;
}

export type BuddyStyleId = 'classic' | 'glasses-star' | 'gold-pencil' | 'crown-coach';

export interface StudentProgress {
  xp: number;
  currentLevel: WritingLevel;
  completedQuestIds: string[];
  unlockedBadges: string[];
  selectedBuddyStyle: BuddyStyleId;
  skillCounts: Record<SkillArea, number>;
  activityDates: string[]; // YYYY-MM-DD local dates
  customWordsByTopic: Record<string, WordBankItem[]>;
  savedWordIdsByTopic: Record<string, string[]>;
}

export interface BadgeDefinition {
  id: string;
  title: string;
  koreanTitle: string;
  description: string;
}
