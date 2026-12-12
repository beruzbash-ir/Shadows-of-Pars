import type {
  AncientShardDef,
  BowUpgradeTier,
  MaceUpgradeTier,
  QuiverUpgradeTier,
  SwordStyleId,
  WeaponUpgradeTier,
} from './types';

export const WEAPON_TIERS: WeaponUpgradeTier[] = [
  {
    level: 0,
    styleId: 'iron',
    name: 'شمشیر نقره‌فام سیمرغ',
    maceName: 'گرز خورشیدی سیمرغ',
    subtitle: 'سطح ۱ · تیغهٔ آغازین یاقوت‌نشان',
    costShards: 0,
    costXp: 0,
    minHeroLevel: 1,
    damageBonus: 0,
    attackSpeedBonus: 0,
    reachBonus: 0,
    energyBonus: 0,
    bladeColor: '#e4ecf7',
    edgeColor: '#ffffff',
    glowColor: 'rgba(182,110,255,0.45)',
    trailColor: 'rgba(172,96,248,0.36)',
    guardColor: '#e8b84b',
    description:
      'شمشیر دولبهٔ نقره‌ای با محافظ بال‌دار زرین و نگین بنفش یاقوت ارغوانی در قبضه.',
  },
  {
    level: 1,
    styleId: 'iron',
    name: 'شمشیر آبدیدهٔ پارسه',
    maceName: 'گرز ارغوانی آبدیده',
    subtitle: 'سطح ۲ · +۱ قدرت ضربه · +۳٪ سرعت · +۳ برد',
    costShards: 1,
    costXp: 0,
    minHeroLevel: 1,
    damageBonus: 1,
    attackSpeedBonus: 3,
    reachBonus: 3,
    energyBonus: 1,
    bladeColor: '#edf3ff',
    edgeColor: '#ffffff',
    glowColor: 'rgba(195,130,255,0.54)',
    trailColor: 'rgba(190,120,255,0.42)',
    guardColor: '#f0c458',
    description:
      'تیغهٔ پولادین دو بار آبدیده‌شده با غلاف و نگین آمیتیست؛ لبهٔ تیزتر و تعادل بهتر در نبرد.',
  },
  {
    level: 2,
    styleId: 'golden',
    name: 'شمشیر برنجین دربار',
    maceName: 'گرز برنجین دربار',
    subtitle: 'سطح ۳ · +۱ قدرت ضربه · +۶٪ سرعت · +۵ برد',
    costShards: 1,
    costXp: 0,
    minHeroLevel: 2,
    damageBonus: 1,
    attackSpeedBonus: 6,
    reachBonus: 5,
    energyBonus: 1,
    bladeColor: '#f7dc84',
    edgeColor: '#fff9de',
    glowColor: 'rgba(255,215,90,0.58)',
    trailColor: 'rgba(255,212,95,0.46)',
    guardColor: '#f5b83d',
    description:
      'ساخته‌شده با قبضهٔ زراندود گارد شاهی؛ ضربات تندتر و برش مطمئن‌تر در برابر سربازان سایه.',
  },
  {
    level: 3,
    styleId: 'golden',
    name: 'تیغهٔ زرین هخامنشی',
    maceName: 'گرز زرین هخامنشی',
    subtitle: 'سطح ۴ · +۲ قدرت ضربه · +۹٪ سرعت · +۸ برد',
    costShards: 2,
    costXp: 0,
    minHeroLevel: 3,
    damageBonus: 2,
    attackSpeedBonus: 9,
    reachBonus: 8,
    energyBonus: 2,
    bladeColor: '#ffe794',
    edgeColor: '#fff9de',
    glowColor: 'rgba(255,215,90,0.68)',
    trailColor: 'rgba(255,212,95,0.54)',
    guardColor: '#ffbe3d',
    description:
      'آبکاری‌شده با زرِ پارس و نقش شیردال بر قبضه؛ نفوذ بیشتر در زره و جذب نیروی ایزدی.',
  },
  {
    level: 4,
    styleId: 'golden',
    name: 'شمشیر شاهنشاهی پارسه',
    maceName: 'گرز شاهنشاهی پارسه',
    subtitle: 'سطح ۵ · +۲ قدرت ضربه · +۱۲٪ سرعت · +۱۱ برد',
    costShards: 2,
    costXp: 0,
    minHeroLevel: 4,
    damageBonus: 2,
    attackSpeedBonus: 12,
    reachBonus: 11,
    energyBonus: 2,
    bladeColor: '#ffefad',
    edgeColor: '#ffffff',
    glowColor: 'rgba(255,224,110,0.74)',
    trailColor: 'rgba(255,222,110,0.58)',
    guardColor: '#ffd257',
    description:
      'تیغهٔ جوهرنشان فرماندهان جاویدان با موج زرین در هر چرخش و ضربهٔ کوبنده.',
  },
  {
    level: 5,
    styleId: 'azargoshnasp',
    name: 'تیغهٔ اخگرین آذرگشسب',
    maceName: 'گرز اخگرین آذرگشسب',
    subtitle: 'سطح ۶ · +۳ قدرت ضربه · +۱۵٪ سرعت · +۱۳ برد',
    costShards: 3,
    costXp: 0,
    minHeroLevel: 6,
    damageBonus: 3,
    attackSpeedBonus: 15,
    reachBonus: 13,
    energyBonus: 3,
    bladeColor: '#ffbe7d',
    edgeColor: '#fff2d8',
    glowColor: 'rgba(255,130,55,0.74)',
    trailColor: 'rgba(255,130,55,0.56)',
    guardColor: '#ff7a3d',
    description:
      'شعله‌ور از نخستین دم کورهٔ آذرگشسب؛ رگه‌های آتش بر تیغه، زره دیوان البرز را می‌سوزاند.',
  },
  {
    level: 6,
    styleId: 'azargoshnasp',
    name: 'شمشیر شعله‌ور دماوند',
    maceName: 'گرز شعله‌ور دماوند',
    subtitle: 'سطح ۷ · +۳ قدرت ضربه · +۱۸٪ سرعت · +۱۶ برد',
    costShards: 3,
    costXp: 0,
    minHeroLevel: 8,
    damageBonus: 3,
    attackSpeedBonus: 18,
    reachBonus: 16,
    energyBonus: 3,
    bladeColor: '#ffb36b',
    edgeColor: '#fff0d0',
    glowColor: 'rgba(255,115,45,0.82)',
    trailColor: 'rgba(255,120,45,0.62)',
    guardColor: '#ff6b35',
    description:
      'آبدیده در اخگرِ فرنبغ دماوند؛ ضرباتی چابک با ردی فروزان که دشمنان سنگین را از پا می‌اندازد.',
  },
  {
    level: 7,
    styleId: 'azargoshnasp',
    name: 'شمشیر فروغ فرنبغ',
    maceName: 'گرز فروغ فرنبغ',
    subtitle: 'سطح ۸ · +۴ قدرت ضربه · +۲۱٪ سرعت · +۱۸ برد',
    costShards: 4,
    costXp: 0,
    minHeroLevel: 10,
    damageBonus: 4,
    attackSpeedBonus: 21,
    reachBonus: 18,
    energyBonus: 4,
    bladeColor: '#ff9d52',
    edgeColor: '#fff7e0',
    glowColor: 'rgba(255,100,38,0.88)',
    trailColor: 'rgba(255,108,42,0.66)',
    guardColor: '#ff5722',
    description:
      'تیغه‌ای آمیخته با گوهر آتشکدهٔ فرنبغ؛ هر فرود آن جرقه‌ای سهمگین بر تاریکی می‌کوبد.',
  },
  {
    level: 8,
    styleId: 'simorgh',
    name: 'تیغهٔ لاجوردی سیمرغ',
    maceName: 'گرز لاجوردی سیمرغ',
    subtitle: 'سطح ۹ · +۴ قدرت ضربه · +۲۴٪ سرعت · +۲۰ برد',
    costShards: 4,
    costXp: 0,
    minHeroLevel: 12,
    damageBonus: 4,
    attackSpeedBonus: 24,
    reachBonus: 20,
    energyBonus: 4,
    bladeColor: '#9ceeff',
    edgeColor: '#ffffff',
    glowColor: 'rgba(110,225,255,0.86)',
    trailColor: 'rgba(130,235,255,0.62)',
    guardColor: '#f6d98a',
    description:
      'آراسته به سنگ لاجورد و پَرِ سیمرغ؛ سرعت خارق‌العاده و جریان مستمر نیروی ایزدی.',
  },
  {
    level: 9,
    styleId: 'simorgh',
    name: 'تیغهٔ جاویدان کیانی',
    maceName: 'گرز جاویدان کیانی',
    subtitle: 'سطح ۱۰ (اوج) · +۵ قدرت ضربه · +۲۷٪ سرعت · +۲۲ برد',
    costShards: 5,
    costXp: 0,
    minHeroLevel: 14,
    damageBonus: 5,
    attackSpeedBonus: 27,
    reachBonus: 22,
    energyBonus: 5,
    bladeColor: '#bdf4ff',
    edgeColor: '#ffffff',
    glowColor: 'rgba(145,240,255,0.96)',
    trailColor: 'rgba(160,244,255,0.74)',
    guardColor: '#ffe382',
    description:
      'برترین شمشیر هفت‌خوان؛ گداخته با فرّ کیانی و گوهرهای هگمتانه برای درهم‌شکستن اهریمن.',
  },
];

