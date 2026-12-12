import type {
  CharacterId,
  CharacterProfile,
  DialogueChoice,
  DialogueNode,
  EndingId,
  EndingInfo,
  Language,
  NpcPlacement,
  QuestStatus,
  SideQuestDef,
  StoryAlignment,
} from './types';
import { getInteractiveStorySteps } from './story';

export const DEFAULT_TRUST: Record<CharacterId, number> = {
  arsham: 100,
  mobed: 20,
  gordafarid: 15,
  mehrnaz: 15,
  qaren: 20,
  simorgh: 35,
  div: 0,
  haman: 0,
  aqrab: 0,
  bahman: 0,
  zahhak: 0,
  sepahbod: 0,
  ahriman: 0,
};

export const CHARACTERS: Record<CharacterId, CharacterProfile> = {
  arsham: {
    id: 'arsham',
    name: 'هامان',
    title: 'شوالیهٔ سیمرغ و واپسین نگهبان نور',
    regionLabel: 'پارسه',
    speaker: 'arsham',
    accentColor: '#e8b84b',
    cloakColor: '#5a1874',
    hairColor: '#261816',
    skinColor: '#ecc096',
    initialTrust: 100,
    backstory:
      'جنگجویی جوان با شنل ارغوانی و نشان زرین سیمرغ که در شبِ یورش سپاه اهریمن، شمشیر یاقوت‌نشان و سپر سیمرغ خویش را سپر آخرین جرقهٔ فرّ ایزدی کرد تا ایران به دست شب ابدی نیفتد.',
    mainPlotRole: 'قهرمان اصلی سفر هفت‌خوان از تخت جمشید تا هگمتانه.',
  },
  mobed: {
    id: 'mobed',
    name: 'موبد آذرگشسب',
    title: 'پیرِ آتشدان‌های خاموش',
    regionLabel: 'تخت جمشید و کویر لوت',
    speaker: 'mobed',
    accentColor: '#ff9f43',
    cloakColor: '#efe6d0',
    hairColor: '#d9d4c8',
    skinColor: '#d8a47c',
    initialTrust: 20,
    backstory:
      'کهن‌سال‌ترین پاسدار آتشکدهٔ پارسه که هنگام فروریختن ستون‌ها، اخگرِ مقدسِ فرنبغ را در دلِ سینه پنهان ساخت. نیمی از توانش در نفرین شنزارهای لوت فرسوده شده، اما هنوز رازِ شعله‌های جاوید را در سینه دارد.',
    mainPlotRole: 'برافروختن دوبارهٔ آتش مقدس، توانمندسازی نیروی ایزدی هامان و شکستن طلسم سایه در آغاز سفر.',
  },
  gordafarid: {
    id: 'gordafarid',
    name: 'گردآفرید',
    title: 'دژبانِ آوارهٔ مرزهای سپید',
    regionLabel: 'هیرکانیا و پاسارگاد',
    speaker: 'gordafarid',
    accentColor: '#48dbfb',
    cloakColor: '#1f4f7a',
    hairColor: '#24141c',
    skinColor: '#e8b58f',
    initialTrust: 15,
    backstory:
      'فرماندهٔ دلیرِ دژ مرزی که پس از تصرف راهِ شمال به دست گرگ‌های سایه، بازماندگان شهر را در مهِ هیرکانیا پناه داد. او سوگند خورده درفش ربوده‌شدهٔ کاویانی را پیش از رسیدن به آرامگاه کوروش بازپس بگیرد.',
    mainPlotRole: 'بازگرداندن درفش کاویانی، تضعیف سپاه پاسارگاد و پشتیبانی از پایان «سپیده‌دمِ همبستگی».',
  },
  mehrnaz: {
    id: 'mehrnaz',
    name: 'مهرناز ستاره‌شمار',
    title: 'رازدانِ آشیان سیمرغ',
    regionLabel: 'البرز و هگمتانه',
    speaker: 'mehrnaz',
    accentColor: '#a29bfe',
    cloakColor: '#3a2b70',
    hairColor: '#1e162e',
    skinColor: '#e4b292',
    initialTrust: 15,
    backstory:
      'ستاره‌شناسِ رصدخانهٔ البرز و هم‌سخن سیمرغ که از شکاف‌های زمان و فرّ ایزدی آگاه است. او باور دارد تاریکی تنها با شمشیر نمی‌میرد، بلکه نیازمند بیداریِ خرد و هم‌ترازیِ اختران در آسمان هگمتانه است.',
    mainPlotRole: 'گشودن راز تعادلِ فرّ ایزدی، کشف آینهٔ اختران و گشودن پایان «پیمان اختران و فرّ جاوید».',
  },
  qaren: {
    id: 'qaren',
    name: 'قارن فرزند کاوه',
    title: 'نگهبانِ کوره و زنجیر دماوند',
    regionLabel: 'دماوند و هگمتانه',
    speaker: 'qaren',
    accentColor: '#ff6b6b',
    cloakColor: '#5c2b22',
    hairColor: '#2d1c16',
    skinColor: '#cf9268',
    initialTrust: 20,
    backstory:
      'از نسلِ کاوهٔ آهنگر؛ سال‌هاست در دامنه‌های سوزان دماوند از بندهای آهنین ضحاک پاسداری می‌کند. با شکسته شدن زنجیرها به دست اهریمن، چکش پولادین نیاکانش را برداشته تا بار دیگر ضحاک را در بند کشد.',
    mainPlotRole: 'بازسازی سندان کاوه برای تضعیف ضحاک ماردوش و گشودن راه دژ هفت‌رنگ هگمتانه.',
  },
  simorgh: {
    id: 'simorgh',
    name: 'سیمرغ البرز',
    title: 'مرغِ خرد و فرّ ایزدی',
    regionLabel: 'قلهٔ البرز',
    speaker: 'simorgh',
    accentColor: '#ffd32a',
    cloakColor: '#f6c453',
    hairColor: '#ffd27a',
    skinColor: '#ffe9a8',
    initialTrust: 35,
    backstory:
      'نگهبان افسانه‌ای البرز که پرِ زرینش در روزهای تیره پناه پهلوانان ایران‌زمین است و راه آسمان را بر دل‌های پاک می‌گشاید.',
    mainPlotRole: 'هدایت معنوی هامان و داورِ نهایی پیمان نور در پایان سفر.',
  },
  div: {
    id: 'div',
    name: 'دیو سپید',
    title: 'سردار نخستینِ شب',
    regionLabel: 'تالار صدستون تخت جمشید',
    speaker: 'div',
    accentColor: '#cfd5e6',
    cloakColor: '#8c1c28',
    hairColor: '#dfe4f2',
    skinColor: '#ece8f4',
    initialTrust: 0,
    backstory:
      'غولِ سنگدلِ کوهستان‌های شمال که با خاموش شدن مشعل‌های تخت جمشید، در تالار صدستون سنگر گرفته تا هیچ قهرمانی زنده از پارسه بیرون نرود.',
    mainPlotRole: 'نخستین نگهبان بزرگ در پایان مرحلهٔ یکم.',
  },
  haman: {
    id: 'haman',
    name: 'دیو اکوان',
    title: 'دیو گوی‌افکنِ هیرکانی',
    regionLabel: 'اعماق جنگل‌های هیرکانی',
    speaker: 'haman',
    accentColor: '#e89838',
    cloakColor: '#213b26',
    hairColor: '#162015',
    skinColor: '#4c5f42',
    initialTrust: 0,
    backstory:
      'دیوی تنومند از ژرفای بیشه‌های شمال که گوی خاردارِ بی‌دسته‌ای از آهن سیاه را با زنجیر به بازو می‌گرداند و با هر کوبش آن، درختان کهن و صخره‌ها را به لرزه می‌اندازد.',
    mainPlotRole: 'نگهبان و باس مرحلهٔ دوم در پایان جنگل‌های هیرکانی.',
  },
  aqrab: {
    id: 'aqrab',
    name: 'عقرب‌شاهِ سراب',
    title: 'فرمانروای زهر و شنزار',
    regionLabel: 'انتهای کویر لوت',
    speaker: 'aqrab',
    accentColor: '#ff9f43',
    cloakColor: '#4a2511',
    hairColor: '#261209',
    skinColor: '#9c5628',
    initialTrust: 0,
    backstory:
      'هیولایی زره‌پوش در قلب کلوت‌های لوت با انبرهای گداخته و دُمی زهرآگین که از سراب‌های تشنگی جان می‌گیرد و در زیر شن‌ها کمین می‌کند.',
    mainPlotRole: 'نگهبان و باس مرحلهٔ سوم در پایان کویر لوت.',
  },
  bahman: {
    id: 'bahman',
    name: 'بهمن‌دیوِ البرز',
    title: 'غول یخ‌بندِ ستیغِ قاف',
    regionLabel: 'قله‌های یخی البرز',
    speaker: 'bahman',
    accentColor: '#7fe8ff',
    cloakColor: '#1a3554',
    hairColor: '#cdeeff',
    skinColor: '#8ebad4',
    initialTrust: 0,
    backstory:
      'پیکرتراشی از یخ جاویدان و تندباد البرز که با زره بلورین و تبر یخین خود راه آشیان سیمرغ را به روی دلیران بسته است.',
    mainPlotRole: 'نگهبان و باس مرحلهٔ چهارم در فراز رشته‌کوه البرز.',
  },
  zahhak: {
    id: 'zahhak',
    name: 'ضحاک ماردوش',
    title: 'بیدادگرِ رهاشده از بند',
    regionLabel: 'قلهٔ آتشفشانی دماوند',
    speaker: 'zahhak',
    accentColor: '#ff4757',
    cloakColor: '#7a1220',
    hairColor: '#2a1a20',
    skinColor: '#6e4a3a',
    initialTrust: 0,
    backstory:
      'پادشاه ماربرشانه‌ای که فریدون و کاوه او را در غار دماوند به بند کشیدند؛ اکنون با ذوب شدن زنجیرها سر برآورده است.',
    mainPlotRole: 'باس پنجم و آزمون عظیم اراده در قلهٔ دماوند.',
  },
  sepahbod: {
    id: 'sepahbod',
    name: 'سپهبد تاریکِ پاسارگاد',
    title: 'فرماندهٔ گاردِ نفرین‌شده',
    regionLabel: 'باغ شاهی پاسارگاد',
    speaker: 'sepahbod',
    accentColor: '#f6c453',
    cloakColor: '#2c1f3b',
    hairColor: '#1c1526',
    skinColor: '#73657c',
    initialTrust: 0,
    backstory:
      'یکی از فرماندهان باستانی که اسیر افسون شب شد؛ با سپر زره‌پوش سنگین و نیزهٔ تاریکی، از دروازهٔ هگمتانه پاسداری می‌کند.',
    mainPlotRole: 'نگهبان و باس مرحلهٔ ششم در حریم آرامگاه کورش.',
  },
  ahriman: {
    id: 'ahriman',
    name: 'اهریمن',
    title: 'فرمانروای شبِ ابدی',
    regionLabel: 'هفت‌حصار هگمتانه',
    speaker: 'ahriman',
    accentColor: '#ff4d5e',
    cloakColor: '#22081c',
    hairColor: '#12050c',
    skinColor: '#3a1a28',
    initialTrust: 0,
    backstory:
      'سرچشمهٔ تمام سایه‌ها که با شاخ‌های اهریمنی و بال‌های شب بر هفت دیوار هگمتانه چنبره زده است تا نام نور را از جهان بزداید.',
    mainPlotRole: 'دشمن نهایی در هگمتانه که سرنوشت پارس به دست او رقم می‌خورد.',
  },
};

