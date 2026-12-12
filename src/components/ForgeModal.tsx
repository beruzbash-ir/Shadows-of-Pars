import React, { useEffect, useId, useState } from 'react';
import { ArrowUpRight, Box, Check, Eye, Hammer, Sparkles, X } from 'lucide-react';
import { getShardBiomeMotif } from '../game/ancientRelics';
import { REGIONS } from '../game/story';
import type { MetaProgress, SwordStyleId } from '../game/types';
import { AncientShardIcon } from './RelicArtwork';
import { HERO_ICONS } from '../game/heroSpriteData';
import {
  ANCIENT_SHARDS,
  BOW_TIERS,
  MACE_TIERS,
  QUIVER_TIERS,
  WEAPON_TIERS,
  getBowTierByLevel,
  getEffectiveWeaponConfig,
  getHeroLevelBonuses,
  getMaceTierByLevel,
  getQuiverTierByLevel,
} from '../game/weapons';
import {
  formatNumber,
  getLocalizedBowTier,
  getLocalizedMaceTier,
  getLocalizedQuiverTier,
  getLocalizedRegion,
  getLocalizedShardMotif,
  getLocalizedWeaponTier,
  useLanguage,
} from '../i18n';

type ForgeTab = 'sword' | 'mace' | 'bow' | 'quiver';

interface ForgeModalProps {
  open: boolean;
  meta: MetaProgress;
  onUpgradeWeapon: () => void;
  onUpgradeMace: () => void;
  onUpgradeBow: () => void;
  onUpgradeQuiver: () => void;
  onEquipStyle: (styleId: SwordStyleId) => void;
  onOpenWeapons3D: () => void;
  onClose: () => void;
}

const SwordSvgPreview: React.FC<{
  bladeColor: string;
  guardColor: string;
  glowColor: string;
  sizeClass?: string;
}> = ({ glowColor, sizeClass = 'h-9 w-24' }) => (
  <img
    src={HERO_ICONS.sword.d}
    alt=""
    aria-hidden="true"
    draggable={false}
    className={`${sizeClass} shrink-0 object-contain`}
    style={{ filter: `drop-shadow(0 0 3px ${glowColor})` }}
  />
);

const MaceSvgPreview: React.FC<{
  headColor: string;
  trimColor: string;
  glowColor: string;
  sizeClass?: string;
}> = ({ glowColor, sizeClass = 'h-9 w-24' }) => (
  <img
    src={HERO_ICONS.mace.d}
    alt=""
    aria-hidden="true"
    draggable={false}
    className={`${sizeClass} shrink-0 object-contain`}
    style={{ filter: `drop-shadow(0 0 3px ${glowColor})` }}
  />
);

const BowSvgPreview: React.FC<{
  woodColor: string;
  trimColor: string;
  arrowColor: string;
  glowColor: string;
  sizeClass?: string;
}> = ({ glowColor, sizeClass = 'h-9 w-24' }) => (
  <img
    src={HERO_ICONS.bow.d}
    alt=""
    aria-hidden="true"
    draggable={false}
    className={`${sizeClass} shrink-0 object-contain`}
    style={{ filter: `drop-shadow(0 0 3px ${glowColor})` }}
  />
);

const QuiverSvgPreview: React.FC<{
  bodyColor: string;
  trimColor: string;
  fletchColor: string;
  glowColor: string;
  maxArrows: number;
  sizeClass?: string;
}> = ({ glowColor, sizeClass = 'h-9 w-24' }) => (
  <img
    src={HERO_ICONS.quiver.d}
    alt=""
    aria-hidden="true"
    draggable={false}
    className={`${sizeClass} shrink-0 object-contain`}
    style={{ filter: `drop-shadow(0 0 3px ${glowColor})` }}
  />
);

interface CompareStatRowProps {
  label: string;
  currentVal: number;
  previewVal: number;
  maxVal: number;
  unit?: string;
  isEn: boolean;
  lang: 'fa' | 'en';
}

const CompareStatRow: React.FC<CompareStatRowProps> = ({
  label,
  currentVal,
  previewVal,
  maxVal,
  unit = '',
  isEn,
  lang,
}) => {
  const delta = previewVal - currentVal;
  const safeMax = Math.max(1, maxVal);
  const currPct = Math.max(0, Math.min(100, (currentVal / safeMax) * 100));
  const prevPct = Math.max(0, Math.min(100, (previewVal / safeMax) * 100));
  const basePct = Math.min(currPct, prevPct);
  const gainPct = Math.max(0, prevPct - currPct);
  const lossPct = Math.max(0, currPct - prevPct);

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-[#e7d7b4]">{label}</span>
        <div className="flex items-center gap-2 tabular-nums">
          <span className="text-[#cbb894]">
            {formatNumber(currentVal, lang)}
            {unit}
          </span>
          <span className="text-[#cbb894]/50">{isEn ? '→' : '←'}</span>
          <span
            className={`font-extrabold ${
              delta > 0 ? 'text-[#7fe8a8]' : delta < 0 ? 'text-[#ff9f6a]' : 'text-[#f6d98a]'
            }`}
          >
            {formatNumber(previewVal, lang)}
            {unit}
          </span>
          {delta !== 0 && (
            <span
              className={`min-w-[48px] text-end font-bold ${
                delta > 0 ? 'text-[#7fe8a8]' : 'text-[#ff9f6a]'
              }`}
            >
              ({delta > 0 ? `+${formatNumber(delta, lang)}` : formatNumber(delta, lang)}
              {unit})
            </span>
          )}
        </div>
      </div>
      <div className="relative h-2 w-full overflow-hidden rounded-full bg-[#110a20]">
        <div
          className={`absolute inset-y-0 rounded-full bg-[#d9a441] transition-all duration-300 ${
            isEn ? 'left-0' : 'right-0'
          }`}
          style={{ width: `${basePct}%` }}
        />
        {gainPct > 0 && (
          <div
            className={`absolute inset-y-0 bg-[#4ce898] transition-all duration-300 ${
              isEn ? 'rounded-r-full' : 'rounded-l-full'
            }`}
            style={
              isEn ? { left: `${basePct}%`, width: `${gainPct}%` } : { right: `${basePct}%`, width: `${gainPct}%` }
            }
          />
        )}
        {lossPct > 0 && (
          <div
            className={`absolute inset-y-0 bg-[#ff7e52]/65 transition-all duration-300 ${
              isEn ? 'rounded-r-full' : 'rounded-l-full'
            }`}
            style={
              isEn ? { left: `${basePct}%`, width: `${lossPct}%` } : { right: `${basePct}%`, width: `${lossPct}%` }
            }
          />
        )}
      </div>
    </div>
  );
};

