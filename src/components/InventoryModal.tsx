import React from 'react';
import {
  Box,
  Check,
  Hammer,
  Lock,
  Package,
  Shield,
  Sparkles,
  Sword,
  X,
} from 'lucide-react';
import { SIDE_QUESTS } from '../game/characters';
import { ANCIENT_RELICS } from '../game/ancientRelics';
import { REGIONS } from '../game/story';
import type { AbilityKey, HudSnapshot, MetaProgress, SwordStyleId } from '../game/types';
import { HeroAvatarMedallion } from './HeroAvatarMedallion';
import {
  WEAPON_TIERS,
  getBowTierByLevel,
  getEffectiveWeaponConfig,
  getMaceTierByLevel,
  getQuiverTierByLevel,
} from '../game/weapons';
import {
  formatNumber,
  getLocalizedAbilityLore,
  getLocalizedAbilityName,
  getLocalizedBowTier,
  getLocalizedMaceTier,
  getLocalizedQuiverTier,
  getLocalizedRegion,
  getLocalizedRelic,
  getLocalizedSideQuest,
  getLocalizedWeaponTier,
  useLanguage,
} from '../i18n';
import { AncientRelicIcon } from './RelicArtwork';

interface InventoryModalProps {
  open: boolean;
  hud: HudSnapshot;
  meta: MetaProgress;
  onEquipSwordStyle: (styleId: SwordStyleId) => void;
  onOpenForge: () => void;
  onOpenSkills: () => void;
  onOpen3D: () => void;
  onClose: () => void;
}

const SWORD_STYLE_META: Array<{ id: SwordStyleId; labelFa: string; labelEn: string; accent: string }> = [
  { id: 'iron', labelFa: 'پولاد پارسه', labelEn: 'Parsa Steel', accent: '#d8e0f4' },
  { id: 'golden', labelFa: 'زرین دربار', labelEn: 'Royal Gold', accent: '#ffe07d' },
  { id: 'azargoshnasp', labelFa: 'آذرگشسب', labelEn: 'Azargoshnasp', accent: '#ff9d52' },
  { id: 'simorgh', labelFa: 'فروغ سیمرغ', labelEn: 'Simorgh Radiance', accent: '#9ceeff' },
];

const ABILITY_ORDER: AbilityKey[] = ['dash', 'wj', 'dj', 'bow', 'gz'];

