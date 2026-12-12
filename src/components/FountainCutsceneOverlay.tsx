import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Droplets, Sparkles } from 'lucide-react';
import { LEVELS } from '../game/levels';
import { drawHeroCinematic } from '../game/puppetHero';
import type { FountainCutsceneState, SwordStyleId } from '../game/types';
import { getBowTierByLevel, getEffectiveWeaponConfig, getMaceTierByLevel } from '../game/weapons';
import { formatNumber, getLocalizedLevelName, useLanguage } from '../i18n';

interface FountainCutsceneOverlayProps {
  cutscene: FountainCutsceneState | null;
  levelIndex?: number;
  weapon?: number;
  maceTier?: number;
  equippedSwordStyle?: SwordStyleId;
  weaponTier?: number;
  bowTier?: number;
  hasBow?: boolean;
  onComplete: () => void;
}

interface EntranceProps {
  triggerKey: string;
  children: ReactNode;
}

/**
 * Smooth Tailwind CSS entrance layer for the Water of Life sanctuary cinema:
 * gentle fade-in + subtle zoom-in when stepping into a Khwan fountain.
 */
function Entrance({ triggerKey, children }: EntranceProps) {
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    setEntered(false);
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setEntered(true));
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [triggerKey]);

  return (
    <div
      className={`flex max-h-[95dvh] w-full max-w-[780px] flex-col overflow-hidden rounded-2xl border border-[#d9a441]/55 bg-[#120b22] shadow-[0_24px_90px_rgba(0,0,0,0.88)] transform transition-all duration-500 ease-out motion-reduce:transform-none motion-reduce:transition-none ${
        entered ? 'scale-100 translate-y-0 opacity-100' : 'scale-95 translate-y-2 opacity-0'
      }`}
    >
      {children}
    </div>
  );
}

interface KhwanFountainStyle {
  title: string;
  subtitle: string;
  sky: [string, string, string];
  farMountain: string;
  midStructure: string;
  floorTop: string;
  floorBottom: string;
  floorTrim: string;
  stoneLight: string;
  stoneMid: string;
  stoneDark: string;
  accentGold: string;
  waterLight: string;
  waterMid: string;
  waterDeep: string;
  waterGlow: string;
  moteColor: string;
  kind: 'persepolis' | 'hyrcania' | 'lut' | 'alborz' | 'damavand' | 'pasargadae' | 'ecbatana';
}

const KHWAN_FOUNTAINS: KhwanFountainStyle[] = [
  {
    title: 'چشمه‌سار مرمری تخت جمشید',
    subtitle: 'آب حیات در آغوش ستون‌های سنگی پارسه جاری می‌شود و توان رزمنده را بازمی‌گرداند.',
    sky: ['#2a2356', '#c66848', '#f6c878'],
    farMountain: '#2f214a',
    midStructure: '#4a3142',
    floorTop: '#9c734b',
    floorBottom: '#42281c',
    floorTrim: '#f2c14e',
    stoneLight: '#ecd2a4',
    stoneMid: '#b58958',
    stoneDark: '#5b3c28',
    accentGold: '#f5cc66',
    waterLight: '#e8fbff',
    waterMid: '#6fe4ff',
    waterDeep: '#1d7fa8',
    waterGlow: 'rgba(120, 232, 255, 0.42)',
    moteColor: 'rgba(255, 224, 148, 0.72)',
    kind: 'persepolis',
  },
  {
    title: 'چشمهٔ خزه‌ای هیرکان',
    subtitle: 'در میان مه کهن‌جنگل‌های هیرکانی، چشمهٔ زلال بیشه جان تازه می‌بخشد.',
    sky: ['#183838', '#568c64', '#cfe4b0'],
    farMountain: '#163532',
    midStructure: '#204538',
    floorTop: '#3e5e46',
    floorBottom: '#182b22',
    floorTrim: '#8ec970',
    stoneLight: '#8ea88f',
    stoneMid: '#56705d',
    stoneDark: '#26382d',
    accentGold: '#9ae28a',
    waterLight: '#e6fff5',
    waterMid: '#68f2c2',
    waterDeep: '#18886a',
    waterGlow: 'rgba(104, 242, 194, 0.4)',
    moteColor: 'rgba(198, 255, 160, 0.78)',
    kind: 'hyrcania',
  },
  {
    title: 'واحهٔ سرابِ کویر لوت',
    subtitle: 'در دل کلوت‌های سوزان، چشمهٔ فیروزه‌ای واحه تشنگیِ نبرد را فرومی‌نشاند.',
    sky: ['#783b24', '#de9046', '#fbdca0'],
    farMountain: '#66341d',
    midStructure: '#8b4d29',
    floorTop: '#c48349',
    floorBottom: '#593018',
    floorTrim: '#f5d080',
    stoneLight: '#f0c78c',
    stoneMid: '#bc7f47',
    stoneDark: '#693c1e',
    accentGold: '#63e2d8',
    waterLight: '#e5fffc',
    waterMid: '#59e2d8',
    waterDeep: '#19848a',
    waterGlow: 'rgba(89, 226, 216, 0.44)',
    moteColor: 'rgba(255, 218, 150, 0.7)',
    kind: 'lut',
  },
  {
    title: 'چشمهٔ بلورین قلهٔ البرز',
    subtitle: 'در دل بوران و قله‌های برفی، چشمهٔ گرما‌بخش یخسار خون سردار را شعله‌ور می‌کند.',
    sky: ['#1b2b5c', '#886ea0', '#f4d9c4'],
    farMountain: '#243568',
    midStructure: '#3a4e82',
    floorTop: '#6c85ad',
    floorBottom: '#253352',
    floorTrim: '#c8ecff',
    stoneLight: '#e4f4ff',
    stoneMid: '#8aaad1',
    stoneDark: '#364d75',
    accentGold: '#9ceeff',
    waterLight: '#f2fcff',
    waterMid: '#84e5ff',
    waterDeep: '#2b77b8',
    waterGlow: 'rgba(140, 232, 255, 0.45)',
    moteColor: 'rgba(235, 248, 255, 0.85)',
    kind: 'alborz',
  },
  {
    title: 'چشمهٔ آتشفشانی دماوند',
    subtitle: 'در میان سنگ‌های بازالتی و رگه‌های مذاب دماوند، آب حیات از دل سنگ سیاه می‌جوشد.',
    sky: ['#200e28', '#963424', '#ee9c56'],
    farMountain: '#291122',
    midStructure: '#421a1e',
    floorTop: '#4a3236',
    floorBottom: '#1c0f15',
    floorTrim: '#ff8a47',
    stoneLight: '#6e5054',
    stoneMid: '#432e33',
    stoneDark: '#1d1216',
    accentGold: '#ff9648',
    waterLight: '#fff4d4',
    waterMid: '#ffd06b',
    waterDeep: '#d46a24',
    waterGlow: 'rgba(255, 194, 88, 0.44)',
    moteColor: 'rgba(255, 150, 72, 0.82)',
    kind: 'damavand',
  },
  {
    title: 'آبریز کتیبه‌دار پاسارگاد',
    subtitle: 'زیر سایهٔ سروهای مهتابی و سنگ‌نوشته‌های باستانی، چشمهٔ لاجوردی آرامش می‌بخشد.',
    sky: ['#162448', '#685b86', '#d8d0ec'],
    farMountain: '#1b2852',
    midStructure: '#2c3863',
    floorTop: '#7a839e',
    floorBottom: '#293047',
    floorTrim: '#b8d0ff',
    stoneLight: '#dde4f5',
    stoneMid: '#919bb8',
    stoneDark: '#3b4566',
    accentGold: '#c2d8ff',
    waterLight: '#eef7ff',
    waterMid: '#8bc8ff',
    waterDeep: '#2c65b8',
    waterGlow: 'rgba(146, 206, 255, 0.42)',
    moteColor: 'rgba(210, 228, 255, 0.76)',
    kind: 'pasargadae',
  },
  {
    title: 'چشمهٔ هفت‌رنگ هگمتانه',
    subtitle: 'در پیشگاه ارگ زرین مادها و پر سیمرغ، شهد جاودانهٔ هفت‌خوان نیروی نهایی را بیدار می‌کند.',
    sky: ['#1f1448', '#8a3e74', '#eeb88c'],
    farMountain: '#28164d',
    midStructure: '#46215c',
    floorTop: '#66437a',
    floorBottom: '#251338',
    floorTrim: '#f2c14e',
    stoneLight: '#e4c9f5',
    stoneMid: '#8a5ea8',
    stoneDark: '#3c2157',
    accentGold: '#f7d56a',
    waterLight: '#fff6d6',
    waterMid: '#e8b0ff',
    waterDeep: '#7c3eb8',
    waterGlow: 'rgba(240, 190, 255, 0.46)',
    moteColor: 'rgba(246, 214, 148, 0.84)',
    kind: 'ecbatana',
  },
];

