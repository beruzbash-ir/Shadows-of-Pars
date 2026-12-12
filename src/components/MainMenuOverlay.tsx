import React, { useState } from 'react';
import {
  Box,
  Compass,
  Menu,
  Play,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Swords,
  Wand2,
} from 'lucide-react';
import type { CustomHeroProfile, SaveGameSummary } from '../game/types';
import { formatNumber, useLanguage } from '../i18n';
import type { AnnouncementRecord, RuntimeConfigRecord } from '../services/adsService';
import { StartHeroEntrance } from './StartHeroEntrance';

type WarriorStance = 'sword' | 'mace' | 'bow';

const STANCE_TRANSFORMS: Record<WarriorStance, string> = {
  sword: 'translate(-51.6%, -0.5%)',
  bow: 'translate(-17.8%, -0.8%)',
  mace: 'translate(-85.6%, -0.8%)',
};

const COMPACT_STANCE_TRANSFORMS: Record<WarriorStance, string> = {
  sword: 'translate(-51.6%, -2.6%)',
  bow: 'translate(-17.8%, -2.8%)',
  mace: 'translate(-85.6%, -2.8%)',
};

interface MainMenuOverlayProps {
  heroLevel: number;
  shards: number;
  skillXp: number;
  canContinue: boolean;
  isFullscreen: boolean;
  isAdmin: boolean;
  saveSummary: SaveGameSummary;
  customHero: CustomHeroProfile | null;
  runtimeConfig: RuntimeConfigRecord;
  activeAnnouncements: AnnouncementRecord[];
  startHeroSettled: boolean;
  onStartSettled: () => void;
  onContinueGame: () => void;
  onBeginGame: (skipIntro: boolean) => void;
  onStartArena: () => void;
  onOpenArenaModal: () => void;
  onOpenTimeAttack: () => void;
  onOpenDestinyScroll: () => void;
  onOpenSkills: () => void;
  onOpenCustomHero: () => void;
  onOpenAtlas: () => void;
  onOpen3D: () => void;
  onOpenStocks: () => void;
  onOpenAdmin: () => void;
}

const FaravaharCrestSvg: React.FC = () => (
  <svg
    viewBox="0 0 180 42"
    className="h-7 w-32 shrink-0 text-[#f6d98a] drop-shadow-[0_2px_10px_rgba(232,184,75,0.45)] sm:h-8 sm:w-36"
    fill="none"
    aria-hidden="true"
  >
    {/* Left & Right Wing Feathers */}
    <path
      d="M78 21C62 12 42 10 14 13C24 19 37 22 58 23M76 25C58 21 38 21 19 24C30 28 46 30 67 28M75 29C60 28 45 29 31 32C44 34 59 34 73 32"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
    />
    <path
      d="M102 21C118 12 138 10 166 13C156 19 143 22 122 23M104 25C122 21 142 21 161 24C150 28 134 30 113 28M105 29C120 28 135 29 149 32C136 34 121 34 107 32"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
    />
    {/* Solar Ring & Simurgh Crown */}
    <circle cx="90" cy="21" r="11" stroke="#ffe79e" strokeWidth="1.9" fill="rgba(45, 16, 78, 0.72)" />
    <circle cx="90" cy="21" r="5.2" fill="#f7c85c" opacity="0.92" />
    <path d="M90 4L94 10H86L90 4Z" fill="#ffe79e" />
    <path d="M82 32L90 39L98 32" stroke="#d4a5ff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ArenaIllustrationSvg: React.FC = () => (
  <svg viewBox="0 0 64 64" className="h-11 w-11 shrink-0" fill="none" aria-hidden="true">
    <circle cx="32" cy="32" r="26" fill="rgba(255, 114, 72, 0.14)" stroke="rgba(255, 168, 92, 0.45)" strokeWidth="1.5" />
    <circle cx="32" cy="32" r="19" stroke="rgba(255, 210, 140, 0.25)" strokeDasharray="3 3" strokeWidth="1.2" />
    {/* Crossed Persian Shamshir Blades */}
    <path
      d="M17 45C24 38 33 27 45 15C46.5 19 42 28 33 36L20 48L17 45Z"
      fill="url(#shamshirA)"
      stroke="#ffe39e"
      strokeWidth="1.2"
    />
    <path
      d="M47 45C40 38 31 27 19 15C17.5 19 22 28 31 36L44 48L47 45Z"
      fill="url(#shamshirB)"
      stroke="#ffd080"
      strokeWidth="1.2"
    />
    <path d="M16 40L24 48M48 40L40 48" stroke="#f4b544" strokeWidth="2.4" strokeLinecap="round" />
    <circle cx="32" cy="18" r="3" fill="#ff9f4a" />
    <defs>
      <linearGradient id="shamshirA" x1="17" y1="48" x2="45" y2="15" gradientUnits="userSpaceOnUse">
        <stop stopColor="#ffe4a8" />
        <stop offset="1" stopColor="#ff8b54" />
      </linearGradient>
      <linearGradient id="shamshirB" x1="47" y1="48" x2="19" y2="15" gradientUnits="userSpaceOnUse">
        <stop stopColor="#ffd788" />
        <stop offset="1" stopColor="#ff6b6b" />
      </linearGradient>
    </defs>
  </svg>
);

