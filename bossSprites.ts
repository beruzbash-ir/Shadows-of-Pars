/**
 * Boss sprites: the seven bosses drawn from the user's boss art (one per Khan), animated with a 2D
 * skinned mesh. Heads, arms, weapons, legs, tails, serpents, hair and cloaks move independently:
 * bones rotate about pivots (see bossRigs.ts), cloth waves, and every state (idle, walking, wind-up,
 * strike, stagger, death) has its own pose.
 * Boss types: 0 White Div, 1 Zahhak, 2 Ahriman, 3 Div Akvan, 4 Scorpion King, 5 Bahman (Alborz), 6 Pasargadae commander.
 */
import { BOSS_SPRITES } from './bossSpriteData';
import { BOSS_RIGS } from './bossRigs';
import type { BoneDef } from './bossRigs';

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

// ---------------------------------------------------------------------------------------------
// skinned mesh
// ---------------------------------------------------------------------------------------------
const COLS = 22;
const ROWS = 25;
const PAD = 70;

interface Mesh {
  w: number;
  h: number;
  vx: Float32Array;
  vy: Float32Array;
  nb: number;
  nc: number;
  wts: Float32Array; // V * nb
  wbase: Float32Array; // V
  cw: Float32Array; // V * nc cloth weights
  cells: Uint8Array; // which cells contain pixels
  parent: Int16Array;
  bones: BoneDef[];
}

const meshes: Record<number, Mesh> = {};

function falloff(vx: number, vy: number, b: [number, number, number, number]): number {
  const d = Math.sqrt(((vx - b[0]) / b[2]) ** 2 + ((vy - b[1]) / b[3]) ** 2);
  if (d <= 0.85) return 1;
  if (d >= 1.15) return 0;
  const t = (1.15 - d) / 0.3;
  return t * t * (3 - 2 * t);
}

function buildMesh(bt: number, im: HTMLImageElement): Mesh | null {
  const rig = BOSS_RIGS[bt];
  if (!rig || typeof document === 'undefined') return null;
  const w = im.naturalWidth;
  const h = im.naturalHeight;
  const nv = (COLS + 1) * (ROWS + 1);
  const nb = rig.bones.length;
  const nc = rig.cloth.length;
  const m: Mesh = {
    w,
    h,
    vx: new Float32Array(nv),
    vy: new Float32Array(nv),
    nb,
    nc,
    wts: new Float32Array(nv * nb),
    wbase: new Float32Array(nv),
    cw: new Float32Array(nv * Math.max(1, nc)),
    cells: new Uint8Array(COLS * ROWS),
    parent: new Int16Array(nb),
    bones: rig.bones,
  };
  const idx = new Map<string, number>();
  rig.bones.forEach((b, i) => idx.set(b.id, i));
  rig.bones.forEach((b, i) => (m.parent[i] = b.parent ? (idx.get(b.parent) ?? -1) : -1));
  for (let j = 0; j <= ROWS; j++) {
    for (let i = 0; i <= COLS; i++) {
      const v = j * (COLS + 1) + i;
      const x = (i / COLS) * w;
      const y = (j / ROWS) * h;
      m.vx[v] = x;
      m.vy[v] = y;
      let sum = 0;
      for (let b = 0; b < nb; b++) {
        let wb = 0;
        for (const bl of rig.bones[b].blobs) wb = Math.max(wb, falloff(x, y, bl));
        m.wts[v * nb + b] = wb;
        sum += wb;
      }
      if (sum > 1) {
        for (let b = 0; b < nb; b++) m.wts[v * nb + b] /= sum;
        m.wbase[v] = 0;
      } else m.wbase[v] = 1 - sum;
      for (let c = 0; c < nc; c++) {
        let wc = 0;
        for (const bl of rig.cloth[c].blobs) wc = Math.max(wc, falloff(x, y, bl));
        m.cw[v * nc + c] = wc;
      }
    }
  }
  // which cells hold visible pixels (skip empty ones when drawing)
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return null;
  g.drawImage(im, 0, 0);
  const data = g.getImageData(0, 0, w, h).data;
  for (let cj = 0; cj < ROWS; cj++) {
    for (let ci = 0; ci < COLS; ci++) {
      const x0 = Math.max(0, Math.floor((ci / COLS) * w) - 2);
      const x1 = Math.min(w, Math.ceil(((ci + 1) / COLS) * w) + 2);
      const y0 = Math.max(0, Math.floor((cj / ROWS) * h) - 2);
      const y1 = Math.min(h, Math.ceil(((cj + 1) / ROWS) * h) + 2);
      let found = 0;
      for (let y = y0; y < y1 && !found; y += 2) {
        for (let x = x0; x < x1; x += 2) {
          if (data[(y * w + x) * 4 + 3] > 12) {
            found = 1;
            break;
          }
        }
      }
      m.cells[cj * COLS + ci] = found;
    }
  }
  return m;
}

