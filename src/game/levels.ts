import { getAncientRelicForLevel } from './ancientRelics';
import { NPC_PLACEMENTS, SIDE_QUESTS } from './characters';
import { ensureWalkablePad, sanitizeLevelLayout } from './levelLayout';
import { STONES_OF_LORE } from './story';
import type {
  AbilityKey,
  BreakableWallDef,
  CrumblingPlatformDef,
  EnemyType,
  FlameWheelTrap,
  GroundBladeTrap,
  LadderDef,
  LevelDef,
  LightningHazard,
  PendulumDef,
  PendulumKind,
  PipeDef,
  QuiverDef,
  RopeDef,
  SecretZoneDef,
  TorchLightDef,
  WallDartLauncher,
  WallFlameTrap,
} from './types';
import { ANCIENT_SHARDS } from './weapons';

export const W = 960;
export const H = 540;
export const GY = 460;

/**
 * Evaluates realistic gravity-weighted pendulum swing pose at `tick`.
 * Hangs slightly at apexes and accelerates rapidly through the bottom arc.
 */
export function evalPendulumPose(
  p: PendulumDef,
  tick: number
): { ang: number; vel: number; ax: number; ay: number; tx: number; ty: number; len: number } {
  const phase = tick * p[3] + p[4];
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  const shaped = s + 0.14 * s * s * s;
  const ang = shaped * 1.06;
  const vel = Math.abs(c * (1 + 0.42 * s * s) * 1.06 * p[3]);
  const ax = p[0];
  const ay = p[1];
  const len = p[2];
  return {
    ang,
    vel,
    ax,
    ay,
    tx: ax + Math.sin(ang) * len,
    ty: ay + Math.cos(ang) * len,
    len,
  };
}

/**
 * Returns the topmost walkable terrain surface Y (ground terraces, sunken
 * courtyards, carved stairs, and solid tower roofs) at world X.
 * Falls back to GY over chasms/pits.
 */
export function getGroundYAt(solids: number[][], x: number): number {
  let topY = Infinity;
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    if (s.length !== 4) continue;
    const sw = s[2];
    const sh = s[3];
    if (sh < 36 || (sh > 180 && sw <= 64) || s[1] + sh < 340) continue;
    if (x >= s[0] && x <= s[0] + sw) {
      if (s[1] < topY) topY = s[1];
    }
  }
  return topY < Infinity ? topY : GY;
}

/**
 * Returns the nearest walkable solid top surface Y around `refY` at world X.
 * Used for enemies patrolling multi-story upper decks/bridges with open corridors underneath.
 */
export function getWalkableSurfaceNear(solids: number[][], x: number, refY: number): number | null {
  let bestY: number | null = null;
  let bestDist = Infinity;
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    if (s.length !== 4) continue;
    const sx = s[0];
    const sy = s[1];
    const sw = s[2];
    const sh = s[3];
    if (sy < 0 && sy + sh < refY - 52) continue;
    if (x >= sx && x <= sx + sw) {
      const dist = Math.abs(sy - refY);
      if (dist <= 38 && dist < bestDist) {
        bestDist = dist;
        bestY = sy;
      }
    }
  }
  return bestY;
}

export function hasWalkableGroundAt(solids: number[][], x: number): boolean {
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    if (s.length !== 4) continue;
    const sw = s[2];
    const sh = s[3];
    if (sh < 36 || (sh > 180 && sw <= 64) || s[1] + sh < 340) continue;
    if (x >= s[0] && x <= s[0] + sw) return true;
  }
  return false;
}

function findFlatHazardX(
  solids: number[][],
  rangeStart: number,
  rangeEnd: number,
  width: number,
  preferredX: number,
  avoidPoints: Array<{ x: number; pad: number }>
): number | null {
  const minX = Math.ceil(rangeStart + 18);
  const maxX = Math.floor(rangeEnd - width - 18);
  if (maxX <= minX) return null;

  const isValid = (cand: number): boolean => {
    const mid = cand + width * 0.5;
    if (
      !hasWalkableGroundAt(solids, cand - 10) ||
      !hasWalkableGroundAt(solids, mid) ||
      !hasWalkableGroundAt(solids, cand + width + 10)
    ) {
      return false;
    }
    const yL = getGroundYAt(solids, cand - 10);
    const yM = getGroundYAt(solids, mid);
    const yR = getGroundYAt(solids, cand + width + 10);
    if (yL !== yM || yM !== yR) return false;
    for (const av of avoidPoints) {
      if (cand + width > av.x - av.pad && cand < av.x + av.pad) return false;
    }
    return true;
  };

  const clampedPref = Math.max(minX, Math.min(maxX, Math.round(preferredX)));
  if (isValid(clampedPref)) return clampedPref;
  for (let delta = 12; delta <= rangeEnd - rangeStart; delta += 12) {
    if (clampedPref + delta <= maxX && isValid(clampedPref + delta)) return clampedPref + delta;
    if (clampedPref - delta >= minX && isValid(clampedPref - delta)) return clampedPref - delta;
  }
  return null;
}

/**
 * Builds contiguous walkable stone stair blocks transitioning smoothly from
 * `fromY` to `toY` (step rise kept <= 22px so hero auto-steps smoothly).
 */
function buildStaircase(
  startX: number,
  fromY: number,
  toY: number,
  steps: number,
  stepW = 40,
  baseBottom = GY + 95
): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < steps; i++) {
    const t = (i + 1) / (steps + 1);
    const sy = Math.round(fromY + (toY - fromY) * t);
    const sh = Math.max(40, baseBottom - sy);
    out.push([startX + i * stepW, sy, stepW, sh]);
  }
  return out;
}

type BiomeMotif =
  | 'rope_pipe_chasm'
  | 'wall_chimney'
  | 'dj_dash_abyss'
  | 'sunken_crypt'
  | 'citadel_tower'
  | 'ladder_skybridge';

interface BiomeGenOptions {
  levelIndex: number;
  th: number;
  len: number;
  seed: number;
  types: EnemyType[];
  motifs: BiomeMotif[];
  ab?: Array<[number, number, AbilityKey]>;
  boss?: number;
  name: string;
  sub: string;
  steleGroundXs: number[];
  shardAnchors: Array<{ x: number; y: number }>;
  relicAnchorX?: number;
}

