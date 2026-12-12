import React, { useEffect, useState } from 'react';
import {
  Award,
  BookMarked,
  BookOpen,
  Check,
  Compass,
  Gem,
  GitBranch,
  Landmark,
  Lock,
  MapPin,
  ScrollText,
  Sparkles,
  Timer,
  Volume2,
  X,
} from 'lucide-react';
import { getAncientRelicForLevel, getShardBiomeMotif } from '../game/ancientRelics';
import { soundEngine } from '../game/audio';
import {
  CHARACTERS,
  ENDINGS,
  NPC_PLACEMENTS,
  SHADOW_PACT_FLAGS,
  SIDE_QUESTS,
  resolveEnding,
} from '../game/characters';
import { getKhanEncyclopediaEntry } from '../game/encyclopedia';
import { SEVEN_TRIAL_PUZZLES } from '../game/puzzles';
import { REGIONS, STONES_OF_LORE } from '../game/story';
import type { GamePhase, MetaProgress } from '../game/types';
import { ANCIENT_SHARDS } from '../game/weapons';
import {
  formatNumber,
  getLocalizedCharacter,
  getLocalizedEncyclopediaEntry,
  getLocalizedEnding,
  getLocalizedPuzzle,
  getLocalizedRegion,
  getLocalizedRelic,
  getLocalizedShardMotif,
  getLocalizedShardName,
  getLocalizedStele,
  useLanguage,
} from '../i18n';
import { AncientRelicIcon, AncientShardIcon } from './RelicArtwork';

interface DestinyScrollModalProps {
  open: boolean;
  currentLevel: number;
  progressPct: number;
  phase: GamePhase;
  meta: MetaProgress;
  onTravel: (levelIndex: number) => void;
  onStartTimeAttack: (levelIndex: number) => void;
  onClose: () => void;
}

interface DestinyScrollCompactStripProps {
  currentLevel: number;
  progressPct: number;
  phase: GamePhase;
  meta: MetaProgress;
  onOpenScroll: () => void;
}

interface MapNodeCoord {
  x: number;
  y: number;
  labelPos: 'top' | 'bottom';
  landmark: 'persepolis' | 'hyrcania' | 'lut' | 'alborz' | 'damavand' | 'alamut' | 'ecbatana';
}

const PERSIAN_DIGITS = ['۱', '۲', '۳', '۴', '۵', '۶', '۷'] as const;

// Coordinates laid out west-to-east across the ancient map (LTR SVG space for clean geometry)
const MAP_NODES: MapNodeCoord[] = [
  { x: 96, y: 248, labelPos: 'bottom', landmark: 'persepolis' },
  { x: 232, y: 152, labelPos: 'top', landmark: 'hyrcania' },
  { x: 374, y: 256, labelPos: 'bottom', landmark: 'lut' },
  { x: 506, y: 126, labelPos: 'top', landmark: 'alborz' },
  { x: 642, y: 228, labelPos: 'bottom', landmark: 'damavand' },
  { x: 766, y: 136, labelPos: 'top', landmark: 'alamut' },
  { x: 874, y: 214, labelPos: 'bottom', landmark: 'ecbatana' },
];

const SEGMENT_PATHS: string[] = [
  'M 96 248 C 148 242, 178 164, 232 152',
  'M 232 152 C 288 140, 318 258, 374 256',
  'M 374 256 C 430 254, 452 134, 506 126',
  'M 506 126 C 562 118, 586 228, 642 228',
  'M 642 228 C 696 228, 714 142, 766 136',
  'M 766 136 C 814 130, 834 208, 874 214',
];

function computeKhanCompletion(
  idx: number,
  meta: MetaProgress,
  currentLevel: number,
  phase: GamePhase,
  progressPct: number
) {
  const unlocked = idx <= meta.maxLV;
  const completed =
    (meta.completedLevels ?? []).includes(idx) ||
    idx < meta.maxLV ||
    (idx === REGIONS.length - 1 && Boolean(meta.achievedEnding));
  const isCurrent = idx === currentLevel && phase === 'play';
  const liveProgress = completed ? 100 : isCurrent ? Math.max(0, Math.min(99, progressPct)) : 0;
  return { unlocked, completed, isCurrent, liveProgress };
}

function computeCampaignPercent(
  meta: MetaProgress,
  currentLevel: number,
  phase: GamePhase,
  progressPct: number
): number {
  let total = 0;
  for (let i = 0; i < REGIONS.length; i++) {
    const { completed, isCurrent } = computeKhanCompletion(i, meta, currentLevel, phase, progressPct);
    if (completed) {
      total += 1;
    } else if (isCurrent) {
      total += Math.max(0.05, Math.min(0.95, progressPct / 100));
    }
  }
  return Math.round((total / REGIONS.length) * 100);
}

const LandmarkGlyph: React.FC<{ kind: MapNodeCoord['landmark']; x: number; y: number; active: boolean }> = ({
  kind,
  x,
  y,
  active,
}) => {
  const stroke = active ? 'rgba(246, 217, 138, 0.52)' : 'rgba(203, 184, 148, 0.24)';
  const fill = active ? 'rgba(217, 164, 65, 0.14)' : 'rgba(255, 255, 255, 0.04)';

  switch (kind) {
    case 'persepolis':
      return (
        <g transform={`translate(${x - 28}, ${y - 68})`} stroke={stroke} fill={fill} strokeWidth="1.3">
          <rect x="4" y="28" width="48" height="5" rx="1" />
          <line x1="12" y1="10" x2="12" y2="28" />
          <line x1="28" y1="8" x2="28" y2="28" />
          <line x1="44" y1="10" x2="44" y2="28" />
          <path d="M8 10 L16 10 M24 8 L32 8 M40 10 L48 10" />
        </g>
      );
    case 'hyrcania':
      return (
        <g transform={`translate(${x - 26}, ${y - 64})`} stroke={stroke} fill={fill} strokeWidth="1.3">
          <path d="M12 28 L18 10 L24 28 Z" />
          <path d="M24 28 L31 6 L38 28 Z" />
          <path d="M36 28 L42 13 L48 28 Z" />
        </g>
      );
    case 'lut':
      return (
        <g transform={`translate(${x - 30}, ${y - 60})`} stroke={stroke} fill={fill} strokeWidth="1.3">
          <path d="M4 28 Q 18 12, 32 24 T 56 26" />
          <circle cx="40" cy="10" r="5" />
        </g>
      );
    case 'alborz':
      return (
        <g transform={`translate(${x - 32}, ${y - 64})`} stroke={stroke} fill={fill} strokeWidth="1.3">
          <path d="M4 28 L20 9 L32 21 L44 6 L60 28 Z" />
          <path d="M16 14 L20 16 L24 14 M39 12 L44 14 L49 12" fill="none" />
        </g>
      );
    case 'damavand':
      return (
        <g transform={`translate(${x - 30}, ${y - 66})`} stroke={stroke} fill={fill} strokeWidth="1.3">
          <path d="M6 28 L24 8 L36 8 L54 28 Z" />
          <path d="M27 8 L30 2 L33 8" fill="none" />
          <path d="M22 15 Q 30 12, 38 15" fill="none" />
        </g>
      );
    case 'alamut':
      return (
        <g transform={`translate(${x - 28}, ${y - 64})`} stroke={stroke} fill={fill} strokeWidth="1.3">
          <path d="M8 28 L8 12 L14 12 L14 16 L20 16 L20 10 L36 10 L36 16 L42 16 L42 12 L48 12 L48 28 Z" />
          <rect x="24" y="19" width="8" height="9" />
        </g>
      );
    case 'ecbatana':
    default:
      return (
        <g transform={`translate(${x - 32}, ${y - 68})`} stroke={stroke} fill={fill} strokeWidth="1.3">
          <path d="M6 28 L12 18 L48 18 L54 28 Z" />
          <path d="M16 18 L20 10 L40 10 L44 18 Z" />
          <path d="M18 8 Q 30 0, 42 8" fill="none" />
          <circle cx="30" cy="6" r="2.2" />
        </g>
      );
  }
};

