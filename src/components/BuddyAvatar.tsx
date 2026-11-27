import { useState } from 'react';
import { motion } from 'motion/react';
import { Award, Crown, Pencil, Sparkles } from 'lucide-react';
import type { BuddyStyleId } from '../types';

interface BuddyAvatarProps {
  styleId: BuddyStyleId;
  mood?: 'happy' | 'thinking' | 'celebrating';
  size?: 'sm' | 'md' | 'lg';
}

export function BuddyAvatar({ styleId, mood = 'happy', size = 'md' }: BuddyAvatarProps) {
  const [imgError, setImgError] = useState(false);

  const dims =
    size === 'sm'
      ? 'w-11 h-11 rounded-xl'
      : size === 'lg'
      ? 'w-20 h-20 rounded-2xl'
      : 'w-14 h-14 rounded-xl';

  const ringClass =
    styleId === 'crown-coach'
      ? 'border-2 border-amber-400 bg-amber-50'
      : styleId === 'gold-pencil'
      ? 'border-2 border-teal-500 bg-teal-50'
      : styleId === 'glasses-star'
      ? 'border-2 border-sky-400 bg-sky-50'
      : 'border border-slate-200 bg-teal-50';

  return (
    <motion.div
      animate={
        mood === 'celebrating'
          ? { y: [0, -4, 0], scale: [1, 1.04, 1] }
          : mood === 'thinking'
          ? { rotate: [0, -2, 2, 0] }
          : { y: 0, scale: 1 }
      }
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className={`relative shrink-0 ${dims}`}
    >
      <div className={`w-full h-full overflow-hidden ${dims} ${ringClass}`}>
        {!imgError ? (
          <img
            src="/src/assets/images/buddy_coach_avatar_1795741618381.jpg"
            alt="Buddy the English writing coach"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center font-display font-bold text-teal-800 text-lg">
            B
          </div>
        )}
      </div>

      {styleId === 'glasses-star' && (
        <span
          aria-hidden="true"
          className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-sky-600 text-white flex items-center justify-center shadow-sm"
        >
          <Sparkles className="w-3 h-3" />
        </span>
      )}
      {styleId === 'gold-pencil' && (
        <span
          aria-hidden="true"
          className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-teal-700 text-white flex items-center justify-center shadow-sm"
        >
          <Pencil className="w-3 h-3" />
        </span>
      )}
      {styleId === 'crown-coach' && (
        <span
          aria-hidden="true"
          className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-sm"
        >
          <Crown className="w-3.5 h-3.5" />
        </span>
      )}
      {mood === 'celebrating' && styleId === 'classic' && (
        <span
          aria-hidden="true"
          className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-teal-700 text-white flex items-center justify-center shadow-sm"
        >
          <Award className="w-3 h-3" />
        </span>
      )}
    </motion.div>
  );
}