const AstrolabeIllustrationSvg: React.FC = () => (
  <svg viewBox="0 0 64 64" className="h-11 w-11 shrink-0" fill="none" aria-hidden="true">
    <circle cx="32" cy="33" r="24" fill="rgba(86, 204, 242, 0.14)" stroke="rgba(127, 232, 255, 0.55)" strokeWidth="1.6" />
    <circle cx="32" cy="33" r="17.5" stroke="rgba(246, 217, 138, 0.45)" strokeWidth="1.2" />
    {/* Astrolabe Crown Ring */}
    <circle cx="32" cy="7" r="3.2" stroke="#ffe28a" strokeWidth="1.5" />
    <path d="M27 11H37L34 15H30L27 11Z" fill="#e8b84b" />
    {/* Hourglass & Star Pointers */}
    <path d="M24 23H40L32 33L40 43H24L32 33L24 23Z" fill="rgba(127, 232, 255, 0.28)" stroke="#8ef0ff" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M32 33L43 22" stroke="#ffe28a" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="32" cy="33" r="2.4" fill="#ffe28a" />
  </svg>
);

const TrophyChaliceIllustrationSvg: React.FC = () => (
  <svg viewBox="0 0 64 64" className="h-11 w-11 shrink-0" fill="none" aria-hidden="true">
    <circle cx="32" cy="32" r="24" fill="rgba(232, 184, 75, 0.14)" stroke="rgba(246, 217, 138, 0.52)" strokeWidth="1.5" />
    {/* Achaemenid Chalice */}
    <path
      d="M22 18H42L39.5 31C38.7 35.4 35.6 38.5 32 38.5C28.4 38.5 25.3 35.4 24.5 31L22 18Z"
      fill="url(#chaliceGold)"
      stroke="#fff2c2"
      strokeWidth="1.3"
    />
    <path d="M22 21C16.5 21 15 27.5 21 30.5M42 21C47.5 21 49 27.5 43 30.5" stroke="#f6d98a" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M32 38.5V45M24 46.5H40" stroke="#f6d98a" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="32" cy="25" r="2.8" fill="#461b78" stroke="#fff2c2" strokeWidth="1" />
    <defs>
      <linearGradient id="chaliceGold" x1="22" y1="18" x2="42" y2="39" gradientUnits="userSpaceOnUse">
        <stop stopColor="#ffe89c" />
        <stop offset="1" stopColor="#c98824" />
      </linearGradient>
    </defs>
  </svg>
);

const CornerFiligree: React.FC<{ className: string }> = ({ className }) => (
  <svg
    viewBox="0 0 48 48"
    className={`pointer-events-none h-9 w-9 text-[#e8b84b]/45 sm:h-11 sm:w-11 ${className}`}
    fill="none"
    aria-hidden="true"
  >
    <path d="M2 24V6C2 3.8 3.8 2 6 2H24" stroke="currentColor" strokeWidth="1.6" />
    <path d="M8 34V11C8 9.3 9.3 8 11 8H34" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" />
    <path d="M12 2L16 6L12 10L8 6L12 2Z" fill="currentColor" opacity="0.7" />
  </svg>
);

