import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Compass, Lock, Sparkles, Volume2, X } from 'lucide-react';
import { soundEngine } from '../game/audio';
import {
  CHARACTERS,
  ENDINGS,
  evaluateChoiceAvailability,
  resolveEnding,
  simulateChoiceOutcome,
} from '../game/characters';
import { renderCharacterPortrait } from '../game/portrait';
import type {
  CharacterId,
  DialogueChoice,
  DialogueSession,
  DialogueState,
  FacialMood,
  QuestStatus,
  StoryAlignment,
  SubtitleState,
} from '../game/types';
import {
  buildLocalizedReactiveDialogueNode,
  formatNumber,
  getLocalizedCharacter,
  getLocalizedDialogueNode,
  getLocalizedEnding,
  getLocalizedSpeakerLabel,
  useLanguage,
} from '../i18n';

interface DialogueOverlayProps {
  session: DialogueSession | null;
  dialogueState?: DialogueState;
  trust: Record<CharacterId, number>;
  alignment?: StoryAlignment;
  storyFlags?: string[];
  questStatus?: Record<string, QuestStatus>;
  isSpeaking: boolean;
  subtitle?: SubtitleState;
  onChoose: (choice: DialogueChoice) => void;
  onClose: () => void;
  onBeginStepNarration?: (sequenceId: number) => void;
  onStepSettled?: (sequenceId: number) => void;
  onCompleteOutcome?: (sequenceId: number) => void;
}

type SyncPipelinePhase =
  | 'IDLE'
  | 'WAIT_LAYOUT'
  | 'AUDIO_PREPARING'
  | 'AUDIO_PLAYING'
  | 'ANIMATION_SETTLING'
  | 'SEQUENCE_DONE';

interface ActiveSyncContext {
  cancelled: boolean;
  token: number;
  layoutRaf: number;
  playRaf: number;
  settleRaf: number;
  doneRaf: number;
  startedAt: number;
  durationMs: number;
  latencyCompensationMs: number;
  acousticProgress: number;
  lastProgress: number;
}

const MOOD_LABELS_FA: Record<FacialMood, string> = {
  calm: 'آرام و استوار',
  determined: 'مصمم و جنگجو',
  joyful: 'خوشنود و امیدوار',
  worried: 'نگران',
  angry: 'خشمگین',
  mystic: 'رازآلود',
  wounded: 'رنج‌دیده',
};

const MOOD_LABELS_EN: Record<FacialMood, string> = {
  calm: 'Calm & Steadfast',
  determined: 'Determined',
  joyful: 'Hopeful & Pleased',
  worried: 'Troubled',
  angry: 'Furious',
  mystic: 'Mystic',
  wounded: 'Wounded',
};

const DEFAULT_ALIGNMENT: StoryAlignment = { honor: 0, wisdom: 0, fury: 0 };