function buildKhanBiomeLevel(o: BiomeGenOptions): LevelDef {
  let s = o.seed;
  const r = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };

  const S: number[][] = [];
  const sp: number[][] = [];
  const cps: number[] = [0];
  const en: Array<[EnemyType, number, number, number, number?, number?]> = [];
  const pe: PendulumDef[] = [];
  const fj: number[][] = [];
  const fw: WallFlameTrap[] = [];
  const fr: FlameWheelTrap[] = [];
  const gb: GroundBladeTrap[] = [];
  const cr: CrumblingPlatformDef[] = [];
  const wd: WallDartLauncher[] = [];
  const bw: BreakableWallDef[] = [];
  const cc: NonNullable<LevelDef['cc']> = [];
  const ropes: RopeDef[] = [];
  const pipes: PipeDef[] = [];
  const ladders: LadderDef[] = [];
  const quivers: QuiverDef[] = [];
  const ch: Array<[number, 'a' | 'b' | 'h', number?]> = [];
  const dr: number[][] = [];
  const combatGates: NonNullable<LevelDef['combatGates']> = [];
  const secrets: SecretZoneDef[] = [];
  const orbs: Array<{ id: string; x: number; y: number; value?: number }> = [];
  const torches: TorchLightDef[] = [];
  const lightning: LightningHazard[] = [];

  const isBwClear = (candX: number) =>
    o.steleGroundXs.every((sx) => Math.abs(sx - candX) > 135) &&
    (typeof o.relicAnchorX !== 'number' || Math.abs(o.relicAnchorX - candX) > 135) &&
    bw.every((existing) => Math.abs(existing.x - candX) > 360);

  const targetRelic = getAncientRelicForLevel(o.levelIndex);
  const pendPool: PendulumKind[] =
    o.th === 2 ? ['log', 'boulder', 'mace'] : o.th === 3 || o.th === 4 ? ['boulder', 'mace', 'log'] : ['mace', 'boulder', 'log'];

  const pickType = (offset: number) => o.types[(Math.floor(r() * o.types.length) + offset) % o.types.length];
  const groundEnemyType = (offset: number): EnemyType => {
    const t = pickType(offset);
    return t === 'w' ? o.types.find((cand) => cand !== 'w') || 's' : t;
  };

  // =========================================================================
  // SECTION 0 (0 .. 1520): Distinct Opening Biome Courtyard per Khan
  // =========================================================================
  const w0 = 1520;
  if (o.th === 2) {
    // HYRCANIA (Khan 2): Mossy Forest Canopy & Cedar Ladder Ascent (gordafarid@210, mace@320, stele-1-high@642,134, stele-1-1@1122,310)
    S.push([0, GY, 480, 95]);
    S.push([480, 396, 120, 159]);
    S.push([540, 294, 215, 22]);
    S.push([565, 134, 155, 22]); // Crown canopy holding stele-1-high (642, 134)
    ladders.push({ x: 522, y: 294, h: 102 });
    ladders.push({ x: 735, y: 134, h: 160 });
    ropes.push({ x: 805, y: 88, len: 158, swingAmp: 0.34, speed: 0.042, phase: 0.3 });
    pipes.push({ kind: 'h', x: 878, y: 244, len: 135 });
    S.push([1035, 310, 175, 245]); // Elevated Shrine Terrace (stele-1-1 at 1122, 310!)
    S.push([1035, -30, 44, 210]);
    if (isBwClear(1041)) {
      bw.push({ id: `bw-${o.seed}-gate0`, x: 1041, y: 180, w: 32, h: 130, hp: 2, kind: 'stone_door' });
    }
    ladders.push({ x: 1226, y: 310, h: 98 });
    S.push([1210, 408, w0 - 1210, 148]);
    quivers.push({ id: `qv-${o.seed}-0`, x: 1082, y: 310, arrows: 6 });
    ch.push([1260, 'b', 408]);
    en.push([groundEnemyType(0), 605, 550, 685, undefined, 294]);
    en.push(['g', 1320, 1255, 1435, undefined, 408]);
    en.push(['w', 895, 740, 1020]);
    combatGates.push({
      id: `cg-${o.seed}-0`,
      x: 1444,
      y: 408,
      arenaMinX: 1245,
      arenaMaxX: 1440,
      title: 'دروازهٔ بیشهٔ هیرکانی',
    });
    torches.push({ x: 430, y: 390, radius: 195 });
    torches.push({ x: 1120, y: 262, radius: 205 });
  } else if (o.th === 3) {
    // LUT DESERT (Khan 3): Sunken Kalut Gorge & Sandstone Obelisk (mobed@260, stele-2-high@642,134)
    S.push([0, GY - 14, 410, 109]); // Wind-carved ledge (y=446)
    S.push(...buildStaircase(410, 446, 512, 3, 38)); // Descend into dry desert sinkhole
    S.push([524, 512, 340, 88]);
    S.push([540, 388, 128, 20]);
    S.push([705, 296, 130, 22]);
    S.push([565, 134, 155, 22]); // Sun-arch spire holding stele-2-high (642, 134)
    pipes.push({ kind: 'v', x: 682, y: 128, len: 162 });
    ladders.push({ x: 682, y: 388, h: 124 });
    S.push([864, 344, 72, 212]); // Kalut sandstone wall blocking low skip
    pipes.push({ kind: 'h', x: 760, y: 222, len: 128 });
    S.push([936, 442, 225, 114]);
    S.push([1161, 386, w0 - 1161, 170]);
    if (isBwClear(972)) {
      bw.push({ id: `bw-${o.seed}-gate0`, x: 972, y: 320, w: 34, h: 122, hp: 2, kind: 'stone_door' });
    }
    quivers.push({ id: `qv-${o.seed}-0`, x: 745, y: 296, arrows: 6 });
    ch.push([1055, 'b', 442]);
    en.push(['c', 680, 560, 845, undefined, 512]);
    en.push(['s', 1295, 1190, 1460, undefined, 386]);
    en.push(['x', 1425, 1190, 1460, undefined, 386]);
    pe.push([900, 12, 138, 0.045, 0.7, 'boulder']);
    fr.push({ x: 820, y: 446, r: 44, spd: 0.036, arms: 3 });
    combatGates.push({
      id: `cg-${o.seed}-0`,
      x: 1468,
      y: 386,
      arenaMinX: 1185,
      arenaMaxX: 1464,
      title: 'دروازهٔ کلوتِ نخست',
    });
    torches.push({ x: 350, y: 392, radius: 195 });
    torches.push({ x: 1090, y: 395, radius: 200 });
  } else if (o.th === 4) {
    // DAMAVAND (Khan 5): Volcanic Magma Chasm & Iron Foundry Ladder Keep (qaren@260, stele-4-high@642,134)
    S.push([0, GY, 440, 95]);
    // Open magma fissure between 440..720 crossed via swinging chain rope + lower obsidian islet!
    S.push([505, 420, 125, 135]);
    ropes.push({ x: 472, y: 126, len: 164, swingAmp: 0.36, speed: 0.044, phase: 0.4 });
    S.push([565, 134, 155, 24]); // Volcanic forge balcony (stele-4-high)
    S.push([600, 294, 270, 26]);
    ladders.push({ x: 735, y: 134, h: 160 });
    ladders.push({ x: 584, y: 294, h: 126 });
    S.push([870, 212, 66, 344]); // Basalt bulkhead
    pipes.push({ kind: 'v', x: 854, y: 204, len: 86 });
    S.push([936, 326, 220, 230]);
    S.push([1156, 396, w0 - 1156, 160]);
    if (isBwClear(976)) {
      bw.push({ id: `bw-${o.seed}-gate0`, x: 976, y: 186, w: 34, h: 140, hp: 3, kind: 'heavy' });
    }
    fw.push({ x: 868, y: 266, dir: -1, period: 160, offset: 30, range: 130 });
    quivers.push({ id: `qv-${o.seed}-0`, x: 765, y: 294, arrows: 7 });
    ch.push([1080, 'b', 326]);
    en.push(['k', 1275, 1180, 1435, undefined, 396]);
    en.push(['m', 1390, 1180, 1435, undefined, 396]);
    lightning.push({ x: 995, topY: -120, groundY: 326, period: 175, offset: 25, width: 42 });
    combatGates.push({
      id: `cg-${o.seed}-0`,
      x: 1444,
      y: 396,
      arenaMinX: 1175,
      arenaMaxX: 1440,
      title: 'دروازهٔ آتشفشان دماوند',
    });
    torches.push({ x: 375, y: 404, radius: 195 });
    torches.push({ x: 1020, y: 274, radius: 205 });
  } else if (o.th === 5) {
    // ALAMUT & PASARGADAE (Khan 6): Twin-Lane Assassin Keep (gordafarid@260, stele-5-high@642,134)
    S.push([0, GY, 420, 95]);
    S.push([420, 384, 240, 172]);
    S.push([660, 468, 290, 88]); // Lower crypt lane
    S.push([495, 256, 320, 26]); // Upper catwalk lane
    S.push([565, 134, 155, 24]); // Roof perch holding stele-5-high (642, 134)
    ladders.push({ x: 479, y: 256, h: 128 });
    ladders.push({ x: 736, y: 134, h: 122 });
    pipes.push({ kind: 'h', x: 822, y: 222, len: 134 });
    S.push([950, 292, 68, 264]); // Obsidian stronghold wall
    if (isBwClear(962)) {
      bw.push({ id: `bw-${o.seed}-gate0`, x: 962, y: 142, w: 34, h: 150, hp: 3, kind: 'stone_door' });
    }
    S.push([1018, 344, 150, 212]);
    S.push([1168, 388, w0 - 1168, 168]);
    wd.push({ x: 948, y: 468 - 34, dir: -1, period: 148, offset: 25, speed: 6.5 });
    quivers.push({ id: `qv-${o.seed}-0`, x: 540, y: 256, arrows: 7 });
    ch.push([820, 'b', 468]);
    en.push([groundEnemyType(0), 790, 685, 930, undefined, 468]);
    en.push(['k', 1290, 1185, 1460, undefined, 388]);
    en.push(['a', 1425, 1185, 1460, undefined, 388]);
    combatGates.push({
      id: `cg-${o.seed}-0`,
      x: 1468,
      y: 388,
      arenaMinX: 1180,
      arenaMaxX: 1464,
      title: 'دروازهٔ نخست الموت',
    });
    torches.push({ x: 370, y: 404, radius: 195 });
    torches.push({ x: 800, y: 212, radius: 205 });
  } else {
    // ECBATANA SEVEN WALLS (Khan 7): Stepped Chromatic Bastion Ascent (mehrnaz@260, stele-6-high@642,134)
    S.push([0, 452, 400, 104]);
    S.push([400, 372, 165, 184]);
    S.push([565, 292, 165, 264]);
    S.push([730, 216, 170, 340]);
    S.push([565, 134, 140, 24]); // Golden Wall Balcony (stele-6-high@642,134)
    ladders.push({ x: 548, y: 292, h: 80 });
    pipes.push({ kind: 'v', x: 718, y: 128, len: 158 });
    ropes.push({ x: 965, y: 68, len: 158, swingAmp: 0.35, speed: 0.045, phase: 0.7 });
    S.push([900, 294, 72, 262]);
    if (isBwClear(912)) {
      bw.push({ id: `bw-${o.seed}-gate0`, x: 912, y: 132, w: 34, h: 162, hp: 3, kind: 'heavy' });
    }
    S.push([1055, 344, 140, 212]);
    S.push([1195, 396, w0 - 1195, 160]);
    quivers.push({ id: `qv-${o.seed}-0`, x: 815, y: 216, arrows: 7 });
    ch.push([1235, 'b', 396]);
    en.push([groundEnemyType(0), 635, 575, 715, undefined, 292]);
    en.push(['k', 1315, 1215, 1435, undefined, 396]);
    en.push(['m', 1430, 1215, 1435, undefined, 396]);
    lightning.push({ x: 980, topY: -120, groundY: 294, period: 172, offset: 30, width: 42 });
    combatGates.push({
      id: `cg-${o.seed}-0`,
      x: 1444,
      y: 396,
      arenaMinX: 1210,
      arenaMaxX: 1440,
      title: 'دروازهٔ حصار سپید هگمتانه',
    });
    torches.push({ x: 350, y: 396, radius: 195 });
    torches.push({ x: 830, y: 170, radius: 205 });
  }

  orbs.push({ id: `orb-${o.seed}-0-loft`, x: 528, y: 274, value: 1 });

  // Gap from Section 0 -> Section 1 (collapsible bridge column on odd-th, moving platform or rope on even-th!)
  let x = w0 + 210;
  if (o.th === 2 || o.th === 4 || o.th === 6) {
    const startBridgeY = o.th === 2 ? 408 : 396;
    cc.push({
      id: `cc-${o.seed}-s0`,
      x: w0 - 36,
      y: startBridgeY - 224,
      w: 36,
      h: 224,
      fallDir: 1,
      bridgeLen: 224,
      hp: 2,
      opensWayLabel: 'ستون کهن فرود آمد و پل گذرگاه گشوده شد!',
    });
  } else {
    S.push([w0 + 54, 396, 102, 20, w0 + 54, 396, 0, 44, 0.036, 0.6]);
  }

  const motifSeq = o.motifs;
  for (let idx = 0; idx < motifSeq.length; idx++) {
    const mIdx = idx + 1;
    const g = x;
    const remainingBudget = o.len - g - 1860;
    const isLastMotif = idx === motifSeq.length - 1;
    const motif = motifSeq[idx];
    const jitter = Math.round((r() - 0.5) * 28);
    let w =
      motif === 'citadel_tower'
        ? 1420
        : motif === 'rope_pipe_chasm'
          ? 1360
          : motif === 'ladder_skybridge'
            ? 1340
            : 1320;
    if (isLastMotif) {
      w = Math.max(1180, remainingBudget - 220);
    } else if (g + w + 240 + 1860 > o.len) {
      break;
    }

    const hazardAvoid: Array<{ x: number; pad: number }> = [{ x: g + 70, pad: 175 }];
    let exitBridgeY = GY;
    let useCollapsibleCol = false;
    let nextBridgeKind: 'lift' | 'dj_dash' | 'rope' = idx % 3 === 0 ? 'dj_dash' : idx % 3 === 1 ? 'rope' : 'lift';
    cps.push(g + 22);

    if (motif === 'rope_pipe_chasm') {
      // =====================================================================
      // MOTIF 1: Anti-Cheese Rope Swing -> Horizontal Pipe -> Vertical Climbing Pole / Ladder
      // =====================================================================
      useCollapsibleCol = o.th === 3;
      nextBridgeKind = 'dj_dash';
      const deckY = 248 + Math.round(jitter * 0.4);
      S.push([g, 448, 250, 108]);
      S.push([g + 235, -70, 44, 315]);
      S.push([g + 250, 356, 105, 200]);
      S.push([g + 355, 310, 56, 246]);

      ropes.push({ x: g + 476, y: 122, len: 156, swingAmp: 0.34, speed: 0.041, phase: idx * 0.8 });
      pipes.push({ kind: 'h', x: g + 556, y: 262, len: 148 });
      fr.push({ x: g + 628, y: 392, r: 58, spd: (idx % 2 === 0 ? 1 : -1) * 0.036, arms: 3 });
      ropes.push({ x: g + 802, y: 126, len: 154, swingAmp: 0.34, speed: 0.044, phase: idx * 1.1 + 1.4 });
      pipes.push({ kind: 'v', x: g + 914, y: 204, len: 184 });

      S.push([g + 950, deckY, 210, 556 - deckY]);
      S.push([g + 1160, 372, w - 1160, 184]);
      ladders.push({ x: g + 1176, y: deckY, h: 372 - deckY });
      exitBridgeY = 372;

      orbs.push({ id: `orb-${o.seed}-${mIdx}-bar`, x: g + 628, y: 230, value: 1 });
      ch.push([g + 1055, 'b', deckY]);
      if (mIdx === 1 || mIdx === 4) {
        quivers.push({ id: `qv-${o.seed}-${mIdx}`, x: g + 1095, y: deckY, arrows: 6 });
      }
      en.push([groundEnemyType(0), g + 165, g + 85, g + 235, undefined, 448]);
      en.push([groundEnemyType(1), g + 1020, g + 965, g + 1135, undefined, deckY]);
      en.push([o.th >= 3 ? 'a' : 's', g + 1235, g + 1175, g + w - 45, undefined, 372]);
      if (r() < 0.7) en.push(['w', g + 700, g + 480, g + 930]);
      gb.push({ x: g + 1000, y: deckY, w: 50, period: 144, offset: 30 });
      torches.push({ x: g + 180, y: 392, radius: 195 });
      torches.push({ x: g + 1040, y: deckY - 40, radius: 205 });
      if (o.th === 4 || o.th === 6) {
        lightning.push({ x: g + 1065, topY: -120, groundY: deckY, period: 185, offset: 50, width: 42 });
      }
      if (useCollapsibleCol) {
        cc.push({
          id: `cc-${o.seed}-${mIdx}-bridge`,
          x: g + w - 42,
          y: 372 - 252,
          w: 36,
          h: 252,
          fallDir: 1,
          bridgeLen: 252,
          hp: 2,
          opensWayLabel: 'ستون ماسه‌سنگی فرو افتاد و گذرگاه باز شد!',
        });
      }
    } else if (motif === 'ladder_skybridge') {
      // =====================================================================
      // MOTIF 6: Multi-Level Cedar/Iron Ladders + Overhead Pipes + Collapsing Bridge
      // =====================================================================
      useCollapsibleCol = true;
      S.push([g, 442, 310, 114]);
      S.push([g + 310, 336, 175, 220]);
      ladders.push({ x: g + 294, y: 336, h: 106 });
      S.push([g + 485, 228, 220, 328]);
      ladders.push({ x: g + 469, y: 228, h: 108 });
      if (bw.length < 3 && isBwClear(g + 560)) {
        bw.push({
          id: `bw-${o.seed}-${mIdx}-sky`,
          x: g + 560,
          y: 88,
          w: 32,
          h: 140,
          hp: 2,
          kind: o.th === 2 ? 'dash' : 'stone_door',
        });
      }
      pipes.push({ kind: 'h', x: g + 724, y: 204, len: 144 });
      cr.push({ x: g + 740, y: 318, w: 94, h: 22, delay: 36, respawn: 165 });
      S.push([g + 885, 268, 215, 288]);
      S.push([g + 1100, 356, w - 1100, 200]);
      ladders.push({ x: g + 1116, y: 268, h: 88 });
      exitBridgeY = 356;

      if (mIdx === 2 || mIdx === 5) {
        dr.push([g + 1045, -380, 34, 648, g + 980, 128]);
        quivers.push({ id: `qv-${o.seed}-${mIdx}-dr`, x: g + 925, y: 268, arrows: 7 });
      } else {
        quivers.push({ id: `qv-${o.seed}-${mIdx}-sky`, x: g + 640, y: 228, arrows: 6 });
      }
      ch.push([g + 395, 'b', 336]);
      en.push([groundEnemyType(0), g + 185, g + 100, g + 290, undefined, 442]);
      en.push([groundEnemyType(1), g + 970, g + 905, g + 1030, undefined, 268]);
      en.push([o.th >= 4 ? 'k' : groundEnemyType(2), g + 1210, g + 1135, g + w - 55, undefined, 356]);
      pe.push([g + 795, 22, 138, 0.044, idx * 0.6, pendPool[mIdx % pendPool.length]]);
      gb.push({ x: g + 595, y: 228, w: 48, period: 145, offset: 35 });
      orbs.push({ id: `orb-${o.seed}-${mIdx}-sky`, x: g + 796, y: 162, value: 1 });
      cc.push({
        id: `cc-${o.seed}-${mIdx}`,
        x: g + w - 46,
        y: 356 - 270,
        w: 36,
        h: 270,
        fallDir: 1,
        bridgeLen: 270,
        hp: 2,
        opensWayLabel: 'ستون مرتفع فرود آمد و پل گذر گشوده شد!',
      });
      torches.push({ x: g + 220, y: 392, radius: 195 });
      torches.push({ x: g + 940, y: 218, radius: 200 });
    } else if (motif === 'wall_chimney') {
      // =====================================================================
      // MOTIF 2: Sealed Anti-Cheese Wall-to-Wall Jump Chimney (134px Shaft)
      // =====================================================================
      useCollapsibleCol = false;
      nextBridgeKind = 'rope';
      S.push([g, 456, 487, 99]);
      S.push([g + 305, -90, 48, 432]);
      if (bw.length < 3 && isBwClear(g + 312)) {
        bw.push({
          id: `bw-${o.seed}-${mIdx}-chimney`,
          x: g + 312,
          y: 342,
          w: 34,
          h: 114,
          hp: 3,
          kind: mIdx % 2 === 0 ? 'stone_door' : 'heavy',
        });
      }
      S.push([g + 305, -120, 325, 30]);
      S.push([g + 487, 222, 68, 333]);
      S.push([g + 353, 344, 42, 18]);
      wd.push({ x: g + 485, y: 296, dir: -1, period: 162, offset: 25, speed: 5.8 });
      wd.push({ x: g + 355, y: 224, dir: 1, period: 162, offset: 95, speed: 5.8 });

      S.push([g + 487, 188, 455, 34]);
      S.push([g + 580, 108, 165, 22]);
      if (mIdx === 2 || mIdx === 5) {
        dr.push([g + 860, -400, 34, 588, g + 785, 76]);
        quivers.push({ id: `qv-${o.seed}-${mIdx}-dr`, x: g + 740, y: 188, arrows: 7 });
      }
      S.push([g + 942, 294, 150, 261]);
      ladders.push({ x: g + 1110, y: 294, h: 100 });
      S.push([g + 1092, 394, w - 1092, 162]);
      exitBridgeY = 394;

      en.push([groundEnemyType(0), g + 215, g + 115, g + 295, undefined, 456]);
      en.push([groundEnemyType(2), g + 695, g + 575, g + 835, undefined, 188]);
      en.push([o.th >= 4 ? 'k' : 'b', g + 1185, g + 1125, g + w - 45, undefined, 394]);
      gb.push({ x: g + 625, y: 188, w: 52, period: 145, offset: 40 });
      cr.push({ x: g + 955, y: 188, w: 94, h: 22, delay: 38, respawn: 170 });
      pe.push([g + 1045, -18, 134, 0.048, r() * 3, pendPool[mIdx % pendPool.length]]);
      orbs.push({ id: `orb-${o.seed}-${mIdx}-shaft`, x: g + 420, y: 244, value: 1 });
      ch.push([g + 995, 'h', 294]);
      torches.push({ x: g + 165, y: 392, radius: 195 });
      torches.push({ x: g + 675, y: 148, radius: 205 });
    } else if (motif === 'dj_dash_abyss') {
      // =====================================================================
      // MOTIF 3: Double-Jump + Air-Dash Precision Abyss & Sky Shrine
      // =====================================================================
      useCollapsibleCol = false;
      nextBridgeKind = 'lift';
      S.push([g, 434, 240, 122]);
      S.push([g + 240, 336, 115, 220]);
      S.push([g + 445, -80, 72, 274]);
      orbs.push({ id: `orb-${o.seed}-${mIdx}-dash1`, x: g + 480, y: 274, value: 1 });

      S.push([g + 605, 318, 140, 238]);
      pipes.push({ kind: 'v', x: g + 618, y: 144, len: 162 });
      S.push([g + 635, 132, 165, 22]);
      gb.push({ x: g + 650, y: 318, w: 48, period: 142, offset: 20 });

      pe.push([g + 870, 18, 152, 0.046, 0.7, pendPool[(mIdx + 1) % pendPool.length]]);
      cr.push({ x: g + 830, y: 318, w: 74, h: 22, delay: 36, respawn: 165 });

      S.push([g + 995, 368, w - 995, 188]);
      exitBridgeY = 368;

      en.push([groundEnemyType(0), g + 160, g + 85, g + 225, undefined, 434]);
      en.push([o.th >= 3 ? 'm' : 'a', g + 700, g + 620, g + 732, undefined, 318]);
      en.push([groundEnemyType(1), g + 1110, g + 1015, g + w - 55, undefined, 368]);
      en.push([o.th >= 4 ? 'k' : groundEnemyType(2), g + 1210, g + 1015, g + w - 55, undefined, 368]);
      ch.push([g + 715, 'b', 132]);
      if (mIdx === 1 || mIdx === 4) {
        quivers.push({ id: `qv-${o.seed}-${mIdx}-dj`, x: g + 290, y: 336, arrows: 6 });
      }
      torches.push({ x: g + 285, y: 294, radius: 195 });
      torches.push({ x: g + 1045, y: 318, radius: 200 });
      if (o.th === 4 || o.th === 6) {
        lightning.push({ x: g + 1140, topY: -120, groundY: 368, period: 175, offset: 35, width: 44 });
      }
    } else if (motif === 'sunken_crypt') {
      // =====================================================================
      // MOTIF 4: Sunken Catacomb (Exclusive Sunken Secrets in Lut L2 & Damavand L4)
      // =====================================================================
      useCollapsibleCol = true;
      const hasSunkenSecret = (o.th === 3 || o.th === 4) && secrets.length === 0;
      S.push([g, 404, 240, 151]);
      S.push(...buildStaircase(g + 240, 404, 496, 3, 40));
      if (hasSunkenSecret) {
        S.push([g + 360, 496, 148, 100]);
        cr.push({ x: g + 508, y: 496, w: 74, h: 22, delay: 28, respawn: 150 });
        S.push([g + 584, 492, 136, 18]);
        S.push([g + 464, 518, 36, 76]);
        S.push([g + 464, 594, 195, 42]);
        S.push([g + 768, 594, 152, 42]);
        S.push([g + 920, 555, 38, 81]);
        wd.push({ x: g + 502, y: 560, dir: 1, period: 146, offset: 20, speed: 6.4 });
        fr.push({ x: g + 744, y: 564, r: 34, spd: -0.04, arms: 3 });
        pipes.push({ kind: 'h', x: g + 608, y: 526, len: 100 });
        gb.push({ x: g + 792, y: 594, w: 46, period: 138, offset: 25 });
        quivers.push({ id: `qv-${o.seed}-crypt`, x: g + 548, y: 594, arrows: 7 });
        torches.push({ x: g + 840, y: 545, radius: 185 });
        S.push([g + 720, 306, 160, 34]);
        S.push([g + 920, 306, w - 920, 249]);
        ladders.push({ x: g + 898, y: 306, h: 288 });
        secrets.push({
          id: `sec-${o.seed}-${mIdx}`,
          relicId: targetRelic.id,
          entranceX: g + 545,
          entranceY: 496,
          chestX: g + 876,
          chestY: 594,
          hintFa:
            o.th === 4
              ? 'کورهٔ نهفتهٔ گدازه زیر پل سنگی پنهان شده — از دریچهٔ شکننده پایین برو و از لوله و چرخ آتش بگذر'
              : 'قناتِ مدفونِ کویر زیر شن‌ها نهفته است — از کفِ ترک‌خورده پایین برو و با نردبان بازگرد',
          kind: 'sunken_crypt',
        });
      } else {
        S.push([g + 360, 496, 420, 88]);
        S.push([g + 780, 306, w - 780, 249]);
      }

      pipes.push({ kind: 'v', x: g + 600, y: 164, len: 224 });
      pipes.push({ kind: 'h', x: g + 635, y: 274, len: 120 });
      S.push([g + 620, 168, 155, 22]);
      exitBridgeY = 306;

      const colX = g + w - 46;
      const gapNext = 240;
      const colSpan = 10 + gapNext + 46;
      cc.push({
        id: `cc-${o.seed}-${mIdx}`,
        x: colX,
        y: 306 - colSpan,
        w: 36,
        h: colSpan,
        fallDir: 1,
        bridgeLen: colSpan,
        hp: 2,
        opensWayLabel: 'ستون برج مرتفع فرود آمد و پل آسمان گشوده شد!',
      });
      hazardAvoid.push({ x: colX + 18, pad: 90 });

      ch.push([g + 412, 'b', 496]);
      const bMinX = hasSunkenSecret ? g + 942 : g + 815;
      const bMaxX = colX - 66;
      en.push([o.th >= 4 ? 'b' : groundEnemyType(0), Math.max(bMinX + 40, g + 875), bMinX, bMaxX, undefined, 306]);
      en.push([groundEnemyType(2), Math.max(bMinX + 95, g + 950), bMinX, bMaxX, undefined, 306]);
      en.push([o.th >= 5 ? 'm' : 'a', Math.min(bMaxX - 18, Math.max(bMinX + 145, g + 1020)), bMinX, bMaxX, undefined, 306]);
      if (mIdx >= 4 || o.th >= 4) {
        combatGates.push({
          id: `cg-${o.seed}-${mIdx}`,
          x: colX - 52,
          y: 306,
          arenaMinX: hasSunkenSecret ? g + 935 : g + 810,
          arenaMaxX: colX - 56,
          title: 'دروازهٔ باروی میانی',
        });
      }
      if (r() < 0.65) en.push(['w', g + 620, g + 420, g + 860]);
      const spX = hasSunkenSecret ? null : findFlatHazardX(S, g + 610, g + 740, 56, g + 650, hazardAvoid);
      if (spX !== null) sp.push([spX, 56]);
      fr.push({ x: g + 492, y: 356, r: 48, spd: 0.035, arms: 3 });
      gb.push({ x: hasSunkenSecret ? g + 945 : g + 820, y: 306, w: 52, period: 146, offset: (mIdx * 41) % 100 });
      orbs.push({ id: `orb-${o.seed}-${mIdx}-loft`, x: g + 695, y: 132, value: 1 });
      torches.push({ x: g + 410, y: 422, radius: 195 });
      torches.push({ x: hasSunkenSecret ? g + 965 : g + 885, y: 268, radius: 200 });
    } else {
      // =====================================================================
      // MOTIF 5: 4-Story Watchtower (Exclusive Sky Secret Vaults in L1, L5, L6)
      // =====================================================================
      useCollapsibleCol = false;
      nextBridgeKind = 'rope';
      const towerCoreX = g + 545;
      S.push([g, 456, 545, 99]);
      S.push([g + 78, -50, 44, 300]);
      if (bw.length < 3 && isBwClear(g + 83)) {
        bw.push({
          id: `bw-${o.seed}-${mIdx}-tower`,
          x: g + 83,
          y: 250,
          w: 34,
          h: 206,
          hp: 3,
          kind: 'heavy',
        });
      }
      S.push([g + 78, -80, 348, 30]);
      S.push([towerCoreX, 252, 74, 303]);
      S.push([g + 370, 376, 128, 20]);
      S.push([g + 215, 302, 132, 24]);
      pipes.push({ kind: 'v', x: g + 200, y: 214, len: 215 });
      S.push([g + 380, 218, 495, 34]);
      S.push([g + 560, 120, 175, 24]);
      if (secrets.length === 0 && (o.th === 2 || o.th === 5 || o.th === 6)) {
        S.push([g + 426, -275, 42, 321]);
        S.push([g + 894, -275, 42, 321]);
        S.push([g + 426, -305, 510, 30]);
        S.push([g + 426, 46, 260, 22]);
        S.push([g + 936, 98, 76, 20]);
        ladders.push({ x: g + 1028, y: 98, h: 206 });
        dr.push([g + 894, 46, 42, 74, g + 936, 78]);
        quivers.push({ id: `qv-${o.seed}-sec`, x: g + 974, y: 98, arrows: 7 });
        S.push([g + 762, 92, 124, 20]);
        cr.push({ x: g + 648, y: 58, w: 72, h: 20, delay: 30, respawn: 155 });
        S.push([g + 505, 16, 128, 22]);
        fr.push({ x: g + 706, y: 12, r: 34, spd: 0.04, arms: 3 });
        pipes.push({ kind: 'h', x: g + 662, y: -64, len: 102 });
        pe.push([g + 675, -265, 118, 0.048, 0.8, pendPool[0]]);
        S.push([g + 736, -124, 156, 28]);
        gb.push({ x: g + 538, y: 16, w: 46, period: 140, offset: 25 });
        gb.push({ x: g + 748, y: -124, w: 46, period: 136, offset: 60 });
        wd.push({ x: g + 470, y: -64, dir: 1, period: 154, offset: 75, speed: 6.4 });
        fw.push({ x: g + 892, y: 52, dir: -1, period: 162, offset: 35, range: 136 });
        secrets.push({
          id: `sec-${o.seed}-${mIdx}`,
          relicId: targetRelic.id,
          entranceX: g + 946,
          entranceY: 98,
          chestX: g + 852,
          chestY: -124,
          hintFa:
            o.th === 2
              ? 'تاجِ درختان کهن بر فراز دژ پنهان است — با نردبان شرقی بالا رو و قفل بلورین را بشکن'
              : o.th === 5
                ? 'اسرارخانهٔ الموت بالای حاشیهٔ شرقی مهروموم شده — نردبان مخفی را بجوی و قفل را بگشا'
                : 'گنبدِ هفتمِ هگمتانه در بلندای شرقی نهفته است — بالا برو و مهر بلورین را بشکن',
          kind: 'high_vault',
        });
      }
      S.push([g + 875, 304, 175, 251]);
      S.push([g + 1020, 396, w - 1020, 159]);
      exitBridgeY = 396;

      if (mIdx === 3) {
        ch.push([g + 1065, 'h', 396]);
        const cMinX = g + 1110;
        const cMaxX = g + w - 62;
        en.push([groundEnemyType(1), g + 1165, cMinX, cMaxX, undefined, 396]);
        en.push([o.th >= 3 ? 'k' : 's', g + 1255, cMinX, cMaxX, undefined, 396]);
        en.push([o.th >= 4 ? 'm' : 'a', Math.min(cMaxX - 16, g + 1345), cMinX, cMaxX, undefined, 396]);
        combatGates.push({
          id: `cg-${o.seed}-${mIdx}`,
          x: g + w - 54,
          y: 396,
          arenaMinX: g + 1105,
          arenaMaxX: g + w - 58,
          title: 'دروازهٔ دیده‌بان دژ',
        });
      } else {
        ch.push([g + 945, 'b', 304]);
      }
      en.push([groundEnemyType(0), g + 405, g + 325, towerCoreX - 30, undefined, 456]);
      en.push([groundEnemyType(1), g + 625, g + 545, g + 735, undefined, 218]);
      pe.push([g + 1085, 46, 128, 0.045, r() * 3, pendPool[(mIdx + 1) % pendPool.length]]);
      gb.push({ x: g + 440, y: 218, w: 54, period: 142, offset: 40 });
      cr.push({ x: g + 895, y: 196, w: 98, h: 22, delay: 38, respawn: 170 });
      fr.push({ x: g + 755, y: 218 - 110, r: 58, spd: -0.036, arms: 3 });
      fw.push({ x: towerCoreX - 2, y: 456 - 44, dir: -1, period: 165, offset: (mIdx * 53) % 140, range: 120 });
      const spX = findFlatHazardX(S, g + 165, g + 295, 54, g + 225, hazardAvoid);
      if (spX !== null) sp.push([spX, 54]);
      orbs.push({ id: `orb-${o.seed}-${mIdx}-tier2`, x: g + 280, y: 268, value: 1 });
      torches.push({ x: g + 145, y: 388, radius: 195 });
      torches.push({ x: g + 715, y: 178, radius: 205 });
    }

    // Gap & Varied Crossing to next Section
    x = g + w;
    const gap = useCollapsibleCol ? 240 : nextBridgeKind === 'dj_dash' ? 244 : 225;
    if (!useCollapsibleCol) {
      if (nextBridgeKind === 'rope') {
        ropes.push({
          x: x + gap * 0.5,
          y: 128,
          len: 164,
          swingAmp: 0.35,
          speed: 0.042,
          phase: mIdx * 0.9,
        });
      } else if (nextBridgeKind === 'dj_dash') {
        orbs.push({ id: `orb-${o.seed}-gap-${mIdx}`, x: x + gap * 0.5, y: exitBridgeY - 76, value: 1 });
      } else {
        const nextEntryY = isLastMotif ? 418 : 448;
        const mx = x + gap * 0.5 - 52;
        const my = Math.min(exitBridgeY, nextEntryY) - 22;
        S.push([mx, my, 104, 20, mx, my, 52, 0, 0.034, r() * 3]);
      }
    }
    x += gap;
    if (isLastMotif) break;
  }

  // Ensure key story/quest/shard world X coordinates always have conflict-free ground/perches
  for (const gx of o.steleGroundXs) {
    ensureWalkablePad(S, gx, 78, 436, 120);
  }
  if (typeof o.relicAnchorX === 'number') {
    ensureWalkablePad(S, o.relicAnchorX, 82, 424, 132);
  }
  for (const sh of o.shardAnchors) {
    const existing = getWalkableSurfaceNear(S, sh.x, sh.y + 34);
    if (existing === null) {
      const platY = sh.y + 34;
      S.push([sh.x - 52, platY, 104, 22]);
      const belowConflict =
        pipes.some((p) => {
          const px0 = p.kind === 'h' ? p.x : p.x - 16;
          const px1 = p.kind === 'h' ? p.x + p.len : p.x + 16;
          return sh.x - 76 <= px1 && sh.x + 76 >= px0 && p.y <= platY + 180;
        }) ||
        ropes.some((rp) => Math.abs(rp.x - (sh.x - 66)) < Math.sin(rp.swingAmp ?? 0.35) * rp.len + 26);
      if (!hasWalkableGroundAt(S, sh.x - 54) && !belowConflict) {
        pipes.push({ kind: 'v', x: sh.x - 68, y: platY + 6, len: 124 });
      } else {
        orbs.push({ id: `orb-${o.seed}-sh-${Math.round(sh.x)}`, x: sh.x, y: platY + 62, value: 1 });
      }
    }
  }

  // =========================================================================
  // FINAL PRE-BOSS SANCTUARY (Biome-Unique Approach + Puzzle Gate -> Boss Arena)
  // =========================================================================
  const fg = x;
  const fwSpan = o.len - fg;
  const approachY = o.th % 2 === 0 ? 418 : 434;
  S.push([fg, approachY, 285, GY + 95 - approachY]);
  if (o.th === 2 || o.th === 5) {
    // Timber/Assassin twin-tier sanctuary with ladder + pipe climb
    S.push([fg + 285, 294, 64, 261]);
    S.push([fg + 215, 342, 70, 18]);
    S.push([fg + 265, 258, 190, 32]);
    ladders.push({ x: fg + 245, y: 258, h: 84 });
    S.push([fg + 455, 336, 95, 219]);
    pipes.push({ kind: 'h', x: fg + 472, y: 212, len: 92 });
    S.push(...buildStaircase(fg + 550, 336, GY, 4, 34));
    S.push([fg + 686, GY, Math.max(820, fwSpan - 686), 95]);
    ch.push([fg + 492, 'b', 336]);
  } else {
    // Stepped citadel bastion with vertical pole & collapsing obelisk bridge
    S.push([fg + 285, 298, 62, 257]);
    S.push([fg + 215, 342, 70, 18]);
    S.push([fg + 265, 268, 175, 30]);
    ladders.push({ x: fg + 199, y: 342, h: approachY - 342 });
    S.push([fg + 440, 344, 90, 211]);
    S.push(...buildStaircase(fg + 530, 344, GY, 4, 38));
    S.push([fg + 682, GY, Math.max(820, fwSpan - 682), 95]);
    ch.push([fg + 468, 'b', 344]);
  }
  cps.push(fg + 24);
  const puzzleX = fg + 135;

  const arenaMid = Math.max(fg + 1090, o.len - 780);
  const coverOff = o.th === 4 ? 260 : o.th === 3 ? 210 : 230;
  S.push([arenaMid - coverOff, GY - 64, 122, 64]);
  S.push([arenaMid + coverOff - 76, GY - 64, 122, 64]);
  S.push([arenaMid - 88, GY - (o.th === 6 ? 164 : 152), 176, 26]);

  const boss: [number, number, number, number?] | undefined =
    o.boss !== undefined ? [arenaMid, Math.max(fg + 790, arenaMid - 420), o.len - 340, o.boss] : undefined;
  en.push([o.types[0], fg + 350, fg + 275, fg + 430, undefined, o.th === 2 || o.th === 5 ? 258 : 268]);
  quivers.push({ id: `qv-${o.seed}-preboss`, x: fg + 715, y: GY, arrows: 8 });
  ch.push([fg + 785, 'h', GY]);

  const abList: Array<[number, number, AbilityKey]> = (o.ab || []).map(([ax, ay, ak]) => [
    ax,
    ay >= 400 ? getGroundYAt(S, ax) - 30 : ay,
    ak,
  ]);

  if (o.th === 4 || o.th === 6) {
    lightning.push({ x: o.len - 980, topY: -120, groundY: GY, period: 195, offset: 40, width: 46 });
    lightning.push({ x: o.len - 640, topY: -120, groundY: GY, period: 195, offset: 135, width: 46 });
  }
  torches.push({ x: fg + 185, y: 374, radius: 200 });

  return {
    S,
    sp,
    cps,
    len: o.len,
    ex: o.len - 200,
    ax: o.len - 120,
    en,
    pe,
    fj,
    fw,
    fr,
    gb,
    cr,
    wd,
    bw,
    cc,
    ropes,
    pipes,
    ladders,
    quivers,
    puzzleX,
    combatGates,
    ch,
    ab: abList,
    dr,
    cp: [],
    secrets,
    orbs,
    torches,
    lightning,
    boss,
    th: o.th,
    name: o.name,
    sub: o.sub,
  };
}

