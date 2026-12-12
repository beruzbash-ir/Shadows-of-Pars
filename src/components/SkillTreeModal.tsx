import React, { useMemo, useState } from 'react';
import { Check, Lock, RotateCcw, Shield, Sparkles, X } from 'lucide-react';
import {
  SKILL_BRANCH_INFO,
  SKILL_TREE_NODES,
  computeSkillBonuses,
  getSkillById,
  getTotalSpentSkillXp,
  type SkillBranchId,
  type SkillNodeDef,
} from '../game/skills';
import type { MetaProgress } from '../game/types';
import {
  formatNumber,
  getLocalizedSkillBranch,
  getLocalizedSkillNode,
  getLocalizedSkillUnlockStatus,
  useLanguage,
} from '../i18n';

interface SkillTreeModalProps {
  open: boolean;
  meta: MetaProgress;
  onUnlockSkill: (skillId: string) => void;
  onResetSkills: () => void;
  onClose: () => void;
}

const BRANCHES: SkillBranchId[] = ['sword', 'mace', 'bow', 'defense'];

const BranchEmblem: React.FC<{ branch: SkillBranchId; color: string }> = ({ branch, color }) => {
  if (branch === 'sword') {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5 shrink-0"
        fill="none"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M19 3L9 13" />
        <path d="M20 4L14 10" />
        <path d="M7 11L13 17" />
        <path d="M5 19L9 15" />
        <path d="M4 20L6 18" />
      </svg>
    );
  }
  if (branch === 'mace') {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5 shrink-0"
        fill="none"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="15" cy="9" r="4.5" />
        <path d="M15 3V4.5M15 13.5V15M9 9H10.5M19.5 9H21M11.8 5.8L12.8 6.8M17.2 11.2L18.2 12.2M18.2 5.8L17.2 6.8" />
        <path d="M11.8 12.2L4.5 19.5" />
      </svg>
    );
  }
  if (branch === 'defense') {
    return <Shield className="h-5 w-5 shrink-0" style={{ color }} />;
  }
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5 shrink-0"
      fill="none"
      stroke={color}
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 19C7 11 11 7 19 5" />
      <path d="M5 19L19 5" />
      <path d="M14 5H19V10" />
    </svg>
  );
};

