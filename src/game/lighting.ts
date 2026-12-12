import type {
  DynamicLightingState,
  EnvironmentLightingMode,
  Language,
  LightingPhaseName,
} from './types';

interface LightingKeyframe {
  phase: LightingPhaseName;
  skyTop: [number, number, number];
  skyMid: [number, number, number];
  skyBottom: [number, number, number];
  horizonGlow: [number, number, number];
  sunColor: [number, number, number];
  ambientColor: [number, number, number, number];
  gradeTint: [number, number, number];
  gradeAlpha: number;
  rimColor: [number, number, number];
  rimAlpha: number;
  sunYNorm: number;
  sunXNorm: number;
  sunAlpha: number;
  moonAlpha: number;
  starAlpha: number;
  torchBoost: number;
}

const KEYFRAMES: Record<LightingPhaseName, LightingKeyframe> = {
  sunrise: {
    phase: 'sunrise',
    skyTop: [46, 44, 102],
    skyMid: [158, 92, 122],
    skyBottom: [252, 184, 120],
    horizonGlow: [255, 214, 146],
    sunColor: [255, 224, 152],
    ambientColor: [30, 18, 48, 0.11],
    gradeTint: [255, 186, 124],
    gradeAlpha: 0.06,
    rimColor: [255, 222, 150],
    rimAlpha: 0.24,
    sunYNorm: 0.42,
    sunXNorm: 0.24,
    sunAlpha: 0.88,
    moonAlpha: 0.08,
    starAlpha: 0.14,
    torchBoost: 1.0,
  },
  noon: {
    phase: 'noon',
    skyTop: [42, 104, 182],
    skyMid: [96, 162, 222],
    skyBottom: [212, 232, 246],
    horizonGlow: [252, 238, 206],
    sunColor: [255, 250, 222],
    ambientColor: [22, 32, 56, 0.04],
    gradeTint: [255, 246, 218],
    gradeAlpha: 0.03,
    rimColor: [255, 248, 226],
    rimAlpha: 0.16,
    sunYNorm: 0.14,
    sunXNorm: 0.52,
    sunAlpha: 0.92,
    moonAlpha: 0,
    starAlpha: 0,
    torchBoost: 0.82,
  },
  sunset: {
    phase: 'sunset',
    skyTop: [58, 28, 86],
    skyMid: [184, 68, 88],
    skyBottom: [252, 148, 82],
    horizonGlow: [255, 178, 98],
    sunColor: [255, 168, 90],
    ambientColor: [34, 14, 42, 0.15],
    gradeTint: [252, 132, 82],
    gradeAlpha: 0.08,
    rimColor: [255, 180, 102],
    rimAlpha: 0.28,
    sunYNorm: 0.44,
    sunXNorm: 0.76,
    sunAlpha: 0.9,
    moonAlpha: 0.14,
    starAlpha: 0.22,
    torchBoost: 1.12,
  },
  night: {
    phase: 'night',
    skyTop: [18, 26, 66],
    skyMid: [34, 50, 108],
    skyBottom: [68, 86, 156],
    horizonGlow: [118, 152, 222],
    sunColor: [180, 218, 255],
    ambientColor: [16, 20, 52, 0.25],
    gradeTint: [82, 120, 208],
    gradeAlpha: 0.07,
    rimColor: [142, 226, 255],
    rimAlpha: 0.26,
    sunYNorm: 0.2,
    sunXNorm: 0.78,
    sunAlpha: 0.18,
    moonAlpha: 0.92,
    starAlpha: 0.82,
    torchBoost: 1.32,
  },
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [
    Math.round(lerp(a[0], b[0], t)),
    Math.round(lerp(a[1], b[1], t)),
    Math.round(lerp(a[2], b[2], t)),
  ];
}