export const SIDE_QUESTS: SideQuestDef[] = [
  {
    id: 'quest-farnbagh',
    title: 'اخگرِ آذر فرنبغ',
    giverKind: 'companion',
    giverId: 'mobed',
    levelIndex: 0,
    objectiveType: 'relic',
    targetCount: 1,
    relicX: 3580,
    relicTitle: 'آتشدانِ خاموشِ فرنبغ',
    relicDesc: 'آتشدانی کهن در تالار شرقی تخت جمشید که باید پیش از نبرد دیو سپید برافروخته شود.',
    summary:
      'موبد آذرگشسب از تو می‌خواهد آتشدان فراموش‌شدهٔ فرنبغ را در میانهٔ تخت جمشید دوباره روشن کنی تا گرمای فرّ ایزدی به تالار بازگردد.',
    mainStoryImpact:
      'روشن شدن این آتشدان زره تاریکی دیو سپید را سست می‌کند و در مسیر کویر لوت نجات‌بخش موبد خواهد بود.',
    rewardText: '+۱ قطعه باستانی · +۵۵ تجربه · برکت «فروغ فرنبغ» (+۲۰٪ بازیابی نیرو)',
    rewardShards: 1,
    rewardXp: 55,
    blessingId: 'blessing-farnbagh',
    blessingName: 'فروغ فرنبغ',
    blessingDesc: 'نیروی ایزدی از ضربه‌ها و دفع‌ها ۲۰٪ سریع‌تر انباشته می‌شود.',
  },
  {
    id: 'quest-persepolis-guards',
    title: 'پاک‌سازی گاردِ سایه',
    giverKind: 'stele',
    giverId: 'arsham',
    steleId: 'stele-0-1',
    levelIndex: 0,
    objectiveType: 'slay',
    targetCount: 5,
    relicTitle: '۵ سرباز و نگهبان سایه در تخت جمشید',
    relicDesc: 'کتیبهٔ نخست از تو می‌خواهد دست‌کم ۵ نگهبان سایه را در تالار صدستون از پای درآوری.',
    summary:
      'کتیبهٔ نخست سوگند نگهبانان را بازخواند: تا پنج تن از سپاهیان تاریکی در تخت جمشید زمین‌گیر نشوند، شکوه تالار بازنخواهد گشت.',
    mainStoryImpact:
      'در هم شکستن صف نخست دشمنان در پارسه، اعتماد به نفس هامان را برای رویارویی با دیو سپید دوچندان می‌کند.',
    rewardText: '+۱ قطعه باستانی · +۶۵ تجربه · +۲ تیر · برکت «تیغ پارسه»',
    rewardShards: 1,
    rewardXp: 65,
    blessingId: 'blessing-persepolis-edge',
    blessingName: 'تیغ پارسه',
    blessingDesc: 'هنگام رسیدن زنجیرهٔ ضربه (کمبو) به ۴ یا بیشتر، +۱ آسیب اضافه می‌زند.',
  },
  {
    id: 'quest-derafsh',
    title: 'بازپس‌گیری درفش کاویانی',
    giverKind: 'companion',
    giverId: 'gordafarid',
    levelIndex: 1,
    objectiveType: 'relic',
    targetCount: 1,
    relicX: 9190,
    relicTitle: 'درفشِ ربوده‌شدهٔ کاویانی',
    relicDesc: 'نشانِ همبستگی ایرانیان که گرگ‌های سایه در دل جنگل هیرکانی پنهان کرده‌اند.',
    summary:
      'درفش کاویانی را از کمینگاه سپاه سایه در اعماق جنگل‌های هیرکانی بازیاب تا امید در دل بازماندگان پاسارگاد زنده بماند.',
    mainStoryImpact:
      'برافراشتن درفش در پاسارگاد پیوند گردآفرید را پایدار می‌سازد و برای گشودن پایان «سپیده‌دم همبستگی» حیاتی است.',
    rewardText: '+۱ قطعه باستانی · +۸۵ تجربه · +۲ جان · برکت «پرچم کاویانی»',
    rewardShards: 1,
    rewardXp: 85,
    blessingId: 'blessing-derafsh',
    blessingName: 'پرچم کاویانی',
    blessingDesc: 'سرعت بازیابی خودکار فرّ ایزدی را ۱۵٪ افزایش می‌دهد.',
  },
  {
    id: 'quest-hyrcanian-wolves',
    title: 'شکار گلهٔ گرگ‌های مه',
    giverKind: 'stele',
    giverId: 'gordafarid',
    steleId: 'stele-1-1',
    levelIndex: 1,
    objectiveType: 'slay',
    targetCount: 6,
    relicTitle: '۶ هیولای کمین‌گر در جنگل هیرکانی',
    relicDesc: 'کتیبهٔ گرز فریدون فرمان می‌دهد پیش از نبرد دیو اکوان، بیشه را از شر ۶ درندهٔ سایه پاک سازی.',
    summary:
      'کتیبهٔ چهارم در ورودی جنگل‌های هیرکانی هشدار می‌دهد: پیش از روبه‌رو شدن با دیو اکوان، باید ۶ تن از کمین‌گران مه را شکار کنی تا مسیر پشتیبانی بازماندگان امن شود.',
    mainStoryImpact:
      'پاک‌سازی مسیر هیرکانی جان کاروانیان شمال را حفظ کرده و مهارت رزمی هامان را صیقل می‌دهد.',
    rewardText: '+۱ قطعه باستانی · +۹۵ تجربه · +۳ تیر · برکت «چنگال بیشه»',
    rewardShards: 1,
    rewardXp: 95,
    blessingId: 'blessing-forest-fang',
    blessingName: 'چنگال بیشه',
    blessingDesc: 'شانس ضربهٔ بحرانی تمام سلاح‌ها را ۶٪ افزایش می‌دهد.',
  },
  {
    id: 'quest-lut-mirage',
    title: 'شکستن کمینگاه لوت',
    giverKind: 'stele',
    giverId: 'mobed',
    steleId: 'stele-2-1',
    levelIndex: 2,
    objectiveType: 'slay',
    targetCount: 6,
    relicTitle: '۶ نگهبان سراب و عقرب در کویر لوت',
    relicDesc: 'کتیبهٔ ششم آیین شکستن نفرین شنزارها را با نابودی ۶ مأمور تاریکی پیوند داده است.',
    summary:
      'کتیبهٔ کلوت‌ها راز کهن کویر لوت را فاش می‌کند: برای شکستن طلسم عطش و سراب، باید ۶ دشمن را در این شنزارهای سوزان از میان برداری.',
    mainStoryImpact:
      'فروپاشی کمینگاه لوت ارتباط میان پارسه و رشته‌کوه البرز را دوباره برقرار می‌سازد.',
    rewardText: '+۱ قطعه باستانی · +۱۱۰ تجربه · +۳۵ فرّ و نیرو · برکت «نگین کویر»',
    rewardShards: 1,
    rewardXp: 110,
    blessingId: 'blessing-lut-gem',
    blessingName: 'نگین کویر',
    blessingDesc: 'فرّ ایزدی را در طول نبرد آهسته و پیوسته بازیابی می‌کند و +۲۰ نیروی اولیه می‌بخشد.',
  },
  {
    id: 'quest-simorgh-mirror',
    title: 'آینهٔ اختران و پر سیمرغ',
    giverKind: 'companion',
    giverId: 'mehrnaz',
    levelIndex: 3,
    objectiveType: 'relic',
    targetCount: 1,
    relicX: 4120,
    relicTitle: 'محرابِ آینهٔ اختران',
    relicDesc: 'صفحهٔ سنگی رصد در بلندی‌های البرز که نور سیمرغ را با زمان پیوند می‌زند.',
    summary:
      'مهرناز می‌خواهد پیش از صعود به دماوند، آینهٔ اختران را در گردنهٔ البرز هم‌تراز کنی تا شکاف زمانِ فرّ ایزدی پایدار شود.',
    mainStoryImpact:
      'تکمیل این آیین دانش کیانی را می‌افزاید و راه دستیابی به پایان رازآلود «پیمان اختران و فرّ جاوید» را هموار می‌کند.',
    rewardText: '+۱ قطعه باستانی · +۱۳۰ تجربه · +۱۰۰ فرّ · برکت «بال سیمرغ» (+۲۵٪ بازیابی فرّ و نیرو)',
    rewardShards: 1,
    rewardXp: 130,
    blessingId: 'blessing-simorgh-wing',
    blessingName: 'بال سیمرغ',
    blessingDesc: 'شتاب بازیابی فرّ ایزدی و انرژی رزمی هامان را +۲۵٪ افزایش می‌دهد.',
  },
  {
    id: 'quest-alborz-icegates',
    title: 'فرود ستون‌های یخی البرز',
    giverKind: 'stele',
    giverId: 'simorgh',
    steleId: 'stele-3-1',
    levelIndex: 3,
    objectiveType: 'walls',
    targetCount: 2,
    relicTitle: '۲ ستون یخین پل‌ساز در دره‌های البرز',
    relicDesc: 'کتیبهٔ هشتم فرمان می‌دهد با شکستن پایهٔ دو ستون باستانی، پل‌های گذر از درهٔ البرز را بگشایی.',
    summary:
      'کتیبهٔ پر سیمرغ پیامی کهن دارد: پل‌های باستانی البرز تنها با فرو افکندن ۲ ستون سنگی و یخین برفراز دره‌ها گشوده می‌شوند.',
    mainStoryImpact:
      'گشودن پل‌های باستانی البرز راه پیشتازان پارس را به دامنه‌های دماوند هموار می‌سازد.',
    rewardText: '+۱ قطعه باستانی · +۱۲۰ تجربه · +۴ تیر · برکت «شکننده‌سنگ»',
    rewardShards: 1,
    rewardXp: 120,
    blessingId: 'blessing-stonebreaker',
    blessingName: 'شکننده‌سنگ',
    blessingDesc: '+۱ آسیب اضافه در برابر زره یخی دشمنان و ستون‌های پل‌ساز.',
  },
  {
    id: 'quest-kaveh-chain',
    title: 'سندان و بندِ کاوه',
    giverKind: 'companion',
    giverId: 'qaren',
    levelIndex: 4,
    objectiveType: 'relic',
    targetCount: 1,
    relicX: 9315,
    relicTitle: 'سندانِ پولادین کاوه',
    relicDesc: 'کورهٔ افسانه‌ای در قلب دماوند برای کوبیدن میخِ مهر پیش از رویارویی با ضحاک.',
    summary:
      'قارن نیازمند بازوی توست تا در میانهٔ گدازه‌های دماوند، میخِ مهر را بر سندان کاوه بکوبی و بندهای ضحاک را دوباره بیدار کنی.',
    mainStoryImpact:
      'کوبیدن میخ مهر بخش بزرگی از توانِ ضحاک ماردوش را می‌شکند و خاندان کاوه را در نبرد پایانی هگمتانه هم‌قسم تو می‌سازد.',
    rewardText: '+۱ قطعه باستانی · +۱۵۰ تجربه · تضعیف ضحاک · برکت «پتک کاوه»',
    rewardShards: 1,
    rewardXp: 150,
    blessingId: 'blessing-kaveh-hammer',
    blessingName: 'پتک کاوه',
    blessingDesc: 'ضربه‌های سنگین گرز و ضربهٔ سوم شمشیر +۱ آسیب پایهٔ اضافه دارند.',
  },
  {
    id: 'quest-pasargadae-oath',
    title: 'پاسداری از حریم کورش',
    giverKind: 'stele',
    giverId: 'gordafarid',
    steleId: 'stele-5-1',
    levelIndex: 5,
    objectiveType: 'slay',
    targetCount: 7,
    relicTitle: '۷ مهاجم زرهپوش در پاسارگاد',
    relicDesc: 'کتیبهٔ پیمان دادگری از تو می‌خواهد ۷ مأمور اهریمن را از حریم آرامگاه کورش برانی.',
    summary:
      'کتیبهٔ دوازدهم در پاسارگاد فریاد دادخواهی سر می‌دهد: با شکست دادن ۷ سرباز و شوالیهٔ سایه، حرمت آرامگاه کورش را پیش از یورش به هگمتانه بازگردان.',
    mainStoryImpact:
      'پاک‌سازی حریم پاسارگاد روحیهٔ سپاه آزادی را پیش از نبرد نهایی با اهریمن در هگمتانه به اوج می‌رساند.',
    rewardText: '+۲ قطعه باستانی · +۱۸۰ تجربه · +۲ جان · برکت «دادِ کورش»',
    rewardShards: 2,
    rewardXp: 180,
    blessingId: 'blessing-cyrus-oath',
    blessingName: 'دادِ کورش',
    blessingDesc: 'دفع موفق ضربه (پری) +۱۰ نیروی ایزدی اضافه و بازیابی بیشتر فرّ می‌بخشد.',
  },
];

