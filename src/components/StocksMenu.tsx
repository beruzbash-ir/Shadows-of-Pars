import React from 'react';
import {
  Box,
  Compass,
  Database,
  Globe,
  Hammer,
  Home,
  Maximize2,
  Minimize2,
  Package,
  ScrollText,
  Settings,
  Sparkles,
  Sun,
  Swords,
  Timer,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import { REGIONS } from '../game/story';
import { getQuiverTierByLevel } from '../game/weapons';
import { formatNumber, getLocalizedRegion, useLanguage } from '../i18n';
import { HeroAvatarMedallion } from './HeroAvatarMedallion';

interface StocksMenuProps {
  open: boolean;
  levelIndex: number;
  shardsCount: number;
  skillXp: number;
  lightOrbs: number;
  quiverTier: number;
  unlockedAchievements: number;
  totalAchievements: number;
  isFullscreen: boolean;
  isMobileLandscape?: boolean;
  muted?: boolean;
  showReturnToMenu?: boolean;
  isAdminUser?: boolean;
  signedInEmail?: string | null;
  onClose: () => void;
  onOpenSettings: () => void;
  onOpenInventory: () => void;
  onOpenForge: () => void;
  onOpenCompanions: () => void;
  onOpenArena: () => void;
  onOpenTimeAttack: () => void;
  onOpenAtlas: () => void;
  onOpenDestinyScroll: () => void;
  onOpen3D: () => void;
  onOpenSkills: () => void;
  onOpenStageUpgrades: () => void;
  onOpenAchievements: () => void;
  onOpenCustomHero?: () => void;
  onOpenAdmin: () => void;
  onToggleFullscreen: () => void;
  onToggleMute?: () => void;
  onToggleLang?: () => void;
  onReturnToMenu?: () => void;
}

export const StocksMenu: React.FC<StocksMenuProps> = ({
  open,
  levelIndex,
  shardsCount,
  skillXp,
  lightOrbs,
  quiverTier,
  unlockedAchievements,
  totalAchievements,
  isFullscreen,
  isMobileLandscape = false,
  muted = false,
  showReturnToMenu = false,
  isAdminUser = false,
  signedInEmail = null,
  onClose,
  onOpenSettings,
  onOpenInventory,
  onOpenForge,
  onOpenCompanions,
  onOpenArena,
  onOpenTimeAttack,
  onOpenAtlas,
  onOpenDestinyScroll,
  onOpen3D,
  onOpenSkills,
  onOpenStageUpgrades,
  onOpenAchievements,
  onOpenCustomHero,
  onOpenAdmin,
  onToggleFullscreen,
  onToggleMute,
  onToggleLang,
  onReturnToMenu,
}) => {
  const lang = useLanguage();
  const isEn = lang === 'en';

  if (!open) return null;

  const quiverMaxArrows = getQuiverTierByLevel(quiverTier).maxArrows;
  const rawRegion = REGIONS[levelIndex] ?? REGIONS[0];
  const currentRegion = rawRegion
    ? getLocalizedRegion(rawRegion, lang).name
    : isEn
      ? 'Persepolis'
      : 'تخت جمشید';

  const items = [
    {
      id: 'inventory',
      title: isEn ? 'Simurgh Arsenal' : 'زرادخانه و اینونتوری',
      subtitle: isEn
        ? 'Silver sword, sun-disc mace, quiver & relics'
        : 'شمشیر سیمرغ، گرز خورشیدی، تیردان و عتیقه‌ها',
      stat: isEn
        ? `${quiverMaxArrows} Arrows`
        : `${formatNumber(quiverMaxArrows, lang)} تیر`,
      accentBorder: 'border-[#e8b84b]/35 hover:border-[#f6d98a]',
      iconBg: 'bg-[#2a124a] text-[#f6d98a]',
      statColor: 'text-[#f6d98a]',
      icon: Package,
      onClick: onOpenInventory,
    },
    {
      id: 'forge',
      title: isEn ? 'Royal Forge' : 'آهنگری کیانی',
      subtitle: isEn
        ? 'Temper sword, mace, recurve bow & quiver'
        : 'ارتقای شمشیر، گرز، کمان و تیردان',
      stat: isEn
        ? `${formatNumber(shardsCount, lang)} Shards`
        : `${formatNumber(shardsCount, lang)} قطعه`,
      accentBorder: 'border-[#e8b84b]/35 hover:border-[#ffb968]',
      iconBg: 'bg-[#31133e] text-[#ffb968]',
      statColor: 'text-[#7fe8ff]',
      icon: Hammer,
      onClick: onOpenForge,
    },
    {
      id: 'companions',
      title: isEn ? 'Companions' : 'یاران و پیمان‌ها',
      subtitle: isEn
        ? 'Mobed, Gordafarid, Mehrnaz, Qaren & Steles'
        : 'موبد، گردآفرید، مهرناز، قارن و کتیبه‌ها',
      stat: isEn ? 'Trust & Quests' : 'پیمان و مأموریت',
      accentBorder: 'border-[#7fe8a8]/30 hover:border-[#7fe8a8]',
      iconBg: 'bg-[#172834] text-[#7fe8a8]',
      statColor: 'text-[#7fe8a8]',
      icon: Users,
      onClick: onOpenCompanions,
    },
    {
      id: 'arena',
      title: isEn ? 'Arena Survival' : 'عرصهٔ مبارزه',
      subtitle: isEn
        ? 'Endless wave combat & global rankings'
        : 'نبرد بقای موجی و جدول امتیازات',
      stat: isEn ? 'Wave Mode' : 'میدان بقا',
      accentBorder: 'border-[#ff8a5c]/35 hover:border-[#ff8a5c]',
      iconBg: 'bg-[#33142e] text-[#ff9770]',
      statColor: 'text-[#ff9770]',
      icon: Swords,
      onClick: onOpenArena,
    },
    {
      id: 'timeattack',
      title: isEn ? 'Time Attack' : 'حالت سرعت‌دو',
      subtitle: isEn
        ? 'Timed speedrun challenge across 7 trials'
        : 'چالش زمانی عبور شتابان از هفت‌خوان',
      stat: isEn ? 'Speedrun' : 'رکورد زمانی',
      accentBorder: 'border-[#7fe8ff]/35 hover:border-[#7fe8ff]',
      iconBg: 'bg-[#172146] text-[#7fe8ff]',
      statColor: 'text-[#7fe8ff]',
      icon: Timer,
      onClick: onOpenTimeAttack,
    },
    {
      id: 'atlas',
      title: isEn ? 'World Atlas' : 'سفرنامهٔ پارس',
      subtitle: isEn
        ? 'Map of the Seven Realms & fast travel'
        : 'نقشهٔ اقلیم‌ها و سفر میان هفت‌خوان',
      stat: currentRegion,
      accentBorder: 'border-[#e8b84b]/35 hover:border-[#ffe191]',
      iconBg: 'bg-[#261445] text-[#ffe191]',
      statColor: 'text-[#ffe191]',
      icon: Compass,
      onClick: onOpenAtlas,
    },
    {
      id: 'destiny',
      title: isEn ? 'Destiny Scroll' : 'طومار سرنوشت',
      subtitle: isEn
        ? 'Branching choices chronicle & secrets'
        : 'سرگذشت انتخاب‌ها، پیشرفت و رازها',
      stat: isEn
        ? `Trial ${formatNumber(levelIndex + 1, lang)}/7`
        : `خوان ${formatNumber(levelIndex + 1, lang)} از ۷`,
      accentBorder: 'border-[#b95cf7]/35 hover:border-[#d79cff]',
      iconBg: 'bg-[#2c124d] text-[#d79cff]',
      statColor: 'text-[#ffd978]',
      icon: ScrollText,
      onClick: onOpenDestinyScroll,
    },
    {
      id: 'three3d',
      title: isEn ? '3D Sanctuary' : 'تالار سه‌بعدی',
      subtitle: isEn
        ? 'Inspect Haman, mythic foes & Simurgh arms'
        : 'بازدید سه‌بعدی قهرمان، دشمنان و جنگ‌افزارها',
      stat: isEn ? '3D Gallery' : 'نمایشگاه سه‌بعدی',
      accentBorder: 'border-[#9ceeff]/35 hover:border-[#9ceeff]',
      iconBg: 'bg-[#192149] text-[#9ceeff]',
      statColor: 'text-[#9ceeff]',
      icon: Box,
      onClick: onOpen3D,
    },
    {
      id: 'settings',
      title: isEn ? 'Settings & Save' : 'تنظیمات و ذخیره',
      subtitle: isEn
        ? 'Language, graphics, narration & save slots'
        : 'زبان، گرافیک، دوبله، ذخیره و بارگذاری',
      stat: isEn ? 'System' : 'پیکربندی',
      accentBorder: 'border-[#c4b5fd]/30 hover:border-[#e0d4ff]',
      iconBg: 'bg-[#231642] text-[#d8cbff]',
      statColor: 'text-[#d8cbff]',
      icon: Settings,
      onClick: onOpenSettings,
    },
  ];

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className={`fixed inset-0 z-50 flex items-center justify-center ${
        isMobileLandscape
          ? 'bg-[#070312]/90 p-2'
          : 'bg-[#070312]/84 p-3 backdrop-blur-md sm:p-5'
      }`}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isEn ? 'Royal Command Menu' : 'منوی فرماندهی بازی'}
        className={`flex w-full flex-col overflow-hidden rounded-2xl border border-[#e8b84b]/45 bg-[#120722] text-[#f5e6c4] shadow-[0_32px_95px_rgba(0,0,0,0.9)] ${
          isMobileLandscape ? 'h-full max-h-[95dvh] max-w-full' : 'max-h-[90dvh] max-w-4xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Royal Simurgh Knight Dossier Header */}
        <div
          className={`flex items-center justify-between gap-3 border-b border-[#e8b84b]/25 bg-gradient-to-l from-[#2b104c] via-[#1b0b34] to-[#120722] ${
            isMobileLandscape ? 'px-3.5 py-2' : 'px-4 py-3.5 sm:px-6'
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <HeroAvatarMedallion
              alt={isEn ? 'Haman · Simurgh Knight' : 'هامان · شوالیهٔ سیمرغ'}
              sizeClassName={isMobileLandscape ? 'h-10 w-10' : 'h-14 w-14'}
              variant="sword"
            />
            <div className="min-w-0">
              {!isMobileLandscape && (
                <div className="text-[11px] font-bold tracking-wide text-[#d4a5ff]">
                  {isEn
                    ? 'KNIGHT OF THE SIMURGH · COMMAND HUB'
                    : 'شوالیهٔ سیمرغ · فرماندهی هفت‌خوان'}
                </div>
              )}
              <h2
                className={`truncate font-extrabold text-[#ffe28a] ${
                  isMobileLandscape ? 'text-sm' : 'text-base sm:text-lg'
                }`}
              >
                {isEn ? 'Shadows of Persia' : 'منوی فرماندهی سایه‌های پارس'}
              </h2>
              <p className="truncate text-[11px] tabular-nums text-[#d8c4a0] sm:text-xs">
                {isEn
                  ? `Trial ${formatNumber(levelIndex + 1, lang)} of 7 · ${currentRegion} · ${formatNumber(shardsCount, lang)} Shards`
                  : `خوان ${formatNumber(levelIndex + 1, lang)} از ۷ · ${currentRegion} · ${formatNumber(shardsCount, lang)} قطعه باستانی`}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {isMobileLandscape && onToggleLang && (
              <button
                type="button"
                onClick={onToggleLang}
                aria-label={isEn ? 'Switch language' : 'تغییر زبان'}
                className="flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#e8b84b]/35 bg-[#231040] px-2 text-[11px] font-bold text-[#f6d98a]"
              >
                <Globe className="h-3.5 w-3.5" />
                <span>{isEn ? 'FA' : 'EN'}</span>
              </button>
            )}
            {isMobileLandscape && onToggleMute && (
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? (isEn ? 'Unmute audio' : 'وصل صدا') : isEn ? 'Mute audio' : 'بی‌صدا'}
                className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border ${
                  muted
                    ? 'border-[#ff7b89]/50 bg-[#2d1422] text-[#ff9ca8]'
                    : 'border-[#e8b84b]/35 bg-[#231040] text-[#f6d98a]'
                }`}
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={isEn ? 'Close game menu' : 'بستن منوی بازی'}
              className={`flex shrink-0 items-center justify-center rounded-xl border border-[#e8b84b]/35 bg-[#231040] text-[#cbb894] transition-colors hover:bg-[#34185e] hover:text-white ${
                isMobileLandscape ? 'h-8 w-8' : 'h-10 w-10'
              }`}
            >
              <X className={isMobileLandscape ? 'h-4 w-4' : 'h-5 w-5'} />
            </button>
          </div>
        </div>

        {/* Main 9-Card Royal Purple Grid */}
        <div className={`min-h-0 flex-1 overflow-y-auto ${isMobileLandscape ? 'p-2.5' : 'p-4 sm:p-6'}`}>
          <div
            className={
              isMobileLandscape
                ? 'grid grid-cols-3 gap-2'
                : 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3'
            }
          >
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className={`group flex items-start rounded-xl border bg-gradient-to-br from-[#1f0f38] to-[#140926] text-start transition-all duration-200 focus-visible:outline-2 focus-visible:outline-[#ffe28a] motion-reduce:transform-none ${
                    isMobileLandscape
                      ? 'min-h-[60px] gap-2.5 p-2.5 active:scale-[0.98]'
                      : 'min-h-[84px] gap-3.5 p-3.5 hover:-translate-y-0.5 hover:from-[#2c1550] hover:to-[#1a0c33]'
                  } ${item.accentBorder}`}
                >
                  <div
                    className={`flex shrink-0 items-center justify-center rounded-xl border border-[#e8b84b]/20 transition-transform duration-200 group-hover:scale-105 motion-reduce:transform-none ${
                      isMobileLandscape ? 'h-9 w-9' : 'h-11 w-11'
                    } ${item.iconBg}`}
                  >
                    <Icon className={isMobileLandscape ? 'h-4 w-4' : 'h-5 w-5'} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span
                        className={`truncate font-extrabold text-[#fff2d2] ${
                          isMobileLandscape ? 'text-xs' : 'text-sm'
                        }`}
                      >
                        {item.title}
                      </span>
                      <span
                        className={`shrink-0 font-bold tabular-nums ${
                          isMobileLandscape ? 'text-[10px]' : 'text-[11px]'
                        } ${item.statColor}`}
                      >
                        {item.stat}
                      </span>
                    </div>
                    <p
                      className={`mt-0.5 text-[#cbb894] ${
                        isMobileLandscape ? 'line-clamp-1 text-[10px]' : 'mt-1 line-clamp-2 text-xs leading-relaxed'
                      }`}
                    >
                      {item.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer Secondary Utilities */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 border-t border-[#e8b84b]/25 bg-[#190b2e] ${
            isMobileLandscape ? 'px-3 py-2' : 'px-4 py-3 sm:px-6'
          }`}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenSkills}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#7fe8a8]/35 bg-[#152826] font-bold text-[#9ff5be] transition-colors hover:bg-[#1d3834] ${
                isMobileLandscape ? 'h-8 px-2.5 text-[11px]' : 'min-h-[40px] px-3 py-1.5 text-xs'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>{isEn ? 'Skills' : 'مهارت‌ها'}</span>
              <span className="tabular-nums text-[#7fe8a8]">
                ({formatNumber(skillXp, lang)})
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenStageUpgrades}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#ffe27a]/35 bg-[#291e1a] font-bold text-[#ffe27a] transition-colors hover:bg-[#3a2a24] ${
                isMobileLandscape ? 'h-8 px-2.5 text-[11px]' : 'min-h-[40px] px-3 py-1.5 text-xs'
              }`}
            >
              <Sun className="h-3.5 w-3.5 shrink-0" />
              <span>{isEn ? 'Orbs' : 'گوهر نور'}</span>
              <span className="tabular-nums">({formatNumber(lightOrbs, lang)})</span>
            </button>
            <button
              type="button"
              onClick={onOpenAchievements}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#e8b84b]/35 bg-[#261442] font-bold text-[#f6d98a] transition-colors hover:bg-[#341c5a] ${
                isMobileLandscape ? 'h-8 px-2.5 text-[11px]' : 'min-h-[40px] px-3 py-1.5 text-xs'
              }`}
            >
              <Trophy className="h-3.5 w-3.5 shrink-0" />
              <span>{isEn ? 'Awards' : 'دستاوردها'}</span>
              <span className="tabular-nums">
                ({formatNumber(unlockedAchievements, lang)}/{formatNumber(totalAchievements, lang)})
              </span>
            </button>
            {onOpenCustomHero && (
              <button
                type="button"
                onClick={onOpenCustomHero}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#c77dff]/45 bg-[#241242] font-bold text-[#e6c2ff] transition-colors hover:bg-[#331a5c] ${
                  isMobileLandscape ? 'h-8 px-2.5 text-[11px]' : 'min-h-[40px] px-3 py-1.5 text-xs'
                }`}
              >
                <Wand2 className="h-3.5 w-3.5 shrink-0" />
                <span>{isEn ? 'Custom Hero' : 'قهرمان سفارشی'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAdmin}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl border font-bold transition-colors ${
                isMobileLandscape ? 'h-8 px-2.5 text-[11px]' : 'min-h-[40px] px-3 py-1.5 text-xs'
              } ${
                isAdminUser
                  ? 'border-[#7fe8ff]/50 bg-[#142742] text-[#9ceeff] hover:bg-[#1d385c]'
                  : 'border-[#e8b84b]/35 bg-[#22123b] text-[#ffe28a] hover:bg-[#2f1a52]'
              }`}
            >
              <Database className="h-3.5 w-3.5 shrink-0" />
              <span>
                {isAdminUser
                  ? isEn
                    ? 'Admin'
                    : 'مدیریت'
                  : signedInEmail
                    ? isEn
                      ? 'Account'
                      : 'حساب'
                    : isEn
                      ? 'Backend'
                      : 'مدیریت'}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {showReturnToMenu && onReturnToMenu && (
              <button
                type="button"
                onClick={onReturnToMenu}
                className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#e8b84b]/30 bg-[#22113c] font-bold text-[#f6d98a] transition-colors hover:bg-[#311954] ${
                  isMobileLandscape ? 'h-8 px-2.5 text-[11px]' : 'min-h-[40px] px-3 py-1.5 text-xs'
                }`}
              >
                <Home className="h-3.5 w-3.5 shrink-0" />
                <span>{isEn ? 'Main Menu' : 'منوی اصلی'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-pressed={isFullscreen}
              className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border font-bold transition-colors focus-visible:outline-2 focus-visible:outline-[#7fe8ff] ${
                isMobileLandscape ? 'h-8 px-2.5 text-[11px]' : 'min-h-[40px] px-3 py-1.5 text-xs'
              } ${
                isFullscreen
                  ? 'border-[#7fe8ff]/65 bg-[#142d4a] text-[#a5f3ff] hover:bg-[#1b3d63]'
                  : 'border-[#e8b84b]/30 bg-[#22113c] text-[#f6d98a] hover:bg-[#311954]'
              }`}
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5 shrink-0" />
                  <span>{isEn ? 'Exit Full' : 'خروج تمام‌صفحه'}</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5 shrink-0" />
                  <span>{isEn ? 'Fullscreen' : 'تمام‌صفحه'}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              className={`cursor-pointer whitespace-nowrap rounded-xl bg-gradient-to-b from-[#f4c95d] to-[#d49a2a] font-extrabold text-[#170926] shadow-md transition-all hover:brightness-110 focus-visible:outline-2 focus-visible:outline-[#fff3c4] ${
                isMobileLandscape ? 'h-8 px-3.5 text-[11px]' : 'min-h-[40px] px-4 py-1.5 text-xs'
              }`}
            >
              {isEn ? 'Resume' : 'ادامه نبرد'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