// =============================================================================
// LEVEL 1: PERSEPOLIS (تخت جمشید) — 11,800px Multi-Tiered Palace & Div-e Sepid Arena
// =============================================================================
const L0: LevelDef = {
  S: [
    // Section 1 (0..1580): Entrance -> Open-Sky 3-Story Persepolis Gatehouse -> Mobed's Colonnade
    [0, GY, 320, 95],
    ...buildStaircase(320, GY, 496, 2, 40),
    [400, 496, 480, 90],
    [350, -70, 660, 30],
    [350, -40, 44, 320],
    [966, -40, 44, 210],
    [420, 428, 114, 68],
    [545, 350, 125, 18],
    [735, 420, 115, 18],
    [685, 272, 300, 32],
    [880, 304, 68, 251],
    [565, 174, 150, 22],
    [985, 344, 110, 211],
    [1095, 416, 485, 140],

    // Section 2 (1800..2980): Royal Wall-to-Wall Chimney -> Ziggurat Roof & Concealed Sky Treasury
    [1800, GY, 268, 95], // WJ orb at 1840 (ends flush at anti-cheese wall 2068)
    [1860, -70, 140, 30],
    [1860, -40, 44, 385], // West Wall-Kick Pillar (bottom 345 -> 115px grand doorway above 460!)
    [1904, 348, 42, 18], // Wall-kick entry step
    [2068, 232, 387, 34], // Story 3 Ziggurat Roof
    [2068, 266, 68, 289], // Anti-Cheese Wall sealing bottom floor at 2068!
    // Concealed 4-Story Secret Sky Citadel above Ziggurat Roof (x=2000..2472, concealed east chimney entry)
    [2000, -195, 42, 353],
    [2430, -195, 42, 353],
    [2000, -225, 472, 30],
    [2000, 158, 345, 24], // Seal direct center climb — must climb hidden east flank!
    [2120, 92, 165, 22],
    [2240, 24, 150, 22],
    [2042, -48, 148, 22],
    [2292, -114, 138, 28],
    [2455, 320, 145, 235],
    [2600, 408, 380, 148],
    // (Chasm 2980..3200 bridged by Swinging Rope & Overhead Horizontal Pipe!)

    // Section 3 (3200..4620): Farnbagh Sunken Atrium -> Mandatory Overpass to Crystal Door
    [3200, GY, 240, 95],
    ...buildStaircase(3440, GY, 494, 2, 40),
    [3520, 494, 460, 90],
    [3560, 410, 122, 18],
    [3720, 338, 130, 26],
    [3885, 260, 265, 32],
    [3980, 292, 68, 263],
    [4150, 396, 470, 160],
    [4682, 402, 105, 20, 4682, 402, 46, 0, 0.03, 0],

    // Section 4 (4840..6260): Royal Cliffs & Multi-Tier Sky Aqueduct
    [4840, GY, 440, 95],
    [5080, 376, 125, 18],
    [4930, 304, 128, 26],
    [5095, 226, 470, 34],
    [5422, -40, 72, 126],
    [5280, 260, 72, 295],
    [5215, 126, 175, 24],
    [5565, 314, 155, 241],
    [5720, 442, 540, 115],

    // Section 5 (6480..7920): Sunken Fire Crypt -> Rope Swing + Vertical Pipe Escape
    [6480, GY, 240, 95],
    ...buildStaircase(6720, GY, 496, 2, 40),
    [6800, 496, 440, 90],
    [7120, 252, 205, 32], // Elevated vault exit (reached via Rope -> Pipe_v!)
    [7240, 284, 68, 271], // Anti-cheese wall sealing trench!
    [7325, 334, 155, 221],
    [7480, 408, 440, 148],
    // (Chasm 7920..8160 is a pure Double-Jump + Air-Dash 240px Abyss!)

    // Section 6 (8160..9620): Twin Guard Watchtowers & Elevated Dash Gauntlet
    [8160, GY, 460, 95],
    [8380, 376, 126, 18],
    [8220, 304, 134, 26],
    [8390, 224, 520, 34],
    [8620, 258, 70, 297],
    [8702, -40, 74, 124],
    [8440, 126, 175, 24],
    [8910, 314, 150, 241],
    [9060, 404, 210, 152],
    ...buildStaircase(9270, 404, GY, 2, 40),
    [9350, GY, 270, 95],
    // (Chasm 9620..9840 bridged by Horizontal Bronze Overhead Pipe!)

    // Section 7 (9840..11800): 3D Puzzle Sanctuary -> Stepped Gatehouse -> Div-e Sepid Arena
    [9840, GY, 420, 95],
    [10260, 314, 64, 241],
    [10065, 376, 120, 18],
    [10235, 282, 245, 32],
    [10342, -40, 74, 162],
    [10480, 360, 130, 195],
    [10610, GY, 1190, 95],
    [10680, GY - 64, 128, 64],
    [11160, GY - 64, 128, 64],
    [10910, GY - 152, 185, 26],
  ],
  ropes: [
    { x: 3032, y: 120, len: 152, swingAmp: 0.34, speed: 0.042, phase: 0.4 },
    { x: 6935, y: 158, len: 164, swingAmp: 0.34, speed: 0.04, phase: 1.2 },
  ],
  pipes: [
    { kind: 'v', x: 2228, y: -18, len: 94 },
    { kind: 'h', x: 3102, y: 256, len: 84 },
    { kind: 'v', x: 7094, y: 238, len: 224 },
    { kind: 'h', x: 9665, y: 318, len: 120 },
  ],
  ladders: [
    { x: 686, y: 350, h: 146 },
    { x: 2368, y: 158, h: 74 },
    { x: 5545, y: 226, h: 88 },
    { x: 10218, y: 282, h: 178 },
  ],
  quivers: [
    { id: 'qv-0-1', x: 785, y: 272, arrows: 6 },
    { id: 'qv-0-2', x: 3925, y: 260, arrows: 7 },
    { id: 'qv-0-3', x: 5450, y: 226, arrows: 6 },
    { id: 'qv-0-4', x: 7520, y: 408, arrows: 6 },
    { id: 'qv-0-5', x: 10520, y: 360, arrows: 8 },
  ],
  sp: [
    [570, 52],
    [1962, 54],
    [3345, 56],
    [5810, 60],
    [6945, 64],
    [8290, 56],
    [9530, 52],
  ],
  cps: [0, 1820, 3220, 4860, 6500, 8180, 9860],
  len: 11800,
  ex: 11580,
  ax: 11660,
  puzzleX: 9980,
  en: [
    ['s', 715, 645, 855, undefined, 496],
    ['s', 820, 770, 895, undefined, 272],
    ['s', 1300, 1245, 1488, undefined, 416],
    ['s', 1385, 1245, 1488, undefined, 416],
    ['a', 1455, 1245, 1488, undefined, 416],
    ['a', 2390, 2345, 2440, undefined, 232],
    ['s', 2740, 2610, 2935, undefined, 408],
    ['s', 2845, 2610, 2935, undefined, 408],
    ['a', 2905, 2610, 2935, undefined, 408],
    ['s', 3855, 3760, 3955, undefined, 494],
    ['x', 4360, 4290, 4560],
    ['w', 3890, 3780, 4180],
    ['s', 5060, 4940, 5240],
    ['b', 5360, 5120, 5540, undefined, 226],
    ['w', 5400, 5050, 5840],
    ['s', 6580, 6500, 6700],
    ['a', 7225, 7175, 7295, undefined, 252],
    ['s', 7560, 7490, 7855, undefined, 408],
    ['b', 7690, 7490, 7855, undefined, 408],
    ['a', 7815, 7490, 7855, undefined, 408],
    ['s', 8440, 8280, 8590],
    ['x', 8575, 8515, 8685, undefined, 224],
    ['a', 8840, 8780, 8895, undefined, 224],
    ['s', 9170, 9100, 9260, undefined, 404],
    ['b', 9370, 9355, 9480, undefined, GY],
    ['s', 9420, 9355, 9480, undefined, GY],
    ['a', 9460, 9355, 9480, undefined, GY],
  ],
  boss: [10950, 10620, 11460, 0],
  pe: [
    [1410, 120, 178, 0.038, 0, 'mace'],
    [2280, -195, 112, 0.046, 1.1, 'boulder'],
    [4055, 26, 196, 0.042, 1, 'boulder'],
    [5970, 176, 180, 0.046, 2, 'mace'],
    [8970, 32, 136, 0.046, 0, 'boulder'],
  ],
  fj: [
    [2805, 185, 40],
    [4450, 145, 70],
  ],
  fw: [
    { x: 2428, y: 92 - 36, dir: -1, period: 160, offset: 25, range: 132 },
    { x: 8618, y: GY - 48, dir: -1, period: 170, offset: 40, range: 140 },
  ],
  fr: [
    { x: 2162, y: 24, r: 38, spd: 0.038, arms: 3 },
    { x: 4380, y: 396 - 125, r: 62, spd: 0.032, arms: 3 },
    { x: 7650, y: 408 - 135, r: 64, spd: 0.036, arms: 3 },
  ],
  gb: [
    { x: 705, y: 272, w: 52, period: 155, offset: 20 },
    { x: 2090, y: 232, w: 54, period: 148, offset: 60 },
    { x: 2150, y: 92, w: 48, period: 144, offset: 20 },
    { x: 2305, y: -114, w: 46, period: 138, offset: 50 },
    { x: 5150, y: 226, w: 56, period: 145, offset: 15 },
    { x: 8420, y: 224, w: 54, period: 142, offset: 30 },
  ],
  cr: [
    { x: 1030, y: 266, w: 92, h: 20, delay: 40, respawn: 170 },
    { x: 2315, y: 120, w: 72, h: 20, delay: 32, respawn: 165 },
    { x: 2210, y: -64, w: 66, h: 20, delay: 30, respawn: 160 },
    { x: 5605, y: 202, w: 96, h: 22, delay: 38, respawn: 170 },
    { x: 8935, y: 208, w: 96, h: 22, delay: 38, respawn: 175 },
  ],
  wd: [
    { x: 878, y: 496 - 34, dir: -1, period: 165, offset: 35, speed: 6.2 },
    { x: 2042, y: 24 - 30, dir: 1, period: 148, offset: 25, speed: 6.4 },
    { x: 2042, y: -48 - 30, dir: 1, period: 154, offset: 70, speed: 6.4 },
    { x: 3978, y: 494 - 34, dir: -1, period: 150, offset: 60, speed: 6.6 },
    { x: 5278, y: GY - 34, dir: -1, period: 160, offset: 20, speed: 6.4 },
    { x: 7238, y: 496 - 34, dir: -1, period: 145, offset: 50, speed: 6.7 },
  ],
  bw: [
    { id: 'bw-0-1', x: 1866, y: 345, w: 32, h: 115, hp: 2, kind: 'stone_door' },
    { id: 'bw-0-2', x: 8722, y: 84, w: 34, h: 140, hp: 3, kind: 'heavy' },
    { id: 'bw-0-3', x: 10362, y: 122, w: 34, h: 160, hp: 3, kind: 'stone_door' },
  ],
  cc: [
    {
      id: 'cc-0-bridge1',
      x: 1534,
      y: 416 - 272,
      w: 38,
      h: 272,
      fallDir: 1,
      bridgeLen: 272,
      hp: 2,
      opensWayLabel: 'ستون پارسه فرو افتاد و پل دره گشوده شد!',
    },
    {
      id: 'cc-0-bridge2',
      x: 6212,
      y: 442 - 276,
      w: 38,
      h: 276,
      fallDir: 1,
      bridgeLen: 276,
      hp: 2,
      opensWayLabel: 'ستون سنگی فرو ریخت و گذرگاه تالار باز شد!',
    },
  ],
  ch: [
    [790, 'b', 420],
    [2642, 'h', 408],
    [3250, 'b', 460],
    [6010, 'h', 442],
    [6110, 'b', 442],
    [7530, 'b', 408],
    [9100, 'b', 404],
    [10545, 'h', 360],
  ],
  combatGates: [
    { id: 'cg-0-0', x: 1490, y: 416, arenaMinX: 1245, arenaMaxX: 1485, title: 'دروازهٔ نخست پارسه' },
    { id: 'cg-0-1', x: 2925, y: 408, arenaMinX: 2600, arenaMaxX: 2920, title: 'دروازهٔ حیاط پارسه' },
    { id: 'cg-0-2', x: 7865, y: 408, arenaMinX: 7480, arenaMaxX: 7860, title: 'دروازهٔ سرداب نگهبانان' },
    { id: 'cg-0-3', x: 9485, y: GY, arenaMinX: 9080, arenaMaxX: 9480, title: 'دروازهٔ پل پایانی' },
  ],
  ab: [
    [1840, 430, 'wj'],
    [2280, 200, 'dj'],
    [3785, 308, 'bow'],
  ],
  dr: [[4260, -400, 34, 860, 4210, 224]],
  cp: [
    [60, 290],
    [1035, 1495],
    [3210, 3420],
    [6495, 6700],
    [10640, 11520],
  ],
  secrets: [
    {
      id: 'sec-persepolis-0',
      relicId: 'relic-persepolis-akinakes',
      entranceX: 2375,
      entranceY: 158,
      chestX: 2385,
      chestY: -114,
      hintFa: 'گذرگاه شرقی مخفی بر فراز دژ زیگورات و دالان تله‌های چرخان به خزانهٔ پنهان می‌رسد',
      kind: 'high_vault',
    },
  ],
  orbs: [
    { id: 'orb-0-1', x: 605, y: 316, value: 1 },
    { id: 'orb-0-2', x: 2172, y: -66, value: 1 },
    { id: 'orb-0-3', x: 3915, y: 226, value: 1 },
    { id: 'orb-0-4', x: 5000, y: 270, value: 1 },
    { id: 'orb-0-5', x: 8040, y: 328, value: 1 },
    { id: 'orb-0-6', x: 8285, y: 270, value: 1 },
  ],
  torches: [
    { x: 405, y: 422, radius: 190 },
    { x: 895, y: 220, radius: 195 },
    { x: 2050, y: 192, radius: 195 },
    { x: 5280, y: 190, radius: 195 },
    { x: 8480, y: 185, radius: 195 },
  ],
  th: 0,
  name: 'مرحله‌ی ۱: تخت جمشید',
  sub: 'در پایان، دیو سپید در کمین است',
};

