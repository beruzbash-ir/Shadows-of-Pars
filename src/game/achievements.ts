import type {
  AchievementCategory,
  AchievementDef,
  AchievementRarity,
  MetaProgress,
} from './types';
import { ANCIENT_SHARDS, WEAPON_TIERS } from './weapons';

export const CATEGORY_LABELS: Record<AchievementCategory, string> = {
  combat: 'نبرد و دلاوری',
  exploration: 'کاوش و باستان‌شناسی',
  mastery: 'مهارت و آهنگری',
  story: 'اسطوره و سرنوشت',
};

export const RARITY_META: Record<
  AchievementRarity,
  { label: string; color: string; border: string; glow: string }
> = {
  bronze: {
    label: 'برنزی',
    color: '#e2a36b',
    border: 'rgba(226, 163, 107, 0.45)',
    glow: 'rgba(226, 163, 107, 0.16)',
  },
  silver: {
    label: 'سیمین',
    color: '#cbd5f5',
    border: 'rgba(203, 213, 245, 0.5)',
    glow: 'rgba(203, 213, 245, 0.18)',
  },
  gold: {
    label: 'زرین',
    color: '#f6c453',
    border: 'rgba(246, 196, 83, 0.55)',
    glow: 'rgba(246, 196, 83, 0.22)',
  },
  mythic: {
    label: 'فرّ کیانی',
    color: '#7fe8ff',
    border: 'rgba(127, 232, 255, 0.6)',
    glow: 'rgba(127, 232, 255, 0.24)',
  },
};

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'untouched-warrior',
    title: 'جنگجوی بی‌گزند',
    description: '۶ دشمن را پیاپی بدون دریافت هیچ آسیبی از پای درآورید.',
    category: 'combat',
    rarity: 'silver',
    target: 6,
  },
  {
    id: 'flawless-stage',
    title: 'پاک‌نهادِ هفت‌خوان',
    description: 'یک مرحلهٔ کامل را بدون دریافت حتی یک ضربه یا سقوط به پایان برسانید.',
    category: 'combat',
    rarity: 'gold',
  },
  {
    id: 'flawless-boss',
    title: 'شیرِ بی‌خراش',
    description: 'یکی از فرمانروایان تاریکی (باس‌ها) را بدون دریافت آسیب شکست دهید.',
    category: 'combat',
    rarity: 'mythic',
  },
  {
    id: 'combo-master',
    title: 'توفان شمشیر',
    description: 'در گرماگرم نبرد به زنجیرهٔ ضربهٔ (Combo) ۷ یا بیشتر دست یابید.',
    category: 'combat',
    rarity: 'silver',
    target: 7,
  },
  {
    id: 'parry-master',
    title: 'سپرِ فرّ ایزدی',
    description: '۵ حملهٔ دشمنان را با ضدحملهٔ به‌موقع (Parry) دفع کنید.',
    category: 'combat',
    rarity: 'silver',
    target: 5,
  },
  {
    id: 'shadow-slayer',
    title: 'شکارچی سپاه سایه',
    description: '۲۵ دشمن از نیروهای تاریکی را در سرزمین‌های پارس شکست دهید.',
    category: 'combat',
    rarity: 'bronze',
    target: 25,
  },
  {
    id: 'first-shard',
    title: 'جویندهٔ قطعات باستانی',
    description: 'نخستین قطعهٔ باستانی پراکنده در خرابه‌های پارس را بیابید.',
    category: 'exploration',
    rarity: 'bronze',
    target: 1,
  },
  {
    id: 'shard-collector-5',
    title: 'گنج‌یاب پارسه',
    description: '۵ قطعهٔ باستانی پنهان را از مناطق مختلف جمع‌آوری کنید.',
    category: 'exploration',
    rarity: 'silver',
    target: 5,
  },
  {
    id: 'shard-collector-all',
    title: 'نگهبان میراث کیانی',
    description: `تمامی ${ANCIENT_SHARDS.length} قطعهٔ باستانی ایران‌زمین را کشف و جمع‌آوری کنید.`,
    category: 'exploration',
    rarity: 'mythic',
    target: ANCIENT_SHARDS.length,
  },
  {
    id: 'first-wall-break',
    title: 'مهندس پل‌های کهن',
    description: 'نخستین ستون باستانی پل‌ساز را فرو بریزید تا گذرگاه دره گشوده شود.',
    category: 'exploration',
    rarity: 'bronze',
    target: 1,
  },
  {
    id: 'wall-breaker-3',
    title: 'کوبندهٔ ستون‌های دره',
    description: '۳ ستون پل‌ساز باستانی را بر فراز دره‌ها فرو افکنید.',
    category: 'exploration',
    rarity: 'silver',
    target: 3,
  },
  {
    id: 'lore-scholar',
    title: 'دبیرِ کتیبه‌های میخی',
    description: 'دست‌کم ۴ کتیبهٔ باستانی را در سرزمین‌های پارس کشف و بازخوانی کنید.',
    category: 'exploration',
    rarity: 'gold',
    target: 4,
  },
  {
    id: 'weapon-tier-1',
    title: 'شاگرد کورهٔ قارن',
    description: 'نخستین ارتقای شمشیر خود را در آهنگری کیانی انجام دهید.',
    category: 'mastery',
    rarity: 'bronze',
  },
  {
    id: 'weapon-max',
    title: 'تیغِ جاودان',
    description: `سلاح خود را تا بالاترین ردهٔ افسانه‌ای (${WEAPON_TIERS[WEAPON_TIERS.length - 1].name}) ارتقا دهید.`,
    category: 'mastery',
    rarity: 'mythic',
  },
  {
    id: 'boss-defeat-0',
    title: 'فاتح تالار صدستون',
    description: 'دیو سپید، نگهبان نخستین را در ویرانه‌های تخت جمشید شکست دهید.',
    category: 'story',
    rarity: 'silver',
  },
  {
    id: 'boss-defeat-4',
    title: 'شکارچی سراب لوت',
    description: 'عقرب‌شاهِ سراب را در پایان شنزارهای کویر لوت شکست دهید.',
    category: 'story',
    rarity: 'silver',
  },
  {
    id: 'boss-defeat-5',
    title: 'یخ‌شکنِ البرز',
    description: 'بهمن‌دیوِ البرز را در فراز قله‌های یخ‌زده در هم بشکنید.',
    category: 'story',
    rarity: 'gold',
  },
  {
    id: 'boss-defeat-6',
    title: 'پاسدار آرامگاه کورش',
    description: 'سپهبد تاریکِ پاسارگاد را شکست داده و حریم کورش را آزاد سازید.',
    category: 'story',
    rarity: 'gold',
  },
  {
    id: 'first-puzzle',
    title: 'رازگشای معابد',
    description: 'نخستین معمای سه‌بعدیِ سوم‌شخص را با موفقیت حل کنید.',
    category: 'exploration',
    rarity: 'silver',
    target: 1,
  },
  {
    id: 'seven-puzzles-master',
    title: 'حکیمِ هفت‌خوان',
    description: 'هر ۷ معمای سه‌بعدیِ سرزمین‌های پارس را از ساده تا پیشرفته حل کنید.',
    category: 'mastery',
    rarity: 'mythic',
    target: 7,
  },
  {
    id: 'campaign-finished',
    title: 'آخرین نگهبان نور',
    description: 'بر اهریمن پیروز شوید و سرنوشت نهایی سرزمین پارس را رقم بزنید.',
    category: 'story',
    rarity: 'mythic',
  },
];