export const NPC_PLACEMENTS: NpcPlacement[] = [
  {
    id: 'npc-mobed-0',
    characterId: 'mobed',
    levelIndex: 0,
    x: 1160,
    encounterId: 'mobed-l0',
    questId: 'quest-farnbagh',
  },
  {
    id: 'npc-gordafarid-1',
    characterId: 'gordafarid',
    levelIndex: 1,
    x: 210,
    encounterId: 'gordafarid-l1',
    questId: 'quest-derafsh',
  },
  {
    id: 'npc-mobed-2',
    characterId: 'mobed',
    levelIndex: 2,
    x: 260,
    encounterId: 'mobed-l2',
  },
  {
    id: 'npc-mehrnaz-3',
    characterId: 'mehrnaz',
    levelIndex: 3,
    x: 1790,
    encounterId: 'mehrnaz-l3',
    questId: 'quest-simorgh-mirror',
  },
  {
    id: 'npc-qaren-4',
    characterId: 'qaren',
    levelIndex: 4,
    x: 260,
    encounterId: 'qaren-l4',
    questId: 'quest-kaveh-chain',
  },
  {
    id: 'npc-gordafarid-5',
    characterId: 'gordafarid',
    levelIndex: 5,
    x: 260,
    encounterId: 'gordafarid-l5',
  },
  {
    id: 'npc-mehrnaz-6',
    characterId: 'mehrnaz',
    levelIndex: 6,
    x: 260,
    encounterId: 'council-l6',
  },
];

export const SHADOW_PACT_FLAGS: readonly string[] = [
  'drank-hyrcanian-shadow',
  'lut-mirage-pact',
  'absorbed-qaf-flame',
  'seized-eclipse-crown',
];

export const CROSSROADS_BY_LEVEL: ReadonlyArray<{
  levelIndex: number;
  encounterId: string;
  triggerPct: number;
}> = [
  { levelIndex: 0, encounterId: 'crossroad-0', triggerPct: 0.51 },
  { levelIndex: 1, encounterId: 'crossroad-1', triggerPct: 0.671 },
  { levelIndex: 2, encounterId: 'crossroad-2', triggerPct: 0.725 },
  { levelIndex: 3, encounterId: 'crossroad-3', triggerPct: 0.506 },
  { levelIndex: 4, encounterId: 'crossroad-4', triggerPct: 0.602 },
  { levelIndex: 5, encounterId: 'crossroad-5', triggerPct: 0.785 },
  { levelIndex: 6, encounterId: 'crossroad-6', triggerPct: 0.795 },
];