export const ForgeModal: React.FC<ForgeModalProps> = ({
  open,
  meta,
  onUpgradeWeapon,
  onUpgradeMace,
  onUpgradeBow,
  onUpgradeQuiver,
  onEquipStyle,
  onOpenWeapons3D,
  onClose,
}) => {
  const lang = useLanguage();
  const isEn = lang === 'en';
  const quiverLevel = meta.quiverTier ?? 0;
  const [tab, setTab] = useState<ForgeTab>('sword');
  const [previewSwordLv, setPreviewSwordLv] = useState<number>(() =>
    Math.min(WEAPON_TIERS.length - 1, meta.weaponTier + 1)
  );
  const [previewMaceLv, setPreviewMaceLv] = useState<number>(() =>
    Math.min(MACE_TIERS.length - 1, meta.maceTier + 1)
  );
  const [previewBowLv, setPreviewBowLv] = useState<number>(() =>
    Math.min(BOW_TIERS.length - 1, meta.bowTier + 1)
  );
  const [previewQuiverLv, setPreviewQuiverLv] = useState<number>(() =>
    Math.min(QUIVER_TIERS.length - 1, quiverLevel + 1)
  );

  useEffect(() => {
    if (!open) return;
    setPreviewSwordLv(Math.min(WEAPON_TIERS.length - 1, meta.weaponTier + 1));
    setPreviewMaceLv(Math.min(MACE_TIERS.length - 1, meta.maceTier + 1));
    setPreviewBowLv(Math.min(BOW_TIERS.length - 1, meta.bowTier + 1));
    setPreviewQuiverLv(Math.min(QUIVER_TIERS.length - 1, (meta.quiverTier ?? 0) + 1));
  }, [open, meta.weaponTier, meta.maceTier, meta.bowTier, meta.quiverTier]);

  if (!open) return null;

  const effective = getEffectiveWeaponConfig(meta.weaponTier, meta.equippedSwordStyle);
  const currentSword = getLocalizedWeaponTier(WEAPON_TIERS[meta.weaponTier] ?? WEAPON_TIERS[0], lang);
  const currentMace = getLocalizedMaceTier(getMaceTierByLevel(meta.maceTier), lang);
  const currentBow = getLocalizedBowTier(getBowTierByLevel(meta.bowTier), lang);
  const currentQuiver = getLocalizedQuiverTier(getQuiverTierByLevel(quiverLevel), lang);
  const heroBonuses = getHeroLevelBonuses(meta.heroLevel);

  const nextSword = WEAPON_TIERS[meta.weaponTier + 1];
  const nextMace = MACE_TIERS[meta.maceTier + 1];
  const nextBow = BOW_TIERS[meta.bowTier + 1];
  const nextQuiver = QUIVER_TIERS[quiverLevel + 1];
  const collectedSet = new Set(meta.collectedShardIds);

  const previewSword = getLocalizedWeaponTier(WEAPON_TIERS[previewSwordLv] ?? currentSword, lang);
  const previewMace = getLocalizedMaceTier(MACE_TIERS[previewMaceLv] ?? currentMace, lang);
  const previewBow = getLocalizedBowTier(BOW_TIERS[previewBowLv] ?? currentBow, lang);
  const previewQuiver = getLocalizedQuiverTier(QUIVER_TIERS[previewQuiverLv] ?? currentQuiver, lang);

  const swordBaseDamage = 1 + heroBonuses.attackBonus;
  const maceBaseDamage = 3 + heroBonuses.attackBonus;
  const maxSwordTier = WEAPON_TIERS[WEAPON_TIERS.length - 1];
  const maxMaceTier = MACE_TIERS[MACE_TIERS.length - 1];
  const maxBowTier = BOW_TIERS[BOW_TIERS.length - 1];
  const maxQuiverTier = QUIVER_TIERS[QUIVER_TIERS.length - 1];
  const highestUnlockedTierByStyle = WEAPON_TIERS.reduce(
    (acc, t) => {
      if (t.level <= meta.weaponTier) acc[t.styleId] = t.level;
      return acc;
    },
    {} as Partial<Record<SwordStyleId, number>>
  );

  const canUpgradeSelectedSword =
    nextSword?.level === previewSword.level &&
    meta.shards >= previewSword.costShards &&
    (meta.heroLevel ?? 1) >= (previewSword.minHeroLevel ?? 1);
  const canUpgradeSelectedMace =
    nextMace?.level === previewMace.level &&
    meta.shards >= previewMace.costShards &&
    (meta.heroLevel ?? 1) >= (previewMace.minHeroLevel ?? 1);
  const canUpgradeSelectedBow =
    nextBow?.level === previewBow.level &&
    meta.shards >= previewBow.costShards &&
    (meta.heroLevel ?? 1) >= (previewBow.minHeroLevel ?? 1);
  const canUpgradeSelectedQuiver =
    nextQuiver?.level === previewQuiver.level &&
    meta.shards >= previewQuiver.costShards &&
    (meta.heroLevel ?? 1) >= (previewQuiver.minHeroLevel ?? 1);

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-label={isEn ? 'Royal Forge & Weapon Upgrades' : 'آهنگری کیانی و ارتقای سلاح'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#d9a441]/35 bg-[#160f28] p-5 text-[#f5e6c4] shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4 border-b border-[#d9a441]/15 pb-4">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-[#f6d98a]">
              <Hammer className="h-5 w-5 text-[#d9a441]" />
              <span>
                {isEn
                  ? 'Royal Forge · Sword, Mace, Bow & Quiver'
                  : 'آهنگری کیانی · ارتقای شمشیر، گرز، کمان و تیردان'}
              </span>
            </h2>
            <p className="mt-1 text-xs text-[#cbb894]">
              {isEn ? (
                <>
                  Ancient Shards:{' '}
                  <span className="tabular-nums font-extrabold text-[#7fe8ff]">
                    {formatNumber(meta.shards, lang)}
                  </span>{' '}
                  · Map Shards:{' '}
                  <span className="tabular-nums font-semibold text-[#f5e6c4]">
                    {formatNumber(meta.collectedShardIds.length, lang)}/
                    {formatNumber(ANCIENT_SHARDS.length, lang)}
                  </span>{' '}
                  · Warrior Lv:{' '}
                  <span className="tabular-nums font-bold text-[#7fe8a8]">
                    {formatNumber(meta.heroLevel, lang)} (+{formatNumber(heroBonuses.attackBonus, lang)}{' '}
                    ATK, {formatNumber(heroBonuses.maxHp, lang)} HP)
                  </span>{' '}
                  · <span className="text-[#d4bcff]">Skill XP: {formatNumber(meta.skillXp ?? 0, lang)}</span>
                </>
              ) : (
                <>
                  قطعات باستانی موجود:{' '}
                  <span className="tabular-nums font-extrabold text-[#7fe8ff]">
                    {formatNumber(meta.shards, lang)}
                  </span>{' '}
                  قطعه · قطعات نقشه:{' '}
                  <span className="tabular-nums font-semibold text-[#f5e6c4]">
                    {formatNumber(meta.collectedShardIds.length, lang)}/
                    {formatNumber(ANCIENT_SHARDS.length, lang)}
                  </span>{' '}
                  · سطح رزمنده:{' '}
                  <span className="tabular-nums font-bold text-[#7fe8a8]">
                    {formatNumber(meta.heroLevel, lang)} (+{formatNumber(heroBonuses.attackBonus, lang)}{' '}
                    ضربه، {formatNumber(heroBonuses.maxHp, lang)} جان)
                  </span>{' '}
                  · <span className="text-[#d4bcff]">تجربه مهارت: {formatNumber(meta.skillXp ?? 0, lang)}</span>
                </>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenWeapons3D}
              className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#7fe8ff]/45 bg-[#1b2142] px-3 py-1.5 text-xs font-bold text-[#9ceeff] transition-colors hover:bg-[#252e5c]"
            >
              <Box className="h-3.5 w-3.5" />
              <span>{isEn ? '3D Weapon View' : 'نمای سه‌بعدی سلاح'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={isEn ? 'Close Forge' : 'بستن آهنگری'}
              className="rounded-lg p-2 text-[#cbb894] transition-colors hover:bg-white/5 hover:text-[#f6d98a]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Weapon Category Tabs */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#d9a441]/15 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('sword')}
              className={`min-h-[38px] rounded-lg px-4 py-1.5 text-xs font-bold transition-colors ${
                tab === 'sword'
                  ? 'bg-[#d9a441] text-[#170e28]'
                  : 'border border-[#d9a441]/25 bg-[#1d1336] text-[#cbb894] hover:text-[#f6d98a]'
              }`}
            >
              {isEn
                ? `Parsa Sword (Tier ${formatNumber(meta.weaponTier + 1, lang)}/${formatNumber(WEAPON_TIERS.length, lang)})`
                : `شمشیر پارسه (سطح ${formatNumber(meta.weaponTier + 1, lang)}/${formatNumber(WEAPON_TIERS.length, lang)})`}
            </button>
            <button
              type="button"
              onClick={() => setTab('mace')}
              className={`min-h-[38px] rounded-lg px-4 py-1.5 text-xs font-bold transition-colors ${
                tab === 'mace'
                  ? 'bg-[#d9a441] text-[#170e28]'
                  : 'border border-[#d9a441]/25 bg-[#1d1336] text-[#cbb894] hover:text-[#f6d98a]'
              }`}
            >
              {isEn
                ? `Bull Mace (Tier ${formatNumber(meta.maceTier + 1, lang)}/${formatNumber(MACE_TIERS.length, lang)})`
                : `گرز گاوسار (سطح ${formatNumber(meta.maceTier + 1, lang)}/${formatNumber(MACE_TIERS.length, lang)})`}
            </button>
            <button
              type="button"
              onClick={() => setTab('bow')}
              className={`min-h-[38px] rounded-lg px-4 py-1.5 text-xs font-bold transition-colors ${
                tab === 'bow'
                  ? 'bg-[#d9a441] text-[#170e28]'
                  : 'border border-[#d9a441]/25 bg-[#1d1336] text-[#cbb894] hover:text-[#f6d98a]'
              }`}
            >
              {isEn
                ? `Kiani Bow (Tier ${formatNumber(meta.bowTier + 1, lang)}/${formatNumber(BOW_TIERS.length, lang)})`
                : `کمان کیانی (سطح ${formatNumber(meta.bowTier + 1, lang)}/${formatNumber(BOW_TIERS.length, lang)})`}
            </button>
            <button
              type="button"
              onClick={() => setTab('quiver')}
              className={`min-h-[38px] rounded-lg px-4 py-1.5 text-xs font-bold transition-colors ${
                tab === 'quiver'
                  ? 'bg-[#d9a441] text-[#170e28]'
                  : 'border border-[#d9a441]/25 bg-[#1d1336] text-[#cbb894] hover:text-[#f6d98a]'
              }`}
            >
              {isEn
                ? `Quiver (Tier ${formatNumber(quiverLevel + 1, lang)}/${formatNumber(QUIVER_TIERS.length, lang)})`
                : `تیردان (سطح ${formatNumber(quiverLevel + 1, lang)}/${formatNumber(QUIVER_TIERS.length, lang)})`}
            </button>
          </div>
          <span className="flex items-center gap-1.5 text-[11px] text-[#cbb894]">
            <Eye className="h-3.5 w-3.5 text-[#f6d98a]" />
            <span>
              {isEn
                ? 'Click any tier to compare stats'
                : 'برای مقایسهٔ آماری، روی هر سطح کلیک کنید'}
            </span>
          </span>
        </div>

        {/* Comparative Stat Preview Panel */}
        <div
          className={`mt-4 rounded-xl border border-[#d9a441]/30 p-4 ${
            isEn
              ? 'bg-gradient-to-r from-[#1e1438] via-[#1a1130] to-[#140d26]'
              : 'bg-gradient-to-l from-[#1e1438] via-[#1a1130] to-[#140d26]'
          }`}
          aria-label={isEn ? 'Weapon Stat Comparison Preview' : 'پنجره پیش‌نمایش و مقایسه آماری سلاح'}
        >
          {tab === 'sword' && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-[240px_1fr]">
              <div className="flex flex-col justify-between border-b border-[#d9a441]/15 pb-4 md:border-b-0 md:border-e md:pb-0 md:pe-5">
                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#9ceeff]">
                    <span>{isEn ? 'Sword Preview' : 'پنجرهٔ پیش‌نمایش شمشیر'}</span>
                    <span className="tabular-nums">
                      {isEn
                        ? `Tier ${formatNumber(previewSword.level + 1, lang)} of ${formatNumber(WEAPON_TIERS.length, lang)}`
                        : `سطح ${formatNumber(previewSword.level + 1, lang)} از ${formatNumber(WEAPON_TIERS.length, lang)}`}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-center rounded-lg border border-[#d9a441]/20 bg-[#110a20]/80 py-3">
                    <SwordSvgPreview
                      bladeColor={previewSword.bladeColor}
                      guardColor={previewSword.guardColor}
                      glowColor={previewSword.glowColor}
                      sizeClass="h-14 w-36"
                    />
                  </div>
                  <h3 className="mt-3 text-sm font-extrabold text-[#f6d98a]">{previewSword.name}</h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#cbb894]">
                    {previewSword.description}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[#d9a441]/12 pt-2.5 text-[11px]">
                  <span className="text-[#cbb894]">
                    {isEn ? 'Compared to current: ' : 'مقایسه با سطح فعلی: '}
                    <strong className="text-[#f5e6c4]">
                      {isEn
                        ? `Tier ${formatNumber(currentSword.level + 1, lang)}`
                        : `سطح ${formatNumber(currentSword.level + 1, lang)}`}
                    </strong>
                  </span>
                  {nextSword?.level === previewSword.level && (
                    <button
                      type="button"
                      onClick={onUpgradeWeapon}
                      disabled={!canUpgradeSelectedSword}
                      className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-bold transition-colors ${
                        canUpgradeSelectedSword
                          ? 'bg-[#d9a441] text-[#170e28] hover:bg-[#eab956]'
                          : 'cursor-not-allowed bg-[#261c40] text-[#cbb894]/50'
                      }`}
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" />
                      <span>{isEn ? 'Forge' : 'ارتقا'}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-col justify-center space-y-3">
                <CompareStatRow
                  label={isEn ? 'Strike Power (Base & Combo Damage)' : 'قدرت ضربه (آسیب پایه و ضربات پی‌درپی)'}
                  currentVal={swordBaseDamage + currentSword.damageBonus}
                  previewVal={swordBaseDamage + previewSword.damageBonus}
                  maxVal={swordBaseDamage + maxSwordTier.damageBonus}
                  isEn={isEn}
                  lang={lang}
                />
                <CompareStatRow
                  label={isEn ? 'Attack Speed (Swing Tempo)' : 'سرعت حمله (آهنگ چرخش شمشیر)'}
                  currentVal={100 + currentSword.attackSpeedBonus}
                  previewVal={100 + previewSword.attackSpeedBonus}
                  maxVal={100 + maxSwordTier.attackSpeedBonus}
                  unit={isEn ? '%' : '٪'}
                  isEn={isEn}
                  lang={lang}
                />
                <CompareStatRow
                  label={isEn ? 'Strike Reach (Blade Arc)' : 'برد ضربه (گسترهٔ تیغه)'}
                  currentVal={34 + currentSword.reachBonus}
                  previewVal={34 + previewSword.reachBonus}
                  maxVal={34 + maxSwordTier.reachBonus}
                  unit="px"
                  isEn={isEn}
                  lang={lang}
                />
                <CompareStatRow
                  label={isEn ? 'Farr Energy Gain per Hit' : 'بازدهی نیروی ایزدی در هر ضربه'}
                  currentVal={5 + currentSword.energyBonus}
                  previewVal={5 + previewSword.energyBonus}
                  maxVal={5 + maxSwordTier.energyBonus}
                  isEn={isEn}
                  lang={lang}
                />
              </div>
            </div>
          )}

          {tab === 'mace' && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-[240px_1fr]">
              <div className="flex flex-col justify-between border-b border-[#d9a441]/15 pb-4 md:border-b-0 md:border-e md:pb-0 md:pe-5">
                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#9ceeff]">
                    <span>{isEn ? 'Mace Preview' : 'پنجرهٔ پیش‌نمایش گرز'}</span>
                    <span className="tabular-nums">
                      {isEn
                        ? `Tier ${formatNumber(previewMace.level + 1, lang)} of ${formatNumber(MACE_TIERS.length, lang)}`
                        : `سطح ${formatNumber(previewMace.level + 1, lang)} از ${formatNumber(MACE_TIERS.length, lang)}`}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-center rounded-lg border border-[#d9a441]/20 bg-[#110a20]/80 py-3">
                    <MaceSvgPreview
                      headColor={previewMace.headColor}
                      trimColor={previewMace.trimColor}
                      glowColor={previewMace.glowColor}
                      sizeClass="h-14 w-36"
                    />
                  </div>
                  <h3 className="mt-3 text-sm font-extrabold text-[#f6d98a]">{previewMace.name}</h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#cbb894]">
                    {previewMace.description}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[#d9a441]/12 pt-2.5 text-[11px]">
                  <span className="text-[#cbb894]">
                    {isEn ? 'Compared to current: ' : 'مقایسه با سطح فعلی: '}
                    <strong className="text-[#f5e6c4]">
                      {isEn
                        ? `Tier ${formatNumber(currentMace.level + 1, lang)}`
                        : `سطح ${formatNumber(currentMace.level + 1, lang)}`}
                    </strong>
                  </span>
                  {nextMace?.level === previewMace.level && (
                    <button
                      type="button"
                      onClick={onUpgradeMace}
                      disabled={!canUpgradeSelectedMace}
                      className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-bold transition-colors ${
                        canUpgradeSelectedMace
                          ? 'bg-[#d9a441] text-[#170e28] hover:bg-[#eab956]'
                          : 'cursor-not-allowed bg-[#261c40] text-[#cbb894]/50'
                      }`}
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" />
                      <span>{isEn ? 'Forge' : 'ارتقا'}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-col justify-center space-y-3">
                <CompareStatRow
                  label={isEn ? 'Smash Power (Heavy Mace Impact)' : 'قدرت ضربه (کوبش سنگین گرز)'}
                  currentVal={maceBaseDamage + currentMace.damageBonus}
                  previewVal={maceBaseDamage + previewMace.damageBonus}
                  maxVal={maceBaseDamage + maxMaceTier.damageBonus}
                  isEn={isEn}
                  lang={lang}
                />
                <CompareStatRow
                  label={isEn ? 'Swing Speed (Downward Momentum)' : 'سرعت حمله (شتاب فرود گرز)'}
                  currentVal={100 + currentMace.attackSpeedBonus}
                  previewVal={100 + previewMace.attackSpeedBonus}
                  maxVal={100 + maxMaceTier.attackSpeedBonus}
                  unit={isEn ? '%' : '٪'}
                  isEn={isEn}
                  lang={lang}
                />
                <CompareStatRow
                  label={isEn ? 'Shockwave Reach' : 'برد کوبش (موج ضربهٔ سنگین)'}
                  currentVal={48 + currentMace.reachBonus}
                  previewVal={48 + previewMace.reachBonus}
                  maxVal={48 + maxMaceTier.reachBonus}
                  unit="px"
                  isEn={isEn}
                  lang={lang}
                />
                <CompareStatRow
                  label={isEn ? 'Farr Energy Gain per Smash' : 'بازدهی نیروی ایزدی در هر کوبش'}
                  currentVal={6 + currentMace.energyBonus}
                  previewVal={6 + previewMace.energyBonus}
                  maxVal={6 + maxMaceTier.energyBonus}
                  isEn={isEn}
                  lang={lang}
                />
              </div>
            </div>
          )}

          {tab === 'bow' && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-[240px_1fr]">
              <div className="flex flex-col justify-between border-b border-[#d9a441]/15 pb-4 md:border-b-0 md:border-e md:pb-0 md:pe-5">
                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#9ceeff]">
                    <span>{isEn ? 'Bow Preview' : 'پنجرهٔ پیش‌نمایش کمان'}</span>
                    <span className="tabular-nums">
                      {isEn
                        ? `Tier ${formatNumber(previewBow.level + 1, lang)} of ${formatNumber(BOW_TIERS.length, lang)}`
                        : `سطح ${formatNumber(previewBow.level + 1, lang)} از ${formatNumber(BOW_TIERS.length, lang)}`}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-center rounded-lg border border-[#d9a441]/20 bg-[#110a20]/80 py-3">
                    <BowSvgPreview
                      woodColor={previewBow.woodColor}
                      trimColor={previewBow.trimColor}
                      arrowColor={previewBow.arrowColor}
                      glowColor={previewBow.glowColor}
                      sizeClass="h-14 w-36"
                    />
                  </div>
                  <h3 className="mt-3 text-sm font-extrabold text-[#f6d98a]">{previewBow.name}</h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#cbb894]">
                    {previewBow.description}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[#d9a441]/12 pt-2.5 text-[11px]">
                  <span className="text-[#cbb894]">
                    {isEn ? 'Compared to current: ' : 'مقایسه با سطح فعلی: '}
                    <strong className="text-[#f5e6c4]">
                      {isEn
                        ? `Tier ${formatNumber(currentBow.level + 1, lang)}`
                        : `سطح ${formatNumber(currentBow.level + 1, lang)}`}
                    </strong>
                  </span>
                  {nextBow?.level === previewBow.level && (
                    <button
                      type="button"
                      onClick={onUpgradeBow}
                      disabled={!canUpgradeSelectedBow}
                      className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-bold transition-colors ${
                        canUpgradeSelectedBow
                          ? 'bg-[#d9a441] text-[#170e28] hover:bg-[#eab956]'
                          : 'cursor-not-allowed bg-[#261c40] text-[#cbb894]/50'
                      }`}
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" />
                      <span>{isEn ? 'Forge' : 'ارتقا'}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-col justify-center space-y-3">
                <CompareStatRow
                  label={isEn ? 'Arrow Power (Projectile Damage)' : 'قدرت تیر (آسیب پرتابه)'}
                  currentVal={1 + currentBow.damageBonus}
                  previewVal={1 + previewBow.damageBonus}
                  maxVal={1 + maxBowTier.damageBonus}
                  isEn={isEn}
                  lang={lang}
                />
                <CompareStatRow
                  label={isEn ? 'Arrow Flight Velocity' : 'سرعت رهاسازی و پرواز تیر'}
                  currentVal={15 + currentBow.speedBonus}
                  previewVal={15 + previewBow.speedBonus}
                  maxVal={15 + maxBowTier.speedBonus}
                  isEn={isEn}
                  lang={lang}
                />
                <CompareStatRow
                  label={isEn ? 'Draw Speed' : 'آهنگ کشش و آماده‌سازی کمان'}
                  currentVal={100 + currentBow.level * 10}
                  previewVal={100 + previewBow.level * 10}
                  maxVal={100 + maxBowTier.level * 10}
                  unit={isEn ? '%' : '٪'}
                  isEn={isEn}
                  lang={lang}
                />
                <CompareStatRow
                  label={isEn ? 'Farr Energy Gain on Hit' : 'بازدهی نیروی ایزدی در اصابت'}
                  currentVal={4 + currentBow.energyBonus}
                  previewVal={4 + previewBow.energyBonus}
                  maxVal={4 + maxBowTier.energyBonus}
                  isEn={isEn}
                  lang={lang}
                />
              </div>
            </div>
          )}

          {tab === 'quiver' && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-[240px_1fr]">
              <div className="flex flex-col justify-between border-b border-[#d9a441]/15 pb-4 md:border-b-0 md:border-e md:pb-0 md:pe-5">
                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#9ceeff]">
                    <span>{isEn ? 'Quiver Preview' : 'پنجرهٔ پیش‌نمایش تیردان'}</span>
                    <span className="tabular-nums">
                      {isEn
                        ? `Tier ${formatNumber(previewQuiver.level + 1, lang)} of ${formatNumber(QUIVER_TIERS.length, lang)}`
                        : `سطح ${formatNumber(previewQuiver.level + 1, lang)} از ${formatNumber(QUIVER_TIERS.length, lang)}`}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-center rounded-lg border border-[#d9a441]/20 bg-[#110a20]/80 py-3">
                    <QuiverSvgPreview
                      bodyColor={previewQuiver.leatherColor}
                      trimColor={previewQuiver.trimColor}
                      fletchColor={previewQuiver.featherColor}
                      glowColor={previewQuiver.glowColor}
                      maxArrows={previewQuiver.maxArrows}
                      sizeClass="h-14 w-36"
                    />
                  </div>
                  <h3 className="mt-3 text-sm font-extrabold text-[#f6d98a]">{previewQuiver.name}</h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#cbb894]">
                    {previewQuiver.description}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[#d9a441]/12 pt-2.5 text-[11px]">
                  <span className="text-[#cbb894]">
                    {isEn ? 'Compared to current: ' : 'مقایسه با سطح فعلی: '}
                    <strong className="text-[#f5e6c4]">
                      {isEn
                        ? `Tier ${formatNumber(currentQuiver.level + 1, lang)}`
                        : `سطح ${formatNumber(currentQuiver.level + 1, lang)}`}
                    </strong>
                  </span>
                  {nextQuiver?.level === previewQuiver.level && (
                    <button
                      type="button"
                      onClick={onUpgradeQuiver}
                      disabled={!canUpgradeSelectedQuiver}
                      className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-bold transition-colors ${
                        canUpgradeSelectedQuiver
                          ? 'bg-[#d9a441] text-[#170e28] hover:bg-[#eab956]'
                          : 'cursor-not-allowed bg-[#261c40] text-[#cbb894]/50'
                      }`}
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" />
                      <span>{isEn ? 'Forge' : 'ارتقا'}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-col justify-center space-y-3">
                <CompareStatRow
                  label={isEn ? 'Maximum Arrow Capacity' : 'ظرفیت حمل تیر (بیشینه مخزن)'}
                  currentVal={currentQuiver.maxArrows}
                  previewVal={previewQuiver.maxArrows}
                  maxVal={maxQuiverTier.maxArrows}
                  unit={isEn ? ' arrows' : ' تیر'}
                  isEn={isEn}
                  lang={lang}
                />
                <CompareStatRow
                  label={isEn ? 'Battlefield Arrow Recovery' : 'بازسازی خودکار تیر در میدان نبرد'}
                  currentVal={Math.min(
                    currentQuiver.maxArrows,
                    Math.max(2, Math.ceil(currentQuiver.maxArrows * 0.45))
                  )}
                  previewVal={Math.min(
                    previewQuiver.maxArrows,
                    Math.max(2, Math.ceil(previewQuiver.maxArrows * 0.45))
                  )}
                  maxVal={Math.min(
                    maxQuiverTier.maxArrows,
                    Math.max(2, Math.ceil(maxQuiverTier.maxArrows * 0.45))
                  )}
                  unit={isEn ? ' arrows' : ' تیر'}
                  isEn={isEn}
                  lang={lang}
                />
                <CompareStatRow
                  label={isEn ? 'Stage Entry Quiver Refill' : 'بهره‌وری بارگذاری تیر هنگام ورود به خوان'}
                  currentVal={Math.min(
                    currentQuiver.maxArrows,
                    Math.max(3, Math.floor(currentQuiver.maxArrows * 0.6))
                  )}
                  previewVal={Math.min(
                    previewQuiver.maxArrows,
                    Math.max(3, Math.floor(previewQuiver.maxArrows * 0.6))
                  )}
                  maxVal={Math.min(
                    maxQuiverTier.maxArrows,
                    Math.max(3, Math.floor(maxQuiverTier.maxArrows * 0.6))
                  )}
                  unit={isEn ? ' arrows' : ' تیر'}
                  isEn={isEn}
                  lang={lang}
                />
              </div>
            </div>
          )}
        </div>

        {/* Sword 10-Tier Upgrades & Style Tiers */}
        {tab === 'sword' && (
          <div className="mt-3 max-h-[340px] divide-y divide-[#d9a441]/12 overflow-y-auto pe-1">
            {WEAPON_TIERS.map((rawTier) => {
              const tier = getLocalizedWeaponTier(rawTier, lang);
              const isUnlocked = tier.level <= meta.weaponTier;
              const isCurrentPower = tier.level === meta.weaponTier;
              const isNext = nextSword?.level === tier.level;
              const isEquippedStyle = effective.visualTier.styleId === tier.styleId;
              const isStyleRep = highestUnlockedTierByStyle[tier.styleId] === tier.level;
              const isPreviewed = previewSword.level === tier.level;
              const minLv = tier.minHeroLevel ?? 1;
              const hasLevel = (meta.heroLevel ?? 1) >= minLv;
              const hasShards = meta.shards >= tier.costShards;
              const canAfford = isNext && hasShards && hasLevel;

              return (
                <div
                  key={tier.level}
                  role="button"
                  tabIndex={0}
                  onClick={() => setPreviewSwordLv(tier.level)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setPreviewSwordLv(tier.level);
                    }
                  }}
                  className={`flex cursor-pointer flex-col gap-3 rounded-xl px-3 py-3 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                    isPreviewed
                      ? 'bg-[#d9a441]/14 ring-1 ring-[#f6d98a]/50'
                      : isCurrentPower
                        ? 'bg-[#d9a441]/6 hover:bg-[#d9a441]/10'
                        : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <SwordSvgPreview
                      bladeColor={tier.bladeColor}
                      guardColor={tier.guardColor}
                      glowColor={tier.glowColor}
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-extrabold text-[#f6d98a]">{tier.name}</h3>
                        {isUnlocked && (
                          <span className="text-xs font-semibold text-[#7fe8a8]">
                            ·{' '}
                            {isCurrentPower
                              ? isEn
                                ? 'Current Sword Tier'
                                : 'سطح کنونی شمشیر'
                              : isEn
                                ? 'Unlocked'
                                : 'گشوده‌شده'}
                          </span>
                        )}
                        {isPreviewed && (
                          <span className="text-[11px] font-bold text-[#9ceeff]">
                            · {isEn ? 'Comparing' : 'در حال مقایسه'}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs font-medium text-[#e7d7b4]/90">{tier.subtitle}</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#cbb894]">{tier.description}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {isUnlocked ? (
                      isStyleRep ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEquipStyle(tier.styleId);
                          }}
                          disabled={isEquippedStyle}
                          className={`flex min-h-[36px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors ${
                            isEquippedStyle
                              ? 'cursor-default bg-[#2a1f44] text-[#7fe8a8]'
                              : 'border border-[#d9a441]/40 bg-[#23173e] text-[#f6d98a] hover:bg-[#312154]'
                          }`}
                        >
                          {isEquippedStyle ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Sparkles className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {isEquippedStyle
                              ? isEn
                                ? 'Active Style'
                                : 'ظاهر فعال'
                              : isEn
                                ? 'Equip Style'
                                : 'انتخاب این ظاهر'}
                          </span>
                        </button>
                      ) : (
                        <span className="flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#2a1f44]/80 px-3 py-1.5 text-xs font-bold text-[#7fe8a8]">
                          <Check className="h-3.5 w-3.5" />
                          <span>{isEn ? 'Unlocked' : 'گشوده‌شده'}</span>
                        </span>
                      )
                    ) : isNext ? (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpgradeWeapon();
                          }}
                          disabled={!canAfford}
                          className={`flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                            canAfford
                              ? 'bg-[#d9a441] text-[#170e28] hover:bg-[#eab956]'
                              : 'cursor-not-allowed bg-[#23193b] text-[#cbb894]/50'
                          }`}
                        >
                          <Hammer className="h-3.5 w-3.5" />
                          <span>
                            {isEn ? (
                              <>
                                Forge (<span className="tabular-nums">{formatNumber(tier.costShards, lang)}</span> Shards)
                              </>
                            ) : (
                              <>
                                ارتقا (<span className="tabular-nums">{formatNumber(tier.costShards, lang)}</span> قطعه باستانی)
                              </>
                            )}
                          </span>
                        </button>
                        {!canAfford && (
                          <span className="text-[11px] text-[#ff9f6a]">
                            {!hasLevel
                              ? isEn
                                ? `Requires Warrior Lv. ${formatNumber(minLv, lang)}`
                                : `نیازمند سطح رزمنده ${formatNumber(minLv, lang)}`
                              : isEn
                                ? `Requires ${formatNumber(tier.costShards, lang)} Shards`
                                : `نیازمند ${formatNumber(tier.costShards, lang)} قطعه باستانی`}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-xs text-[#cbb894]/60">
                        {isEn
                          ? `Lv.${formatNumber(minLv, lang)}+ · ${formatNumber(tier.costShards, lang)} Shards`
                          : `سطح ${formatNumber(minLv, lang)}+ · ${formatNumber(tier.costShards, lang)} قطعه باستانی`}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Mace 10-Tier Upgrades */}
        {tab === 'mace' && (
          <div className="mt-3 max-h-[340px] divide-y divide-[#d9a441]/12 overflow-y-auto pe-1">
            {MACE_TIERS.map((rawTier) => {
              const tier = getLocalizedMaceTier(rawTier, lang);
              const isUnlocked = tier.level <= meta.maceTier;
              const isCurrent = currentMace.level === tier.level;
              const isNext = nextMace?.level === tier.level;
              const isPreviewed = previewMace.level === tier.level;
              const minLv = tier.minHeroLevel ?? 1;
              const hasLevel = (meta.heroLevel ?? 1) >= minLv;
              const hasShards = meta.shards >= tier.costShards;
              const canAfford = isNext && hasShards && hasLevel;

              return (
                <div
                  key={tier.level}
                  role="button"
                  tabIndex={0}
                  onClick={() => setPreviewMaceLv(tier.level)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setPreviewMaceLv(tier.level);
                    }
                  }}
                  className={`flex cursor-pointer flex-col gap-3 rounded-xl px-3 py-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                    isPreviewed
                      ? 'bg-[#d9a441]/14 ring-1 ring-[#f6d98a]/50'
                      : isCurrent
                        ? 'bg-[#d9a441]/6 hover:bg-[#d9a441]/10'
                        : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <MaceSvgPreview
                      headColor={tier.headColor}
                      trimColor={tier.trimColor}
                      glowColor={tier.glowColor}
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-extrabold text-[#f6d98a]">{tier.name}</h3>
                        {isUnlocked && (
                          <span className="text-xs font-semibold text-[#7fe8a8]">
                            ·{' '}
                            {isCurrent
                              ? isEn
                                ? 'Current Mace Tier'
                                : 'سطح کنونی گرز'
                              : isEn
                                ? 'Unlocked'
                                : 'گشوده‌شده'}
                          </span>
                        )}
                        {isPreviewed && (
                          <span className="text-[11px] font-bold text-[#9ceeff]">
                            · {isEn ? 'Comparing' : 'در حال مقایسه'}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs font-medium text-[#e7d7b4]/90">{tier.subtitle}</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#cbb894]">{tier.description}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {isUnlocked ? (
                      <span className="flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#2a1f44] px-3.5 py-2 text-xs font-bold text-[#7fe8a8]">
                        <Check className="h-3.5 w-3.5" />
                        <span>
                          {isCurrent ? (isEn ? 'Active' : 'فعال') : isEn ? 'Upgraded' : 'ارتقایافته'}
                        </span>
                      </span>
                    ) : isNext ? (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpgradeMace();
                          }}
                          disabled={!canAfford}
                          className={`flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                            canAfford
                              ? 'bg-[#d9a441] text-[#170e28] hover:bg-[#eab956]'
                              : 'cursor-not-allowed bg-[#23193b] text-[#cbb894]/50'
                          }`}
                        >
                          <Hammer className="h-3.5 w-3.5" />
                          <span>
                            {isEn ? (
                              <>
                                Forge (<span className="tabular-nums">{formatNumber(tier.costShards, lang)}</span> Shards)
                              </>
                            ) : (
                              <>
                                ارتقا (<span className="tabular-nums">{formatNumber(tier.costShards, lang)}</span> قطعه باستانی)
                              </>
                            )}
                          </span>
                        </button>
                        {!canAfford && (
                          <span className="text-[11px] text-[#ff9f6a]">
                            {!hasLevel
                              ? isEn
                                ? `Requires Warrior Lv. ${formatNumber(minLv, lang)}`
                                : `نیازمند سطح رزمنده ${formatNumber(minLv, lang)}`
                              : isEn
                                ? `Requires ${formatNumber(tier.costShards, lang)} Shards`
                                : `نیازمند ${formatNumber(tier.costShards, lang)} قطعه باستانی`}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-xs text-[#cbb894]/60">
                        {isEn
                          ? `Lv.${formatNumber(minLv, lang)}+ · ${formatNumber(tier.costShards, lang)} Shards`
                          : `سطح ${formatNumber(minLv, lang)}+ · ${formatNumber(tier.costShards, lang)} قطعه باستانی`}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Bow 10-Tier Upgrades */}
        {tab === 'bow' && (
          <div className="mt-3 max-h-[340px] divide-y divide-[#d9a441]/12 overflow-y-auto pe-1">
            {BOW_TIERS.map((rawTier) => {
              const tier = getLocalizedBowTier(rawTier, lang);
              const isUnlocked = tier.level <= meta.bowTier;
              const isCurrent = currentBow.level === tier.level;
              const isNext = nextBow?.level === tier.level;
              const isPreviewed = previewBow.level === tier.level;
              const minLv = tier.minHeroLevel ?? 1;
              const hasLevel = (meta.heroLevel ?? 1) >= minLv;
              const hasShards = meta.shards >= tier.costShards;
              const canAfford = isNext && hasShards && hasLevel;

              return (
                <div
                  key={tier.level}
                  role="button"
                  tabIndex={0}
                  onClick={() => setPreviewBowLv(tier.level)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setPreviewBowLv(tier.level);
                    }
                  }}
                  className={`flex cursor-pointer flex-col gap-3 rounded-xl px-3 py-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                    isPreviewed
                      ? 'bg-[#d9a441]/14 ring-1 ring-[#f6d98a]/50'
                      : isCurrent
                        ? 'bg-[#d9a441]/6 hover:bg-[#d9a441]/10'
                        : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <BowSvgPreview
                      woodColor={tier.woodColor}
                      trimColor={tier.trimColor}
                      arrowColor={tier.arrowColor}
                      glowColor={tier.glowColor}
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-extrabold text-[#f6d98a]">{tier.name}</h3>
                        {isUnlocked && (
                          <span className="text-xs font-semibold text-[#7fe8a8]">
                            ·{' '}
                            {isCurrent
                              ? isEn
                                ? 'Current Bow Tier'
                                : 'سطح کنونی کمان'
                              : isEn
                                ? 'Unlocked'
                                : 'گشوده‌شده'}
                          </span>
                        )}
                        {isPreviewed && (
                          <span className="text-[11px] font-bold text-[#9ceeff]">
                            · {isEn ? 'Comparing' : 'در حال مقایسه'}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs font-medium text-[#e7d7b4]/90">{tier.subtitle}</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#cbb894]">{tier.description}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {isUnlocked ? (
                      <span className="flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#2a1f44] px-3.5 py-2 text-xs font-bold text-[#7fe8a8]">
                        <Check className="h-3.5 w-3.5" />
                        <span>
                          {isCurrent ? (isEn ? 'Active' : 'فعال') : isEn ? 'Upgraded' : 'ارتقایافته'}
                        </span>
                      </span>
                    ) : isNext ? (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpgradeBow();
                          }}
                          disabled={!canAfford}
                          className={`flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                            canAfford
                              ? 'bg-[#d9a441] text-[#170e28] hover:bg-[#eab956]'
                              : 'cursor-not-allowed bg-[#23193b] text-[#cbb894]/50'
                          }`}
                        >
                          <Hammer className="h-3.5 w-3.5" />
                          <span>
                            {isEn ? (
                              <>
                                Forge (<span className="tabular-nums">{formatNumber(tier.costShards, lang)}</span> Shards)
                              </>
                            ) : (
                              <>
                                ارتقا (<span className="tabular-nums">{formatNumber(tier.costShards, lang)}</span> قطعه باستانی)
                              </>
                            )}
                          </span>
                        </button>
                        {!canAfford && (
                          <span className="text-[11px] text-[#ff9f6a]">
                            {!hasLevel
                              ? isEn
                                ? `Requires Warrior Lv. ${formatNumber(minLv, lang)}`
                                : `نیازمند سطح رزمنده ${formatNumber(minLv, lang)}`
                              : isEn
                                ? `Requires ${formatNumber(tier.costShards, lang)} Shards`
                                : `نیازمند ${formatNumber(tier.costShards, lang)} قطعه باستانی`}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-xs text-[#cbb894]/60">
                        {isEn
                          ? `Lv.${formatNumber(minLv, lang)}+ · ${formatNumber(tier.costShards, lang)} Shards`
                          : `سطح ${formatNumber(minLv, lang)}+ · ${formatNumber(tier.costShards, lang)} قطعه باستانی`}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Quiver 10-Tier Upgrades */}
        {tab === 'quiver' && (
          <div className="mt-3 max-h-[340px] divide-y divide-[#d9a441]/12 overflow-y-auto pe-1">
            {QUIVER_TIERS.map((rawTier) => {
              const tier = getLocalizedQuiverTier(rawTier, lang);
              const isUnlocked = tier.level <= quiverLevel;
              const isCurrent = currentQuiver.level === tier.level;
              const isNext = nextQuiver?.level === tier.level;
              const isPreviewed = previewQuiver.level === tier.level;
              const minLv = tier.minHeroLevel ?? 1;
              const hasLevel = (meta.heroLevel ?? 1) >= minLv;
              const hasShards = meta.shards >= tier.costShards;
              const canAfford = isNext && hasShards && hasLevel;

              return (
                <div
                  key={tier.level}
                  role="button"
                  tabIndex={0}
                  onClick={() => setPreviewQuiverLv(tier.level)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setPreviewQuiverLv(tier.level);
                    }
                  }}
                  className={`flex cursor-pointer flex-col gap-3 rounded-xl px-3 py-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                    isPreviewed
                      ? 'bg-[#d9a441]/14 ring-1 ring-[#f6d98a]/50'
                      : isCurrent
                        ? 'bg-[#d9a441]/6 hover:bg-[#d9a441]/10'
                        : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <QuiverSvgPreview
                      bodyColor={tier.leatherColor}
                      trimColor={tier.trimColor}
                      fletchColor={tier.featherColor}
                      glowColor={tier.glowColor}
                      maxArrows={tier.maxArrows}
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-extrabold text-[#f6d98a]">{tier.name}</h3>
                        <span className="rounded bg-[#1b2242] px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-[#9ceeff]">
                          {formatNumber(tier.maxArrows, lang)} {isEn ? 'arrows' : 'تیر'}
                        </span>
                        {isUnlocked && (
                          <span className="text-xs font-semibold text-[#7fe8a8]">
                            ·{' '}
                            {isCurrent
                              ? isEn
                                ? 'Active Quiver'
                                : 'تیردان فعال'
                              : isEn
                                ? 'Unlocked'
                                : 'گشوده‌شده'}
                          </span>
                        )}
                        {isPreviewed && (
                          <span className="text-[11px] font-bold text-[#9ceeff]">
                            · {isEn ? 'Comparing' : 'در حال مقایسه'}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs font-medium text-[#e7d7b4]/90">{tier.subtitle}</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#cbb894]">{tier.description}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {isUnlocked ? (
                      <span className="flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#2a1f44] px-3.5 py-2 text-xs font-bold text-[#7fe8a8]">
                        <Check className="h-3.5 w-3.5" />
                        <span>
                          {isCurrent ? (isEn ? 'Active' : 'فعال') : isEn ? 'Upgraded' : 'ارتقایافته'}
                        </span>
                      </span>
                    ) : isNext ? (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpgradeQuiver();
                          }}
                          disabled={!canAfford}
                          className={`flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                            canAfford
                              ? 'bg-[#d9a441] text-[#170e28] hover:bg-[#eab956]'
                              : 'cursor-not-allowed bg-[#23193b] text-[#cbb894]/50'
                          }`}
                        >
                          <Hammer className="h-3.5 w-3.5" />
                          <span>
                            {isEn ? (
                              <>
                                Forge (<span className="tabular-nums">{formatNumber(tier.costShards, lang)}</span> Shards)
                              </>
                            ) : (
                              <>
                                ارتقا (<span className="tabular-nums">{formatNumber(tier.costShards, lang)}</span> قطعه باستانی)
                              </>
                            )}
                          </span>
                        </button>
                        {!canAfford && (
                          <span className="text-[11px] text-[#ff9f6a]">
                            {!hasLevel
                              ? isEn
                                ? `Requires Warrior Lv. ${formatNumber(minLv, lang)}`
                                : `نیازمند سطح رزمنده ${formatNumber(minLv, lang)}`
                              : isEn
                                ? `Requires ${formatNumber(tier.costShards, lang)} Shards`
                                : `نیازمند ${formatNumber(tier.costShards, lang)} قطعه باستانی`}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-xs text-[#cbb894]/60">
                        {isEn
                          ? `Lv.${formatNumber(minLv, lang)}+ · ${formatNumber(tier.costShards, lang)} Shards`
                          : `سطح ${formatNumber(minLv, lang)}+ · ${formatNumber(tier.costShards, lang)} قطعه باستانی`}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Regional Ancient Shards Checklist */}
        <div className="mt-5 border-t border-[#d9a441]/15 pt-4">
          <h3 className="text-sm font-bold text-[#f6c453]">
            {isEn ? 'Ancient Shards Across the Realms of Persia' : 'پراکندگی قطعات باستانی در سرزمین‌های پارس'}
          </h3>
          <p className="mt-1 text-xs text-[#cbb894]">
            {isEn
              ? 'Alongside hidden shards on high ledges and pillar-bridges, defeating bosses and completing companion quests also rewards Ancient Shards.'
              : 'علاوه بر قطعات پنهان روی سکوهای مرتفع و ستون‌های پل‌ساز، شکست دادن باس‌ها و تکمیل مأموریت‌های فرعی نیز قطعهٔ باستانی هدیه می‌دهد.'}
          </p>
          <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 text-xs sm:grid-cols-2">
            {REGIONS.map((rawReg) => {
              const reg = getLocalizedRegion(rawReg, lang);
              const regionShards = ANCIENT_SHARDS.filter((s) => s.levelIndex === reg.id);
              const found = regionShards.filter((s) => collectedSet.has(s.id)).length;
              const motif = getLocalizedShardMotif(getShardBiomeMotif(reg.id), lang);
              return (
                <div
                  key={reg.id}
                  className="flex items-center justify-between gap-2 border-b border-[#d9a441]/10 py-1.5"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <AncientShardIcon
                      levelIndex={reg.id}
                      collected={found > 0}
                      className="h-5 w-5 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-[#e7d7b4]">{reg.name}</div>
                      <div className="truncate text-[10px] text-[#cbb894]/75">{motif.motifName}</div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 tabular-nums font-bold ${
                      found === regionShards.length ? 'text-[#7fe8a8]' : 'text-[#9ceeff]'
                    }`}
                  >
                    {formatNumber(found, lang)} / {formatNumber(regionShards.length, lang)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
