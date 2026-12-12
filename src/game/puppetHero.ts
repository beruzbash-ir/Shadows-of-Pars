/**
 * Hero sprites: the main character, his movement poses and his weapons, all cut out of the
 * character design sheet (the profile view is used for the side-scrolling path).
 *  - single poses (jump, dash, slash, shield, mace, acrobatic, hang, breathe) are drawn as sprites
 *  - idle + run are built from the profile view cut into body / arm / two legs (real run cycle)
 *  - sword, mace, shield, bow, arrow and quiver are separate sprites
 * Source art px are converted to game px with HERO_K so every pose keeps the same scale.
 */
import { HERO_BOW_ART, HERO_RIG, HERO_SPRITES, HERO_WEAPONS } from './heroSpriteData';

type SpriteName = keyof typeof HERO_SPRITES;
type WeaponName = keyof typeof HERO_WEAPONS;

export const HERO_HEIGHT = 84; // standing profile pose height in game px (was 72)
const SC = HERO_HEIGHT / 72; // size factor for things attached to the hero
export const HERO_K = HERO_HEIGHT / HERO_SPRITES.profile.h;
const AIR_LIFT = 38 * SC; // where the centre of an air pose sits above the ground

const imgs: Record<string, HTMLImageElement> = {};
let started = false;

function mk(key: string, src: string): void {
  const im = new Image();
  im.src = src;
  imgs[key] = im;
}

function start(): void {
  if (started || typeof Image === 'undefined') return;
  started = true;
  for (const [k, v] of Object.entries(HERO_SPRITES)) mk('s:' + k, v.d);
  for (const [k, v] of Object.entries(HERO_WEAPONS)) mk('w:' + k, v.d);
  mk('r:base', HERO_RIG.base);
  for (const p of HERO_RIG.pieces) mk('r:' + p.n, p.d);
  for (const [k, v] of Object.entries(HERO_BOW_ART)) mk('b:' + k, v.d);
}

export function puppetReady(): boolean {
  start();
  const keys = Object.keys(imgs);
  if (keys.length === 0) return false;
  return keys.every((k) => imgs[k].complete && imgs[k].naturalWidth > 0);
}

export interface PuppetInput {
  x: number; // feet centre (screen)
  y: number; // ground
  f: number; // facing -1 | 1
  tick: number;
  g: boolean;
  vx: number;
  vy: number;
  dash: number;
  fl: number; // flip timer (24 -> 0)
  fd: number; // flip direction
  wall: number;
  at: boolean; // attacking
  pg: number; // attack progress 0..1
  combo: number;
  par: number; // parry/block ticks
  gz: boolean; // mace equipped
  quiver: boolean; // bow unlocked -> quiver on the back
  shield: boolean; // carry the round shield on the back
  bow: boolean; // bow stance (aiming / just shot): arms are drawn separately
  hurt: boolean; // short hit-stun
  winded: boolean; // 'wounded' mood: hunched breathing pose, only while standing still
  kneel?: number; // 0..1 crouch (cinematics)
  armTh?: number; // explicit near-arm rotation (cinematics)
  noHold?: boolean; // keep the weapon on the back
  clingKind?: 'rope' | 'pipe_h' | 'pipe_v' | 'ladder' | null;
  clingAng?: number;
  clingAngVel?: number;
}

type PoseName = SpriteName | 'rig';

function pickPose(i: PuppetInput): PoseName {
  if (i.hurt) return 'breathe';
  if (i.clingKind) return 'hang';
  if (i.fl > 0) return 'acro';
  if (i.par > 0) return 'shield';
  if (i.at) {
    if (i.gz) return 'mace';
    if (i.g && i.combo !== 3) return 'rig'; // combo 1 + 2: animated swings with the held sword
    return 'slash'; // combo 3 (finisher) and air attacks
  }
  if (i.dash > 0) return 'dash';
  if (!i.g && i.wall > 0 && i.vy > 0) return 'hang';
  if (!i.g && !i.bow) return 'jump';
  if (i.winded && i.g && Math.abs(i.vx) < 0.8 && !i.bow && !i.kneel) return 'breathe';
  return 'rig'; // idle + run share the profile body
}

