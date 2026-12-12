import React, { useState } from 'react';
import {
  Award,
  Box,
  Compass,
  Globe,
  Maximize2,
  Menu,
  Minimize2,
  Play,
  ScrollText,
  Settings,
  ShieldCheck,
  Sparkles,
  Swords,
  Timer,
  Volume2,
  VolumeX,
  Wand2,
} from 'lucide-react';
import type { CustomHeroProfile, SaveGameSummary } from '../game/types';
import { formatNumber, useLanguage } from '../i18n';
import type { AnnouncementRecord, RuntimeConfigRecord } from '../services/adsService';

type WarriorStance = 'sword' | 'mace' | 'bow';

const MOBILE_STANCE_TRANSFORMS: Record<WarriorStance, string> = {
  sword: 'translate(-51.6%, -1.5%)',
  bow: 'translate(-17.8%, -1.8%)',
  mace: 'translate(-85.6%, -1.8%)',
};

interface MobileMainMenuProps {
  heroLevel: number;
  shards: number;
  skillXp: number;
  canContinue: boolean;
  isFullscreen: boolean;
  isAdmin: boolean;
  muted: boolean;
  saveSummary: SaveGameSummary;
  customHero: CustomHeroProfile | null;
  runtimeConfig: RuntimeConfigRecord;
  activeAnnouncements: AnnouncementRecord[];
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
  onOpenSettings: () => void;
  onOpenAdmin: () => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onToggleLang: () => void;
}