export const InventoryModal: React.FC<InventoryModalProps> = ({
  open,
  hud,
  meta,
  onEquipSwordStyle,
  onOpenForge,
  onOpenSkills,
  onOpen3D,
  onClose,
}) => {
  const lang = useLanguage();
  const isEn = lang === 'en';

  if (!open) return null;

  const activeWeapon = getEffectiveWeaponConfig(meta.weaponTier, meta.equippedSwordStyle);
  const localizedSwordTier = getLocalizedWeaponTier(activeWeapon.visualTier, lang);
  const activeMace = getLocalizedMaceTier(getMaceTierByLevel(meta.maceTier), lang);
  const activeBow = getLocalizedBowTier(getBowTierByLevel(meta.bowTier), lang);
  const activeQuiver = getLocalizedQuiverTier(getQuiverTierByLevel(meta.quiverTier ?? 0), lang);

  const unlockedBlessingIds = new Set(meta.activeBlessings);
  const unlockedBlessings = SIDE_QUESTS.filter(
    (q) => q.blessingId && unlockedBlessingIds.has(q.blessingId)
  ).map((q) => getLocalizedSideQuest(q, lang));
  const collectedRelicSet = new Set(meta.collectedSecretRelics ?? []);
  const collectedRelicsCount = ANCIENT_RELICS.filter((r) => collectedRelicSet.has(r.id)).length;

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06030f]/82 p-3 backdrop-blur-md sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isEn ? "Haman's Inventory and Arsenal" : 'اینونتوری و تجهیزات هامان'}
        className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#d9a441]/35 bg-[#120b22] text-[#f5e6c4] shadow-[0_32px_90px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#e8b84b]/25 bg-gradient-to-l from-[#261147] via-[#190e33] to-[#120b22] px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <HeroAvatarMedallion
              alt={isEn ? 'Haman · Simurgh Knight' : 'هامان · شوالیهٔ سیمرغ'}
              sizeClassName="h-12 w-12"
              variant="sword"
            />
            <div>
              <h2 className="text-base font-extrabold text-[#f6d98a] sm:text-lg">
                {isEn ? "Haman's Inventory & Simurgh Arsenal" : 'اینونتوری و زرادخانهٔ شوالیه سیمرغ'}
              </h2>
              <p className="text-[11px] text-[#cbb894] sm:text-xs">
                {isEn
                  ? 'Silver broadsword, sun-disc mace, Phoenix bow, purple quiver, and Seven Trials relics'
                  : 'شمشیر سیمرغ، گرز خورشیدی، کمان، تیردان ارغوانی و گنجینهٔ آثار هفت‌خوان'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close Inventory' : 'بستن اینونتوری'}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#d9a441]/30 bg-[#1e1438] text-[#cbb894] transition-colors hover:bg-[#2c1d52] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
          {/* Resource Summary Strip */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            <div className="rounded-xl border border-[#d9a441]/20 bg-[#1a1130] px-3 py-2.5">
              <div className="text-[11px] text-[#cbb894]">
                {isEn ? 'Warrior Level' : 'سطح رزمنده'}
              </div>
              <div className="mt-0.5 text-base font-extrabold tabular-nums text-[#7fe8a8]">
                {formatNumber(hud.heroLevel, lang)}
              </div>
            </div>
            <div className="rounded-xl border border-[#d9a441]/20 bg-[#1a1130] px-3 py-2.5">
              <div className="text-[11px] text-[#cbb894]">
                {isEn ? 'Ancient Shards' : 'قطعات باستانی'}
              </div>
              <div className="mt-0.5 text-base font-extrabold tabular-nums text-[#7fe8ff]">
                {formatNumber(meta.shards, lang)}
              </div>
            </div>
            <div className="rounded-xl border border-[#d9a441]/20 bg-[#1a1130] px-3 py-2.5">
              <div className="text-[11px] text-[#cbb894]">
                {isEn ? 'Light Orbs' : 'گوهر نور'}
              </div>
              <div className="mt-0.5 text-base font-extrabold tabular-nums text-[#ffe27a]">
                {formatNumber(hud.lightOrbs ?? 0, lang)}
              </div>
            </div>
            <div className="rounded-xl border border-[#d9a441]/20 bg-[#1a1130] px-3 py-2.5">
              <div className="text-[11px] text-[#cbb894]">
                {isEn ? 'Skill XP' : 'امتیاز مهارت'}
              </div>
              <div className="mt-0.5 text-base font-extrabold tabular-nums text-[#d8b4ff]">
                {formatNumber(meta.skillXp, lang)} XP
              </div>
            </div>
            <div className="col-span-2 rounded-xl border border-[#d9a441]/20 bg-[#1a1130] px-3 py-2.5 sm:col-span-1">
              <div className="text-[11px] text-[#cbb894]">
                {isEn ? 'Relics Found' : 'عتیقه‌های مکشوفه'}
              </div>
              <div className="mt-0.5 text-base font-extrabold tabular-nums text-[#f6d98a]">
                {formatNumber(collectedRelicsCount, lang)}/{formatNumber(ANCIENT_RELICS.length, lang)}
              </div>
            </div>
          </div>

          {/* Active Weapons & Quiver */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#f6d98a]">
                <Sword className="h-4 w-4 text-[#f6d98a]" />
                {isEn ? 'Weapons & Quiver' : 'جنگ‌افزارها و تیردان'}
              </h3>
              <span className="text-[11px] text-[#cbb894]">
                {isEn
                  ? `Warrior Combat Bonus: +${formatNumber(hud.heroAttackBonus, lang)} ATK`
                  : `افزونهٔ نبرد رزمنده: +${formatNumber(hud.heroAttackBonus, lang)} ضربه`}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {/* Sword Card */}
              <div
                className={`rounded-xl border p-3.5 transition-colors ${
                  hud.weapon === 0
                    ? 'border-[#f6d98a]/65 bg-[#20163b]'
                    : 'border-[#d9a441]/25 bg-[#17102a]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-semibold text-[#cbb894]">
                      {isEn
                        ? `Primary Sword · Tier ${formatNumber(meta.weaponTier + 1, lang)} of 10`
                        : `شمشیر اصلی · سطح ${formatNumber(meta.weaponTier + 1, lang)} از ۱۰`}
                    </div>
                    <div className="mt-0.5 text-sm font-extrabold text-[#fff1c9]">
                      {localizedSwordTier.name}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#cbb894]">
                      {isEn
                        ? `+${formatNumber(activeWeapon.damageBonus, lang)} Strike Power · +${formatNumber(activeWeapon.reachBonus, lang)} Blade Reach`
                        : `+${formatNumber(activeWeapon.damageBonus, lang)} قدرت ضربه · +${formatNumber(activeWeapon.reachBonus, lang)} برد تیغه`}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-[11px] font-bold ${
                      hud.weapon === 0 ? 'text-[#7fe8a8]' : 'text-[#cbb894]/70'
                    }`}
                  >
                    {hud.weapon === 0
                      ? isEn
                        ? 'Equipped'
                        : 'در دست'
                      : isEn
                        ? 'Ready [Tab]'
                        : 'آماده [Tab]'}
                  </span>
                </div>

                {/* Sword Style Selector */}
                <div className="mt-3 border-t border-[#d9a441]/15 pt-2.5">
                  <div className="mb-1.5 text-[11px] font-semibold text-[#cbb894]">
                    {isEn ? 'Select Blade Style (Forged):' : 'انتخاب جلوهٔ تیغه (آهنگری‌شده):'}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                    {SWORD_STYLE_META.map((style) => {
                      const unlocked = WEAPON_TIERS.some(
                        (t) => t.styleId === style.id && t.level <= meta.weaponTier
                      );
                      const equipped = meta.equippedSwordStyle === style.id;
                      return (
                        <button
                          key={style.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => onEquipSwordStyle(style.id)}
                          className={`flex min-h-[38px] items-center justify-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition-colors ${
                            equipped
                              ? 'border-[#f6d98a] bg-[#302056] text-[#fff4ce]'
                              : unlocked
                                ? 'border-[#d9a441]/25 bg-[#120b22] text-[#e7d7b4] hover:border-[#d9a441]/55 hover:bg-[#221640]'
                                : 'cursor-not-allowed border-white/10 bg-[#0e091b] text-[#7a6d56] opacity-55'
                          }`}
                        >
                          {equipped ? (
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#7fe8a8]" />
                          ) : !unlocked ? (
                            <Lock className="h-3 w-3 shrink-0" />
                          ) : (
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-sm"
                              style={{ backgroundColor: style.accent }}
                            />
                          )}
                          <span className="truncate">{isEn ? style.labelEn : style.labelFa}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Mace Card */}
              <div
                className={`rounded-xl border p-3.5 transition-colors ${
                  hud.weapon === 1
                    ? 'border-[#ff9f43]/70 bg-[#251633]'
                    : 'border-[#d9a441]/25 bg-[#17102a]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-semibold text-[#cbb894]">
                      {isEn
                        ? `Heavy Mace · Tier ${formatNumber(meta.maceTier + 1, lang)} of 10`
                        : `گرز سنگین · سطح ${formatNumber(meta.maceTier + 1, lang)} از ۱۰`}
                    </div>
                    <div className="mt-0.5 text-sm font-extrabold text-[#ffe2b3]">
                      {activeMace.name}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#cbb894]">
                      {isEn
                        ? `+${formatNumber(activeMace.damageBonus, lang)} Smash Power · +${formatNumber(activeMace.reachBonus, lang)} Reach`
                        : `+${formatNumber(activeMace.damageBonus, lang)} قدرت کوبش · +${formatNumber(activeMace.reachBonus, lang)} برد`}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-[11px] font-bold ${
                      !hud.abilities.gz
                        ? 'text-[#ff9ca8]'
                        : hud.weapon === 1
                          ? 'text-[#7fe8a8]'
                          : 'text-[#cbb894]/70'
                    }`}
                  >
                    {!hud.abilities.gz
                      ? isEn
                        ? 'Locked (Find in Journey)'
                        : 'قفل (در مسیر)'
                      : hud.weapon === 1
                        ? isEn
                          ? 'Equipped'
                          : 'در دست'
                        : isEn
                          ? 'Ready [G]'
                          : 'آماده [G]'}
                  </span>
                </div>
                <p className="mt-2.5 border-t border-[#d9a441]/15 pt-2 text-[11px] text-[#cbb894]/85">
                  {activeMace.description}
                </p>
              </div>

              {/* Bow Card */}
              <div className="rounded-xl border border-[#d9a441]/25 bg-[#17102a] p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-semibold text-[#cbb894]">
                      {isEn
                        ? `Kiani Bow · Tier ${formatNumber(meta.bowTier + 1, lang)} of 10`
                        : `کمان کیانی · سطح ${formatNumber(meta.bowTier + 1, lang)} از ۱۰`}
                    </div>
                    <div className="mt-0.5 text-sm font-extrabold text-[#bdf4ff]">
                      {activeBow.name}
                    </div>
                    <p className="mt-1 text-xs text-[#cbb894]">
                      {isEn
                        ? `+${formatNumber(activeBow.damageBonus, lang)} Arrow Power · +${formatNumber(activeBow.speedBonus, lang)} Projectile Speed`
                        : `+${formatNumber(activeBow.damageBonus, lang)} قدرت تیر · +${formatNumber(activeBow.speedBonus, lang)} سرعت پرتاب`}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-[11px] font-bold ${
                      hud.abilities.bow ? 'text-[#7fe8ff]' : 'text-[#ff9ca8]'
                    }`}
                  >
                    {hud.abilities.bow
                      ? isEn
                        ? 'Ready [I]'
                        : 'آماده [I]'
                      : isEn
                        ? 'Requires Stele'
                        : 'نیاز به کتیبه'}
                  </span>
                </div>
                <p className="mt-2 border-t border-[#d9a441]/15 pt-2 text-[11px] text-[#cbb894]/85">
                  {activeBow.description}
                </p>
              </div>

              {/* Quiver Card */}
              <div className="rounded-xl border border-[#d9a441]/25 bg-[#17102a] p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-semibold text-[#cbb894]">
                      {isEn
                        ? `Quiver · Tier ${formatNumber((meta.quiverTier ?? 0) + 1, lang)} of 10`
                        : `مخزن تیر (تیردان) · سطح ${formatNumber((meta.quiverTier ?? 0) + 1, lang)} از ۱۰`}
                    </div>
                    <div className="mt-0.5 text-sm font-extrabold text-[#f6d98a]">
                      {activeQuiver.name}
                    </div>
                    <p className="mt-1 text-xs tabular-nums text-[#cbb894]">
                      {isEn ? (
                        <>
                          Arrows carried:{' '}
                          <strong className="text-[#7fe8a8]">{formatNumber(hud.arrows, lang)}</strong> of{' '}
                          <strong className="text-[#ffe27a]">
                            {formatNumber(activeQuiver.maxArrows, lang)}
                          </strong>
                        </>
                      ) : (
                        <>
                          تیرهای همراه:{' '}
                          <strong className="text-[#7fe8a8]">{formatNumber(hud.arrows, lang)}</strong> از{' '}
                          <strong className="text-[#ffe27a]">
                            {formatNumber(activeQuiver.maxArrows, lang)}
                          </strong>
                        </>
                      )}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] font-bold tabular-nums text-[#ffe27a]">
                    {isEn
                      ? `Cap ${formatNumber(activeQuiver.maxArrows, lang)}`
                      : `ظرفیت ${formatNumber(activeQuiver.maxArrows, lang)}`}
                  </span>
                </div>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#0d0818]">
                  <div
                    className="h-full rounded-full bg-[#d9a441] transition-all duration-300"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round((hud.arrows / Math.max(1, activeQuiver.maxArrows)) * 100)
                      )}%`,
                    }}
                  />
                </div>
                <p className="mt-2 text-[11px] text-[#cbb894]/85">{activeQuiver.description}</p>
              </div>
            </div>
          </section>

          {/* Hero Abilities & Blessings */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <section className="space-y-2.5 rounded-xl border border-[#d9a441]/20 bg-[#17102a]/80 p-3.5">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#7fe8ff]">
                <Sparkles className="h-4 w-4" />
                {isEn ? 'Divine Farr Abilities' : 'مهارت‌های فرّ ایزدی'}
              </h3>
              <div className="space-y-2">
                {ABILITY_ORDER.map((key) => {
                  const unlocked = Boolean(hud.abilities[key] || meta.abilities[key]);
                  return (
                    <div
                      key={key}
                      className={`rounded-lg border px-3 py-2 ${
                        unlocked
                          ? 'border-[#7fe8ff]/35 bg-[#13223b]/70'
                          : 'border-white/10 bg-[#100b1e]/75 opacity-65'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-bold">
                        <span className={unlocked ? 'text-[#bdf4ff]' : 'text-[#9e8e74]'}>
                          {getLocalizedAbilityName(key, lang)}
                        </span>
                        <span className={unlocked ? 'text-[#7fe8a8]' : 'text-[#9e8e74]'}>
                          {unlocked
                            ? isEn
                              ? 'Active'
                              : 'فعال'
                            : isEn
                              ? 'Locked'
                              : 'قفل'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#cbb894]">
                        {getLocalizedAbilityLore(key, lang)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="space-y-2.5 rounded-xl border border-[#d9a441]/20 bg-[#17102a]/80 p-3.5">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#7fe8a8]">
                <Shield className="h-4 w-4" />
                {isEn
                  ? `Companion & Trial Blessings (${formatNumber(unlockedBlessings.length, lang)})`
                  : `برکت‌های یاران و خوان‌ها (${formatNumber(unlockedBlessings.length, lang)})`}
              </h3>
              {unlockedBlessings.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#d9a441]/25 bg-[#120b22]/60 p-4 text-center text-xs text-[#cbb894]">
                  {isEn
                    ? 'No active blessings yet. Speak with your companions (Mobed, Gordafarid, Mehrnaz, Qaren) or complete stele quests.'
                    : 'هنوز برکت فعالی ندارید. با یاران (موبد، گردآفرید، مهرناز و قارن) گفتگو کنید یا مأموریت‌های کتیبه‌ها را کامل کنید.'}
                </div>
              ) : (
                <div className="space-y-2">
                  {unlockedBlessings.map((q) => (
                    <div
                      key={q.blessingId}
                      className="rounded-lg border border-[#7fe8a8]/35 bg-[#112420]/70 px-3 py-2"
                    >
                      <div className="text-xs font-extrabold text-[#9ff5be]">{q.blessingName}</div>
                      <p className="mt-0.5 text-[11px] text-[#d6e8dc]">{q.blessingDesc}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Ancient Relics Collection */}
          <section className="space-y-3">
            <h3 className="text-sm font-extrabold text-[#f6d98a]">
              {isEn ? 'Ancient Relics of the Seven Trials' : 'گنجینهٔ عتیقه‌های باستانی هفت‌خوان'}
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {ANCIENT_RELICS.map((rawRelic) => {
                const relic = getLocalizedRelic(rawRelic, lang);
                const collected = collectedRelicSet.has(relic.id);
                const baseRegion = REGIONS[relic.levelIndex];
                const regionName = baseRegion
                  ? getLocalizedRegion(baseRegion, lang).name
                  : isEn
                    ? `Trial ${formatNumber(relic.levelIndex + 1, lang)}`
                    : `خوان ${formatNumber(relic.levelIndex + 1, lang)}`;
                return (
                  <div
                    key={relic.id}
                    className={`flex items-start gap-3 rounded-xl border p-3 ${
                      collected
                        ? 'border-[#d9a441]/45 bg-[#1f1538]'
                        : 'border-white/10 bg-[#110b1f] opacity-70'
                    }`}
                  >
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border ${
                        collected
                          ? 'border-[#d9a441]/40 bg-[#140d26]'
                          : 'border-white/10 bg-[#0d0818]'
                      }`}
                    >
                      {collected ? (
                        <AncientRelicIcon
                          kind={relic.kind}
                          primaryColor={relic.primaryColor}
                          gemColor={relic.gemColor}
                          className="h-10 w-10"
                        />
                      ) : (
                        <Lock className="h-5 w-5 text-[#7a6d56]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-extrabold text-[#f6d98a]">
                          {collected
                            ? relic.title
                            : isEn
                              ? `Hidden Relic in ${regionName}`
                              : `عتیقهٔ پنهان در ${regionName}`}
                        </span>
                        <span className="shrink-0 text-[10px] text-[#cbb894]">{regionName}</span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#cbb894]">
                        {collected
                          ? relic.lore
                          : isEn
                            ? 'Find the secret chest along high ledges or behind breakable walls in this trial.'
                            : 'صندوق اسرارآمیز این خوان را در مسیرهای مرتفع یا پشت دیوارهای شکننده بیابید.'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Footer Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#d9a441]/25 bg-[#18102d] px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenForge}
              className="flex min-h-[42px] items-center gap-2 rounded-xl bg-[#d9a441] px-4 py-2 text-xs font-extrabold text-[#170e28] transition-colors hover:bg-[#eab956]"
            >
              <Hammer className="h-4 w-4" />
              {isEn ? 'Enter Royal Forge' : 'ورود به آهنگری و ارتقا'}
            </button>
            <button
              type="button"
              onClick={onOpenSkills}
              className="flex min-h-[42px] items-center gap-2 rounded-xl border border-[#7fe8a8]/40 bg-[#162623] px-3.5 py-2 text-xs font-bold text-[#9ff5be] transition-colors hover:bg-[#1e3530]"
            >
              <Sparkles className="h-4 w-4" />
              {isEn ? 'Skill Tree' : 'درخت مهارت‌ها'}
            </button>
            <button
              type="button"
              onClick={onOpen3D}
              className="flex min-h-[42px] items-center gap-2 rounded-xl border border-[#7fe8ff]/40 bg-[#14233b] px-3.5 py-2 text-xs font-bold text-[#bdf4ff] transition-colors hover:bg-[#1c3254]"
            >
              <Box className="h-4 w-4" />
              {isEn ? '3D Showcase' : 'تماشای سه‌بعدی'}
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-xl border border-[#d9a441]/30 bg-[#1d1333] px-4 py-2 text-xs font-bold text-[#e7d7b4] transition-colors hover:bg-[#2a1c4a]"
          >
            {isEn ? 'Back to Game' : 'بازگشت به بازی'}
          </button>
        </div>
      </div>
    </div>
  );
};