/** Piecewise key-frames with smooth easing between them. */
function keyframes(t: number, pts: Array<[number, number]>): number {
  if (t <= pts[0][0]) return pts[0][1];
  for (let n = 1; n < pts.length; n++) {
    if (t <= pts[n][0]) {
      const [t0, v0] = pts[n - 1];
      const [t1, v1] = pts[n];
      const u = (t - t0) / (t1 - t0);
      const e = u * u * (3 - 2 * u);
      return v0 + (v1 - v0) * e;
    }
  }
  return pts[pts.length - 1][1];
}
// sword-arm rotation (rad, 0 = hanging down, negative = forward/up) for the first two sword combo hits
const SWING1: Array<[number, number]> = [[0, -0.1], [0.2, -3.3], [0.34, -3.5], [0.58, -0.45], [0.78, -0.3], [1, -0.1]]; // overhead chop
const SWING2: Array<[number, number]> = [[0, -0.1], [0.22, 1.15], [0.34, 1.25], [0.6, -2.3], [0.78, -1.8], [1, -0.1]]; // rising slash

/** Where the back sits inside each pose sprite (art px), used to hang weapon + quiver. */
const BACK: Partial<Record<PoseName, [number, number]>> = {
  rig: [80, 102],
  profile: [80, 102],
  jump: [128, 96],
  dash: [142, 56],
  hang: [48, 92],
};

function drawBackGear(
  X: CanvasRenderingContext2D,
  i: PuppetInput,
  ax: number,
  ay: number,
  back: [number, number],
  weaponOnBack: boolean
): void {
  const K = HERO_K;
  X.save();
  X.translate((back[0] - ax) * K, (back[1] - ay) * K);
  if (i.shield) {
    const w = HERO_WEAPONS.shield;
    const k = (11.2 * 2 * SC) / w.h;
    X.save();
    X.translate(-5 * SC, 4 * SC);
    X.rotate(-0.18);
    X.scale(0.62, 1);
    X.drawImage(imgs['w:shield'], -w.cx * k, -w.cy * k, w.w * k, w.h * k);
    X.restore();
  }
  if (i.quiver) {
    const q = HERO_BOW_ART.quiver;
    const im = imgs['b:quiver'];
    const k = (26 * SC) / q.h;
    X.save();
    X.translate(-1 * SC, 1 * SC);
    X.rotate(0.38);
    X.drawImage(im, -q.w * k * 0.5, -q.h * k * 0.62, q.w * k, q.h * k);
    X.restore();
  }
  if (weaponOnBack) {
    const name: WeaponName = i.gz ? 'mace' : 'sword';
    const w = HERO_WEAPONS[name];
    const k = ((i.gz ? 40 : 36) * SC) / w.len;
    X.save();
    X.translate(-3 * SC, 0);
    X.rotate(-2.15 - w.ang); // hilt up and backwards, over the shoulder
    X.drawImage(imgs['w:' + name], -w.cx * k, -w.cy * k, w.w * k, w.h * k);
    X.restore();
  }
  X.restore();
}

const SHO: [number, number] = [82, 92]; // near shoulder in the profile art
const HAND: [number, number] = [109, 196]; // near hand in the profile art
export const HERO_SHOULDER = { dx: (SHO[0] - HERO_SPRITES.profile.ax) * HERO_K, dy: (SHO[1] - HERO_SPRITES.profile.ay) * HERO_K };

/** Sword (or mace) gripped in the near hand; drawn inside the arm transform, art px. */
function drawHeld(X: CanvasRenderingContext2D, gz: boolean): void {
  const name: WeaponName = gz ? 'mace' : 'sword';
  const w = HERO_WEAPONS[name];
  const k = ((gz ? 38 : 35) * SC) / HERO_K / w.len;
  const hi = w.lo + w.len;
  const t = gz ? w.lo + 0.2 * w.len : hi - 0.16 * w.len; // grip position along the weapon axis
  const gx = w.cx + Math.cos(w.ang) * t;
  const gy = w.cy + Math.sin(w.ang) * t;
  const endDir = gz ? w.ang : w.ang + Math.PI; // direction from the grip to the blade tip / mace head
  const want = gz ? -1.0 : 0.62;
  X.save();
  X.translate(HAND[0], HAND[1]);
  X.rotate(want - endDir);
  X.drawImage(imgs['w:' + name], -gx * k, -gy * k, w.w * k, w.h * k);
  X.restore();
}