export const MainMenuOverlay: React.FC<MainMenuOverlayProps> = ({
  heroLevel,
  shards,
  skillXp,
  canContinue,
  isFullscreen,
  isAdmin,
  saveSummary,
  customHero,
  runtimeConfig,
  activeAnnouncements,
  startHeroSettled,
  onStartSettled,
  onContinueGame,
  onBeginGame,
  onStartArena,
  onOpenArenaModal,
  onOpenTimeAttack,
  onOpenDestinyScroll,
  onOpenSkills,
  onOpenCustomHero,
  onOpenAtlas,
  onOpen3D,
  onOpenStocks,
  onOpenAdmin,
}) => {
  const lang = useLanguage();
  const isEn = lang === 'en';
  const [stance, setStance] = useState<WarriorStance>('sword');

  const heroDisplayName = customHero
    ? isEn
      ? customHero.nameEn
      : customHero.nameFa
    : isEn
      ? 'Haman · Simurgh Knight'
      : 'هامان · شوالیهٔ سیمرغ';

  const stanceLabels: Record<WarriorStance, { btn: string; title: string }> = {
    sword: {
      btn: isEn ? 'Blade' : 'شمشیر',
      title: isEn ? 'Simurgh Royal Blade' : 'شمشیر سلطنتی سیمرغ',
    },
    mace: {
      btn: isEn ? 'Mace' : 'گرز',
      title: isEn ? 'Kiani Sun-Disc Mace' : 'گرز خورشیدی کیانی',
    },
    bow: {
      btn: isEn ? 'Bow' : 'کمان',
      title: isEn ? 'Achaemenid Recurve Bow' : 'کمان شاهنشاهی هخامنشی',
    },
  };

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className={`pointer-events-auto absolute inset-0 z-10 flex flex-col justify-between overflow-y-auto px-3 pb-3 transition-colors duration-300 sm:px-5 sm:pb-5 md:px-7 md:pb-6 ${
        isFullscreen ? 'pt-14 sm:pt-16' : 'pt-3 sm:pt-5 md:pt-6'
      }`}
      style={{
        background:
          'radial-gradient(ellipse 85% 75% at 50% 42%, rgba(28, 12, 54, 0.24) 0%, rgba(16, 7, 34, 0.68) 65%, rgba(8, 4, 18, 0.88) 100%)',
      }}
    >
      <StartHeroEntrance heroName={heroDisplayName} active={true} onSettled={onStartSettled} />

      {/* Ornate Persian Miniature Corner Filigree Frame */}
      <div className="pointer-events-none absolute inset-2 z-10 sm:inset-3" aria-hidden="true">
        <CornerFiligree className="absolute top-0 start-0" />
        <CornerFiligree className="absolute top-0 end-0 -scale-x-100" />
        <CornerFiligree className="absolute bottom-0 start-0 -scale-y-100" />
        <CornerFiligree className="absolute bottom-0 end-0 -scale-x-100 -scale-y-100" />
      </div>

      {/* Optional Runtime Banner / Live Announcements */}
      {(runtimeConfig.maintenanceMode ||
        runtimeConfig.featuredBannerText ||
        activeAnnouncements.length > 0) && (
        <div className="relative z-20 flex flex-col items-center gap-1.5 pb-2">
          {runtimeConfig.maintenanceMode && (
            <div className="max-w-xl rounded-xl border border-[#ff7b89]/55 bg-[#2f1220]/92 px-3.5 py-1.5 text-center text-xs font-bold text-[#ffb5be] shadow-lg backdrop-blur-sm">
              {runtimeConfig.maintenanceMessage ||
                (isEn ? 'System maintenance is in progress.' : 'سامانه در حال بروزرسانی است.')}
            </div>
          )}
          {runtimeConfig.featuredBannerText && (
            <div className="max-w-xl rounded-xl border border-[#ffe28a]/45 bg-[#1b1130]/92 px-3.5 py-1.5 text-center text-xs font-bold text-[#ffe28a] shadow-lg backdrop-blur-sm">
              {runtimeConfig.featuredBannerText}
            </div>
          )}
          {activeAnnouncements.slice(0, 1).map((ann) => (
            <div
              key={ann.id}
              className="flex max-w-xl flex-wrap items-center justify-center gap-2 rounded-xl border border-[#7fe8ff]/40 bg-[#121c34]/92 px-3.5 py-1.5 text-xs text-[#d6f4ff] shadow-lg backdrop-blur-sm"
            >
              <span className="font-extrabold text-[#ffe28a]">{ann.title}:</span>
              <span>{ann.message}</span>
            </div>
          ))}
        </div>
      )}

      {/* Main Graphical Sanctuary Stage */}
      <div
        className={`relative z-20 mx-auto my-auto flex w-full max-w-[1160px] flex-col gap-3 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] md:flex-row md:items-center md:justify-between md:gap-7 ${
          startHeroSettled ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-90'
        }`}
      >
        {/* Left / Command Sanctuary Column */}
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-2.5 sm:gap-3.5">
          {/* Heraldic Crest & Title Block */}
          <div className="flex flex-col items-start">
            <div className="flex items-center gap-2.5">
              <FaravaharCrestSvg />
              <span className="hidden text-[10px] font-bold tracking-[0.14em] text-[#d4a5ff] uppercase sm:inline">
                {isEn ? 'Seven Trials of Persia' : 'هفت‌خوان پارس'}
              </span>
            </div>

            <h1 className="font-epic-display epic-gold-relief mt-1 text-[1.95rem] leading-[1.08] text-[#f9dc87] sm:text-5xl lg:text-[3.25rem]">
              {isEn ? 'Shadows of Persia' : 'سایه‌های پارس'}
            </h1>

            <div className="persian-hairline-divider my-1.5 w-full max-w-sm" aria-hidden="true" />

            <p className="font-epic-literary hidden text-sm leading-relaxed text-[#ead9b7] sm:block sm:text-[15.5px]">
              {isEn
                ? 'Ride through Persepolis, Hyrcania, and Ecbatana with Simurgh steel, sun-disc mace, and fate-shaping choices.'
                : 'با شمشیر سیمرغ، گرز خورشیدی و روایت حماسی، سرنوشت هفت اقلیم پارس را رقم بزنید.'}
            </p>

            {/* Compact Bronze Telemetry Strip */}
            <div className="mt-1.5 inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-xl border border-[#e8b84b]/30 bg-[#180b2d]/85 px-3 py-1 text-[11px] font-semibold tabular-nums text-[#e5d2ab] backdrop-blur-sm sm:text-xs">
              <span>
                {isEn ? 'Lv.' : 'سطح'}{' '}
                <strong className="text-[#7fe8a8]">{formatNumber(heroLevel, lang)}</strong>
              </span>
              <span className="text-[#e8b84b]/45" aria-hidden="true">
                ✦
              </span>
              <span>
                {isEn ? 'Shards:' : 'گوهر باستانی:'}{' '}
                <strong className="text-[#7fe8ff]">{formatNumber(shards, lang)}</strong>
              </span>
              <span className="text-[#e8b84b]/45" aria-hidden="true">
                ✦
              </span>
              <span className="truncate font-bold text-[#ffe28a]">{heroDisplayName}</span>
            </div>
          </div>

          {/* Mobile Compact Warrior Crest Card (visible < md so mobile sees hero art cleanly) */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#e8b84b]/45 bg-gradient-to-l from-[#281048]/90 via-[#1a0a33]/92 to-[#120624]/92 p-2.5 shadow-lg md:hidden">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[#e8b84b]/65"
                style={{
                  background:
                    'radial-gradient(circle at 50% 38%, #fff6e2 0%, #f1d9a7 44%, #8244b8 84%, #240d42 100%)',
                }}
              >
                {customHero?.portraitDataUrl ? (
                  <img
                    src={customHero.portraitDataUrl}
                    alt={heroDisplayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <img
                    src="/assets/aistudio/Persian-Inspired_Warrior_Trio_57672cd1.webp"
                    alt={heroDisplayName}
                    referrerPolicy="no-referrer"
                    className="pointer-events-none absolute top-0 left-1/2 max-w-none select-none mix-blend-multiply"
                    style={{
                      height: '460%',
                      width: 'auto',
                      transform: COMPACT_STANCE_TRANSFORMS[stance],
                    }}
                  />
                )}
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs font-extrabold text-[#f7d983]">
                  {heroDisplayName}
                </div>
                <div className="mt-0.5 truncate text-[10.5px] text-[#d4b6ff]">
                  {stanceLabels[stance].title}
                </div>
                <div className="mt-1.5 flex items-center gap-1">
                  {(['sword', 'mace', 'bow'] as WarriorStance[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStance(s)}
                      className={`cursor-pointer rounded-md px-2 py-0.5 text-[10px] font-bold transition-colors ${
                        stance === s
                          ? 'bg-[#e8b84b] text-[#170926]'
                          : 'bg-[#2a134a] text-[#e7d6b4] hover:bg-[#3a1b66]'
                      }`}
                    >
                      {stanceLabels[s].btn}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpen3D}
              className="persian-art-btn flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-bold text-[#9ceeff]"
            >
              <Box className="h-4 w-4 shrink-0" />
              <span>{isEn ? '3D' : 'سه‌بعدی'}</span>
            </button>
          </div>

          {/* Primary Campaign Launchers */}
          <div className="flex flex-wrap items-center gap-2">
            {saveSummary.exists ? (
              <>
                <button
                  type="button"
                  onClick={onContinueGame}
                  className="persian-art-btn-gold inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl px-5 py-2.5 text-xs font-extrabold focus-visible:outline-2 focus-visible:outline-[#fff3c4] sm:px-6 sm:text-sm"
                >
                  <Play className="h-4 w-4 shrink-0 fill-current" />
                  <span>
                    {isEn
                      ? `Continue (${saveSummary.levelName})`
                      : `ادامه نبرد (${saveSummary.levelName})`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onBeginGame(false)}
                  className="persian-art-btn inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-bold text-[#ffe28a] focus-visible:outline-2 focus-visible:outline-[#ffe28a] sm:text-sm"
                >
                  <span>{isEn ? 'Begin Intro' : 'آغاز با مقدمه'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onBeginGame(true)}
                  className="persian-art-btn inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-semibold text-[#ecd4ff] focus-visible:outline-2 focus-visible:outline-[#d4a5ff] sm:text-sm"
                >
                  <Swords className="h-4 w-4 shrink-0" />
                  <span>{isEn ? 'Direct Battle' : 'نبرد مستقیم'}</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onBeginGame(false)}
                  className="persian-art-btn-gold inline-flex min-h-[46px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl px-5 py-2.5 text-xs font-extrabold focus-visible:outline-2 focus-visible:outline-[#fff3c4] sm:px-6 sm:text-sm"
                >
                  <Play className="h-4 w-4 shrink-0 fill-current" />
                  <span>
                    {isEn ? 'Begin Cinematic Journey' : 'آغاز حماسه با مقدمه سینمایی'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onBeginGame(true)}
                  className="persian-art-btn inline-flex min-h-[46px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-xs font-bold text-[#f6d98a] focus-visible:outline-2 focus-visible:outline-[#ffe28a] sm:text-sm"
                >
                  <Swords className="h-4 w-4 shrink-0" />
                  <span>{isEn ? 'Enter Battle Directly' : 'ورود مستقیم به نبرد'}</span>
                </button>
              </>
            )}
          </div>

          {/* 3 Illustrated Mode Artwork Cards */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-2.5">
            <button
              type="button"
              onClick={onStartArena}
              className="group relative flex min-h-[68px] cursor-pointer items-center gap-3 overflow-hidden rounded-xl border border-[#ff9a52]/45 bg-gradient-to-br from-[#351329]/92 via-[#230c2b]/94 to-[#14071e]/95 p-2.5 text-start shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:border-[#ffb370] hover:shadow-[0_10px_28px_rgba(255,120,60,0.22)] focus-visible:outline-2 focus-visible:outline-[#ffb370] motion-reduce:transform-none"
            >
              <ArenaIllustrationSvg />
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-extrabold text-[#ffd8a8] sm:text-[13px]">
                  {isEn ? 'Arena Survival' : 'عرصهٔ مبارزه'}
                </div>
                <div className="mt-0.5 truncate text-[10.5px] text-[#e8b8a4]">
                  {isEn ? 'Endless waves & glory' : 'نبرد موجی و بقای قهرمان'}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenTimeAttack}
              className="group relative flex min-h-[68px] cursor-pointer items-center gap-3 overflow-hidden rounded-xl border border-[#7fe8ff]/45 bg-gradient-to-br from-[#12264a]/92 via-[#111938]/94 to-[#0d0a24]/95 p-2.5 text-start shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:border-[#a8f2ff] hover:shadow-[0_10px_28px_rgba(127,232,255,0.22)] focus-visible:outline-2 focus-visible:outline-[#7fe8ff] motion-reduce:transform-none"
            >
              <AstrolabeIllustrationSvg />
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-extrabold text-[#aef0ff] sm:text-[13px]">
                  {isEn ? 'Time Attack' : 'حالت سرعت‌دو'}
                </div>
                <div className="mt-0.5 truncate text-[10.5px] text-[#a7cce6]">
                  {isEn ? 'Race the Seven Trials' : 'رکوردزنی زمانی هفت‌خوان'}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenArenaModal}
              className="group relative flex min-h-[68px] cursor-pointer items-center gap-3 overflow-hidden rounded-xl border border-[#e8b84b]/45 bg-gradient-to-br from-[#2a1545]/92 via-[#1d0d36]/94 to-[#120722]/95 p-2.5 text-start shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:border-[#ffe28a] hover:shadow-[0_10px_28px_rgba(232,184,75,0.22)] focus-visible:outline-2 focus-visible:outline-[#ffe28a] motion-reduce:transform-none"
            >
              <TrophyChaliceIllustrationSvg />
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-extrabold text-[#ffe39b] sm:text-[13px]">
                  {isEn ? 'Global Rankings' : 'رتبه‌بندی جهانی'}
                </div>
                <div className="mt-0.5 truncate text-[10.5px] text-[#d6c29d]">
                  {isEn ? 'Hall of immortals' : 'تالار افتخار پهلوانان'}
                </div>
              </div>
            </button>
          </div>

          {/* Architectural Sanctuary Command Dock */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5 sm:gap-2">
            <button
              type="button"
              onClick={onOpenDestinyScroll}
              className="persian-art-btn inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold text-[#f6d98a] focus-visible:outline-2 focus-visible:outline-[#ffe28a]"
            >
              <ScrollText className="h-4 w-4 shrink-0 text-[#f6d98a]" />
              <span>{isEn ? 'Destiny Scroll' : 'طومار سرنوشت'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenSkills}
              className="persian-art-btn inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold tabular-nums text-[#e6d0ff] focus-visible:outline-2 focus-visible:outline-[#d4a5ff]"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-[#d4a5ff]" />
              <span>
                {isEn
                  ? `Skill Tree (${formatNumber(skillXp, lang)} XP)`
                  : `درخت مهارت‌ها (${formatNumber(skillXp, lang)})`}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenCustomHero}
              className="persian-art-btn inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold text-[#e6c2ff] focus-visible:outline-2 focus-visible:outline-[#d4a5ff]"
            >
              <Wand2 className="h-4 w-4 shrink-0 text-[#c77dff]" />
              <span>
                {customHero
                  ? isEn
                    ? customHero.nameEn
                    : customHero.nameFa
                  : isEn
                    ? 'Custom Hero (AI)'
                    : 'قهرمان سفارشی'}
              </span>
            </button>

            {canContinue && (
              <button
                type="button"
                onClick={onOpenAtlas}
                className="persian-art-btn inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold text-[#ffe39c] focus-visible:outline-2 focus-visible:outline-[#ffe28a]"
              >
                <Compass className="h-4 w-4 shrink-0 text-[#ffe39c]" />
                <span>{isEn ? 'Select Region' : 'انتخاب اقلیم'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenStocks}
              className="persian-art-btn inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-extrabold text-[#ffe28a] focus-visible:outline-2 focus-visible:outline-[#ffe28a]"
            >
              <Menu className="h-4 w-4 shrink-0 text-[#f6d98a]" />
              <span>{isEn ? 'Command Menu' : 'منوی کامل بازی'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#7fe8a8]/40 bg-[#112627]/92 px-3 py-1.5 text-xs font-bold text-[#9ff5be] transition-colors hover:bg-[#193839] focus-visible:outline-2 focus-visible:outline-[#7fe8a8]"
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>
                {isAdmin
                  ? isEn
                    ? 'Admin & DB'
                    : 'پنل مدیر و دیتابیس'
                  : isEn
                    ? 'Backend & Admin'
                    : 'مدیریت و بک‌اند'}
              </span>
            </button>
          </div>
        </div>

        {/* Right / End: Illuminated Mihrab Hero Sanctuary Showcase (md+) */}
        <div className="hidden shrink-0 flex-col items-center gap-2.5 md:flex">
          <div
            className="persian-scroll-frame relative h-[300px] w-[212px] overflow-hidden rounded-t-[5.5rem] rounded-b-2xl border border-[#e8b84b]/65 lg:h-[346px] lg:w-[244px]"
            style={{
              background:
                'radial-gradient(ellipse 68% 72% at 50% 42%, #fff8e8 0%, #f5dfb2 42%, #7d36b2 82%, #1d0936 100%)',
            }}
          >
            {/* Subtle Inner Gold Arch Trim */}
            <div
              className="pointer-events-none absolute inset-1.5 z-10 rounded-t-[5rem] rounded-b-xl border border-[#ffe28a]/35"
              aria-hidden="true"
            />

            {customHero?.portraitDataUrl ? (
              <img
                src={customHero.portraitDataUrl}
                alt={heroDisplayName}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <img
                src="/assets/aistudio/Persian-Inspired_Warrior_Trio_57672cd1.webp"
                alt={heroDisplayName}
                referrerPolicy="no-referrer"
                className="pointer-events-none absolute top-0 left-1/2 max-w-none select-none mix-blend-multiply transition-transform duration-300 ease-out"
                style={{
                  height: '103%',
                  width: 'auto',
                  transform: STANCE_TRANSFORMS[stance],
                }}
              />
            )}

            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-[#0d041a] via-[#130624]/88 to-transparent px-3 pt-12 pb-3 text-center">
              <div className="truncate text-xs font-extrabold text-[#f7d983] lg:text-sm">
                {heroDisplayName}
              </div>
              <div className="mt-0.5 truncate text-[10.5px] text-[#d9b8ff]">
                {stanceLabels[stance].title}
              </div>
            </div>
          </div>

          {/* Interactive 3-Weapon Stance Switcher + Quick 3D/Custom Buttons */}
          <div className="flex w-full max-w-[244px] flex-col gap-1.5">
            {!customHero?.portraitDataUrl && (
              <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#e8b84b]/30 bg-[#170b2b]/90 p-1">
                {(['sword', 'mace', 'bow'] as WarriorStance[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStance(s)}
                    className={`min-h-[30px] cursor-pointer rounded-lg text-[11px] font-bold transition-colors ${
                      stance === s
                        ? 'bg-gradient-to-b from-[#f4c95d] to-[#cf9427] text-[#170926] shadow-sm'
                        : 'text-[#dfd0af] hover:bg-[#281448]'
                    }`}
                  >
                    {stanceLabels[s].btn}
                  </button>
                ))}
              </div>
            )}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={onOpen3D}
                className="persian-art-btn flex min-h-[36px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 text-[11px] font-bold text-[#9ceeff]"
              >
                <Box className="h-3.5 w-3.5 shrink-0" />
                <span>{isEn ? '3D Hall' : 'تالار سه‌بعدی'}</span>
              </button>
              <button
                type="button"
                onClick={onOpenCustomHero}
                className="persian-art-btn flex min-h-[36px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 text-[11px] font-bold text-[#e6c2ff]"
              >
                <Wand2 className="h-3.5 w-3.5 shrink-0" />
                <span>{isEn ? 'Customize' : 'سفارشی'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