// =============================================================================
// LEVEL 4: ALBORZ MOUNTAINS (رشته‌کوه البرز) — 13,200px Multi-Tier Peaks & Bahman-Div
// =============================================================================
const L3: LevelDef = {
  S: [
    // Section 1 (0..1360): Valley 1 -> Enclosed 4-Story Ice Gatehouse -> Mehrnaz's Ridge
    [0, GY, 480, 95],
    [100, -70, 610, 30],
    [100, -40, 44, 290],
    [480, 262, 68, 293],
    [285, 378, 125, 18],
    [165, 306, 112, 24],
    [290, 230, 420, 32],
    [420, 132, 165, 24],
    [710, 328, 130, 227],
    [840, 420, 520, 136],

    // Section 2 (1580..2680): Mountain Pass -> Over-Under Ice Vault & Crystal-Sealed 4-Story Secret Ice Tower
    [1580, GY, 540, 95],
    [1596, -70, 399, 30],
    [1596, -40, 44, 290],
    [2120, 222, 68, 333],
    [1720, 374, 84, 18, 1720, 374, 0, 62, 0.038, 0.2],
    [1644, 378, 72, 18],
    [1810, 318, 310, 30],
    [1945, 226, 110, 18],
    [2075, 188, 325, 34],
    [1995, -230, 42, 346],
    [2413, -230, 42, 346],
    [1995, -260, 460, 30],
    [1995, 116, 228, 22], // Seal west ceiling so secret chamber is only accessed via outer crystal lock!
    [2465, 148, 84, 20], // Obscure outer east sniper perch atop frozen climbing pole
    [2280, 92, 128, 22], // Inner threshold ice shelf
    [2042, 16, 116, 22], // Stage 2 ice shelf
    [2042, -116, 182, 28],
    [2400, 300, 125, 255],
    [2525, 410, 155, 145],

    // Section 3 (2780..3740): Alpine Cliffs -> 3-Tier Switchback Tower & Crystal Door
    [2780, 430, 360, 126],
    [3140, 238, 68, 317],
    [2930, 348, 120, 18],
    [2790, 282, 125, 24],
    [2950, 206, 405, 32],
    [3202, -40, 74, 106],
    [3010, 108, 165, 24],
    [3355, 294, 130, 261],
    [3485, 366, 255, 190],
    // (Chasm 3740..3960 bridged by Alpine Rope & Overhead Ice Bar!)

    // Section 4 (3960..5020): Star-Mirror Ridge (Mehrnaz Relic at 4120) & Twin-Story Sanctuary
    [3960, 444, 440, 112],
    [4400, 252, 68, 303],
    [4220, 362, 118, 18],
    [4075, 294, 125, 24],
    [4240, 222, 415, 30],
    [4655, 314, 145, 241],
    [4800, 396, 220, 160],
    [5068, 396, 105, 20, 5068, 396, 38, 0, 0.03, 1],

    // Section 5 (5220..6320): Descending Glacial Gorge -> Vertical Climbing Pole Escarpment
    [5220, 404, 240, 151],
    ...buildStaircase(5460, 404, 492, 2, 40),
    [5540, 492, 400, 92],
    [5725, 260, 215, 28],
    [5940, 306, 380, 249],

    // Section 6 (6560..7900): Glacial Wall-Jump Chimney -> Frozen Aqueduct & Dash Gate
    [6560, 456, 320, 100],
    [6710, -40, 46, 382], // West Wall-Jump Pillar (bottom 342 -> 114px open entry!)
    [6710, -70, 320, 30], // Anti-cheese roof cap
    [6880, 224, 445, 34], // Story 3 Aqueduct (east wall edge of 124px vertical shaft!)
    [6880, 258, 68, 297], // Solid Ice Wall sealing ground route!
    [7122, -40, 74, 124],
    [7325, 318, 155, 237],
    [7480, 412, 420, 144],
    // (Chasm 7900..8120 is a high-altitude Blizzard Double-Jump + Air-Dash Abyss!)

    // Section 7 (8120..9480): Blizzard Watchtowers & Sky Catwalks
    [8120, GY, 500, 95],
    [8620, 248, 70, 307],
    [8380, 376, 120, 18],
    [8230, 300, 125, 24],
    [8390, 214, 520, 34],
    [8702, -40, 74, 114],
    [8460, 116, 175, 24],
    [8910, 310, 155, 245],
    [9065, 404, 415, 152],
    // (Chasm 9480..9700 bridged by Twin Swinging Alpine Ropes!)

    // Section 8 (9700..10940): Simorgh Spire Ascent & Vaults
    [9700, 448, 440, 108],
    [10140, 250, 68, 305],
    [9930, 366, 118, 18],
    [9780, 294, 128, 24],
    [9940, 216, 420, 34],
    [10360, 324, 160, 231],
    [10520, 440, 420, 116],

    // Section 9 (11160..13200): 3D Ice Crystal Puzzle Sanctuary -> Stepped Gate -> Bahman-Div Arena
    [11160, 424, 410, 132],
    [11570, 304, 64, 251],
    [11405, 344, 115, 18],
    [11550, 272, 210, 32],
    [11760, 366, 110, 189],
    ...buildStaircase(11870, 366, GY, 3, 38),
    [11984, GY, 1216, 95],
    [12080, GY - 64, 128, 64],
    [12620, GY - 64, 128, 64],
    [12340, GY - 152, 180, 26],
  ],
  ropes: [
    { x: 3792, y: 124, len: 152, swingAmp: 0.34, speed: 0.043, phase: 0.2 },
    { x: 9548, y: 152, len: 162, swingAmp: 0.34, speed: 0.044, phase: 0.6 },
    { x: 9640, y: 158, len: 158, swingAmp: 0.34, speed: 0.044, phase: 2.3 },
  ],
  pipes: [
    { kind: 'h', x: 2175, y: -4, len: 108 },
    { kind: 'v', x: 2475, y: 122, len: 158 },
    { kind: 'h', x: 3864, y: 272, len: 84 },
    { kind: 'v', x: 5690, y: 252, len: 215 },
  ],
  ladders: [
    { x: 730, y: 230, h: 98 },
    { x: 3500, y: 294, h: 72 },
    { x: 8925, y: 214, h: 96 },
    { x: 11775, y: 272, h: 94 },
  ],
  quivers: [
    { id: 'qv-3-1', x: 345, y: 230, arrows: 6 },
    { id: 'qv-3-2', x: 2495, y: 148, arrows: 7 },
    { id: 'qv-3-3', x: 3495, y: 366, arrows: 7 },
    { id: 'qv-3-4', x: 7050, y: 224, arrows: 6 },
    { id: 'qv-3-5', x: 11815, y: 366, arrows: 8 },
  ],
  sp: [
    [1910, 58],
    [2865, 52],
    [5600, 58],
    [6764, 56],
    [8290, 56],
    [9920, 56],
    [11380, 52],
  ],
  cps: [0, 1600, 2800, 3980, 5240, 6580, 8140, 9720, 11180],
  len: 13200,
  ex: 12980,
  ax: 13060,
  puzzleX: 11290,
  en: [
    ['s', 340, 240, 455],
    ['a', 465, 390, 540, undefined, 230],
    ['s', 1105, 1055, 1280, undefined, 420],
    ['b', 1190, 1055, 1280, undefined, 420],
    ['a', 1255, 1055, 1280, undefined, 420],
    ['s', 1960, 1835, 2095, undefined, 318],
    ['x', 2265, 2210, 2380, undefined, 188],
    ['w', 3010, 2850, 3380],
    ['s', 3035, 2975, 3115],
    ['a', 3100, 2975, 3200, undefined, 206],
    ['b', 4460, 4265, 4630, undefined, 222],
    ['x', 4935, 4830, 5005],
    ['s', 5815, 5755, 5910, undefined, 492],
    ['s', 6070, 6040, 6230, undefined, 306],
    ['a', 6135, 6040, 6230, undefined, 306],
    ['k', 6195, 6040, 6230, undefined, 306],
    ['b', 6960, 6900, 7115, undefined, 224],
    ['s', 7555, 7490, 7860, undefined, 412],
    ['x', 7650, 7490, 7860, undefined, 412],
    ['k', 7750, 7490, 7860, undefined, 412],
    ['a', 7820, 7490, 7860, undefined, 412],
    ['s', 8450, 8260, 8590],
    ['b', 8585, 8525, 8695, undefined, 214],
    ['a', 8840, 8780, 8895, undefined, 214],
    ['w', 10050, 9850, 10350],
    ['b', 10160, 9965, 10335, undefined, 216],
    ['k', 10615, 10530, 10855, undefined, 440],
    ['b', 10690, 10530, 10855, undefined, 440],
    ['s', 10775, 10530, 10855, undefined, 440],
    ['a', 10828, 10530, 10855, undefined, 440],
  ],
  boss: [12420, 12050, 12860, 5],
  pe: [
    [762, 52, 140, 0.048, 0, 'boulder'],
    [1792, 154, 112, 0.048, 1, 'mace'],
    [2240, -230, 138, 0.048, 0.7, 'mace'],
    [3655, 134, 142, 0.045, 0, 'boulder'],
    [4540, 4, 180, 0.05, 2, 'log'],
    [7680, 154, 180, 0.05, 1, 'mace'],
    [8965, 32, 136, 0.05, 2, 'boulder'],
    [10220, -28, 164, 0.05, 0, 'log'],
  ],
  fj: [
    [3540, 140, 60],
    [4740, 150, 10],
    [7580, 150, 0],
    [9360, 145, 25],
  ],
  fw: [
    { x: 2118, y: GY - 48, dir: -1, period: 170, offset: 0, range: 140 },
    { x: 2411, y: 38, dir: -1, period: 158, offset: 40, range: 132 },
    { x: 6878, y: 310, dir: -1, period: 162, offset: 45, range: 110 },
    { x: 8618, y: GY - 48, dir: -1, period: 165, offset: 30, range: 140 },
  ],
  fr: [
    { x: 2220, y: 66, r: 34, spd: -0.04, arms: 3 },
    { x: 3305, y: 206 - 105, r: 58, spd: 0.036, arms: 3 },
    { x: 5850, y: 260 - 105, r: 62, spd: -0.038, arms: 3 },
  ],
  gb: [
    { x: 325, y: 230, w: 54, period: 150, offset: 15 },
    { x: 2105, y: 188, w: 54, period: 145, offset: 45 },
    { x: 2315, y: 92, w: 46, period: 140, offset: 25 },
    { x: 2165, y: -116, w: 48, period: 138, offset: 60 },
    { x: 4320, y: 222, w: 56, period: 145, offset: 70 },
    { x: 5975, y: 306, w: 54, period: 150, offset: 25 },
    { x: 8410, y: 214, w: 54, period: 142, offset: 60 },
    { x: 10030, y: 216, w: 54, period: 148, offset: 30 },
  ],
  cr: [
    { x: 720, y: 210, w: 96, h: 22, delay: 38, respawn: 170 },
    { x: 2248, y: -60, w: 72, h: 20, delay: 30, respawn: 155 },
    { x: 3365, y: 186, w: 98, h: 22, delay: 38, respawn: 170 },
    { x: 5975, y: 196, w: 102, h: 22, delay: 40, respawn: 175 },
    { x: 8930, y: 204, w: 98, h: 22, delay: 38, respawn: 170 },
  ],
  wd: [
    { x: 478, y: GY - 34, dir: -1, period: 150, offset: 30, speed: 6.5 },
    { x: 2118, y: 318 - 34, dir: -1, period: 148, offset: 55, speed: 6.6 },
    { x: 2038, y: 16 - 30, dir: 1, period: 144, offset: 20, speed: 6.5 },
    { x: 2411, y: -116 - 30, dir: -1, period: 152, offset: 65, speed: 6.6 },
    { x: 5938, y: 492 - 34, dir: -1, period: 152, offset: 20, speed: 6.5 },
  ],
  bw: [
    { id: 'bw-3-1', x: 3222, y: 66, w: 34, h: 140, hp: 3, kind: 'stone_door' },
    { id: 'bw-3-2', x: 7142, y: 84, w: 34, h: 140, hp: 3, kind: 'heavy' },
    { id: 'bw-3-3', x: 8722, y: 74, w: 34, h: 140, hp: 3, kind: 'stone_door' },
  ],
  cc: [
    {
      id: 'cc-3-bridge1',
      x: 1312,
      y: 420 - 274,
      w: 38,
      h: 274,
      fallDir: 1,
      bridgeLen: 274,
      hp: 2,
      opensWayLabel: 'ستون یخی فرو ریخت و پل دره البرز باز شد!',
    },
    {
      id: 'cc-3-bridge2',
      x: 6272,
      y: 306 - 294,
      w: 38,
      h: 294,
      fallDir: 1,
      bridgeLen: 294,
      hp: 2,
      opensWayLabel: 'ستون سنگی برفراز گردنه فرود آمد و مسیر گشوده شد!',
    },
    {
      id: 'cc-3-bridge3',
      x: 10892,
      y: 440 - 278,
      w: 38,
      h: 278,
      fallDir: 1,
      bridgeLen: 278,
      hp: 2,
      opensWayLabel: 'تندیس یخین فرود آمد و راه دژ بهمن‌دیو گشوده شد!',
    },
  ],
  ch: [
    [890, 'b', 420],
    [2585, 'h', 410],
    [3415, 'b', 294],
    [4010, 'b', 444],
    [6622, 'b', 456],
    [7770, 'h', 412],
    [9125, 'b', 404],
    [9735, 'h', 448],
    [11655, 'b', 272],
  ],
  combatGates: [
    { id: 'cg-3-1', x: 1272, y: 420, arenaMinX: 1045, arenaMaxX: 1268, title: 'دروازهٔ گذرگاه برفی' },
    { id: 'cg-3-mid', x: 6226, y: 306, arenaMinX: 6035, arenaMaxX: 6222, title: 'دروازهٔ گردنهٔ البرز' },
    { id: 'cg-3-2', x: 7856, y: 412, arenaMinX: 7480, arenaMaxX: 7852, title: 'دروازهٔ دیدهٔ یخین' },
    { id: 'cg-3-3', x: 10844, y: 440, arenaMinX: 10520, arenaMaxX: 10840, title: 'دروازهٔ قلهٔ بهمن‌دیو' },
  ],
  dr: [
    [2413, 116, 36, 72, 2454, 148],
    [3600, -400, 34, 766, 3545, 224],
    [4860, -400, 34, 796, 4815, 242],
  ],
  secrets: [
    {
      id: 'sec-alborz-3',
      relicId: 'relic-alborz-kiani-crown',
      entranceX: 2480,
      entranceY: 148,
      chestX: 2088,
      chestY: -116,
      hintFa: 'برج یخی مهروموم‌شده پشت میلهٔ شرقی پنهان است — بالا برو و قفل بلورین را با کمان بشکن',
      kind: 'high_vault',
    },
  ],
  orbs: [
    { id: 'orb-3-1', x: 220, y: 272, value: 1 },
    { id: 'orb-3-2', x: 2230, y: 58, value: 1 },
    { id: 'orb-3-3', x: 2852, y: 248, value: 1 },
    { id: 'orb-3-4', x: 4135, y: 260, value: 1 },
    { id: 'orb-3-5', x: 8010, y: 332, value: 1 },
    { id: 'orb-3-6', x: 8290, y: 266, value: 1 },
  ],
  torches: [
    { x: 350, y: 192, radius: 195 },
    { x: 3115, y: 168, radius: 195 },
    { x: 6865, y: 186, radius: 195 },
    { x: 10110, y: 178, radius: 195 },
  ],
  th: 1,
  name: 'مرحله‌ی ۴: رشته‌کوه البرز',
  sub: 'در فراز قله، بهمن‌دیوِ البرز راه را بسته است',
};

