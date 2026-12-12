export type SkillBranchId = 'sword' | 'mace' | 'bow' | 'defense';

export interface SkillNodeDef {
  id: string;
  branch: SkillBranchId;
  tier: 1 | 2 | 3 | 4;
  slot: 'center' | 'left' | 'right';
  name: string;
  subtitle: string;
  effectSummary: string;
  description: string;
  costXp: number;
  minHeroLevel?: number;
  requires: string[];
  accentColor: string;
}

export interface ComputedSkillBonuses {
  // Sword
  swordSpeedMult: number;
  swordCritChance: number;
  swordReachBonus: number;
  swordEnergyOnHit: number;
  swordFarrOnHit: number;
  swordFinisherBonus: number;
  swordVampHeal: boolean;
  swordWaveSlash: boolean;
  // Mace
  maceSpeedMult: number;
  maceCritChance: number;
  maceStunChance: number;
  maceShockwave: boolean;
  maceArmorCrush: boolean;
  maceIgniteEnergy: boolean;
  maceQuakeWave: boolean;
  maceDamageBonus: number;
  // Bow
  bowCooldownMult: number;
  bowSpeedBonus: number;
  bowCritChance: number;
  bowPierceCount: number;
  bowEnergyOnHit: number;
  bowTwinShot: boolean;
  bowLightningArc: boolean;
  bowRegenFast: boolean;
  bowExtraCap: number;
  bowDamageBonus: number;
  // Defense & Farr
  parryWindowBonus: number;
  parryCdReduction: number;
  parryFarrBonus: number;
  dashCdReduction: number;
  dashStunShock: boolean;
  fortitudeMaxHp: number;
  farrRegenMult: number;
  parryCounterNova: boolean;
  simurghBonusMult: number;
  startEnergyBonus: number;
  secondWindRevive: boolean;
}

export const SKILL_BRANCH_INFO: Record<
  SkillBranchId,
  {
    id: SkillBranchId;
    title: string;
    subtitle: string;
    accentColor: string;
    glowColor: string;
  }
> = {
  sword: {
    id: 'sword',
    title: 'مسیر شمشیر پارسه',
    subtitle: 'چابکی تیغ، موج برّان و خون‌بهای فرّ',
    accentColor: '#f6d98a',
    glowColor: 'rgba(246,217,138,0.28)',
  },
  mace: {
    id: 'mace',
    title: 'مسیر گرز گاوسار',
    subtitle: 'درهم‌کوبی زره، فوران آتش و زلزلهٔ البرز',
    accentColor: '#ff9f5a',
    glowColor: 'rgba(255,159,90,0.28)',
  },
  bow: {
    id: 'bow',
    title: 'مسیر کمان کیانی',
    subtitle: 'دوتیرِ پهلوانی، آذرخش و تیردان جاوید',
    accentColor: '#7fe8ff',
    glowColor: 'rgba(127,232,255,0.28)',
  },
  defense: {
    id: 'defense',
    title: 'مسیر سپر و فرّ کیانی',
    subtitle: 'دفع آذرین، گذر باد، جان بیشتر و رستاخیز',
    accentColor: '#7fe8a8',
    glowColor: 'rgba(127,232,168,0.28)',
  },
};

