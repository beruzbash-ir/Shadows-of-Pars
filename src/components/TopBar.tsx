import React from 'react';
import {
  Gamepad2,
  Maximize2,
  Menu,
  Minimize2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { GamePhase } from '../game/types';
import { useLanguage } from '../i18n';

interface TopBarProps {
  phase: GamePhase;
  paused: boolean;
  fpsText?: string;
  muted: boolean;
  compact: boolean;
  isMobile?: boolean;
  isFullscreen: boolean;
  touchVisible: boolean;
  dialogueLocked?: boolean;
  onOpenMenu: () => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onToggleTouch: () => void;
  onPrimaryAction: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  phase,
  paused,
  fpsText,
  muted,
  compact,
  isMobile = false,
  isFullscreen,
  touchVisible,
  dialogueLocked = false,
  onOpenMenu,
  onToggleMute,
  onToggleFullscreen,
  onToggleTouch,
  onPrimaryAction,
}) => {
  const lang = useLanguage();
  const isEn = lang === 'en';

  const primaryLabel =
    phase === 'start'
      ? isEn
        ? 'Begin Journey'
        : 'آغاز سفر'
      : phase === 'intro'
        ? isEn
          ? 'Skip Intro'
          : 'رد مقدمه'
        : phase === 'over' || phase === 'win'
          ? isEn
            ? 'Fight Again'
            : 'نبرد دوباره'
          : paused
            ? isEn
              ? 'Resume'
              : 'ادامه'
            : isEn
              ? 'Pause'
              : 'توقف';

  const shortLabels = compact || isMobile;

  return (
    <header
      style={{
        borderColor: 'var(--biome-border, rgba(217, 164, 65, 0.25))',
        backgroundColor: 'var(--biome-panel-bg, rgba(18, 11, 34, 0.92))',
      }}
      className={`z-30 w-full shrink-0 border-b backdrop-blur-md transition-colors duration-500 ${
        compact || isMobile
          ? 'ps-[max(0.5rem,env(safe-area-inset-left))] pe-[max(0.5rem,env(safe-area-inset-right))]'
          : ''
      }`}
    >
      <div
        className={`mx-auto flex w-full items-center justify-between ${
          compact
            ? 'h-11 gap-1.5 px-1.5'
            : isMobile
              ? 'h-12 gap-1.5 px-2'
              : 'max-w-[1600px] gap-3.5 px-4 py-1.5 sm:px-6'
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-3">
          <span
            className={`min-w-0 truncate font-extrabold tracking-tight text-[#f6d98a] ${
              shortLabels ? 'text-[13px] sm:text-sm' : 'text-base sm:text-lg'
            }`}
          >
            {isEn ? 'Shadows of Persia' : 'سایه‌های پارس'}
          </span>

          <button
            type="button"
            disabled={dialogueLocked}
            onClick={onOpenMenu}
            title={isEn ? 'Open Menu [M]' : 'باز کردن منو [M]'}
            aria-label={isEn ? 'Menu' : 'منو'}
            className={`persian-art-btn flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg font-extrabold text-[#ffe28a] focus-visible:outline-2 focus-visible:outline-[#ffe28a] disabled:cursor-not-allowed disabled:opacity-40 ${
              shortLabels ? 'h-9 px-2.5 text-xs' : 'h-10 px-3.5 text-xs sm:text-sm'
            }`}
          >
            <Menu className="h-4 w-4 shrink-0 text-[#f6d98a]" />
            <span>{isEn ? 'Menu' : 'منو'}</span>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {fpsText && (
            <span
              dir="ltr"
              className="hidden shrink-0 whitespace-nowrap font-mono text-[11px] tabular-nums text-[#e7d7b4]/60 md:inline"
            >
              {fpsText}
            </span>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            title={
              muted
                ? isEn
                  ? 'Unmute audio'
                  : 'وصل کردن صدا'
                : isEn
                  ? 'Mute audio'
                  : 'بی‌صدا کردن بازی'
            }
            aria-label={
              muted
                ? isEn
                  ? 'Unmute audio'
                  : 'وصل کردن صدا'
                : isEn
                  ? 'Mute audio'
                  : 'بی‌صدا کردن بازی'
            }
            className={`flex shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-[#ffe28a] ${
              shortLabels ? 'h-9 w-9' : 'h-10 w-10'
            } ${
              muted
                ? 'border-[#ff7b89]/55 bg-[#2d1422] text-[#ff9ca8]'
                : 'persian-art-btn text-[#f6d98a]'
            }`}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleTouch}
            title={
              touchVisible
                ? isEn
                  ? 'Hide touch controls'
                  : 'مخفی کردن دکمه‌های لمسی'
                : isEn
                  ? 'Show touch controls'
                  : 'نمایش دکمه‌های لمسی'
            }
            aria-label={
              touchVisible
                ? isEn
                  ? 'Hide touch controls'
                  : 'مخفی کردن دکمه‌های لمسی'
                : isEn
                  ? 'Show touch controls'
                  : 'نمایش دکمه‌های لمسی'
            }
            className={`flex shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-[#7fe8ff] ${
              shortLabels ? 'h-9 w-9' : 'h-10 w-10'
            } ${
              touchVisible
                ? 'border-[#7fe8ff]/55 bg-[#1e2c4a] text-[#7fe8ff]'
                : 'persian-art-btn text-[#cbb894] hover:text-[#f6d98a]'
            }`}
          >
            <Gamepad2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-pressed={isFullscreen}
            title={
              isFullscreen
                ? isEn
                  ? 'Exit fullscreen'
                  : 'خروج از تمام‌صفحه'
                : isEn
                  ? 'Enter fullscreen'
                  : 'نمایش تمام‌صفحه'
            }
            aria-label={
              isFullscreen
                ? isEn
                  ? 'Exit fullscreen'
                  : 'خروج از تمام‌صفحه'
                : isEn
                  ? 'Enter fullscreen'
                  : 'نمایش تمام‌صفحه'
            }
            className={`flex shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border font-bold transition-colors focus-visible:outline-2 focus-visible:outline-[#7fe8ff] ${
              shortLabels ? 'h-9 min-w-[36px] px-2 text-xs' : 'h-10 px-3 text-xs sm:text-sm'
            } ${
              isFullscreen
                ? 'border-[#7fe8ff]/70 bg-[#16304d] text-[#a5f3ff] hover:bg-[#1f4168]'
                : 'persian-art-btn text-[#f6d98a]'
            }`}
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4 shrink-0" />
            ) : (
              <Maximize2 className="h-4 w-4 shrink-0" />
            )}
            <span className="hidden md:inline">
              {isFullscreen
                ? isEn
                  ? 'Exit Fullscreen'
                  : 'خروج تمام‌صفحه'
                : isEn
                  ? 'Fullscreen'
                  : 'تمام‌صفحه'}
            </span>
          </button>

          <button
            type="button"
            disabled={dialogueLocked}
            onClick={onPrimaryAction}
            className={`persian-art-btn-gold shrink-0 cursor-pointer whitespace-nowrap rounded-lg font-extrabold focus-visible:outline-2 focus-visible:outline-[#fff3c4] disabled:cursor-not-allowed disabled:opacity-45 ${
              shortLabels ? 'h-9 px-2.5 text-[11px] sm:text-xs' : 'h-10 px-4 text-xs sm:text-sm'
            }`}
          >
            {primaryLabel}
          </button>
        </div>
      </div>
    </header>
  );
};