export const DestinyScrollCompactStrip: React.FC<DestinyScrollCompactStripProps> = ({
  currentLevel,
  progressPct,
  phase,
  meta,
  onOpenScroll,
}) => {
  const lang = useLanguage();
  const isEn = lang === 'en';
  const region = getLocalizedRegion(REGIONS[currentLevel] ?? REGIONS[0], lang);
  const overallPct = computeCampaignPercent(meta, currentLevel, phase, progressPct);
  const completedCount = REGIONS.filter(
    (_, idx) => computeKhanCompletion(idx, meta, currentLevel, phase, progressPct).completed
  ).length;

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="mt-1.5 flex w-full max-w-[1200px] shrink-0 items-center justify-between gap-3 rounded-lg border border-[#d9a441]/25 bg-[#150d24]/90 px-3 py-1.5 text-xs"
    >
      <div className="flex min-w-0 items-center gap-2 text-[#f6d98a]">
        <ScrollText className="h-4 w-4 shrink-0 text-[#d9a441]" />
        <span className="whitespace-nowrap font-extrabold">
          {isEn ? 'Scroll of Destiny' : 'طومار سرنوشت'}
        </span>
        <span className="hidden text-[#cbb894] sm:inline" aria-hidden="true">
          ·
        </span>
        <span className="hidden truncate text-[#e7d7b4] sm:inline">
          {isEn
            ? `Trial ${currentLevel + 1}: ${region.name}`
            : `خوان ${PERSIAN_DIGITS[currentLevel] ?? currentLevel + 1}: ${region.name}`}
        </span>
        <span className="hidden truncate text-[11px] text-[#cbb894]/85 lg:inline">
          ({region.atmosphereMood})
        </span>
      </div>

      {/* Interactive 7-Khan mini trail */}
      <button
        type="button"
        onClick={onOpenScroll}
        aria-label={isEn ? 'Open Ancient Map Scroll' : 'گشودن نقشه باستانی طومار سرنوشت'}
        className="group flex max-w-[420px] flex-1 items-center justify-center gap-1 rounded px-2 py-1 transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-[#f6d98a]"
      >
        {REGIONS.map((rawReg, idx) => {
          const reg = getLocalizedRegion(rawReg, lang);
          const { unlocked, completed, isCurrent } = computeKhanCompletion(
            idx,
            meta,
            currentLevel,
            phase,
            progressPct
          );
          const statusSuffix = completed
            ? isEn
              ? ' (Cleared)'
              : ' (فتح‌شده)'
            : isCurrent
              ? isEn
                ? ' (Active)'
                : ' (در جریان)'
              : unlocked
                ? isEn
                  ? ' (Unlocked)'
                  : ' (گشوده)'
                : isEn
                  ? ' (Locked)'
                  : ' (قفل)';
          return (
            <React.Fragment key={reg.id}>
              <span
                title={`${reg.name}${statusSuffix}`}
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold tabular-nums transition-transform group-hover:scale-105 ${
                  completed
                    ? 'border border-[#f6d98a] bg-[#d9a441] text-[#170e28]'
                    : isCurrent
                      ? 'border border-[#7fe8ff] bg-[#15344d] text-[#9ceeff] shadow-[0_0_8px_rgba(127,232,255,0.45)]'
                      : unlocked
                        ? 'border border-[#d9a441]/55 bg-[#24183d] text-[#f6d98a]'
                        : 'border border-[#d9a441]/20 bg-[#120b20] text-[#7e6f8c]'
                }`}
              >
                {completed ? '✓' : isEn ? String(idx + 1) : PERSIAN_DIGITS[idx]}
              </span>
              {idx < REGIONS.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`h-0.5 min-w-[10px] flex-1 rounded-full ${
                    completed ? 'bg-[#d9a441]' : 'bg-[#d9a441]/20'
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </button>

      <div className="flex shrink-0 items-center gap-3">
        <span className="hidden tabular-nums text-[11px] font-semibold text-[#cbb894] md:inline">
          {isEn ? 'Cleared' : 'فتح'}{' '}
          <strong className="text-[#f6d98a]">
            {formatNumber(completedCount, lang)}/{formatNumber(7, lang)}
          </strong>{' '}
          · <strong className="text-[#7fe8ff]">{formatNumber(overallPct, lang)}%</strong>
        </span>
        <button
          type="button"
          onClick={onOpenScroll}
          className="shrink-0 whitespace-nowrap rounded-md border border-[#d9a441]/45 bg-[#23173e] px-2.5 py-1 text-[11px] font-bold text-[#f6d98a] transition-colors hover:bg-[#312154]"
        >
          {isEn ? 'Ancient Map [M]' : 'نقشه باستانی [M]'}
        </button>
      </div>
    </div>
  );
};

export const DestinyScrollModal: React.FC<DestinyScrollModalProps> = ({
  open,
  currentLevel,
  progressPct,
  phase,
  meta,
  onTravel,
  onStartTimeAttack,
  onClose,
}) => {
  const lang = useLanguage();
  const isEn = lang === 'en';
  const [selectedIdx, setSelectedIdx] = useState<number>(currentLevel);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<'map' | 'lore' | 'encyclopedia' | 'paths'>('map');

  useEffect(() => {
    if (open) {
      setSelectedIdx(Math.max(0, Math.min(REGIONS.length - 1, currentLevel)));
      setHoveredIdx(null);
    }
  }, [open, currentLevel]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const overallPct = computeCampaignPercent(meta, currentLevel, phase, progressPct);
  const completedCount = REGIONS.filter(
    (_, idx) => computeKhanCompletion(idx, meta, currentLevel, phase, progressPct).completed
  ).length;
  const totalSteles = STONES_OF_LORE.length;
  const foundStelesCount = meta.discoveredSteles.length;
  const totalShards = ANCIENT_SHARDS.length;
  const foundShardsCount = meta.collectedShardIds.length;
  const foundRelicsCount = (meta.collectedSecretRelics ?? []).length;

  const endingInfo = meta.achievedEnding
    ? getLocalizedEnding(ENDINGS[meta.achievedEnding], lang)
    : null;
  const alignment = meta.alignment ?? { honor: 0, wisdom: 0, fury: 0 };
  const dominantVirtue =
    alignment.honor >= alignment.wisdom && alignment.honor >= alignment.fury
      ? isEn
        ? 'Path of Honor & Justice'
        : 'منش شرف و داد'
      : alignment.wisdom >= alignment.fury
        ? isEn
          ? 'Path of Wisdom & Simorgh'
          : 'منش خرد و سیمرغ'
        : isEn
          ? 'Path of Fury & Thunder'
          : 'منش خشم و تندر';

  const selRegion = getLocalizedRegion(REGIONS[selectedIdx] ?? REGIONS[0], lang);
  const selStatus = computeKhanCompletion(selectedIdx, meta, currentLevel, phase, progressPct);
  const selShards = ANCIENT_SHARDS.filter((s) => s.levelIndex === selectedIdx);
  const selFoundShards = selShards.filter((s) => meta.collectedShardIds.includes(s.id)).length;
  const selSteles = STONES_OF_LORE.filter((s) => s.levelIndex === selectedIdx).map((st) =>
    getLocalizedStele(st, lang)
  );
  const selFoundSteles = selSteles.filter((s) => meta.discoveredSteles.includes(s.id)).length;
  const selRelic = getLocalizedRelic(getAncientRelicForLevel(selectedIdx), lang);
  const selRelicFound = (meta.collectedSecretRelics ?? []).includes(selRelic.id);
  const rawSelPuzzle = SEVEN_TRIAL_PUZZLES[selectedIdx];
  const selPuzzle = rawSelPuzzle ? getLocalizedPuzzle(rawSelPuzzle, lang) : undefined;
  const selPuzzleSolved = (meta.solvedPuzzles ?? []).includes(selectedIdx);
  const selQuest = SIDE_QUESTS.find((q) => q.levelIndex === selectedIdx);
  const selQuestStatus = selQuest ? meta.questStatus[selQuest.id] ?? 'undiscovered' : null;
  const selCompanions = Array.from(
    new Set(
      NPC_PLACEMENTS.filter((n) => n.levelIndex === selectedIdx)
        .map((n) => {
          const ch = CHARACTERS[n.characterId];
          return ch ? getLocalizedCharacter(ch, lang).name : undefined;
        })
        .filter(Boolean)
    )
  ).join(isEn ? ', ' : '، ');

  const trialNumberLabel = (idx: number) =>
    isEn ? `Trial ${idx + 1}` : `خوان ${PERSIAN_DIGITS[idx] ?? idx + 1}`;

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-label={isEn ? 'Scroll of Destiny — Seven Trials Map' : 'طومار سرنوشت — نقشه مسیر هفت‌خوان'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="persian-scroll-frame relative flex max-h-[92vh] w-full max-w-5xl overflow-hidden rounded-2xl border border-[#d9a441]/40 bg-[#140e1f] text-[#f5e6c4]">
        {/* Left & Right Brass-Inlaid Scroll Rollers */}
        <div
          aria-hidden="true"
          className="hidden w-3.5 shrink-0 border-e border-[#f6d98a]/30 bg-gradient-to-r from-[#5a3b14] via-[#c79238] to-[#422a0d] sm:block"
        />

        <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-[#d9a441]/20 bg-[#191128] px-5 py-4 sm:px-6">
            <div>
              <div className="flex items-center gap-2">
                <ScrollText className="h-5 w-5 shrink-0 text-[#d9a441]" />
                <h2 className="font-epic-display epic-gold-relief text-lg text-[#f6d98a] sm:text-2xl">
                  {isEn
                    ? 'Scroll of Destiny · Seven Trials of Persia'
                    : 'طومار سرنوشت · مسیر هفت‌خوان پارس'}
                </h2>
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#cbb894]">
                <span>
                  {isEn ? 'Trials Cleared: ' : 'خوان‌های فتح‌شده: '}
                  <strong className="tabular-nums text-[#f6d98a]">
                    {formatNumber(completedCount, lang)}
                  </strong>{' '}
                  {isEn ? 'of' : 'از'}{' '}
                  <span className="tabular-nums">{formatNumber(7, lang)}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {isEn ? 'Scroll Progress: ' : 'پیشرفت طومار: '}
                  <strong className="tabular-nums text-[#7fe8ff]">
                    {formatNumber(overallPct, lang)}%
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {isEn ? 'Steles: ' : 'کتیبه‌ها: '}
                  <strong className="tabular-nums text-[#f5e6c4]">
                    {formatNumber(foundStelesCount, lang)}/{formatNumber(totalSteles, lang)}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {isEn ? 'Shards: ' : 'قطعات باستانی: '}
                  <strong className="tabular-nums text-[#f5e6c4]">
                    {formatNumber(foundShardsCount, lang)}/{formatNumber(totalShards, lang)}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {isEn ? 'Relics: ' : 'گنجینه‌های پنهان: '}
                  <strong className="tabular-nums text-[#f5e6c4]">
                    {formatNumber(foundRelicsCount, lang)}/{formatNumber(REGIONS.length, lang)}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-[#e7d7b4]">
                  {endingInfo
                    ? isEn
                      ? `Ending: ${endingInfo.title}`
                      : `فرجام: ${endingInfo.title}`
                    : dominantVirtue}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="tablist"
                aria-label={isEn ? 'Scroll View Tabs' : 'نمای طومار سرنوشت'}
                className="flex flex-wrap items-center rounded-lg border border-[#d9a441]/30 bg-[#120b22] p-0.5 text-xs"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'map'}
                  onClick={() => setViewMode('map')}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-bold transition-colors ${
                    viewMode === 'map'
                      ? 'bg-[#d9a441] text-[#170e28]'
                      : 'text-[#cbb894] hover:text-[#f6d98a]'
                  }`}
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>{isEn ? 'Ancient Map' : 'نقشه باستانی'}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'lore'}
                  onClick={() => setViewMode('lore')}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-bold transition-colors ${
                    viewMode === 'lore'
                      ? 'bg-[#d9a441] text-[#170e28]'
                      : 'text-[#cbb894] hover:text-[#f6d98a]'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>{isEn ? 'Epic Overview' : 'شرح حماسی'}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'encyclopedia'}
                  onClick={() => setViewMode('encyclopedia')}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-bold transition-colors ${
                    viewMode === 'encyclopedia'
                      ? 'bg-[#d9a441] text-[#170e28]'
                      : 'text-[#cbb894] hover:text-[#f6d98a]'
                  }`}
                >
                  <BookMarked className="h-3.5 w-3.5" />
                  <span>{isEn ? 'Relic Archive' : 'دایره‌المعارف آثار'}</span>
                  <span
                    className={`rounded px-1 text-[10px] tabular-nums ${
                      viewMode === 'encyclopedia'
                        ? 'bg-[#170e28]/20 text-[#170e28]'
                        : 'bg-[#2a1d44] text-[#7fe8ff]'
                    }`}
                  >
                    {formatNumber(foundRelicsCount, lang)}/{formatNumber(REGIONS.length, lang)}
                  </span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'paths'}
                  onClick={() => setViewMode('paths')}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-bold transition-colors ${
                    viewMode === 'paths'
                      ? 'bg-[#d9a441] text-[#170e28]'
                      : 'text-[#cbb894] hover:text-[#f6d98a]'
                  }`}
                >
                  <GitBranch className="h-3.5 w-3.5" />
                  <span>{isEn ? 'Story Paths' : 'مسیر ۶ پایان'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label={isEn ? 'Close Destiny Scroll' : 'بستن طومار سرنوشت'}
                className="rounded-lg p-1.5 text-[#cbb894] transition-colors hover:bg-white/5 hover:text-[#f6d98a]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {viewMode === 'paths' ? (
            (() => {
              const storyFlags = meta.storyFlags ?? [];
              const choiceHistory = meta.choiceHistory ?? [];
              const shadowPactsCount = SHADOW_PACT_FLAGS.filter((f) => storyFlags.includes(f)).length;
              const activeEndingId =
                meta.achievedEnding ??
                resolveEnding(meta.trust, meta.questStatus, alignment, storyFlags);
              const activeEndingLoc = getLocalizedEnding(ENDINGS[activeEndingId], lang);

              return (
                <div className="flex-1 space-y-5 bg-[#160f26] px-5 py-5 sm:px-6">
                  {/* Top Trajectory Overview Banner */}
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#d9a441]/30 bg-[#1d1433] p-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold tracking-wide text-[#f6c453]">
                        {meta.achievedEnding
                          ? isEn
                            ? 'Final Destiny Sealed'
                            : 'سرنوشت نهایی رقم‌خورده'
                          : isEn
                            ? 'Live Branching Destiny Trajectory'
                            : 'مسیر زندهٔ انشعاب داستانی'}
                      </p>
                      <h3
                        className="font-epic-display mt-0.5 text-lg sm:text-xl"
                        style={{ color: activeEndingLoc.color }}
                      >
                        {activeEndingLoc.title}
                      </h3>
                      <p className="font-epic-literary mt-1 text-xs leading-relaxed text-[#e7d7b4]/90 sm:text-[13px]">
                        {activeEndingLoc.subtitle}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
                      <div className="rounded-lg border border-[#d9a441]/25 bg-black/25 px-3 py-1.5 text-center">
                        <div className="text-[#cbb894]">{isEn ? 'Honor' : 'شرافت'}</div>
                        <div className="tabular-nums font-extrabold text-[#f6d98a]">
                          {formatNumber(alignment.honor, lang)}
                        </div>
                      </div>
                      <div className="rounded-lg border border-[#a29bfe]/25 bg-black/25 px-3 py-1.5 text-center">
                        <div className="text-[#cbb894]">{isEn ? 'Wisdom' : 'حکمت'}</div>
                        <div className="tabular-nums font-extrabold text-[#a29bfe]">
                          {formatNumber(alignment.wisdom, lang)}
                        </div>
                      </div>
                      <div className="rounded-lg border border-[#ff8b6a]/25 bg-black/25 px-3 py-1.5 text-center">
                        <div className="text-[#cbb894]">{isEn ? 'Fury' : 'خشم'}</div>
                        <div className="tabular-nums font-extrabold text-[#ff8b6a]">
                          {formatNumber(alignment.fury, lang)}
                        </div>
                      </div>
                      <div className="rounded-lg border border-[#c084fc]/30 bg-black/25 px-3 py-1.5 text-center">
                        <div className="text-[#cbb894]">{isEn ? 'Shadow Pacts' : 'پیمان سایه'}</div>
                        <div className="tabular-nums font-extrabold text-[#c084fc]">
                          {formatNumber(shadowPactsCount, lang)}/{formatNumber(3, lang)}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 6-Ending Matrix */}
                  <div>
                    <h4 className="font-epic-display text-sm text-[#f6d98a] sm:text-base">
                      {isEn ? 'The Six Possible Fates of Persia' : 'نقشهٔ شش پایان ممکن پارس'}
                    </h4>
                    <div className="mt-2.5 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                      {Object.values(ENDINGS).map((rawEnd) => {
                        const endLoc = getLocalizedEnding(rawEnd, lang);
                        const isCurrent = endLoc.id === activeEndingId;
                        const condText = isEn
                          ? endLoc.id === 'united_dawn'
                            ? 'Honor lead + companion bonds & unity quests'
                            : endLoc.id === 'eternal_stars'
                              ? 'Wisdom lead + Mehrnaz & Simorgh pact'
                              : endLoc.id === 'phoenix_rebirth'
                                ? 'Honor ≥ 4 & Wisdom ≥ 4 + mercy/beacon flags'
                                : endLoc.id === 'iron_sovereign'
                                  ? 'Fury ≥ 4 & Wisdom ≥ 3 + Qaren tactical mastery'
                                  : endLoc.id === 'shadow_crown'
                                    ? '2+ Shadow Pacts or claiming the Eclipse Crown'
                                    : 'Solitary Fury dominance or fighting alone'
                          : endLoc.id === 'united_dawn'
                            ? 'برتری شرافت + پیوند یاران و مأموریت‌های همبستگی'
                            : endLoc.id === 'eternal_stars'
                              ? 'برتری خرد + پیمان مهرناز و آینهٔ سیمرغ'
                              : endLoc.id === 'phoenix_rebirth'
                                ? 'شرافت ≥۴ و خرد ≥۴ + بخشش، ایثار یا مشعل البرز'
                                : endLoc.id === 'iron_sovereign'
                                  ? 'خشم ≥۴ و خرد ≥۳ + برتری تاکتیکی و یاری قارن'
                                  : endLoc.id === 'shadow_crown'
                                    ? '۲+ پیمان سایه یا تصرف تاج کسوف در هگمتانه'
                                    : 'برتری خشم فردی یا گام نهادن یک‌تنه به نبرد پایانی';

                        return (
                          <div
                            key={endLoc.id}
                            className={`rounded-xl border p-3.5 transition-colors ${
                              isCurrent
                                ? 'border-[#f6d98a]/70 bg-[#23173e]'
                                : 'border-[#d9a441]/15 bg-[#120b20]/85 opacity-85'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <h5
                                className="font-epic-display text-sm leading-snug"
                                style={{ color: endLoc.color }}
                              >
                                {endLoc.title}
                              </h5>
                              {isCurrent && (
                                <span className="shrink-0 rounded border border-[#f6d98a]/40 bg-[#170e28] px-1.5 py-0.5 text-[10px] font-bold text-[#f6d98a]">
                                  {meta.achievedEnding
                                    ? isEn
                                      ? 'Sealed'
                                      : 'قطعی'
                                    : isEn
                                      ? 'Active'
                                      : 'مسیر فعلی'}
                                </span>
                              )}
                            </div>
                            <p className="font-epic-literary mt-1 text-[11px] leading-5 text-[#e7d7b4]/90">
                              {endLoc.subtitle}
                            </p>
                            <p className="mt-2 border-t border-white/8 pt-1.5 text-[10.5px] leading-relaxed text-[#cbb894]">
                              {condText}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Chronological Branching Decision Tree */}
                  <div className="border-t border-[#d9a441]/15 pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-epic-display text-sm text-[#f6d98a] sm:text-base">
                        {isEn
                          ? 'Chronological Decision Tree Across the Seven Trials'
                          : 'درخت زمانی تصمیم‌های سرنوشت‌ساز در هفت‌خوان'}
                      </h4>
                      <span className="tabular-nums text-xs text-[#cbb894]">
                        {isEn
                          ? `${choiceHistory.length} decisions`
                          : `${formatNumber(choiceHistory.length, lang)} تصمیم ثبت‌شده`}
                      </span>
                    </div>

                    {choiceHistory.length === 0 ? (
                      <p className="font-epic-literary mt-2 rounded-xl border border-[#d9a441]/15 bg-[#120b20] p-4 text-xs leading-6 text-[#cbb894]">
                        {isEn
                          ? 'No major crossroad choices have been recorded yet. Speak with companions and resolve dilemmas in each Trial to chart your branching path.'
                          : 'هنوز تصمیمی در دوراهی‌های سرنوشت ثبت نشده است. در هر خوان با یاران گفتگو کنید تا شاخه‌های مسیر داستان شما اینجا نقش ببندد.'}
                      </p>
                    ) : (
                      <div className="mt-3 space-y-2.5">
                        {choiceHistory.map((rec, idx) => {
                          const rawReg = REGIONS[rec.levelIndex];
                          const regName = rawReg
                            ? getLocalizedRegion(rawReg, lang).name
                            : trialNumberLabel(rec.levelIndex);
                          const steered =
                            rec.resultingEndingId && ENDINGS[rec.resultingEndingId]
                              ? getLocalizedEnding(ENDINGS[rec.resultingEndingId], lang)
                              : null;
                          return (
                            <div
                              key={`${rec.eventId}-${idx}`}
                              className="rounded-xl border border-[#d9a441]/20 bg-[#1a112c] p-3.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <div className="flex items-center gap-2">
                                  <span className="flex h-5 w-5 items-center justify-center rounded border border-[#d9a441]/45 bg-[#251842] text-[10px] font-bold tabular-nums text-[#f6d98a]">
                                    {formatNumber(idx + 1, lang)}
                                  </span>
                                  <span className="font-bold text-[#f6d98a]">{rec.eventTitle}</span>
                                </div>
                                <span className="text-[11px] text-[#cbb894]">
                                  {trialNumberLabel(rec.levelIndex)} · {regName}
                                </span>
                              </div>
                              <p className="mt-1.5 text-xs font-semibold text-[#fff3d6]">
                                {rec.choiceLabel}
                              </p>
                              <p className="font-epic-literary mt-1 text-xs leading-relaxed text-[#7fe8a8]/90">
                                {rec.consequenceSummary}
                              </p>
                              <div className="mt-2 flex flex-wrap items-center gap-2 text-[10.5px]">
                                {steered && (
                                  <span
                                    className="rounded border border-white/15 bg-black/30 px-2 py-0.5 font-semibold"
                                    style={{ color: steered.color }}
                                  >
                                    ◆ {steered.title}
                                  </span>
                                )}
                                {rec.unlockedByFlag && (
                                  <span className="rounded border border-[#7fe8ff]/35 bg-[#10263f] px-2 py-0.5 font-semibold text-[#9ceeff]">
                                    ✦ {isEn ? 'Synergy Unlock' : 'گشوده با انتخاب پیشین'}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()
          ) : viewMode === 'encyclopedia' ? (
            (() => {
              const enc = getLocalizedEncyclopediaEntry(getKhanEncyclopediaEntry(selectedIdx), lang);
              const historyUnlocked =
                selFoundShards >= 1 || selRelicFound || selFoundSteles >= 1 || selStatus.completed;
              const legendUnlocked = selRelicFound || selFoundShards >= 2 || selStatus.completed;
              const secretUnlocked = selRelicFound || (selFoundShards >= 3 && selFoundSteles >= 1);
              const unlockedStagesCount = REGIONS.filter((_, idx) => {
                const shardsHit = ANCIENT_SHARDS.some(
                  (s) => s.levelIndex === idx && meta.collectedShardIds.includes(s.id)
                );
                const relicHit = (meta.collectedSecretRelics ?? []).includes(
                  getAncientRelicForLevel(idx).id
                );
                const stelesHit = STONES_OF_LORE.some(
                  (st) => st.levelIndex === idx && meta.discoveredSteles.includes(st.id)
                );
                return shardsHit || relicHit || stelesHit;
              }).length;

              const RELIC_KIND_LABELS: Record<string, string> = isEn
                ? {
                    akinakes: 'Persepolis Bas-Relief & Akinakes',
                    simorgh_plaque: 'Bronze Plaque & Simorgh Armlet',
                    shahdad_standard: 'Bronze Standard of Shahdad',
                    kiani_crown: 'Crenellated Kiani Crown',
                    damavand_rhyton: 'Golden Ram Rhyton',
                    cyrus_cylinder: 'Persian Clay Cylinder',
                    ecbatana_goblet: 'Seven-Wall Ecbatana Finials',
                  }
                : {
                    akinakes: 'سنگ‌نگاره و آکیناکه پارسه',
                    simorgh_plaque: 'لوح مفرغی و بازوبند سیمرغ',
                    shahdad_standard: 'درفش مفرغی شهداد',
                    kiani_crown: 'تاج کنگره‌دار کیانی',
                    damavand_rhyton: 'تکوک زرین قوچ',
                    cyrus_cylinder: 'منشور استوانه‌ای پارس',
                    ecbatana_goblet: 'نقوش فلزی هفت‌حصار هگمتانه',
                  };

              const shardMotif = getLocalizedShardMotif(getShardBiomeMotif(selectedIdx), lang);

              return (
                <div className="flex-1 space-y-4 bg-[#160f26] px-5 py-5 sm:px-6">
                  {/* Top Encyclopedia Summary Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d9a441]/15 pb-3">
                    <div>
                      <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#f6d98a] sm:text-base">
                        <BookMarked className="h-4 w-4 text-[#d9a441]" />
                        <span>
                          {isEn
                            ? 'Encyclopedia of Ancient Artifacts & Seven Trials Legends'
                            : 'دایره‌المعارف آثار باستانی و افسانه‌های هفت‌خوان'}
                        </span>
                      </h3>
                      <p className="mt-0.5 text-xs text-[#cbb894]">
                        {isEn
                          ? 'Collect Ancient Shards, hidden relics, and cuneiform steles in each trial to unlock Persian history and myth.'
                          : 'با گردآوری قطعات باستانی، گنجینه‌های پنهان و کتیبه‌های هر خوان، پیشینهٔ تاریخی و اسطوره‌های پارس گشوده می‌شوند.'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                      <span className="rounded-md border border-[#d9a441]/30 bg-[#201538] px-2.5 py-1 text-[#f6d98a] tabular-nums">
                        {isEn ? 'Chapters Unlocked' : 'فصل‌های گشوده'}:{' '}
                        {formatNumber(unlockedStagesCount, lang)}/{formatNumber(7, lang)}
                      </span>
                      <span className="rounded-md border border-[#7fe8ff]/35 bg-[#11243a] px-2.5 py-1 text-[#7fe8ff] tabular-nums">
                        {isEn ? 'Relics' : 'گنجینه‌ها'}: {formatNumber(foundRelicsCount, lang)}/
                        {formatNumber(REGIONS.length, lang)}
                      </span>
                      <span className="rounded-md border border-[#5be8a8]/35 bg-[#102920] px-2.5 py-1 text-[#9effc3] tabular-nums">
                        {isEn ? 'Shards' : 'قطعات'}: {formatNumber(foundShardsCount, lang)}/
                        {formatNumber(totalShards, lang)}
                      </span>
                    </div>
                  </div>

                  {/* 7-Khan Encyclopedia Index Selector */}
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-7">
                    {REGIONS.map((rawReg, idx) => {
                      const reg = getLocalizedRegion(rawReg, lang);
                      const kRelicFound = (meta.collectedSecretRelics ?? []).includes(
                        getAncientRelicForLevel(idx).id
                      );
                      const kShards = ANCIENT_SHARDS.filter((s) => s.levelIndex === idx);
                      const kFoundShards = kShards.filter((s) =>
                        meta.collectedShardIds.includes(s.id)
                      ).length;
                      const kStelesFound = STONES_OF_LORE.filter(
                        (st) => st.levelIndex === idx && meta.discoveredSteles.includes(st.id)
                      ).length;
                      const kAny = kRelicFound || kFoundShards > 0 || kStelesFound > 0;
                      const active = selectedIdx === idx;

                      return (
                        <button
                          key={reg.id}
                          type="button"
                          onClick={() => setSelectedIdx(idx)}
                          className={`flex flex-col items-start rounded-lg border px-2.5 py-2 text-start transition-colors ${
                            active
                              ? 'border-[#7fe8ff] bg-[#16314c] text-[#f6d98a] shadow-[0_0_12px_rgba(127,232,255,0.2)]'
                              : kRelicFound
                                ? 'border-[#d9a441]/55 bg-[#221738] text-[#f5e6c4] hover:border-[#f6d98a]'
                                : kAny
                                  ? 'border-[#d9a441]/25 bg-[#1b122c] text-[#dfd1b2] hover:border-[#d9a441]/45'
                                  : 'border-[#d9a441]/10 bg-[#120b20] text-[#8d7d9c] hover:border-[#d9a441]/25'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-1">
                            <span className="text-[10px] font-extrabold text-[#d9a441]">
                              {trialNumberLabel(idx)}
                            </span>
                            {kRelicFound ? (
                              <Award className="h-3.5 w-3.5 text-[#ffe27a]" />
                            ) : kAny ? (
                              <Gem className="h-3 w-3 text-[#7fe8ff]" />
                            ) : (
                              <Lock className="h-3 w-3 opacity-60" />
                            )}
                          </div>
                          <span className="mt-0.5 line-clamp-1 text-[11px] font-bold">
                            {reg.name}
                          </span>
                          <span className="mt-1 text-[10px] tabular-nums opacity-80">
                            {formatNumber(kFoundShards, lang)}/{formatNumber(kShards.length, lang)}{' '}
                            {isEn ? 'shards' : 'قطعه'}{' '}
                            {kRelicFound ? (isEn ? '· Relic ✓' : '· گنجینه ✓') : ''}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Selected Khan Encyclopedia Entry */}
                  <div className="space-y-4 rounded-2xl border border-[#d9a441]/30 bg-[#1a122b] p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#d9a441]/15 pb-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#7fe8ff]">
                          <Landmark className="h-3.5 w-3.5 text-[#d9a441]" />
                          <span className="font-bold">{enc.eraLabel}</span>
                          <span aria-hidden="true" className="text-[#cbb894]/50">
                            ·
                          </span>
                          <span className="text-[#e7d7b4]">{enc.landmarkName}</span>
                        </div>
                        <h4 className="mt-1 text-base font-extrabold text-[#f6d98a] sm:text-lg">
                          {enc.khanTitle}
                        </h4>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {(historyUnlocked || legendUnlocked) && (
                          <button
                            type="button"
                            onClick={() => {
                              const parts = [enc.khanTitle];
                              if (historyUnlocked) parts.push(enc.historicalFacts);
                              if (legendUnlocked) parts.push(enc.mythicLegend);
                              if (selRelicFound) parts.push(`${selRelic.title}. ${selRelic.lore}`);
                              soundEngine.say(parts.join(' '), 'narrator', true, {
                                interrupt: true,
                              });
                            }}
                            className="flex items-center gap-1.5 rounded-lg border border-[#d9a441]/35 bg-[#23173e] px-3 py-1.5 text-xs font-bold text-[#f6d98a] hover:bg-[#312154]"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            <span>{isEn ? 'Listen to Entry' : 'شنیدن مدخل'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setViewMode('map')}
                          className="rounded-lg border border-[#7fe8ff]/35 bg-[#12263f] px-3 py-1.5 text-xs font-bold text-[#9ceeff] hover:bg-[#193556]"
                        >
                          {isEn ? 'Show on Map' : 'نمایش روی نقشه'}
                        </button>
                      </div>
                    </div>

                    {/* Sacred Relic Showcase Card */}
                    <div
                      className={`rounded-xl border p-4 ${
                        selRelicFound
                          ? isEn
                            ? 'border-[#f6d98a]/45 bg-gradient-to-r from-[#261a3d] to-[#191128]'
                            : 'border-[#f6d98a]/45 bg-gradient-to-l from-[#261a3d] to-[#191128]'
                          : 'border-[#d9a441]/15 bg-[#140d22]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div
                            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border"
                            style={{
                              borderColor: selRelicFound ? selRelic.primaryColor : 'rgba(203,184,148,0.2)',
                              backgroundColor: selRelicFound ? 'rgba(217,164,65,0.14)' : 'rgba(0,0,0,0.35)',
                            }}
                          >
                            {selRelicFound ? (
                              <AncientRelicIcon
                                kind={selRelic.kind}
                                primaryColor={selRelic.primaryColor}
                                gemColor={selRelic.gemColor}
                                className="h-9 w-9"
                              />
                            ) : (
                              <Lock className="h-4 w-4 text-[#8d7d9c]" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 text-[11px]">
                              <span className="font-bold text-[#d9a441]">
                                {isEn ? 'Signature Artifact · ' : 'اثر باستانی شاخص خوان · '}
                                {RELIC_KIND_LABELS[selRelic.kind] ??
                                  (isEn ? 'Ancient Artifact' : 'اثر کهن')}
                              </span>
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                  selRelicFound
                                    ? 'bg-[#193b2a] text-[#9effc3]'
                                    : 'bg-white/5 text-[#9c8c9e]'
                                }`}
                              >
                                {selRelicFound
                                  ? isEn
                                    ? 'Discovered'
                                    : 'کشف‌شده'
                                  : isEn
                                    ? 'Hidden in Trial'
                                    : 'پنهان در خوان'}
                              </span>
                            </div>
                            <h5 className="mt-0.5 text-sm font-extrabold text-[#f6d98a]">
                              {selRelicFound
                                ? selRelic.title
                                : isEn
                                  ? 'Unclaimed Hidden Treasure'
                                  : 'گنجینهٔ ناشناختهٔ پنهان‌شده'}
                            </h5>
                            <p className="text-[11px] text-[#cbb894]">
                              {selRelicFound
                                ? selRelic.era
                                : isEn
                                  ? 'Location: Secret vault or high gallery in this trial'
                                  : 'مکان: سرداب یا ایوان پنهان این خوان'}
                            </p>
                          </div>
                        </div>

                        {selRelicFound && (
                          <button
                            type="button"
                            onClick={() =>
                              soundEngine.say(`${selRelic.title}. ${selRelic.lore}`, 'narrator', true, {
                                interrupt: true,
                              })
                            }
                            className="flex items-center gap-1 rounded-md border border-[#d9a441]/30 bg-[#23173e] px-2.5 py-1 text-[11px] font-semibold text-[#f6d98a] hover:bg-[#312154]"
                          >
                            <Volume2 className="h-3 w-3" />
                            <span>{isEn ? 'Relic Lore' : 'توضیح اثر'}</span>
                          </button>
                        )}
                      </div>

                      <p className="mt-2.5 text-xs leading-6 text-[#f5e6c4]/95">
                        {selRelicFound
                          ? selRelic.lore
                          : isEn
                            ? 'Search along hidden alcoves, high colonnades, and fractured walls during this trial to open the golden chest containing this relic.'
                            : 'در گذر از این خوان به دنبال راه‌های پنهان، تالارهای بلند و لرزش‌های مرموز بگرد تا صندوقچهٔ زرین این اثر باستانی را بگشایی.'}
                      </p>
                    </div>

                    {/* 2-Column Lore & History Grid */}
                    <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                      {/* Historical Facts */}
                      <div className="rounded-xl border border-[#d9a441]/20 bg-[#150e23] p-4">
                        <div className="flex items-center justify-between gap-2">
                          <h5 className="text-xs font-extrabold text-[#7fe8ff]">
                            {isEn ? 'History & Architecture' : 'پیشینهٔ تاریخی و معماری'}
                          </h5>
                          {!historyUnlocked && <Lock className="h-3.5 w-3.5 text-[#8d7d9c]" />}
                        </div>
                        {historyUnlocked ? (
                          <p className="mt-2 text-xs leading-6 text-[#e7d7b4]">
                            {enc.historicalFacts}
                          </p>
                        ) : (
                          <p className="mt-2 text-xs leading-6 text-[#9c8c9e]">
                            {isEn
                              ? 'Find your first Ancient Shard, stele, or hidden relic in this trial to unlock its historical chronicle.'
                              : 'با یافتن نخستین قطعهٔ باستانی، کتیبه یا گنجینهٔ این خوان، بخش تاریخی در دایره‌المعارف گشوده می‌شود.'}
                          </p>
                        )}
                      </div>

                      {/* Mythic Legend */}
                      <div className="rounded-xl border border-[#d9a441]/20 bg-[#150e23] p-4">
                        <div className="flex items-center justify-between gap-2">
                          <h5 className="text-xs font-extrabold text-[#f6d98a]">
                            {isEn ? 'Shahnameh Myth & Legend' : 'افسانه و اسطورهٔ شاهنامه'}
                          </h5>
                          {!legendUnlocked && <Lock className="h-3.5 w-3.5 text-[#8d7d9c]" />}
                        </div>
                        {legendUnlocked ? (
                          <p className="mt-2 text-xs leading-6 text-[#e7d7b4]">
                            {enc.mythicLegend}
                          </p>
                        ) : (
                          <p className="mt-2 text-xs leading-6 text-[#9c8c9e]">
                            {isEn
                              ? `Discover the hidden relic or collect at least 2 shards in this trial (${selFoundShards}/2).`
                              : `برای گشودن افسانهٔ کامل این خوان، گنجینهٔ پنهان یا دست‌کم ۲ قطعهٔ باستانی این مرحله را بیابید (${formatNumber(selFoundShards, lang)}/۲).`}
                          </p>
                        )}
                      </div>

                      {/* Guardians Lore */}
                      <div className="rounded-xl border border-[#d9a441]/20 bg-[#150e23] p-4">
                        <div className="flex items-center justify-between gap-2">
                          <h5 className="text-xs font-extrabold text-[#ffb99e]">
                            {isEn ? 'Champions & Secret Guardians' : 'پهلوانان و نگهبانان اسرار'}
                          </h5>
                          {!secretUnlocked && <Lock className="h-3.5 w-3.5 text-[#8d7d9c]" />}
                        </div>
                        {secretUnlocked ? (
                          <p className="mt-2 text-xs leading-6 text-[#e7d7b4]">
                            {enc.guardiansLore}
                          </p>
                        ) : (
                          <p className="mt-2 text-xs leading-6 text-[#9c8c9e]">
                            {isEn
                              ? 'Unlocks by claiming the trial relic or gathering 3 shards and 1 cuneiform stele.'
                              : 'با کشف اثر باستانی خوان یا گردآوری ۳ قطعهٔ باستانی و ۱ کتیبه آشکار می‌شود.'}
                          </p>
                        )}
                      </div>

                      {/* Architectural Secret */}
                      <div className="rounded-xl border border-[#d9a441]/20 bg-[#150e23] p-4">
                        <div className="flex items-center justify-between gap-2">
                          <h5 className="text-xs font-extrabold text-[#9effc3]">
                            {isEn ? 'Secrets of Mechanisms & Traps' : 'راز سازه‌ها و تله‌های خوان'}
                          </h5>
                          {!(selPuzzleSolved || secretUnlocked || selStatus.completed) && (
                            <Lock className="h-3.5 w-3.5 text-[#8d7d9c]" />
                          )}
                        </div>
                        {selPuzzleSolved || secretUnlocked || selStatus.completed ? (
                          <p className="mt-2 text-xs leading-6 text-[#e7d7b4]">
                            {enc.architecturalSecret}
                          </p>
                        ) : (
                          <p className="mt-2 text-xs leading-6 text-[#9c8c9e]">
                            {isEn
                              ? 'Unlocks by solving the 3D trial puzzle or discovering the hidden relic.'
                              : 'با حل معمای سه‌بعدی یا کشف گنجینهٔ این خوان بازگشایی می‌شود.'}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Collected Shards & Lore Inscriptions Checklist for this Khan */}
                    <div className="grid grid-cols-1 gap-3.5 border-t border-[#d9a441]/15 pt-3.5 md:grid-cols-2">
                      <div>
                        <h6 className="text-xs font-bold text-[#f6d98a]">
                          {isEn
                            ? `Ancient Shards Found (${formatNumber(selFoundShards, lang)}/${formatNumber(selShards.length, lang)})`
                            : `قطعات باستانی یافته‌شده در این خوان (${formatNumber(selFoundShards, lang)}/${formatNumber(selShards.length, lang)})`}
                          <span className="ms-2 font-normal text-[#cbb894]">
                            · {shardMotif.materialLabel}
                          </span>
                        </h6>
                        <div className="mt-2 space-y-1.5">
                          {selShards.map((shard) => {
                            const got = meta.collectedShardIds.includes(shard.id);
                            return (
                              <div
                                key={shard.id}
                                className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-[11px] ${
                                  got
                                    ? 'border-[#d9a441]/35 bg-[#1a152e] text-[#f5e6c4]'
                                    : 'border-[#d9a441]/10 bg-[#120b20] text-[#847594]'
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  <AncientShardIcon
                                    levelIndex={selectedIdx}
                                    collected={got}
                                    className="h-5 w-5 shrink-0"
                                  />
                                  <span className="font-semibold">
                                    {got
                                      ? getLocalizedShardName(shard.id, shard.name, lang)
                                      : isEn
                                        ? 'Hidden Shard in this Trial'
                                        : 'قطعهٔ پنهان این خوان'}
                                  </span>
                                </div>
                                <span className="text-[10px]">
                                  {got ? (
                                    <span className="inline-flex items-center gap-1 text-[#9effc3]">
                                      <Check className="h-3 w-3" /> {isEn ? 'Found' : 'یافت‌شده'}
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-[#847594]">
                                      <Lock className="h-2.5 w-2.5" /> {isEn ? 'Hidden' : 'پنهان'}
                                    </span>
                                  )}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <h6 className="text-xs font-bold text-[#f6d98a]">
                          {isEn
                            ? `Cuneiform Steles (${formatNumber(selFoundSteles, lang)}/${formatNumber(selSteles.length, lang)})`
                            : `کتیبه‌های میخی خوان (${formatNumber(selFoundSteles, lang)}/${formatNumber(selSteles.length, lang)})`}
                        </h6>
                        <div className="mt-2 space-y-1.5">
                          {selSteles.map((st) => {
                            const got = meta.discoveredSteles.includes(st.id);
                            return (
                              <div
                                key={st.id}
                                className={`rounded-md border px-2.5 py-1.5 text-[11px] ${
                                  got
                                    ? 'border-[#d9a441]/30 bg-[#1f1633] text-[#f5e6c4]'
                                    : 'border-[#d9a441]/10 bg-[#120b20] text-[#847594]'
                                }`}
                              >
                                <div className="font-bold text-[#f6d98a]">
                                  {got ? st.title : isEn ? 'Unread Stele' : 'کتیبهٔ خوانده‌نشده'}
                                </div>
                                {got && (
                                  <p className="mt-0.5 text-[10px] leading-5 text-[#cbb894]">
                                    {st.text}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()
          ) : viewMode === 'lore' ? (
            <div className="flex-1 space-y-4 bg-[#160f26] px-5 py-5 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d9a441]/15 pb-3">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#f6d98a] sm:text-base">
                    <Sparkles className="h-4 w-4 text-[#d9a441]" />
                    <span>
                      {isEn
                        ? 'Mythic Atmosphere of the Seven Trials of Persia'
                        : 'آشنایی با فضای حماسی هفت‌خوان ایران‌زمین'}
                    </span>
                  </h3>
                  <p className="mt-0.5 text-xs text-[#cbb894]">
                    {isEn
                      ? 'Overview of every realm, battle atmosphere, and trial guardian on the path to free Persia'
                      : 'پیش‌نمایش اجمالی هر سرزمین، حال‌وهوای نبرد و نگهبان هر خوان در مسیر رهایی پارس'}
                  </p>
                </div>
                <span className="rounded-md border border-[#d9a441]/25 bg-[#201538] px-2.5 py-1 text-[11px] font-bold text-[#e7d7b4]">
                  {isEn ? '7 Mythic Trials' : '۷ خوان اسطوره‌ای'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {REGIONS.map((rawReg, idx) => {
                  const reg = getLocalizedRegion(rawReg, lang);
                  const st = computeKhanCompletion(idx, meta, currentLevel, phase, progressPct);
                  return (
                    <article
                      key={reg.id}
                      className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                        st.isCurrent
                          ? 'border-[#7fe8ff]/60 bg-[#152238]/85'
                          : st.completed
                            ? 'border-[#d9a441]/45 bg-[#1e152e]'
                            : st.unlocked
                              ? 'border-[#d9a441]/25 bg-[#1a112a]'
                              : 'border-[#d9a441]/15 bg-[#120c1e]/85 opacity-85'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold tabular-nums ${
                                st.completed
                                  ? 'bg-[#d9a441] text-[#170e28]'
                                  : st.isCurrent
                                    ? 'border border-[#7fe8ff] bg-[#16354d] text-[#9ceeff]'
                                    : st.unlocked
                                      ? 'border border-[#d9a441]/45 bg-[#261a3f] text-[#f6d98a]'
                                      : 'border border-[#cbb894]/20 bg-[#140d22] text-[#8e7d9b]'
                              }`}
                            >
                              {isEn ? idx + 1 : PERSIAN_DIGITS[idx]}
                            </span>
                            <div>
                              <h4 className="text-sm font-extrabold text-[#f6d98a]">
                                {trialNumberLabel(idx)}: {reg.name}
                              </h4>
                              <p className="text-[11px] font-semibold text-[#cbb894]">
                                {reg.biomeLabel} ·{' '}
                                <span className="text-[#e7d7b4]">{reg.atmosphereMood}</span>
                              </p>
                            </div>
                          </div>

                          <span
                            className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-bold ${
                              st.completed
                                ? 'bg-[#193b2a] text-[#9effc3]'
                                : st.isCurrent
                                  ? 'bg-[#12334a] text-[#7fe8ff]'
                                  : st.unlocked
                                    ? 'bg-[#2a1d44] text-[#f6d98a]'
                                    : 'bg-white/5 text-[#8e7d9b]'
                            }`}
                          >
                            {st.completed
                              ? isEn
                                ? 'Cleared'
                                : 'فتح‌شده'
                              : st.isCurrent
                                ? isEn
                                  ? `Active (${st.liveProgress}%)`
                                  : `در جریان (${formatNumber(st.liveProgress, lang)}%)`
                                : st.unlocked
                                  ? isEn
                                    ? 'Unlocked'
                                    : 'گشوده'
                                  : isEn
                                    ? 'Locked'
                                    : 'قفل'}
                          </span>
                        </div>

                        <p className="mt-2.5 text-xs leading-6 text-[#f2e4c6]/95">
                          {reg.epicAtmosphere}
                        </p>

                        <p className="mt-2 rounded-lg border border-[#d9a441]/15 bg-black/20 px-2.5 py-1.5 text-[11px] text-[#d9c7a0]">
                          <strong className="text-[#f6d98a]">
                            {isEn ? 'Trial Challenge:' : 'چالش خوان:'}
                          </strong>{' '}
                          {reg.shortDesc}
                        </p>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#d9a441]/10 pt-2.5 text-[11px]">
                        <span className="text-[#cbb894]">
                          {isEn ? 'Guardian: ' : 'نگهبان: '}
                          <strong className="text-[#ffb99e]">
                            {reg.bossName || (isEn ? 'None' : 'ندارد')}
                          </strong>
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              soundEngine.say(
                                isEn
                                  ? `Trial ${idx + 1}, ${reg.name}. ${reg.epicAtmosphere}`
                                  : `خوان ${PERSIAN_DIGITS[idx]}، ${reg.name}. ${reg.epicAtmosphere}`,
                                'narrator',
                                true,
                                { interrupt: true }
                              )
                            }
                            className="flex items-center gap-1 rounded-md border border-[#d9a441]/30 bg-[#23173e] px-2 py-1 text-[11px] font-semibold text-[#f6d98a] hover:bg-[#312154]"
                          >
                            <Volume2 className="h-3 w-3" />
                            <span>{isEn ? 'Listen' : 'شنیدن'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setSelectedIdx(idx);
                              setViewMode('map');
                            }}
                            className="rounded-md border border-[#d9a441]/30 bg-[#1e1435] px-2 py-1 text-[11px] font-semibold text-[#e7d7b4] hover:bg-[#2b1d4c]"
                          >
                            {isEn ? 'View Map' : 'روی نقشه'}
                          </button>

                          {st.unlocked && (
                            <button
                              type="button"
                              onClick={() => {
                                if (st.isCurrent) {
                                  onClose();
                                } else {
                                  onTravel(idx);
                                }
                              }}
                              className="rounded-md bg-[#d9a441] px-2.5 py-1 text-[11px] font-extrabold text-[#170e28] hover:bg-[#eab956]"
                            >
                              {st.isCurrent
                                ? isEn
                                  ? 'Resume'
                                  : 'ادامه'
                                : isEn
                                  ? 'Travel'
                                  : 'سفر'}
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              {/* Ancient Cartographic Scroll Map */}
              <div className="relative border-b border-[#d9a441]/20 bg-[#1a1223] px-3 py-4 sm:px-6 sm:py-5">
                <div
                  dir="ltr"
                  className="relative mx-auto w-full overflow-hidden rounded-xl border border-[#d9a441]/30 bg-gradient-to-b from-[#23182a] via-[#1b1224] to-[#130c1c] shadow-inner"
                >
                  <svg
                    viewBox="0 0 960 340"
                    className="block h-auto w-full select-none"
                    role="img"
                    aria-label={isEn ? 'Ancient Map of the Seven Trials of Persia' : 'نقشه باستانی هفت‌خوان پارس'}
                  >
                    <defs>
                      <radialGradient id="scrollParchmentGlow" cx="50%" cy="46%" r="62%">
                        <stop offset="0%" stopColor="rgba(217, 164, 65, 0.16)" />
                        <stop offset="55%" stopColor="rgba(128, 78, 36, 0.08)" />
                        <stop offset="100%" stopColor="rgba(12, 8, 18, 0.45)" />
                      </radialGradient>
                      <linearGradient id="goldPathGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#d9a441" />
                        <stop offset="50%" stopColor="#ffe07a" />
                        <stop offset="100%" stopColor="#7fe8ff" />
                      </linearGradient>
                      <filter id="mapNodeGlow" x="-40%" y="-40%" width="180%" height="180%">
                        <feGaussianBlur stdDeviation="4" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>

                    <rect x="0" y="0" width="960" height="340" fill="url(#scrollParchmentGlow)" />

                    <g stroke="rgba(217, 164, 65, 0.07)" strokeWidth="1" fill="none">
                      <line x1="20" y1="84" x2="940" y2="84" />
                      <line x1="20" y1="170" x2="940" y2="170" strokeDasharray="6 8" />
                      <line x1="20" y1="256" x2="940" y2="256" />
                      <line x1="160" y1="20" x2="160" y2="320" />
                      <line x1="480" y1="20" x2="480" y2="320" strokeDasharray="4 10" />
                      <line x1="800" y1="20" x2="800" y2="320" />
                      <rect x="14" y="14" width="932" height="312" rx="8" stroke="rgba(217,164,65,0.22)" />
                      <rect x="20" y="20" width="920" height="300" rx="5" stroke="rgba(217,164,65,0.1)" />
                    </g>

                    <g fill="none" stroke="rgba(217, 164, 65, 0.1)" strokeWidth="1.1">
                      <path d="M 40 288 Q 140 264, 240 282 T 460 274 T 700 286 T 920 268" />
                      <path d="M 190 96 Q 310 66, 440 88 T 710 80 T 900 102" />
                    </g>

                    <g transform="translate(74, 64)" opacity="0.55">
                      <circle cx="0" cy="0" r="24" fill="none" stroke="#d9a441" strokeWidth="1" />
                      <circle cx="0" cy="0" r="16" fill="none" stroke="#d9a441" strokeWidth="0.7" strokeDasharray="2 3" />
                      <polygon points="0,-28 4,-6 0,-10 -4,-6" fill="#f6d98a" />
                      <polygon points="0,28 4,6 0,10 -4,6" fill="#d9a441" />
                      <polygon points="-28,0 -6,-4 -10,0 -6,4" fill="#d9a441" />
                      <polygon points="28,0 6,-4 10,0 6,4" fill="#d9a441" />
                      <circle cx="0" cy="0" r="3" fill="#ffe07a" />
                    </g>

                    {MAP_NODES.map((node, idx) => {
                      const st = computeKhanCompletion(idx, meta, currentLevel, phase, progressPct);
                      return (
                        <LandmarkGlyph
                          key={node.landmark}
                          kind={node.landmark}
                          x={node.x}
                          y={node.y}
                          active={st.unlocked}
                        />
                      );
                    })}

                    {SEGMENT_PATHS.map((d, idx) => {
                      const prevStatus = computeKhanCompletion(idx, meta, currentLevel, phase, progressPct);
                      const nextStatus = computeKhanCompletion(idx + 1, meta, currentLevel, phase, progressPct);
                      const pathLit = prevStatus.completed && nextStatus.unlocked;
                      const pathInProgress = prevStatus.unlocked && !prevStatus.completed && nextStatus.unlocked;

                      return (
                        <g key={d}>
                          <path
                            d={d}
                            fill="none"
                            stroke="rgba(217, 164, 65, 0.22)"
                            strokeWidth="4"
                            strokeDasharray="7 7"
                            strokeLinecap="round"
                          />
                          {(pathLit || pathInProgress) && (
                            <path
                              d={d}
                              fill="none"
                              stroke={pathLit ? 'url(#goldPathGrad)' : 'rgba(242, 193, 78, 0.55)'}
                              strokeWidth={pathLit ? '4.5' : '3'}
                              strokeLinecap="round"
                              filter={pathLit ? 'url(#mapNodeGlow)' : undefined}
                            />
                          )}
                        </g>
                      );
                    })}

                    {MAP_NODES.map((node, idx) => {
                      const region = getLocalizedRegion(REGIONS[idx], lang);
                      const { unlocked, completed, isCurrent, liveProgress } = computeKhanCompletion(
                        idx,
                        meta,
                        currentLevel,
                        phase,
                        progressPct
                      );
                      const isSelected = selectedIdx === idx;
                      const labelY = node.labelPos === 'top' ? node.y - 34 : node.y + 42;
                      const subLabelY = node.labelPos === 'top' ? node.y - 49 : node.y + 57;
                      const svgFontFamily = isEn
                        ? 'Cinzel, system-ui, sans-serif'
                        : 'Vazirmatn, Tahoma, sans-serif';

                      return (
                        <g
                          key={region.id}
                          role="button"
                          tabIndex={0}
                          aria-label={
                            isEn
                              ? `Trial ${idx + 1}: ${region.name}${completed ? ' — Cleared' : isCurrent ? ' — Active' : unlocked ? ' — Unlocked' : ' — Locked'}`
                              : `خوان ${idx + 1}: ${region.name}${completed ? ' — تکمیل‌شده' : isCurrent ? ' — در جریان' : unlocked ? ' — گشوده' : ' — قفل'}`
                          }
                          onClick={() => setSelectedIdx(idx)}
                          onMouseEnter={() => setHoveredIdx(idx)}
                          onMouseLeave={() => setHoveredIdx((prev) => (prev === idx ? null : prev))}
                          onFocus={() => setHoveredIdx(idx)}
                          onBlur={() => setHoveredIdx((prev) => (prev === idx ? null : prev))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedIdx(idx);
                            }
                          }}
                          className="cursor-pointer focus:outline-none"
                        >
                          {isSelected && (
                            <circle
                              cx={node.x}
                              cy={node.y}
                              r="30"
                              fill="none"
                              stroke="#7fe8ff"
                              strokeWidth="2"
                              strokeDasharray="5 4"
                            />
                          )}

                          {isCurrent && (
                            <circle
                              cx={node.x}
                              cy={node.y}
                              r="25"
                              fill="none"
                              stroke="#7fe8ff"
                              strokeWidth="2.5"
                              strokeDasharray={`${Math.round((liveProgress / 100) * 157)} 160`}
                              transform={`rotate(-90 ${node.x} ${node.y})`}
                            />
                          )}

                          <circle
                            cx={node.x}
                            cy={node.y}
                            r="20"
                            fill={
                              completed
                                ? '#d9a441'
                                : isCurrent
                                  ? '#16354d'
                                  : unlocked
                                    ? '#291c42'
                                    : '#130e1d'
                            }
                            stroke={
                              completed
                                ? '#fff2c2'
                                : isCurrent
                                  ? '#7fe8ff'
                                  : unlocked
                                    ? '#d9a441'
                                    : 'rgba(203,184,148,0.28)'
                            }
                            strokeWidth={isSelected ? '2.5' : '2'}
                            filter={completed || isCurrent ? 'url(#mapNodeGlow)' : undefined}
                          />

                          {completed ? (
                            <path
                              d={`M ${node.x - 7} ${node.y + 1} L ${node.x - 2} ${node.y + 6} L ${node.x + 8} ${node.y - 6}`}
                              fill="none"
                              stroke="#170e28"
                              strokeWidth="3"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          ) : !unlocked ? (
                            <g stroke="#8e7d9b" strokeWidth="1.6" fill="none">
                              <rect x={node.x - 5} y={node.y - 1} width="10" height="8" rx="1.5" />
                              <path d={`M ${node.x - 3} ${node.y - 1} V ${node.y - 4} A 3 3 0 0 1 ${node.x + 3} ${node.y - 4} V ${node.y - 1}`} />
                            </g>
                          ) : (
                            <text
                              x={node.x}
                              y={node.y + 5}
                              textAnchor="middle"
                              fontSize="14"
                              fontWeight="800"
                              fill={isCurrent ? '#9ceeff' : '#f6d98a'}
                              style={{ fontFamily: svgFontFamily }}
                            >
                              {isEn ? String(idx + 1) : PERSIAN_DIGITS[idx]}
                            </text>
                          )}

                          <text
                            x={node.x}
                            y={labelY}
                            textAnchor="middle"
                            fontSize={isEn ? '11' : '12.5'}
                            fontWeight="700"
                            fill={
                              isSelected
                                ? '#7fe8ff'
                                : unlocked
                                  ? '#f6e7c4'
                                  : 'rgba(203, 184, 148, 0.45)'
                            }
                            style={{ fontFamily: svgFontFamily }}
                          >
                            {region.name}
                          </text>

                          <text
                            x={node.x}
                            y={subLabelY}
                            textAnchor="middle"
                            fontSize="10"
                            fontWeight="600"
                            fill={
                              completed
                                ? '#9effc3'
                                : isCurrent
                                  ? '#7fe8ff'
                                  : unlocked
                                    ? '#cbb894'
                                    : 'rgba(203, 184, 148, 0.35)'
                            }
                            style={{ fontFamily: svgFontFamily }}
                          >
                            {completed
                              ? isEn
                                ? 'Cleared'
                                : 'فتح‌شده'
                              : isCurrent
                                ? isEn
                                  ? `Active · ${liveProgress}%`
                                  : `در جریان · ${formatNumber(liveProgress, lang)}%`
                                : unlocked
                                  ? isEn
                                    ? 'Ready'
                                    : 'آماده نبرد'
                                  : isEn
                                    ? 'Locked'
                                    : 'قفل'}
                          </text>
                        </g>
                      );
                    })}
                  </svg>

                  {/* Floating Epic Atmosphere Preview Badge for Hovered/Selected Khan */}
                  {(() => {
                    const focusIdx = hoveredIdx ?? selectedIdx;
                    const focusReg = getLocalizedRegion(REGIONS[focusIdx] ?? REGIONS[0], lang);
                    return (
                      <div
                        dir={isEn ? 'ltr' : 'rtl'}
                        className="pointer-events-none hidden items-center justify-between gap-3 border-t border-[#d9a441]/20 bg-[#120b1f]/88 px-3.5 py-2 text-start backdrop-blur-xs sm:flex"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 text-[11px]">
                            <span className="font-extrabold text-[#f6d98a]">
                              {trialNumberLabel(focusIdx)}: {focusReg.name}
                            </span>
                            <span className="text-[#cbb894]/50">·</span>
                            <span className="font-semibold text-[#7fe8ff]">
                              {focusReg.atmosphereMood}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-[#e7d7b4]/90">
                            {focusReg.epicAtmosphere}
                          </p>
                        </div>
                        <span className="shrink-0 text-[10px] font-semibold text-[#cbb894]">
                          {hoveredIdx !== null
                            ? isEn
                              ? 'Previewing Trial'
                              : 'پیش‌نمایش خوان'
                            : isEn
                              ? 'Selected Trial'
                              : 'خوان انتخاب‌شده'}
                        </span>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Selected Khan Details & Actions */}
              <div className="bg-[#160f26] px-5 py-4 sm:px-6 sm:py-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                      <span className="inline-flex items-center gap-1 text-[#f6d98a]">
                        {selStatus.completed ? (
                          <Check className="h-3.5 w-3.5 text-[#9effc3]" />
                        ) : selStatus.isCurrent ? (
                          <MapPin className="h-3.5 w-3.5 text-[#7fe8ff]" />
                        ) : selStatus.unlocked ? (
                          <Compass className="h-3.5 w-3.5 text-[#f6d98a]" />
                        ) : (
                          <Lock className="h-3.5 w-3.5 text-[#9c8c9e]" />
                        )}
                        <span>
                          {selStatus.completed
                            ? isEn
                              ? 'Completed'
                              : 'تکمیل‌شده'
                            : selStatus.isCurrent
                              ? isEn
                                ? `Current Location (${selStatus.liveProgress}%)`
                                : `موقعیت کنونی (${formatNumber(selStatus.liveProgress, lang)}%)`
                              : selStatus.unlocked
                                ? isEn
                                  ? 'Unlocked'
                                  : 'گشوده‌شده'
                                : isEn
                                  ? 'Locked · Clear previous trial'
                                  : 'قفل · پیش‌تر را فتح کنید'}
                        </span>
                      </span>
                      <span className="text-[#cbb894]/60" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#cbb894]">{selRegion.biomeLabel}</span>
                      <span className="text-[#cbb894]/60" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#9ceeff]">{selRegion.atmosphereMood}</span>
                    </div>

                    <h3 className="mt-1 text-base font-extrabold text-[#f6d98a] sm:text-lg">
                      {trialNumberLabel(selectedIdx)}: {selRegion.name}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#f5e6c4] sm:text-sm sm:leading-7">
                      {selRegion.epicAtmosphere}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#cbb894] sm:leading-6">
                      {selRegion.chronicle}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        soundEngine.say(`${selRegion.name}. ${selRegion.chronicle}`, 'narrator', true, {
                          interrupt: true,
                        })
                      }
                      className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#d9a441]/30 bg-[#23173e] px-3 py-2 text-xs font-semibold text-[#f6d98a] transition-colors hover:bg-[#312154]"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>{isEn ? 'Hear Lore' : 'شنیدن روایت'}</span>
                    </button>

                    {selStatus.completed && (
                      <button
                        type="button"
                        onClick={() => onStartTimeAttack(selectedIdx)}
                        className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#7fe8ff]/45 bg-[#122444] px-3 py-2 text-xs font-bold text-[#9ceeff] transition-colors hover:bg-[#1a3461]"
                      >
                        <Timer className="h-3.5 w-3.5" />
                        <span>{isEn ? 'Time Attack' : 'سرعت‌دو'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={!selStatus.unlocked}
                      onClick={() => {
                        if (selStatus.isCurrent) {
                          onClose();
                        } else {
                          onTravel(selectedIdx);
                        }
                      }}
                      className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-extrabold transition-colors ${
                        selStatus.unlocked
                          ? 'bg-[#d9a441] text-[#170e28] hover:bg-[#eab956]'
                          : 'cursor-not-allowed bg-white/10 text-[#9c8c9e]'
                      }`}
                    >
                      <Compass className="h-3.5 w-3.5" />
                      <span>
                        {!selStatus.unlocked
                          ? isEn
                            ? 'Locked'
                            : 'قفل است'
                          : selStatus.isCurrent
                            ? isEn
                              ? 'Resume Battle'
                              : 'ادامه نبرد کنونی'
                            : isEn
                              ? 'Travel to Trial'
                              : 'سفر به این خوان'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* 4-Column Khan Mastery Strip */}
                <div className="mt-4 grid grid-cols-2 gap-4 border-t border-[#d9a441]/15 pt-4 text-xs sm:grid-cols-4">
                  <div>
                    <p className="text-[11px] text-[#cbb894]">
                      {isEn ? 'Trial Guardian' : 'نگهبان خوان'}
                    </p>
                    <p className="mt-0.5 font-bold text-[#f5e6c4]">
                      {selRegion.bossName || (isEn ? 'None' : 'ندارد')}
                    </p>
                    <p
                      className={`mt-0.5 text-[11px] ${
                        selStatus.completed ? 'text-[#9effc3]' : 'text-[#f6c453]/85'
                      }`}
                    >
                      {selStatus.completed
                        ? isEn
                          ? 'Defeated'
                          : 'شکست‌خورده'
                        : isEn
                          ? 'Awaiting Battle'
                          : 'در کمین نبرد'}
                    </p>
                  </div>

                  <div>
                    <p className="text-[11px] text-[#cbb894]">
                      {isEn ? 'Ancient Shards' : 'قطعات باستانی'}
                    </p>
                    <p className="mt-0.5 tabular-nums font-bold text-[#7fe8ff]">
                      {isEn
                        ? `${formatNumber(selFoundShards, lang)} of ${formatNumber(selShards.length, lang)}`
                        : `${formatNumber(selFoundShards, lang)} از ${formatNumber(selShards.length, lang)}`}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#cbb894]">
                      {isEn ? 'For Royal Forge upgrades' : 'برای ارتقای آهنگری'}
                    </p>
                  </div>

                  <div>
                    <p className="text-[11px] text-[#cbb894]">
                      {isEn ? 'Steles & Relic' : 'کتیبه‌ها و گنجینه'}
                    </p>
                    <p className="mt-0.5 tabular-nums font-bold text-[#f5e6c4]">
                      {formatNumber(selFoundSteles, lang)}/{formatNumber(selSteles.length, lang)}{' '}
                      {isEn ? 'Steles' : 'کتیبه'}
                    </p>
                    <p className={`mt-0.5 text-[11px] ${selRelicFound ? 'text-[#9effc3]' : 'text-[#cbb894]'}`}>
                      {selRelicFound
                        ? isEn
                          ? `Found: ${selRelic.title}`
                          : `یافته: ${selRelic.title}`
                        : isEn
                          ? 'Secret relic hidden here'
                          : 'گنجینه پنهان در مرحله'}
                    </p>
                  </div>

                  <div>
                    <p className="text-[11px] text-[#cbb894]">
                      {isEn ? 'Puzzle & Companions' : 'آزمون و یاران'}
                    </p>
                    <p className={`mt-0.5 font-bold ${selPuzzleSolved ? 'text-[#9effc3]' : 'text-[#f5e6c4]'}`}>
                      {selPuzzle
                        ? selPuzzleSolved
                          ? isEn
                            ? 'Trial Solved'
                            : 'آزمون حل‌شده'
                          : isEn
                            ? 'Trial Awaiting'
                            : 'آزمون در انتظار'
                        : isEn
                          ? 'No Trial'
                          : 'بدون آزمون'}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-[#cbb894]">
                      {selQuest
                        ? isEn
                          ? `Quest: ${selQuestStatus === 'completed' ? 'Completed' : selQuestStatus === 'active' ? 'Active' : 'Undiscovered'}`
                          : `مأموریت: ${selQuestStatus === 'completed' ? 'تکمیل' : selQuestStatus === 'active' ? 'فعال' : 'ناشناخته'}`
                        : selCompanions
                          ? isEn
                            ? `Allies: ${selCompanions}`
                            : `دیدار: ${selCompanions}`
                          : isEn
                            ? 'Main Campaign Path'
                            : 'مسیر اصلی نبرد'}
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        <div
          aria-hidden="true"
          className="hidden w-3.5 shrink-0 border-s border-[#f6d98a]/30 bg-gradient-to-l from-[#5a3b14] via-[#c79238] to-[#422a0d] sm:block"
        />
      </div>
    </div>
  );
};