export const SKILL_TREE_NODES: SkillNodeDef[] = [
  // =========================================================================
  // SWORD BRANCH (شمشیر) - 6 Skills (Tiers 1..4)
  // =========================================================================
  {
    id: 'sw_swift',
    branch: 'sword',
    tier: 1,
    slot: 'center',
    name: 'تیغ تندباد',
    subtitle: 'سرعت حمله و زنجیره کمبو',
    effectSummary: '+۱۶٪ سرعت ضربهٔ شمشیر و پیوند روان‌تر کمبو',
    description:
      'آموزهٔ گارد جاویدان پارسه که وزن شمشیر را در دست سبک کرده و زمان آماده‌سازی ضربهٔ بعدی را کوتاه می‌کند.',
    costXp: 130,
    minHeroLevel: 2,
    requires: [],
    accentColor: '#f6d98a',
  },
  {
    id: 'sw_crit',
    branch: 'sword',
    tier: 2,
    slot: 'left',
    name: 'ضربهٔ بحرانی پارسه',
    subtitle: 'آسیب دوچندان در لحظهٔ طلایی',
    effectSummary: '۱۶٪ شانس ضربهٔ بحرانی (آسیب مضاعف + درخشش زرین)',
    description:
      'با یافتن روزنهٔ زره دشمنان سایه، تیغ با درخششی خیره‌کننده فرود می‌آید و آسیب مضاعف می‌زند.',
    costXp: 240,
    minHeroLevel: 4,
    requires: ['sw_swift'],
    accentColor: '#ffe27a',
  },
  {
    id: 'sw_farr',
    branch: 'sword',
    tier: 2,
    slot: 'right',
    name: 'شعلهٔ فرّ ایزدی',
    subtitle: 'انرژی و بُرد تیغ',
    effectSummary: '+۳ نیروی ایزدی و +۳ فرّ با هر ضربه + ۸ بُرد بیشتر',
    description:
      'دمِ آتش مقدس بر لبهٔ تیغ می‌نشیند و با هر فرود، نیروی ایزدی و فرّ جنگجو را بیدار می‌سازد.',
    costXp: 250,
    minHeroLevel: 5,
    requires: ['sw_swift'],
    accentColor: '#ffb35a',
  },
  {
    id: 'sw_vamp',
    branch: 'sword',
    tier: 3,
    slot: 'left',
    name: 'خون‌بهای تیغ',
    subtitle: 'پایداری جان در میان انبوه دشمنان',
    effectSummary: 'هلاکت با شمشیر +۸ فرّ می‌دهد و هر ۵ هلاکت، +۱ جان بازمی‌گرداند',
    description:
      'تیغ آمیخته به فرّ کیانی از شکست‌دادن دیوان نیرو می‌گیرد و زخم‌های رزمنده را در میدان نبرد التیام می‌بخشد.',
    costXp: 380,
    minHeroLevel: 8,
    requires: ['sw_crit'],
    accentColor: '#ff96a8',
  },
  {
    id: 'sw_wave',
    branch: 'sword',
    tier: 3,
    slot: 'right',
    name: 'موج برّان کمبو',
    subtitle: 'پرتابهٔ هلالی در ضربهٔ سوم و سنگین',
    effectSummary: 'ضربهٔ سوم و ضربهٔ سنگین یک تیغهٔ نورانی به پیش می‌فرستند',
    description:
      'چرخش نهایی شمشیر هوا را می‌شکافد و هلالی زرین را برای دریدن دشمنان دورتر و تخریب ستون‌ها رها می‌کند.',
    costXp: 410,
    minHeroLevel: 9,
    requires: ['sw_farr'],
    accentColor: '#ffd466',
  },
  {
    id: 'sw_master',
    branch: 'sword',
    tier: 4,
    slot: 'center',
    name: 'استاد تیغ سیمرغ',
    subtitle: 'اوج فنون شمشیرزنی',
    effectSummary: '+۱۴٪ بحرانی بیشتر (جمع ۳۰٪) + ۲ آسیب ضربهٔ سوم + ۱۰ بُرد + ۶٪ سرعت',
    description:
      'آموزهٔ نهایی هفت‌خوان که ضربهٔ پایانی کمبو را صیقل می‌دهد و دشمنان سنگین‌زره را در یک چشم بر هم زدن از پای درمی‌آورد.',
    costXp: 620,
    minHeroLevel: 14,
    requires: ['sw_vamp', 'sw_wave'],
    accentColor: '#fff2b0',
  },

  // =========================================================================
  // MACE BRANCH (گرز) - 6 Skills (Tiers 1..4)
  // =========================================================================
  {
    id: 'mc_tempo',
    branch: 'mace',
    tier: 1,
    slot: 'center',
    name: 'کوبش چابک گاوسار',
    subtitle: 'سرعت و توازن گرز',
    effectSummary: '+۱۸٪ سرعت تاب‌دادن گرز و کاهش درنگ پس از ضربه',
    description:
      'مهار وزن پولادین گرز فریدون با چرخش کمر و شانه، تا کوبش‌های سهمگین با ریتمی تندتر فرود آیند.',
    costXp: 130,
    minHeroLevel: 2,
    requires: [],
    accentColor: '#ff9f5a',
  },
  {
    id: 'mc_shatter',
    branch: 'mace',
    tier: 2,
    slot: 'left',
    name: 'موج درهم‌شکن',
    subtitle: 'ضربهٔ موجی و شکست زره',
    effectSummary: 'ایجاد موج لرزشی گرز (آسیب محیطی در پیرامون برخورد)',
    description:
      'برخورد گرز با زمین موجی طلایی می‌پراکند که دشمنان پیرامون را نیز می‌لرزاند و آسیب می‌رساند.',
    costXp: 240,
    minHeroLevel: 4,
    requires: ['mc_tempo'],
    accentColor: '#ffb84d',
  },
  {
    id: 'mc_stun',
    branch: 'mace',
    tier: 2,
    slot: 'right',
    name: 'لرزهٔ گران فریدون',
    subtitle: 'گیج‌کردن و ضربهٔ بحرانی',
    effectSummary: '۲۶٪ شانس گیج‌کردن دشمن + ۱۶٪ شانس ضربهٔ بحرانی گرز',
    description:
      'طنین کوبش گرز تعادل دشمنان عادی را بر هم می‌زند و راه را برای ضربه‌های ویرانگر باز می‌کند.',
    costXp: 250,
    minHeroLevel: 5,
    requires: ['mc_tempo'],
    accentColor: '#ff7b54',
  },
  {
    id: 'mc_crush',
    branch: 'mace',
    tier: 3,
    slot: 'left',
    name: 'زرهْ‌کوب گاوسار',
    subtitle: 'ویرانگر زره‌داران و باس‌ها',
    effectSummary: '+۲ آسیب اضافه به دشمنان زره‌دار/سخت‌جان و باس‌ها + شکست فوری سپر',
    description:
      'ضربهٔ مستقیم گرز از میان پولاد سپرها عبور کرده و زره شوالیه‌ها و باس‌ها را سریع‌تر متلاشی می‌سازد.',
    costXp: 380,
    minHeroLevel: 8,
    requires: ['mc_shatter'],
    accentColor: '#ffae48',
  },
  {
    id: 'mc_slam',
    branch: 'mace',
    tier: 3,
    slot: 'right',
    name: 'فوران آتشکده',
    subtitle: 'اخگر کوبنده و بازیابی نیرو',
    effectSummary: 'ضربهٔ دوم و سنگین گرز شعلهٔ محیطی (+۱ آسیب) و +۵ نیروی ایزدی می‌سازد',
    description:
      'از سرِ گرز گاوسار در هنگام فرود اخگر کورهٔ کاوه فوران می‌کند و انرژی سیمرغ را به تندی پر می‌سازد.',
    costXp: 420,
    minHeroLevel: 10,
    requires: ['mc_stun'],
    accentColor: '#ff693c',
  },
  {
    id: 'mc_quake',
    branch: 'mace',
    tier: 4,
    slot: 'center',
    name: 'زلزلهٔ البرز',
    subtitle: 'اوج قدرت گرز گاوسار',
    effectSummary: '+۲ آسیب پایه گرز، +۱۰٪ گیج‌کردن (جمع ۳۶٪) و موج زلزلهٔ دوم',
    description:
      'کوبش پایانی گرز شکافی سوزان بر زمین می‌کشد و موجی سهمگین را در طول میدان نبرد به پیش می‌راند.',
    costXp: 640,
    minHeroLevel: 14,
    requires: ['mc_crush', 'mc_slam'],
    accentColor: '#ffd27a',
  },

  // =========================================================================
  // BOW BRANCH (کمان) - 6 Skills (Tiers 1..4)
  // =========================================================================
  {
    id: 'bw_draw',
    branch: 'bow',
    tier: 1,
    slot: 'center',
    name: 'زهِ رعدآسای آرش',
    subtitle: 'سرعت پرتاب و کشش کمان',
    effectSummary: '+۲۰٪ سرعت کشیدن کمان و +۴ شتاب پرواز تیر',
    description:
      'انگشتان آزموده در تیراندازی پهلوانی زه را با تسلط می‌کشند و تیر را با شتابی بیشتر رها می‌کنند.',
    costXp: 130,
    minHeroLevel: 2,
    requires: [],
    accentColor: '#7fe8ff',
  },
  {
    id: 'bw_crit',
    branch: 'bow',
    tier: 2,
    slot: 'left',
    name: 'پیکان مرگبار',
    subtitle: 'ضربهٔ بحرانی تیر',
    effectSummary: '۲۲٪ شانس ضربهٔ بحرانی تیر (آسیب مضاعف)',
    description:
      'نشانه‌گیری دقیق بر نقاط حیاتی دیوان و جادوگران، با جرقه‌ای زرین آسیب پیکان را دوچندان می‌کند.',
    costXp: 240,
    minHeroLevel: 4,
    requires: ['bw_draw'],
    accentColor: '#b0f3ff',
  },
  {
    id: 'bw_pierce',
    branch: 'bow',
    tier: 2,
    slot: 'right',
    name: 'تیر نافذ کیانی',
    subtitle: 'عبور از دشمنان و بازیابی نیرو',
    effectSummary: 'عبور هر تیر از ۲ دشمن بیشتر + ۳ نیروی ایزدی در اصابت',
    description:
      'شتاب جادویی زه کمان باعث می‌شود پیکان از صف دشمنان بگذرد و اهداف پشت سر را نیز بدوزد.',
    costXp: 250,
    minHeroLevel: 5,
    requires: ['bw_draw'],
    accentColor: '#66d2ff',
  },
  {
    id: 'bw_twin',
    branch: 'bow',
    tier: 3,
    slot: 'left',
    name: 'دوتیرِ پهلوانی',
    subtitle: 'رهاسازی همزمان دو پیکان',
    effectSummary: 'هر تیراندازی با مصرف ۱ تیر، دو پیکان موازی پرتاب می‌کند',
    description:
      'تکنیک باستانی کمانداران ساسانی برای شلیک دوتیر همزمان و پوشش زاویهٔ گسترده‌تر در برابر پرندگان و جادوگران.',
    costXp: 400,
    minHeroLevel: 8,
    requires: ['bw_crit'],
    accentColor: '#98f2ff',
  },
  {
    id: 'bw_lightning',
    branch: 'bow',
    tier: 3,
    slot: 'right',
    name: 'پیکان آذرخش',
    subtitle: 'جرقهٔ زنجیره‌ای صاعقه',
    effectSummary: 'اصابت تیر به دشمن، جرقهٔ برقی (+۱ آسیب و +۳ فرّ) به نزدیک‌ترین حریف می‌زند',
    description:
      'نیش پیکان بار الکتریکی طوفان کوه قاف را حمل می‌کند و با برخورد، جرقه‌ای زنجیره‌ای میان دشمنان مجاور می‌اندازد.',
    costXp: 430,
    minHeroLevel: 10,
    requires: ['bw_pierce'],
    accentColor: '#80c8ff',
  },
  {
    id: 'bw_quiver',
    branch: 'bow',
    tier: 4,
    slot: 'center',
    name: 'تیردان جاوید',
    subtitle: 'اوج کمانداری کیانی',
    effectSummary: 'بازیابی بسیار سریع تیر + ۵ تیر ظرفیت بیشتر + ۱ قدرت تیر',
    description:
      'تیردان آمیخته با نور فرّ ایزدی پیوسته در میانهٔ نبرد تیرهای نورانی می‌سازد و توان رگبار را به اوج می‌رساند.',
    costXp: 620,
    minHeroLevel: 14,
    requires: ['bw_twin', 'bw_lightning'],
    accentColor: '#d8f9ff',
  },

  // =========================================================================
  // DEFENSE & FARR BRANCH (سپر و فرّ کیانی) - NEW 6 Skills (Tiers 1..4)
  // =========================================================================
  {
    id: 'df_parry',
    branch: 'defense',
    tier: 1,
    slot: 'center',
    name: 'نگهبان هخامنشی',
    subtitle: 'مهارت دفع و سپرگیری',
    effectSummary: '+۵ تیک پنجرهٔ دفع، -۵ زمان انتظار سپر و +۸ فرّ در دفع موفق',
    description:
      'تربیت سپرداران تخت جمشید که بازهٔ زمان دفع ضربه‌ها را گسترش داده و تعادل مدافع را در برابر یورش‌ها حفظ می‌کند.',
    costXp: 120,
    minHeroLevel: 2,
    requires: [],
    accentColor: '#7fe8a8',
  },
  {
    id: 'df_dash',
    branch: 'defense',
    tier: 2,
    slot: 'left',
    name: 'گذر باد',
    subtitle: 'دَش چابک و اخلال در دشمنان',
    effectSummary: '-۴ زمان انتظار دَش + گیج‌شدن دشمنان هنگام عبور دَش و +۴ نیرو',
    description:
      'جهش برق‌آسا همچون باد صحرا که از میان صف دشمنان می‌گذرد، آنان را گیج می‌کند و فرصت حملهٔ پشت سر می‌سازد.',
    costXp: 230,
    minHeroLevel: 4,
    requires: ['df_parry'],
    accentColor: '#9ef5c8',
  },
  {
    id: 'df_fortitude',
    branch: 'defense',
    tier: 2,
    slot: 'right',
    name: 'استواری جسم و جان',
    subtitle: 'تاب‌آوری و بازیابی فرّ',
    effectSummary: '+۳۰٪ سرعت بازیابی خودکار فرّ کیانی و شفا هنگام شکستن دیوارها',
    description:
      'نفس پهلوانی هفت‌خوان پیکر رزمنده را استوارتر ساخته و چشمهٔ درونی فرّ را تندتر جاری می‌سازد.',
    costXp: 250,
    minHeroLevel: 5,
    requires: ['df_parry'],
    accentColor: '#ffd27a',
  },
  {
    id: 'df_counter',
    branch: 'defense',
    tier: 3,
    slot: 'left',
    name: 'ضدحملهٔ آذرین',
    subtitle: 'موج بازتابنده و التیام زخم',
    effectSummary: 'هر دفع موفق موج انفجاری (۲ آسیب محیطی) می‌فرستد و هر ۳ دفع، +۱ جان شفا می‌دهد',
    description:
      'برخورد شمشیر دشمن با سپر هخامنشی جرقه‌ای آذرین می‌افروزد که مهاجمان پیرامون را پس می‌زند و تن را نیرو می‌بخشد.',
    costXp: 400,
    minHeroLevel: 9,
    requires: ['df_dash'],
    accentColor: '#ffb86c',
  },
  {
    id: 'df_simurgh',
    branch: 'defense',
    tier: 3,
    slot: 'right',
    name: 'فروغ سیمرغ',
    subtitle: 'آغاز با نیرو و انفجار نیرومندتر',
    effectSummary: '+۳۰٪ قدرت خروش سیمرغ و آغاز هر خوان با ۳۵ نیروی ایزدی آماده',
    description:
      'پر سیمرغ در سینهٔ زره می‌درخشد تا خروش طلایی دیرپاتر و کوبنده‌تر میدان نبرد را پاکسازی کند.',
    costXp: 450,
    minHeroLevel: 11,
    requires: ['df_fortitude'],
    accentColor: '#ffe88a',
  },
  {
    id: 'df_immortal',
    branch: 'defense',
    tier: 4,
    slot: 'center',
    name: 'تنِ رویین‌تن جاویدان',
    subtitle: 'پایداری نهایی برابر مرگ',
    effectSummary: 'نجات از ضربهٔ مرگبار یک‌بار در هر خوان + موج طلایی بازگشت',
    description:
      'روح جاویدانان در اوج خطر به یاری می‌آید: هنگام دریافت ضربهٔ مهلک، با انفجاری زرین و ۱ جان زنده می‌مانید.',
    costXp: 680,
    minHeroLevel: 15,
    requires: ['df_counter', 'df_simurgh'],
    accentColor: '#c4ffe0',
  },
];