export const DIALOGUE_NODES: Record<string, DialogueNode> = {
  // Level 0 - Mobed
  'mobed-l0': {
    id: 'mobed-l0',
    characterId: 'mobed',
    speaker: 'mobed',
    mood: 'worried',
    text: 'ای هامان، تو از خاکستر ستون‌ها برخاسته‌ای! دیو سپید آتشدانِ بزرگ فرنبغ را در میانهٔ تالار خاموش کرده است. اگر تنها با خشم بتازی، سایه‌اش بر تو چیره می‌شود.',
    choices: [
      {
        id: 'mobed-l0-pledge',
        label: 'سوگند می‌خورم پیش از نبرد دیو سپید، آتشدان فرنبغ را دوباره برافروزم.',
        consequenceHint: 'اعتماد موبد +۲۵ · آغاز مأموریت «اخگر آذر فرنبغ» · دریافت ۳ تیر · گرایش به شرافت',
        outcomeMessage: 'موبد با لبخندی آرام دست بر سینه گذاشت: «نور فرنبغ در میانهٔ تالار چشم‌انتظار توست!»',
        nextNodeId: 'mobed-l0-after-pledge',
        effects: {
          trustDelta: { mobed: 25 },
          alignmentDelta: { honor: 2, wisdom: 1 },
          startQuestId: 'quest-farnbagh',
          grant: { arrows: 3, energy: 15 },
        },
      },
      {
        id: 'mobed-l0-fury',
        label: 'فرصتی برای آیین نیست؛ تمام آتش باقی‌مانده را در تیغ من بریز تا دیو را بشکافم!',
        consequenceHint: 'اعتماد موبد -۱۰ · دریافت +۴۵ نیروی ایزدی فوری · گرایش به خشم تنهایی',
        outcomeMessage: 'موبد آهی کشید و آخرین اخگرش را در شمشیر تو دمید: «قدرت را گرفتی، اما شعلهٔ معبد خاموش ماند.»',
        effects: {
          trustDelta: { mobed: -10 },
          alignmentDelta: { fury: 2 },
          grant: { energy: 45 },
        },
      },
    ],
  },
  'mobed-l0-after-pledge': {
    id: 'mobed-l0-after-pledge',
    characterId: 'mobed',
    speaker: 'mobed',
    mood: 'calm',
    text: 'وقتی به آتشدانِ طلایی در قلب تالار رسیدی، با کلید تعامل آن را بیدار کن. گرمایش سپر دیو سپید را ذوب خواهد کرد.',
    choices: [
      {
        id: 'mobed-l0-close',
        label: 'به سوی آتشدان فرنبغ می‌تازم.',
        consequenceHint: 'بازگشت به نبرد با برکت موبد',
        outcomeMessage: 'مسیر مأموریت فرعی در تخت جمشید روشن شد.',
        effects: {},
      },
    ],
  },

  // Level 1 - Gordafarid
  'gordafarid-l1': {
    id: 'gordafarid-l1',
    characterId: 'gordafarid',
    speaker: 'gordafarid',
    mood: 'determined',
    text: 'هامان؟ پس افسانهٔ زنده ماندنت راست بود! من گردآفریدم؛ گرگ‌های سایه درفش کاویانی را ربوده‌اند و در ژرفای بیشهٔ هیرکانی پنهان کرده‌اند. بی‌این درفش، یاران ما در پاسارگاد دل‌سرد خواهند شد.',
    choices: [
      {
        id: 'gord-l1-accept',
        label: 'بی‌درفش کاویانی ایران یگانه نمی‌شود؛ آن را از دل مه بازمی‌گردانم.',
        consequenceHint: 'اعتماد گردآفرید +۲۵ · آغاز مأموریت «بازپس‌گیری درفش کاویانی» · دریافت +۱ جان · گرایش به اتحاد',
        outcomeMessage: 'گردآفرید سر نیزه‌اش را بر زمین کوبید: «در انتهای بیشه و سپس در پاسارگاد چشم‌انتظار پرچمم!»',
        nextNodeId: 'gordafarid-l1-after',
        effects: {
          trustDelta: { gordafarid: 25 },
          alignmentDelta: { honor: 2 },
          startQuestId: 'quest-derafsh',
          grant: { hp: 1 },
        },
      },
      {
        id: 'gord-l1-supplies',
        label: 'راه دراز است و دشمن بسیار؛ همین تیرها و توشه را به من بسپار و سنگر را نگه دار.',
        consequenceHint: 'اعتماد گردآفرید -۵ · دریافت +۶ تیر و +۲۵ نیروی ایزدی · صرف‌نظر از مأموریت درفش',
        outcomeMessage: 'گردآفرید تیردانش را به تو داد، اما نگاهش سرد شد: «امیدوارم شمشیرت جای پرچم را بگیرد…»',
        effects: {
          trustDelta: { gordafarid: -5 },
          alignmentDelta: { fury: 1 },
          grant: { arrows: 6, energy: 25 },
        },
      },
    ],
  },
  'gordafarid-l1-after': {
    id: 'gordafarid-l1-after',
    characterId: 'gordafarid',
    speaker: 'gordafarid',
    mood: 'joyful',
    text: 'در میان بیشه، به شاخسارهای پیچک و چشمهٔ سایه دقت کن؛ دیو اکوان دیده‌بانانی گمارده و ریشه‌های جنگل نجوا می‌کنند.',
    choices: [
      {
        id: 'gord-l1-after-go',
        label: 'درفش را از چنگ مه بیرون می‌کشم و راه را باز می‌کنم.',
        consequenceHint: 'ورود به نبرد بیشه با عزم هم‌پیمانان',
        outcomeMessage: 'پرچم‌داران هیرکان به حرکت درآمدند.',
        effects: {},
      },
    ],
  },

  // Level 2 - Mobed in Lut Desert
  'mobed-l2': {
    id: 'mobed-l2',
    characterId: 'mobed',
    speaker: 'mobed',
    mood: 'wounded',
    text: 'آه هامان… نفرین شنزارهای لوت نفسم را بریده است. اگر اندکی از فرّ ایزدی‌ات را به من ببخشی تا تندباد را آرام کنم، راز پنهانِ گذر از کویر و سپر عقرب‌ها را به تو خواهم سپرد.',
    choices: [
      {
        id: 'mobed-l2-share',
        label: 'نیمی از فرّ ایزدی‌ام از آنِ تو؛ جان یک دانا از شتاب من ارزشمندتر است.',
        consequenceHint: 'اعتماد موبد +۳۰ · کاهش ۳۰ فرّ کنونی · دریافت +۲ جان و +۴ تیر · گرایش به خرد و همبستگی',
        outcomeMessage: 'چهرهٔ موبد آرام و روشن شد: «فرّ تو چون باران بر کویر نشست؛ سپر بگیر تا تیرهای زهرآگین برگردند!»',
        effects: {
          trustDelta: { mobed: 30 },
          alignmentDelta: { wisdom: 2, honor: 1 },
          grant: { farr: -30, hp: 2, arrows: 4 },
        },
      },
      {
        id: 'mobed-l2-keep',
        label: 'این گرما فرصت درنگ نمی‌دهد؛ فرّ را برای نبرد البرز و دماوند نگاه می‌دارم.',
        consequenceHint: 'اعتماد موبد -۱۵ · فرّ ایزدی کامل (۱۰۰٪) · گرایش به مسیر تنهایی',
        outcomeMessage: 'موبد در سایهٔ صخره چشم فرو بست و تنها باد داغ کویر پاسخ داد.',
        effects: {
          trustDelta: { mobed: -15 },
          alignmentDelta: { fury: 2 },
          grant: { farr: 40 },
        },
      },
    ],
  },

  // Level 3 - Mehrnaz in Alborz
  'mehrnaz-l3': {
    id: 'mehrnaz-l3',
    characterId: 'mehrnaz',
    speaker: 'mehrnaz',
    mood: 'mystic',
    text: 'درود بر پاسدار نور! من مهرناز، ستاره‌شمارِ البرزم. سیمرغ دیشب بر فراز آینهٔ اختران گریست؛ اگر آینه را در میانهٔ کوهستان هم‌تراز کنی، چرخهٔ سایهٔ اهریمن برای همیشه آسیب‌پذیر می‌شود.',
    choices: [
      {
        id: 'mehrnaz-l3-align',
        label: 'آیین اختران را زنده می‌کنم تا نورِ حقیقت، نه فقط خون، پیروز شود.',
        consequenceHint: 'اعتماد مهرناز +۲۵ · آغاز مأموریت «آینهٔ اختران» · افزایش حکمت +۲ · دریافت +۲۰ فرّ',
        outcomeMessage: 'چشم‌های مهرناز درخشید: «اختران با نام تو هم‌صدا شدند؛ محراب آینه در میان گردنهٔ البرز منتظر توست.»',
        effects: {
          trustDelta: { mehrnaz: 25, simorgh: 15 },
          alignmentDelta: { wisdom: 3 },
          startQuestId: 'quest-simorgh-mirror',
          grant: { farr: 20 },
        },
      },
      {
        id: 'mehrnaz-l3-blade',
        label: 'سرنوشت را ستاره‌ها نمی‌نویسند؛ شمشیر و گرزِ ما تعیین‌کننده است!',
        consequenceHint: 'اعتماد مهرناز -۱۰ · دریافت +۴۰ نیروی ایزدی · گرایش به خشم جنگجو',
        outcomeMessage: 'مهرناز اسطرلابش را فرو گذاشت: «پهلوانی که آسمان را نشنود، بارِ سنگین‌تری بر دوش خواهد کشید.»',
        effects: {
          trustDelta: { mehrnaz: -10 },
          alignmentDelta: { fury: 2 },
          grant: { energy: 40 },
        },
      },
    ],
  },

  // Level 4 - Qaren at Damavand
  'qaren-l4': {
    id: 'qaren-l4',
    characterId: 'qaren',
    speaker: 'qaren',
    mood: 'angry',
    text: 'به دماوند خوش آمدی، هم‌رزم! من قارن، از تخمهٔ کاوهٔ آهنگرم. ضحاک زنجیرهای هزارساله را ذوب کرده؛ اما اگر در قلب آتشفشان میخِ مهر را بر سندان کاوه بکوبی، بندِ کهن دوباره بر شانه‌اش فرود می‌آید!',
    choices: [
      {
        id: 'qaren-l4-forge',
        label: 'سندان کاوه را از آتش بیرون می‌کشم و میخِ مهر را بر آن می‌کوبم!',
        consequenceHint: 'اعتماد قارن +۳۰ · آغاز مأموریت «سندان و بند کاوه» (تضعیف ضحاک) · شرافت +۲',
        outcomeMessage: 'قارن چکشش را بالا برد: «دَم کوره در میانهٔ کوه روشن است؛ صدای پتک تو لرزه بر اندام ضحاک خواهد انداخت!»',
        nextNodeId: 'qaren-l4-after',
        effects: {
          trustDelta: { qaren: 30 },
          alignmentDelta: { honor: 2 },
          startQuestId: 'quest-kaveh-chain',
          grant: { hp: 1, arrows: 3 },
        },
      },
      {
        id: 'qaren-l4-rush',
        label: 'به زنجیر نیاز نیست؛ ضحاک را همین‌جا و با نیروی کامل خودم در هم می‌شکنم!',
        consequenceHint: 'اعتماد قارن -۵ · دریافت +۵ تیر و +۳۵ نیرو · نبرد با ضحاک در توان کامل',
        outcomeMessage: 'قارن سر تکان داد: «پس مواظب مارهای شانه‌اش باش، پهلوان؛ خشمش هیچ بندی نمی‌شناسد!»',
        effects: {
          trustDelta: { qaren: -5 },
          alignmentDelta: { fury: 2 },
          grant: { arrows: 5, energy: 35 },
        },
      },
    ],
  },
  'qaren-l4-after': {
    id: 'qaren-l4-after',
    characterId: 'qaren',
    speaker: 'qaren',
    mood: 'determined',
    text: 'آهنگران ما منتظر ضربهٔ نخستین تو بر سندان کاوه‌اند. وقتی بندها سرخ شد، زره پولادین ضحاک دیگر تاب گرزت را نمی‌آورد.',
    choices: [
      {
        id: 'qaren-l4-after-go',
        label: 'به سوی دهانهٔ آتشفشان دماوند پیش می‌روم.',
        consequenceHint: 'آغاز نبرد دماوند همراه با مأموریت سندان کاوه',
        outcomeMessage: 'جرقهٔ آتش کوره در سلاح تو نشست.',
        effects: {},
      },
    ],
  },

  // Level 5 - Gordafarid in Pasargadae
  'gordafarid-l5': {
    id: 'gordafarid-l5',
    characterId: 'gordafarid',
    speaker: 'gordafarid',
    mood: 'joyful',
    text: 'پاسارگاد در برابر آرامگاه کورش ایستاده است! چه در جنگل درفش را یافته باشی و چه نه، در آستانهٔ هگمتانه باید تصمیم بگیری سرزمین رهایی‌یافته بر چه بنیانی ساخته شود.',
    choices: [
      {
        id: 'gord-l5-freedom',
        label: 'بر پایهٔ داد، همبستگیِ همهٔ مردمان و نگهبانی از آزادی؛ همراهانمان را فرابخوان!',
        consequenceHint: 'اعتماد گردآفرید +۲۰ و قارن +۱۰ · +۲ جان و +۲۵ فرّ · گرایش نیرومند به «سپیده‌دم همبستگی»',
        outcomeMessage: 'گردآفرید با غرور شمشیر کشید: «یاران از هر گوشهٔ پارس در دروازهٔ هگمتانه پشت‌سر تو خواهند ایستاد!»',
        effects: {
          trustDelta: { gordafarid: 20, qaren: 10 },
          alignmentDelta: { honor: 3 },
          grant: { hp: 2, farr: 25 },
        },
      },
      {
        id: 'gord-l5-vigil',
        label: 'پس از این همه خون، تنها دیوارهای ستبر و تیغ بیدار نگهبانِ ایران خواهد بود.',
        consequenceHint: 'اعتماد گردآفرید -۱۰ · دریافت +۵۰ نیروی ایزدی و +۴ تیر · گرایش به «پاسدار تنها»',
        outcomeMessage: 'آرامگاه کورش در سکوت سنگین فرو رفت؛ گردآفرید نگاهش را به افق سرخ هگمتانه دوخت.',
        effects: {
          trustDelta: { gordafarid: -10 },
          alignmentDelta: { fury: 3 },
          grant: { energy: 50, arrows: 4 },
        },
      },
    ],
  },

  // Level 6 - Final Council at Ecbatana
  'council-l6': {
    id: 'council-l6',
    characterId: 'mehrnaz',
    speaker: 'mehrnaz',
    mood: 'mystic',
    category: 'strategic',
    dilemmaTitle: 'شورای پایانی هگمتانه: آرایش یورش نهایی',
    text: 'اینک هفت حصارِ هگمتانه پیش روی توست و اهریمن در دل تالار پایانی نفس می‌کشد. چگونه این شبِ هزارساله را به سپیده‌دم گره خواهی زد، هامان؟',
    choices: [
      {
        id: 'council-l6-union',
        label: 'با یاری گردآفرید، قارن و موبد؛ همه با هم دیوار شب را می‌شکنیم!',
        category: 'moral',
        consequenceHint: 'اعتماد یاران +۱۵ · +۲ جان و +۴۰ نیرو · تضعیف اولیهٔ اهریمن و تقویت پایان «سپیده‌دم همبستگی»',
        consequenceSummary: 'هم‌پیمانی نهایی یاران در هگمتانه و شکسته شدن سپر نخستین اهریمن.',
        outcomeMessage: 'مشعل هفت‌حصار با هم‌صدایی یاران زبانه کشید و سایهٔ اهریمن لرزید!',
        effects: {
          trustDelta: { gordafarid: 15, qaren: 15, mobed: 15 },
          alignmentDelta: { honor: 3 },
          setFlag: 'final-council-union',
          grant: { hp: 2, energy: 40, bossWeakness: true },
        },
      },
      {
        id: 'council-l6-stars',
        label: 'فرّ ایزدی را با خردِ سیمرغ و آینهٔ اختران می‌آمیزم تا چرخهٔ تاریکی برای همیشه بسته شود.',
        category: 'strategic',
        consequenceHint: 'اعتماد مهرناز و سیمرغ +۲۰ · +۱۰۰ فرّ ایزدی و +۵ تیر · تقویت پایان «پیمان اختران»',
        consequenceSummary: 'هم‌ترازی آینهٔ اختران بر فراز هگمتانه و گشوده شدن مسیر پیمان خرد.',
        outcomeMessage: 'ستارگان بر فراز هگمتانه صف کشیدند و پرِ نورانی سیمرغ در دستانت تابید.',
        effects: {
          trustDelta: { mehrnaz: 20, simorgh: 20 },
          alignmentDelta: { wisdom: 4 },
          setFlag: 'final-council-stars',
          grant: { farr: 100, arrows: 5 },
        },
      },
      {
        id: 'council-l6-alone',
        label: 'این نبردِ تنهای من است؛ همه عقب بمانید تا خشمِ پارسه را یک‌تنه بر سر اهریمن فرود آورم!',
        category: 'strategic',
        consequenceHint: 'دریافت +۷۰ نیروی ایزدی · +۴ تیر · مسیر «فداکاری پاسدار تنها»',
        consequenceSummary: 'دوری گزیدن از یاران در آستانهٔ کاخ اهریمن و اتکا به نبرد انفرادی.',
        outcomeMessage: 'دروازهٔ هفت‌حصار به روی تو تنها بسته شد؛ شمشیرت در شعلهٔ خشم سفید گشت.',
        effects: {
          trustDelta: { gordafarid: -10, mehrnaz: -10 },
          alignmentDelta: { fury: 4 },
          setFlag: 'final-council-alone',
          grant: { energy: 70, arrows: 4 },
        },
      },
    ],
  },

  // ===========================================================================
  // 7 MANDATORY MORAL & STRATEGIC STORY CROSSROADS (ONE PER KHAN)
  // ===========================================================================
  'crossroad-0': {
    id: 'crossroad-0',
    characterId: 'mobed',
    speaker: 'mobed',
    mood: 'worried',
    category: 'moral',
    isCrossroad: true,
    dilemmaTitle: 'دوراهی اخلاقی خوان یکم: اسیران تالار صدستون',
    text: 'در پسِ ستون‌های فرو ریختهٔ پارسه، گروهی از نگهبانان زخمی و مردمان شهر محاصره شده‌اند و پیش‌قراولان دیو سپید به سوی آنان می‌تازند. اگر درنگ کنی فرصت غافلگیری را از دست می‌دهی، اما رها کردنشان ننگی ابدی است!',
    choices: [
      {
        id: 'cr0-save-captives',
        label: 'راه فرار را باز می‌کنم و تا پنهان شدن اسیران، سد راه سپاه دیو می‌شوم.',
        category: 'moral',
        consequenceHint: 'شرافت +۳ · اعتماد موبد +۲۰ · کاهش ۱۵ فرّ فعلی · نجات‌یافتگان در هگمتانه یاری‌ات خواهند داد',
        consequenceSummary: 'نجات اسیران تالار صدستون؛ سپاس بازماندگان و تضعیف گارد دیو سپید.',
        outcomeMessage: 'مردمان آزادشده با اشک و درود گریختند؛ سپر روحیهٔ یاران در سراسر پارس جان گرفت.',
        effects: {
          trustDelta: { mobed: 20, gordafarid: 10 },
          alignmentDelta: { honor: 3 },
          setFlag: 'saved-persepolis-captives',
          grant: { farr: -15, hp: 1, bossWeakness: true },
        },
      },
      {
        id: 'cr0-oil-trap',
        label: 'مشعل‌های روغنِ ایوان را می‌شکنم تا دیوارهٔ آتش مسیر تعقیب را ببندد و اسیران از راه مخفی بگریزند.',
        category: 'strategic',
        consequenceHint: 'حکمت +۳ · +۳۵ نیروی ایزدی · +۱ قطعه باستانی · تاکتیک آتش‌بند در پارسه',
        consequenceSummary: 'انفجار مخزن روغن پارسه؛ مسدود شدن راه کمکی دشمن و کشف ۱ قطعه باستانی.',
        outcomeMessage: 'زبانهٔ آتش در دهلیز پیچید و صف دشمن را شکافت؛ در خاکستر ایوان نشان باستانی درخشید.',
        effects: {
          trustDelta: { mobed: 10 },
          alignmentDelta: { wisdom: 3 },
          setFlag: 'persepolis-fire-trap',
          grant: { energy: 35, shards: 1 },
        },
      },
      {
        id: 'cr0-rush-div',
        label: 'زمان برای درنگ نیست؛ با خشم تمام به قلب لشکر دیو سپید یورش می‌برم!',
        category: 'strategic',
        consequenceHint: 'خشم +۳ · اعتماد موبد -۱۵ · +۶۰ نیروی ایزدی و +۴ تیر · واکنش تلخ همراهان در آینده',
        consequenceSummary: 'یورش بی‌درنگ و چشم‌پوشی از اسیران پارسه برای حفظ شتاب نبرد.',
        outcomeMessage: 'تیغت راه خونین گشود و دشمنان را پراکند، اما فریاد جاماندگان در پشت سر خاموش شد.',
        effects: {
          trustDelta: { mobed: -15 },
          alignmentDelta: { fury: 3 },
          setFlag: 'abandoned-persepolis-captives',
          grant: { energy: 60, arrows: 4 },
        },
      },
    ],
  },

  'crossroad-1': {
    id: 'crossroad-1',
    characterId: 'gordafarid',
    speaker: 'gordafarid',
    mood: 'determined',
    category: 'strategic',
    isCrossroad: true,
    dilemmaTitle: 'تصمیم استراتژیک خوان دوم: کمینگاه بیشهٔ هیرکانی',
    text: 'در مه سنگین هیرکانی دو پیام هم‌زمان می‌رسد: کاروان یاران گردآفرید میان گرگ‌های سایه گیر افتاده، در سوی دیگر انبار مهمات دیو اکوان بی‌محافظ رها شده و چشمه‌ای از مه تاریک در کنار ریشه‌ها می‌جوشد.',
    choices: [
      {
        id: 'cr1-rescue-caravan',
        label: 'انبار دشمن را رها می‌کنم و برای نجات کاروان یاران گردآفرید می‌شتابم.',
        category: 'moral',
        consequenceHint: 'شرافت +۳ · اعتماد گردآفرید +۲۵ · +۲ جان و +۳ تیر · پیوند استوار در پاسارگاد',
        consequenceSummary: 'نجات کاروان هیرکانی؛ گردآفرید و دیده‌بانانش تا پایان نبرد وفادار می‌مانند.',
        outcomeMessage: 'گرگ‌های مه زیر ضربات تو گریختند و پرچم‌داران هیرکان با سپاس توشهٔ نبرد را بخشیدند.',
        effects: {
          trustDelta: { gordafarid: 25 },
          alignmentDelta: { honor: 3 },
          setFlag: 'rescued-hyrcanian-caravan',
          grant: { hp: 2, arrows: 3 },
        },
      },
      {
        id: 'cr1-sabotage-akvan',
        label: 'مخفیانه تله‌ها و انبار تدارکات دیو اکوان را نابود می‌کنم تا نبرد پایانی آسان‌تر شود.',
        category: 'strategic',
        consequenceHint: 'حکمت +۳ · تضعیف زره دیو اکوان · +۱ قطعه باستانی و +۳۰ نیرو',
        consequenceSummary: 'انهدام تدارکات دیو اکوان و تضعیف مستقیم باس خوان دوم.',
        outcomeMessage: 'صف مهمات دیو اکوان فرو ریخت و زره سنگین او در انتهای بیشه آسیب‌پذیر شد.',
        effects: {
          trustDelta: { mehrnaz: 10 },
          alignmentDelta: { wisdom: 3 },
          setFlag: 'sabotaged-akvan-depot',
          grant: { bossWeakness: true, shards: 1, energy: 30 },
        },
      },
      {
        id: 'cr1-drink-shadow',
        label: 'از چشمهٔ سایهٔ بیشه می‌نوشم تا نیروی ممنوعه و سرعت تاریکی را در رگ‌هایم آزاد کنم!',
        category: 'strategic',
        consequenceHint: 'خشم +۳ · پیمان سایه (۱ از ۳) · اعتماد گردآفرید -۱۵ · -۱ جان در ازای +۸۵ نیروی انفجاری',
        consequenceSummary: 'پذیرش نخستین پیمان سایه در بیشه؛ قدرت فوری به بهای زخم درونی.',
        outcomeMessage: 'سردی سایه در خونت دوید و شعلهٔ بنفش تیغت را دربر گرفت؛ گامی به تاج خاکستر نزدیک‌تر شدی.',
        effects: {
          trustDelta: { gordafarid: -15, simorgh: -10 },
          alignmentDelta: { fury: 3 },
          setFlag: 'drank-hyrcanian-shadow',
          grant: { hp: -1, energy: 85, farr: 25 },
        },
      },
    ],
  },

  'crossroad-2': {
    id: 'crossroad-2',
    characterId: 'mobed',
    speaker: 'mobed',
    mood: 'calm',
    category: 'moral',
    isCrossroad: true,
    dilemmaTitle: 'دوراهی اخلاقی خوان سوم: آخرین چشمهٔ کلوت لوت',
    text: 'در گرمای طاقت‌فرسای لوت، یک دیده‌بان زخمی و اسیر از سپاه دشمن در برابر آخرین مشک آبِ حیات التماس می‌کند. نگهداشتن آب جان خودت را برای نبرد عقرب‌شاه بیمه می‌کند، اما بخشیدن یا پیمان سراب سرنوشت دیگری می‌سازد.',
    choices: [
      {
        id: 'cr2-spare-scout',
        label: 'نیمی از آب را به اسیر تشنه می‌دهم و در برابر گذشت، راه مخفی کمینگاه عقرب‌شاه را می‌پرسم.',
        category: 'moral',
        consequenceHint: 'شرافت +۲ و حکمت +۲ · اعتماد موبد +۱۵ · +۳۵ فرّ، +۱ قطعه باستانی و تضعیف عقرب‌شاه',
        consequenceSummary: 'بخشش دیده‌بان لوت؛ افشای نقطهٔ ضعف عقرب‌شاه و پیوند آشتی در کویر.',
        outcomeMessage: 'اسیر با شگفتی آب نوشید و نقطهٔ ضعف زره عقرب‌شاه را پیش از گریختن فاش کرد.',
        effects: {
          trustDelta: { mobed: 15, simorgh: 10 },
          alignmentDelta: { honor: 2, wisdom: 2 },
          setFlag: 'spared-lut-scout',
          grant: { farr: 35, shards: 1, bossWeakness: true },
        },
      },
      {
        id: 'cr2-keep-water',
        label: 'آب حیات متعلق به نجات‌دهندگان ایران است؛ آن را برای پایداری در نبرد نگه می‌دارم.',
        category: 'strategic',
        consequenceHint: 'حکمت +۲ · +۲ جان و +۴ تیر · آمادگی کامل جسمی در لوت',
        consequenceSummary: 'حفظ ذخیرهٔ آب برای رویارویی مستقیم با طوفان و عقرب‌های لوت.',
        outcomeMessage: 'نیروی تنت با نوشیدن آب پایدار شد و راه کلوت‌ها را با احتیاط پیمودی.',
        effects: {
          alignmentDelta: { wisdom: 2 },
          setFlag: 'preserved-lut-water',
          grant: { hp: 2, arrows: 4 },
        },
      },
      {
        id: 'cr2-mirage-pact',
        label: 'آب را بر خاک سرخ می‌ریزم و آتش سرابِ لوت را به درون شمشیرم فرامی‌خوانم!',
        category: 'strategic',
        consequenceHint: 'خشم +۴ · پیمان سایه (۲ از ۳) · اعتماد موبد -۱۵ · +۸۰ نیرو و +۱ گوهر نور',
        consequenceSummary: 'پذیرش پیمان سراب سرخ؛ شعلهٔ تند تاریکی در تیغ و دوری از آیین موبد.',
        outcomeMessage: 'سراب کویر زبانه کشید و در قبضهٔ تیغت نشست؛ نگاه موبد از دوردست رنگ اندوه گرفت.',
        effects: {
          trustDelta: { mobed: -15 },
          alignmentDelta: { fury: 4 },
          setFlag: 'lut-mirage-pact',
          grant: { energy: 80, lightOrbs: 1 },
        },
      },
    ],
  },

  'crossroad-3': {
    id: 'crossroad-3',
    characterId: 'mehrnaz',
    speaker: 'mehrnaz',
    mood: 'mystic',
    category: 'moral',
    isCrossroad: true,
    dilemmaTitle: 'دوراهی کیانی خوان چهارم: گواه خرد سیمرغ',
    text: 'بر ستیغ بورانِ البرز، مهرناز و پرِ سیمرغ راه رصدخانهٔ یخی را نشان می‌دهند: می‌توانی با شکیبایی طومار اختران را بخوانی، گذرگاه کوهستان را برای هم‌رزمان باز کنی، یا با شکستن یخچال، توان سیمرغ را به زور به تیغت ببندی.',
    choices: [
      {
        id: 'cr3-simorgh-wisdom',
        label: 'آیین ستارگان و پیام سیمرغ را می‌پذیرم تا ریشهٔ طلسم اهریمن آشکار شود.',
        category: 'strategic',
        consequenceHint: 'حکمت +۴ · اعتماد مهرناز و سیمرغ +۲۵ · +۴۵ فرّ و +۱ گوهر نور · گام بزرگ سوی «پیمان اختران»',
        consequenceSummary: 'هم‌سویی با خرد سیمرغ و آشکار شدن راز شکاف زمان بر فراز البرز.',
        outcomeMessage: 'پرهای زرین سیمرغ بر گرد سرت چرخیدند و نقشهٔ اختران در ذهن تو روشن گشت.',
        effects: {
          trustDelta: { mehrnaz: 25, simorgh: 25 },
          alignmentDelta: { wisdom: 4 },
          setFlag: 'embraced-simorgh-wisdom',
          grant: { farr: 45, lightOrbs: 1 },
        },
      },
      {
        id: 'cr3-open-pass',
        label: 'یخ‌های گذرگاه را کنار می‌زنم تا قارن و یاران بتوانند از البرز عبور کنند.',
        category: 'moral',
        consequenceHint: 'شرافت +۳ · اعتماد قارن +۲۰ و گردآفرید +۱۵ · +۲ جان و +۳ تیر',
        consequenceSummary: 'گشودن گذرگاه کوهستانی برای پیوستن هم‌رزمان و نیروهای کمکی.',
        outcomeMessage: 'فریاد شادی دیده‌بانان در دره پیچید؛ راه دماوند برای سپاه یاران گشوده شد.',
        effects: {
          trustDelta: { qaren: 20, gordafarid: 15 },
          alignmentDelta: { honor: 3 },
          setFlag: 'opened-alborz-pass',
          grant: { hp: 2, arrows: 3 },
        },
      },
      {
        id: 'cr3-shatter-glacier',
        label: 'با خشم تندر یخچال البرز را می‌شکافم؛ هیچ کوهی جلودار شمشیر من نیست!',
        category: 'strategic',
        consequenceHint: 'خشم +۳ · اعتماد سیمرغ -۱۵ · +۶۵ نیروی ایزدی و +۱ قطعه باستانی',
        consequenceSummary: 'درهم شکستن صخره‌های مقدس البرز با خشم و فاصله گرفتن از مهر سیمرغ.',
        outcomeMessage: 'بهمن سنگین در دره غلتید و قطعهٔ باستانی نمایان شد، اما سیمرغ بال در ابر پنهان کرد.',
        effects: {
          trustDelta: { simorgh: -15, mehrnaz: -10 },
          alignmentDelta: { fury: 3 },
          setFlag: 'shattered-alborz-glacier',
          grant: { energy: 65, shards: 1 },
        },
      },
      {
        id: 'cr3-persepolis-beacon',
        label: 'مشعل آذر پارسه را بر ستیغ البرز برافروز تا بازماندگان و ستارگان هم‌زمان راه را بشناسند!',
        category: 'moral',
        requiresAnyFlag: ['saved-persepolis-captives', 'persepolis-fire-trap'],
        unlockBadgeFa: 'گشوده‌شده با انتخاب پارسه (نجات یا آتش‌بند)',
        unlockBadgeEn: 'Unlocked via Parsa Choice (Rescue or Fire-Trap)',
        consequenceHint: 'شرافت +۳ و حکمت +۲ · اعتماد موبد و مهرناز +۲۰ · +۵۰ فرّ و +۲ جان · گرایش به «باززایی ققنوس»',
        consequenceSummary: 'افروختن مشعل پیوند پارسه بر قلهٔ البرز؛ هم‌افزایی آتش و اختران.',
        outcomeMessage: 'ستون آتشِ زرین بر برف البرز شعله کشید و سرود امید تا دشت‌های پارس پیچید!',
        effects: {
          trustDelta: { mobed: 20, mehrnaz: 20 },
          alignmentDelta: { honor: 3, wisdom: 2 },
          setFlag: 'alborz-persepolis-beacon',
          grant: { hp: 2, farr: 50 },
        },
      },
    ],
  },

  'crossroad-4': {
    id: 'crossroad-4',
    characterId: 'qaren',
    speaker: 'qaren',
    mood: 'determined',
    category: 'strategic',
    isCrossroad: true,
    dilemmaTitle: 'تصمیم استراتژیک خوان پنجم: بهای زنجیر ضحاک',
    text: 'در آتشفشان دماوند، بندهای هزارسالهٔ ضحاک گداخته شده‌اند. قارن فریاد می‌زند که برای بستن دوبارهٔ شانهٔ ماردوش به نیمی از فرّ ایزدی تو نیاز دارد؛ اما راه انحراف گدازه یا جذب شعلهٔ سیاه قاف نیز پیش روی توست.',
    choices: [
      {
        id: 'cr4-seal-chains',
        label: 'بخشی از فرّ ایزدی‌ام را فدا می‌کنم تا بند کاوه دوباره بر شانهٔ ضحاک کوبیده شود!',
        category: 'moral',
        consequenceHint: 'شرافت +۴ · اعتماد قارن +۲۵ · کاهش ۳۵ فرّ · تضعیف شدید ضحاک و +۱ قطعه باستانی',
        consequenceSummary: 'ایثار فرّ ایزدی برای احیای بندهای کاوه و شکستن قدرت ضحاک.',
        outcomeMessage: 'زنجیرهای پولادین در نور ایزدی سرخ شدند و نعرهٔ خشم‌آلود ضحاک در دهانهٔ کوه پیچید!',
        effects: {
          trustDelta: { qaren: 25 },
          alignmentDelta: { honor: 4 },
          setFlag: 'sacrificed-farr-for-chains',
          grant: { farr: -35, bossWeakness: true, shards: 1 },
        },
      },
      {
        id: 'cr4-divert-lava',
        label: 'ستون‌های بازالتی را می‌شکنم تا گدازه زیر پای پیش‌قراولان ضحاک منحرف شود.',
        category: 'strategic',
        consequenceHint: 'حکمت +۳ · +۴۵ نیروی ایزدی و +۵ تیر · برتری تاکتیکی در دهانهٔ دماوند',
        consequenceSummary: 'منحرف کردن جریان مذاب دماوند به سود تاکتیک نبرد و حفظ توان پهلوان.',
        outcomeMessage: 'جریان گدازه مسیر سپاه سایه را مسدود کرد و آسمان قله برای نبرد تو پاک ماند.',
        effects: {
          trustDelta: { mehrnaz: 10 },
          alignmentDelta: { wisdom: 3 },
          setFlag: 'diverted-damavand-lava',
          grant: { energy: 45, arrows: 5 },
        },
      },
      {
        id: 'cr4-absorb-qaf',
        label: 'شعلهٔ سیاه کوه قاف را در قلبم می‌بلعم تا ضحاک را با آتش خودش بسوزانم!',
        category: 'strategic',
        consequenceHint: 'خشم +۴ · پیمان سایه (۳ از ۳) · اعتماد قارن -۲۰ · -۱ جان در ازای +۹۰ نیرو و +۱ گوهر نور',
        consequenceSummary: 'پذیرش کامل شعلهٔ سایهٔ قاف؛ دگرگونی تاریک نیرو به بهای رنج یاران.',
        outcomeMessage: 'شرارهٔ سیاه بر زرهت نشست و چشمانت به رنگ آتش بنفش درخشید؛ پیمان سایه کامل شد!',
        effects: {
          trustDelta: { qaren: -20, mobed: -10 },
          alignmentDelta: { fury: 4 },
          setFlag: 'absorbed-qaf-flame',
          grant: { hp: -1, energy: 90, lightOrbs: 1 },
        },
      },
    ],
  },

  'crossroad-5': {
    id: 'crossroad-5',
    characterId: 'gordafarid',
    speaker: 'gordafarid',
    mood: 'worried',
    category: 'moral',
    isCrossroad: true,
    dilemmaTitle: 'دوراهی اخلاقی خوان ششم: داوری سردارِ افسون‌شده در پاسارگاد',
    text: 'در سایهٔ آرامگاه کورش، یکی از فرماندهان کهنِ گارد پاسارگاد که افسون شب بر ذهنش چیره شده بود زانو می‌زند و طلب آمرزش می‌کند. آیا به دادِ کورش او را می‌بخشی، راز حصار هگمتانه را از ذهنش می‌خوانی، یا تیغ انتقام فرود می‌آوری؟',
    choices: [
      {
        id: 'cr5-redeem-knight',
        label: 'به نام دادِ کورش او را می‌بخشم تا افسونش بشکند و در صف آزادی پارس بایستد.',
        category: 'moral',
        consequenceHint: 'شرافت +۴ · اعتماد گردآفرید +۲۰ · +۲ جان و تضعیف سپهبد تاریک · یاری در هگمتانه',
        consequenceSummary: 'بخشش سردار پاسارگاد؛ شکستن طلسم گارد و پیوستن او به جبههٔ نور.',
        outcomeMessage: 'سردار با چشمانی گریان افسون شب را گسست و سوگند خورد راه هگمتانه را نگاه دارد.',
        effects: {
          trustDelta: { gordafarid: 20, qaren: 10 },
          alignmentDelta: { honor: 4 },
          setFlag: 'redeemed-pasargadae-knight',
          grant: { hp: 2, bossWeakness: true },
        },
      },
      {
        id: 'cr5-extract-blueprint',
        label: 'با مهرِ ستاره‌شمار، نقشهٔ نقاط ضعف هفت‌حصار هگمتانه را از حافظه‌اش بیرون می‌کشم.',
        category: 'strategic',
        consequenceHint: 'حکمت +۴ · اعتماد مهرناز +۲۰ · +۴۰ فرّ و +۱ قطعه باستانی',
        consequenceSummary: 'دستیابی به نقشهٔ دفاعی هفت‌حصار برای ضربه زدن به قلب طلسم اهریمن.',
        outcomeMessage: 'ردپای هفت دیوار رنگین هگمتانه پیش چشمانت ترسیم شد و گوهری کهن به دست آوردی.',
        effects: {
          trustDelta: { mehrnaz: 20 },
          alignmentDelta: { wisdom: 4 },
          setFlag: 'extracted-ecbatana-blueprint',
          grant: { farr: 40, shards: 1 },
        },
      },
      {
        id: 'cr5-execute-knight',
        label: 'کسی که تیغ به روی ایران کشیده سزاوار بخشش نیست؛ داوریِ پولادین اجرا می‌شود!',
        category: 'strategic',
        consequenceHint: 'خشم +۴ · اعتماد گردآفرید -۱۵ · +۷۵ نیروی ایزدی و +۴ تیر',
        consequenceSummary: 'اعدام بی‌رحمانهٔ سردار افسون‌شده و تثبیت چهرهٔ بی‌امان پاسدار تنها.',
        outcomeMessage: 'سکوتی سرد بر سنگ‌فرش آرامگاه کورش نشست؛ یاران با حیرت گامی به عقب برداشتند.',
        effects: {
          trustDelta: { gordafarid: -15 },
          alignmentDelta: { fury: 4 },
          setFlag: 'executed-pasargadae-knight',
          grant: { energy: 75, arrows: 4 },
        },
      },
      {
        id: 'cr5-vanguard-march',
        label: 'سواران هیرکانی و گذرگاه‌گشایان را فرابخوان تا پیشقراول سپاه یورش به هگمتانه شوند!',
        category: 'strategic',
        requiresAnyFlag: ['rescued-hyrcanian-caravan', 'opened-alborz-pass'],
        unlockBadgeFa: 'گشوده‌شده با یاری هیرکان یا البرز',
        unlockBadgeEn: 'Unlocked via Hyrcania or Alborz Allies',
        consequenceHint: 'شرافت +۳ و حکمت +۲ · قارن و گردآفرید +۲۰ · +۲ جان، +۳ تیر و تضعیف سپهبد',
        consequenceSummary: 'آرایش سپاه یاران در پاسارگاد و شکستن خط نخست دژ هگمتانه.',
        outcomeMessage: 'طبل رزم سپاه یاران در برابر آرامگاه کورش به صدا درآمد و روحیهٔ پارس اوج گرفت!',
        effects: {
          trustDelta: { qaren: 20, gordafarid: 20 },
          alignmentDelta: { honor: 3, wisdom: 2 },
          setFlag: 'pasargadae-vanguard-march',
          grant: { hp: 2, arrows: 3, bossWeakness: true },
        },
      },
    ],
  },

  'crossroad-6': {
    id: 'crossroad-6',
    characterId: 'ahriman',
    speaker: 'ahriman',
    mood: 'angry',
    category: 'moral',
    isCrossroad: true,
    dilemmaTitle: 'داوری سرنوشت در هفت‌حصار: تاج کسوف و بهای سپیده‌دم',
    text: 'در آستانهٔ تالار پایانی هگمتانه، پژواک صدای اهریمن در ستون‌ها می‌پیچد: «ای هامان، اگر تیغ فرود آوری تنها ویرانی بر جای می‌ماند؛ مگر آنکه تاج کسوف را خود بر سر بگذاری و شب را در سینهٔ خویش زندانی کنی!» آخرین تصمیم سرنوشت‌ساز تو کدام است؟',
    choices: [
      {
        id: 'cr6-united-oath',
        label: 'تاجت را در هم می‌شکنم! با پیمان یاران و نور ایران، سپیده‌دمِ همبستگی را برپا می‌کنم.',
        category: 'moral',
        consequenceHint: 'شرافت +۴ · اعتماد همهٔ یاران +۱۵ · +۲ جان و تضعیف سپر اهریمن · مسیر «سپیده‌دم همبستگی»',
        consequenceSummary: 'رد وسوسهٔ تاج سیاه و برافراشتن پرچم همبستگی به همراه یاران پارس.',
        outcomeMessage: 'ندای یاران از هفت‌حصار بالا گرفت و نخستین زره تاریکی اهریمن در برابر نور شکافت!',
        effects: {
          trustDelta: { mobed: 15, gordafarid: 15, qaren: 15 },
          alignmentDelta: { honor: 4 },
          setFlag: 'final-united-pledge',
          grant: { hp: 2, farr: 35, bossWeakness: true },
        },
      },
      {
        id: 'cr6-cosmic-seal',
        label: 'با خرد مهرناز و پرِ سیمرغ، تاج کسوف را به آینهٔ اختران می‌دوزم تا تاریکی برای ابد قفل شود.',
        category: 'strategic',
        consequenceHint: 'حکمت +۴ · اعتماد مهرناز و سیمرغ +۲۰ · +۱۰۰ فرّ ایزدی و +۶ تیر · مسیر «پیمان اختران»',
        consequenceSummary: 'مهر کردن همیشگی شکاف تاریکی با حکمت سیمرغ و آینهٔ اختران.',
        outcomeMessage: 'آسمان هگمتانه در هاله‌ای از ستارگان آبی و طلایی گشوده شد و بال سیمرغ تو را دربر گرفت.',
        effects: {
          trustDelta: { mehrnaz: 20, simorgh: 20 },
          alignmentDelta: { wisdom: 4 },
          setFlag: 'final-cosmic-seal',
          grant: { farr: 100, arrows: 6 },
        },
      },
      {
        id: 'cr6-phoenix-flame',
        label: 'با آتش جاوید فرنبغ و ایثار گذشته، بال‌های ققنوس را از خاکستر هفت‌خوان بیدار می‌کنم!',
        category: 'moral',
        requiresAnyFlag: ['saved-persepolis-captives', 'spared-lut-scout', 'sacrificed-farr-for-chains', 'alborz-persepolis-beacon'],
        unlockBadgeFa: 'مسیر پنهان ققنوس (گشوده با ایثار یا بخشش)',
        unlockBadgeEn: 'Unlocked Phoenix Path (Mercy or Sacrifice)',
        consequenceHint: 'شرافت +۳ و حکمت +۳ · موبد +۲۵ و گردآفرید +۱۵ · +۲ جان، +۶۵ فرّ و تضعیف اهریمن · مسیر «باززایی ققنوس»',
        consequenceSummary: 'بیدار کردن شعلهٔ جاویدان ققنوس و آذر فرنبغ بر فراز ویرانه‌های هفت‌حصار.',
        outcomeMessage: 'اخگر زرین ققنوس بر فراز هفت‌حصار زبانه کشید و سردی هزارسالهٔ اهریمن را سوزاند!',
        effects: {
          trustDelta: { mobed: 25, gordafarid: 15, simorgh: 15 },
          alignmentDelta: { honor: 3, wisdom: 3 },
          setFlag: 'final-phoenix-covenant',
          grant: { hp: 2, farr: 65, bossWeakness: true },
        },
      },
      {
        id: 'cr6-iron-command',
        label: 'با نقشهٔ هفت‌حصار و دژآفرینی قارن، دیوار پولادین پیروزی را بر سر اهریمن فرود می‌آورم!',
        category: 'strategic',
        requiresAnyFlag: ['sabotaged-akvan-depot', 'diverted-damavand-lava', 'extracted-ecbatana-blueprint', 'pasargadae-vanguard-march'],
        unlockBadgeFa: 'مسیر پنهان پولاد (گشوده با برتری تاکتیکی)',
        unlockBadgeEn: 'Unlocked Iron Path (Tactical Mastery)',
        consequenceHint: 'خشم +۳ و حکمت +۲ · قارن +۲۵ و گردآفرید +۱۰ · +۸۵ نیرو، +۶ تیر و تضعیف اهریمن · مسیر «شهریار پولاد»',
        consequenceSummary: 'اجرای محاصرهٔ تاکتیکی هفت‌حصار و کوبیدن ضربهٔ پولادین بر قلب تاریکی.',
        outcomeMessage: 'منجنیق‌ها و سپرهای پولادین قارن حصار را درهم کوبیدند و تیغت آمادهٔ ضربهٔ نهایی شد!',
        effects: {
          trustDelta: { qaren: 25, gordafarid: 10 },
          alignmentDelta: { fury: 3, wisdom: 2 },
          setFlag: 'final-iron-command',
          grant: { energy: 85, arrows: 6, bossWeakness: true },
        },
      },
      {
        id: 'cr6-solitary-wrath',
        label: 'نه پیمانی می‌پذیرم و نه یاری می‌طلبم؛ به تنهایی اهریمن را در آتش خشم پارسه خاکستر می‌کنم!',
        category: 'strategic',
        consequenceHint: 'خشم +۴ · +۸۰ نیروی ایزدی و +۴ تیر · مسیر «فداکاری پاسدار تنها»',
        consequenceSummary: 'گام نهادن یک‌تنه به میدان اهریمن با بهای انزوای پهلوان.',
        outcomeMessage: 'دروازهٔ تالار پشت سرت کوبیده شد و تمام خشم هفت‌خوان در تیغت شعله کشید.',
        effects: {
          trustDelta: { gordafarid: -10, mehrnaz: -10 },
          alignmentDelta: { fury: 4 },
          setFlag: 'final-solitary-wrath',
          grant: { energy: 80, arrows: 4 },
        },
      },
      {
        id: 'cr6-seize-crown',
        label: 'تاج کسوف را از چنگ اهریمن می‌ربایم و تمام سایه را در روح خودم زندانی می‌کنم تا ایران رها شود!',
        category: 'moral',
        consequenceHint: 'پیمان تاج خاکستر · +۱۰۰ نیروی ایزدی، +۱ جان، تضعیف اهریمن · مسیر «تاج خاکستر و پیمان سایه»',
        consequenceSummary: 'بر سر نهادن تاج کسوف و حبس ابدی سایه در وجود هامان برای رهایی سرزمین.',
        outcomeMessage: 'تاج سیاه بر سرت فرود آمد و زنجیرهای بنفش در اطرافت پیچید؛ اهریمن برای نخستین بار هراسید!',
        effects: {
          trustDelta: { simorgh: -20, mobed: -15 },
          alignmentDelta: { fury: 2, wisdom: 1 },
          setFlag: 'seized-eclipse-crown',
          grant: { energy: 100, hp: 1, bossWeakness: true },
        },
      },
    ],
  },
};