const L1 = buildKhanBiomeLevel({
  levelIndex: 1,
  th: 2,
  len: 12200,
  seed: 11,
  types: ['g', 's', 'g', 'w', 'a'],
  motifs: ['ladder_skybridge', 'rope_pipe_chasm', 'citadel_tower', 'dj_dash_abyss', 'wall_chimney'],
  ab: [[320, 430, 'gz']],
  boss: 3,
  name: 'مرحله‌ی ۲: جنگل‌های هیرکانی',
  sub: 'مه، گرگ‌های سایه و نبرد با دیو اکوان',
  steleGroundXs: [1122, 8550],
  relicAnchorX: 9190,
  shardAnchors: [
    { x: 3997, y: 74 },
    { x: 5527, y: 86 },
    { x: 8767, y: 134 },
  ],
});

const L2 = buildKhanBiomeLevel({
  levelIndex: 2,
  th: 3,
  len: 12600,
  seed: 23,
  types: ['c', 's', 'x', 'c', 'b'],
  motifs: ['dj_dash_abyss', 'ladder_skybridge', 'sunken_crypt', 'rope_pipe_chasm', 'wall_chimney'],
  boss: 4,
  name: 'مرحله‌ی ۳: کویر لوت',
  sub: 'گرمای سوزان و نبرد با عقرب‌شاهِ سراب',
  steleGroundXs: [1810, 8140],
  shardAnchors: [
    { x: 2448, y: 98 },
    { x: 5518, y: 134 },
    { x: 8632, y: 86 },
  ],
});