export function getSkillById(skillId: string): SkillNodeDef | undefined {
  return SKILL_TREE_NODES.find((s) => s.id === skillId);
}

export function canUnlockSkill(
  skillId: string,
  unlockedSkills: readonly string[],
  skillXp: number,
  heroLevel = 1
): { ok: boolean; reason?: string } {
  const node = getSkillById(skillId);
  if (!node) return { ok: false, reason: 'مهارت یافت نشد' };
  if (unlockedSkills.includes(skillId)) return { ok: false, reason: 'آموخته شده' };
  for (const req of node.requires) {
    if (!unlockedSkills.includes(req)) {
      const reqNode = getSkillById(req);
      return {
        ok: false,
        reason: `نیازمند مهارت «${reqNode?.name ?? req}»`,
      };
    }
  }
  const reqHeroLv = node.minHeroLevel ?? 1;
  if (heroLevel < reqHeroLv) {
    return {
      ok: false,
      reason: `نیازمند سطح رزمنده ${reqHeroLv}`,
    };
  }
  if (skillXp < node.costXp) {
    return {
      ok: false,
      reason: `نیازمند ${node.costXp} امتیاز تجربه`,
    };
  }
  return { ok: true };
}

export function getTotalSpentSkillXp(unlockedSkills: readonly string[]): number {
  let total = 0;
  for (const id of unlockedSkills) {
    const node = getSkillById(id);
    if (node) total += node.costXp;
  }
  return total;
}