export function evaluateChoiceAvailability(
  choice: DialogueChoice,
  storyFlags: string[] = [],
  alignment: StoryAlignment = { honor: 0, wisdom: 0, fury: 0 },
  trust: Record<CharacterId, number> = DEFAULT_TRUST,
  lang: Language = 'fa'
): {
  available: boolean;
  unlockedBySynergy: boolean;
  unlockBadge?: string;
  missingReason?: string;
} {
  const isEn = lang === 'en';
  const hasAnyFlagsReq = Boolean(
    choice.requiresFlag || (choice.requiresAnyFlag && choice.requiresAnyFlag.length > 0) || choice.requiresAlignment || choice.requiresMinTrust
  );

  if (choice.requiresFlag && !storyFlags.includes(choice.requiresFlag)) {
    return {
      available: false,
      unlockedBySynergy: false,
      unlockBadge: isEn ? choice.unlockBadgeEn : choice.unlockBadgeFa,
      missingReason: isEn
        ? 'Locked · Requires a specific prior path decision'
        : 'قفل‌شدۀ داستانی · نیازمند انتخاب مرتبط در خوان‌های پیشین',
    };
  }

  if (choice.requiresAnyFlag && choice.requiresAnyFlag.length > 0) {
    const matched = choice.requiresAnyFlag.some((f) => storyFlags.includes(f));
    if (!matched) {
      return {
        available: false,
        unlockedBySynergy: false,
        unlockBadge: isEn ? choice.unlockBadgeEn : choice.unlockBadgeFa,
        missingReason: isEn
          ? choice.unlockBadgeEn || 'Locked · Unlock via earlier story choices'
          : choice.unlockBadgeFa || 'قفل‌شده · با انتخاب‌های هم‌سو در خوان‌های پیشین باز می‌شود',
      };
    }
  }

  if (choice.requiresAlignment) {
    const req = choice.requiresAlignment;
    if (
      (req.honor !== undefined && alignment.honor < req.honor) ||
      (req.wisdom !== undefined && alignment.wisdom < req.wisdom) ||
      (req.fury !== undefined && alignment.fury < req.fury)
    ) {
      return {
        available: false,
        unlockedBySynergy: false,
        unlockBadge: isEn ? choice.unlockBadgeEn : choice.unlockBadgeFa,
        missingReason: isEn
          ? 'Locked · Alignment threshold not reached'
          : 'قفل‌شده · حد نصاب منش داستانی کافی نیست',
      };
    }
  }

  if (choice.requiresMinTrust) {
    const val = trust[choice.requiresMinTrust.characterId] ?? 0;
    if (val < choice.requiresMinTrust.min) {
      return {
        available: false,
        unlockedBySynergy: false,
        unlockBadge: isEn ? choice.unlockBadgeEn : choice.unlockBadgeFa,
        missingReason: isEn
          ? 'Locked · Insufficient companion trust'
          : 'قفل‌شده · اعتماد هم‌پیمان کافی نیست',
      };
    }
  }

  return {
    available: true,
    unlockedBySynergy: hasAnyFlagsReq,
    unlockBadge: isEn ? choice.unlockBadgeEn : choice.unlockBadgeFa,
  };
}

