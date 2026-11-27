import { BookOpen, Home, TrendingUp } from 'lucide-react';
import type { AppScreen, WritingLevel } from '../types';

interface TopBarProps {
  currentScreen: AppScreen;
  currentLevel: WritingLevel;
  xp: number;
  onGoHome: () => void;
  onNavigate: (screen: AppScreen) => void;
}

const STEP_ITEMS: Array<{ id: AppScreen; num: number; label: string }> = [
  { id: 'plan', num: 1, label: 'Plan' },
  { id: 'draft', num: 2, label: 'Draft' },
  { id: 'hint', num: 3, label: 'AI Coach' },
  { id: 'rewrite', num: 4, label: 'Rewrite' },
  { id: 'finish', num: 5, label: 'Finish' },
  { id: 'growth', num: 6, label: 'Growth' },
];

export function TopBar({
  currentScreen,
  currentLevel,
  xp,
  onGoHome,
  onNavigate,
}: TopBarProps) {
  const activeStepIndex = STEP_ITEMS.findIndex((s) => s.id === currentScreen);
  const isWritingFlow = activeStepIndex !== -1 && currentScreen !== 'growth';

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="h-14 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Home button & Wordmark */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onGoHome}
              aria-label="Go to Home"
              className="min-h-[44px] min-w-[44px] px-2.5 flex items-center justify-center gap-1.5 rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span className="text-sm font-medium hidden sm:inline">Home</span>
            </button>
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
              Write Buddy
            </span>
          </div>

          {/* Zone 2: Clean single-line navigation links */}
          <nav className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => onNavigate('growth')}
              className={`min-h-[44px] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentScreen === 'growth'
                  ? 'text-teal-700 font-semibold underline underline-offset-4'
                  : 'hover:text-slate-900'
              }`}
            >
              <TrendingUp className="w-4 h-4 hidden sm:inline" />
              <span>Growth</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('records')}
              className={`min-h-[44px] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentScreen === 'records'
                  ? 'text-teal-700 font-semibold underline underline-offset-4'
                  : 'hover:text-slate-900'
              }`}
            >
              <BookOpen className="w-4 h-4 hidden sm:inline" />
              <span>My Records</span>
            </button>
          </nav>

          {/* Zone 3: Level & XP indicator */}
          <div className="font-mono text-xs sm:text-sm font-semibold text-teal-800 whitespace-nowrap shrink-0 tabular-nums flex items-center gap-1.5">
            <span>Level {currentLevel}</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="text-amber-700">{xp} XP</span>
          </div>
        </div>

        {/* Step bar during writing flow */}
        {isWritingFlow && (
          <div
            aria-label="Writing steps"
            className="border-t border-slate-100 py-1.5 flex items-center justify-between gap-1 sm:gap-2 overflow-x-auto"
          >
            {STEP_ITEMS.map((step, index) => {
              const isCurrent = index === activeStepIndex;
              const isDone = index < activeStepIndex;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => {
                    if (isDone || step.id === 'growth') onNavigate(step.id);
                  }}
                  disabled={!isDone && !isCurrent && step.id !== 'growth'}
                  className={`flex-1 min-w-[60px] py-1 px-1.5 rounded-md text-center transition-colors whitespace-nowrap shrink-0 ${
                    isCurrent
                      ? 'bg-teal-50 text-teal-800 font-semibold border border-teal-200'
                      : isDone
                      ? 'text-slate-700 hover:bg-slate-100 cursor-pointer font-medium'
                      : step.id === 'growth'
                      ? 'text-slate-500 hover:bg-slate-100 cursor-pointer'
                      : 'text-slate-400 cursor-default'
                  }`}
                >
                  <span className="font-mono text-[11px] tabular-nums mr-1">{step.num}.</span>
                  <span className="text-xs sm:text-sm">{step.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </header>
  );
}