let meshCanvas: HTMLCanvasElement | null = null;
let tintCanvas: HTMLCanvasElement | null = null;

function ensureCanvas(c: HTMLCanvasElement | null, w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const cv = c ?? document.createElement('canvas');
  if (cv.width !== w || cv.height !== h) {
    cv.width = w;
    cv.height = h;
  }
  return cv;
}

function drawTri(
  g: CanvasRenderingContext2D,
  im: HTMLImageElement,
  s: number[],
  d: number[]
): void {
  const det = (s[2] - s[0]) * (s[5] - s[1]) - (s[4] - s[0]) * (s[3] - s[1]);
  if (Math.abs(det) < 1e-6) return;
  const a = ((d[2] - d[0]) * (s[5] - s[1]) - (d[4] - d[0]) * (s[3] - s[1])) / det;
  const c = ((d[4] - d[0]) * (s[2] - s[0]) - (d[2] - d[0]) * (s[4] - s[0])) / det;
  const b = ((d[3] - d[1]) * (s[5] - s[1]) - (d[5] - d[1]) * (s[3] - s[1])) / det;
  const dd = ((d[5] - d[1]) * (s[2] - s[0]) - (d[3] - d[1]) * (s[4] - s[0])) / det;
  const e = d[0] - a * s[0] - c * s[1];
  const f = d[1] - b * s[0] - dd * s[1];
  // expand the clip triangle a little so neighbouring triangles overlap (no hairline seams)
  const cx = (s[0] + s[2] + s[4]) / 3;
  const cy = (s[1] + s[3] + s[5]) / 3;
  const grow = (px: number, py: number): [number, number] => {
    const dx = px - cx;
    const dy = py - cy;
    const l = Math.hypot(dx, dy) || 1;
    return [px + (dx / l) * 1.1, py + (dy / l) * 1.1];
  };
  const p0 = grow(s[0], s[1]);
  const p1 = grow(s[2], s[3]);
  const p2 = grow(s[4], s[5]);
  const minX = Math.floor(Math.min(s[0], s[2], s[4]) - 2);
  const minY = Math.floor(Math.min(s[1], s[3], s[5]) - 2);
  const maxX = Math.ceil(Math.max(s[0], s[2], s[4]) + 2);
  const maxY = Math.ceil(Math.max(s[1], s[3], s[5]) + 2);
  const sx = Math.max(0, minX);
  const sy = Math.max(0, minY);
  const sw = Math.min(im.naturalWidth, maxX) - sx;
  const sh = Math.min(im.naturalHeight, maxY) - sy;
  if (sw <= 0 || sh <= 0) return;
  g.save();
  g.setTransform(a, b, c, dd, e, f);
  g.beginPath();
  g.moveTo(p0[0], p0[1]);
  g.lineTo(p1[0], p1[1]);
  g.lineTo(p2[0], p2[1]);
  g.closePath();
  g.clip();
  g.drawImage(im, sx, sy, sw, sh, sx, sy, sw, sh);
  g.restore();
}

// per-boss animation memory (state timers, movement)
interface AnimMem {
  st: number;
  m: number;
  t0: number;
  lastX: number;
  mv: number;
}
const mem = new WeakMap<object, AnimMem>();

const ease = (u: number): number => 1 - (1 - u) * (1 - u);

function boneAngle(b: BoneDef, t: number, mv: number, st: 'idle' | 'wu' | 'ac' | 'sg', m: number, uw: number, ua: number): number {
  let th = 0;
  if (b.idle) th += b.idle[0] * Math.sin(t * b.idle[1] + b.idle[2]);
  if (b.walk && mv > 0.02) th += mv * b.walk[0] * Math.sin(t * b.walk[1] + b.walk[2]);
  if (st !== 'idle' && st !== 'sg') {
    const mvDef = b.moves;
    const pose = mvDef ? (mvDef[m] ?? (m === 3 ? mvDef[2] : undefined) ?? mvDef[0]) : undefined;
    if (pose) {
      if (st === 'wu') th += pose[0] * ease(uw);
      else {
        const s = Math.min(1, ua / 0.35);
        const strike = pose[0] + (pose[1] - pose[0]) * (s * s);
        const recoil = ua > 0.6 ? 1 - 0.45 * Math.min(1, (ua - 0.6) / 0.4) : 1;
        th += strike * recoil + (pose[0] * (1 - s) > 0 ? 0 : 0);
      }
    }
  }
  if (st === 'sg' && b.stagger) th += b.stagger * (0.85 + 0.15 * Math.sin(t * 0.5));
  return th;
}