export function buildReactiveDialogueNode(
  encounterId: string,
  storyFlags: string[],
  trust: Record<CharacterId, number>
): DialogueNode | undefined {
  const base = DIALOGUE_NODES[encounterId];
  if (!base) return undefined;

  const has = (flag: string) => storyFlags.includes(flag);
  const shadowCount = SHADOW_PACT_FLAGS.filter((f) => has(f)).length;
  let contextNote = base.contextNote;
  let text = base.text;

  if (encounterId === 'gordafarid-l1') {
    if (has('saved-persepolis-captives')) {
      contextNote = 'پژواک انتخاب پیشین: شهرتِ جوانمردی در پارسه';
      text =
        'پیکی که از تخت جمشید گریخت خبر رهایی اسیران را به بیشه آورد؛ دل یاران به نام تو گرم است! ' +
        base.text;
    } else if (has('abandoned-persepolis-captives')) {
      contextNote = 'پژواک انتخاب پیشین: شتاب خونین در پارسه';
      text =
        'می‌گویند در پارسه بی‌درنگ تاختی و درنگ نکردی… امیدوارم در هیرکان برای پرچممان وقت بگذاری. ' +
        base.text;
    }
  } else if (encounterId === 'mobed-l2') {
    if (has('saved-persepolis-captives')) {
      contextNote = 'پژواک انتخاب پیشین: نجات اسیران تخت جمشید';
      text =
        'نامت پیش از تو به کویر رسیده، هامان! بازماندگانی که در تالار صدستون رهانیدی، دعای خیرشان را بدرقهٔ راهت کرده‌اند. ' +
        base.text;
    } else if (has('abandoned-persepolis-captives')) {
      contextNote = 'پژواک انتخاب پیشین: رها کردن اسیران پارسه';
      text =
        'سایهٔ اندوهی از تخت جمشید همراهت آمده است… آنانی که در تالار صدستون جا ماندند هنوز در یادهایند. ' +
        base.text;
    }
  } else if (encounterId === 'crossroad-2') {
    if (has('drank-hyrcanian-shadow')) {
      contextNote = 'پژواک پیمان سایه: طنین تاریکی از بیشهٔ هیرکانی';
    } else if (has('rescued-hyrcanian-caravan')) {
      contextNote = 'پژواک همدلی: سپاس سواران هیرکانی در دل کویر';
    }
  } else if (encounterId === 'mehrnaz-l3') {
    if (has('spared-lut-scout')) {
      contextNote = 'پژواک کویر لوت: نور بخشش در آینهٔ اختران';
      text =
        'ستاره‌ها خبر از جوانمردی تو در کلوت‌های لوت داده‌اند، پهلوان. ' + base.text;
    } else if (has('lut-mirage-pact')) {
      contextNote = 'هشدار اختران: لرزش سایه از پیمان سراب لوت';
      text =
        'شعلهٔ سرخی در هالهٔ ستاره‌ات پدیدار شده… مراقب تاریکی درونت باش. ' + base.text;
    }
  } else if (encounterId === 'qaren-l4') {
    if (has('opened-alborz-pass')) {
      contextNote = 'پژواک البرز: پیوستن آهنگران قارن از گذرگاه';
      text =
        'پسران کاوه از گذرگاهی که در البرز گشودی به پای دماوند رسیده‌اند و چشم‌انتظار فرمان تو هستند! ' +
        base.text;
    } else if (has('sabotaged-akvan-depot')) {
      contextNote = 'پژواک تاکتیکی: شهرت ضربه‌های دقیق تو';
      text =
        'شنیدم انبار اکوان را با تدبیر درهم کوبیدی؛ این هوش رزم، در کورهٔ دماوند هم به کارمان می‌آید! ' +
        base.text;
    }
  } else if (encounterId === 'crossroad-4') {
    if (has('alborz-persepolis-beacon')) {
      contextNote = 'نور مشعل البرز بر فراز دهانهٔ آتشفشان دماوند می‌تابد';
    } else if (shadowCount >= 2) {
      contextNote = `هشدار کورهٔ کاوه: سایه در خون تو ریشه دوانده (${shadowCount} پیمان)`;
    }
  } else if (encounterId === 'gordafarid-l5') {
    if (has('rescued-hyrcanian-caravan')) {
      contextNote = 'پژواک انتخاب پیشین: نجات کاروان هیرکانی';
      text =
        'سوارانی که در مه هیرکانی نجات دادی، اکنون کنار آرامگاه کورش سنگر بسته‌اند و به فرمان تو چشم دوخته‌اند. ' +
        base.text;
    } else if (has('drank-hyrcanian-shadow')) {
      contextNote = 'پژواک انتخاب پیشین: پیمان چشمهٔ سایه';
      text =
        'در نگاهت جرقهٔ بنفشِ سایه‌های بیشه را می‌بینم، هامان… مراقب باش قدرت اهریمن تو را از یارانت جدا نکند. ' +
        base.text;
    }
  } else if (encounterId === 'crossroad-6') {
    const alliesReady: string[] = [];
    if (has('saved-persepolis-captives')) alliesReady.push('بازماندگان پارسه');
    if (has('rescued-hyrcanian-caravan')) alliesReady.push('سواران هیرکانی');
    if (has('redeemed-pasargadae-knight')) alliesReady.push('سردار رهاشدهٔ پاسارگاد');
    if (has('sacrificed-farr-for-chains')) alliesReady.push('آهنگران کاوه');

    if (shadowCount >= 2) {
      contextNote = `آستانهٔ دگرگونی تاریک (${shadowCount} پیمان سایه پذیرفته شده)`;
    } else if (alliesReady.length > 0) {
      contextNote = `هم‌پیمانان حاضر در پشت دروازه: ${alliesReady.join('، ')}`;
    } else if ((trust.mehrnaz ?? 0) >= 35) {
      contextNote = 'اختران هگمتانه در هم‌ترازی با خرد مهرناز می‌درخشند';
    }
  }

  const storySteps = getInteractiveStorySteps(
    encounterId,
    storyFlags,
    trust,
    base.speaker,
    base.mood,
    text
  );

  return {
    ...base,
    text,
    contextNote,
    storySteps,
  };
}