const A_HAND = Math.atan2(HAND[1] - SHO[1], HAND[0] - SHO[0]);
const HIP_PT: [number, number] = [115, 205];

interface RigState {
  amp: number;
  s: number;
  c: number;
  bob: number;
  drop: number;
  lean: number;
  lunge: number;
  armTh: number;
  fwd1: number;
  fwd2: number;
  lift1: number;
  lift2: number;
}

function rigState(i: PuppetInput): RigState {
  const swing = i.at && !i.gz && i.g ? i.combo : 0;
  const sp = Math.abs(i.vx);
  const kneel = i.kneel ?? 0;
  const amp = swing || kneel > 0.05 ? 0 : sp > 0.8 ? Math.min(1, 0.45 + sp / 6.5) : 0;
  const ph = i.tick * 0.4;
  const s = Math.sin(ph);
  const c = Math.cos(ph);
  const breathe = Math.sin(i.tick * 0.06);
  const bob = amp > 0 ? -Math.abs(s) * 7 * amp : breathe * 0.9;
  let lean = amp * (0.12 + 0.03 * Math.sin(ph * 2)) + 0.32 * kneel;
  let drop = 95 * kneel;
  let lunge = 0;
  let fwd1 = -s * 0.8 * amp + Math.max(0, c) * 0.45 * amp;
  let fwd2 = s * 0.8 * amp + Math.max(0, -c) * 0.45 * amp;
  const lift1 = -Math.max(0, c) * 15 * amp;
  const lift2 = -Math.max(0, -c) * 15 * amp;
  let armTh = s * 0.85 * amp - 0.12 * (amp > 0 ? 1 : 0) + breathe * 0.015;
  if (swing) {
    const pg = Math.min(1, Math.max(0, i.pg));
    const k = Math.sin(Math.min(1, pg * 1.25) * Math.PI);
    armTh = keyframes(pg, swing === 2 ? SWING2 : SWING1);
    lunge = (swing === 2 ? 46 : 34) * k;
    lean += (swing === 2 ? 0.1 : 0.2) * k;
    drop += swing === 2 ? 30 * k : 0;
    fwd1 = -0.5;
    fwd2 = 0.42;
  }
  if (kneel > 0.05) {
    const crouchWalk = sp > 0.4 ? Math.sin(i.tick * 0.28) * Math.min(1, sp / 2.6) : 0;
    fwd1 = -0.55 * kneel + crouchWalk * 0.34;
    fwd2 = 0.6 * kneel - crouchWalk * 0.34;
  }
  if (i.armTh !== undefined) armTh = i.armTh;
  return { amp, s, c, bob, drop, lean, lunge, armTh, fwd1, fwd2, lift1, lift2 };
}

/** idle + run + sword swings: the profile pose cut into body / near arm / two legs. */
function drawRig(X: CanvasRenderingContext2D, i: PuppetInput, ax: number, ay: number): void {
  const piece = (n: string) => HERO_RIG.pieces.find((p) => p.n === n)!;
  const st = rigState(i);
  const KN1: [number, number] = [106, 252];
  const KN2: [number, number] = [142, 254];
  const rot = (px: number, py: number, th: number, dx = 0, dy = 0) => {
    X.translate(px + dx, py + dy);
    X.rotate(th);
    X.translate(-px, -py);
  };
  const leg = (name: 'leg1' | 'leg2', kn: [number, number], th: number, lift: number) => {
    const p = piece(name);
    X.save();
    rot(kn[0], kn[1], th, 0, st.bob + lift);
    X.drawImage(imgs['r:' + name], p.x, p.y, p.w, p.h);
    X.restore();
  };
  X.save();
  X.scale(HERO_K, HERO_K);
  X.translate(-ax + st.lunge, -ay);
  leg('leg2', KN2, st.fwd2, st.lift2);
  X.save();
  rot(HIP_PT[0], HIP_PT[1], st.lean, 0, st.bob + st.drop);
  X.drawImage(imgs['r:base'], 0, 0, HERO_RIG.W, HERO_RIG.H);
  X.restore();
  leg('leg1', KN1, st.fwd1, st.lift1);
  if (!i.bow) {
    const a = piece('arm');
    X.save();
    rot(HIP_PT[0], HIP_PT[1], st.lean, 0, st.bob + st.drop); // the arm follows the leaned body...
    rot(SHO[0], SHO[1], st.armTh); // ...and swings about the shoulder
    X.drawImage(imgs['r:arm'], a.x, a.y, a.w, a.h);
    if (!i.noHold) drawHeld(X, i.gz);
    X.restore();
  }
  X.restore();
}