const L4 = buildKhanBiomeLevel({
  levelIndex: 4,
  th: 4,
  len: 13600,
  seed: 37,
  types: ['k', 'm', 'b', 'w', 'x'],
  motifs: ['wall_chimney', 'sunken_crypt', 'rope_pipe_chasm', 'ladder_skybridge', 'dj_dash_abyss', 'rope_pipe_chasm'],
  boss: 1,
  name: 'مرحله‌ی ۵: دماوند و کوه قاف',
  sub: 'ضحاک ماردوش در قله منتظر است',
  steleGroundXs: [1810, 11120],
  relicAnchorX: 9315,
  shardAnchors: [
    { x: 2393, y: 74 },
    { x: 5527, y: 86 },
    { x: 8767, y: 134 },
  ],
});

const L5 = buildKhanBiomeLevel({
  levelIndex: 5,
  th: 5,
  len: 14000,
  seed: 51,
  types: ['k', 'a', 'm', 'g', 'b'],
  motifs: ['citadel_tower', 'ladder_skybridge', 'wall_chimney', 'rope_pipe_chasm', 'dj_dash_abyss', 'ladder_skybridge'],
  boss: 6,
  name: 'مرحله‌ی ۶: دژ الموت و پاسارگاد',
  sub: 'برج‌های ابسیدین الموت و نبرد با سپهبد تاریک',
  steleGroundXs: [1820, 11420],
  shardAnchors: [
    { x: 2378, y: 86 },
    { x: 5598, y: 74 },
    { x: 8802, y: 98 },
  ],
});