export const SkillTreeModal: React.FC<SkillTreeModalProps> = ({
  open,
  meta,
  onUnlockSkill,
  onResetSkills,
  onClose,
}) => {
  const lang = useLanguage();
  const isEn = lang === 'en';

  const [selectedId, setSelectedId] = useState<string>('sw_swift');
  const [activeBranchTab, setActiveBranchTab] = useState<SkillBranchId>('sword');

  const unlockedSet = useMemo(() => new Set(meta.unlockedSkills ?? []), [meta.unlockedSkills]);
  const spentXp = useMemo(() => getTotalSpentSkillXp(meta.unlockedSkills ?? []), [meta.unlockedSkills]);
  const bonuses = useMemo(() => computeSkillBonuses(meta.unlockedSkills ?? []), [meta.unlockedSkills]);

  if (!open) return null;

  const heroLevel = meta.heroLevel ?? 1;
  const rawSelectedNode: SkillNodeDef = getSkillById(selectedId) ?? SKILL_TREE_NODES[0];
  const selectedNode = getLocalizedSkillNode(rawSelectedNode, lang);
  const selectedUnlocked = unlockedSet.has(selectedNode.id);
  const selectedCheck = getLocalizedSkillUnlockStatus(
    selectedNode.id,
    meta.unlockedSkills ?? [],
    meta.skillXp ?? 0,
    heroLevel,
    lang
  );
  const selectedBranchInfo = getLocalizedSkillBranch(SKILL_BRANCH_INFO[selectedNode.branch], lang);

  const renderBranchTree = (branch: SkillBranchId) => {
    const info = getLocalizedSkillBranch(SKILL_BRANCH_INFO[branch], lang);
    const nodes = SKILL_TREE_NODES.filter((n) => n.branch === branch).map((n) =>
      getLocalizedSkillNode(n, lang)
    );
    const tier1 = nodes.find((n) => n.tier === 1)!;
    const tier2Left = nodes.find((n) => n.tier === 2 && n.slot === 'left')!;
    const tier2Right = nodes.find((n) => n.tier === 2 && n.slot === 'right')!;
    const tier3Left = nodes.find((n) => n.tier === 3 && n.slot === 'left')!;
    const tier3Right = nodes.find((n) => n.tier === 3 && n.slot === 'right')!;
    const tier4 = nodes.find((n) => n.tier === 4)!;
    const unlockedCount = nodes.filter((n) => unlockedSet.has(n.id)).length;

    const edgeColor = (fromUnlocked: boolean, toUnlocked: boolean) => {
      if (fromUnlocked && toUnlocked) return info.accentColor;
      if (fromUnlocked) return 'rgba(246,217,138,0.52)';
      return 'rgba(217,164,65,0.18)';
    };

    const renderNodeCard = (node: SkillNodeDef) => {
      const isUnlocked = unlockedSet.has(node.id);
      const check = getLocalizedSkillUnlockStatus(
        node.id,
        meta.unlockedSkills ?? [],
        meta.skillXp ?? 0,
        heroLevel,
        lang
      );
      const isSelected = selectedNode.id === node.id;

      return (
        <button
          key={node.id}
          type="button"
          onClick={() => {
            setSelectedId(node.id);
            setActiveBranchTab(node.branch);
          }}
          className={`group relative z-10 flex w-full flex-col items-start rounded-xl border p-2.5 text-start transition-all ${
            isSelected ? 'ring-2 ring-[#f6d98a]/85' : ''
          } ${
            isUnlocked
              ? 'border-[#d9a441]/65 bg-[#261a44] shadow-[0_0_20px_rgba(217,164,65,0.14)]'
              : check.ok
                ? 'border-[#7fe8a8]/55 bg-[#1b1936] hover:bg-[#232248]'
                : 'border-[#d9a441]/18 bg-[#120c21]/92 opacity-85 hover:opacity-100'
          }`}
        >
          <div className="flex w-full items-center justify-between gap-1.5">
            <span
              className="text-xs font-extrabold leading-tight"
              style={{ color: isUnlocked ? node.accentColor : check.ok ? '#f5e6c4' : '#cbb894' }}
            >
              {node.name}
            </span>
            {isUnlocked ? (
              <Check className="h-3.5 w-3.5 shrink-0 text-[#7fe8a8]" />
            ) : check.ok ? (
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#f6d98a]" />
            ) : (
              <Lock className="h-3.5 w-3.5 shrink-0 text-[#cbb894]/60" />
            )}
          </div>
          <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-[#e7d7b4]/85">
            {node.effectSummary}
          </p>
          <div className="mt-2 flex w-full items-center justify-between gap-2 border-t border-white/8 pt-1.5 text-[10px] font-bold">
            <span
              className={
                isUnlocked ? 'text-[#7fe8a8]' : check.ok ? 'text-[#f6d98a]' : 'text-[#cbb894]/70'
              }
            >
              {isUnlocked
                ? isEn
                  ? 'Unlocked'
                  : 'آموخته شد'
                : check.ok
                  ? isEn
                    ? 'Ready'
                    : 'آماده ارتقا'
                  : isEn
                    ? 'Locked'
                    : 'قفل'}
            </span>
            {!isUnlocked && (
              <span className="tabular-nums text-[#9ceeff]">
                {formatNumber(node.costXp, lang)} XP
                {(node.minHeroLevel ?? 1) > 1
                  ? isEn
                    ? ` · Lv.${formatNumber(node.minHeroLevel ?? 1, lang)}`
                    : ` · س ${formatNumber(node.minHeroLevel ?? 1, lang)}`
                  : ''}
              </span>
            )}
          </div>
        </button>
      );
    };

    const tier2Pair = isEn ? [tier2Left, tier2Right] : [tier2Right, tier2Left];
    const tier3Pair = isEn ? [tier3Left, tier3Right] : [tier3Right, tier3Left];

    return (
      <section
        key={branch}
        className="flex flex-col rounded-xl border border-[#d9a441]/24 bg-[#120b22]/88 p-3.5"
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#d9a441]/15 pb-2.5">
          <div className="flex items-center gap-2">
            <BranchEmblem branch={branch} color={info.accentColor} />
            <div>
              <h3 className="text-sm font-extrabold" style={{ color: info.accentColor }}>
                {info.title}
              </h3>
              <p className="text-[11px] text-[#cbb894]/85">{info.subtitle}</p>
            </div>
          </div>
          <span className="shrink-0 tabular-nums text-xs font-bold text-[#f5e6c4]">
            {formatNumber(unlockedCount, lang)}/{formatNumber(nodes.length, lang)}
          </span>
        </div>

        <div className="relative mt-3 flex flex-1 flex-col justify-between gap-4 py-1">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {/* T1 -> T2L / T2R (x=25 left, x=75 right visually in both RTL and LTR) */}
            <line
              x1="50"
              y1="11"
              x2="25"
              y2="36"
              stroke={edgeColor(unlockedSet.has(tier1.id), unlockedSet.has(tier2Left.id))}
              strokeWidth="1.5"
              strokeDasharray={unlockedSet.has(tier1.id) ? undefined : '2.2 2.2'}
            />
            <line
              x1="50"
              y1="11"
              x2="75"
              y2="36"
              stroke={edgeColor(unlockedSet.has(tier1.id), unlockedSet.has(tier2Right.id))}
              strokeWidth="1.5"
              strokeDasharray={unlockedSet.has(tier1.id) ? undefined : '2.2 2.2'}
            />
            {/* T2 -> T3 */}
            <line
              x1="25"
              y1="40"
              x2="25"
              y2="62"
              stroke={edgeColor(unlockedSet.has(tier2Left.id), unlockedSet.has(tier3Left.id))}
              strokeWidth="1.5"
              strokeDasharray={unlockedSet.has(tier2Left.id) ? undefined : '2.2 2.2'}
            />
            <line
              x1="75"
              y1="40"
              x2="75"
              y2="62"
              stroke={edgeColor(unlockedSet.has(tier2Right.id), unlockedSet.has(tier3Right.id))}
              strokeWidth="1.5"
              strokeDasharray={unlockedSet.has(tier2Right.id) ? undefined : '2.2 2.2'}
            />
            {/* T3 -> T4 Capstone */}
            <line
              x1="25"
              y1="66"
              x2="50"
              y2="88"
              stroke={edgeColor(unlockedSet.has(tier3Left.id), unlockedSet.has(tier4.id))}
              strokeWidth="1.5"
              strokeDasharray={unlockedSet.has(tier3Left.id) ? undefined : '2.2 2.2'}
            />
            <line
              x1="75"
              y1="66"
              x2="50"
              y2="88"
              stroke={edgeColor(unlockedSet.has(tier3Right.id), unlockedSet.has(tier4.id))}
              strokeWidth="1.5"
              strokeDasharray={unlockedSet.has(tier3Right.id) ? undefined : '2.2 2.2'}
            />
          </svg>

          {/* Tier 1 */}
          <div className="mx-auto w-[78%]">{renderNodeCard(tier1)}</div>

          {/* Tier 2 */}
          <div className="grid grid-cols-2 gap-2.5">
            {tier2Pair.map((n) => (
              <div key={n.id}>{renderNodeCard(n)}</div>
            ))}
          </div>

          {/* Tier 3 */}
          <div className="grid grid-cols-2 gap-2.5">
            {tier3Pair.map((n) => (
              <div key={n.id}>{renderNodeCard(n)}</div>
            ))}
          </div>

          {/* Tier 4 Capstone */}
          <div className="mx-auto w-[84%]">{renderNodeCard(tier4)}</div>
        </div>
      </section>
    );
  };

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-4 backdrop-blur-sm"
      role="dialog"
      aria-label={isEn ? 'Ancient Skill Tree' : 'درخت مهارت‌های باستانی'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-6xl overflow-y-auto rounded-2xl border border-[#d9a441]/35 bg-[#160f28] p-4 text-[#f5e6c4] shadow-2xl sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#d9a441]/15 pb-4">
          <div>
            <h2 className="text-xl font-extrabold text-[#f6d98a]">
              {isEn
                ? 'Ancient Skill Tree (24 Martial Arts)'
                : 'درخت مهارت‌های باستانی (۲۴ فن رزمی)'}
            </h2>
            <p className="mt-1 text-xs text-[#cbb894]">
              {isEn
                ? 'Spend battle XP across Sword, Mace, Bow, and Shield & Farr branches to awaken deadly combat arts.'
                : 'امتیاز تجربهٔ نبردها را در ۴ شاخهٔ شمشیر، گرز، کمان و سپر و فرّ خرج کنید تا فنون ویژه و پایداری در هفت‌خوان بیدار شود.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl border border-[#9ceeff]/35 bg-[#111c33] px-3.5 py-1.5 text-xs">
              <span className="text-[#cbb894]">
                {isEn ? 'Available XP: ' : 'امتیاز قابل خرج: '}
              </span>
              <strong className="tabular-nums text-sm font-extrabold text-[#9ceeff]">
                {formatNumber(meta.skillXp ?? 0, lang)}
              </strong>
              <span className="ms-2 border-s border-white/10 ps-2 text-[#cbb894]">
                {isEn ? 'Lv: ' : 'سطح: '}
                <strong className="tabular-nums text-[#f6d98a]">
                  {formatNumber(heroLevel, lang)}
                </strong>
              </span>
              <span className="ms-2 border-s border-white/10 ps-2 text-[#cbb894]">
                {isEn ? 'Learned: ' : 'آموخته: '}
                <strong className="tabular-nums text-[#7fe8a8]">
                  {formatNumber((meta.unlockedSkills ?? []).length, lang)}/
                  {formatNumber(SKILL_TREE_NODES.length, lang)}
                </strong>
              </span>
            </div>

            {(meta.unlockedSkills ?? []).length > 0 && (
              <button
                type="button"
                onClick={onResetSkills}
                className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#d9a441]/35 bg-[#23173e] px-3 py-1.5 text-xs font-bold text-[#f6d98a] transition-colors hover:bg-[#312154]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>
                  {isEn
                    ? `Reset (+${formatNumber(spentXp, lang)})`
                    : `بازگردانی (+${formatNumber(spentXp, lang)})`}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label={isEn ? 'Close' : 'بستن'}
              className="rounded-lg p-1.5 text-[#cbb894] transition-colors hover:bg-white/5 hover:text-[#f6d98a]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Mobile / compact branch selector */}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:hidden">
          {BRANCHES.map((b) => {
            const info = getLocalizedSkillBranch(SKILL_BRANCH_INFO[b], lang);
            const active = activeBranchTab === b;
            const branchLabel = isEn
              ? b === 'sword'
                ? 'Sword'
                : b === 'mace'
                  ? 'Mace'
                  : b === 'bow'
                    ? 'Bow'
                    : 'Shield & Farr'
              : b === 'sword'
                ? 'شمشیر'
                : b === 'mace'
                  ? 'گرز'
                  : b === 'bow'
                    ? 'کمان'
                    : 'سپر و فرّ';
            return (
              <button
                key={b}
                type="button"
                onClick={() => setActiveBranchTab(b)}
                className={`flex min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-2 py-2 text-xs font-bold transition-colors ${
                  active
                    ? 'border-[#d9a441] bg-[#2a1d48] text-[#f6d98a]'
                    : 'border-[#d9a441]/20 bg-[#120b22] text-[#cbb894]'
                }`}
              >
                <BranchEmblem branch={b} color={info.accentColor} />
                <span>{branchLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Desktop 2x2 comfortable branching view */}
        <div className="mt-4 hidden gap-4 lg:grid lg:grid-cols-2">
          {BRANCHES.map((b) => renderBranchTree(b))}
        </div>

        {/* Mobile active branch view */}
        <div className="mt-3 lg:hidden">{renderBranchTree(activeBranchTab)}</div>

        {/* Selected skill details & Unlock bar */}
        <div className="mt-4 flex flex-col justify-between gap-4 rounded-xl border border-[#d9a441]/30 bg-[#1d1333] p-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold" style={{ color: selectedBranchInfo.accentColor }}>
                {selectedBranchInfo.title}
              </span>
              <span className="text-[#cbb894]/60">·</span>
              <span className="text-[#cbb894]">
                {isEn
                  ? `Tier ${formatNumber(selectedNode.tier, lang)}`
                  : `ردیف ${formatNumber(selectedNode.tier, lang)}`}
              </span>
              {(selectedNode.minHeroLevel ?? 1) > 1 && (
                <>
                  <span className="text-[#cbb894]/60">·</span>
                  <span
                    className={
                      heroLevel >= (selectedNode.minHeroLevel ?? 1)
                        ? 'text-[#7fe8a8]'
                        : 'text-[#ff9f6a]'
                    }
                  >
                    {isEn
                      ? `Requires Warrior Lv. ${formatNumber(selectedNode.minHeroLevel ?? 1, lang)}`
                      : `نیاز به سطح رزمنده ${formatNumber(selectedNode.minHeroLevel ?? 1, lang)}`}
                  </span>
                </>
              )}
            </div>
            <h4 className="mt-1 text-base font-extrabold text-[#f6d98a]">
              {selectedNode.name}{' '}
              <span className="text-xs font-normal text-[#cbb894]">— {selectedNode.subtitle}</span>
            </h4>
            <p className="mt-1.5 text-xs font-bold text-[#7fe8a8]">{selectedNode.effectSummary}</p>
            <p className="mt-1 text-xs leading-5 text-[#e7d7b4]/85">{selectedNode.description}</p>
          </div>

          <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
            {selectedUnlocked ? (
              <div className="whitespace-nowrap rounded-lg border border-[#7fe8a8]/45 bg-[#132b24] px-4 py-2 text-center text-xs font-extrabold text-[#7fe8a8]">
                {isEn ? 'Skill Learned' : 'این مهارت آموخته شده است'}
              </div>
            ) : (
              <button
                type="button"
                disabled={!selectedCheck.ok}
                onClick={() => onUnlockSkill(selectedNode.id)}
                className="min-h-[42px] whitespace-nowrap rounded-lg bg-[#d9a441] px-5 py-2.5 text-xs font-extrabold text-[#170e28] transition-colors hover:bg-[#eab956] disabled:cursor-not-allowed disabled:bg-[#2c2146] disabled:text-[#cbb894]/70"
              >
                {selectedCheck.ok
                  ? isEn
                    ? `Unlock Skill (${formatNumber(selectedNode.costXp, lang)} XP)`
                    : `آموختن مهارت (${formatNumber(selectedNode.costXp, lang)} تجربه)`
                  : selectedCheck.reason}
              </button>
            )}
          </div>
        </div>

        {/* Active bonuses strip */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[#d9a441]/12 pt-3 text-[11px] text-[#cbb894]">
          <span className="font-bold text-[#f6d98a]">
            {isEn ? 'Active Skill Bonuses:' : 'دستاوردهای فعال فعلی:'}
          </span>
          <span className="tabular-nums">
            {isEn ? 'Sword Speed' : 'سرعت شمشیر'}:{' '}
            {formatNumber(Math.round(bonuses.swordSpeedMult * 100), lang)}%
          </span>
          <span className="tabular-nums">
            {isEn ? 'Sword Crit' : 'بحرانی شمشیر'}:{' '}
            {formatNumber(Math.round(bonuses.swordCritChance * 100), lang)}%
          </span>
          <span className="tabular-nums">
            {isEn ? 'Mace Speed' : 'سرعت گرز'}:{' '}
            {formatNumber(Math.round(bonuses.maceSpeedMult * 100), lang)}%
          </span>
          <span className="tabular-nums">
            {isEn ? 'Mace Stun' : 'گیج‌سازی گرز'}:{' '}
            {formatNumber(Math.round(bonuses.maceStunChance * 100), lang)}%
          </span>
          <span className="tabular-nums">
            {isEn ? 'Arrow Pierce' : 'نفوذ تیر'}: +{formatNumber(bonuses.bowPierceCount, lang)}
          </span>
          <span className="tabular-nums text-[#7fe8a8]">
            {isEn ? 'Skill HP' : 'جان مهارت‌ها'}: +{formatNumber(bonuses.fortitudeMaxHp, lang)}
          </span>
          <span className="tabular-nums text-[#7fe8a8]">
            {isEn ? 'Dash Cooldown' : 'کاهش انتظار دَش'}: -{formatNumber(bonuses.dashCdReduction, lang)}{' '}
            {isEn ? 'ticks' : 'تیک'}
          </span>
        </div>
      </div>
    </div>
  );
};
