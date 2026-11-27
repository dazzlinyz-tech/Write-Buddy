import { ArrowLeft, ArrowRight } from 'lucide-react';

interface BottomStepNavProps {
  onBack: () => void;
  onNext?: () => void;
  backLabel?: string;
  nextLabel?: string;
  nextDisabled?: boolean;
  nextLoading?: boolean;
  hideNext?: boolean;
}

export function BottomStepNav({
  onBack,
  onNext,
  backLabel = 'Back',
  nextLabel = 'Next',
  nextDisabled = false,
  nextLoading = false,
  hideNext = false,
}: BottomStepNavProps) {
  return (
    <div className="sticky bottom-0 z-20 bg-white/95 backdrop-blur-md border-t border-slate-200">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[48px] px-5 sm:px-6 rounded-xl border border-slate-300 bg-white text-slate-700 font-semibold text-sm sm:text-base hover:bg-slate-50 active:scale-[0.99] transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{backLabel}</span>
        </button>

        {!hideNext && onNext && (
          <button
            type="button"
            onClick={onNext}
            disabled={nextDisabled || nextLoading}
            className="min-h-[48px] flex-1 sm:flex-none sm:min-w-[160px] px-6 rounded-xl bg-teal-700 text-white font-semibold text-sm sm:text-base hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99] transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{nextLoading ? 'Buddy is reading...' : nextLabel}</span>
            {!nextLoading && <ArrowRight className="w-4 h-4" />}
          </button>
        )}
      </div>
    </div>
  );
}