function rgbStr(c: [number, number, number]): string {
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function rgbTupleStr(c: [number, number, number]): string {
  return `${c[0]},${c[1]},${c[2]}`;
}

function rgbaStr(c: [number, number, number, number]): string {
  return `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${c[3].toFixed(3)})`;
}

/**
 * Per-level starting & ending cycle01 anchors across the 7 Khans:
 * cycle01 = 0.0 -> Sunrise, 0.30 -> Noon, 0.62 -> Sunset, 0.86 -> Night, 1.0 -> Sunrise
 */
const LEVEL_CYCLE_ARCS: ReadonlyArray<[number, number]> = [
  [0.04, 0.32], // Khan 1 Persepolis: Warm Golden Dawn -> Crisp High Noon
  [0.20, 0.54], // Khan 2 Hyrcania: Bright Forest Sun -> Emerald Golden Sunset
  [0.28, 0.62], // Khan 3 Lut Desert: Radiant Zenith -> Blazing Saffron Dusk
  [0.14, 0.74], // Khan 4 Alborz: Crisp Alpine Morning -> Twilight Glacier Glow
  [0.48, 0.76], // Khan 5 Damavand: Fiery Copper Afternoon -> Starlit Volcanic Dusk
  [0.64, 1.04], // Khan 6 Alamut/Pasargadae: Amber Dusk -> Luminous Dawn Mist
  [0.68, 1.12], // Khan 7 Ecbatana: Royal Amethyst Twilight -> Celestial Sunrise Triumph
];

const ORDERED_CYCLE: Array<{ at: number; kf: LightingKeyframe }> = [
  { at: 0.0, kf: KEYFRAMES.sunrise },
  { at: 0.3, kf: KEYFRAMES.noon },
  { at: 0.62, kf: KEYFRAMES.sunset },
  { at: 0.86, kf: KEYFRAMES.night },
  { at: 1.0, kf: KEYFRAMES.sunrise },
];

function cycleForPreset(preset: LightingPhaseName): number {
  switch (preset) {
    case 'sunrise':
      return 0.02;
    case 'noon':
      return 0.3;
    case 'sunset':
      return 0.62;
    case 'night':
    default:
      return 0.86;
  }
}

export function computeDynamicLightingState(
  mode: EnvironmentLightingMode = 'auto_progress',
  levelIndex = 0,
  progress01 = 0,
  nowDate: Date = new Date()
): DynamicLightingState {
  let cycle = 0.02;
  const clampedProg = Math.max(0, Math.min(1, progress01));

  if (mode === 'auto_progress') {
    const arc = LEVEL_CYCLE_ARCS[Math.max(0, Math.min(LEVEL_CYCLE_ARCS.length - 1, levelIndex))] ?? [0.02, 0.62];
    cycle = lerp(arc[0], arc[1], clampedProg);
  } else if (mode === 'real_clock') {
    const hours = nowDate.getHours() + nowDate.getMinutes() / 60;
    // Map 06:00 -> 0.0 (sunrise), 12:00 -> 0.30 (noon), 18:00 -> 0.62 (sunset), 23:00 -> 0.86 (night)
    const shifted = ((hours - 6 + 24) % 24) / 24;
    cycle = shifted;
  } else {
    cycle = cycleForPreset(mode);
  }

  const wrapped = ((cycle % 1) + 1) % 1;

  let prev = ORDERED_CYCLE[0];
  let next = ORDERED_CYCLE[1];
  for (let i = 0; i < ORDERED_CYCLE.length - 1; i++) {
    if (wrapped >= ORDERED_CYCLE[i].at && wrapped <= ORDERED_CYCLE[i + 1].at) {
      prev = ORDERED_CYCLE[i];
      next = ORDERED_CYCLE[i + 1];
      break;
    }
  }

  const span = Math.max(0.0001, next.at - prev.at);
  const localT = (wrapped - prev.at) / span;
  const smoothT = localT * localT * (3 - 2 * localT);

  const skyTop = lerpRgb(prev.kf.skyTop, next.kf.skyTop, smoothT);
  const skyMid = lerpRgb(prev.kf.skyMid, next.kf.skyMid, smoothT);
  const skyBottom = lerpRgb(prev.kf.skyBottom, next.kf.skyBottom, smoothT);
  const horizonGlow = lerpRgb(prev.kf.horizonGlow, next.kf.horizonGlow, smoothT);
  const sunColor = lerpRgb(prev.kf.sunColor, next.kf.sunColor, smoothT);
  const gradeTint = lerpRgb(prev.kf.gradeTint, next.kf.gradeTint, smoothT);
  const rimColor = lerpRgb(prev.kf.rimColor, next.kf.rimColor, smoothT);

  const amb: [number, number, number, number] = [
    lerp(prev.kf.ambientColor[0], next.kf.ambientColor[0], smoothT),
    lerp(prev.kf.ambientColor[1], next.kf.ambientColor[1], smoothT),
    lerp(prev.kf.ambientColor[2], next.kf.ambientColor[2], smoothT),
    lerp(prev.kf.ambientColor[3], next.kf.ambientColor[3], smoothT),
  ];

  const dominantPhase: LightingPhaseName =
    smoothT < 0.5 ? prev.kf.phase : next.kf.phase;

  return {
    mode,
    phase: dominantPhase,
    cycle01: wrapped,
    skyTop: rgbStr(skyTop),
    skyMid: rgbStr(skyMid),
    skyBottom: rgbStr(skyBottom),
    horizonGlow: rgbStr(horizonGlow),
    sunColor: rgbStr(sunColor),
    sunRgb: rgbTupleStr(sunColor),
    sunYNorm: lerp(prev.kf.sunYNorm, next.kf.sunYNorm, smoothT),
    sunXNorm: lerp(prev.kf.sunXNorm, next.kf.sunXNorm, smoothT),
    sunAlpha: lerp(prev.kf.sunAlpha, next.kf.sunAlpha, smoothT),
    moonAlpha: lerp(prev.kf.moonAlpha, next.kf.moonAlpha, smoothT),
    starAlpha: lerp(prev.kf.starAlpha, next.kf.starAlpha, smoothT),
    ambientColor: rgbaStr(amb),
    gradeTint: rgbStr(gradeTint),
    gradeAlpha: lerp(prev.kf.gradeAlpha, next.kf.gradeAlpha, smoothT),
    rimColor: rgbStr(rimColor),
    rimAlpha: lerp(prev.kf.rimAlpha, next.kf.rimAlpha, smoothT),
    torchBoost: lerp(prev.kf.torchBoost, next.kf.torchBoost, smoothT),
  };
}

export function getLightingPhaseLabel(phase: LightingPhaseName, lang: Language): string {
  if (lang === 'en') {
    switch (phase) {
      case 'sunrise':
        return 'Golden Dawn';
      case 'noon':
        return 'High Noon';
      case 'sunset':
        return 'Crimson Dusk';
      case 'night':
        return 'Starlit Night';
    }
  }
  switch (phase) {
    case 'sunrise':
      return 'سپیده‌دم زرین';
    case 'noon':
      return 'نیمروز روشن';
    case 'sunset':
      return 'غروب خونین';
    case 'night':
      return 'شب پرستاره';
  }
}