export const ANCIENT_SHARDS: AncientShardDef[] = [
  // Level 0 - Persepolis (3 shards on upper stories)
  { id: 'shard-0-1', levelIndex: 0, x: 940, y: 238, name: 'قطعهٔ ستون هخامنشی' },
  { id: 'shard-0-2', levelIndex: 0, x: 5320, y: 92, name: 'قطعهٔ نگین لاجورد' },
  { id: 'shard-0-3', levelIndex: 0, x: 8525, y: 92, name: 'قطعهٔ سپر جاویدان' },

  // Level 1 - Hyrcania (3 shards on upper stories)
  { id: 'shard-1-1', levelIndex: 1, x: 3997, y: 74, name: 'قطعهٔ ریشهٔ کهن' },
  { id: 'shard-1-2', levelIndex: 1, x: 5527, y: 86, name: 'قطعهٔ مه هیرکانی' },
  { id: 'shard-1-3', levelIndex: 1, x: 8767, y: 134, name: 'قطعهٔ بیشهٔ سپید' },

  // Level 2 - Lut Desert (3 shards on upper stories)
  { id: 'shard-2-1', levelIndex: 2, x: 2448, y: 98, name: 'قطعهٔ خورشید کویر' },
  { id: 'shard-2-2', levelIndex: 2, x: 5518, y: 134, name: 'قطعهٔ شن‌سنگ زرین' },
  { id: 'shard-2-3', levelIndex: 2, x: 8632, y: 86, name: 'قطعهٔ سراب لوت' },

  // Level 3 - Alborz (3 shards on upper peak balconies)
  { id: 'shard-3-1', levelIndex: 3, x: 655, y: 196, name: 'قطعهٔ یخچال البرز' },
  { id: 'shard-3-2', levelIndex: 3, x: 3092, y: 74, name: 'قطعهٔ بلور قاف' },
  { id: 'shard-3-3', levelIndex: 3, x: 8548, y: 82, name: 'قطعهٔ پر سیمرغ' },

  // Level 4 - Damavand (3 shards on upper stories)
  { id: 'shard-4-1', levelIndex: 4, x: 2393, y: 74, name: 'قطعهٔ گدازهٔ دماوند' },
  { id: 'shard-4-2', levelIndex: 4, x: 5527, y: 86, name: 'قطعهٔ پولاد کاوه' },
  { id: 'shard-4-3', levelIndex: 4, x: 8767, y: 134, name: 'قطعهٔ بند آتش' },

  // Level 5 - Pasargadae (3 shards on upper stories)
  { id: 'shard-5-1', levelIndex: 5, x: 2378, y: 86, name: 'قطعهٔ سنگِ کورش' },
  { id: 'shard-5-2', levelIndex: 5, x: 5598, y: 74, name: 'قطعهٔ تاج پارسه' },
  { id: 'shard-5-3', levelIndex: 5, x: 8802, y: 98, name: 'قطعهٔ باغ پاسارگاد' },

  // Level 6 - Ecbatana (3 shards on upper stories)
  { id: 'shard-6-1', levelIndex: 6, x: 4052, y: 98, name: 'قطعهٔ هفت‌حصار' },
  { id: 'shard-6-2', levelIndex: 6, x: 7187, y: 74, name: 'قطعهٔ اختر هگمتانه' },
  { id: 'shard-6-3', levelIndex: 6, x: 8767, y: 134, name: 'قطعهٔ فروغ کیانی' },
];

