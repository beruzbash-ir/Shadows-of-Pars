import React, { useState } from 'react';
import { Award, CheckCircle2, Crown, Lock, Shield, Trophy, X } from 'lucide-react';
import {
  ACHIEVEMENTS,
  CATEGORY_LABELS,
  RARITY_META,
  getAchievementProgress,
} from '../game/achievements';
import type { AchievementCategory, AchievementRarity, MetaProgress } from '../game/types';
import {
  formatNumber,
  getLocalizedAchievement,
  getLocalizedAchievementCategoryLabel,
  getLocalizedRarityLabel,
  useLanguage,
} from '../i18n';

interface AchievementsModalProps {
  open: boolean;
  meta: MetaProgress;
  onClose: () => void;
}

const RARITY_ICONS: Record<AchievementRarity, React.FC<{ className?: string }>> = {
  bronze: Award,
  silver: Shield,
  gold: Trophy,
  mythic: Crown,
};

const CATEGORIES: Array<'all' | AchievementCategory> = [
  'all',
  'combat',
  'exploration',
  'mastery',
  'story',
];

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  open,
  meta,
  onClose,
}) => {
  const lang = useLanguage();
  const isEn = lang === 'en';
  const [filter, setFilter] = useState<'all' | AchievementCategory>('all');

  if (!open) return null;

  const unlockedSet = new Set(meta.achievements);
  const unlockedCount = ACHIEVEMENTS.filter((a) => unlockedSet.has(a.id)).length;
  const completionPct = Math.round((unlockedCount / ACHIEVEMENTS.length) * 100);

  const visibleAchievements = ACHIEVEMENTS.filter(
    (a) => filter === 'all' || a.category === filter
  ).sort((a, b) => {
    const aOpen = unlockedSet.has(a.id) ? 1 : 0;
    const bOpen = unlockedSet.has(b.id) ? 1 : 0;
    return bOpen - aOpen;
  });

  const stats = meta.stats;

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-label={isEn ? 'Hall of Heroic Achievements' : 'تالار دستاوردهای قهرمانی'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#d9a441]/35 bg-[#160f28] p-6 text-[#f5e6c4] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#d9a441]/15 pb-4">
          <div>
            <h2 className="text-xl font-extrabold text-[#f6d98a]">
              {isEn ? 'Hall of Persian Heroic Achievements' : 'تالار دستاوردهای قهرمانی پارس'}
            </h2>
            <p className="mt-1 text-xs text-[#cbb894]">
              {isEn ? (
                <>
                  Unlocked:{' '}
                  <span className="tabular-nums font-bold text-[#f6d98a]">
                    {formatNumber(unlockedCount, lang)}
                  </span>{' '}
                  of{' '}
                  <span className="tabular-nums font-bold text-[#f5e6c4]">
                    {formatNumber(ACHIEVEMENTS.length, lang)}
                  </span>{' '}
                  · Completion:{' '}
                  <span className="tabular-nums font-bold text-[#7fe8ff]">
                    {formatNumber(completionPct, lang)}%
                  </span>
                </>
              ) : (
                <>
                  دستاوردهای گشوده‌شده:{' '}
                  <span className="tabular-nums font-bold text-[#f6d98a]">
                    {formatNumber(unlockedCount, lang)}
                  </span>{' '}
                  از{' '}
                  <span className="tabular-nums font-bold text-[#f5e6c4]">
                    {formatNumber(ACHIEVEMENTS.length, lang)}
                  </span>{' '}
                  · میزان تکمیل:{' '}
                  <span className="tabular-nums font-bold text-[#7fe8ff]">
                    {formatNumber(completionPct, lang)}٪
                  </span>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close Achievements' : 'بستن دستاوردها'}
            className="rounded-lg p-1.5 text-[#cbb894] transition-colors hover:bg-white/5 hover:text-[#f6d98a]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Completion Progress & Heroic Record */}
        <div className="mt-4">
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#24183f]">
            <div
              className={`h-full rounded-full transition-transform duration-300 ${
                isEn
                  ? 'bg-gradient-to-r from-[#7fe8ff] via-[#f6c453] to-[#d9a441] origin-left'
                  : 'bg-gradient-to-l from-[#7fe8ff] via-[#f6c453] to-[#d9a441] origin-right'
              }`}
              style={{ width: `${completionPct}%` }}
            />
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-[#d9a441]/15 bg-[#1b1232] px-3 py-2">
              <p className="text-[11px] text-[#cbb894]">
                {isEn ? 'Shadow Foes Slain' : 'کشتار سپاه سایه'}
              </p>
              <p className="mt-0.5 text-base font-extrabold tabular-nums text-[#f6d98a]">
                {formatNumber(stats?.totalKills ?? 0, lang)}
              </p>
            </div>
            <div className="rounded-xl border border-[#d9a441]/15 bg-[#1b1232] px-3 py-2">
              <p className="text-[11px] text-[#cbb894]">
                {isEn ? 'Best No-Hit Streak' : 'بیشترین شکست بی‌آسیب'}
              </p>
              <p className="mt-0.5 text-base font-extrabold tabular-nums text-[#7fe8ff]">
                {formatNumber(stats?.bestNoHitKills ?? 0, lang)}
              </p>
            </div>
            <div className="rounded-xl border border-[#d9a441]/15 bg-[#1b1232] px-3 py-2">
              <p className="text-[11px] text-[#cbb894]">
                {isEn ? 'Successful Parries' : 'ضدحمله‌های موفق'}
              </p>
              <p className="mt-0.5 text-base font-extrabold tabular-nums text-[#f6d98a]">
                {formatNumber(stats?.totalParries ?? 0, lang)}
              </p>
            </div>
            <div className="rounded-xl border border-[#d9a441]/15 bg-[#1b1232] px-3 py-2">
              <p className="text-[11px] text-[#cbb894]">
                {isEn ? 'Best Combo Chain' : 'بیشترین زنجیره (Combo)'}
              </p>
              <p className="mt-0.5 text-base font-extrabold tabular-nums text-[#7fe8a8]">
                {formatNumber(stats?.bestCombo ?? 0, lang)}
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Category Filter */}
        <div className="mt-4 flex flex-wrap gap-2 border-b border-[#d9a441]/15 pb-3 text-xs font-bold">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 transition-colors ${
                filter === cat
                  ? 'bg-[#d9a441] text-[#170e28]'
                  : 'bg-[#23173e] text-[#cbb894] hover:text-[#f6d98a]'
              }`}
            >
              {cat === 'all'
                ? isEn
                  ? 'All Achievements'
                  : 'همه دستاوردها'
                : getLocalizedAchievementCategoryLabel(cat, CATEGORY_LABELS[cat], lang)}
            </button>
          ))}
        </div>

        {/* Achievement List */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {visibleAchievements.map((rawAch) => {
            const ach = getLocalizedAchievement(rawAch, lang);
            const isUnlocked = unlockedSet.has(ach.id);
            const rarity = RARITY_META[ach.rarity];
            const Icon = RARITY_ICONS[ach.rarity];
            const progress = getAchievementProgress(rawAch, meta);
            const pct = progress
              ? Math.round((progress.current / Math.max(1, progress.target)) * 100)
              : isUnlocked
                ? 100
                : 0;

            return (
              <div
                key={ach.id}
                className={`flex items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                  isUnlocked
                    ? 'bg-[#1f153a]/90'
                    : 'border-[#d9a441]/12 bg-[#130c24]/80 opacity-80'
                }`}
                style={
                  isUnlocked
                    ? {
                        borderColor: rarity.border,
                        boxShadow: `inset 0 0 24px ${rarity.glow}`,
                      }
                    : undefined
                }
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                    isUnlocked
                      ? 'bg-[#281b47]'
                      : 'border-[#d9a441]/15 bg-[#1a1130] text-[#cbb894]/45'
                  }`}
                  style={
                    isUnlocked
                      ? { borderColor: rarity.border, color: rarity.color }
                      : undefined
                  }
                >
                  {isUnlocked ? <Icon className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3
                      className={`text-sm font-extrabold ${
                        isUnlocked ? 'text-[#fff3c4]' : 'text-[#cbb894]'
                      }`}
                    >
                      {ach.title}
                    </h3>
                    {isUnlocked && (
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0"
                        style={{ color: rarity.color }}
                        aria-label={isEn ? 'Unlocked' : 'گشوده شده'}
                      />
                    )}
                  </div>

                  <p className="mt-0.5 text-[11px] text-[#cbb894]/80">
                    <span style={{ color: isUnlocked ? rarity.color : undefined }}>
                      {getLocalizedRarityLabel(ach.rarity, rarity.label, lang)}
                    </span>{' '}
                    · {getLocalizedAchievementCategoryLabel(ach.category, CATEGORY_LABELS[ach.category], lang)}
                  </p>

                  <p className="mt-1.5 text-xs leading-relaxed text-[#e7d7b4]/85">
                    {ach.description}
                  </p>

                  {progress && (
                    <div className="mt-2">
                      <div className="flex items-center justify-between text-[11px] text-[#cbb894]">
                        <span>{isEn ? 'Progress' : 'پیشرفت'}</span>
                        <span className="tabular-nums font-semibold text-[#f5e6c4]">
                          {isEn
                            ? `${formatNumber(progress.current, lang)} / ${formatNumber(progress.target, lang)}`
                            : `${formatNumber(progress.current, lang)} از ${formatNumber(progress.target, lang)}`}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#261a42]">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: isUnlocked ? rarity.color : '#a68239',
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
