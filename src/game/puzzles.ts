export type PuzzleMechanicKind =
  | 'braziers'
  | 'sequence'
  | 'mirrors'
  | 'ice_toggle'
  | 'linked_rings'
  | 'elements'
  | 'heptagon';

export interface SevenTrialPuzzleDef {
  levelIndex: number;
  id: string;
  title: string;
  subtitle: string;
  difficultyNum: number;
  difficultyLabel: string;
  mechanic: PuzzleMechanicKind;
  biomeTheme: {
    sky: string;
    fog: string;
    floor: string;
    accent: string;
    keyLight: string;
    rimLight: string;
    stoneTint: string;
  };
  objectiveHint: string;
  controlHint: string;
  completionLine: string;
}

export const SEVEN_TRIAL_PUZZLES: SevenTrialPuzzleDef[] = [
  {
    levelIndex: 0,
    id: 'puzzle-persepolis',
    title: 'آتشکدهٔ دوقلوی پارسه',
    subtitle: 'معمای خوان نخست · تخت جمشید',
    difficultyNum: 1,
    difficultyLabel: 'درجه ۱ از ۷ · ساده',
    mechanic: 'braziers',
    biomeTheme: {
      sky: '#221438',
      fog: '#26173e',
      floor: '#4c3852',
      accent: '#f5be4f',
      keyLight: '#ffe1a6',
      rimLight: '#ff9642',
      stoneTint: '#8e6b46',
    },
    objectiveHint: 'به هر دو مشعل برنزی نزدیک شو و با [E] یا ضربه‌زدن آن‌ها را روشن کن تا دروازهٔ فروهر گشوده شود.',
    controlHint: 'حرکت: WASD / جهت‌ها · چرخش دوربین: کشیدن ماوس · تعامل: E یا Space',
    completionLine: 'آفرین هامان! شعلهٔ دو مشعل پارسه هم‌زمان برافروخت و دروازه گشوده شد.',
  },
  {
    levelIndex: 1,
    id: 'puzzle-hyrcania',
    title: 'سه‌نشان جنگل کهن',
    subtitle: 'معمای خوان دوم · جنگل‌های هیرکانی',
    difficultyNum: 2,
    difficultyLabel: 'درجه ۲ از ۷ · آسان–متوسط',
    mechanic: 'sequence',
    biomeTheme: {
      sky: '#0f231e',
      fog: '#122923',
      floor: '#243a2c',
      accent: '#5be8a8',
      keyLight: '#ccf7dc',
      rimLight: '#4fe0a0',
      stoneTint: '#48604c',
    },
    objectiveHint: 'سه سنگ‌نشان را به ترتیب درست فعال کن: ۱) خورشید زرین ← ۲) برگ جنگل ← ۳) ماه نقره‌ای.',
    controlHint: 'شمارهٔ هر سنگ‌نشان روی پایه‌اش روشن است؛ به ترتیب به آن‌ها نزدیک شو و [E] بزن.',
    completionLine: 'طلسم سبز هیرکان رام شد و سنگ‌های کهن راه عبور را باز کردند.',
  },
  {
    levelIndex: 2,
    id: 'puzzle-lut',
    title: 'آیینه‌های خورشیدِ لوت',
    subtitle: 'معمای خوان سوم · کویر لوت',
    difficultyNum: 3,
    difficultyLabel: 'درجه ۳ از ۷ · متوسط',
    mechanic: 'mirrors',
    biomeTheme: {
      sky: '#321c18',
      fog: '#3d2219',
      floor: '#704b30',
      accent: '#ffd060',
      keyLight: '#ffe099',
      rimLight: '#ff8a3d',
      stoneTint: '#a67446',
    },
    objectiveHint: 'سه آیینهٔ برنزی را با [E] بچرخان تا پرتو خورشید از آیینهٔ ۱ به ۲، از ۲ به ۳ و سرانجام به گوی دروازه بتابد.',
    controlHint: 'با هر فشردن [E] آیینه ۹۰ درجه می‌چرخد و مسیر پرتو زرین به‌صورت زنده تغییر می‌کند.',
    completionLine: 'پرتو سوزان خورشید از دل کویر گذشت و مهر بلورین را ذوب کرد.',
  },
  {
    levelIndex: 3,
    id: 'puzzle-alborz',
    title: 'بلورهای هم‌پای البرز',
    subtitle: 'معمای خوان چهارم · رشته‌کوه البرز',
    difficultyNum: 4,
    difficultyLabel: 'درجه ۴ از ۷ · متوسط–سخت',
    mechanic: 'ice_toggle',
    biomeTheme: {
      sky: '#111d38',
      fog: '#162544',
      floor: '#2c3d5e',
      accent: '#7fe8ff',
      keyLight: '#e3f4ff',
      rimLight: '#6ad8ff',
      stoneTint: '#557299',
    },
    objectiveHint: 'فعال‌کردن هر ستون یخی، نورِ خودِ آن ستون و دو همسایه‌اش را برعکس می‌کند؛ هر ۴ بلور را هم‌زمان روشن کن!',
    controlHint: 'به دور میدان یخی بچرخ و با [E] ترکیب درست بلورها را بیاب (امکان بازنشانی همیشه هست).',
    completionLine: 'طنین فیروزه‌ای سیمرغ در قله‌ها پیچید و یخ‌بندان دروازه فرو ریخت.',
  },
  {
    levelIndex: 4,
    id: 'puzzle-damavand',
    title: 'چرخ‌دنده‌های آتشین دماوند',
    subtitle: 'معمای خوان پنجم · دماوند و کوه قاف',
    difficultyNum: 5,
    difficultyLabel: 'درجه ۵ از ۷ · سخت',
    mechanic: 'linked_rings',
    biomeTheme: {
      sky: '#220b14',
      fog: '#2c0e18',
      floor: '#321b22',
      accent: '#ff6f3c',
      keyLight: '#ffba82',
      rimLight: '#ff4220',
      stoneTint: '#4f2930',
    },
    objectiveHint: 'هر ۳ ستون اژدها باید رو به شمال (دروازه طلایی) بایستند. چرخاندن ستون ۱، ستون ۲ را هم می‌چرخاند و ستون ۲، ستون ۳ را!',
    controlHint: 'ساختار زنجیری: ۱ ← (۱ و ۲) · ۲ ← (۲ و ۳) · ۳ ← (فقط ۳). هر [E] یک‌چهارم دور می‌چرخاند.',
    completionLine: 'زنجیرهای آتشفشانی کوه قاف گسست و راه به سوی قلهٔ ضحاک باز شد.',
  },
  {
    levelIndex: 5,
    id: 'puzzle-pasargadae',
    title: 'رمز چهار عنصر کورش',
    subtitle: 'معمای خوان ششم · پاسارگاد',
    difficultyNum: 6,
    difficultyLabel: 'درجه ۶ از ۷ · سخت–پیشرفته',
    mechanic: 'elements',
    biomeTheme: {
      sky: '#1c152d',
      fog: '#231a38',
      floor: '#52445e',
      accent: '#f6d472',
      keyLight: '#fff0c2',
      rimLight: '#9be7ff',
      stoneTint: '#9c835c',
    },
    objectiveHint: 'چهار ستون محراب را با [E] روی عنصر درستِ جایگاهشان بچرخان: شمال = آتش · شرق = باد · جنوب = آب · غرب = خاک.',
    controlHint: 'رنگ و شکل گوی بالای هر ستون نشانگر عنصر فعلی آن است؛ هر ۴ ستون را با کتیبه هم‌تراز کن.',
    completionLine: 'پیمان چهار عنصر در پاسارگاد استوار شد و نگهبان روشنایی تو را برگزید.',
  },
  {
    levelIndex: 6,
    id: 'puzzle-ecbatana',
    title: 'قفل هفت‌حصار هگمتانه',
    subtitle: 'معمای خوان هفتم · هگمتانه (پیشرفته)',
    difficultyNum: 7,
    difficultyLabel: 'درجه ۷ از ۷ · پیشرفته',
    mechanic: 'heptagon',
    biomeTheme: {
      sky: '#0c0618',
      fog: '#120922',
      floor: '#231538',
      accent: '#d88cff',
      keyLight: '#e5d4ff',
      rimLight: '#ff5278',
      stoneTint: '#3e2959',
    },
    objectiveHint: '۷ بلورِ هفت‌رنگ حصار هگمتانه در یک حلقه به هم پیوسته‌اند؛ هر تعامل خود بلور و دو همسایه‌اش را دگرگون می‌کند. هر ۷ بلور را روشن کن!',
    controlHint: 'برای آزمایش دقیق، از کلید «بازنشانی» در نوار پایین می‌توانی برای شروع دوباره استفاده کنی.',
    completionLine: 'هفت حصار هگمتانه یکپارچه درخشید و آخرین قفلِ پیش از نبرد اهریمن درهم شکست!',
  },
];

export function getPuzzleForLevel(levelIndex: number): SevenTrialPuzzleDef {
  return SEVEN_TRIAL_PUZZLES[levelIndex] ?? SEVEN_TRIAL_PUZZLES[0];
}