/** Draws the hero for the current state (sprite from the design sheet). */
export function drawPuppetBody(X: CanvasRenderingContext2D, i: PuppetInput): void {
  if (!puppetReady()) return;
  const pose = pickPose(i);
  const sprName: SpriteName = pose === 'rig' ? 'profile' : pose;
  const spr = HERO_SPRITES[sprName];
  const K = HERO_K;
  let ox = 0;
  let oy = 0;
  let rot = 0;
  let sx = 1;
  let sy = 1;
  let pivotHands = false;
  let handY = i.y - 52;

  if (pose === 'hang' && i.clingKind) {
    if (i.clingKind === 'pipe_h') {
      pivotHands = true;
      handY = i.y - 52;
      const moving = Math.abs(i.vx) > 0.25;
      rot = moving ? -i.f * (0.05 + Math.sin(i.tick * 0.28) * 0.14) : Math.sin(i.tick * 0.055) * 0.03;
      oy = 23 + (moving ? Math.abs(Math.cos(i.tick * 0.28)) * 1.6 : 0);
    } else if (i.clingKind === 'rope') {
      pivotHands = true;
      handY = i.y - 52;
      rot = -(i.clingAng ?? 0) * 0.94 + (i.clingAngVel ?? 0) * 1.8;
      ox = -3.2;
      oy = 23;
    } else {
      // Ladder or vertical climbing pole
      const isClimbing = Math.abs(i.vy) > 0.2;
      const climbPhase = i.tick * 0.42;
      oy = 13 + (isClimbing ? Math.sin(climbPhase) * 2.4 : Math.sin(i.tick * 0.06) * 0.6);
      rot = isClimbing ? i.f * Math.sin(climbPhase) * 0.065 : 0;
      sx = isClimbing ? 1 + Math.cos(climbPhase) * 0.03 : 1;
      ox = i.clingKind === 'pipe_v' ? -i.f * 3.5 : 0;
    }
  } else {
    switch (pose) {
      case 'dash':
        sx = 1.04;
        ox = i.f * 3;
        break;
      case 'slash':
      case 'mace': {
        const tilt = i.combo === 2 ? 0.12 : i.combo >= 3 ? -0.2 : -0.08;
        ox = i.f * 9 * SC * Math.sin(Math.min(1, i.pg) * Math.PI);
        rot = i.f * tilt * (1 - i.pg);
        break;
      }
      case 'jump':
        rot = -i.f * Math.max(-0.22, Math.min(0.22, i.vy * 0.018));
        break;
      case 'acro':
        rot = i.f * (0.5 - i.fl / 24) * 0.9;
        break;
      default:
        break;
    }
  }

  X.save();
  if (pivotHands) {
    X.translate(i.x, handY);
    X.rotate(rot);
    X.scale(i.f * sx, sy);
    X.translate(ox, oy);
  } else {
    const cy = spr.air ? i.y - AIR_LIFT : i.y;
    X.translate(i.x + ox, cy + oy);
    X.rotate(rot);
    X.scale(i.f * sx, sy);
  }
  const back = BACK[pose];
  const carrying = !i.at && i.par <= 0 && back !== undefined;
  const held = pose === 'rig' && !i.bow && !i.noHold;
  if (carrying && back) {
    // the carried gear sinks and leans with the body (crouching in cinematics)
    const st = pose === 'rig' ? rigState(i) : null;
    X.save();
    if (st) {
      X.translate(0, (st.bob + st.drop) * K);
      X.translate((back[0] - spr.ax) * K, (back[1] - spr.ay) * K);
      X.rotate(st.lean * 0.9);
      X.translate(-(back[0] - spr.ax) * K, -(back[1] - spr.ay) * K);
    }
    drawBackGear(X, i, spr.ax, spr.ay, back, !held);
    X.restore();
  }
  if (pose === 'rig') {
    drawRig(X, i, spr.ax, spr.ay);
  } else {
    X.drawImage(imgs['s:' + sprName], -spr.ax * K, -spr.ay * K, spr.w * K, spr.h * K);
  }
  X.restore();
}

