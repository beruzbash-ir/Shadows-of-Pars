import React from 'react';
import { Volume2, X } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { CHARACTERS, NPC_PLACEMENTS, SIDE_QUESTS } from '../game/characters';
import { ABILITY_LORE, ABILITY_NAMES, REGIONS } from '../game/story';
import type { AbilityKey, MetaProgress } from '../game/types';
import { formatTimeAttackMs } from '../services/timeAttackLeaderboard';
import {
  formatNumber,
  getLocalizedAbilityLore,
  getLocalizedAbilityName,
  getLocalizedCharacter,
  getLocalizedRegion,
  getLocalizedSideQuest,
  useLanguage,
} from '../i18n';

interface AtlasModalProps {
  open: boolean;
  currentLevel: number;
  meta: MetaProgress;
  onTravel: (levelIndex: number) => void;
  onStartTimeAttack: (levelIndex: number) => void;
  onClose: () => void;
}

export const AtlasModal: React.FC<AtlasModalProps> = ({
  open,
  currentLevel,
  meta,
  onTravel,
  onStartTimeAttack,
  onClose,
}) => {
  const lang = useLanguage();
  const isEn = lang === 'en';

  if (!open) return null;

  const unlockedCount = Math.min(meta.maxLV + 1, REGIONS.length);
  const currentRegion = getLocalizedRegion(REGIONS[currentLevel] || REGIONS[0], lang);
  const unlockedAbilities = (Object.keys(meta.abilities) as AbilityKey[]).filter(
    (k) => meta.abilities[k]
  );

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-label={isEn ? "Hero's World Atlas" : 'سفرنامه قهرمان'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#d9a441]/35 bg-[#160f28] p-6 text-[#f5e6c4] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#d9a441]/15 pb-4">
          <div>
            <h2 className="text-xl font-extrabold text-[#f6d98a]">
              {isEn ? "Hero's World Atlas · Seven Trials of Persia" : 'سفرنامه قهرمان · هفت‌خوان پارس'}
            </h2>
            <p className="mt-1 text-xs text-[#cbb894]">
              {isEn ? 'Regions Unlocked:' : 'مناطق گشوده‌شده:'}{' '}
              <span className="tabular-nums font-semibold">{formatNumber(unlockedCount, lang)}</span>{' '}
              {isEn ? 'of' : 'از'}{' '}
              <span className="tabular-nums font-semibold">{formatNumber(REGIONS.length, lang)}</span>{' '}
              · {isEn ? 'Permanent Powers:' : 'توانایی‌های ماندگار:'}{' '}
              <span className="tabular-nums font-semibold">
                {formatNumber(unlockedAbilities.length, lang)}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close World Atlas' : 'بستن سفرنامه'}
            className="rounded-lg p-1.5 text-[#cbb894] transition-colors hover:bg-white/5 hover:text-[#f6d98a]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 divide-y divide-[#d9a441]/10">
          {REGIONS.map((rawRegion, idx) => {
            const region = getLocalizedRegion(rawRegion, lang);
            const unlocked = idx <= meta.maxLV;
            const completed =
              (meta.completedLevels ?? []).includes(idx) ||
              idx < meta.maxLV ||
              (idx === REGIONS.length - 1 && Boolean(meta.achievedEnding));
            const bestTaMs = meta.timeAttackBestMs?.[idx];
            const isActive = idx === currentLevel;
            const regionNpcs = NPC_PLACEMENTS.filter((n) => n.levelIndex === idx);
            const rawQuest = SIDE_QUESTS.find((q) => q.levelIndex === idx);
            const regionQuest = rawQuest ? getLocalizedSideQuest(rawQuest, lang) : undefined;
            const companionNames = Array.from(
              new Set(
                regionNpcs
                  .map((n) => {
                    const ch = CHARACTERS[n.characterId];
                    return ch ? getLocalizedCharacter(ch, lang).name : '';
                  })
                  .filter(Boolean)
              )
            ).join(isEn ? ', ' : '، ');
            return (
              <div
                key={region.id}
                className={`flex items-center justify-between gap-4 py-3.5 transition-colors ${
                  isActive ? 'bg-[#d9a441]/10 px-3 -mx-3 rounded-xl' : ''
                } ${!unlocked ? 'opacity-45' : ''}`}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 text-xl" aria-hidden="true">
                    {region.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-[#f6d98a]">
                      <span>
                        {isEn
                          ? `Trial ${idx + 1}: ${region.name}`
                          : `منطقه‌ی ${formatNumber(idx + 1, lang)}: ${region.name}`}
                      </span>
                      <span className="text-xs font-normal text-[#cbb894]">
                        · {region.biomeLabel}
                        {region.bossName
                          ? isEn
                            ? ` · Guardian: ${region.bossName}`
                            : ` · نگهبان: ${region.bossName}`
                          : ''}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#e7d7b4]/80">
                      {region.shortDesc}
                    </p>
                    {(companionNames || regionQuest || typeof bestTaMs === 'number') && (
                      <p className="mt-1 text-xs text-[#f6c453]/85">
                        {companionNames
                          ? isEn
                            ? `Encounter: ${companionNames}`
                            : `دیدار: ${companionNames}`
                          : ''}
                        {companionNames && regionQuest ? ' · ' : ''}
                        {regionQuest
                          ? isEn
                            ? `Side Quest: ${regionQuest.title}`
                            : `مأموریت فرعی: ${regionQuest.title}`
                          : ''}
                        {(companionNames || regionQuest) && typeof bestTaMs === 'number' ? ' · ' : ''}
                        {typeof bestTaMs === 'number' && (
                          <span className="text-[#7fe8ff]">
                            {isEn ? 'Best Time Attack: ' : 'بهترین زمان سرعت‌دو: '}
                            <span dir="ltr" className="font-mono tabular-nums">
                              {formatTimeAttackMs(bestTaMs)}
                            </span>
                          </span>
                        )}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {completed && (
                    <button
                      type="button"
                      onClick={() => onStartTimeAttack(idx)}
                      className="shrink-0 whitespace-nowrap rounded-lg border border-[#7fe8ff]/45 bg-[#122444] px-3 py-1.5 text-xs font-bold text-[#9ceeff] transition-colors hover:bg-[#1a3461]"
                    >
                      {isEn ? 'Time Attack' : 'سرعت‌دو'}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onTravel(idx)}
                    className={`shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors ${
                      unlocked
                        ? 'bg-[#d9a441] text-[#170e28] hover:bg-[#eab956]'
                        : 'cursor-not-allowed bg-white/10 text-[#cbb894]'
                    }`}
                  >
                    {unlocked
                      ? isActive
                        ? isEn
                          ? 'Restart'
                          : 'شروع مجدد'
                        : isEn
                          ? 'Travel'
                          : 'سفر به منطقه'
                      : isEn
                        ? 'Locked'
                        : 'قفل'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 border-t border-[#d9a441]/15 pt-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-bold text-[#f6d98a]">
              {isEn ? `Current Region Chronicle: ${currentRegion.name}` : `روایت منطقه‌ی کنونی: ${currentRegion.name}`}
            </h3>
            <button
              type="button"
              onClick={() =>
                soundEngine.say(`${currentRegion.name}. ${currentRegion.chronicle}`, 'narrator', true, {
                  interrupt: true,
                })
              }
              className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#d9a441]/30 bg-[#23173e] px-3 py-1.5 text-xs font-medium text-[#f6d98a] hover:bg-[#312154]"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>{isEn ? 'Listen' : 'شنیدن روایت'}</span>
            </button>
          </div>
          <p className="mt-2 text-sm leading-7 text-[#f1dfb4]">{currentRegion.chronicle}</p>

          {unlockedAbilities.length > 0 && (
            <div className="mt-4 space-y-1.5 border-t border-[#d9a441]/10 pt-3">
              <p className="text-xs font-bold text-[#f6c453]">
                {isEn ? 'Unlocked Powers:' : 'توانایی‌های کسب‌شده:'}
              </p>
              {unlockedAbilities.map((k) => (
                <p key={k} className="text-xs leading-relaxed text-[#cbb894]">
                  <span className="font-semibold text-[#f5e6c4]">
                    {getLocalizedAbilityName(k, lang)}:
                  </span>{' '}
                  {getLocalizedAbilityLore(k, lang)}
                </p>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
