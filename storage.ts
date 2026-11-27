import type {
  BuddyStyleId,
  CoachingMode,
  OutlineDraft,
  PlanAnswers,
  ReflectionAnswers,
  StudentProgress,
  WordBankItem,
  WritingLevel,
  WritingRecord,
} from '../types';

const DRAFT_STORAGE_KEY = 'write-buddy:draft-state:v2';
const PROGRESS_STORAGE_KEY = 'write-buddy:progress:v2';
const RECORDS_STORAGE_KEY = 'write-buddy:records:v2';

// In-memory fallbacks when localStorage is unavailable or throws
let memoryDraftFallback: SavedDraftState | null = null;
let memoryProgressFallback: StudentProgress | null = null;
let memoryRecordsFallback: WritingRecord[] = [];

export interface SavedDraftState {
  topicId: string;
  startingLevel: WritingLevel;
  plan: PlanAnswers;
  outline: OutlineDraft;
  draft: string;
  rewrittenText: string;
  coachingMode: CoachingMode;
  studentNote: string;
  reflection: ReflectionAnswers;
}

export const EMPTY_PLAN: PlanAnswers = {
  what: '',
  where: '',
  whoWith: '',
  feeling: '',
};

export const EMPTY_OUTLINE: OutlineDraft = {
  introduction: '',
  details: '',
  conclusion: '',
};

export const EMPTY_REFLECTION: ReflectionAnswers = {
  improved: '',
  newWord: '',
  difficult: '',
  nextGoal: '',
};

export function createDefaultProgress(): StudentProgress {
  return {
    xp: 0,
    currentLevel: 1,
    completedQuestIds: [],
    unlockedBadges: [],
    selectedBuddyStyle: 'classic',
    skillCounts: {
      grammar: 0,
      vocabulary: 0,
      ideas: 0,
      structure: 0,
    },
    activityDates: [],
    customWordsByTopic: {},
    savedWordIdsByTopic: {},
  };
}

export function getTodayLocalDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadDraftState(): SavedDraftState | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return memoryDraftFallback;
    const parsed = JSON.parse(raw) as Partial<SavedDraftState>;
    if (!parsed || typeof parsed.topicId !== 'string') return memoryDraftFallback;
    const hydrated: SavedDraftState = {
      topicId: parsed.topicId,
      startingLevel:
        parsed.startingLevel === 1 || parsed.startingLevel === 2 || parsed.startingLevel === 3
          ? parsed.startingLevel
          : 1,
      plan: { ...EMPTY_PLAN, ...(parsed.plan || {}) },
      outline: { ...EMPTY_OUTLINE, ...(parsed.outline || {}) },
      draft: typeof parsed.draft === 'string' ? parsed.draft : '',
      rewrittenText: typeof parsed.rewrittenText === 'string' ? parsed.rewrittenText : '',
      coachingMode:
        parsed.coachingMode === 'grammar' ||
        parsed.coachingMode === 'vocabulary' ||
        parsed.coachingMode === 'idea' ||
        parsed.coachingMode === 'structure'
          ? parsed.coachingMode
          : 'grammar',
      studentNote: typeof parsed.studentNote === 'string' ? parsed.studentNote : '',
      reflection: { ...EMPTY_REFLECTION, ...(parsed.reflection || {}) },
    };
    memoryDraftFallback = hydrated;
    return hydrated;
  } catch {
    return memoryDraftFallback;
  }
}

export function saveDraftState(state: SavedDraftState): void {
  memoryDraftFallback = state;
  try {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // In-memory fallback already updated
  }
}

export function loadLocalProgress(): StudentProgress {
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return memoryProgressFallback || createDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<StudentProgress>;
    const base = createDefaultProgress();
    const hydrated: StudentProgress = {
      xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? Math.max(0, parsed.xp) : 0,
      currentLevel:
        parsed.currentLevel === 1 || parsed.currentLevel === 2 || parsed.currentLevel === 3
          ? parsed.currentLevel
          : 1,
      completedQuestIds: Array.isArray(parsed.completedQuestIds) ? parsed.completedQuestIds : [],
      unlockedBadges: Array.isArray(parsed.unlockedBadges) ? parsed.unlockedBadges : [],
      selectedBuddyStyle: isBuddyStyleId(parsed.selectedBuddyStyle) ? parsed.selectedBuddyStyle : 'classic',
      skillCounts: {
        grammar: parsed.skillCounts?.grammar ?? base.skillCounts.grammar,
        vocabulary: parsed.skillCounts?.vocabulary ?? base.skillCounts.vocabulary,
        ideas: parsed.skillCounts?.ideas ?? base.skillCounts.ideas,
        structure: parsed.skillCounts?.structure ?? base.skillCounts.structure,
      },
      activityDates: Array.isArray(parsed.activityDates) ? parsed.activityDates : [],
      customWordsByTopic:
        parsed.customWordsByTopic && typeof parsed.customWordsByTopic === 'object'
          ? (parsed.customWordsByTopic as Record<string, WordBankItem[]>)
          : {},
      savedWordIdsByTopic:
        parsed.savedWordIdsByTopic && typeof parsed.savedWordIdsByTopic === 'object'
          ? (parsed.savedWordIdsByTopic as Record<string, string[]>)
          : {},
    };
    memoryProgressFallback = hydrated;
    return hydrated;
  } catch {
    return memoryProgressFallback || createDefaultProgress();
  }
}

export function saveLocalProgress(progress: StudentProgress): void {
  memoryProgressFallback = progress;
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // In-memory fallback already updated
  }
}

export function loadWritingRecords(): WritingRecord[] {
  try {
    const raw = window.localStorage.getItem(RECORDS_STORAGE_KEY);
    if (!raw) return memoryRecordsFallback;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return memoryRecordsFallback;
    const valid = parsed.filter(
      (item): item is WritingRecord =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as WritingRecord).id === 'string' &&
        typeof (item as WritingRecord).topicTitle === 'string' &&
        typeof (item as WritingRecord).firstDraft === 'string' &&
        typeof (item as WritingRecord).finalText === 'string'
    );
    memoryRecordsFallback = valid;
    return valid;
  } catch {
    return memoryRecordsFallback;
  }
}

export function saveWritingRecords(records: WritingRecord[]): void {
  memoryRecordsFallback = records;
  try {
    window.localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // In-memory fallback already updated
  }
}

function isBuddyStyleId(value: unknown): value is BuddyStyleId {
  return value === 'classic' || value === 'glasses-star' || value === 'gold-pencil' || value === 'crown-coach';
}