const ACHIEVEMENT_MAP = new Map<string, AchievementDef>(
  ACHIEVEMENTS.map((a) => [a.id, a])
);

export function getAchievementDef(id: string): AchievementDef | undefined {
  return ACHIEVEMENT_MAP.get(id);
}

export function getAchievementProgress(
  def: AchievementDef,
  meta: MetaProgress
): { current: number; target: number } | null {
  if (!def.target) return null;
  const stats = meta.stats;
  let current = 0;

  switch (def.id) {
    case 'untouched-warrior':
      current = stats?.bestNoHitKills ?? 0;
      break;
    case 'combo-master':
      current = stats?.bestCombo ?? 0;
      break;
    case 'parry-master':
      current = stats?.totalParries ?? 0;
      break;
    case 'shadow-slayer':
      current = stats?.totalKills ?? 0;
      break;
    case 'first-shard':
    case 'shard-collector-5':
    case 'shard-collector-all':
      current = meta.collectedShardIds.length;
      break;
    case 'first-wall-break':
    case 'wall-breaker-3':
      current = stats?.brokenWalls ?? 0;
      break;
    case 'lore-scholar':
      current = meta.discoveredSteles.length;
      break;
    case 'first-puzzle':
    case 'seven-puzzles-master':
      current = meta.solvedPuzzles?.length ?? 0;
      break;
    default:
      current = meta.achievements.includes(def.id) ? def.target : 0;
  }

  if (meta.achievements.includes(def.id)) {
    current = Math.max(current, def.target);
  }

  return {
    current: Math.min(def.target, current),
    target: def.target,
  };
}