export const MACE_TIERS: MaceUpgradeTier[] = [
  {
    level: 0,
    name: 'گرز خورشیدی سیمرغ',
    subtitle: 'سطح ۱ · گرز هشت‌پر ارغوانی و زرین',
    costShards: 0,
    costXp: 0,
    minHeroLevel: 1,
    damageBonus: 0,
    attackSpeedBonus: 0,
    reachBonus: 0,
    energyBonus: 0,
    headColor: '#5a1874',
    trimColor: '#e8b84b',
    glowColor: 'rgba(182,110,255,0.44)',
    description:
      'گرز ارغوانی با هالهٔ هشت‌پر زرین و نشان سیمرغ برای شکستن سپرها و درهم‌کوبیدن ستون‌های پل‌ساز.',
  },
  {
    level: 1,
    name: 'گرز آبدیدهٔ سیمرغ',
    subtitle: 'سطح ۲ · +۱ قدرت ضربه · +۳٪ سرعت · +۲ برد کوبش',
    costShards: 1,
    costXp: 0,
    minHeroLevel: 1,
    damageBonus: 1,
    attackSpeedBonus: 3,
    reachBonus: 2,
    energyBonus: 1,
    headColor: '#6d228e',
    trimColor: '#f2c85e',
    glowColor: 'rgba(205,130,255,0.52)',
    description:
      'هالهٔ زرین تقویت‌شده بر گردونهٔ ارغوانی؛ زره دشمنان سپردار را سریع‌تر متلاشی می‌کند.',
  },
  {
    level: 2,
    name: 'گرز برنجین رزم',
    subtitle: 'سطح ۳ · +۱ قدرت ضربه · +۵٪ سرعت · +۴ برد کوبش',
    costShards: 1,
    costXp: 0,
    minHeroLevel: 2,
    damageBonus: 1,
    attackSpeedBonus: 5,
    reachBonus: 4,
    energyBonus: 1,
    headColor: '#f5d27a',
    trimColor: '#e09a2b',
    glowColor: 'rgba(246,200,90,0.55)',
    description:
      'آراسته به حلقه‌های برنجی چکش‌خورده؛ چرخش متوازن‌تر و ضربهٔ سنگین‌تر در نبرد نزدیک.',
  },
  {
    level: 3,
    name: 'گرز زرین فریدون',
    subtitle: 'سطح ۴ · +۲ قدرت ضربه · +۸٪ سرعت · +۶ برد کوبش',
    costShards: 2,
    costXp: 0,
    minHeroLevel: 3,
    damageBonus: 2,
    attackSpeedBonus: 8,
    reachBonus: 6,
    energyBonus: 2,
    headColor: '#ffe082',
    trimColor: '#e89d28',
    glowColor: 'rgba(255,215,90,0.64)',
    description:
      'آراسته به زرِ پیشدادی؛ کوبشی سنگین‌تر و سریع‌تر با موج لرزش نیرومندتر.',
  },
  {
    level: 4,
    name: 'گرز گاوسار پهلوانی',
    subtitle: 'سطح ۵ · +۲ قدرت ضربه · +۱۰٪ سرعت · +۸ برد کوبش',
    costShards: 2,
    costXp: 0,
    minHeroLevel: 4,
    damageBonus: 2,
    attackSpeedBonus: 10,
    reachBonus: 8,
    energyBonus: 2,
    headColor: '#ffe89e',
    trimColor: '#f5b63b',
    glowColor: 'rgba(255,220,108,0.72)',
    description:
      'ساخته‌شده به شیوهٔ رستم‌دستان؛ طنین برخورد آن دشمنان پیرامون را پس می‌راند.',
  },
  {
    level: 5,
    name: 'گرز اخگرین آذرگشسب',
    subtitle: 'سطح ۶ · +۳ قدرت ضربه · +۱۳٪ سرعت · +۱۰ برد کوبش',
    costShards: 3,
    costXp: 0,
    minHeroLevel: 6,
    damageBonus: 3,
    attackSpeedBonus: 13,
    reachBonus: 10,
    energyBonus: 3,
    headColor: '#ffaa64',
    trimColor: '#ff6a30',
    glowColor: 'rgba(255,130,55,0.76)',
    description:
      'سر گرز آمیخته با ذغال آتشکده؛ گرمای گداختهٔ آن سپرهای سنگی را در لحظه می‌شکند.',
  },
  {
    level: 6,
    name: 'گرز آتشین کاوه',
    subtitle: 'سطح ۷ · +۳ قدرت ضربه · +۱۵٪ سرعت · +۱۲ برد کوبش',
    costShards: 3,
    costXp: 0,
    minHeroLevel: 8,
    damageBonus: 3,
    attackSpeedBonus: 15,
    reachBonus: 12,
    energyBonus: 3,
    headColor: '#ff964f',
    trimColor: '#ff5d2e',
    glowColor: 'rgba(255,115,45,0.82)',
    description:
      'گداخته در کورهٔ کاوهٔ آهنگر؛ در هر فرود اخگر سوزان بر زرهٔ دیوان می‌پاشد.',
  },
  {
    level: 7,
    name: 'گرز آتشفشانی دماوند',
    subtitle: 'سطح ۸ · +۴ قدرت ضربه · +۱۸٪ سرعت · +۱۴ برد کوبش',
    costShards: 4,
    costXp: 0,
    minHeroLevel: 10,
    damageBonus: 4,
    attackSpeedBonus: 18,
    reachBonus: 14,
    energyBonus: 4,
    headColor: '#ff7d40',
    trimColor: '#ffab4c',
    glowColor: 'rgba(255,95,40,0.88)',
    description:
      'ریخته‌گری‌شده با فلز مذاب کوه دماوند؛ لرزهٔ ضربهٔ آن زمین را می‌شکافد.',
  },
  {
    level: 8,
    name: 'گرز فیروزه‌ای البرز',
    subtitle: 'سطح ۹ · +۴ قدرت ضربه · +۲۰٪ سرعت · +۱۶ برد کوبش',
    costShards: 4,
    costXp: 0,
    minHeroLevel: 12,
    damageBonus: 4,
    attackSpeedBonus: 20,
    reachBonus: 16,
    energyBonus: 4,
    headColor: '#8eeeff',
    trimColor: '#f6d98a',
    glowColor: 'rgba(110,225,255,0.88)',
    description:
      'تراش‌خورده از سنگ آسمانی البرز با هالهٔ فیروزه‌ای؛ سپرهای یخی و زره‌های سنگین را خرد می‌کند.',
  },
  {
    level: 9,
    name: 'گرز جاویدان کیانی',
    subtitle: 'سطح ۱۰ (اوج) · +۵ قدرت ضربه · +۲۳٪ سرعت · +۱۸ برد کوبش',
    costShards: 5,
    costXp: 0,
    minHeroLevel: 14,
    damageBonus: 5,
    attackSpeedBonus: 23,
    reachBonus: 18,
    energyBonus: 5,
    headColor: '#bdf4ff',
    trimColor: '#ffe382',
    glowColor: 'rgba(145,240,255,0.96)',
    description:
      'مقدس‌ترین گرز هفت‌خوان؛ هر کوبش آن نیروی ایزدی و موجی کوبنده بر سپاه اهریمن می‌فرستد.',
  },
];