export const MobileMainMenu: React.FC<MobileMainMenuProps> = ({
  heroLevel,
  shards,
  skillXp,
  canContinue,
  isFullscreen,
  isAdmin,
  muted,
  saveSummary,
  customHero,
  runtimeConfig,
  activeAnnouncements,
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
  onOpenSettings,
  onOpenAdmin,
  onToggleMute,
  onToggleFullscreen,
  onToggleLang,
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
      btn: isEn ? 'Sword' : 'شمشیر',
      title: isEn ? 'Simurgh Royal Blade' : 'شمشیر سلطنتی سیمرغ',
    },
    mace: {
      btn: isEn ? 'Mace' : 'گرز',
      title: isEn ? 'Kiani Sun-Disc Mace' : 'گرز خورشیدی کیانی',
    },
    bow: {
      btn: isEn ? 'Bow' : 'کمان',
      title: isEn ? 'Achaemenid Recurve' : 'کمان شاهنشاهی هخامنشی',
    },
  };

  const bannerMessage =
    runtimeConfig.maintenanceMode
      ? runtimeConfig.maintenanceMessage || (isEn ? 'Maintenance mode active.' : 'سامانه در حال بروزرسانی است.')
      : runtimeConfig.featuredBannerText ||
        (activeAnnouncements[0] ? `${activeAnnouncements[0].title}: ${activeAnnouncements[0].message}` : '');

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="pointer-events-auto absolute inset-0 z-20 flex flex-col overflow-hidden select-none"
      style={{
        background:
          'radial-gradient(ellipse 90% 85% at 45% 45%, rgba(28, 12, 54, 0.72) 0%, rgba(15, 6, 32, 0.90) 65%, rgba(7, 3, 16, 0.96) 100%)',
      }}
    >
      {/* Top Compact Header Bar (Left title + stats, Right icon-only tools) */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-[#e8b84b]/20 bg-[#120724]/85 px-3 py-1.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <h1 className="font-epic-display epic-gold-relief truncate text-lg leading-none text-[#f9dc87]">
            {isEn ? 'Shadows of Persia' : 'سایه‌های پارس'}
          </h1>
          <div className="flex shrink-0 items-center gap-1.5 text-[10.5px] font-bold tabular-nums text-[#e5d2ab]">
            <span className="text-[#e8b84b]/45">✦</span>
            <span>
              {isEn ? 'Lv.' : 'سطح'}{' '}
              <strong className="text-[#7fe8a8]">{formatNumber(heroLevel, lang)}</strong>
            </span>
            <span className="text-[#e8b84b]/45">·</span>
            <span>
              {isEn ? 'Shards' : 'گوهر'}{' '}
              <strong className="text-[#7fe8ff]">{formatNumber(shards, lang)}</strong>
            </span>
          </div>
          {bannerMessage && (
            <span className="max-w-[200px] truncate rounded border border-[#ffe28a]/30 bg-[#1e1038] px-2 py-0.5 text-[10px] font-medium text-[#ffe28a]">
              {bannerMessage}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleLang}
            title={isEn ? 'Switch to Persian' : 'تغییر زبان به انگلیسی'}
            aria-label={isEn ? 'Switch language' : 'تغییر زبان'}
            className="flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#e8b84b]/30 bg-[#1d0f36] px-2 text-[11px] font-bold text-[#f6d98a] active:scale-95"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{isEn ? 'FA' : 'EN'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            title={muted ? (isEn ? 'Unmute' : 'وصل صدا') : isEn ? 'Mute' : 'بی‌صدا'}
            aria-label={muted ? (isEn ? 'Unmute audio' : 'وصل کردن صدا') : isEn ? 'Mute audio' : 'بی‌صدا کردن'}
            className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border active:scale-95 ${
              muted
                ? 'border-[#ff7b89]/50 bg-[#2d1422] text-[#ff9ca8]'
                : 'border-[#e8b84b]/30 bg-[#1d0f36] text-[#f6d98a]'
            }`}
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            title={isEn ? 'Settings' : 'تنظیمات'}
            aria-label={isEn ? 'Settings' : 'تنظیمات'}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#e8b84b]/30 bg-[#1d0f36] text-[#f6d98a] active:scale-95"
          >
            <Settings className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? (isEn ? 'Exit Fullscreen' : 'خروج تمام‌صفحه') : isEn ? 'Fullscreen' : 'تمام‌صفحه'}
            aria-label={isFullscreen ? (isEn ? 'Exit Fullscreen' : 'خروج از تمام‌صفحه') : isEn ? 'Fullscreen' : 'تمام‌صفحه'}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#7fe8ff]/40 bg-[#132642] text-[#9ceeff] active:scale-95"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </header>

      {/* Main Landscape 2-Column Stage */}
      <div className="grid min-h-0 flex-1 grid-cols-12 gap-2.5 px-3 py-2">
        {/* Hero Sanctuary Column (4 cols) */}
        <div className="col-span-4 flex min-h-0 flex-col justify-between gap-1.5 rounded-2xl border border-[#e8b84b]/40 bg-[#15092b]/92 p-2 shadow-xl">
          <div
            className="relative min-h-0 flex-1 overflow-hidden rounded-t-[2.4rem] rounded-b-xl border border-[#e8b84b]/50"
            style={{
              background:
                'radial-gradient(ellipse 70% 74% at 50% 42%, #fff8e8 0%, #f5dfb2 42%, #7d36b2 82%, #1d0936 100%)',
            }}
          >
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
                className="pointer-events-none absolute top-0 left-1/2 max-w-none select-none mix-blend-multiply transition-transform duration-300"
                style={{
                  height: '110%',
                  width: 'auto',
                  transform: MOBILE_STANCE_TRANSFORMS[stance],
                }}
              />
            )}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0d041a] via-[#120624]/85 to-transparent px-2 pt-7 pb-1.5 text-center">
              <div className="truncate text-[11px] font-extrabold text-[#f7d983]">{heroDisplayName}</div>
              <div className="truncate text-[9.5px] text-[#d9b8ff]">{stanceLabels[stance].title}</div>
            </div>
          </div>

          {!customHero?.portraitDataUrl && (
            <div className="grid shrink-0 grid-cols-3 gap-1 rounded-lg border border-[#e8b84b]/25 bg-[#1b0d34] p-0.5">
              {(['sword', 'mace', 'bow'] as WarriorStance[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStance(s)}
                  className={`cursor-pointer rounded-md py-1 text-[10px] font-bold transition-colors ${
                    stance === s
                      ? 'bg-gradient-to-b from-[#f4c95d] to-[#cf9427] text-[#170926]'
                      : 'text-[#dfd0af] hover:bg-[#2a154d]'
                  }`}
                >
                  {stanceLabels[s].btn}
                </button>
              ))}
            </div>
          )}

          <div className="grid shrink-0 grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={onOpen3D}
              className="persian-art-btn flex h-8 cursor-pointer items-center justify-center gap-1 rounded-lg px-2 text-[10.5px] font-bold text-[#9ceeff]"
            >
              <Box className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{isEn ? '3D Hall' : 'سه‌بعدی'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenCustomHero}
              className="persian-art-btn flex h-8 cursor-pointer items-center justify-center gap-1 rounded-lg px-2 text-[10.5px] font-bold text-[#e6c2ff]"
            >
              <Wand2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{isEn ? 'Hero AI' : 'قهرمان'}</span>
            </button>
          </div>
        </div>

        {/* Right Command Column (8 cols) */}
        <div className="col-span-8 flex min-h-0 flex-col justify-between gap-2">
          {/* Primary Campaign Action Row */}
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {saveSummary.exists ? (
              <>
                <button
                  type="button"
                  onClick={onContinueGame}
                  className="persian-art-btn-gold flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-1.5 text-xs font-extrabold"
                >
                  <Play className="h-4 w-4 shrink-0 fill-current" />
                  <span className="truncate">
                    {isEn ? `Continue · ${saveSummary.levelName}` : `ادامه · ${saveSummary.levelName}`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onBeginGame(false)}
                  className="persian-art-btn flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-[#ffe28a]"
                >
                  <span>{isEn ? 'Intro' : 'با مقدمه'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onBeginGame(true)}
                  className="persian-art-btn flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-[#ecd4ff]"
                >
                  <Swords className="h-3.5 w-3.5 shrink-0" />
                  <span>{isEn ? 'Battle' : 'نبرد مستقیم'}</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onBeginGame(false)}
                  className="persian-art-btn-gold flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-extrabold"
                >
                  <Play className="h-4 w-4 shrink-0 fill-current" />
                  <span className="truncate">
                    {isEn ? 'Begin Cinematic Journey' : 'آغاز حماسه با مقدمه'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onBeginGame(true)}
                  className="persian-art-btn flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold text-[#ffe28a]"
                >
                  <Swords className="h-4 w-4 shrink-0" />
                  <span>{isEn ? 'Quick Battle' : 'نبرد مستقیم'}</span>
                </button>
              </>
            )}
          </div>

          {/* 3 Compact Game Mode Tiles */}
          <div className="grid min-h-0 flex-1 grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onStartArena}
              className="flex cursor-pointer flex-col justify-between rounded-xl border border-[#ff9a52]/45 bg-gradient-to-br from-[#351329]/95 via-[#220b2a]/95 to-[#14071e]/95 p-2.5 text-start transition-transform active:scale-[0.98]"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#ff8b54]/20 text-[#ffb085]">
                  <Swords className="h-4 w-4" />
                </span>
                <span className="text-[10px] font-bold text-[#ff9f6e]">
                  {isEn ? 'Waves' : 'موجی'}
                </span>
              </div>
              <div className="mt-1.5">
                <div className="truncate text-xs font-extrabold text-[#ffd8a8]">
                  {isEn ? 'Arena Survival' : 'عرصهٔ مبارزه'}
                </div>
                <div className="truncate text-[10px] text-[#e8b8a4]/85">
                  {isEn ? 'Endless combat' : 'نبرد بقای پهلوان'}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenTimeAttack}
              className="flex cursor-pointer flex-col justify-between rounded-xl border border-[#7fe8ff]/45 bg-gradient-to-br from-[#12264a]/95 via-[#111938]/95 to-[#0d0a24]/95 p-2.5 text-start transition-transform active:scale-[0.98]"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#7fe8ff]/20 text-[#9ceeff]">
                  <Timer className="h-4 w-4" />
                </span>
                <span className="text-[10px] font-bold text-[#7fe8ff]">
                  {isEn ? 'Speedrun' : 'زمانی'}
                </span>
              </div>
              <div className="mt-1.5">
                <div className="truncate text-xs font-extrabold text-[#aef0ff]">
                  {isEn ? 'Time Attack' : 'حالت سرعت‌دو'}
                </div>
                <div className="truncate text-[10px] text-[#a7cce6]/85">
                  {isEn ? '7 Trials rush' : 'رکورد هفت‌خوان'}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenArenaModal}
              className="flex cursor-pointer flex-col justify-between rounded-xl border border-[#e8b84b]/45 bg-gradient-to-br from-[#2a1545]/95 via-[#1d0d36]/95 to-[#120722]/95 p-2.5 text-start transition-transform active:scale-[0.98]"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e8b84b]/20 text-[#ffe39b]">
                  <Award className="h-4 w-4" />
                </span>
                <span className="text-[10px] font-bold text-[#f6d98a]">
                  {isEn ? 'Hall' : 'تالار'}
                </span>
              </div>
              <div className="mt-1.5">
                <div className="truncate text-xs font-extrabold text-[#ffe39b]">
                  {isEn ? 'Rankings' : 'رتبه‌بندی جهانی'}
                </div>
                <div className="truncate text-[10px] text-[#d6c29d]/85">
                  {isEn ? 'Leaderboard' : 'پهلوانان برتر'}
                </div>
              </div>
            </button>
          </div>

          {/* Bottom Utility Command Grid (single crisp 5-col landscape row) */}
          <div className="grid shrink-0 grid-cols-5 gap-1.5">
            <button
              type="button"
              onClick={onOpenDestinyScroll}
              className="persian-art-btn flex h-9 cursor-pointer items-center justify-center gap-1 rounded-xl px-1.5 text-[10.5px] font-bold text-[#f6d98a]"
            >
              <ScrollText className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{isEn ? 'Destiny' : 'طومار'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenSkills}
              className="persian-art-btn flex h-9 cursor-pointer items-center justify-center gap-1 rounded-xl px-1.5 text-[10.5px] font-bold text-[#e6d0ff]"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#d4a5ff]" />
              <span className="truncate">
                {isEn ? `Skills (${formatNumber(skillXp, lang)})` : `مهارت (${formatNumber(skillXp, lang)})`}
              </span>
            </button>

            {canContinue ? (
              <button
                type="button"
                onClick={onOpenAtlas}
                className="persian-art-btn flex h-9 cursor-pointer items-center justify-center gap-1 rounded-xl px-1.5 text-[10.5px] font-bold text-[#ffe39c]"
              >
                <Compass className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{isEn ? 'Regions' : 'اقلیم‌ها'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenSettings}
                className="persian-art-btn flex h-9 cursor-pointer items-center justify-center gap-1 rounded-xl px-1.5 text-[10.5px] font-bold text-[#d8cbff]"
              >
                <Settings className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{isEn ? 'Options' : 'تنظیمات'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenStocks}
              className="persian-art-btn flex h-9 cursor-pointer items-center justify-center gap-1 rounded-xl px-1.5 text-[10.5px] font-extrabold text-[#ffe28a]"
            >
              <Menu className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{isEn ? 'All Menu' : 'منوی کامل'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenAdmin}
              className="flex h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border border-[#7fe8a8]/35 bg-[#112627]/95 px-1.5 text-[10.5px] font-bold text-[#9ff5be] transition-colors hover:bg-[#193839]"
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {isAdmin ? (isEn ? 'Admin' : 'مدیریت') : isEn ? 'Account' : 'حساب'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
