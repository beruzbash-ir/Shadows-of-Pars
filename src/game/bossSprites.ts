/**
 * Boss sprites: the seven bosses drawn from the user's boss art (one per Khan), animated with
 * breathing, walking bob, wind-up / lunge / slam poses, stagger tilt and hit flash.
 * Boss types: 0 White Div, 1 Zahhak, 2 Ahriman, 3 Div Akvan, 4 Scorpion King, 5 Bahman (Alborz), 6 Pasargadae commander.
 */
import { BOSS_SPRITES } from './bossSpriteData';

type BossKey = keyof typeof BOSS_SPRITES;

const imgs: Record<string, HTMLImageElement> = {};
let started = false;

// displayed height (game px) per boss; the art is scaled uniformly from this
const BOSS_HEIGHT: Record<string, number> = { '0': 232, '1': 238, '2': 236, '3': 244, '4': 222, '5': 240, '6': 236 };

function start(): void {
  if (started || typeof Image === 'undefined') return;
  started = true;
  for (const [k, v] of Object.entries(BOSS_SPRITES)) {
    const im = new Image();
    im.src = v.d;
    imgs[k] = im;
  }
}

export function bossSpritesReady(bt: number): boolean {
  start();
  const im = imgs[String(bt)];
  return !!im && im.complete && im.naturalWidth > 0;
}

let off: HTMLCanvasElement | null = null;

/** Draws the sprite filled with a colour (for the hit flash / stagger tint). */
function drawTinted(
  X: CanvasRenderingContext2D,
  im: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  color: string,
  alpha: number
): void {
  if (typeof document === 'undefined') return;
  if (!off) off = document.createElement('canvas');
  if (off.width !== im.naturalWidth || off.height !== im.naturalHeight) {
    off.width = im.naturalWidth;
    off.height = im.naturalHeight;
  }
  const g = off.getContext('2d');
  if (!g) return;
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, off.width, off.height);
  g.drawImage(im, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = color;
  g.fillRect(0, 0, off.width, off.height);
  g.globalCompositeOperation = 'source-over';
  const a = X.globalAlpha;
  X.globalAlpha = a * alpha;
  X.drawImage(off, dx, dy, dw, dh);
  X.globalAlpha = a;
}

export interface BossDrawInput {
  bt: number;
  x: number; // feet centre
  y: number; // ground
  f: number; // facing -1 | 1
  tick: number;
  wu: boolean; // wind-up
  ac: boolean; // attacking
  sg: boolean; // staggered
  m: number; // current move
  moving: boolean;
  flash: boolean;
  p2: boolean; // rage phase
  dead: boolean;
  deadT: number;
}

/** Returns false when the art is not loaded (caller keeps its own drawing). */
export function drawBossSprite(X: CanvasRenderingContext2D, i: BossDrawInput): boolean {
  if (!bossSpritesReady(i.bt)) return false;
  const key = String(i.bt) as BossKey;
  const spr = BOSS_SPRITES[key];
  const im = imgs[key];
  const H = BOSS_HEIGHT[key] ?? 236;
  const k = H / spr.h;
  const dw = spr.w * k;
  const dh = spr.h * k;
  const ax = spr.ax * k;
  const t = i.tick;

  // base motion
  let ox = 0;
  let oy = 0;
  let rot = Math.sin(t * 0.05) * 0.008;
  let sx = 1;
  let sy = 1 + Math.sin(t * 0.07) * 0.01;
  if (i.moving && !i.wu && !i.ac && !i.sg) {
    oy = -Math.abs(Math.sin(t * 0.2)) * 5;
    rot += i.f * 0.014 * Math.sin(t * 0.2);
  }
  if (i.p2) sy += Math.sin(t * 0.3) * 0.006;
  if (i.wu) {
    // gather power: lean back, rise and tremble
    ox = -i.f * 10 + Math.sin(t * 1.2) * 1.4;
    rot = -i.f * 0.06;
    sy = 1.03;
    oy = i.m === 3 || i.m === 4 ? -10 : 0;
  } else if (i.ac) {
    ox = i.f * (i.m === 2 || i.m === 3 ? 24 : 12);
    rot = i.f * (i.m === 1 ? 0.1 : 0.06);
    sx = 1.03;
    sy = i.m === 4 ? 0.93 : 0.98;
  } else if (i.sg) {
    rot = -i.f * 0.1 + Math.sin(t * 0.4) * 0.012;
    ox = -i.f * 6;
    sy = 0.97;
  }
  if (i.dead) {
    const u = Math.min(1, i.deadT / 70);
    rot = -i.f * u * 0.35;
    oy += u * 26;
    ox -= i.f * u * 16;
  }

  const draw = (dx: number, alpha: number): void => {
    X.save();
    X.globalAlpha *= alpha;
    X.translate(i.x + dx, i.y + oy);
    X.rotate(rot);
    X.scale(i.f * sx, sy);
    X.drawImage(im, -ax, -dh, dw, dh);
    if (i.flash) drawTinted(X, im, -ax, -dh, dw, dh, '#ffffff', 0.72);
    else if (i.sg) drawTinted(X, im, -ax, -dh, dw, dh, '#7676a8', 0.42);
    X.restore();
  };
  if (i.ac) draw(ox - i.f * 18, 0.22); // motion smear behind a lunge
  draw(ox, 1);
  return true;
}