export const BOW_TIERS: BowUpgradeTier[] = [
  {
    level: 0,
    name: 'کمان زرین سیمرغ',
    subtitle: 'سطح ۱ · کمان منحنی ارغوانی و زرین',
    costShards: 0,
    costXp: 0,
    minHeroLevel: 1,
    damageBonus: 0,
    speedBonus: 0,
    energyBonus: 0,
    woodColor: '#5a1874',
    trimColor: '#e8b84b',
    arrowColor: '#d9a8ff',
    glowColor: 'rgba(182,110,255,0.46)',
    description:
      'کمان منحنی زرکوب با بازوهای ارغوانی و پیکان‌های پرارغوانی برای نشانه‌گیری دقیق گوی‌ها و دشمنان.',
  },
  {
    level: 1,
    name: 'کمان گردوی پارسه',
    subtitle: 'سطح ۲ · +۱ قدرت تیر · +۱ سرعت',
    costShards: 1,
    costXp: 0,
    minHeroLevel: 1,
    damageBonus: 1,
    speedBonus: 1,
    energyBonus: 1,
    woodColor: '#6f2294',
    trimColor: '#f2ca68',
    arrowColor: '#e4beff',
    glowColor: 'rgba(205,130,255,0.54)',
    description:
      'تقویت‌شده با بازوهای سیمرغ‌نشان؛ کشش نرم‌تر و پرواز تندتر پیکان‌های ارغوانی.',
  },
  {
    level: 2,
    name: 'کمان خمیدهٔ هیرکانی',
    subtitle: 'سطح ۳ · +۱ قدرت تیر · +۲ سرعت',
    costShards: 1,
    costXp: 0,
    minHeroLevel: 2,
    damageBonus: 1,
    speedBonus: 2,
    energyBonus: 1,
    woodColor: '#bc8240',
    trimColor: '#f2ca68',
    arrowColor: '#ffe9a6',
    glowColor: 'rgba(255,220,115,0.58)',
    description:
      'تراش‌خورده از درخت افرای کهن هیرکانی؛ پرواز مستقیم‌تر تیر در باد و باران.',
  },
  {
    level: 3,
    name: 'کمان شاخین هخامنشی',
    subtitle: 'سطح ۴ · +۲ قدرت تیر · +۳ سرعت',
    costShards: 2,
    costXp: 0,
    minHeroLevel: 3,
    damageBonus: 2,
    speedBonus: 3,
    energyBonus: 2,
    woodColor: '#c98e3e',
    trimColor: '#ffd46b',
    arrowColor: '#ffe794',
    glowColor: 'rgba(255,215,90,0.65)',
    description:
      'ساخته‌شده از شاخ فشرده و زه تابیده؛ تیرها سریع‌تر و با نفوذ بیشتر پرواز می‌کنند.',
  },
  {
    level: 4,
    name: 'کمان زرین تیراندازان',
    subtitle: 'سطح ۵ · +۲ قدرت تیر · +۴ سرعت',
    costShards: 2,
    costXp: 0,
    minHeroLevel: 4,
    damageBonus: 2,
    speedBonus: 4,
    energyBonus: 2,
    woodColor: '#d99e46',
    trimColor: '#ffe07d',
    arrowColor: '#fff0ad',
    glowColor: 'rgba(255,222,110,0.72)',
    description:
      'کمان نشان‌دار کمانداران جاویدان با قبضهٔ طلاکوب و پیکان‌های زرین.',
  },
  {
    level: 5,
    name: 'کمان سراب لوت',
    subtitle: 'سطح ۶ · +۳ قدرت تیر · +۵ سرعت',
    costShards: 3,
    costXp: 0,
    minHeroLevel: 6,
    damageBonus: 3,
    speedBonus: 5,
    energyBonus: 3,
    woodColor: '#c45c32',
    trimColor: '#ffa65c',
    arrowColor: '#ffc27a',
    glowColor: 'rgba(255,140,65,0.76)',
    description:
      'زه مقاوم در برابر طوفان شن؛ پیکان‌های داغ آن زره دشمنان دوردست را می‌شکافند.',
  },
  {
    level: 6,
    name: 'کمان آتشین آرش',
    subtitle: 'سطح ۷ · +۳ قدرت تیر · +۶ سرعت',
    costShards: 3,
    costXp: 0,
    minHeroLevel: 8,
    damageBonus: 3,
    speedBonus: 6,
    energyBonus: 3,
    woodColor: '#b84b2c',
    trimColor: '#ff964f',
    arrowColor: '#ffb36b',
    glowColor: 'rgba(255,115,45,0.82)',
    description:
      'الهام‌گرفته از کمان آرش کمانگیر؛ پیکان‌های فروزانش در برخورد جرقهٔ آتشین رها می‌سازند.',
  },
  {
    level: 7,
    name: 'کمان صاعقهٔ دماوند',
    subtitle: 'سطح ۸ · +۴ قدرت تیر · +۷ سرعت',
    costShards: 4,
    costXp: 0,
    minHeroLevel: 10,
    damageBonus: 4,
    speedBonus: 7,
    energyBonus: 4,
    woodColor: '#9f3b28',
    trimColor: '#ff7c44',
    arrowColor: '#ff9c5c',
    glowColor: 'rgba(255,100,45,0.88)',
    description:
      'کمانی با بازوهای آبدیده در گدازه و زه آتش‌تاب؛ سرعت پرتاب سهمگین.',
  },
  {
    level: 8,
    name: 'کمان لاجوردی سیمرغ',
    subtitle: 'سطح ۹ · +۴ قدرت تیر · +۸ سرعت',
    costShards: 4,
    costXp: 0,
    minHeroLevel: 12,
    damageBonus: 4,
    speedBonus: 8,
    energyBonus: 4,
    woodColor: '#3b7fa8',
    trimColor: '#9ceeff',
    arrowColor: '#aef3ff',
    glowColor: 'rgba(110,225,255,0.88)',
    description:
      'کمان افسانه‌ای با زه نورانی و پیکان‌های لاجوردی؛ دقت مرگبار در آسمان هفت‌خوان.',
  },
  {
    level: 9,
    name: 'کمان جاویدان کیانی',
    subtitle: 'سطح ۱۰ (اوج) · +۵ قدرت تیر · +۹ سرعت',
    costShards: 5,
    costXp: 0,
    minHeroLevel: 14,
    damageBonus: 5,
    speedBonus: 9,
    energyBonus: 5,
    woodColor: '#2e6f9e',
    trimColor: '#ffe382',
    arrowColor: '#ccf7ff',
    glowColor: 'rgba(145,240,255,0.96)',
    description:
      'اوج هنر کمان‌سازی پارس با سهمگین‌ترین نیروی پرتاب و بازتاب کامل فرّ ایزدی.',
  },
];

