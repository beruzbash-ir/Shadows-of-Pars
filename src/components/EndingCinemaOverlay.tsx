import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { ENDINGS } from '../game/characters';
import { loadSavedCustomHero } from '../game/customHero';
import { GameRenderer } from '../game/renderer';
import { REGIONS } from '../game/story';
import type { EndingId, StoryChoiceRecord, SubtitleState, SwordStyleId } from '../game/types';
import {
  formatNumber,
  getLocalizedEnding,
  getLocalizedEndingVideoBeats,
  getLocalizedRegion,
  getLocalizedSpeakerLabel,
  useLanguage,
} from '../i18n';

interface EndingCinemaOverlayProps {
  endingId: EndingId;
  score: number;
  heroLevel: number;
  shards: number;
  relicsCount: number;
  choiceHistory?: StoryChoiceRecord[];
  weaponTier?: number;
  maceTier?: number;
  bowTier?: number;
  equippedSwordStyle?: SwordStyleId;
  isCompact: boolean;
  subtitle: SubtitleState;
  onOpenCompanions: () => void;
  onReplayCampaign: () => void;
}

const VIDEO_DURATION_SEC = 43.0;
const VW = 960;
const VH = 540;

function fmtSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export const EndingCinemaOverlay: React.FC<EndingCinemaOverlayProps> = ({
  endingId,
  score,
  heroLevel,
  shards,
  relicsCount,
  choiceHistory = [],
  weaponTier = 0,
  maceTier = 0,
  bowTier = 0,
  equippedSwordStyle = 'iron',
  isCompact,
  subtitle,
  onOpenCompanions,
  onReplayCampaign,
}) => {
  const lang = useLanguage();
  const isEn = lang === 'en';
  const langRef = useRef(lang);
  langRef.current = lang;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<{ canvas: HTMLCanvasElement; renderer: GameRenderer } | null>(null);
  const gearRef = useRef({
    weaponTier,
    maceTier,
    bowTier,
    equippedSwordStyle,
    customHero: loadSavedCustomHero(),
  });
  gearRef.current = {
    weaponTier,
    maceTier,
    bowTier,
    equippedSwordStyle,
    customHero: loadSavedCustomHero(),
  };

  const [timeSec, setTimeSec] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [finished, setFinished] = useState(false);
  const [muted, setMuted] = useState(false);

  const timeRef = useRef(0);
  const playingRef = useRef(true);
  const mutedRef = useRef(false);
  const triggeredBeatsRef = useRef<Set<string>>(new Set());
  const triggeredRiftRef = useRef(false);

  const beats = useMemo(() => getLocalizedEndingVideoBeats(endingId, lang), [endingId, lang]);
  const ending = useMemo(() => getLocalizedEnding(ENDINGS[endingId], lang), [endingId, lang]);

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const restartVideo = () => {
    soundEngine.initAudio();
    soundEngine.resetNarration();
    soundEngine.musicMode('ending');
    triggeredBeatsRef.current.clear();
    triggeredRiftRef.current = false;
    timeRef.current = 0;
    setTimeSec(0);
    setFinished(false);
    setPlaying(true);
  };

  const seekTo = (nextSec: number) => {
    const clamped = Math.max(0, Math.min(VIDEO_DURATION_SEC, nextSec));
    soundEngine.resetNarration();
    triggeredBeatsRef.current.clear();
    triggeredRiftRef.current = clamped > 25.5;
    for (const b of beats) {
      if (clamped > b.end - 0.5) triggeredBeatsRef.current.add(b.id);
    }
    timeRef.current = clamped;
    setTimeSec(clamped);
    if (clamped < VIDEO_DURATION_SEC - 0.1) {
      setFinished(false);
    }
  };

  const skipToSummary = () => {
    soundEngine.resetNarration();
    setPlaying(false);
    setFinished(true);
    timeRef.current = VIDEO_DURATION_SEC;
    setTimeSec(VIDEO_DURATION_SEC);
  };

  useEffect(() => {
    soundEngine.initAudio();
    soundEngine.musicMode('ending');
    if (beats[0]) {
      soundEngine.prefetch(beats[0].text, beats[0].speaker);
    }
    return () => {
      soundEngine.resetNarration();
    };
  }, [beats]);

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let frameCount = 0;

    const renderFrame = (now: number) => {
      const dt = Math.min(0.06, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;
      frameCount++;

      if (playingRef.current) {
        const curT = timeRef.current;
        const sync = soundEngine.getPlaybackSyncState();
        const curBeat = beats.find((b) => curT >= b.start && curT <= b.end);
        const holdForVoice =
          Boolean(
            !mutedRef.current &&
              curBeat &&
              sync.text === curBeat.text &&
              (sync.isSpeaking || sync.isLoading) &&
              curT >= curBeat.end - 0.14
          );

        const nextT = holdForVoice
          ? curT
          : Math.min(VIDEO_DURATION_SEC, curT + dt);
        timeRef.current = nextT;
        if (frameCount % 3 === 0 || nextT >= VIDEO_DURATION_SEC) {
          setTimeSec(nextT);
        }
        if (nextT >= VIDEO_DURATION_SEC) {
          playingRef.current = false;
          setPlaying(false);
          setFinished(true);
        }

        // Synchronized narration & SFX triggers
        const t = nextT;
        for (let i = 0; i < beats.length; i++) {
          const b = beats[i];
          if (t >= b.start && t <= b.end && !triggeredBeatsRef.current.has(b.id)) {
            triggeredBeatsRef.current.add(b.id);
            if (!mutedRef.current) {
              if (b.sfxCue) soundEngine.sfx(b.sfxCue);
              soundEngine.say(b.text, b.speaker, true, {
                targetDurationMs: Math.round((b.end - b.start) * 1000),
                interrupt: true,
              });
              if (beats[i + 1]) {
                soundEngine.prefetch(beats[i + 1].text, beats[i + 1].speaker);
              }
            }
          }
        }
        if (t >= 25.4 && !triggeredRiftRef.current) {
          triggeredRiftRef.current = true;
          if (!mutedRef.current) soundEngine.sfx('ending_rift_open');
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        if (!rendererRef.current || rendererRef.current.canvas !== canvas) {
          rendererRef.current = { canvas, renderer: new GameRenderer(canvas) };
        }
        rendererRef.current.renderer.renderEndingCinemaScene(
          timeRef.current,
          frameCount,
          endingId,
          ending.color,
          gearRef.current,
          langRef.current
        );
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => {
      cancelAnimationFrame(rafId);
      if (rendererRef.current) {
        rendererRef.current.renderer.destroy();
        rendererRef.current = null;
      }
    };
  }, [beats, ending.color, endingId]);

  const activeBeat = beats.find((b) => timeSec >= b.start && timeSec <= b.end) || null;
  const currentSceneTitle = activeBeat
    ? activeBeat.sceneTitle
    : timeSec < 7.5
      ? isEn
        ? 'Collapse of the Eclipse at Ecbatana'
        : 'فروپاشی کسوف در هگمتانه'
      : timeSec < 15.5
        ? isEn
          ? 'Fate of the Seven Citadels'
          : 'سرنوشت هفت‌حصار'
        : timeSec < 23.0
          ? isEn
            ? 'Dawn Over the Persian Realm'
            : 'سپیده‌دم ایران‌زمین'
          : timeSec < 32.0
            ? isEn
              ? 'Tremor of Mount Qaf & the Ancient Rift'
              : 'لرزهٔ قاف و شکاف کهن'
            : isEn
              ? 'The True War Has Only Begun'
              : 'بازی تازه شروع شده است';

  const displaySubtitle =
    !muted && subtitle.isSpeaking && subtitle.text
      ? subtitle.text
      : activeBeat?.text || '';
  const displaySpeaker =
    !muted && subtitle.isSpeaking && subtitle.speaker
      ? getLocalizedSpeakerLabel(subtitle.speaker, lang)
      : activeBeat
        ? getLocalizedSpeakerLabel(activeBeat.speaker, lang)
        : '';

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#06020f]/96 p-2 sm:p-5"
    >
      <div className="persian-scroll-frame flex w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-[#d9a441]/30 bg-[#0b0518]">
        {/* Clean Cinema Top Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#d9a441]/15 px-4 py-2.5 text-xs sm:text-sm">
          <div className="flex items-center gap-2 text-[#cbb894]">
            <span className="font-epic-display text-sm text-[#f6d98a] sm:text-base">
              {isEn ? 'Shadows of Persia Finale' : 'فیلم پایانی سایه‌های پارس'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-epic-literary truncate text-[#e7d7b4]">{currentSceneTitle}</span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const nextMuted = !muted;
                setMuted(nextMuted);
                if (nextMuted) soundEngine.resetNarration();
              }}
              className="persian-art-btn flex h-9 w-9 items-center justify-center rounded-lg text-[#f6d98a]"
              title={muted ? (isEn ? 'Unmute' : 'وصل صدا') : isEn ? 'Mute' : 'بی‌صدا'}
              aria-label={muted ? (isEn ? 'Unmute' : 'وصل صدا') : isEn ? 'Mute' : 'بی‌صدا'}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            {!finished && (
              <button
                type="button"
                onClick={skipToSummary}
                className="persian-art-btn flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-semibold text-[#f6d98a]"
              >
                <SkipForward className="h-3.5 w-3.5" />
                <span>{isEn ? 'Skip Video' : 'رد کردن ویدیو'}</span>
              </button>
            )}
          </div>
        </div>

        {/* 16:9 Cinema Stage */}
        <div className="relative aspect-video w-full bg-black">
          <canvas
            ref={canvasRef}
            width={VW}
            height={VH}
            className="h-full w-full object-contain"
          />

          {/* Synchronized Cinema Subtitles Overlay */}
          {!finished && displaySubtitle && (
            <div
              key={displaySubtitle}
              className="subtitle-crossfade pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-4 pb-3 pt-10 text-center sm:pb-5"
            >
              {displaySpeaker && (
                <div className="font-epic-display mb-1 text-xs text-[#f6c453] sm:text-sm">
                  {displaySpeaker}
                </div>
              )}
              <p
                className="font-epic-literary mx-auto max-w-3xl text-balance leading-relaxed text-[#fff4d4] drop-shadow"
                style={{ fontSize: isCompact ? '14px' : '19px' }}
              >
                {displaySubtitle}
              </p>
            </div>
          )}

          {/* Post-Video Heroic Summary Card */}
          {finished && (
            <div className="absolute inset-0 flex flex-col items-center justify-center overflow-y-auto bg-[#090314]/92 p-4 text-center backdrop-blur-sm sm:p-7">
              <p className="text-xs font-semibold text-[#d9a441] sm:text-sm">
                {isEn
                  ? 'Chapter II Awaits · The Story Continues'
                  : 'آغازِ فصل دوم در راه است · بازی هنوز تمام نشده'}
              </p>
              <div className="persian-hairline-divider my-2 w-48" aria-hidden="true" />
              <h2
                className="font-epic-display epic-gold-relief text-balance text-2xl sm:text-4xl"
                style={{ color: ending.color }}
              >
                {ending.title}
              </h2>
              <p className="font-epic-literary mt-1.5 text-sm font-bold text-[#fff3c4] sm:text-base">
                {ending.subtitle}
              </p>
              <p className="font-epic-literary mt-2 max-w-2xl text-xs leading-relaxed text-[#d9c9aa] sm:text-[15px]">
                {ending.epilogue}
              </p>

              {/* Clean Unboxed Stats Strip */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-y border-[#d9a441]/20 px-4 py-2 text-xs text-[#cbb894] sm:text-sm">
                <span>
                  {isEn ? 'Final Score: ' : 'امتیاز نهایی: '}
                  <strong className="tabular-nums text-[#ffd57e]">
                    {formatNumber(score, lang)}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {isEn ? 'Hero Level: ' : 'سطح پهلوان: '}
                  <strong className="tabular-nums text-[#7fe8a8]">
                    {formatNumber(heroLevel, lang)}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {isEn ? 'Kiani Shards: ' : 'گوهر کیانی: '}
                  <strong className="tabular-nums text-[#7fe8ff]">
                    {formatNumber(shards, lang)}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {isEn ? 'Ancient Relics: ' : 'آثار باستانی: '}
                  <strong className="tabular-nums text-[#f6d98a]">
                    {formatNumber(relicsCount, lang)} / {formatNumber(7, lang)}
                  </strong>
                </span>
              </div>

              {choiceHistory.length > 0 && (
                <div className="mt-3 w-full max-w-2xl rounded-xl border border-[#d9a441]/20 bg-[#120922]/85 px-4 py-2.5 text-start">
                  <p className="text-[11px] font-bold text-[#f6c453]">
                    {isEn
                      ? `Echoes of Your Defining Choices (${formatNumber(choiceHistory.length, lang)}):`
                      : `پیامد تصمیم‌های سرنوشت‌ساز شما (${formatNumber(choiceHistory.length, lang)}):`}
                  </p>
                  <div className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
                    {choiceHistory.slice(-4).map((rec) => {
                      const rawRegion = REGIONS[rec.levelIndex];
                      const regionName = rawRegion
                        ? getLocalizedRegion(rawRegion, lang).name
                        : isEn
                          ? `Trial ${rec.levelIndex + 1}`
                          : `خوان ${formatNumber(rec.levelIndex + 1, lang)}`;
                      const steeredEnding =
                        rec.resultingEndingId && ENDINGS[rec.resultingEndingId]
                          ? getLocalizedEnding(ENDINGS[rec.resultingEndingId], lang)
                          : null;
                      return (
                        <div
                          key={rec.eventId}
                          className="rounded-lg border border-[#d9a441]/15 bg-[#1a0e30]/85 px-2.5 py-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-bold text-[#f6d98a]">
                            <span>
                              {regionName} ·{' '}
                              {rec.category === 'strategic'
                                ? isEn
                                  ? 'Strategic'
                                  : 'استراتژیک'
                                : isEn
                                  ? 'Moral'
                                  : 'اخلاقی'}
                            </span>
                            {steeredEnding && (
                              <span className="text-[10px]" style={{ color: steeredEnding.color }}>
                                ◆ {steeredEnding.title}
                              </span>
                            )}
                          </div>
                          <p className="font-epic-literary mt-0.5 line-clamp-2 text-[11px] leading-5 text-[#e7d7b4]/90">
                            {rec.consequenceSummary}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={restartVideo}
                  className="persian-art-btn flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg px-4 text-xs font-bold text-[#c7f5ff] sm:text-sm"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{isEn ? 'Replay Finale Video' : 'تماشای دوبارهٔ ویدیو'}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenCompanions}
                  className="persian-art-btn h-10 whitespace-nowrap rounded-lg px-4 text-xs font-bold text-[#f6d98a] sm:text-sm"
                >
                  {isEn ? 'Review Ending & Choices' : 'بررسی پایان و کارنامه انتخاب‌ها'}
                </button>
                <button
                  type="button"
                  onClick={onReplayCampaign}
                  className="persian-art-btn-gold h-10 whitespace-nowrap rounded-lg px-5 text-xs font-extrabold sm:text-sm"
                >
                  {isEn ? 'Fight Again' : 'نبرد دوباره'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Video Scrubber & Playback Bar */}
        <div className="flex items-center gap-3 border-t border-[#d9a441]/15 bg-[#0e071e] px-4 py-2.5">
          <button
            type="button"
            onClick={() => {
              if (finished) {
                restartVideo();
              } else {
                const next = !playing;
                setPlaying(next);
                if (!next) soundEngine.resetNarration();
              }
            }}
            className="persian-art-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#f6d98a]"
            aria-label={
              playing ? (isEn ? 'Pause video' : 'توقف ویدیو') : isEn ? 'Play video' : 'پخش ویدیو'
            }
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={restartVideo}
            className="persian-art-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#cbb894] hover:text-[#f6d98a]"
            aria-label={isEn ? 'Restart from beginning' : 'پخش از ابتدا'}
            title={isEn ? 'Restart from beginning' : 'پخش از ابتدا'}
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          {/* Interactive Timeline Bar */}
          <div className="relative flex flex-1 items-center" dir="ltr">
            <input
              type="range"
              min={0}
              max={VIDEO_DURATION_SEC}
              step={0.1}
              value={timeSec}
              onChange={(e) => seekTo(Number(e.target.value))}
              aria-label={isEn ? 'Video timeline' : 'خط زمانی ویدیو'}
              className="h-2 w-full cursor-pointer accent-[#f6c453]"
            />
          </div>

          <span className="shrink-0 font-mono text-xs tabular-nums text-[#cbb894]">
            {fmtSec(timeSec)} / {fmtSec(VIDEO_DURATION_SEC)}
          </span>
        </div>
      </div>
    </div>
  );
};