/** Kept for API compatibility: the sword arm is part of the pose sprites now. */
export function drawPuppetSwordArm(_X: CanvasRenderingContext2D, _hx: number, _hy: number): void {
  /* no-op */
}

/** The Achaemenid round shield (Faravahar emblem) from the design sheet, used on the hero's back. */
export function drawHeroShieldSprite(X: CanvasRenderingContext2D, cx: number, cy: number, f: number, radius: number): void {
  if (!puppetReady()) return;
  const w = HERO_WEAPONS.shield;
  const k = (radius * 2 * SC) / w.h;
  X.save();
  X.translate(cx, cy);
  X.rotate(-f * 0.18);
  X.scale(0.62, 1);
  X.drawImage(imgs['w:shield'], -w.cx * k, -w.cy * k, w.w * k, w.h * k);
  X.restore();
}

// ---- bow (designed in the same style as the sword and shield, a little larger so it reads well) ----
const BOW_H = 50 * SC; // game px, tip to tip
const BOW_GRIP_X = 20 * SC;
const BOW_K = BOW_H / HERO_BOW_ART.bow.h;
export const HERO_BOW_GEOM = {
  gripX: BOW_GRIP_X,
  tipX: BOW_GRIP_X + (HERO_BOW_ART.bow.tx - HERO_BOW_ART.bow.gx) * BOW_K,
  tipY: (HERO_BOW_ART.bow.ty - HERO_BOW_ART.bow.gy) * BOW_K,
};

/** Draws the bow in the (already aimed) local frame. Grip sits at (gripX, 0). */
export function drawHeroBow(X: CanvasRenderingContext2D): void {
  if (!puppetReady()) return;
  const b = HERO_BOW_ART.bow;
  X.drawImage(imgs['b:bow'], HERO_BOW_GEOM.gripX - b.gx * BOW_K, -b.gy * BOW_K, b.w * BOW_K, b.h * BOW_K);
}

/** Draws the nocked arrow with its tail at nockX. Returns the x of the arrow head. */
export function drawHeroArrow(X: CanvasRenderingContext2D, nockX: number): number {
  if (!puppetReady()) return nockX;
  const a = HERO_BOW_ART.arrow;
  const len = 34 * SC;
  const k = len / a.w;
  X.drawImage(imgs['b:arrow'], nockX - 2, (-a.h * k) / 2, len, a.h * k);
  return nockX - 2 + len;
}

/**
 * Cinematic version (fountain / water-of-life scene): the hero walks in with the run rig, then crouches,
 * reaches down to the water and raises his hand to his mouth to drink. Feet at (0,0) in the caller's units.
 * Returns the hand position (for the water glow) or null when the art is not loaded yet.
 */