export const QUIVER_TIERS: QuiverUpgradeTier[] = [
  {
    level: 0,
    name: 'تیردان ارغوانی سیمرغ',
    subtitle: 'سطح ۱ · گنجایش ۵ تیر پرارغوانی',
    costShards: 0,
    costXp: 0,
    minHeroLevel: 1,
    maxArrows: 5,
    leatherColor: '#4c1664',
    trimColor: '#e8b84b',
    featherColor: '#b55cf5',
    glowColor: 'rgba(182,110,255,0.46)',
    description:
      'تیردان چرمی ارغوانی با نشان سیمرغ زرین؛ جا برای حمل ۵ تیر پرارغوانی در میانهٔ نبرد دارد.',
  },
  {
    level: 1,
    name: 'تیردان زرکوب پارسه',
    subtitle: 'سطح ۲ · گنجایش ۷ تیر',
    costShards: 1,
    costXp: 0,
    minHeroLevel: 1,
    maxArrows: 7,
    leatherColor: '#5e1d7a',
    trimColor: '#f0c458',
    featherColor: '#c97cff',
    glowColor: 'rgba(205,130,255,0.52)',
    description:
      'تقویت‌شده با قاب زرین و دوخت ارغوانی برای حمل ۷ تیر پرارغوانی پیاپی.',
  },
  {
    level: 2,
    name: 'تیردان شکارچی هیرکانی',
    subtitle: 'سطح ۳ · گنجایش ۹ تیر',
    costShards: 1,
    costXp: 0,
    minHeroLevel: 2,
    maxArrows: 9,
    leatherColor: '#4c5c34',
    trimColor: '#e2bd64',
    featherColor: '#c9f3a8',
    glowColor: 'rgba(165,228,130,0.5)',
    description:
      'دوخته‌شده از چرم مقاوم جنگل‌های شمال با محفظهٔ جداسازی ۹ تیر.',
  },
  {
    level: 3,
    name: 'تیردان گارد جاویدان',
    subtitle: 'سطح ۴ · گنجایش ۱۲ تیر',
    costShards: 2,
    costXp: 0,
    minHeroLevel: 3,
    maxArrows: 12,
    leatherColor: '#8d362d',
    trimColor: '#f2c85e',
    featherColor: '#ffe89e',
    glowColor: 'rgba(248,195,95,0.58)',
    description:
      'تیردان رسمی تیراندازان دربار هخامنشی با ظرفیت ۱۲ پیکان پولادین.',
  },
  {
    level: 4,
    name: 'تیردان کویری شهداد',
    subtitle: 'سطح ۵ · گنجایش ۱۵ تیر',
    costShards: 2,
    costXp: 0,
    minHeroLevel: 4,
    maxArrows: 15,
    leatherColor: '#9e5d2c',
    trimColor: '#ffd46e',
    featherColor: '#ffd088',
    glowColor: 'rgba(255,180,82,0.65)',
    description:
      'مجهز به بند حمایل دوطرفه و روکش ضدشن با گنجایش ۱۵ تیر آماده.',
  },
  {
    level: 5,
    name: 'تیردان یخین البرز',
    subtitle: 'سطح ۶ · گنجایش ۱۸ تیر',
    costShards: 3,
    costXp: 0,
    minHeroLevel: 6,
    maxArrows: 18,
    leatherColor: '#2d5678',
    trimColor: '#99e6ff',
    featherColor: '#cff6ff',
    glowColor: 'rgba(130,224,255,0.7)',
    description:
      'تیردان استوار کوهستان‌های سرد که تا ۱۸ تیر را بدون یخ‌زدگی نگه می‌دارد.',
  },
  {
    level: 6,
    name: 'تیردان کورهٔ دماوند',
    subtitle: 'سطح ۷ · گنجایش ۲۱ تیر',
    costShards: 3,
    costXp: 0,
    minHeroLevel: 8,
    maxArrows: 21,
    leatherColor: '#6d251b',
    trimColor: '#ff964c',
    featherColor: '#ffc278',
    glowColor: 'rgba(255,130,58,0.75)',
    description:
      'ساخته‌شده از پوست نسوز و تسمهٔ آهنین دماوند با گنجایش ۲۱ تیر سوزان.',
  },
  {
    level: 7,
    name: 'تیردان سیمرغِ پاسارگاد',
    subtitle: 'سطح ۸ · گنجایش ۲۴ تیر',
    costShards: 4,
    costXp: 0,
    minHeroLevel: 10,
    maxArrows: 24,
    leatherColor: '#2a6b7d',
    trimColor: '#ffe382',
    featherColor: '#9ef2ff',
    glowColor: 'rgba(127,232,255,0.82)',
    description:
      'مزین به نقش پر سیمرغ که وزن تیرها را سبک کرده و ۲۴ تیر را در خود جای می‌دهد.',
  },
  {
    level: 8,
    name: 'تیردان لاجوردی هگمتانه',
    subtitle: 'سطح ۹ · گنجایش ۲۷ تیر',
    costShards: 4,
    costXp: 0,
    minHeroLevel: 12,
    maxArrows: 27,
    leatherColor: '#283978',
    trimColor: '#ffe994',
    featherColor: '#b8f3ff',
    glowColor: 'rgba(120,210,255,0.88)',
    description:
      'محفظهٔ سلطنتی هفت‌دژ هگمتانه با چیدمان دوطبقه برای ۲۷ پیکان نورانی.',
  },
  {
    level: 9,
    name: 'تیردان جاویدان آرش',
    subtitle: 'سطح ۱۰ (اوج) · گنجایش ۳۰ تیر',
    costShards: 5,
    costXp: 0,
    minHeroLevel: 14,
    maxArrows: 30,
    leatherColor: '#1d4f78',
    trimColor: '#fff0a8',
    featherColor: '#d9fbff',
    glowColor: 'rgba(165,245,255,0.96)',
    description:
      'برترین تیردان اسطوره‌ای پارس؛ با ظرفیت بیشینهٔ ۳۰ تیر، رگبار بی‌پایان آرش را ممکن می‌سازد.',
  },
];

