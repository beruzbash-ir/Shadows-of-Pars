import React from 'react';
import { Flame, Heart, Sparkles, Sword, X, Zap } from 'lucide-react';
import type { HudSnapshot, StageUpgradeKey } from '../game/types';
import {
  getStageUpgradeNextCost,
  normalizeStageUpgrades,
  STAGE_UPGRADE_DEFS,
} from '../game/upgrades';
import { formatNumber, getLocalizedStageUpgradeDef, useLanguage } from '../i18n';

interface StageUpgradeModalProps {
  isOpen: boolean;
  hud: HudSnapshot;
  onBuyUpgrade: (key: StageUpgradeKey) => boolean;
  onProceedNextStage: () => void;
  onClose: () => void;
}

const UPGRADE_ICONS: Record<StageUpgradeKey, React.ReactNode> = {
  health: <Heart className="h-5 w-5 text-[#ff7b89]" />,
  damage: <Sword className="h-5 w-5 text-[#ffd269]" />,
  dash: <Zap className="h-5 w-5 text-[#7fe8ff]" />,
  simurgh: <Flame className="h-5 w-5 text-[#ffb65c]" />,
};

export const StageUpgradeModal: React.FC<StageUpgradeModalProps> = ({
  isOpen,
  hud,
  onBuyUpgrade,
  onProceedNextStage,
  onClose,
}) => {
  const lang = useLanguage();
  const isEn = lang === 'en';

  if (!isOpen) return null;

  const pending = hud.pendingStageClear;
  const upgrades = normalizeStageUpgrades(hud.stageUpgrades);
  const orbs = hud.lightOrbs ?? 0;

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={() => {
        if (!pending) onClose();
      }}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#e2b857]/35 bg-[#161124]/95 text-[#f5e6c4] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#e2b857]/20 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-[#ffe27a]" />
            <div>
              <h2 className="text-base font-extrabold text-[#f6d98a] sm:text-lg">
                {pending
                  ? isEn
                    ? 'Kiani Upgrades — Trial to Trial'
                    : 'ارتقای کیانی — خوان به خوان'
                  : isEn
                    ? "Haman's Light Upgrades"
                    : 'ارتقاهای نورانی هامان'}
              </h2>
              <p className="text-xs text-[#cbb894]">
                {isEn
                  ? 'Use Light Orbs to empower Haman’s vitality, strike, and divine Farr before upcoming trials.'
                  : 'با گوهرهای نور، توان رزم و فرّ ایزدی هامان را پیش از نبردهای پیش‌رو تقویت کنید.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-lg border border-[#e2b857]/35 bg-[#211838] px-3 py-1.5 text-xs font-bold text-[#ffe27a]">
              <Sparkles className="h-3.5 w-3.5" />
              <span className="whitespace-nowrap">{isEn ? 'Light Orbs:' : 'گوهر نور:'}</span>
              <span className="tabular-nums text-sm font-extrabold text-white">
                {formatNumber(orbs, lang)}
              </span>
            </div>
            {!pending && (
              <button
                type="button"
                onClick={onClose}
                aria-label={isEn ? 'Close Upgrade Window' : 'بستن پنجره ارتقا'}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e2b857]/25 bg-[#211838] text-[#cbb894] transition-colors hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {pending && (
            <div className="mb-4 rounded-lg border border-[#7fe8a8]/35 bg-[#112622] px-4 py-3 text-start">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-extrabold text-[#9effc3]">
                  {isEn ? (
                    <>
                      Trial{' '}
                      <span className="tabular-nums">
                        {formatNumber(pending.completedLevel + 1, lang)}
                      </span>{' '}
                      Cleared!
                    </>
                  ) : (
                    <>
                      خوان{' '}
                      <span className="tabular-nums">
                        {formatNumber(pending.completedLevel + 1, lang)}
                      </span>{' '}
                      فتح شد!
                    </>
                  )}
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded bg-[#1a3c34] px-2.5 py-1 text-xs font-bold tabular-nums text-[#ffe27a]">
                    +{formatNumber(pending.orbsEarned, lang)} {isEn ? 'Light Orbs' : 'گوهر نور'}
                  </span>
                  {(pending.xpEarned ?? 0) > 0 && (
                    <span className="rounded bg-[#173042] px-2.5 py-1 text-xs font-bold tabular-nums text-[#7fe8ff]">
                      +{formatNumber(pending.xpEarned ?? 0, lang)} {isEn ? 'XP' : 'تجربه'}
                    </span>
                  )}
                  {(pending.scoreEarned ?? 0) > 0 && (
                    <span className="rounded bg-[#2b2042] px-2.5 py-1 text-xs font-bold tabular-nums text-[#ffd57e]">
                      +{formatNumber(pending.scoreEarned ?? 0, lang)} {isEn ? 'Score' : 'امتیاز'}
                    </span>
                  )}
                </div>
              </div>
              <p className="mt-1 text-xs text-[#cbb894]">
                {isEn
                  ? 'Spend your gathered Light Orbs now for the next trial, or continue directly.'
                  : 'می‌توانید همین‌جا گوهرهای اندوخته را برای خوان بعدی خرج کنید یا مستقیم ادامه دهید.'}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {STAGE_UPGRADE_DEFS.map((rawDef) => {
              const def = getLocalizedStageUpgradeDef(rawDef, lang);
              const rank = upgrades[def.key];
              const nextCost = getStageUpgradeNextCost(def.key, rank);
              const isMaxed = nextCost === null;
              const canAfford = nextCost !== null && orbs >= nextCost;

              return (
                <div
                  key={def.key}
                  className="flex flex-col justify-between rounded-xl border border-[#e2b857]/25 bg-[#1d1532] p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#e2b857]/25 bg-[#140e24]">
                          {UPGRADE_ICONS[def.key]}
                        </div>
                        <div>
                          <h3 className="text-sm font-extrabold text-[#f6d98a]">{def.title}</h3>
                          <p className="text-[11px] font-semibold text-[#7fe8a8]">
                            {def.effectPerRank}
                          </p>
                        </div>
                      </div>

                      <span className="shrink-0 rounded bg-[#140e24] px-2 py-0.5 text-[11px] font-bold tabular-nums text-[#e7d7b4]">
                        {isEn
                          ? `Rank ${formatNumber(rank, lang)}/${formatNumber(def.maxRank, lang)}`
                          : `رتبه ${formatNumber(rank, lang)}/${formatNumber(def.maxRank, lang)}`}
                      </span>
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-[#cbb894]">{def.subtitle}</p>

                    <div className="mt-3 flex gap-1.5" aria-hidden="true">
                      {Array.from({ length: def.maxRank }, (_, i) => (
                        <div
                          key={i}
                          className={`h-1.5 flex-1 rounded-sm ${
                            i < rank ? 'bg-[#f6c453]' : 'bg-[#2e234a]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onBuyUpgrade(def.key)}
                    disabled={!canAfford || isMaxed}
                    className={`mt-4 flex min-h-[42px] w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-extrabold transition-colors ${
                      isMaxed
                        ? 'cursor-default border border-[#7fe8a8]/30 bg-[#142a25] text-[#9effc3]'
                        : canAfford
                          ? 'bg-[#d9a441] text-[#170e28] hover:bg-[#eab956]'
                          : 'cursor-not-allowed border border-[#e2b857]/20 bg-[#140e24] text-[#9c8c72]'
                    }`}
                  >
                    {isMaxed ? (
                      <span>{isEn ? 'Maxed' : 'تکمیل‌شده'}</span>
                    ) : (
                      <>
                        <span>{isEn ? 'Upgrade' : 'ارتقا'}</span>
                        <span className="tabular-nums">
                          ({formatNumber(nextCost, lang)} {isEn ? 'Orbs' : 'گوهر'})
                        </span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#e2b857]/20 bg-[#120d20] px-5 py-3.5">
          {pending ? (
            <button
              type="button"
              onClick={onProceedNextStage}
              className="flex min-h-[42px] items-center justify-center whitespace-nowrap rounded-lg bg-[#d9a441] px-6 text-sm font-extrabold text-[#170e28] shadow-lg transition-colors hover:bg-[#eab956]"
            >
              {isEn ? 'Continue to Next Trial' : 'ادامه به خوان بعد'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="flex min-h-[42px] items-center justify-center whitespace-nowrap rounded-lg border border-[#e2b857]/35 bg-[#211838] px-5 text-xs font-bold text-[#f6d98a] transition-colors hover:bg-[#2d214b]"
            >
              {isEn ? 'Close & Return to Battle' : 'بستن و بازگشت به نبرد'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