export function drawHeroCinematic(
  ctx: CanvasRenderingContext2D,
  o: {
    f: number;
    walkPhase: number;
    walkAmount: number;
    kneel: number;
    reachDown: number;
    cupRaise: number;
    gz: boolean;
    quiver: boolean;
  }
): { hx: number; hy: number } | null {
  if (!puppetReady()) return null;
  const k = Math.min(1, Math.max(0, o.kneel * 1.5));
  const kneel = k * k * (3 - 2 * k);
  const reach = Math.min(1, Math.max(0, o.reachDown));
  const cup = Math.min(1, Math.max(0, o.cupRaise));
  const thWater = 0.55 - A_HAND; // hand towards the water, down and forward
  const thMouth = -0.66 - A_HAND; // hand to the mouth
  const armTh = kneel > 0.05 ? (thWater * reach) * (1 - cup) + thMouth * cup : undefined;
  const inp: PuppetInput = {
    x: 0,
    y: 0,
    f: o.f,
    tick: o.walkPhase / 0.4,
    g: true,
    vx: o.walkAmount * 5,
    vy: 0,
    dash: 0,
    fl: 0,
    fd: 1,
    wall: 0,
    at: false,
    pg: 0,
    combo: 1,
    par: 0,
    gz: o.gz,
    quiver: o.quiver,
    shield: true,
    bow: false,
    hurt: false,
    winded: false,
    kneel,
    armTh,
    noHold: kneel > 0.05,
  };
  drawPuppetBody(ctx, inp);
  // where the hand is (same chain as the rig: lean about the hip, then arm swing about the shoulder)
  const st = rigState(inp);
  const spr = HERO_SPRITES.profile;
  const th = st.armTh;
  const ux = HAND[0] - SHO[0];
  const uy = HAND[1] - SHO[1];
  const ax1 = Math.cos(th) * ux - Math.sin(th) * uy + SHO[0] - HIP_PT[0];
  const ay1 = Math.sin(th) * ux + Math.cos(th) * uy + SHO[1] - HIP_PT[1];
  const qx = Math.cos(st.lean) * ax1 - Math.sin(st.lean) * ay1 + HIP_PT[0];
  const qy = Math.sin(st.lean) * ax1 + Math.cos(st.lean) * ay1 + HIP_PT[1] + st.bob + st.drop;
  return { hx: o.f * ((qx + st.lunge - spr.ax) * HERO_K), hy: (qy - spr.ay) * HERO_K };
}

/** Where the bow is held / aimed from: the near shoulder of the sprite hero (world coords). */
export function heroBowOrigin(px: number, py: number, f: number, kneel = 0): { x: number; y: number } {
  const k = Math.max(0, Math.min(1, kneel));
  return {
    x: px + 12 + f * (HERO_SHOULDER.dx + k * 6.5),
    y: py + HERO_SHOULDER.dy + k * 90 * HERO_K,
  };
}

export const HERO_BOW_PULL = 9; // how far the string is drawn back (game px)
/** Distance from the bow origin to the tip of the nocked arrow while the string is fully drawn. */
export const HERO_ARROW_TIP_DIST = HERO_BOW_GEOM.tipX - HERO_BOW_PULL - 2 + 34 * SC;

/** Both arms of the hero drawn in the aimed local frame (origin = shoulder, +x = aim direction). */
export function drawHeroBowArms(X: CanvasRenderingContext2D, gripX: number, nockX: number, aimAng: number): void {
  if (!puppetReady()) return;
  const flipY = Math.cos(aimAng) < 0 ? -1 : 1;
  const A0 = Math.atan2(HAND[1] - SHO[1], HAND[0] - SHO[0]);
  const L = Math.hypot(HAND[0] - SHO[0], HAND[1] - SHO[1]);
  const reach = (name: 'arm' | 'armDark', tx: number, ty: number): void => {
    const p = HERO_RIG.pieces.find((q) => q.n === name);
    if (!p) return;
    const d = Math.hypot(tx, ty) || 1;
    const k = Math.max(0.4, Math.min(1.7, d / (L * HERO_K)));
    X.save();
    X.scale(1, flipY);
    X.rotate(Math.atan2(ty, tx));
    X.scale(k, 1);
    X.rotate(-A0);
    X.scale(HERO_K, HERO_K);
    X.translate(-SHO[0], -SHO[1]);
    X.drawImage(imgs['r:' + name], p.x, p.y, p.w, p.h);
    X.restore();
  };
  reach('armDark', nockX - 1, 2.2); // drawing hand pinching the string
  reach('arm', gripX - 1.5, 0); // bow hand on the grip
}

/** A flying arrow: tip at (x, y), flying along `ang`. */
export function drawHeroArrowProjectile(X: CanvasRenderingContext2D, x: number, y: number, ang: number): void {
  if (!puppetReady()) return;
  const a = HERO_BOW_ART.arrow;
  const len = 34 * SC;
  const k = len / a.w;
  X.save();
  X.translate(x, y);
  X.rotate(ang);
  X.drawImage(imgs['b:arrow'], -len, (-a.h * k) / 2, len, a.h * k);
  X.restore();
}
