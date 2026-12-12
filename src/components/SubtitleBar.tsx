import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX, SkipForward, AlertTriangle, RefreshCw } from 'lucide-react';
import type { CharacterId, FacialMood, NarrationMode, SubtitleState } from '../game/types';
import { renderCharacterPortrait } from '../game/portrait';
import { useLanguage } from '../i18n';

interface SubtitleBarProps {
  subtitle: SubtitleState;
  narrEnabled: boolean;
  narrMode: NarrationMode;
  compact?: boolean;
  onToggleNarr: () => void;
  onSkip: () => void;
  onSwitchNarrMode: (mode: NarrationMode) => void;
  onRetryAi: () => void;
}

const WAVE_BARS = [
  { dur: '0.68s', delay: '0s', idleScale: 0.28 },
  { dur: '0.84s', delay: '-0.22s', idleScale: 0.44 },
  { dur: '0.62s', delay: '-0.41s', idleScale: 0.56 },
  { dur: '0.88s', delay: '-0.14s', idleScale: 0.38 },
  { dur: '0.72s', delay: '-0.33s', idleScale: 0.24 },
];

export const SubtitleBar: React.FC<SubtitleBarProps> = ({
  subtitle,
  narrEnabled,
  narrMode,
  compact = false,
  onToggleNarr,
  onSkip,
  onSwitchNarrMode,
  onRetryAi,
}) => {
  const lang = useLanguage();
  const isEn = lang === 'en';
  const hasText = Boolean(subtitle.text);
  const isSpeaking = Boolean(subtitle.isSpeaking);
  const isLoading = Boolean(subtitle.isLoading && !isSpeaking);
  const [liveProgress, setLiveProgress] = useState(0);
  const avatarCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const portraitCharacterId: CharacterId = useMemo(() => {
    const sp = subtitle.speaker;
    if (
      sp === 'arsham' ||
      sp === 'mobed' ||
      sp === 'gordafarid' ||
      sp === 'mehrnaz' ||
      sp === 'qaren' ||
      sp === 'simorgh' ||
      sp === 'div' ||
      sp === 'haman' ||
      sp === 'aqrab' ||
      sp === 'bahman' ||
      sp === 'zahhak' ||
      sp === 'sepahbod' ||
      sp === 'ahriman'
    ) {
      return sp;
    }
    return 'arsham';
  }, [subtitle.speaker]);

  useEffect(() => {
    const canvas = avatarCanvasRef.current;
    if (!canvas || !hasText) return;
    const portraitMood: FacialMood = isSpeaking ? 'determined' : 'calm';
    let raf = 0;
    let tick = 0;
    const render = () => {
      tick += 1;
      renderCharacterPortrait(
        canvas,
        portraitCharacterId,
        portraitMood,
        tick,
        isSpeaking
      );
      if (isSpeaking) {
        raf = requestAnimationFrame(render);
      }
    };
    render();
    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, [hasText, portraitCharacterId, isSpeaking, subtitle.text]);

  useEffect(() => {
    if (!hasText || !subtitle.durationMs || !subtitle.startedAt) {
      setLiveProgress(0);
      return;
    }

    let raf = 0;
    const durationMs = subtitle.durationMs;
    const startedAt = subtitle.startedAt;
    const explicit = subtitle.progress ?? 0;

    const tick = () => {
      const timeRatio = Math.max(0, Math.min(1, (performance.now() - startedAt) / durationMs));
      const synced = explicit > 0 ? Math.max(timeRatio * 0.85, Math.min(1, explicit * 0.3 + timeRatio * 0.7)) : timeRatio;
      setLiveProgress(synced);
      if (synced < 1) {
        raf = requestAnimationFrame(tick);
      }
    };

    tick();
    return () => cancelAnimationFrame(raf);
  }, [hasText, subtitle.text, subtitle.durationMs, subtitle.startedAt, subtitle.progress]);

  const wordSpans = useMemo(() => {
    if (!subtitle.text) return [];
    const words = subtitle.text.trim().split(/\s+/);
    const totalChars = words.reduce((sum, w) => sum + w.length, 0) || 1;
    let acc = 0;
    return words.map((word) => {
      const startFrac = acc / totalChars;
      acc += word.length;
      const endFrac = acc / totalChars;
      return { word, startFrac, endFrac };
    });
  }, [subtitle.text]);

  if (compact && !hasText && !isLoading && !subtitle.errorMessage) {
    return null;
  }

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className={compact ? 'mx-auto w-full max-w-2xl px-1.5' : 'mx-auto mt-1.5 w-full max-w-4xl px-2'}
    >
      <div
        style={{
          borderColor: 'var(--biome-border, rgba(217, 164, 65, 0.25))',
          backgroundColor: 'var(--biome-panel-bg, rgba(18, 11, 34, 0.88))',
        }}
        className={`persian-scroll-frame relative flex items-center justify-between overflow-hidden rounded-xl border transition-colors duration-500 ${
          compact
            ? 'min-h-[36px] gap-2 px-3 py-1'
            : 'min-h-[48px] gap-4 px-4 py-2 backdrop-blur-md'
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          {hasText && !compact && (
            <canvas
              ref={avatarCanvasRef}
              width={64}
              height={64}
              aria-hidden="true"
              className="h-9 w-9 shrink-0 rounded-lg border border-[#e8b84b]/40 bg-[#140c24] shadow-[0_0_12px_rgba(169,76,240,0.28)]"
            />
          )}
          {/* Compact narration waveform */}
          <div
            aria-hidden="true"
            title={
              isSpeaking
                ? isEn
                  ? 'Playing voice narration'
                  : 'در حال پخش صدای روایت'
                : isLoading
                  ? isEn
                    ? 'Preparing narration audio'
                    : 'در حال آماده‌سازی صدا'
                  : isEn
                    ? 'Narration audio status'
                    : 'وضعیت صدای روایت'
            }
            className="flex h-4 shrink-0 items-center gap-[3px] px-0.5"
          >
            {WAVE_BARS.map((bar, idx) => (
              <span
                key={idx}
                style={
                  {
                    '--wave-dur': bar.dur,
                    '--wave-delay': bar.delay,
                    transform: !isSpeaking && !isLoading ? `scaleY(${bar.idleScale})` : undefined,
                  } as React.CSSProperties
                }
                className={`block h-3.5 w-[2.5px] origin-center rounded-full transition-opacity duration-200 ${
                  isSpeaking
                    ? 'narr-wave-speak bg-[#f6c453] shadow-[0_0_8px_rgba(246,196,83,0.45)]'
                    : isLoading
                      ? 'narr-wave-wait bg-[#f6c453]/75'
                      : narrEnabled
                        ? 'bg-[#d9a441]/30'
                        : 'bg-[#d9a441]/15'
                }`}
              />
            ))}
          </div>

          <div
            key={subtitle.text || subtitle.errorMessage || 'idle'}
            className="subtitle-crossfade flex min-w-0 flex-1 items-baseline gap-2"
          >
            {hasText ? (
              <>
                <span
                  style={{ color: 'var(--biome-accent, #f6c453)' }}
                  className="font-epic-display shrink-0 whitespace-nowrap text-xs sm:text-sm"
                >
                  {subtitle.speakerLabel}:
                </span>
                <p
                  dir={isEn ? 'ltr' : 'rtl'}
                  className={`font-epic-literary leading-relaxed text-[#f7ebd1] ${
                    compact ? 'line-clamp-2 text-xs' : 'text-[13px] sm:text-[15px]'
                  }`}
                >
                  {wordSpans.length > 0 && subtitle.durationMs
                    ? wordSpans.map((w, idx) => {
                        const isSpoken = liveProgress >= w.endFrac;
                        const isCurrent = !isSpoken && liveProgress >= w.startFrac;
                        return (
                          <span
                            key={idx}
                            className={`transition-colors duration-150 ${
                              isCurrent
                                ? 'text-[#ffd76a] drop-shadow-[0_0_6px_rgba(246,196,83,0.45)]'
                                : isSpoken
                                  ? 'text-[#fff7e2]'
                                  : 'text-[#f7ebd1]/55'
                            }`}
                          >
                            {w.word}
                            {idx < wordSpans.length - 1 ? ' ' : ''}
                          </span>
                        );
                      })
                    : subtitle.text}
                </p>
              </>
            ) : isLoading ? (
              <p className="text-xs text-[#f6d98a]/85">
                {isEn
                  ? `Preparing ${subtitle.speakerLabel || 'Narrator'} voice…`
                  : `در حال آماده‌سازی صدای ${subtitle.speakerLabel || 'راوی'}…`}
              </p>
            ) : (
              <p className="font-epic-literary truncate text-xs text-[#cbb894]/70 sm:text-sm">
                {isEn
                  ? 'The narrator walks beside you; advance across Persia and inspect steles to hear the epic chronicle.'
                  : 'راوی همراه شماست؛ با پیشروی در سرزمین‌های پارس و کشف کتیبه‌ها، داستان حماسی روایت می‌شود.'}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {hasText && isSpeaking && (
            <button
              type="button"
              onClick={onSkip}
              title={isEn ? 'Skip current narration' : 'رد کردن روایت فعلی'}
              aria-label={isEn ? 'Skip current narration' : 'رد کردن روایت فعلی'}
              className={`flex items-center justify-center rounded-lg border border-[#d9a441]/30 bg-[#23173e] text-[#f6d98a] transition-colors hover:bg-[#312154] ${
                compact ? 'h-7 w-7' : 'h-8 w-8'
              }`}
            >
              <SkipForward className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onToggleNarr}
            title={
              narrEnabled
                ? isEn
                  ? 'Mute narrator voice'
                  : 'خاموش کردن صدای راوی'
                : isEn
                  ? 'Enable narrator voice'
                  : 'روشن کردن صدای راوی'
            }
            aria-label={
              narrEnabled
                ? isEn
                  ? 'Mute narrator voice'
                  : 'خاموش کردن صدای راوی'
                : isEn
                  ? 'Enable narrator voice'
                  : 'روشن کردن صدای راوی'
            }
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#d9a441]/30 bg-[#23173e] text-xs font-medium text-[#f6d98a] transition-colors hover:bg-[#312154] ${
              compact ? 'h-7 px-2' : 'h-8 px-2.5'
            }`}
          >
            {narrEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 text-[#e7d7b4]/50" />}
            {!compact && (
              <span className="hidden sm:inline">
                {narrEnabled
                  ? isEn
                    ? 'Voice On'
                    : 'نریشن روشن'
                  : isEn
                    ? 'Voice Off'
                    : 'نریشن خاموش'}
              </span>
            )}
          </button>
        </div>

        {hasText && subtitle.durationMs && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[#d9a441]/10"
          >
            <div
              className={`${isEn ? 'ml-auto bg-gradient-to-r' : 'mr-auto bg-gradient-to-l'} h-full from-[#f6c453] to-[#ffe699]`}
              style={{ width: `${Math.round(liveProgress * 100)}%` }}
            />
          </div>
        )}
      </div>

      {subtitle.errorMessage && (
        <div className="mt-1.5 flex flex-col gap-2 rounded-xl border border-amber-400/35 bg-[#24162c]/95 px-3 py-2 text-xs text-amber-200 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <p className="leading-relaxed">{subtitle.errorMessage}</p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
            {narrMode !== 'offline' && (
              <button
                type="button"
                onClick={() => onSwitchNarrMode('offline')}
                className="rounded-lg border border-amber-300/35 bg-amber-400/15 px-2.5 py-1 text-[11px] font-semibold text-amber-100 transition-colors hover:bg-amber-400/25"
              >
                {isEn ? 'Offline Mode (No API needed)' : 'حالت آفلاین (بدون نیاز به API)'}
              </button>
            )}
            {narrMode !== 'subtitles' && (
              <button
                type="button"
                onClick={() => onSwitchNarrMode('subtitles')}
                className="rounded-lg border border-[#d9a441]/30 bg-[#23173e] px-2.5 py-1 text-[11px] font-medium text-[#f6d98a] transition-colors hover:bg-[#312154]"
              >
                {isEn ? 'Subtitles Only' : 'فقط زیرنویس'}
              </button>
            )}
            <button
              type="button"
              onClick={onRetryAi}
              className="flex items-center gap-1 rounded-lg border border-[#d9a441]/35 bg-[#2d1d4f] px-2.5 py-1 text-[11px] font-semibold text-[#ffe8a6] transition-colors hover:bg-[#3a2666]"
            >
              <RefreshCw className="h-3 w-3" />
              <span>{isEn ? 'Retry' : 'تلاش مجدد'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