export function computeSkillBonuses(unlockedSkills: readonly string[]): ComputedSkillBonuses {
  const has = (id: string) => unlockedSkills.includes(id);

  return {
    swordSpeedMult: (has('sw_swift') ? 1.16 : 1) + (has('sw_master') ? 0.06 : 0),
    swordCritChance: (has('sw_crit') ? 0.16 : 0) + (has('sw_master') ? 0.14 : 0),
    swordReachBonus: (has('sw_farr') ? 8 : 0) + (has('sw_master') ? 10 : 0),
    swordEnergyOnHit: has('sw_farr') ? 3 : 0,
    swordFarrOnHit: has('sw_farr') ? 3 : 0,
    swordFinisherBonus: has('sw_master') ? 2 : 0,
    swordVampHeal: has('sw_vamp'),
    swordWaveSlash: has('sw_wave'),

    maceSpeedMult: has('mc_tempo') ? 1.18 : 1,
    maceCritChance: has('mc_stun') ? 0.16 : 0,
    maceStunChance: (has('mc_stun') ? 0.26 : 0) + (has('mc_quake') ? 0.10 : 0),
    maceShockwave: has('mc_shatter'),
    maceArmorCrush: has('mc_crush'),
    maceIgniteEnergy: has('mc_slam'),
    maceQuakeWave: has('mc_quake'),
    maceDamageBonus: has('mc_quake') ? 2 : 0,

    bowCooldownMult: has('bw_draw') ? 0.80 : 1,
    bowSpeedBonus: has('bw_draw') ? 4 : 0,
    bowCritChance: has('bw_crit') ? 0.22 : 0,
    bowPierceCount: has('bw_pierce') ? 2 : 0,
    bowEnergyOnHit: has('bw_pierce') ? 3 : 0,
    bowTwinShot: has('bw_twin'),
    bowLightningArc: has('bw_lightning'),
    bowRegenFast: has('bw_quiver'),
    bowExtraCap: has('bw_quiver') ? 5 : 0,
    bowDamageBonus: has('bw_quiver') ? 1 : 0,

    parryWindowBonus: has('df_parry') ? 5 : 0,
    parryCdReduction: has('df_parry') ? 5 : 0,
    parryFarrBonus: has('df_parry') ? 8 : 0,
    dashCdReduction: has('df_dash') ? 4 : 0,
    dashStunShock: has('df_dash'),
    fortitudeMaxHp: 0,
    farrRegenMult: has('df_fortitude') ? 1.3 : 1,
    parryCounterNova: has('df_counter'),
    simurghBonusMult: has('df_simurgh') ? 0.30 : 0,
    startEnergyBonus: has('df_simurgh') ? 35 : 0,
    secondWindRevive: has('df_immortal'),
  };
}