const L6 = buildKhanBiomeLevel({
  levelIndex: 6,
  th: 6,
  len: 14600,
  seed: 67,
  types: ['k', 'm', 'c', 'b', 'g', 'w', 'x', 'a'],
  motifs: ['rope_pipe_chasm', 'dj_dash_abyss', 'citadel_tower', 'ladder_skybridge', 'wall_chimney', 'dj_dash_abyss'],
  boss: 2,
  name: 'مرحله‌ی ۷: آشیانۀ سیمرغ و هگمتانه',
  sub: 'قلهٔ قاف، طوفان آذرخش و نبرد پایانی با اهریمن',
  steleGroundXs: [1800, 11100],
  shardAnchors: [
    { x: 4052, y: 98 },
    { x: 7187, y: 74 },
    { x: 8767, y: 134 },
  ],
});

export const LEVELS: LevelDef[] = [L0, L1, L2, L3, L4, L5, L6].map((lv, li) =>
  sanitizeLevelLayout(lv, {
    steleXs: STONES_OF_LORE.filter((st) => st.levelIndex === li).map((st) => st.x),
    npcXs: NPC_PLACEMENTS.filter((n) => n.levelIndex === li).map((n) => n.x),
    relicXs: SIDE_QUESTS.filter((q) => q.levelIndex === li && typeof q.relicX === 'number').map(
      (q) => q.relicX as number
    ),
    shardPoints: ANCIENT_SHARDS.filter((sh) => sh.levelIndex === li).map((sh) => ({ x: sh.x, y: sh.y })),
  })
);

