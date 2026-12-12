export interface BiomeUiTheme {
  id: number;
  name: string;
  moodLabel: string;
  accentHex: string;
  secondaryHex: string;
  borderRgba: string;
  glowRgba: string;
  ambientTop: string;
  ambientMid: string;
  ambientBottom: string;
  panelBg: string;
  btnBg: string;
  btnHoverBg: string;
}

const BIOME_UI_THEMES: Record<number, BiomeUiTheme> = {
  0: {
    id: 0,
    name: 'تخت جمشید',
    moodLabel: 'آتشِ باستانی و ستون‌های مرمرین',
    accentHex: '#f6c453',
    secondaryHex: '#ffe28a',
    borderRgba: 'rgba(217, 164, 65, 0.55)',
    glowRgba: 'rgba(242, 193, 78, 0.28)',
    ambientTop: 'rgba(98, 32, 138, 0.44)',
    ambientMid: 'rgba(229, 174, 70, 0.24)',
    ambientBottom: 'rgba(18, 52, 118, 0.46)',
    panelBg: 'rgba(22, 13, 40, 0.92)',
    btnBg: 'linear-gradient(180deg, rgba(48, 28, 82, 0.94) 0%, rgba(25, 14, 46, 0.96) 100%)',
    btnHoverBg: 'linear-gradient(180deg, rgba(68, 40, 112, 0.96) 0%, rgba(36, 20, 64, 0.98) 100%)',
  },
  1: {
    id: 1,
    name: 'جنگل‌های هیرکانی',
    moodLabel: 'مهٔ زمردین و روشنای کرم‌های شب‌تاب',
    accentHex: '#7fe8a8',
    secondaryHex: '#d3ffd4',
    borderRgba: 'rgba(127, 232, 168, 0.5)',
    glowRgba: 'rgba(110, 220, 150, 0.24)',
    ambientTop: 'rgba(16, 62, 46, 0.48)',
    ambientMid: 'rgba(155, 235, 130, 0.18)',
    ambientBottom: 'rgba(12, 34, 28, 0.54)',
    panelBg: 'rgba(12, 28, 24, 0.92)',
    btnBg: 'linear-gradient(180deg, rgba(22, 56, 44, 0.94) 0%, rgba(12, 32, 26, 0.96) 100%)',
    btnHoverBg: 'linear-gradient(180deg, rgba(30, 76, 58, 0.96) 0%, rgba(18, 46, 36, 0.98) 100%)',
  },
  2: {
    id: 2,
    name: 'کویر لوت',
    moodLabel: 'طوفانِ شنِ زرین و سرابِ خورشید',
    accentHex: '#ffb968',
    secondaryHex: '#ffe3a8',
    borderRgba: 'rgba(255, 185, 104, 0.56)',
    glowRgba: 'rgba(255, 175, 76, 0.26)',
    ambientTop: 'rgba(112, 46, 18, 0.48)',
    ambientMid: 'rgba(255, 194, 92, 0.24)',
    ambientBottom: 'rgba(54, 24, 12, 0.54)',
    panelBg: 'rgba(34, 18, 12, 0.92)',
    btnBg: 'linear-gradient(180deg, rgba(68, 36, 20, 0.94) 0%, rgba(38, 18, 10, 0.96) 100%)',
    btnHoverBg: 'linear-gradient(180deg, rgba(94, 48, 26, 0.96) 0%, rgba(52, 24, 14, 0.98) 100%)',
  },
  3: {
    id: 3,
    name: 'رشته‌کوه البرز',
    moodLabel: 'ستاره‌بارانِ برفی و بلورهای یخ',
    accentHex: '#7fe8ff',
    secondaryHex: '#c8f5ff',
    borderRgba: 'rgba(127, 232, 255, 0.52)',
    glowRgba: 'rgba(127, 232, 255, 0.24)',
    ambientTop: 'rgba(22, 54, 116, 0.48)',
    ambientMid: 'rgba(127, 232, 255, 0.2)',
    ambientBottom: 'rgba(16, 28, 66, 0.54)',
    panelBg: 'rgba(14, 22, 46, 0.92)',
    btnBg: 'linear-gradient(180deg, rgba(24, 46, 84, 0.94) 0%, rgba(12, 24, 48, 0.96) 100%)',
    btnHoverBg: 'linear-gradient(180deg, rgba(34, 64, 114, 0.96) 0%, rgba(18, 34, 68, 0.98) 100%)',
  },
  4: {
    id: 4,
    name: 'دماوند و کوه قاف',
    moodLabel: 'اخگرِ آتشین و طوفانِ آذرخش',
    accentHex: '#ff8a5c',
    secondaryHex: '#ffd1a6',
    borderRgba: 'rgba(255, 138, 92, 0.55)',
    glowRgba: 'rgba(255, 108, 52, 0.28)',
    ambientTop: 'rgba(72, 20, 44, 0.5)',
    ambientMid: 'rgba(255, 122, 62, 0.22)',
    ambientBottom: 'rgba(28, 12, 26, 0.56)',
    panelBg: 'rgba(30, 13, 20, 0.92)',
    btnBg: 'linear-gradient(180deg, rgba(64, 24, 34, 0.94) 0%, rgba(34, 12, 18, 0.96) 100%)',
    btnHoverBg: 'linear-gradient(180deg, rgba(88, 32, 44, 0.96) 0%, rgba(48, 16, 24, 0.98) 100%)',
  },
  5: {
    id: 5,
    name: 'دژ الموت و پاسارگاد',
    moodLabel: 'مهتابِ نقره‌ای و مشعل‌های کهن',
    accentHex: '#a5c8ff',
    secondaryHex: '#ffe3a3',
    borderRgba: 'rgba(165, 200, 255, 0.5)',
    glowRgba: 'rgba(148, 194, 255, 0.22)',
    ambientTop: 'rgba(24, 32, 74, 0.5)',
    ambientMid: 'rgba(246, 196, 104, 0.18)',
    ambientBottom: 'rgba(12, 16, 38, 0.56)',
    panelBg: 'rgba(16, 20, 40, 0.92)',
    btnBg: 'linear-gradient(180deg, rgba(30, 38, 74, 0.94) 0%, rgba(16, 20, 44, 0.96) 100%)',
    btnHoverBg: 'linear-gradient(180deg, rgba(42, 54, 102, 0.96) 0%, rgba(22, 28, 58, 0.98) 100%)',
  },
  6: {
    id: 6,
    name: 'هفت‌حصار هگمتانه',
    moodLabel: 'کسوفِ ارغوانی و فروغِ سیمرغ',
    accentHex: '#c896ff',
    secondaryHex: '#84f8ec',
    borderRgba: 'rgba(200, 150, 255, 0.56)',
    glowRgba: 'rgba(176, 120, 255, 0.28)',
    ambientTop: 'rgba(72, 24, 122, 0.52)',
    ambientMid: 'rgba(132, 248, 236, 0.2)',
    ambientBottom: 'rgba(22, 10, 46, 0.58)',
    panelBg: 'rgba(22, 12, 44, 0.93)',
    btnBg: 'linear-gradient(180deg, rgba(54, 26, 94, 0.94) 0%, rgba(26, 12, 52, 0.96) 100%)',
    btnHoverBg: 'linear-gradient(180deg, rgba(72, 34, 124, 0.96) 0%, rgba(36, 16, 70, 0.98) 100%)',
  },
};

export function getBiomeUiTheme(levelIndex: number): BiomeUiTheme {
  return BIOME_UI_THEMES[levelIndex] ?? BIOME_UI_THEMES[0];
}