export const ENDINGS: Record<EndingId, EndingInfo> = {
  united_dawn: {
    id: 'united_dawn',
    title: 'پایان نخست: سپیده‌دمِ همبستگی',
    subtitle: 'اتحاد یاران پارس و برافراشتن دوبارهٔ درفش نور',
    narration:
      'با شکست اهریمن در قلب هگمتانه، هامان تنها نایستاد؛ گردآفرید درفش کاویانی را بر فراز هفت‌حصار برافراشت، قارن بند آهنین جاوید بر خاکستر تاریکی کوبید و موبد آذرگشسب آتش بزرگ پارسه را از نو روشن ساخت. ایران نه با خشمِ یک تن، که با همبستگی فرزندانش رهایی یافت!',
    epilogue:
      'پیوند عمیق تو با همراهان، نجات اسیران و انجام مأموریت‌های همبستگی باعث شد صلحی ماندگار و سرشار از امید بر ایران‌زمین سایه بگستراند.',
    color: '#f6d98a',
  },
  eternal_stars: {
    id: 'eternal_stars',
    title: 'پایان دوم: پیمان اختران و فرّ جاوید',
    subtitle: 'هم‌ترازی خرد کیانی و شکوه سیمرغ',
    narration:
      'در لحظهٔ فروپاشی اهریمن، آینهٔ اختران و فرّ ایزدی به فرمان مهرناز و سیمرغ با هم پیوند خوردند. شکافِ شب برای همیشه بسته شد و هفت دیوار هگمتانه به آیینه‌ای از نور و دانایی بدل گشتند تا هیچ سایه‌ای هرگز بازنگردد.',
    epilogue:
      'برگزیدن راه حکمت، رصد اختران و نگهداشتِ تعادل در دوراهی‌های سرنوشت‌ساز، میراثی جاودانه از دانایی برای آیندگان آفرید.',
    color: '#a29bfe',
  },
  phoenix_rebirth: {
    id: 'phoenix_rebirth',
    title: 'پایان سوم: باززاییِ ققنوس و آتشِ جاوید',
    subtitle: 'آمیزش ایثار، بخشش و شعلهٔ جاودانِ آذر فرنبغ',
    narration:
      'از دلِ بخشش‌ها و ایثار تو در هفت‌خوان، اخگر آذر فرنبغ بر بال سیمرغ نشست و ققنوسی از نورِ سرخ و زرین بر بام هگمتانه زاده شد! موبد آذرگشسب آتشکدهٔ بزرگ را برافروخت و خاکستر ویرانه‌ها در یک شب به شکوفایی و نوزاییِ پارس بدل گشت.',
    epilogue:
      'هم‌نشینیِ شرافت و خرد، و ایثار فرّ برای نجات دیگران، آتشی پایدار افروخت که زخمی‌ترین شهرهای ایران را از خاکستر برآورد.',
    color: '#ff9f43',
  },
  iron_sovereign: {
    id: 'iron_sovereign',
    title: 'پایان چهارم: شهریارِ پولاد و تندر',
    subtitle: 'حاکمیت نظم پولادین، تدبیر رزم و دژهای شکست‌ناپذیر',
    narration:
      'به اتکای نقشه‌های هفت‌حصار، تخریب تدارکات دشمن و چکشِ قارن کاوه، هامان نه‌تنها اهریمن را درهم شکست بلکه از دل ویرانه‌ها دژی پولادین و شکست‌ناپذیر برپا ساخت. درفش نبرد بر فراز برج‌ها ایستاد تا هیچ اهریمنی یارای نزدیک شدن به مرزهای پارس نداشته باشد.',
    epilogue:
      'تصمیم‌های حساب‌شده، برتری تاکتیکی و صلابت رزم تو، نظمی نیرومند و پولادین بر ایران‌زمین حاکم کرد که بر شمشیرِ بیدار تکیه دارد.',
    color: '#7dd3fc',
  },
  lone_guardian: {
    id: 'lone_guardian',
    title: 'پایان پنجم: فداکاریِ پاسدارِ تنها',
    subtitle: 'پیروزی خونین بر تاریکی با بهای تنهایی',
    narration:
      'اهریمن زیر ضربه‌های بی‌امان شمشیر و گرز هامان در هم شکست و شب از آسمان پارس رخت بربست. اما در تالار خاموش هگمتانه، تنها طنین گام‌های پهلوانی زخمی بر جای ماند که بارِ نجات سرزمین را یک‌تنه بر دوش کشید.',
    epilogue:
      'انتخاب راهِ خشم و ایستادگیِ فردی پیروزی را به چنگ آورد، هرچند پیوندت با یاران ناتمام ماند و بازسازی کشور بر دوش خاموشِ تو افتاد.',
    color: '#ff9f6a',
  },
  shadow_crown: {
    id: 'shadow_crown',
    title: 'پایان ششم: تاجِ خاکستر و پیمانِ سایه',
    subtitle: 'زندان ابدی تاریکی در روحِ نگهبانِ خاموش',
    narration:
      'هنگامی که اهریمن فرو ریخت، هامان به جای نابودی تاج کسوف، آن را بر سر نهاد و تمام سایه‌های سرگردان را در سینهٔ خویش به بند کشید. ایران در روشنایی آزادی نفس کشید، اما بر فراز کوه قاف، شبحی تاج‌دار با چشمان بنفش تا ابد نگهبان مرز شب و سپیده‌دم ماند.',
    epilogue:
      'پذیرش پیمان‌های سایه و تصرف تاج کسوف، سرزمین را از نابودی رهانید اما سرنوشت قهرمان را برای همیشه با تاریکیِ زندانی گره زد.',
    color: '#c084fc',
  },
};