export const DialogueOverlay: React.FC<DialogueOverlayProps> = ({
  session,
  dialogueState = 'IDLE',
  trust,
  alignment = DEFAULT_ALIGNMENT,
  storyFlags = [],
  questStatus = {},
  isSpeaking,
  subtitle,
  onChoose,
  onClose,
  onBeginStepNarration,
  onStepSettled,
  onCompleteOutcome,
}) => {
  const lang = useLanguage();
  const isEn = lang === 'en';
  const portraitRef = useRef<HTMLCanvasElement | null>(null);
  const [liveProgress, setLiveProgress] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [replayNonce, setReplayNonce] = useState(0);
  const [syncPhase, setSyncPhase] = useState<SyncPipelinePhase>('IDLE');

  const syncContextRef = useRef<ActiveSyncContext | null>(null);
  const onBeginStepNarrationRef = useRef(onBeginStepNarration);
  const onStepSettledRef = useRef(onStepSettled);
  const onCompleteOutcomeRef = useRef(onCompleteOutcome);

  onBeginStepNarrationRef.current = onBeginStepNarration;
  onStepSettledRef.current = onStepSettled;
  onCompleteOutcomeRef.current = onCompleteOutcome;

  const rawNode = session?.node;
  const node = useMemo(() => {
    if (!rawNode) return undefined;
    return (
      buildLocalizedReactiveDialogueNode(rawNode.id, storyFlags, trust, lang) ??
      getLocalizedDialogueNode(rawNode, lang)
    );
  }, [rawNode, storyFlags, trust, lang]);

  const isOutcomeOnly = Boolean(session?.outcomeOnly);
  const lastOutcome = session?.lastOutcome;
  const narrativeSteps =
    !isOutcomeOnly && node?.storySteps && node.storySteps.length > 0 && !lastOutcome
      ? node.storySteps
      : null;
  const totalSteps = narrativeSteps ? narrativeSteps.length : 1;
  const clampedStepIdx = narrativeSteps ? Math.min(stepIdx, narrativeSteps.length - 1) : 0;
  const currentStep = narrativeSteps ? narrativeSteps[clampedStepIdx] : null;
  const isFinalStep = isOutcomeOnly || !narrativeSteps || clampedStepIdx >= narrativeSteps.length - 1;

  const activeText = isOutcomeOnly ? lastOutcome || '' : currentStep?.text || node?.text || '';
  const activeSpeaker = isOutcomeOnly
    ? 'narrator'
    : currentStep?.speaker || node?.speaker || 'narrator';
  const activeMood = isOutcomeOnly
    ? node?.mood || 'joyful'
    : currentStep?.mood || node?.mood || 'calm';
  const portraitCharId: CharacterId =
    activeSpeaker !== 'narrator' && activeSpeaker in CHARACTERS
      ? (activeSpeaker as CharacterId)
      : node?.characterId || 'arsham';

  useEffect(() => {
    setStepIdx(0);
    setReplayNonce(0);
    setLiveProgress(0);
    setSyncPhase('IDLE');
  }, [session?.sequenceId]);

  // Keep dynamic audio metadata duration synced without restarting the sequence
  useEffect(() => {
    const ctx = syncContextRef.current;
    if (!ctx || ctx.cancelled) return;
    if (
      subtitle &&
      typeof subtitle.syncToken === 'number' &&
      subtitle.syncToken === ctx.token &&
      typeof subtitle.durationMs === 'number' &&
      subtitle.durationMs > 0
    ) {
      ctx.durationMs = Math.max(250, subtitle.durationMs);
    }
  }, [subtitle?.syncToken, subtitle?.durationMs]);

  const syncKey =
    session && node
      ? `${session.sequenceId}:${node.id}:${isOutcomeOnly ? 'outcome' : clampedStepIdx}:${replayNonce}`
      : null;

  // Sequential, delay-compensated synchronization pipeline:
  // 1. WAIT_LAYOUT (commit subtitle DOM word spans)
  // 2. AUDIO_PREPARING (engine -> NARRATING_STEP + dispatch synchronized audio)
  // 3. AUDIO_PLAYING (rAF clock compensated by audio outputLatency/baseLatency)
  // 4. ANIMATION_SETTLING (ease final progress smoothly to 1.0)
  // 5. SEQUENCE_DONE (paint final frame, then notify engine to settle / unlock)
  useEffect(() => {
    if (!session || !node || !syncKey) {
      setLiveProgress(0);
      setSyncPhase('IDLE');
      return;
    }

    const seqId = session.sequenceId;
    const outcomeMode = Boolean(session.outcomeOnly);
    const textToSpeak = activeText;
    const speakerToSpeak = activeSpeaker;

    const ctx: ActiveSyncContext = {
      cancelled: false,
      token: -1,
      layoutRaf: 0,
      playRaf: 0,
      settleRaf: 0,
      doneRaf: 0,
      startedAt: 0,
      durationMs: 1,
      latencyCompensationMs: 0,
      acousticProgress: 0,
      lastProgress: 0,
    };
    syncContextRef.current = ctx;
    setLiveProgress(0);
    setSyncPhase('WAIT_LAYOUT');

    const cleanupTimers = () => {
      cancelAnimationFrame(ctx.layoutRaf);
      cancelAnimationFrame(ctx.playRaf);
      cancelAnimationFrame(ctx.settleRaf);
      cancelAnimationFrame(ctx.doneRaf);
    };

    const runFinalSettle = () => {
      if (ctx.cancelled) return;
      cancelAnimationFrame(ctx.playRaf);
      setSyncPhase('ANIMATION_SETTLING');
      const startVal = ctx.lastProgress;
      const settleStart = performance.now();
      const settleDur = startVal >= 0.985 ? 36 : 140;

      const tickSettle = (now: number) => {
        if (ctx.cancelled) return;
        const ratio = Math.min(1, (now - settleStart) / settleDur);
        const eased = startVal + (1 - startVal) * (1 - (1 - ratio) * (1 - ratio));
        ctx.lastProgress = eased;
        setLiveProgress(eased);
        if (ratio < 1) {
          ctx.settleRaf = requestAnimationFrame(tickSettle);
        } else {
          ctx.lastProgress = 1;
          setLiveProgress(1);
          setSyncPhase('SEQUENCE_DONE');
          ctx.doneRaf = requestAnimationFrame(() => {
            if (ctx.cancelled) return;
            if (outcomeMode) {
              onCompleteOutcomeRef.current?.(seqId);
            } else {
              onStepSettledRef.current?.(seqId);
            }
          });
        }
      };

      ctx.settleRaf = requestAnimationFrame(tickSettle);
    };

    // Stage 1 -> Stage 2: wait 1 frame so subtitle wordSpans are guaranteed mounted in DOM
    ctx.layoutRaf = requestAnimationFrame(() => {
      if (ctx.cancelled) return;
      setSyncPhase('AUDIO_PREPARING');
      if (!outcomeMode) {
        onBeginStepNarrationRef.current?.(seqId);
      }

      if (!textToSpeak.trim()) {
        runFinalSettle();
        return;
      }

      ctx.token = soundEngine.saySynchronized(textToSpeak, speakerToSpeak, {
        onPrepared: (syncToken) => {
          if (ctx.cancelled) return;
          ctx.token = syncToken;
        },
        onAudioStart: ({ syncToken, startedAt, durationMs, latencyCompensationMs }) => {
          if (ctx.cancelled || ctx.token !== syncToken) return;
          ctx.startedAt = startedAt;
          ctx.durationMs = Math.max(250, durationMs);
          ctx.latencyCompensationMs = Math.max(0, latencyCompensationMs);
          ctx.acousticProgress = 0;
          ctx.lastProgress = 0;
          setSyncPhase('AUDIO_PLAYING');

          const tickPlayback = () => {
            if (ctx.cancelled || ctx.token !== syncToken) return;
            const compensatedElapsed = Math.max(
              0,
              performance.now() - ctx.startedAt - ctx.latencyCompensationMs
            );
            const timeRatio = Math.max(
              0,
              Math.min(1, compensatedElapsed / Math.max(1, ctx.durationMs))
            );
            const blended =
              ctx.acousticProgress > 0
                ? Math.max(0, Math.min(1, ctx.acousticProgress * 0.35 + timeRatio * 0.65))
                : timeRatio;
            const monotonic = Math.max(ctx.lastProgress, Math.min(0.995, blended));
            ctx.lastProgress = monotonic;
            setLiveProgress(monotonic);
            ctx.playRaf = requestAnimationFrame(tickPlayback);
          };

          ctx.playRaf = requestAnimationFrame(tickPlayback);
        },
        onProgress: ({ syncToken, progress }) => {
          if (ctx.cancelled || ctx.token !== syncToken) return;
          ctx.acousticProgress = Math.max(ctx.acousticProgress, Math.min(1, progress));
        },
        onComplete: (syncToken, completedNaturally) => {
          if (ctx.cancelled || ctx.token !== syncToken) return;
          cancelAnimationFrame(ctx.playRaf);
          if (!completedNaturally) return;
          runFinalSettle();
        },
      });
    });

    return () => {
      ctx.cancelled = true;
      cleanupTimers();
      if (ctx.token > 0) {
        soundEngine.cancelSynchronizedNarration(ctx.token);
      }
      if (syncContextRef.current === ctx) {
        syncContextRef.current = null;
      }
    };
  }, [syncKey, activeText, activeSpeaker]);

  const wordSpans = useMemo(() => {
    if (!activeText) return [];
    const words = activeText.trim().split(/\s+/);
    const totalChars = words.reduce((sum, w) => sum + w.length, 0) || 1;
    let acc = 0;
    return words.map((word) => {
      const startFrac = acc / totalChars;
      acc += word.length;
      const endFrac = acc / totalChars;
      return { word, startFrac, endFrac };
    });
  }, [activeText]);

  useEffect(() => {
    if (!session) return;
    let raf = 0;
    let tick = 0;
    const render = () => {
      tick++;
      if (portraitRef.current) {
        renderCharacterPortrait(
          portraitRef.current,
          portraitCharId,
          activeMood,
          tick,
          isSpeaking
        );
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [session, portraitCharId, activeMood, isSpeaking]);

  const projectedEnding = useMemo(() => {
    const endingId = resolveEnding(trust, questStatus, alignment, storyFlags);
    return getLocalizedEnding(ENDINGS[endingId], lang);
  }, [trust, questStatus, alignment, storyFlags, lang]);

  if (!session || !node) return null;

  const profile = getLocalizedCharacter(
    CHARACTERS[portraitCharId] || CHARACTERS[node.characterId] || CHARACTERS.arsham,
    lang
  );
  const speakerDisplayName = isOutcomeOnly
    ? getLocalizedSpeakerLabel('narrator', lang)
    : currentStep?.speakerName ||
      (activeSpeaker === 'narrator' ? getLocalizedSpeakerLabel('narrator', lang) : profile.name);
  const currentTrust = trust[node.characterId] ?? (CHARACTERS[node.characterId]?.initialTrust ?? 0);
  const categoryLabel =
    node.category === 'strategic'
      ? isEn
        ? 'Strategic Choice'
        : 'تصمیم استراتژیک'
      : isEn
        ? 'Moral Dilemma'
        : 'دوراهی اخلاقی';
  const moodLabel = isEn ? MOOD_LABELS_EN[activeMood] : MOOD_LABELS_FA[activeMood];
  const PrevChevron = isEn ? ChevronLeft : ChevronRight;
  const NextChevron = isEn ? ChevronRight : ChevronLeft;

  const isEngineTransitionLocked =
    dialogueState === 'OPENING' ||
    dialogueState === 'RESOLVING_CHOICE' ||
    dialogueState === 'FINISHING_SUBTITLE' ||
    dialogueState === 'UNLOCKING';
  const isPipelineOpening = syncPhase === 'WAIT_LAYOUT' || syncPhase === 'AUDIO_PREPARING';
  const isChoiceLocked = isOutcomeOnly || isEngineTransitionLocked || isPipelineOpening;
  const isNavLocked = isChoiceLocked;
  const isCloseLocked = isOutcomeOnly || isEngineTransitionLocked || Boolean(node.isCrossroad);
  const isReplayLocked =
    dialogueState === 'RESOLVING_CHOICE' || dialogueState === 'UNLOCKING' || isPipelineOpening;

  const isWordHighlightActive =
    wordSpans.length > 0 &&
    (syncPhase === 'AUDIO_PLAYING' ||
      syncPhase === 'ANIMATION_SETTLING' ||
      syncPhase === 'SEQUENCE_DONE' ||
      (subtitle?.text === activeText && Boolean(subtitle?.durationMs && subtitle?.startedAt)));

  const handleGoToStep = (nextIdx: number) => {
    if (!narrativeSteps || isNavLocked) return;
    const bounded = Math.max(0, Math.min(narrativeSteps.length - 1, nextIdx));
    if (bounded === clampedStepIdx) return;
    setStepIdx(bounded);
  };

  const handleChooseOption = (choice: DialogueChoice) => {
    if (isChoiceLocked) return;
    onChoose(choice);
  };

  const handleReplayAudio = () => {
    if (isReplayLocked) return;
    setReplayNonce((n) => n + 1);
  };

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-30 flex items-end justify-center bg-black/72 p-2.5 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={
        node.dilemmaTitle || (isEn ? `Dialogue with ${profile.name}` : `گفتگو با ${profile.name}`)
      }
    >
      <div
        style={{
          borderColor: 'var(--biome-border, rgba(217, 164, 65, 0.45))',
          background:
            'radial-gradient(ellipse 90% 55% at 50% 0%, var(--biome-glow, rgba(217, 164, 65, 0.16)) 0%, transparent 65%), var(--biome-panel-bg, rgba(20, 13, 37, 0.96))',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.72), 0 0 36px var(--biome-glow, rgba(217, 164, 65, 0.14))',
        }}
        className="persian-scroll-frame max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border text-[#f5e6c4]"
      >
        <div
          style={{ borderColor: 'var(--biome-border, rgba(217, 164, 65, 0.22))' }}
          className="flex items-start justify-between gap-3 border-b px-4 py-3.5 sm:px-5 sm:py-4"
        >
          <div className="flex items-center gap-3.5 sm:gap-4">
            <canvas
              ref={portraitRef}
              width={112}
              height={112}
              style={{ borderColor: 'var(--biome-border, rgba(217, 164, 65, 0.4))' }}
              className="h-16 w-16 shrink-0 rounded-xl border bg-[#0d0719] sm:h-24 sm:w-24"
            />
            <div className="min-w-0">
              {(node.isCrossroad || node.dilemmaTitle) && (
                <p
                  style={{ color: 'var(--biome-accent, #f6c453)' }}
                  className="flex items-center gap-1 text-[11px] font-bold tracking-wide"
                >
                  <Sparkles className="h-3 w-3 shrink-0" />
                  <span>
                    {node.isCrossroad
                      ? isEn
                        ? `Story Crossroad · ${categoryLabel}`
                        : `نقطهٔ عطف داستان · ${categoryLabel}`
                      : categoryLabel}
                  </span>
                </p>
              )}
              <h2 className="font-epic-display epic-gold-relief text-lg text-[#f6d98a] sm:text-2xl">
                {node.dilemmaTitle || speakerDisplayName}
              </h2>
              <p className="mt-0.5 text-xs text-[#cbb894]">
                {speakerDisplayName} ·{' '}
                {activeSpeaker === 'narrator'
                  ? isEn
                    ? 'Seven Trials Chronicle'
                    : 'روایت هفت‌خوان'
                  : profile.title}{' '}
                · {moodLabel} · {isEn ? 'Bond:' : 'پیوند:'}{' '}
                <span className="tabular-nums font-bold text-[#f6d98a]">
                  {formatNumber(currentTrust, lang)}
                </span>
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {!isOutcomeOnly && (
                  <button
                    type="button"
                    disabled={isReplayLocked}
                    onClick={handleReplayAudio}
                    className="persian-art-btn inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium text-[#f6d98a] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>{isEn ? 'Listen' : 'شنیدن صدا'}</span>
                  </button>
                )}

                {narrativeSteps && narrativeSteps.length > 1 && (
                  <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-black/25 px-2.5 py-1 text-[11px] text-[#e7d7b4]">
                    <span className="font-bold text-[#f6d98a]">
                      {isEn
                        ? `Step ${clampedStepIdx + 1} of ${totalSteps}`
                        : `گام ${formatNumber(clampedStepIdx + 1, lang)} از ${formatNumber(totalSteps, lang)}`}
                    </span>
                    <div className="flex items-center gap-1">
                      {narrativeSteps.map((_st, idx) => (
                        <button
                          key={`${node.id}-dot-${idx}`}
                          type="button"
                          disabled={isNavLocked}
                          aria-label={isEn ? `Step ${idx + 1}` : `گام ${formatNumber(idx + 1, lang)}`}
                          onClick={() => handleGoToStep(idx)}
                          style={
                            idx <= clampedStepIdx
                              ? { backgroundColor: 'var(--biome-accent, #f6c453)' }
                              : undefined
                          }
                          className={`h-1.5 rounded-sm transition-all disabled:cursor-not-allowed ${
                            idx === clampedStepIdx
                              ? 'w-5 opacity-100'
                              : idx < clampedStepIdx
                                ? 'w-3 opacity-70'
                                : 'w-2.5 bg-white/20 hover:bg-white/35'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {!isCloseLocked && (
            <button
              type="button"
              onClick={onClose}
              aria-label={isEn ? 'Close dialogue' : 'بستن گفتگو'}
              className="persian-art-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#cbb894] hover:text-[#f6d98a]"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <div className="space-y-3.5 px-4 py-3.5 sm:px-5 sm:py-4">
          {/* Live Trajectory Strip toward Endings */}
          <div
            style={{ borderColor: 'var(--biome-border, rgba(217, 164, 65, 0.2))' }}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-black/25 px-3 py-2 text-[11px]"
          >
            <div className="flex items-center gap-1.5">
              <Compass className="h-3.5 w-3.5 shrink-0" style={{ color: projectedEnding.color }} />
              <span className="text-[#cbb894]">
                {isEn ? 'Current Destiny Path:' : 'مسیر سرنوشت کنونی:'}
              </span>
              <span className="font-bold" style={{ color: projectedEnding.color }}>
                {projectedEnding.title}
              </span>
            </div>
            <div className="flex items-center gap-2.5 tabular-nums text-[#e7d7b4]">
              <span>
                {isEn ? 'Honor:' : 'شرافت:'}{' '}
                <strong className="text-[#f6d98a]">{formatNumber(alignment.honor, lang)}</strong>
              </span>
              <span>
                {isEn ? 'Wisdom:' : 'حکمت:'}{' '}
                <strong className="text-[#a29bfe]">{formatNumber(alignment.wisdom, lang)}</strong>
              </span>
              <span>
                {isEn ? 'Fury:' : 'خشم:'}{' '}
                <strong className="text-[#ff8b6a]">{formatNumber(alignment.fury, lang)}</strong>
              </span>
            </div>
          </div>

          {!isOutcomeOnly && node.contextNote && (
            <p className="text-fade-step font-epic-literary rounded-lg border border-[#7fe8ff]/25 bg-[#101c34]/80 px-3.5 py-2 text-xs leading-relaxed text-[#bae6fd] sm:text-[13px]">
              {node.contextNote}
            </p>
          )}

          {!isOutcomeOnly && lastOutcome && (
            <p className="text-fade-step font-epic-literary rounded-xl border border-[#d9a441]/30 bg-[#d9a441]/12 px-3.5 py-2 text-xs leading-relaxed text-[#ffe6a8] sm:text-[13px]">
              {lastOutcome}
            </p>
          )}

          {/* Animated Step-by-Step or Final Outcome Story Narration Card */}
          <div
            key={`${session.sequenceId}-${node.id}-step-${isOutcomeOnly ? 'outcome' : clampedStepIdx}`}
            style={{ borderColor: 'var(--biome-border, rgba(217, 164, 65, 0.2))' }}
            className="text-fade-step rounded-xl border bg-black/22 px-4 py-3.5"
          >
            {isOutcomeOnly ? (
              <p
                style={{ color: 'var(--biome-accent, #f6c453)' }}
                className="mb-1.5 text-[11px] font-bold tracking-wide"
              >
                ✦ {isEn ? 'Destiny Recorded' : 'پیمان سرنوشت ثبت شد'}
              </p>
            ) : (
              currentStep?.atmosphereTag && (
                <p
                  style={{ color: 'var(--biome-accent, #f6c453)' }}
                  className="mb-1.5 text-[11px] font-bold tracking-wide"
                >
                  ✦ {currentStep.atmosphereTag}
                </p>
              )
            )}

            <p
              dir={isEn ? 'ltr' : 'rtl'}
              className="font-epic-literary text-[15px] leading-8 text-[#fff3d6] sm:text-[16.5px]"
            >
              {isWordHighlightActive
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
                              : 'text-[#fff3d6]/60'
                        }`}
                      >
                        {w.word}
                        {idx < wordSpans.length - 1 ? ' ' : ''}
                      </span>
                    );
                  })
                : wordSpans.length > 0
                  ? wordSpans.map((w, idx) => (
                      <span key={idx} className="text-[#fff3d6]/65">
                        {w.word}
                        {idx < wordSpans.length - 1 ? ' ' : ''}
                      </span>
                    ))
                  : activeText}
            </p>

            {isOutcomeOnly && (
              <div className="mt-3 overflow-hidden rounded-full bg-white/10">
                <div
                  style={{
                    width: `${Math.round(Math.max(0, Math.min(1, liveProgress)) * 100)}%`,
                    backgroundColor: 'var(--biome-accent, #f6c453)',
                  }}
                  className="h-1 rounded-full transition-[width] duration-75"
                />
              </div>
            )}
          </div>

          {!isOutcomeOnly &&
            (!isFinalStep && narrativeSteps ? (
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#d9a441]/15 pt-3">
                <div className="flex items-center gap-2">
                  {clampedStepIdx > 0 && (
                    <button
                      type="button"
                      disabled={isNavLocked}
                      onClick={() => handleGoToStep(clampedStepIdx - 1)}
                      className="persian-art-btn inline-flex min-h-[42px] items-center gap-1 whitespace-nowrap rounded-xl px-3.5 text-xs font-bold text-[#e7d7b4] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <PrevChevron className="h-4 w-4" />
                      <span>{isEn ? 'Previous' : 'گام پیشین'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isNavLocked}
                    onClick={() => handleGoToStep(narrativeSteps.length - 1)}
                    className="persian-art-btn inline-flex min-h-[42px] items-center whitespace-nowrap rounded-xl px-3.5 text-xs font-bold text-[#cbb894] hover:text-[#f6d98a] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {isEn ? 'Skip to Choices' : 'پرش به انتخاب‌ها'}
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isNavLocked}
                  onClick={() => handleGoToStep(clampedStepIdx + 1)}
                  className="persian-art-btn-gold inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl px-5 text-sm font-extrabold disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span>
                    {clampedStepIdx === narrativeSteps.length - 2
                      ? isEn
                        ? 'View Fate Decision'
                        : 'مشاهدهٔ تصمیم سرنوشت'
                      : isEn
                        ? 'Continue'
                        : 'ادامهٔ روایت'}
                  </span>
                  <NextChevron className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div
                key={`${session.sequenceId}-${node.id}-choices`}
                className="text-fade-step space-y-2.5 border-t border-[#d9a441]/15 pt-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {narrativeSteps && narrativeSteps.length > 1 && (
                      <button
                        type="button"
                        disabled={isNavLocked}
                        onClick={() => handleGoToStep(clampedStepIdx - 1)}
                        className="persian-art-btn inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-bold text-[#cbb894] hover:text-[#f6d98a] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <PrevChevron className="h-3.5 w-3.5" />
                        <span>{isEn ? 'Re-read' : 'بازخوانی روایت'}</span>
                      </button>
                    )}
                    <p className="text-xs font-bold text-[#f6c453]">
                      {isEn ? 'Your Choice & Consequence:' : 'انتخاب تو و پیامد آن:'}
                    </p>
                  </div>
                  <span className="text-[11px] text-[#cbb894]/80">
                    {isEn
                      ? `Quick select with keys 1 to ${node.choices.length}`
                      : `انتخاب سریع با کلیدهای ۱ تا ${formatNumber(node.choices.length, lang)}`}
                  </span>
                </div>

                {node.choices.map((choice, idx) => {
                  const cType =
                    choice.category === 'strategic'
                      ? isEn
                        ? 'Strategic'
                        : 'استراتژیک'
                      : choice.category === 'moral'
                        ? isEn
                          ? 'Moral'
                          : 'اخلاقی'
                        : null;
                  const avail = evaluateChoiceAvailability(
                    choice,
                    storyFlags,
                    alignment,
                    trust,
                    lang
                  );
                  const sim = simulateChoiceOutcome(
                    choice,
                    trust,
                    questStatus,
                    alignment,
                    storyFlags
                  );
                  const projEnding = getLocalizedEnding(ENDINGS[sim.projectedEnding], lang);
                  const disabled = isChoiceLocked || !avail.available;
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => handleChooseOption(choice)}
                      className={`min-h-[48px] w-full rounded-xl p-3.5 text-start focus-visible:outline-2 focus-visible:outline-[#f6d98a] ${
                        avail.available
                          ? 'persian-art-btn disabled:cursor-not-allowed disabled:opacity-50'
                          : 'cursor-not-allowed border border-[#cbb894]/15 bg-[#120b1f]/75 opacity-60'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="mt-0.5 font-mono text-xs font-bold tabular-nums text-[#d9a441]">
                          {avail.available ? `${idx + 1}.` : <Lock className="h-3.5 w-3.5 text-[#cbb894]/70" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          {avail.available && avail.unlockedBySynergy && avail.unlockBadge && (
                            <div className="mb-1 inline-block rounded border border-[#7fe8ff]/40 bg-[#10263f]/80 px-2 py-0.5 text-[10.5px] font-bold text-[#9ceeff]">
                              ✦ {avail.unlockBadge}
                            </div>
                          )}
                          <p
                            className={`text-sm font-bold leading-6 ${
                              avail.available ? 'text-[#f6e8c8]' : 'text-[#cbb894]/80'
                            }`}
                          >
                            {choice.label}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-[#cbb894]">
                            {cType ? (
                              <span className="font-semibold text-[#f6c453]">[{cType}] </span>
                            ) : null}
                            {isEn ? 'Consequence:' : 'پیامد:'} {choice.consequenceHint}
                          </p>
                          {!avail.available && avail.missingReason ? (
                            <p className="mt-1.5 text-[11px] font-semibold text-[#ffb5be]">
                              {avail.missingReason}
                            </p>
                          ) : (
                            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/8 pt-1.5 text-[11px]">
                              <span className="font-semibold" style={{ color: projEnding.color }}>
                                {sim.endingChanged
                                  ? isEn
                                    ? `➜ Shifts Destiny To: ${projEnding.title}`
                                    : `➜ تغییر فرجام به: ${projEnding.title}`
                                  : isEn
                                    ? `◆ Aligns With: ${projEnding.title}`
                                    : `◆ هم‌راستا با: ${projEnding.title}`}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};