function renderMesh(bt: number, im: HTMLImageElement, o: BossDrawInput): HTMLCanvasElement | null {
  let mesh = meshes[bt];
  if (!mesh) {
    const built = buildMesh(bt, im);
    if (!built) return null;
    mesh = built;
    meshes[bt] = mesh;
  }
  const cv = ensureCanvas(meshCanvas, mesh.w + PAD * 2, mesh.h + PAD * 2);
  if (!cv) return null;
  meshCanvas = cv;
  const g = cv.getContext('2d');
  if (!g) return null;
  const rig = BOSS_RIGS[bt];
  const t = o.tick;
  // animation memory
  let am = mem.get(o.key);
  const stateId = o.sg ? 3 : o.ac ? 2 : o.wu ? 1 : 0;
  if (!am) {
    am = { st: stateId, m: o.m, t0: t, lastX: o.wx, mv: 0 };
    mem.set(o.key, am);
  }
  if (am.st !== stateId || am.m !== o.m) {
    am.st = stateId;
    am.m = o.m;
    am.t0 = t;
  }
  const moved = Math.abs(o.wx - am.lastX) > 0.12;
  am.lastX = o.wx;
  am.mv += ((moved && !o.wu && !o.ac && !o.sg ? 1 : 0) - am.mv) * 0.15;
  const el = t - am.t0;
  const uw = Math.min(1, el / 34);
  const ua = el / 18;
  const state = stateId === 3 ? 'sg' : stateId === 2 ? 'ac' : stateId === 1 ? 'wu' : 'idle';

  // bone transforms
  const nb = mesh.nb;
  const M = new Float32Array(nb * 6);
  for (let i = 0; i < nb; i++) {
    const b = mesh.bones[i];
    const th = boneAngle(b, t, am.mv, state, o.m, uw, ua);
    const c = Math.cos(th);
    const s = Math.sin(th);
    const px = b.pivot[0];
    const py = b.pivot[1];
    // rotation about the pivot: [c -s tx; s c ty]
    let m00 = c;
    let m01 = -s;
    let tx = px - c * px + s * py;
    let m10 = s;
    let m11 = c;
    let ty = py - s * px - c * py;
    const p = mesh.parent[i];
    if (p >= 0) {
      const P0 = M[p * 6];
      const P1 = M[p * 6 + 1];
      const PT = M[p * 6 + 2];
      const P2 = M[p * 6 + 3];
      const P3 = M[p * 6 + 4];
      const PU = M[p * 6 + 5];
      const n00 = P0 * m00 + P1 * m10;
      const n01 = P0 * m01 + P1 * m11;
      const ntx = P0 * tx + P1 * ty + PT;
      const n10 = P2 * m00 + P3 * m10;
      const n11 = P2 * m01 + P3 * m11;
      const nty = P2 * tx + P3 * ty + PU;
      m00 = n00;
      m01 = n01;
      tx = ntx;
      m10 = n10;
      m11 = n11;
      ty = nty;
    }
    M[i * 6] = m00;
    M[i * 6 + 1] = m01;
    M[i * 6 + 2] = tx;
    M[i * 6 + 3] = m10;
    M[i * 6 + 4] = m11;
    M[i * 6 + 5] = ty;
  }
  // deformed vertices
  const nv = mesh.vx.length;
  const dx = new Float32Array(nv);
  const dy = new Float32Array(nv);
  const active = state !== 'idle' || am.mv > 0.1;
  for (let v = 0; v < nv; v++) {
    const x = mesh.vx[v];
    const y = mesh.vy[v];
    let px = x * mesh.wbase[v];
    let py = y * mesh.wbase[v];
    for (let i = 0; i < nb; i++) {
      const w = mesh.wts[v * nb + i];
      if (w === 0) continue;
      px += w * (M[i * 6] * x + M[i * 6 + 1] * y + M[i * 6 + 2]);
      py += w * (M[i * 6 + 3] * x + M[i * 6 + 4] * y + M[i * 6 + 5]);
    }
    for (let c = 0; c < mesh.nc; c++) {
      const w = mesh.cw[v * mesh.nc + c];
      if (w === 0) continue;
      const cd = rig.cloth[c];
      const amp = cd.amp + (active ? (cd.moveAmp ?? 0) : 0);
      px += w * amp * Math.sin(t * cd.freq * 2 + y * cd.k);
      py += w * amp * 0.3 * Math.sin(t * cd.freq * 2.6 + x * cd.k);
    }
    dx[v] = px + PAD;
    dy[v] = py + PAD;
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, cv.width, cv.height);
  const W1 = COLS + 1;
  for (let cj = 0; cj < ROWS; cj++) {
    for (let ci = 0; ci < COLS; ci++) {
      if (!mesh.cells[cj * COLS + ci]) continue;
      const tl = cj * W1 + ci;
      const tr = tl + 1;
      const bl = tl + W1;
      const br = bl + 1;
      drawTri(
        g,
        im,
        [mesh.vx[tl], mesh.vy[tl], mesh.vx[tr], mesh.vy[tr], mesh.vx[bl], mesh.vy[bl]],
        [dx[tl], dy[tl], dx[tr], dy[tr], dx[bl], dy[bl]]
      );
      drawTri(
        g,
        im,
        [mesh.vx[tr], mesh.vy[tr], mesh.vx[br], mesh.vy[br], mesh.vx[bl], mesh.vy[bl]],
        [dx[tr], dy[tr], dx[br], dy[br], dx[bl], dy[bl]]
      );
    }
  }
  return cv;
}