export function resolveEnding(
  trust: Record<CharacterId, number>,
  questStatus: Record<string, QuestStatus>,
  alignment: StoryAlignment,
  storyFlags: string[] = []
): EndingId {
  const shadowPacts = SHADOW_PACT_FLAGS.filter((f) => storyFlags.includes(f)).length;
  if (storyFlags.includes('seized-eclipse-crown') || shadowPacts >= 2) {
    return 'shadow_crown';
  }

  const has = (flag: string) => storyFlags.includes(flag);

  if (
    has('final-phoenix-covenant') ||
    (!has('final-cosmic-seal') &&
      !has('final-united-pledge') &&
      !has('final-iron-command') &&
      !has('final-solitary-wrath') &&
      alignment.honor >= 4 &&
      alignment.wisdom >= 4 &&
      (trust.mobed ?? 0) >= 30 &&
      (has('sacrificed-farr-for-chains') || has('spared-lut-scout') || has('alborz-persepolis-beacon')))
  ) {
    return 'phoenix_rebirth';
  }

  if (
    has('final-iron-command') ||
    (!has('final-cosmic-seal') &&
      !has('final-united-pledge') &&
      !has('final-solitary-wrath') &&
      alignment.fury >= 4 &&
      alignment.wisdom >= 3 &&
      (trust.qaren ?? 0) >= 20 &&
      (has('sabotaged-akvan-depot') || has('diverted-damavand-lava') || has('extracted-ecbatana-blueprint')))
  ) {
    return 'iron_sovereign';
  }

  const allyTrustSum =
    (trust.mobed || 0) +
    (trust.gordafarid || 0) +
    (trust.mehrnaz || 0) +
    (trust.qaren || 0);
  const completedCount = Object.values(questStatus).filter((s) => s === 'completed').length;

  if (
    has('final-cosmic-seal') ||
    (!has('final-united-pledge') &&
      alignment.wisdom >= alignment.honor &&
      alignment.wisdom >= alignment.fury &&
      (trust.mehrnaz >= 35 ||
        has('embraced-simorgh-wisdom') ||
        questStatus['quest-simorgh-mirror'] === 'completed'))
  ) {
    return 'eternal_stars';
  }

  if (
    has('final-solitary-wrath') ||
    (!has('final-united-pledge') &&
      (alignment.fury > alignment.honor + 1 || (allyTrustSum < 85 && completedCount === 0)))
  ) {
    return 'lone_guardian';
  }

  return 'united_dawn';
}

export function simulateChoiceOutcome(
  choice: DialogueChoice,
  trust: Record<CharacterId, number>,
  questStatus: Record<string, QuestStatus>,
  alignment: StoryAlignment,
  storyFlags: string[] = []
): {
  nextTrust: Record<CharacterId, number>;
  nextQuestStatus: Record<string, QuestStatus>;
  nextAlignment: StoryAlignment;
  nextFlags: string[];
  previousEnding: EndingId;
  projectedEnding: EndingId;
  endingChanged: boolean;
} {
  const previousEnding = resolveEnding(trust, questStatus, alignment, storyFlags);
  const nextTrust: Record<CharacterId, number> = { ...trust };
  const nextQuestStatus: Record<string, QuestStatus> = { ...questStatus };
  const nextAlignment: StoryAlignment = { ...alignment };
  const eff = choice.effects;

  if (eff.trustDelta) {
    for (const [k, delta] of Object.entries(eff.trustDelta)) {
      const cid = k as CharacterId;
      nextTrust[cid] = Math.max(-50, Math.min(100, (nextTrust[cid] ?? 0) + (delta ?? 0)));
    }
  }
  if (eff.alignmentDelta) {
    nextAlignment.honor += eff.alignmentDelta.honor ?? 0;
    nextAlignment.wisdom += eff.alignmentDelta.wisdom ?? 0;
    nextAlignment.fury += eff.alignmentDelta.fury ?? 0;
  }
  if (eff.completeQuestId) {
    nextQuestStatus[eff.completeQuestId] = 'completed';
  }

  const flagSet = new Set(storyFlags);
  if (eff.clearFlags) {
    for (const fl of eff.clearFlags) flagSet.delete(fl);
  }
  if (eff.setFlag) flagSet.add(eff.setFlag);
  if (eff.setFlags) {
    for (const fl of eff.setFlags) flagSet.add(fl);
  }
  const nextFlags = Array.from(flagSet);
  const projectedEnding = resolveEnding(nextTrust, nextQuestStatus, nextAlignment, nextFlags);

  return {
    nextTrust,
    nextQuestStatus,
    nextAlignment,
    nextFlags,
    previousEnding,
    projectedEnding,
    endingChanged: projectedEnding !== previousEnding,
  };
}