export const MAX_HERO_LEVEL = 18;

export function getXpForNextLevel(level: number): number {
  if (level >= MAX_HERO_LEVEL) return 0;
  return Math.round(115 + (level - 1) * 65 + Math.pow(level - 1, 1.45) * 18);
}

export function getHeroLevelBonuses(level: number): {
  level: number;
  maxHp: number;
  attackBonus: number;
  upgradeNote: string;
} {
  const lv = Math.max(1, Math.min(MAX_HERO_LEVEL, Math.floor(level)));
  const maxHp = 5;
  const attackBonus =
    (lv >= 4 ? 1 : 0) +
    (lv >= 8 ? 1 : 0) +
    (lv >= 13 ? 1 : 0) +
    (lv >= 17 ? 1 : 0);

  let upgradeNote = 'توان آغازین رزمنده';
  if (lv === 3 || lv === 7 || lv === 12 || lv === 16) {
    upgradeNote = 'تاب‌آوری و +۱۰٪ بازیابی نیرو';
  } else if (lv === 4 || lv === 8 || lv === 13 || lv === 17) {
    upgradeNote = `+۱ قدرت ضربه (+${attackBonus})`;
  } else if (lv > 1) {
    upgradeNote = 'هماهنگی و تداوم نیروی رزمی';
  }
  return { level: lv, maxHp, attackBonus, upgradeNote };
}