export interface BossDrawInput {
  key: object; // the boss entity (animation memory is kept per boss)
  bt: number;
  x: number; // feet centre (screen)
  wx: number; // world x (to detect walking)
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
  const dh = spr.h * k;
  const ax = spr.ax * k;
  const t = i.tick;

  // body-level motion (the limbs move on top of this through the skinned mesh)
  let ox = 0;
  let oy = 0;
  let rot = Math.sin(t * 0.05) * 0.006;
  let sx = 1;
  let sy = 1 + Math.sin(t * 0.07) * 0.01;
  if (i.moving && !i.wu && !i.ac && !i.sg) {
    oy = -Math.abs(Math.sin(t * 0.2)) * 4;
    rot += i.f * 0.01 * Math.sin(t * 0.2);
  }
  if (i.p2) sy += Math.sin(t * 0.3) * 0.006;
  if (i.wu) {
    ox = -i.f * 8 + Math.sin(t * 1.2) * 1.2;
    rot = -i.f * 0.04;
    sy = 1.02;
    oy = i.m === 3 || i.m === 4 ? -10 : 0;
  } else if (i.ac) {
    ox = i.f * (i.m === 2 || i.m === 3 ? 22 : 10);
    rot = i.f * (i.m === 1 ? 0.07 : 0.05);
    sx = 1.02;
    sy = i.m === 4 ? 0.94 : 0.98;
  } else if (i.sg) {
    rot = -i.f * 0.08 + Math.sin(t * 0.4) * 0.01;
    ox = -i.f * 6;
    sy = 0.97;
  }
  if (i.dead) {
    const u = Math.min(1, i.deadT / 70);
    rot = -i.f * u * 0.35;
    oy += u * 26;
    ox -= i.f * u * 16;
  }

  const mesh = renderMesh(i.bt, im, i);
  const w = spr.w;
  const draw = (dx: number, alpha: number): void => {
    X.save();
    X.globalAlpha *= alpha;
    X.translate(i.x + dx, i.y + oy);
    X.rotate(rot);
    X.scale(i.f * sx, sy);
    if (mesh) {
      X.drawImage(mesh, -ax - PAD * k, -dh - PAD * k, (w + PAD * 2) * k, (spr.h + PAD * 2) * k);
      if (i.flash || i.sg) {
        tintCanvas = ensureCanvas(tintCanvas, mesh.width, mesh.height);
        const tg = tintCanvas?.getContext('2d');
        if (tintCanvas && tg) {
          tg.globalCompositeOperation = 'source-over';
          tg.clearRect(0, 0, tintCanvas.width, tintCanvas.height);
          tg.drawImage(mesh, 0, 0);
          tg.globalCompositeOperation = 'source-atop';
          tg.fillStyle = i.flash ? '#ffffff' : '#7676a8';
          tg.fillRect(0, 0, tintCanvas.width, tintCanvas.height);
          tg.globalCompositeOperation = 'source-over';
          const a = X.globalAlpha;
          X.globalAlpha = a * (i.flash ? 0.72 : 0.42);
          X.drawImage(tintCanvas, -ax - PAD * k, -dh - PAD * k, (w + PAD * 2) * k, (spr.h + PAD * 2) * k);
          X.globalAlpha = a;
        }
      }
    } else {
      X.drawImage(im, -ax, -dh, w * k, dh);
    }
    X.restore();
  };
  if (i.ac) draw(ox - i.f * 18, 0.2); // motion smear behind a lunge
  draw(ox, 1);
  return true;
}