const KHWAN_FOUNTAINS_EN: Array<{ title: string; subtitle: string }> = [
  {
    title: 'Marble Spring of Persepolis',
    subtitle: 'Living waters flow between the carved pillars of Parsa, restoring the warrior’s strength.',
  },
  {
    title: 'Mossy Spring of Hyrcania',
    subtitle: 'Amidst the ancient mist of the Hyrcanian forest, crystal waters breathe fresh vigor into the hero.',
  },
  {
    title: 'Turquoise Oasis of the Lut',
    subtitle: 'Deep inside the scorching Kalut dunes, the turquoise oasis quenches the thirst of war.',
  },
  {
    title: 'Crystal Spring of Alborz Peak',
    subtitle: 'Amid howling blizzards and snowy crests, the glacial spring kindles the guardian’s inner fire.',
  },
  {
    title: 'Volcanic Spring of Damavand',
    subtitle: 'Through black basalt and veins of magma, the Water of Life surges from the mountain’s heart.',
  },
  {
    title: 'Inscribed Basin of Pasargadae',
    subtitle: 'Beneath moonlit cypresses and royal reliefs, the azure basin bestows serene resolve.',
  },
  {
    title: 'Seven-Hued Spring of Ecbatana',
    subtitle: 'Before the golden citadel of the Medes and Simorgh’s feather, the immortal nectar awakens supreme power.',
  },
];

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeInOut(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

function drawTaperedLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  r1: number,
  r2: number,
  fill: string | CanvasGradient,
  outline = 'rgba(12, 4, 24, 0.74)'
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  ctx.beginPath();
  ctx.moveTo(x1 + nx * r1, y1 + ny * r1);
  ctx.lineTo(x2 + nx * r2, y2 + ny * r2);
  ctx.arc(x2, y2, r2, Math.atan2(ny, nx), Math.atan2(-ny, -nx));
  ctx.lineTo(x1 - nx * r1, y1 - ny * r1);
  ctx.arc(x1, y1, r1, Math.atan2(-ny, -nx), Math.atan2(ny, nx));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.25;
    ctx.stroke();
  }
}

function drawRadialGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  col: string
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawAchaemenidShieldCutscene(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  f: number,
  radius: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-f * 0.18);
  ctx.scale(0.56, 1);

  const outerG = ctx.createLinearGradient(-radius, -radius, radius, radius);
  outerG.addColorStop(0, '#ffe89e');
  outerG.addColorStop(0.5, '#c98e32');
  outerG.addColorStop(1, '#5e3512');
  ctx.fillStyle = outerG;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(18,8,28,0.88)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = '#1b356e';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#9a1d28';
  ctx.lineWidth = 1.7;
  ctx.stroke();

  ctx.fillStyle = '#fff1b5';
  for (let i = 0; i < 8; i++) {
    const ra = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.arc(Math.cos(ra) * (radius * 0.88), Math.sin(ra) * (radius * 0.88), 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(248,214,116,0.85)';
  ctx.lineWidth = 0.95;
  for (let i = 0; i < 8; i++) {
    const ra = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ra) * (radius * 0.25), Math.sin(ra) * (radius * 0.25));
    ctx.lineTo(Math.cos(ra) * (radius * 0.66), Math.sin(ra) * (radius * 0.66));
    ctx.stroke();
  }

  const bossG = ctx.createRadialGradient(-1, -1, 0.5, 0, 0, radius * 0.34);
  bossG.addColorStop(0, '#fff7d0');
  bossG.addColorStop(0.6, '#eab64c');
  bossG.addColorStop(1, '#8c5218');
  ctx.fillStyle = bossG;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(28,12,8,0.75)';
  ctx.lineWidth = 0.85;
  ctx.stroke();
  ctx.restore();
}

