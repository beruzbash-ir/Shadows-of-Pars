import React, { useEffect } from 'react';
import { Award, Crown, Shield, Trophy, X } from 'lucide-react';
import { ACHIEVEMENTS, RARITY_META } from '../game/achievements';
import type { AchievementRarity, AchievementUnlockEvent } from '../game/types';
import {
  formatNumber,
  getLocalizedAchievement,
  getLocalizedRarityLabel,
  useLanguage,
} from '../i18n';

interface AchievementToastProps {
  event: AchievementUnlockEvent | null;
  unlockedCount: number;
  totalCount: number;
  onDismiss: () => void;
  onOpenAchievements: () => void;
}

const RARITY_ICONS: Record<AchievementRarity, React.FC<{ className?: string }>> = {
  bronze: Award,
  silver: Shield,
  gold: Trophy,
  mythic: Crown,
};

export const AchievementToast: React.FC<AchievementToastProps> = ({
  event,
  unlockedCount,
  totalCount,
  onDismiss,
  onOpenAchievements,
}) => {
  const lang = useLanguage();
  const isEn = lang === 'en';

  useEffect(() => {
    if (!event) return;
    const timer = window.setTimeout(() => onDismiss(), 4800);
    return () => window.clearTimeout(timer);
  }, [event, onDismiss]);

  if (!event) return null;

  const rarity = RARITY_META[event.rarity];
  const rarityLabel = getLocalizedRarityLabel(event.rarity, rarity.label, lang);
  const baseDef = ACHIEVEMENTS.find((a) => a.id === event.id);
  const localizedDef = baseDef ? getLocalizedAchievement(baseDef, lang) : null;
  const title = localizedDef?.title ?? event.title;
  const description = localizedDef?.description ?? event.description;
  const Icon = RARITY_ICONS[event.rarity];

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-3"
    >
      <div
        key={`${event.id}-${event.unlockedAt}`}
        role="status"
        aria-live="polite"
        className="ach-toast-enter pointer-events-auto w-full max-w-[440px] overflow-hidden rounded-2xl border bg-[#160e2a]/95 text-[#f5e6c4] shadow-[0_18px_50px_rgba(0,0,0,0.75)] backdrop-blur-md"
        style={{
          borderColor: rarity.border,
          boxShadow: `0 18px 50px rgba(0,0,0,0.75), 0 0 28px ${rarity.glow}`,
        }}
      >
      <div className="flex items-start gap-3.5 p-3.5">
        <button
          type="button"
          onClick={() => {
            onDismiss();
            onOpenAchievements();
          }}
          className="flex min-w-0 flex-1 items-start gap-3 text-start focus-visible:outline-2 focus-visible:outline-[#f6d98a]"
        >
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-[#23163f]"
            style={{
              borderColor: rarity.border,
              color: rarity.color,
              boxShadow: `inset 0 0 14px ${rarity.glow}`,
            }}
          >
            <Icon className="h-5 w-5" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold tracking-wide" style={{ color: rarity.color }}>
              {isEn
                ? `Achievement Unlocked · ${rarityLabel}`
                : `دستاورد جدید گشوده شد · ${rarityLabel}`}
            </p>
            <h3 className="mt-0.5 truncate text-sm font-extrabold text-[#fff3c4]">
              {title}
            </h3>
            <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[#d9c7a3]">
              {description}
            </p>
            <p className="mt-1.5 text-[11px] text-[#cbb894]/80">
              {isEn ? (
                <>
                  <span className="tabular-nums font-bold text-[#f6d98a]">
                    {formatNumber(unlockedCount, lang)}
                  </span>{' '}
                  of{' '}
                  <span className="tabular-nums font-bold text-[#f6d98a]">
                    {formatNumber(totalCount, lang)}
                  </span>{' '}
                  achievements · Click to view
                </>
              ) : (
                <>
                  <span className="tabular-nums font-bold text-[#f6d98a]">
                    {formatNumber(unlockedCount, lang)}
                  </span>{' '}
                  از{' '}
                  <span className="tabular-nums font-bold text-[#f6d98a]">
                    {formatNumber(totalCount, lang)}
                  </span>{' '}
                  دستاورد · برای مشاهده بزنید
                </>
              )}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onDismiss}
          aria-label={isEn ? 'Dismiss achievement toast' : 'بستن اعلان دستاورد'}
          className="shrink-0 rounded-lg p-1 text-[#cbb894]/70 transition-colors hover:bg-white/5 hover:text-[#f6d98a]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="h-[2.5px] w-full bg-white/5">
        <div
          className={`ach-toast-bar h-full w-full ${isEn ? 'origin-left' : 'origin-right'}`}
          style={{ backgroundColor: rarity.color }}
        />
      </div>
      </div>
    </div>
  );
};
