import type { StageUpgradeKey, StageUpgrades } from './types';

export interface StageUpgradeDef {
  key: StageUpgradeKey;
  title: string;
  subtitle: string;
  effectPerRank: string;
  maxRank: number;
  costs: readonly number[];
}

export const DEFAULT_STAGE_UPGRADES: StageUpgrades = {
  health: 0,
  damage: 0,
  dash: 0,
  simurgh: 0,
};

export const STAGE_UPGRADE_DEFS: ReadonlyArray<StageUpgradeDef> = [
  {
    key: 'health',
    title: 'تاب‌آوری پهلوانی',
    subtitle: 'بازیابی جان و افزایش توان معجون‌های سلامتی در نبردها',
    effectPerRank: '+۲۰٪ سرعت بازیابی نیرو و +۱ شفا در هر ارتقا',
    maxRank: 5,
    costs: [3, 5, 7, 10, 14],
  },
  {
    key: 'damage',
    title: 'تیغِ فرّه‌مند',
    subtitle: 'تقویت برش شمشیر، گرز و ضربهٔ سنگین سپرشکن',
    effectPerRank: '+۱ آسیب پایه به ازای هر رتبه',
    maxRank: 5,
    costs: [3, 5, 8, 11, 15],
  },
  {
    key: 'dash',
    title: 'شتابِ تندگذر',
    subtitle: 'کاهش زمان بازیابی دَش برای گذر پی‌درپی از تله‌ها',
    effectPerRank: 'کاهش ۱۲٪ زمان انتظار دَش در هر رتبه',
    maxRank: 5,
    costs: [2, 4, 6, 9, 12],
  },
  {
    key: 'simurgh',
    title: 'فَرّ سیمرغ',
    subtitle: 'تقویت موج آتش زرین سیمرغ و شارژ سریع‌تر نوار نور',
    effectPerRank: '+۲۵٪ توان و سرعت شارژ موج سیمرغ',
    maxRank: 5,
    costs: [3, 5, 8, 12, 16],
  },
];

export function normalizeStageUpgrades(raw?: Partial<StageUpgrades> | null): StageUpgrades {
  const clampRank = (v: unknown) => {
    const n = typeof v === 'number' && Number.isFinite(v) ? Math.floor(v) : 0;
    return Math.max(0, Math.min(5, n));
  };
  return {
    health: clampRank(raw?.health),
    damage: clampRank(raw?.damage),
    dash: clampRank(raw?.dash),
    simurgh: clampRank(raw?.simurgh),
  };
}

export function getStageUpgradeNextCost(key: StageUpgradeKey, currentRank: number): number | null {
  const def = STAGE_UPGRADE_DEFS.find((d) => d.key === key);
  if (!def || currentRank >= def.maxRank) return null;
  return def.costs[currentRank] ?? null;
}

export function getEffectiveDashCooldown(dashRank: number, skillCdBonus = 0): number {
  const rankTable = [32, 28, 24, 21, 18, 15];
  const base = rankTable[Math.max(0, Math.min(5, dashRank))] ?? 32;
  return Math.max(12, base - skillCdBonus);
}

export function getSimurghPowerMultiplier(simurghRank: number): number {
  return 1 + Math.max(0, Math.min(5, simurghRank)) * 0.25;
}