function drawCinematicHaman(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    scale: number;
    facing: 1 | -1;
    walkPhase: number;
    walkAmount: number;
    kneel: number;
    cupRaise: number;
    reachDown: number;
    surge: number;
    timeSec: number;
    waterColor: string;
    weapon: number;
    maceTier: number;
    weaponTier: number;
    equippedSwordStyle: SwordStyleId;
    bowTier: number;
    hasBow: boolean;
  }
): void {
  const {
    x,
    y,
    scale,
    facing: f,
    walkPhase,
    walkAmount,
    kneel,
    cupRaise,
    reachDown,
    surge,
    timeSec,
    waterColor,
    weapon,
    maceTier,
    weaponTier,
    equippedSwordStyle,
    bowTier,
    hasBow,
  } = opts;

  const wCfg = getEffectiveWeaponConfig(weaponTier, equippedSwordStyle);
  const vTier = wCfg.visualTier;
  const maceCfg = getMaceTierByLevel(maceTier);
  const bowCfg = getBowTierByLevel(bowTier);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Ground contact shadow + Sacred Farr mandala ring during surge
  const sg = ctx.createRadialGradient(0, 1, 1, 0, 1, 22);
  sg.addColorStop(0, 'rgba(8, 3, 18, 0.56)');
  sg.addColorStop(1, 'rgba(8, 3, 18, 0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.ellipse(0, 2, 22, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (surge > 0.04) {
    drawRadialGlow(ctx, 0, -30, 56 + surge * 26, `rgba(255, 208, 92, ${0.42 * surge})`);
    ctx.save();
    ctx.translate(0, -1.5);
    ctx.scale(1, 0.3);
    ctx.rotate(timeSec * 1.4);
    ctx.strokeStyle = `rgba(255, 224, 118, ${0.78 * surge})`;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.arc(0, 0, 31, 0, Math.PI * 2);
    ctx.stroke();
    for (let r = 0; r < 6; r++) {
      const a = (r * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 16, Math.sin(a) * 16);
      ctx.lineTo(Math.cos(a) * 31, Math.sin(a) * 31);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Hero from the character design sheet (walks in, crouches, reaches down and drinks)
  const heroHand = drawHeroCinematic(ctx, { f, walkPhase, walkAmount, kneel, reachDown, cupRaise, gz: weapon === 1, quiver: hasBow });
  if (heroHand) {
    if (cupRaise > 0.04 || reachDown > 0.5) {
      const gl = Math.max(cupRaise, reachDown > 0.5 ? 0.6 : 0);
      drawRadialGlow(ctx, heroHand.hx, heroHand.hy, 8 + gl * 11, `rgba(128, 240, 255, ${0.55 * gl})`);
    }
    ctx.restore();
    return;
  }

  const bob =
    walkAmount > 0.05
      ? -Math.abs(Math.sin(walkPhase)) * 2.2 * walkAmount
      : Math.sin(timeSec * 2.4) * 0.9 * (1 - kneel);
  const crouchDrop = kneel * 16.5;
  const leanFwd = f * (walkAmount * 3.0 + kneel * 3.8 + reachDown * 2.2);

  // Flowing animated royal Leopard-Pelt Cape (شنل پلنگی) behind Haman
  const capePts: Array<[number, number, number]> = [];
  const neckAnchorX = leanFwd * 0.7 - f * 2;
  const neckAnchorY = -51 + bob + crouchDrop;
  for (let i = 0; i <= 7; i++) {
    const k = i / 7;
    const flutter = Math.sin(timeSec * 5.2 - i * 0.7) * (1.8 + k * (2.5 + walkAmount * 3.0 + surge * 2.4));
    const px = neckAnchorX - f * (3 + k * (14 + walkAmount * 9)) + flutter * 0.5;
    const py = neckAnchorY + k * (37 - kneel * 11) + Math.cos(timeSec * 4 - i) * (0.6 + k * 1.3);
    capePts.push([px, py, 4.2 + k * 7.6]);
  }
  const capeTail = capePts[capePts.length - 1];
  ctx.save();
  ctx.beginPath();
  capePts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1] - p[2] * 0.42) : ctx.moveTo(p[0], p[1] - p[2] * 0.42)));
  ctx.lineTo(capeTail[0] - f * 2.5, capeTail[1] + 2);
  for (let i = capePts.length - 1; i >= 0; i--) {
    ctx.lineTo(capePts[i][0], capePts[i][1] + capePts[i][2] * 0.92);
  }
  ctx.closePath();
  const capeG = ctx.createLinearGradient(capePts[0][0], capePts[0][1], capeTail[0], capeTail[1]);
  capeG.addColorStop(0, '#f0be67');
  capeG.addColorStop(0.35, '#d68e36');
  capeG.addColorStop(0.75, '#a86220');
  capeG.addColorStop(1, '#6e3a12');
  ctx.fillStyle = capeG;
  ctx.fill();

  ctx.save();
  ctx.clip();
  const leopardSpots: Array<[number, number, number, number]> = [
    [0.24, 0.15, 2.3, 1.8],
    [0.36, -0.1, 2.1, 1.7],
    [0.45, 0.45, 2.6, 2.0],
    [0.56, 0.05, 2.4, 2.0],
    [0.66, 0.56, 2.7, 2.1],
    [0.74, -0.08, 2.2, 1.8],
    [0.84, 0.36, 2.8, 2.2],
  ];
  for (const [kPos, wFrac, rx, ry] of leopardSpots) {
    const idxF = kPos * (capePts.length - 1);
    const i0 = Math.floor(idxF);
    const i1 = Math.min(capePts.length - 1, i0 + 1);
    const frac = idxF - i0;
    const sx = capePts[i0][0] + (capePts[i1][0] - capePts[i0][0]) * frac;
    const syMid =
      (capePts[i0][1] + capePts[i0][2] * 0.25) * (1 - frac) +
      (capePts[i1][1] + capePts[i1][2] * 0.25) * frac;
    const span = capePts[i0][2] * (1 - frac) + capePts[i1][2] * frac;
    const sy = syMid + wFrac * span * 0.72;
    ctx.fillStyle = '#381909';
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, ry, kPos * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b46e26';
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx * 0.45, ry * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f5e1b5';
  ctx.beginPath();
  ctx.ellipse(neckAnchorX - f * 2, neckAnchorY + 2.5, 11, 5, f * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(26, 10, 6, 0.75)';
  ctx.lineWidth = 1.15;
  ctx.stroke();
  ctx.strokeStyle = '#f4ca5c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  capePts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1] + p[2] * 0.92) : ctx.moveTo(p[0], p[1] + p[2] * 0.92)));
  ctx.stroke();
  ctx.restore();

  // Hip coordinates
  const hx = leanFwd * 0.35;
  const hy = -31 + bob + crouchDrop;

  // 1. Articulated Legs, Greaves & Boots (standing walk -> hero kneeling pose)
  for (const s of [-1, 1] as const) {
    let fx: number;
    let fy: number;
    let kx: number;
    let ky: number;
    if (kneel > 0.05) {
      const standStride = s * 4.2 + Math.sin(walkPhase + s * 1.6) * f * 10 * walkAmount;
      const standFy = -Math.max(0, Math.cos(walkPhase + s * 1.6)) * 4 * walkAmount;
      const standKx = (hx + standStride) * 0.5 + f * 3.8;
      const standKy = (hy + standFy) * 0.5;

      // Front leg plants forward bent at knee; rear knee lowers to sanctuary stone
      const targetFx = s > 0 ? f * 12.5 : -f * 15.5;
      const targetFy = s > 0 ? 0 : -1.5;
      const targetKx = s > 0 ? f * 13.5 : -f * 5.2;
      const targetKy = s > 0 ? -15.5 : -2.2;

      fx = standStride + (targetFx - standStride) * kneel;
      fy = standFy + (targetFy - standFy) * kneel;
      kx = standKx + (targetKx - standKx) * kneel;
      ky = standKy + (targetKy - standKy) * kneel;
    } else {
      const ph = Math.sin(walkPhase + s * 1.6) * walkAmount;
      fx = s * 4.2 + ph * f * 11;
      fy = -Math.max(0, Math.cos(walkPhase + s * 1.6)) * 5.2 * walkAmount;
      kx = (hx + fx) * 0.5 + f * 3.8;
      ky = (hy + fy) * 0.5;
    }

    const legFill = s < 0 ? '#140e24' : '#211938';
    const shinFill = s < 0 ? '#78562b' : '#b88b44';

    drawTaperedLimb(ctx, hx + s * 1.8, hy, kx, ky, 4.1, 3.1, legFill);
    drawTaperedLimb(ctx, kx, ky, fx, fy - 2, 3.2, 2.3, legFill);
    drawTaperedLimb(ctx, kx + f * 0.6, ky + 1, fx + f * 0.5, fy - 3, 2.1, 1.4, shinFill);

    // Angular knee-cop
    ctx.fillStyle = s < 0 ? '#9c7232' : '#d9ad54';
    ctx.beginPath();
    ctx.moveTo(kx + f * 3.2, ky);
    ctx.lineTo(kx - f * 1.2, ky - 2.6);
    ctx.lineTo(kx - f * 1.6, ky + 2.4);
    ctx.closePath();
    ctx.fill();

    // Pointed Persian war-boot
    ctx.fillStyle = '#2e1614';
    ctx.beginPath();
    ctx.moveTo(fx - f * 2, fy + 0.5);
    ctx.lineTo(fx + f * 6.8, fy + 0.5);
    ctx.lineTo(fx + f * 3.4, fy - 2.8);
    ctx.lineTo(fx - f * 2, fy - 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c89a42';
    ctx.fillRect(fx + f * 2.5, fy - 2.2, 2.2, 1.5);
  }

  // 2. Segmented Crimson-Burgundy War Skirt / Pteruges
  const skirtSw = Math.sin(walkPhase) * (walkAmount * 3.0);
  const skG = ctx.createLinearGradient(hx - 10, 0, hx + 10, 0);
  skG.addColorStop(0, f > 0 ? '#4d0e16' : '#8e1c26');
  skG.addColorStop(0.5, '#6b141e');
  skG.addColorStop(1, f > 0 ? '#8e1c26' : '#4d0e16');
  ctx.fillStyle = skG;
  ctx.beginPath();
  ctx.moveTo(hx - 8.5, hy - 3);
  ctx.lineTo(hx + 8.5, hy - 3);
  ctx.lineTo(hx + 11.5 + skirtSw, hy + 14.5 - kneel * 4);
  ctx.lineTo(hx + 1.5, hy + 16.5 - kneel * 4);
  ctx.lineTo(hx - 10.5 - skirtSw, hy + 14.5 - kneel * 4);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(18,4,10,0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(hx - 3, hy - 2);
  ctx.lineTo(hx - 4 - skirtSw * 0.4, hy + 14.5 - kneel * 4);
  ctx.moveTo(hx + 3, hy - 2);
  ctx.lineTo(hx + 4 + skirtSw * 0.4, hy + 14.5 - kneel * 4);
  ctx.stroke();

  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(hx - 10 - skirtSw, hy + 14 - kneel * 4);
  ctx.lineTo(hx + 1.5, hy + 16 - kneel * 4);
  ctx.lineTo(hx + 11 + skirtSw, hy + 14 - kneel * 4);
  ctx.stroke();

  // 3. Achaemenid Shield strapped on back + Quiver if bow unlocked
  const txTop = leanFwd;
  const tyTop = -53 + bob + crouchDrop;
  const txBot = hx;
  const tyBot = -32 + bob + crouchDrop;

  drawAchaemenidShieldCutscene(ctx, txTop - f * 7.5, tyTop + 10, f, 11.2);

  if (hasBow) {
    ctx.save();
    ctx.translate(txTop - f * 9.5, tyTop + 6);
    ctx.rotate(-f * 0.42);
    ctx.fillStyle = '#57351b';
    ctx.fillRect(-3, -11, 6, 21);
    ctx.fillStyle = bowCfg.trimColor;
    ctx.fillRect(-3, -11, 6, 2.8);
    ctx.restore();
    for (let k = 0; k < 3; k++) {
      ctx.strokeStyle = bowCfg.arrowColor;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(txTop - f * 10 + (k - 1) * 2, tyTop - 4);
      ctx.lineTo(txTop - f * 12 + (k - 1) * 2.5, tyTop - 10);
      ctx.stroke();
    }
  }

  // 4. V-Tapered Weathered Steel & Bronze-Gold Lamellar Chest Cuirass
  const torsoG = ctx.createLinearGradient(txTop - 10, 0, txTop + 10, 0);
  torsoG.addColorStop(0, f > 0 ? '#141c38' : '#2b3e6e');
  torsoG.addColorStop(0.55, '#1d2b52');
  torsoG.addColorStop(1, f > 0 ? '#32487c' : '#141c38');
  ctx.fillStyle = torsoG;
  ctx.beginPath();
  ctx.moveTo(txTop - 10.5, tyTop);
  ctx.lineTo(txTop + 10.5, tyTop);
  ctx.lineTo(txBot + 7.5, tyBot);
  ctx.lineTo(txBot - 7.5, tyBot);
  ctx.closePath();
  ctx.fill();

  const plateG = ctx.createLinearGradient(txTop - 8, tyTop, txTop + 8, tyBot);
  plateG.addColorStop(0, '#7a4e1c');
  plateG.addColorStop(0.45, '#deb862');
  plateG.addColorStop(0.85, '#a8742a');
  plateG.addColorStop(1, '#4f2d12');
  ctx.fillStyle = plateG;
  ctx.beginPath();
  ctx.moveTo(txTop - 8.5, tyTop + 1.5);
  ctx.lineTo(txTop + 8.5, tyTop + 1.5);
  ctx.lineTo(txBot + 6.5, tyBot - 3);
  ctx.lineTo(txBot, tyBot + 0.5);
  ctx.lineTo(txBot - 6.5, tyBot - 3);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(65, 32, 10, 0.6)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(txTop - 6.8, tyTop + 7.5);
  ctx.lineTo(txTop + 6.8, tyTop + 7.5);
  ctx.moveTo(txBot - 5.8, tyBot - 7);
  ctx.lineTo(txBot + 5.8, tyBot - 7);
  ctx.stroke();

  const emY = (tyTop + tyBot) * 0.5;
  const emX = (txTop + txBot) * 0.5 + f * 1.4;
  ctx.fillStyle = surge > 0.2 ? '#fff4be' : '#fae7a8';
  ctx.beginPath();
  ctx.moveTo(emX, emY - 4.2);
  ctx.lineTo(emX + 3.2, emY);
  ctx.lineTo(emX, emY + 4.2);
  ctx.lineTo(emX - 3.2, emY);
  ctx.closePath();
  ctx.fill();

  // Waist belt & buckle
  ctx.fillStyle = '#472612';
  ctx.fillRect(txBot - 7.8, tyBot - 2, 15.6, 4);
  ctx.fillStyle = '#e5bd5c';
  ctx.fillRect(txBot + f * 1.8 - 2.6, tyBot - 2.4, 5.2, 4.8);

  // Active equipped weapon (Gurz/Mace OR Shamshir) worn dynamically at Haman's hip
  ctx.save();
  ctx.translate(txBot - f * 2, tyBot - 1);
  ctx.rotate(f * -0.45);
  if (weapon === 1) {
    ctx.strokeStyle = maceCfg.level >= 2 ? '#592e1a' : '#7a5a3a';
    ctx.lineWidth = 3.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(f * 3, 0);
    ctx.lineTo(-f * 23, 1);
    ctx.stroke();
    ctx.fillStyle = maceCfg.headColor;
    ctx.beginPath();
    ctx.arc(-f * 25, 1, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = maceCfg.trimColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else {
    ctx.strokeStyle = vTier.bladeColor;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(f * 3, 0);
    ctx.quadraticCurveTo(-f * 13, 3, -f * 26, 1.5);
    ctx.stroke();
    ctx.strokeStyle = vTier.guardColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(f * 3, -4);
    ctx.lineTo(f * 3, 4);
    ctx.stroke();
    ctx.fillStyle = vTier.styleId === 'simorgh' ? '#7fe8ff' : vTier.styleId === 'azargoshnasp' ? '#ff6b35' : '#f2c14e';
    ctx.beginPath();
    ctx.arc(f * 6.5, 0, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Sculpted angular shoulder pauldrons
  for (const m of [-1, 1] as const) {
    const spx = txTop + m * 9.5;
    const spy = tyTop + 2;
    const pgG = ctx.createLinearGradient(spx - 6, spy - 5, spx + 6, spy + 5);
    pgG.addColorStop(0, '#f0d37f');
    pgG.addColorStop(0.55, '#ad7b2e');
    pgG.addColorStop(1, '#472810');
    ctx.fillStyle = pgG;
    ctx.beginPath();
    ctx.moveTo(spx - m * 4, spy - 4);
    ctx.lineTo(spx + m * 6.5, spy - 1.5);
    ctx.lineTo(spx + m * 5, spy + 4.5);
    ctx.lineTo(spx - m * 3.5, spy + 3);
    ctx.closePath();
    ctx.fill();
  }

  // Forward-edge golden rim highlight on chestplate
  ctx.strokeStyle = surge > 0.15 ? '#fff2b0' : '#ffd88a';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(txTop + f * 9.5, tyTop + 1.5);
  ctx.lineTo(txBot + f * 7.2, tyBot - 1);
  ctx.stroke();

  // 5. Compact Realistic Helmeted Head + Chainmail Aventail + Kulah Khud Helm
  const headPitchTilt = reachDown * 0.16 - cupRaise * 0.12;
  const hdx = leanFwd * 1.05 + f * reachDown * 2.4;
  const hdy = -61.5 + bob + crouchDrop + reachDown * 2.5;

  ctx.save();
  ctx.translate(hdx, hdy);
  ctx.rotate(f * headPitchTilt);

  // Chainmail aventail
  ctx.fillStyle = '#262336';
  ctx.beginPath();
  ctx.moveTo(-5.2, 1);
  ctx.lineTo(5.2, 1);
  ctx.lineTo(6.4, 9);
  ctx.lineTo(-6.4, 9);
  ctx.closePath();
  ctx.fill();

  // Sculpted angular warrior face & jawline
  const faceG = ctx.createRadialGradient(f * 2, -1, 1, 0, 0, 7);
  faceG.addColorStop(0, '#eab98c');
  faceG.addColorStop(0.65, '#c78a5d');
  faceG.addColorStop(1, '#7a482c');
  ctx.fillStyle = faceG;
  ctx.beginPath();
  ctx.moveTo(-f * 5.2, -4.5);
  ctx.lineTo(f * 4.8, -4.5);
  ctx.lineTo(f * 5.6, 0.5);
  ctx.lineTo(f * 3.8, 5.5);
  ctx.lineTo(-f * 3.5, 5.2);
  ctx.lineTo(-f * 5.2, 1);
  ctx.closePath();
  ctx.fill();

  // Trimmed dark Persian beard
  ctx.fillStyle = 'rgba(32,16,14,0.88)';
  ctx.beginPath();
  ctx.moveTo(-f * 3, 2.2);
  ctx.lineTo(f * 4.8, 2.5);
  ctx.lineTo(f * 3.5, 6.0);
  ctx.lineTo(-f * 2.6, 5.6);
  ctx.closePath();
  ctx.fill();

  // Sharp nose silhouette
  ctx.strokeStyle = '#733e22';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(f * 4.6, -1.2);
  ctx.lineTo(f * 6.2, 1.0);
  ctx.lineTo(f * 4.5, 1.6);
  ctx.stroke();

  // Narrow warrior eye (serene closed blink while drinking, Farr glint during surge)
  const eyeX = f * 2.8;
  const eyeY = -0.8;
  if (cupRaise > 0.38) {
    ctx.strokeStyle = '#180e1c';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(eyeX - 1.6, eyeY + 0.2);
    ctx.lineTo(eyeX + 1.6, eyeY + 0.2);
    ctx.stroke();
  } else {
    ctx.fillStyle = surge > 0.25 ? '#ffe484' : '#e8dfd4';
    ctx.fillRect(eyeX - 1.4, eyeY - 0.55, 2.8, 1.1);
    ctx.fillStyle = surge > 0.25 ? '#fff9d6' : '#181020';
    ctx.fillRect(eyeX + f * 0.2 - 0.6, eyeY - 0.55, 1.3, 1.1);
  }

  ctx.strokeStyle = '#201214';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(eyeX - f * 2, eyeY - 2.3);
  ctx.lineTo(eyeX + f * 1.9, eyeY - 1.5);
  ctx.stroke();

  // Conical Kulah Khud War-Helm + nasal bar + finial spike
  const helmG = ctx.createLinearGradient(-7, -12, 7, 0);
  helmG.addColorStop(0, f > 0 ? '#5c3c18' : '#edd07c');
  helmG.addColorStop(0.55, '#c49642');
  helmG.addColorStop(1, f > 0 ? '#edd07c' : '#5c3c18');
  ctx.fillStyle = helmG;
  ctx.beginPath();
  ctx.moveTo(-6.8, -1.8);
  ctx.quadraticCurveTo(-6.2, -8.5, 0, -12.2);
  ctx.quadraticCurveTo(6.2, -8.5, 6.8, -1.8);
  ctx.lineTo(f > 0 ? -2.5 : 5.5, 3.2);
  ctx.lineTo(f > 0 ? -6.2 : -2.5, 3.2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f5da88';
  ctx.fillRect(-6.6, -2.6, 13.2, 1.8);
  ctx.fillRect(f * 4.8, -2.2, 1.6, 4.4);
  ctx.beginPath();
  ctx.moveTo(-1.4, -11.4);
  ctx.lineTo(0, -15.2);
  ctx.lineTo(1.4, -11.4);
  ctx.closePath();
  ctx.fill();

  // Swept Dark Crimson Horsehair Plume
  const plumeG = ctx.createLinearGradient(0, -13, -f * 19, -9);
  plumeG.addColorStop(0, '#9e1c24');
  plumeG.addColorStop(1, '#4a0b10');
  ctx.fillStyle = plumeG;
  ctx.beginPath();
  ctx.moveTo(-f * 1.5, -10);
  ctx.quadraticCurveTo(
    -f * 9,
    -19,
    -f * (20 + walkAmount * 4),
    -12 + Math.sin(timeSec * 5.8) * (1.8 + walkAmount * 1.4)
  );
  ctx.quadraticCurveTo(-f * 8, -10, -f * 3.5, -5.5);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  // 6. Front Arm & Gauntlet: swings during walk -> reaches down into fountain -> cups glowing water to drink -> hero salute on rise
  const shX = txTop + f * 3;
  const shY = tyTop + 3.5;

  const restHandX = shX + f * 6.5 + Math.sin(walkPhase) * f * 5.5 * walkAmount;
  const restHandY = shY + 12.5;
  const springHandX = shX + f * 18.5;
  const springHandY = shY + 18;
  const mouthHandX = hdx + f * 7.5;
  const mouthHandY = hdy + 3.8;
  const saluteHandX = shX + f * 14.5;
  const saluteHandY = shY - 8;

  let hnx = restHandX;
  let hny = restHandY;
  if (reachDown > 0 && cupRaise <= 0.01) {
    hnx = restHandX + (springHandX - restHandX) * reachDown;
    hny = restHandY + (springHandY - restHandY) * reachDown;
  } else if (cupRaise > 0.01 && surge < 0.35) {
    hnx = springHandX + (mouthHandX - springHandX) * cupRaise;
    hny = springHandY + (mouthHandY - springHandY) * cupRaise;
  } else if (surge >= 0.35) {
    const sBlend = clamp01((surge - 0.35) / 0.5);
    hnx = mouthHandX + (saluteHandX - mouthHandX) * sBlend;
    hny = mouthHandY + (saluteHandY - mouthHandY) * sBlend;
  }

  drawTaperedLimb(ctx, shX, shY, hnx, hny, 3.1, 2.3, '#c89268');
  drawTaperedLimb(ctx, (shX + hnx) * 0.5, (shY + hny) * 0.5, hnx, hny, 2.9, 2.2, '#b88835');
  ctx.fillStyle = '#deb458';
  ctx.fillRect(hnx - 2.3, hny - 2.3, 4.6, 4.6);

  // Luminous cupped water orb while raising & drinking
  if ((reachDown > 0.72 || cupRaise > 0.02) && surge < 0.45) {
    const waterAlpha = clamp01(reachDown > 0.72 ? (reachDown - 0.72) / 0.28 : 1 - surge * 2.2);
    drawRadialGlow(ctx, hnx + f * 1.5, hny - 1.5, 11, `rgba(128, 240, 255, ${0.55 * waterAlpha})`);
    ctx.fillStyle = waterColor;
    ctx.globalAlpha = 0.9 * waterAlpha;
    ctx.beginPath();
    ctx.arc(hnx + f * 1.5, hny - 2, 3.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

function drawKhwanBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  groundY: number,
  style: KhwanFountainStyle,
  timeSec: number
): void {
  // Sky gradient matching the Khwan's exact palette
  const skyG = ctx.createLinearGradient(0, 0, 0, groundY + 10);
  skyG.addColorStop(0, style.sky[0]);
  skyG.addColorStop(0.55, style.sky[1]);
  skyG.addColorStop(1, style.sky[2]);
  ctx.fillStyle = skyG;
  ctx.fillRect(0, 0, w, groundY + 10);

  // Subtle stars in upper twilight band
  for (let i = 0; i < 38; i++) {
    const sx = ((i * 197 + 41) % (w - 20)) + 10;
    const sy = ((i * 113 + 17) % Math.floor(groundY * 0.56)) + 8;
    const tw = 0.25 + 0.45 * Math.sin(timeSec * 1.9 + i * 1.7);
    ctx.fillStyle = `rgba(255, 248, 224, ${Math.max(0.1, tw)})`;
    ctx.fillRect(sx, sy, i % 4 === 0 ? 2 : 1.3, i % 4 === 0 ? 2 : 1.3);
  }

  // Celestial focal motif per Khwan (crescent / eclipse / aurora / sun)
  if (style.kind === 'alborz') {
    const aurG = ctx.createLinearGradient(60, 26, w - 60, 120);
    aurG.addColorStop(0, 'rgba(120, 242, 220, 0)');
    aurG.addColorStop(0.5, 'rgba(130, 232, 255, 0.24)');
    aurG.addColorStop(1, 'rgba(180, 140, 255, 0)');
    ctx.fillStyle = aurG;
    ctx.beginPath();
    ctx.moveTo(40, 75);
    ctx.quadraticCurveTo(w * 0.35, 18 + Math.sin(timeSec) * 6, w * 0.72, 68);
    ctx.quadraticCurveTo(w * 0.88, 92, w - 30, 50);
    ctx.lineTo(w - 30, 96);
    ctx.quadraticCurveTo(w * 0.45, 72, 40, 112);
    ctx.closePath();
    ctx.fill();
  } else if (style.kind === 'ecbatana') {
    drawRadialGlow(ctx, w * 0.22, 78, 72, 'rgba(232, 168, 255, 0.35)');
    ctx.fillStyle = '#180a2b';
    ctx.beginPath();
    ctx.arc(w * 0.22, 78, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f6d57a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(w * 0.22, 78, 26, 0, Math.PI * 2);
    ctx.stroke();
  } else if (style.kind === 'pasargadae') {
    drawRadialGlow(ctx, w * 0.2, 74, 54, 'rgba(200, 224, 255, 0.3)');
    ctx.fillStyle = '#eef5ff';
    ctx.beginPath();
    ctx.arc(w * 0.2, 74, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = style.sky[0];
    ctx.beginPath();
    ctx.arc(w * 0.2 + 6, 70, 15, 0, Math.PI * 2);
    ctx.fill();
  } else if (style.kind === 'lut' || style.kind === 'persepolis') {
    drawRadialGlow(ctx, w * 0.22, groundY - 82, 95, 'rgba(255, 212, 128, 0.36)');
  }

  // Far ridge silhouette
  ctx.fillStyle = style.farMountain;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  if (style.kind === 'lut') {
    // Wind-carved Kalut dunes & mesas
    ctx.lineTo(0, groundY - 58);
    ctx.lineTo(95, groundY - 92);
    ctx.lineTo(155, groundY - 92);
    ctx.lineTo(205, groundY - 46);
    ctx.quadraticCurveTo(320, groundY - 84, 440, groundY - 44);
    ctx.lineTo(510, groundY - 102);
    ctx.lineTo(590, groundY - 102);
    ctx.lineTo(660, groundY - 62);
    ctx.lineTo(w, groundY - 76);
  } else {
    const peaks = [74, 128, 90, 148, 84, 134, 96, 118];
    peaks.forEach((pk, idx) => {
      const px = (idx / (peaks.length - 1)) * w;
      ctx.lineTo(px, groundY - pk);
    });
  }
  ctx.lineTo(w, groundY);
  ctx.closePath();
  ctx.fill();

  // Midground iconic architecture / flora per Khwan
  ctx.fillStyle = style.midStructure;
  if (style.kind === 'persepolis') {
    // Fluted Achaemenid columns + bull-headed capitals behind courtyard
    for (const cx of [78, 168, 566, 650]) {
      ctx.fillRect(cx - 10, groundY - 155, 20, 155);
      ctx.fillStyle = 'rgba(255, 224, 158, 0.14)';
      ctx.fillRect(cx - 6, groundY - 150, 3, 145);
      ctx.fillRect(cx + 2, groundY - 150, 3, 145);
      ctx.fillStyle = style.midStructure;
      ctx.fillRect(cx - 16, groundY - 165, 32, 11);
    }
    ctx.fillRect(46, groundY - 178, 160, 14);
    ctx.fillRect(530, groundY - 178, 154, 14);
  } else if (style.kind === 'hyrcania') {
    // Ancient gnarled Hyrcanian trees & mossy boughs
    for (const tx of [58, 162, 578, 668]) {
      ctx.fillRect(tx - 11, groundY - 185, 22, 185);
      ctx.beginPath();
      ctx.arc(tx, groundY - 185, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(tx - 34, groundY - 168, 36, 0, Math.PI * 2);
      ctx.arc(tx + 34, groundY - 172, 34, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style.kind === 'lut') {
    // Oasis palms + carved Kalut sandstone arch
    ctx.fillRect(62, groundY - 112, 74, 112);
    for (const px of [154, 616]) {
      ctx.strokeStyle = style.midStructure;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(px, groundY);
      ctx.quadraticCurveTo(px - 10, groundY - 82, px + 8, groundY - 146);
      ctx.stroke();
      for (let fIdx = 0; fIdx < 6; fIdx++) {
        const ang = -Math.PI + (fIdx / 5) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(px + 8, groundY - 146);
        ctx.quadraticCurveTo(
          px + 8 + Math.cos(ang) * 28,
          groundY - 154,
          px + 8 + Math.cos(ang) * 48,
          groundY - 122 + Math.abs(Math.cos(ang)) * 18
        );
        ctx.lineWidth = 3.2;
        ctx.stroke();
      }
    }
  } else if (style.kind === 'alborz') {
    // Sharp alpine peaks with snow caps
    const snowPeaks = [
      [85, 168],
      [215, 134],
      [585, 174],
      [682, 138],
    ];
    for (const [sx, sh] of snowPeaks) {
      ctx.fillStyle = style.midStructure;
      ctx.beginPath();
      ctx.moveTo(sx - 75, groundY);
      ctx.lineTo(sx, groundY - sh);
      ctx.lineTo(sx + 75, groundY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(232, 245, 255, 0.72)';
      ctx.beginPath();
      ctx.moveTo(sx, groundY - sh);
      ctx.lineTo(sx - 24, groundY - sh + 42);
      ctx.lineTo(sx - 6, groundY - sh + 34);
      ctx.lineTo(sx + 10, groundY - sh + 46);
      ctx.lineTo(sx + 24, groundY - sh + 40);
      ctx.closePath();
      ctx.fill();
    }
  } else if (style.kind === 'damavand') {
    // Basalt volcanic crags + glowing magma veins
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(80, groundY - 148);
    ctx.lineTo(155, groundY - 96);
    ctx.lineTo(225, groundY - 115);
    ctx.lineTo(310, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 118, 48, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(82, groundY - 142);
    ctx.lineTo(104, groundY - 88);
    ctx.lineTo(94, groundY - 40);
    ctx.stroke();
  } else if (style.kind === 'pasargadae') {
    // Tall moonlit Persian cypress trees + stepped monument silhouettes
    for (const cx of [70, 146, 598, 668]) {
      ctx.beginPath();
      ctx.moveTo(cx - 18, groundY);
      ctx.quadraticCurveTo(cx - 14, groundY - 125, cx, groundY - 165);
      ctx.quadraticCurveTo(cx + 14, groundY - 125, cx + 18, groundY);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Ecbatana stepped citadel & luminous spires
    const tiers = [
      [50, 142, 110],
      [75, 178, 60],
      [560, 148, 120],
      [588, 186, 64],
    ];
    for (const [tx, th, tw] of tiers) {
      ctx.fillStyle = style.midStructure;
      ctx.fillRect(tx, groundY - th, tw, th);
      ctx.fillStyle = 'rgba(246, 212, 114, 0.34)';
      ctx.fillRect(tx, groundY - th, tw, 4);
    }
  }

  // Sanctuary floor masonry & Khwan-colored trim
  const floorG = ctx.createLinearGradient(0, groundY, 0, h);
  floorG.addColorStop(0, style.floorTop);
  floorG.addColorStop(1, style.floorBottom);
  ctx.fillStyle = floorG;
  ctx.fillRect(0, groundY, w, h - groundY);

  ctx.fillStyle = style.floorTrim;
  ctx.fillRect(0, groundY, w, 3);

  ctx.strokeStyle = 'rgba(10, 4, 20, 0.34)';
  ctx.lineWidth = 1.4;
  for (let gx = 0; gx < w; gx += 72) {
    ctx.beginPath();
    ctx.moveTo(gx, groundY + 3);
    ctx.lineTo(gx - 28, h);
    ctx.stroke();
  }
}

function drawKhwanFountain(
  ctx: CanvasRenderingContext2D,
  fx: number,
  groundY: number,
  style: KhwanFountainStyle,
  timeSec: number,
  drinkIntensity: number
): void {
  drawRadialGlow(
    ctx,
    fx,
    groundY - 56,
    98 + drinkIntensity * 28,
    style.waterGlow
  );

  ctx.save();
  ctx.translate(fx, groundY);

  // Carved stone stepped base
  ctx.fillStyle = style.stoneDark;
  ctx.fillRect(-74, -14, 148, 14);
  ctx.fillStyle = style.stoneMid;
  ctx.fillRect(-66, -24, 132, 12);

  // Back monument/shrine arch distinct to each Khwan
  if (style.kind === 'persepolis') {
    // Winged sun lintel & carved marble columns
    ctx.fillStyle = style.stoneMid;
    ctx.fillRect(-44, -138, 14, 114);
    ctx.fillRect(30, -138, 14, 114);
    ctx.fillStyle = style.stoneLight;
    ctx.fillRect(-52, -152, 104, 16);
    ctx.fillStyle = style.accentGold;
    ctx.beginPath();
    ctx.arc(0, -144, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-34, -144);
    ctx.lineTo(-8, -149);
    ctx.lineTo(8, -149);
    ctx.lineTo(34, -144);
    ctx.lineTo(10, -139);
    ctx.lineTo(-10, -139);
    ctx.closePath();
    ctx.fill();
  } else if (style.kind === 'hyrcania') {
    // Moss-draped monolithic woodland shrine arch
    ctx.fillStyle = style.stoneMid;
    ctx.beginPath();
    ctx.moveTo(-48, -22);
    ctx.lineTo(-42, -142);
    ctx.quadraticCurveTo(0, -166, 42, -142);
    ctx.lineTo(48, -22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4e9150';
    ctx.beginPath();
    ctx.arc(-28, -142, 16, 0, Math.PI * 2);
    ctx.arc(24, -140, 18, 0, Math.PI * 2);
    ctx.arc(0, -152, 20, 0, Math.PI * 2);
    ctx.fill();
  } else if (style.kind === 'lut') {
    // Sunbaked horseshoe Kalut arch + turquoise mosaic band
    ctx.fillStyle = style.stoneMid;
    ctx.fillRect(-48, -145, 96, 122);
    ctx.fillStyle = style.stoneDark;
    ctx.beginPath();
    ctx.arc(0, -108, 30, Math.PI, 0);
    ctx.lineTo(30, -24);
    ctx.lineTo(-30, -24);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = style.accentGold;
    ctx.lineWidth = 3;
    ctx.strokeRect(-44, -141, 88, 114);
  } else if (style.kind === 'alborz') {
    // Crystalline glacier spire arch with icicles
    ctx.fillStyle = style.stoneMid;
    ctx.beginPath();
    ctx.moveTo(-46, -24);
    ctx.lineTo(-34, -148);
    ctx.lineTo(0, -168);
    ctx.lineTo(34, -148);
    ctx.lineTo(46, -24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dff6ff';
    for (const ix of [-26, -10, 10, 26]) {
      ctx.beginPath();
      ctx.moveTo(ix - 5, -138);
      ctx.lineTo(ix, -112);
      ctx.lineTo(ix + 5, -138);
      ctx.closePath();
      ctx.fill();
    }
  } else if (style.kind === 'damavand') {
    // Obsidian volcanic monolith with glowing magma rune fissures
    ctx.fillStyle = style.stoneDark;
    ctx.beginPath();
    ctx.moveTo(-46, -24);
    ctx.lineTo(-36, -154);
    ctx.lineTo(-10, -164);
    ctx.lineTo(14, -158);
    ctx.lineTo(40, -146);
    ctx.lineTo(48, -24);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 130, 52, 0.78)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-22, -138);
    ctx.lineTo(-14, -105);
    ctx.lineTo(-26, -68);
    ctx.moveTo(22, -132);
    ctx.lineTo(14, -95);
    ctx.stroke();
  } else if (style.kind === 'pasargadae') {
    // Cuneiform-inscribed stele + lapis lazuli frieze
    ctx.fillStyle = style.stoneLight;
    ctx.fillRect(-38, -154, 76, 130);
    ctx.fillStyle = '#25427d';
    ctx.fillRect(-38, -154, 76, 14);
    ctx.strokeStyle = 'rgba(65, 75, 108, 0.55)';
    ctx.lineWidth = 1.4;
    for (let row = 0; row < 4; row++) {
      ctx.beginPath();
      ctx.moveTo(-24, -124 + row * 11);
      ctx.lineTo(24, -124 + row * 11);
      ctx.stroke();
    }
  } else {
    // Ecbatana 7-color glazed niche with sculpted golden Simorgh wings
    ctx.fillStyle = style.stoneDark;
    ctx.fillRect(-48, -152, 96, 128);
    ctx.fillStyle = '#d9a441';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, -128);
      ctx.quadraticCurveTo(s * 34, -154, s * 54, -132);
      ctx.quadraticCurveTo(s * 30, -112, 0, -112);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Carved spout & falling radiant Life-Water stream
  ctx.fillStyle = style.accentGold;
  ctx.fillRect(-10, -96, 20, 12);
  const spoutFlow = ctx.createLinearGradient(0, -86, 0, -40);
  spoutFlow.addColorStop(0, style.waterLight);
  spoutFlow.addColorStop(0.55, style.waterMid);
  spoutFlow.addColorStop(1, style.waterDeep);
  ctx.fillStyle = spoutFlow;
  const waveW = 4.6 + Math.sin(timeSec * 8.5) * 0.9;
  ctx.beginPath();
  ctx.moveTo(-waveW, -85);
  ctx.lineTo(waveW, -85);
  ctx.lineTo(waveW * 1.45, -40);
  ctx.lineTo(-waveW * 1.45, -40);
  ctx.closePath();
  ctx.fill();

  // Foreground scalloped basin holding glowing pool
  ctx.fillStyle = style.stoneLight;
  ctx.beginPath();
  ctx.ellipse(0, -42, 54, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  const poolG = ctx.createRadialGradient(0, -42, 4, 0, -42, 48);
  poolG.addColorStop(0, style.waterLight);
  poolG.addColorStop(0.55, style.waterMid);
  poolG.addColorStop(1, style.waterDeep);
  ctx.fillStyle = poolG;
  ctx.beginPath();
  ctx.ellipse(0, -42, 46, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Concentric water ripples
  for (let r = 0; r < 2; r++) {
    const rp = (timeSec * 0.75 + r * 0.5) % 1;
    ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - rp) * 0.55})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, -42, 6 + rp * 34, 2 + rp * 6.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Front basin wall with lotus / gold rim
  const basinWallG = ctx.createLinearGradient(-52, -42, 52, -20);
  basinWallG.addColorStop(0, style.stoneDark);
  basinWallG.addColorStop(0.5, style.stoneMid);
  basinWallG.addColorStop(1, style.stoneDark);
  ctx.fillStyle = basinWallG;
  ctx.beginPath();
  ctx.moveTo(-54, -42);
  ctx.quadraticCurveTo(0, -32, 54, -42);
  ctx.lineTo(44, -22);
  ctx.quadraticCurveTo(0, -14, -44, -22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = style.accentGold;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-48, -36);
  ctx.quadraticCurveTo(0, -27, 48, -36);
  ctx.stroke();

  // Ascending luminous water droplets
  for (let d = 0; d < 12; d++) {
    const dp = (timeSec * 0.65 + d * 0.19) % 1;
    const dx = Math.sin(d * 2.7 + timeSec * 2) * 34;
    const dy = -44 - dp * (46 + drinkIntensity * 24);
    ctx.fillStyle = style.waterLight;
    ctx.globalAlpha = (1 - dp) * 0.85;
    ctx.beginPath();
    ctx.arc(dx, dy, 1.8 + (1 - dp) * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function FountainCutsceneOverlay({
  cutscene,
  levelIndex,
  weapon = 0,
  maceTier = 0,
  equippedSwordStyle = 'iron',
  weaponTier = 0,
  bowTier = 0,
  hasBow = false,
  onComplete,
}: FountainCutsceneOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const appearanceRef = useRef({
    weapon,
    maceTier,
    equippedSwordStyle,
    weaponTier,
    bowTier,
    hasBow,
  });
  appearanceRef.current = {
    weapon,
    maceTier,
    equippedSwordStyle,
    weaponTier,
    bowTier,
    hasBow,
  };

  const activeLevelIndex = levelIndex ?? cutscene?.levelIndex ?? 0;
  const cutsceneKey = cutscene ? `${activeLevelIndex}:${cutscene.fountainIdx}` : null;

  const finishOnce = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  }, []);

  useEffect(() => {
    if (!cutsceneKey) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    completedRef.current = false;
    if (progressBarRef.current) {
      progressBarRef.current.style.width = '0%';
    }

    const levelIdx = Number(cutsceneKey.split(':')[0]) || 0;
    const style = KHWAN_FOUNTAINS[levelIdx] ?? KHWAN_FOUNTAINS[0];

    const W = 720;
    const H = 380;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);

    const groundY = 304;
    const fountainX = 486;
    const startHeroX = 164;
    const kneelHeroX = 368;
    const durationMs = 3600;
    const startTime = performance.now();
    let rafId = 0;

    const renderFrame = (now: number) => {
      const elapsed = now - startTime;
      const t = clamp01(elapsed / durationMs);
      const timeSec = elapsed * 0.001;

      if (progressBarRef.current) {
        progressBarRef.current.style.width = `${Math.round(t * 100)}%`;
      }

      // 5-beat choreography: approach -> kneel -> cup & drink -> Farr surge -> stand proud
      const approachP = easeInOut(clamp01(t / 0.28));
      const kneelIn = easeInOut(clamp01((t - 0.28) / 0.14));
      const reachDown = easeInOut(clamp01((t - 0.34) / 0.12)) * (1 - easeInOut(clamp01((t - 0.48) / 0.12)));
      const cupRaise = easeInOut(clamp01((t - 0.45) / 0.14)) * (1 - easeInOut(clamp01((t - 0.72) / 0.1)));
      const kneelOut = easeInOut(clamp01((t - 0.72) / 0.14));
      const kneel = clamp01(kneelIn * (1 - kneelOut));
      const surge = easeInOut(clamp01((t - 0.64) / 0.18));

      const walkAmount = t < 0.28 ? Math.sin(Math.min(1, t / 0.28) * Math.PI) : 0;
      const heroX = startHeroX + (kneelHeroX - startHeroX) * approachP;
      const drinkIntensity = clamp01(cupRaise + surge * 0.85);

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      drawKhwanBackdrop(ctx, W, H, groundY, style, timeSec);
      drawKhwanFountain(ctx, fountainX, groundY, style, timeSec, drinkIntensity);

      const gear = appearanceRef.current;
      drawCinematicHaman(ctx, {
        x: heroX,
        y: groundY + 1,
        scale: 2.08,
        facing: 1,
        walkPhase: timeSec * 10.5,
        walkAmount,
        kneel,
        cupRaise,
        reachDown,
        surge,
        timeSec,
        waterColor: style.waterLight,
        weapon: gear.weapon,
        maceTier: gear.maceTier,
        weaponTier: gear.weaponTier,
        equippedSwordStyle: gear.equippedSwordStyle,
        bowTier: gear.bowTier,
        hasBow: gear.hasBow,
      });

      // Dynamic Khwan-specific atmospheric particles & weather effects
      if (style.kind === 'alborz') {
        // Falling blizzard snow & wind streaks for White Citadel (دژ سپید / البرز)
        for (let i = 0; i < 42; i++) {
          const sx = ((i * 73 - timeSec * (85 + (i % 4) * 24)) % (W + 40) + (W + 40)) % (W + 40) - 20;
          const sy = ((i * 49 + timeSec * (62 + (i % 3) * 22)) % (groundY + 12));
          ctx.fillStyle = 'rgba(235, 248, 255, 0.88)';
          ctx.globalAlpha = 0.42 + (i % 3) * 0.2;
          ctx.beginPath();
          ctx.arc(sx, sy, 1.3 + (i % 3) * 0.75, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (style.kind === 'lut') {
        // Windblown golden desert sand & dust streaks for Lut Desert (کویر لوت)
        for (let i = 0; i < 28; i++) {
          const sx = ((i * 97 + timeSec * (165 + (i % 4) * 30)) % (W + 80)) - 40;
          const sy = 55 + ((i * 39 + Math.sin(timeSec * 3 + i) * 14) % (groundY - 50));
          ctx.strokeStyle = 'rgba(255, 214, 138, 0.42)';
          ctx.lineWidth = 1.2 + (i % 2) * 0.7;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + 22 + (i % 3) * 12, sy + 2.5);
          ctx.stroke();
        }
      } else if (style.kind === 'damavand') {
        // Rising volcanic magma embers & glowing cinders
        for (let i = 0; i < 30; i++) {
          const mx = ((i * 83 + Math.sin(timeSec * 2 + i) * 28) % W);
          const my = groundY - (((timeSec * (44 + (i % 4) * 14) + i * 31) % (groundY - 24)));
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 168, 68, 0.85)' : 'rgba(255, 102, 42, 0.75)';
          ctx.globalAlpha = 0.45 + 0.4 * Math.sin(timeSec * 5 + i);
          ctx.beginPath();
          ctx.arc(mx, my, 1.4 + (i % 3) * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (style.kind === 'hyrcania') {
        // Drifting mist ribbons & woodland fireflies
        ctx.fillStyle = 'rgba(182, 245, 208, 0.1)';
        for (let m = 0; m < 3; m++) {
          const mx = ((timeSec * (22 + m * 8) + m * 240) % (W + 220)) - 110;
          ctx.beginPath();
          ctx.ellipse(mx, groundY - 22 - m * 26, 130, 14, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        for (let i = 0; i < 24; i++) {
          const fx = ((i * 89 + Math.sin(timeSec * 1.3 + i) * 34) % (W - 20)) + 10;
          const fy = 48 + ((i * 53 + Math.cos(timeSec * 1.8 + i) * 24) % (groundY - 58));
          ctx.fillStyle = style.moteColor;
          ctx.globalAlpha = 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(timeSec * 4 + i));
          ctx.beginPath();
          ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Sunbeams / moonbeams + floating royal sanctuary motes (Persepolis, Pasargadae, Ecbatana)
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let b = 0; b < 3; b++) {
          const bx = 130 + b * 175 + Math.sin(timeSec * 0.5 + b) * 14;
          const beamG = ctx.createLinearGradient(bx, 18, bx + 95, groundY);
          beamG.addColorStop(0, style.kind === 'pasargadae' ? 'rgba(180,214,255,0.12)' : 'rgba(255,222,135,0.12)');
          beamG.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = beamG;
          ctx.beginPath();
          ctx.moveTo(bx - 18, 16);
          ctx.lineTo(bx + 24, 16);
          ctx.lineTo(bx + 125, groundY);
          ctx.lineTo(bx + 52, groundY);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        for (let i = 0; i < 26; i++) {
          const mx = ((i * 89 + timeSec * (18 + (i % 4) * 5)) % (W + 20)) - 10;
          const my = 32 + ((i * 53 + Math.sin(timeSec * 1.4 + i) * 28) % (groundY - 40));
          ctx.fillStyle = style.moteColor;
          ctx.globalAlpha = 0.35 + 0.35 * Math.sin(timeSec * 3 + i);
          ctx.beginPath();
          ctx.arc(mx, my, i % 3 === 0 ? 2.1 : 1.35, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // Subtle golden cinematic letterbox framing bars
      ctx.fillStyle = 'rgba(7, 4, 14, 0.72)';
      ctx.fillRect(0, 0, W, 16);
      ctx.fillRect(0, H - 16, W, 16);

      ctx.restore();

      if (t >= 1) {
        finishOnce();
        return;
      }
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [cutsceneKey, finishOnce]);

  const lang = useLanguage();
  const isEn = lang === 'en';

  if (!cutscene || !cutsceneKey) return null;

  const style = KHWAN_FOUNTAINS[activeLevelIndex] ?? KHWAN_FOUNTAINS[0];
  const enMeta = KHWAN_FOUNTAINS_EN[activeLevelIndex] ?? KHWAN_FOUNTAINS_EN[0];
  const fountainTitle = isEn ? enMeta.title : style.title;
  const fountainSubtitle = isEn ? enMeta.subtitle : style.subtitle;
  const rawLevelName = LEVELS[activeLevelIndex]?.name || 'هفت‌خوان';
  const levelName = getLocalizedLevelName(activeLevelIndex, rawLevelName, lang);

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-2 backdrop-blur-sm sm:p-4"
      style={{
        paddingTop: 'max(0.5rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.5rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.5rem, env(safe-area-inset-right))',
      }}
      role="dialog"
      aria-label={fountainTitle}
    >
      <Entrance triggerKey={cutsceneKey}>
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#d9a441]/25 bg-[#18102d] px-3.5 py-2 sm:px-5 sm:py-3">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <Droplets className="h-4 w-4 shrink-0 text-[#7fe8ff] sm:h-5 sm:w-5" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="truncate text-xs font-extrabold text-[#f6d98a] sm:text-base">
                  {fountainTitle}
                </h3>
                <span className="hidden text-[11px] font-bold text-[#9ceeff] sm:inline-block">
                  · {levelName}
                </span>
              </div>
              <p className="hidden truncate text-[11px] text-[#cbb894] sm:block">
                {fountainSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={finishOnce}
            className="shrink-0 whitespace-nowrap rounded-lg border border-[#d9a441]/45 bg-[#251842] px-3 py-1.5 text-xs font-bold text-[#f6d98a] transition-colors hover:bg-[#332259]"
          >
            {isEn ? 'Continue' : 'ادامه'}
          </button>
        </div>

        <div className="flex min-h-0 flex-1 items-center justify-center p-2 sm:p-3">
          <canvas
            ref={canvasRef}
            width={720}
            height={380}
            className="aspect-[720/380] max-h-[66dvh] w-auto max-w-full rounded-xl border border-[#d9a441]/25 bg-[#090614] object-contain"
          />
        </div>

        <div className="shrink-0 space-y-1.5 border-t border-[#d9a441]/15 bg-[#150d28] px-3.5 py-2 sm:px-5 sm:py-2.5">
          <div className="flex items-center justify-between text-[11px] text-[#e7d7b4] sm:text-xs">
            <span className="flex items-center gap-1.5 font-bold text-[#7fe8ff]">
              <Sparkles className="h-3.5 w-3.5 text-[#f2c14e]" />
              <span>
                {cutscene.gainedMaxHeart
                  ? isEn
                    ? '+1 Max Heart · Full Health Restored & Divine Farr Ignited'
                    : '+۱ قلب بیشینه · بازیابی کامل جان و شعله‌ور شدن فرّ ایزدی'
                  : isEn
                    ? 'Full Health Restored & Divine Farr Ignited'
                    : 'بازیابی کامل جان و شعله‌ور شدن فرّ ایزدی'}
              </span>
            </span>
            <span className="font-bold text-[#9ef0b0]">
              {cutscene.gainedMaxHeart
                ? isEn
                  ? '+1 Heart · 100% HP'
                  : `+۱ قلب · +${formatNumber(100, lang)}٪ جان`
                : isEn
                  ? '+100% HP'
                  : `+${formatNumber(100, lang)}٪ جان`}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#241840]">
            <div
              ref={progressBarRef}
              className="h-full rounded-full bg-gradient-to-r from-[#5cd8ff] via-[#f2c14e] to-[#7cf0b0]"
              style={{ width: '0%' }}
            />
          </div>
        </div>
      </Entrance>
    </div>
  );
}