export function getTierByLevel(level: number): WeaponUpgradeTier {
  const clamped = Math.max(0, Math.min(WEAPON_TIERS.length - 1, level));
  return WEAPON_TIERS[clamped];
}

export function getTierByStyle(styleId: SwordStyleId): WeaponUpgradeTier {
  return WEAPON_TIERS.find((t) => t.styleId === styleId) || WEAPON_TIERS[0];
}

export function getMaceTierByLevel(level: number): MaceUpgradeTier {
  const clamped = Math.max(0, Math.min(MACE_TIERS.length - 1, level));
  return MACE_TIERS[clamped];
}

export function getBowTierByLevel(level: number): BowUpgradeTier {
  const clamped = Math.max(0, Math.min(BOW_TIERS.length - 1, level));
  return BOW_TIERS[clamped];
}

export function getQuiverTierByLevel(level: number): QuiverUpgradeTier {
  const clamped = Math.max(0, Math.min(QUIVER_TIERS.length - 1, level));
  return QUIVER_TIERS[clamped];
}

export function getEffectiveWeaponConfig(weaponTier: number, equippedStyle: SwordStyleId) {
  const powerTier = getTierByLevel(weaponTier);
  const unlockedStyleMatches = WEAPON_TIERS.filter(
    (t) => t.styleId === equippedStyle && t.level <= powerTier.level
  );
  const visualTier =
    unlockedStyleMatches.length > 0
      ? unlockedStyleMatches[unlockedStyleMatches.length - 1]
      : powerTier;
  return {
    powerTier,
    visualTier,
    damageBonus: powerTier.damageBonus,
    reachBonus: powerTier.reachBonus,
    energyBonus: powerTier.energyBonus,
  };
}
