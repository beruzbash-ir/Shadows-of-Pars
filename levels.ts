import { getAncientRelicForLevel } from './ancientRelics';
import type {
  ClimbDef,
  AbilityKey,
  CrumblingPlatformDef,
  EnemyType,
  FlameWheelTrap,
  GroundBladeTrap,
  LevelDef,
  LightningHazard,
  PendulumDef,
  PendulumKind,
  SecretZoneDef,
  TorchLightDef,
  WallDartLauncher,
  WallFlameTrap,
} from './types';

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
    // Exclude thin floating slabs (h < 36), tall narrow wall-jump pillars (w <= 64 && h > 180),
    // and overhead archway lintels / upper suspended bridges (bottom edge higher than y=340)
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
    // Skip overhead decorative lintels that end well above refY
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
 * `fromY` to `toY` (step rise kept <= 20px so hero auto-steps smoothly).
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

interface GenOptions {
  th: number;
  len: number;
  seed: number;
  types: EnemyType[];
  ab?: Array<[number, number, AbilityKey]>;
  boss?: number;
  name: string;
  sub: string;
}

function gen(o: GenOptions): LevelDef {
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
  const cc: LevelDef['cc'] = [];
  const ch: Array<[number, 'a' | 'b' | 'h', number?]> = [];
  const dr: number[][] = [];
  const combatGates: NonNullable<LevelDef['combatGates']> = [];
  const secrets: SecretZoneDef[] = [];
  const orbs: Array<{ id: string; x: number; y: number; value?: number }> = [];
  const torches: TorchLightDef[] = [];
  const lightning: LightningHazard[] = [];
  const levelIndexByTh: Record<number, number> = { 0: 0, 2: 1, 3: 2, 1: 3, 4: 4, 5: 5, 6: 6 };
  const targetRelic = getAncientRelicForLevel(levelIndexByTh[o.th] ?? 0);
  let x = 0;
  let i = 0;
  let boss: [number, number, number, number?] | undefined;
  const pendPool: PendulumKind[] =
    o.th === 2 ? ['log', 'boulder', 'mace'] : o.th === 3 || o.th === 4 ? ['boulder', 'mace', 'log'] : ['mace', 'boulder', 'log'];

  for (;;) {
    if (i > 40) break;
    const remainingForApproach = o.len - x - 1860;
    let w = i === 0 ? 1520 : Math.round(1220 + r() * 160);
    if (i === 3) w = Math.max(w, 1460);
    let fin = 0;
    if (x + w + 250 + 1860 > o.len) {
      w = remainingForApproach;
      fin = 1;
    }
    if (w < 1100) break;

    const g = x;
    const pickType = (offset: number) => o.types[(Math.floor(r() * o.types.length) + offset) % o.types.length];
    const groundEnemyType = (offset: number): EnemyType => {
      const t = pickType(offset);
      return t === 'w' ? o.types.find((cand) => cand !== 'w') || 's' : t;
    };

    const hazardAvoid: Array<{ x: number; pad: number }> = [
      { x: g + 60, pad: 170 }, // checkpoint / spawn zone
    ];

    let exitBridgeY = GY;
    let useCollapsibleCol = false;

    if (i === 0) {
      // =======================================================================
      // SECTION 0: Intro Courtyard + Enclosed 4-Story Gatehouse Citadel Tower
      // =======================================================================
      S.push([g, GY, 820, 95]); // Lower entrance floor up to wall at 820
      // West & East Tower Framing Pillars connected to Roof Cap (174px grand doorway at 286..460)
      S.push([400, -40, 44, 300]); // West Tower Pillar (bottom 260 -> 200px open archway)
      S.push([820, 264, 68, 291]); // Solid Citadel Wall sealing lower path!
      S.push([1055, -40, 44, 174]); // East Upper Tower Wall (bottom 134 -> 98px open exit over y=232!)
      S.push([400, -70, 699, 30]); // Tower Battlement Roof Cap (bottom -40)
      // Ascending 4-tier zigzag tower interior
      S.push([606, 376, 135, 18]); // Story 1.5 landing (460 -> 376 = 84px; clear of Story 2 overhang)
      S.push([464, 308, 130, 22]); // Story 2 zigzag balcony (376 -> 308 = 68px; clear of West Pillar)
      S.push([600, 232, 450, 32]); // Story 3 Citadel Roof spanning over sealed wall (308 -> 232 = 76px)
      S.push([565, 134, 155, 24]); // Story 4 Crown Balcony (232 -> 134 = 98px step, 74px headroom)
      // Solid eastern stepped tower descent
      S.push([1050, 310, 145, 245]); // 310..555
      S.push([1195, 392, w - 1195, 163]); // 392..555
      exitBridgeY = 392;

      ch.push([1215, 'b', 392]);
      en.push([groundEnemyType(0), 675, 585, 765, undefined, GY]);
      en.push([groundEnemyType(1), 765, 680, 870, undefined, 232]); // Guard patrolling Story 3 roof!
      en.push([groundEnemyType(2), 1285, 1205, 1480, undefined, 392]);
      en.push([o.th >= 4 ? 'k' : 's', 1370, 1205, 1480, undefined, 392]);
      en.push([o.th >= 5 ? 'm' : 'a', 1445, 1205, 1480, undefined, 392]);
      combatGates.push({
        id: `cg-${o.seed}-0`,
        x: 1492,
        y: 392,
        arenaMinX: 1200,
        arenaMaxX: 1488,
        title: 'دروازهٔ نخست دژ',
      });
      pe.push([935, 28, 142, 0.044, 0.5, pendPool[0]]); // Swinging obstacle over east Story 3 roof (232)
      gb.push({ x: 640, y: 376, w: 48, period: 148, offset: 55 });
      wd.push({ x: 818, y: 376 - 34, dir: -1, period: 162, offset: 15, speed: 6.2 });
      cr.push({ x: 1102, y: 216, w: 86, h: 22, delay: 40, respawn: 170 });
      orbs.push({ id: `orb-${o.seed}-0-loft`, x: 528, y: 274, value: 1 });
      torches.push({ x: 452, y: GY - 82, radius: 195 });
      torches.push({ x: 945, y: 192, radius: 205 });
      if (o.th === 5) {
        en.push(['a', 985, 920, 1040, undefined, 232]); // High archer bastion in Alamut
      }
      if (o.th === 4 || o.th === 6) {
        S.push([760, 134, 130, 22, 760, 134, 0, 12, 0.04, 0.8]); // Floating monolith ledge
        lightning.push({ x: 965, topY: -120, groundY: 232, period: 175, offset: 30, width: 42 });
      }
    } else if (i % 3 === 1) {
      // =======================================================================
      // MOTIF A: 4-Story Enclosed Citadel Gallery Tower + Lift Shaft + Sealed Bulkhead
      // =======================================================================
      cps.push(g + 22);
      const wallX = g + 565;
      S.push([g, 456, 565, 99]); // Lower crypt corridor (g .. wallX)
      // Enclosing West Tower Pillar (open 226px archway, completely clear of lift) & East Upper Wall
      S.push([g + 46, -46, 44, 276]);
      S.push([g + 872, -46, 44, 162]);
      S.push([g + 46, -76, 870, 30]); // Overhead Tower Gallery Cornice (bottom -46)
      // Vertical lift + static half-step in open western atrium (completely clear of West Pillar & Story 2)
      S.push([g + 132, 372, 84, 20, g + 132, 372, 0, 58, 0.036, r() * 2]);
      S.push([g + 32, 378, 86, 18]); // Static step-up (456 -> 378 = 78px; 148px headroom below pillar)
      // Story 2 Covered Gallery Deck (headroom underneath: 456 - 346 = 110px)
      S.push([g + 222, 316, 343, 30]);
      // Solid Citadel Bulkhead blocking ground floor completely
      S.push([wallX, 224, 68, 331]);
      // Story 2 -> Story 3 step + High Sky-Bridge Roof over the bulkhead
      S.push([g + 345, 224, 110, 18]); // 316 -> 224 = 92px; 74px headroom underneath
      S.push([g + 485, 190, 425, 34]); // 224 -> 190 = 34px
      // Eastern terraced descent
      S.push([g + 910, 292, 145, 263]);
      S.push([g + 1055, 388, w - 1055, 167]);
      exitBridgeY = 388;

      if (i === 1 || i === 4) {
        // Bow-sensitive Crystal Target Gate sealing eastern terrace (crystal elevated out of melee reach)
        dr.push([g + 1190, -400, 34, 788, g + 1138, 224]);
        hazardAvoid.push({ x: g + 1170, pad: 120 });
      }

      if (i === 1) {
        // First Fountain of Life along the early-mid journey
        ch.push([g + 1085, 'h', 388]);
      }

      // Open Citadel Archway Lintel on Story 3 Roof
      const archX = g + 735;
      S.push([archX - 18, -76, 74, 120]); // Archway lintel (-76..44, joined cleanly to cornice)

      // Lower dead-end treasure crypt + upper story guards & spaced traps
      ch.push([g + 510, r() < 0.5 ? 'a' : 'b', 456]);
      en.push([groundEnemyType(0), g + 350, g + 260, g + 415, undefined, 456]); // Lower crypt patrol (clear of chest & spikes)
      en.push([groundEnemyType(1), g + 310, g + 238, g + 410, undefined, 316]); // Story 2 patrol
      en.push([groundEnemyType(2), g + 650, g + 595, g + 845, undefined, 190]); // Story 3 roof guard
      if (o.th === 2 || o.th === 3 || o.th === 6) {
        // Biome-varied elevated obstacle & guard overlook on Story 3
        S.push([g + 540, 118, 124, 20]);
      }
      if (i % 2 === 1) {
        fw.push({
          x: wallX - 2,
          y: 316 - 42,
          dir: -1,
          period: 175,
          offset: (i * 41) % 140,
          range: 120,
        });
      } else {
        wd.push({ x: wallX - 2, y: 316 - 34, dir: -1, period: 165, offset: (i * 51) % 100, speed: 6.2 });
      }
      pe.push([g + 1085, -18, 132, 0.052, r() * 3, pendPool[i % pendPool.length]]);
      gb.push({ x: g + 515, y: 190, w: 54, period: 145, offset: (i * 29) % 100 });
      cr.push({ x: g + 955, y: 196, w: 98, h: 22, delay: 40, respawn: 175 });
      const spX = findFlatHazardX(S, g + 140, g + 250, 56, g + 190, hazardAvoid);
      if (spX !== null) {
        sp.push([spX, 56]);
        hazardAvoid.push({ x: spX + 28, pad: 90 });
      }
      const fjX = findFlatHazardX(S, g + 1180, g + w - 45, 26, g + 1215, hazardAvoid);
      if (fjX !== null) fj.push([fjX + 13, 155, Math.round(r() * 80)]);
      orbs.push({ id: `orb-${o.seed}-${i}-step`, x: g + 400, y: 190, value: 1 });
      torches.push({ x: g + 165, y: 388, radius: 195 });
      torches.push({ x: g + 785, y: 152, radius: 205 });
      if (o.th === 5) {
        en.push(['a', g + 860, g + 805, g + 900, undefined, 190]);
      }
      if (o.th === 4 || o.th === 6) {
        S.push([g + 565, 102, 120, 22, g + 565, 102, 0, 12, 0.038, i]);
        lightning.push({ x: g + 645, topY: -120, groundY: 190, period: 185, offset: (i * 47) % 140, width: 44 });
      }
    } else if (i % 3 === 2) {
      // =======================================================================
      // MOTIF B: Descending Sunken Catacomb + Overhead Tiered Walkways + High Collapsible Bridge
      // =======================================================================
      cps.push(g + 22);
      useCollapsibleCol = true;
      const hasSunkenSecret = i === 2 && (o.th === 3 || o.th === 5) && secrets.length === 0;
      S.push([g, 404, 240, 151]); // Elevated entry terrace (404)
      S.push(...buildStaircase(g + 240, 404, 496, 3, 40)); // Descend into sunken crypt
      if (hasSunkenSecret) {
        S.push([g + 360, 496, 104, 148]); // Western sunken floor & crypt west wall (no overlap!)
        cr.push({ x: g + 526, y: 496, w: 80, h: 22, delay: 30, respawn: 150 }); // Fragile crypt hatch!
        S.push([g + 608, 496, 172, 22]); // Secret crypt roof slab (ceiling y=518 -> floor y=596, 78px clearance)
        S.push([g + 464, 596, 316, 48]); // Deep Sunken Secret Crypt Gauntlet floor (y=596, safe above pit threshold 655)
        S.push([g + 464, 544, 38, 100]); // Solid open-shaft escape plinth (596 -> 544 -> 496, zero overhang trap!)
        gb.push({ x: g + 558, y: 596, w: 50, period: 145, offset: 25 });
        wd.push({ x: g + 776, y: 596 - 30, dir: -1, period: 152, offset: 20, speed: 6.4 });
        secrets.push({
          id: `sec-${o.seed}-${i}`,
          relicId: targetRelic.id,
          entranceX: g + 566,
          entranceY: 496,
          chestX: g + 686,
          chestY: 596,
          hintFa: 'سرداب پنهان و تله‌گذاری‌شده در زیر پاهای توست — از دریچهٔ شکننده فرود آی',
          kind: 'sunken_crypt',
        });
      } else {
        S.push([g + 360, 496, 420, 88]); // Sunken floor (360..780)
      }
      // Climb out of sunken floor onto Tier 2 & Tier 3 catwalks
      S.push([g + 585, 412, 120, 18]); // 496 -> 412 = 84px step (66px headroom underneath)
      S.push([g + 400, 342, 165, 28]); // 412 -> 342 = 70px
      S.push([g + 266, 340, 94, 20]); // Smooth shortcut bridge from entry staircase to Tier 2 (67px headroom above stair)
      S.push([g + 590, 262, 186, 28]); // 342 -> 262 = 80px Story 3 catwalk (cleanly clears 780 wall)
      S.push([g + 620, 164, 165, 24]); // Story 4 bonus overlook (262 -> 164 = 98px, 74px headroom)
      // Solid Eastern Citadel Wall sealing sunken crypt at g+780 -> Elevated High Battlement!
      S.push([g + 780, 306, w - 780, 249]); // Solid upper terrace at y = 306!
      exitBridgeY = 306;

      // Collapsible Citadel Column at far edge of y=306 battlement -> drops elevated sky-bridge over chasm!
      const colX = g + w - 46;
      const gapNext = 240;
      const colSpan = 10 + gapNext + 46;
      cc.push({
        id: `cc-${o.seed}-${i}`,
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

      ch.push([g + 412, r() < 0.5 ? 'a' : 'b', 496]); // Sunken floor chest (clear of stairs & spikes)
      en.push([groundEnemyType(1), g + 675, g + 605, g + 760, undefined, 262]); // Story 3 catwalk guard
      const bMinX = g + 815;
      const bMaxX = colX - 52;
      en.push([o.th >= 4 ? 'b' : groundEnemyType(0), g + 875, bMinX, bMaxX, undefined, 306]); // High battlement vanguard
      en.push([groundEnemyType(2), g + 950, bMinX, bMaxX, undefined, 306]); // High battlement flanker
      en.push([o.th >= 5 ? 'm' : 'a', Math.min(bMaxX - 18, g + 1020), bMinX, bMaxX, undefined, 306]); // Ranged skirmisher
      if (i === 5 || o.th >= 3) {
        en.push([o.th >= 4 ? 'k' : groundEnemyType(1), Math.min(bMaxX - 8, g + 1075), bMinX, bMaxX, undefined, 306]);
      }
      if (i === 2 || i === 5) {
        combatGates.push({
          id: `cg-${o.seed}-${i}`,
          x: colX - 38,
          y: 306,
          arenaMinX: g + 810,
          arenaMaxX: colX - 42,
          title: i === 2 ? 'دروازهٔ باروی میانی' : 'دروازهٔ گذرگاه پایانی',
        });
      }
      if (r() < 0.65) en.push(['w', g + 620, g + 420, g + 860]);

      const spX = hasSunkenSecret ? null : findFlatHazardX(S, g + 530, g + 740, 58, g + 585, hazardAvoid);
      if (spX !== null) {
        sp.push([spX, 58]);
        hazardAvoid.push({ x: spX + 29, pad: 95 });
      }
      fr.push({
        x: g + 505,
        y: 342 - 125,
        r: 62,
        spd: 0.034 + (o.th % 2) * 0.006,
        arms: 3,
      });
      gb.push({ x: g + 820, y: 306, w: 52, period: 146, offset: (i * 41) % 100 });
      cr.push({ x: g + 445, y: 245, w: 102, h: 22, delay: 40, respawn: 175 });
      if (i === 5) {
        orbs.push({ id: `orb-${o.seed}-${i}-tier2`, x: g + 482, y: 308, value: 1 });
      } else {
        orbs.push({ id: `orb-${o.seed}-${i}-loft`, x: g + 700, y: 130, value: 1 });
      }
      torches.push({ x: g + 410, y: 422, radius: 195 });
      torches.push({ x: g + 885, y: 268, radius: 200 });
      if (o.th === 4 || o.th === 6) {
        lightning.push({ x: g + 920, topY: -120, groundY: 306, period: 170, offset: (i * 53) % 130, width: 44 });
      }
    } else {
      // =======================================================================
      // MOTIF C: 4-Story Enclosed Watchtower & Secret Sky Trap Tower
      // =======================================================================
      cps.push(g + 22);
      const towerCoreX = g + 545;
      S.push([g, 456, 545, 99]); // Ground courtyard up to tower base
      S.push([g + 78, -50, 44, 300]); // West Watchtower Pillar (bottom 250 -> 206px open archway!)
      S.push([g + 78, -80, 348, 30]); // West Watchtower Cornice Roof
      S.push([towerCoreX, 252, 74, 303]); // Solid Watchtower Core blocking ground floor (flush under 252)!
      // 3-Tier Zigzag Tower Ascent inside enclosed walls
      S.push([g + 370, 376, 128, 20]); // Story 1.5 (456 -> 376 = 80px; 60px headroom underneath)
      S.push([g + 215, 302, 132, 24]); // Story 2 (376 -> 302 = 74px)
      S.push([g + 380, 218, 495, 34]); // Story 3 Aqueduct Bridge (302 -> 218 = 84px)
      S.push([g + 560, 120, 175, 24]); // Story 4 Crown Lookout (218 -> 120 = 98px, 74px headroom)
      if (i === 3 && secrets.length === 0) {
        // 4-Story Enclosed Secret Sky Trap Tower above Crown Lookout!
        S.push([g + 426, -275, 42, 321]); // West Secret Tower Wall (bottom 46 -> 74px entry above 120!)
        S.push([g + 894, -275, 42, 321]); // East Secret Tower Wall (bottom 46 -> open above 218!)
        S.push([g + 426, -305, 510, 30]); // High Citadel Tower Roof Cap (bottom -275)
        cr.push({ x: g + 482, y: 58, w: 76, h: 22, delay: 34, respawn: 160 }); // Entry crumbling rung
        S.push([g + 585, 14, 150, 22]); // Secret Floor 2 (58 -> 14 = 44px)
        S.push([g + 468, -56, 114, 22]); // Secret Floor 3 (14 -> -56 = 70px; no horizontal overlap)
        cr.push({ x: g + 622, y: -74, w: 78, h: 20, delay: 32, respawn: 160 }); // Gap crumbling bridge (clean jump to 724!)
        S.push([g + 724, -124, 168, 28]); // Secret Floor 4 Golden Treasure Chamber (-74 -> -124 = 50px)
        gb.push({ x: g + 635, y: 14, w: 48, period: 142, offset: 25 });
        gb.push({ x: g + 742, y: -124, w: 46, period: 138, offset: 60 });
        wd.push({ x: g + 470, y: -56 - 30, dir: 1, period: 158, offset: 75, speed: 6.2 });
        fw.push({ x: g + 892, y: 14 - 42, dir: -1, period: 165, offset: 35, range: 132 });
        secrets.push({
          id: `sec-${o.seed}-${i}`,
          relicId: targetRelic.id,
          entranceX: g + 640,
          entranceY: 120,
          chestX: g + 848,
          chestY: -124,
          hintFa: 'برج مخفی چهارطبقه و پر از تله بر فراز دیده‌بان قرار دارد — بالا بتاز',
          kind: 'high_vault',
        });
      }
      // Solid Eastern Terraces descending from Aqueduct
      S.push([g + 875, 304, 145, 251]);
      S.push([g + 1020, 396, w - 1020, 159]);
      exitBridgeY = 396;

      if (i !== 3) ch.push([g + 648, 'b', 120]); // When i===3, Crown Lookout holds Ancient Shard 2 cleanly!
      if (i === 3) {
        // Second Fountain of Life before the third Guardian gate arena
        ch.push([g + 1065, 'h', 396]);
        const cMinX = g + 1110;
        const cMaxX = g + w - 54;
        en.push([groundEnemyType(1), g + 1165, cMinX, cMaxX, undefined, 396]);
        en.push([o.th >= 3 ? 'k' : 's', g + 1255, cMinX, cMaxX, undefined, 396]);
        en.push([o.th >= 4 ? 'm' : 'a', Math.min(cMaxX - 16, g + 1345), cMinX, cMaxX, undefined, 396]);
        if (o.th >= 4) {
          en.push([groundEnemyType(2), g + 1215, cMinX, cMaxX, undefined, 396]);
        }
        combatGates.push({
          id: `cg-${o.seed}-3`,
          x: g + w - 42,
          y: 396,
          arenaMinX: g + 1105,
          arenaMaxX: g + w - 46,
          title: 'دروازهٔ دیده‌بان دژ',
        });
      } else {
        ch.push([g + 945, 'a', 304]);
      }
      en.push([groundEnemyType(0), g + 405, g + 325, towerCoreX - 30, undefined, 456]);
      en.push([groundEnemyType(1), g + 625, g + 545, g + 735, undefined, 218]); // Aqueduct bridge sentinel
      pe.push([g + 1085, 46, 128, 0.045, r() * 3, pendPool[(i + 1) % pendPool.length]]);
      gb.push({ x: g + 440, y: 218, w: 54, period: 142, offset: 40 });
      cr.push({ x: g + 895, y: 196, w: 98, h: 22, delay: 38, respawn: 170 });
      fr.push({
        x: g + 755,
        y: 218 - 110,
        r: 58,
        spd: -0.036,
        arms: 3,
      });
      if (i % 2 === 0) {
        fw.push({
          x: towerCoreX - 2,
          y: 456 - 44,
          dir: -1,
          period: 165,
          offset: (i * 53) % 140,
          range: 120,
        });
      } else {
        wd.push({ x: towerCoreX - 2, y: 456 - 34, dir: -1, period: 162, offset: 70, speed: 6.2 });
      }
      const spX = findFlatHazardX(S, g + 165, g + 295, 54, g + 225, hazardAvoid);
      if (spX !== null) sp.push([spX, 54]);
      orbs.push({ id: `orb-${o.seed}-${i}-tier2`, x: g + 280, y: 268, value: 1 });
      torches.push({ x: g + 145, y: 388, radius: 195 });
      torches.push({ x: g + 715, y: 178, radius: 205 });
      if (o.th === 5) {
        en.push(['a', g + 810, g + 755, g + 860, undefined, 218]);
      }
      if (o.th === 4 || o.th === 6) {
        S.push([g + 775, 118, 128, 22, g + 775, 118, 0, 12, 0.042, i * 0.7]);
        lightning.push({ x: g + 645, topY: -120, groundY: 218, period: 180, offset: (i * 61) % 140, width: 42 });
      }
    }

    // Gap & Moving Lift crossing to next landmass (unless collapsed column creates the bridge)
    x = g + w;
    const gap = useCollapsibleCol ? 240 : 210 + Math.round(r() * 45);
    if (!useCollapsibleCol) {
      const nextEntryY = fin ? 418 : (i + 1) % 3 === 2 ? 404 : 456;
      const mx = x + gap / 2 - 52;
      const my = Math.min(exitBridgeY, nextEntryY) - 24;
      const hz = r() < 0.5;
      S.push([mx, my, 104, 20, mx, my, hz ? 64 : 0, hz ? 0 : 48, 0.034, r() * 3]);
    }
    x += gap;
    i++;
    if (fin) break;
  }

  // Final Pre-Boss Sanctuary (3D Puzzle Gate -> Stepped Gatehouse -> Boss Arena -> Exit Brazier)
  const g = x;
  const w = o.len - g;
  const approachY = 418;
  S.push([g, approachY, 370, GY + 95 - approachY]);
  // Mini 2-tier Gatehouse right after the Puzzle Gate so even final stretch has verticality!
  S.push([g + 370, 290, 62, 265]); // Solid Sanctuary Wall at g+370
  S.push([g + 260, 338, 90, 18]); // Step-up after puzzle (418 -> 338 = 80px; 62px headroom underneath)
  S.push([g + 350, 268, 175, 30]); // Overpass bridge over wall (338 -> 268 = 70px)
  S.push([g + 525, 344, 95, 211]); // Eastern step down
  S.push(...buildStaircase(g + 620, 344, GY, 4, 38));
  S.push([g + 772, GY, Math.max(820, w - 772), 95]);
  cps.push(g + 24);
  const puzzleX = g + 205;

  const arenaMid = o.len - 820;
  S.push([arenaMid - 270, GY - 64, 128, 64]);
  S.push([arenaMid + 142, GY - 64, 128, 64]);
  S.push([arenaMid - 88, GY - 152, 176, 26]);

  if (o.boss !== undefined) {
    boss = [o.len - 820, Math.max(g + 790, o.len - 1280), o.len - 340, o.boss];
  } else {
    en.push(['b', o.len - 700, o.len - 1000, o.len - 400, 1]);
  }
  en.push([o.types[0], g + 950, g + 905, Math.min(o.len - 980, g + 1045)]);
  ch.push([g + 435, 'b', 268]);
  ch.push([g + 805, 'h', GY]);

  const abList: Array<[number, number, AbilityKey]> = (o.ab || []).map(([ax, ay, ak]) => [
    ax,
    ay >= 400 ? getGroundYAt(S, ax) - 30 : ay,
    ak,
  ]);

  if (o.th === 4 || o.th === 6) {
    lightning.push({ x: o.len - 980, topY: -120, groundY: GY, period: 195, offset: 40, width: 46 });
    lightning.push({ x: o.len - 640, topY: -120, groundY: GY, period: 195, offset: 135, width: 46 });
  }
  torches.push({ x: g + 185, y: 374, radius: 200 });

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
    bw: [],
    cc,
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
    [400, 496, 480, 90], // Sunken Gatehouse Courtyard
    [350, -70, 660, 30], // Gatehouse Battlement Roof Cap connecting West & East Pillars cleanly
    [350, -40, 44, 320], // West Gatehouse Pillar (bottom 280 -> 180px grand archway, clear of Stele 240)
    [966, -40, 44, 210], // East Gatehouse Upper Pillar (bottom 170 -> 102px exit doorway over 272)
    [420, 428, 114, 68], // Left Carved Dais Step 1 (496 -> 428 = 68px; solid base, zero head-bonk)
    [545, 350, 125, 18], // Step 2 (428 -> 350 = 78px; open sky overhead, 128px floor clearance)
    [735, 420, 115, 18], // Wall-side rescue ledge (496 -> 420 = 76px; easy jump back to Step 2)
    [685, 272, 300, 32], // Story 3 Gatehouse Roof spanning over wall (350 -> 272 = 78px; open sky!)
    [880, 304, 68, 251], // Solid Palace Gatehouse Wall sealing lower courtyard (flush under 304)
    [565, 174, 150, 22], // Story 4 Crown Balcony (272 -> 174 = 98px, 76px headroom; Shard 1 at 645)
    [985, 344, 110, 211], // Eastern step down (344)
    [1095, 416, 485, 140], // Raised colonnade terrace (Mobed awaits at 1180)
    // (Chasm at 1580..1800 spanned by cc-0-bridge1 at x=1534!)

    // Section 2 (1800..2980): Western Colonnade -> Ziggurat Tower & Enclosed 4-Story Secret Trap Tower
    [1800, GY, 440, 95], // WJ orb at 1840
    [1860, -70, 140, 30], // Ziggurat Gatehouse Roof Cap joining Secret Tower at 2000
    [1860, -40, 44, 300], // West Ziggurat Pillar (bottom 260 -> 200px open archway)
    [2030, 378, 124, 18], // Step 1 (460 -> 378 = 82px; 64px headroom)
    [1910, 308, 114, 26], // Step 2 (378 -> 308 = 70px)
    [2040, 232, 415, 34], // Story 3 Ziggurat Roof (DJ pickup at 2290, 200!)
    // Enclosed 4-Story Secret Sky Citadel above Ziggurat Roof (x=2000..2472, y=-225..160)
    [2000, -195, 42, 355], // West Secret Tower Wall (bottom 160 -> 72px entry above 232)
    [2430, -195, 42, 355], // East Secret Tower Wall (bottom 160 -> 72px entry above 232)
    [2000, -225, 472, 30], // Secret Tower Roof Cap (bottom -195 -> 93px headroom above -102!)
    [2105, 108, 152, 22], // Secret Story 2 (cr 2315,154 -> 108 = 46px)
    [2275, 36, 145, 22], // Secret Story 3 (108 -> 36 = 72px)
    [2048, -32, 148, 22], // Secret Story 3.5 (36 -> -32 = 68px)
    [2284, -102, 146, 26], // Secret Story 4 Golden Relic Hall (cr 2204,-62 -> -102 = 40px)
    [2240, 266, 68, 289], // Solid Ziggurat Wall sealing lower corridor!
    [2455, 320, 145, 235], // Eastern step down
    [2600, 408, 380, 148], // Lower eastern plaza

    // Vertical elevator lift over chasm (2980..3200)
    [3035, 392, 110, 20, 3035, 392, 0, 56, 0.038, 1.2],

    // Section 3 (3200..4620): Farnbagh Sunken Atrium -> Mandatory 2-Story Overpass to Crystal Door
    [3200, GY, 240, 95],
    ...buildStaircase(3440, GY, 494, 2, 40),
    [3520, 494, 460, 90], // Sunken plaza (Farnbagh Altar at 3580; Bow pickup at 3700)
    [3560, 410, 122, 18], // Climb up (494 -> 410 = 84px; 66px headroom)
    [3720, 338, 130, 26], // Story 2 (410 -> 338 = 72px)
    [3885, 260, 265, 32], // Story 3 Palace Balcony (338 -> 260 = 78px)
    [3980, 292, 68, 263], // Solid Temple Wall sealing sunken plaza at 3980!
    [4150, 396, 470, 160], // High eastern terrace (Crystal Door at 4260, target at 4210, 344)

    // Moving bridge over chasm (4620..4840) — bounds strictly inside chasm
    [4682, 402, 105, 20, 4682, 402, 46, 0, 0.03, 0],

    // Section 4 (4840..6260): Royal Cliffs & Multi-Tier Sky Aqueduct
    [4840, GY, 440, 95], // Stele 2 at 4920
    [5080, 376, 125, 18], // Step 1 (66px headroom)
    [4930, 304, 128, 26], // Step 2 zigzag
    [5095, 226, 470, 34], // Story 3 Sky Aqueduct (226; Dash Gate bw-0-dash at 5440!)
    [5422, -40, 72, 126], // Archway lintel above Section 4 Dash Gate (-40..86)
    [5280, 260, 72, 295], // Solid Cliff Wall sealing bottom corridor!
    [5215, 126, 175, 24], // Story 4 Crown Perch (76px headroom & clear of bw-0-dash at 5440!)
    [5565, 314, 155, 241], // Eastern terrace step
    [5720, 442, 540, 115], // Lower eastern terrace -> cc-0-bridge2 at 6212
    // (Chasm at 6260..6480 spanned when collapsing cc-0-bridge2 at x=6212!)

    // Section 5 (6480..7920): Sunken Fire Crypt & 3-Story Zigzag Catacomb
    [6480, GY, 240, 95],
    ...buildStaircase(6720, GY, 496, 2, 40),
    [6800, 496, 440, 90], // Subterranean fire-jet trench
    [6890, 410, 125, 18], // Climb step 1 (496 -> 410 = 86px; 68px headroom)
    [6720, 336, 140, 26], // Story 2 zigzag (410 -> 336 = 74px)
    [6895, 252, 430, 32], // Story 3 Sky Catwalk over sealed trench (336 -> 252 = 84px)
    [7240, 284, 68, 271], // Solid Vault Wall sealing trench at 7240!
    [7325, 334, 155, 221], // Step down
    [7480, 408, 440, 148], // Eastern crypt landing

    // Moving stone lift across chasm (7920..8160)
    [7985, 396, 110, 20, 7985, 396, 0, 52, 0.036, 0.5],

    // Section 6 (8160..9620): Twin Guard Watchtowers & Elevated Dash Gauntlet
    [8160, GY, 460, 95],
    [8380, 376, 126, 18], // Step 1 (66px headroom)
    [8220, 304, 134, 26], // Step 2
    [8390, 224, 520, 34], // Story 3 Watchtower Skyway (Dash Gate bw-0-dash2 on top at x=8720!)
    [8620, 258, 70, 297], // Solid Watchtower Base sealing lower path!
    [8702, -40, 74, 124], // Archway lintel above elevated Dash Gate (-40..84)
    [8440, 126, 175, 24], // Story 4 Crown Lookout (74px headroom; Shard 3 at 8495!)
    [8910, 314, 150, 241],
    [9060, 404, 210, 152],
    ...buildStaircase(9270, 404, GY, 2, 40),
    [9350, GY, 270, 95], // Stele 3 at 9440

    // Moving bridge to Finale Sanctuary (9620..9840) — bounds strictly inside chasm
    [9680, 412, 105, 20, 9680, 412, 46, 0, 0.032, 0],

    // Section 7 (9840..11800): 3D Puzzle Sanctuary -> Stepped Gatehouse -> Div-e Sepid Arena
    [9840, GY, 420, 95], // Puzzle Gate at 9980
    [10260, 314, 64, 241], // Solid Sanctuary Wall sealing ground past puzzle (flush under 314)!
    [10065, 376, 120, 18], // Step 1 (460 -> 376 = 84px; 50px horizontal clearance to Gatehouse Roof!)
    [10235, 282, 245, 32], // Elevated Gatehouse Roof (Heavy Gate bw-0-heavy at 10360; 376 -> 282 = 94px!)
    [10342, -40, 74, 162], // Archway lintel (-40..122)
    [10480, 360, 130, 195], // Step down to Arena
    [10610, GY, 1190, 95], // Grand Boss Arena (10620..11460) + Exit Brazier
    [10680, GY - 64, 128, 64], // Left flanking altar
    [11160, GY - 64, 128, 64], // Right flanking altar
    [10910, GY - 152, 185, 26], // Center sky-slab
  ],
  sp: [
    [570, 52],
    [2110, 58],
    [3345, 56],
    [5810, 60],
    [7010, 56],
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
    ['s', 820, 770, 895, undefined, 272], // Story 3 Gatehouse roof guard!
    ['s', 1300, 1245, 1488, undefined, 416],
    ['s', 1385, 1245, 1488, undefined, 416],
    ['a', 1455, 1245, 1488, undefined, 416],
    ['a', 2390, 2345, 2440, undefined, 232], // Story 3 Ziggurat roof archer!
    ['s', 2740, 2610, 2935, undefined, 408],
    ['s', 2845, 2610, 2935, undefined, 408],
    ['a', 2905, 2610, 2935, undefined, 408],
    ['s', 3855, 3760, 3955, undefined, 494],
    ['x', 4360, 4290, 4560],
    ['w', 3890, 3780, 4180],
    ['s', 5060, 4940, 5240],
    ['b', 5360, 5120, 5540, undefined, 226], // Story 3 Sky Aqueduct brute!
    ['w', 5400, 5050, 5840],
    ['s', 6580, 6500, 6700],
    ['a', 7225, 7175, 7295, undefined, 252], // Story 3 Catwalk archer!
    ['s', 7560, 7490, 7855, undefined, 408],
    ['b', 7690, 7490, 7855, undefined, 408],
    ['a', 7815, 7490, 7855, undefined, 408],
    ['s', 8440, 8280, 8590],
    ['x', 8575, 8515, 8685, undefined, 224], // Story 3 Watchtower guard!
    ['a', 8840, 8780, 8895, undefined, 224],
    ['s', 9170, 9100, 9260, undefined, 404],
    ['b', 9370, 9355, 9480, undefined, GY],
    ['s', 9420, 9355, 9480, undefined, GY],
    ['a', 9460, 9355, 9480, undefined, GY],
  ],
  boss: [10950, 10620, 11460, 0],
  pe: [
    [1410, 120, 178, 0.038, 0, 'mace'],
    [4055, 26, 196, 0.042, 1, 'boulder'],
    [5970, 176, 180, 0.046, 2, 'mace'],
    [7085, 24, 190, 0.045, 1, 'log'],
    [8970, 32, 136, 0.046, 0, 'boulder'],
  ],
  fj: [
    [2690, 185, 40],
    [4450, 145, 70],
  ],
  fw: [
    { x: 2238, y: GY - 48, dir: -1, period: 180, offset: 20, range: 135 },
    { x: 2428, y: 40 - 32, dir: -1, period: 162, offset: 25, range: 130 },
    { x: 8618, y: GY - 48, dir: -1, period: 170, offset: 40, range: 140 },
  ],
  fr: [
    { x: 4380, y: 396 - 125, r: 62, spd: 0.032, arms: 3 },
    { x: 7650, y: 408 - 135, r: 64, spd: 0.036, arms: 3 },
  ],
  gb: [
    { x: 705, y: 272, w: 52, period: 155, offset: 20 },
    { x: 2090, y: 232, w: 54, period: 148, offset: 60 },
    { x: 2130, y: 108, w: 48, period: 144, offset: 20 },
    { x: 2310, y: 36, w: 48, period: 140, offset: 50 },
    { x: 5150, y: 226, w: 56, period: 145, offset: 15 },
    { x: 6930, y: 252, w: 54, period: 150, offset: 45 },
    { x: 8420, y: 224, w: 54, period: 142, offset: 30 },
  ],
  cr: [
    { x: 1030, y: 266, w: 92, h: 20, delay: 40, respawn: 170 },
    { x: 2315, y: 154, w: 96, h: 22, delay: 40, respawn: 175 },
    { x: 2204, y: -62, w: 66, h: 20, delay: 32, respawn: 160 },
    { x: 5605, y: 202, w: 96, h: 22, delay: 38, respawn: 170 },
    { x: 8935, y: 208, w: 96, h: 22, delay: 38, respawn: 175 },
  ],
  wd: [
    { x: 878, y: 496 - 34, dir: -1, period: 165, offset: 35, speed: 6.2 },
    { x: 2042, y: 108 - 30, dir: 1, period: 148, offset: 25, speed: 6.4 },
    { x: 2042, y: -32 - 30, dir: 1, period: 158, offset: 70, speed: 6.2 },
    { x: 3978, y: 494 - 34, dir: -1, period: 150, offset: 60, speed: 6.6 },
    { x: 5278, y: GY - 34, dir: -1, period: 160, offset: 20, speed: 6.4 },
    { x: 7238, y: 496 - 34, dir: -1, period: 145, offset: 50, speed: 6.7 },
  ],
  bw: [],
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
    [790, 'a', 420],
    [2735, 'h', 408],
    [3250, 'b', 460],
    [6010, 'h', 442],
    [6110, 'a', 442],
    [7530, 'b', 408],
    [9100, 'a', 404],
    [10545, 'h', 360],
  ],
  combatGates: [
    { id: 'cg-0-0', x: 1500, y: 416, arenaMinX: 1245, arenaMaxX: 1495, title: 'دروازهٔ نخست پارسه' },
    { id: 'cg-0-1', x: 2945, y: 408, arenaMinX: 2600, arenaMaxX: 2942, title: 'دروازهٔ حیاط پارسه' },
    { id: 'cg-0-2', x: 7875, y: 408, arenaMinX: 7480, arenaMaxX: 7870, title: 'دروازهٔ سرداب نگهبانان' },
    { id: 'cg-0-3', x: 9492, y: GY, arenaMinX: 9080, arenaMaxX: 9488, title: 'دروازهٔ پل پایانی' },
  ],
  ab: [
    [1860, 430, 'wj'],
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
      entranceX: 2330,
      entranceY: 232,
      chestX: 2385,
      chestY: -102,
      hintFa: 'برج مخفی چهارطبقه بر فراز زیگورات با لرزش سنگ‌ها و تله‌های باستانی نهفته است',
      kind: 'high_vault',
    },
  ],
  orbs: [
    { id: 'orb-0-1', x: 605, y: 316, value: 1 },
    { id: 'orb-0-2', x: 2172, y: -66, value: 1 },
    { id: 'orb-0-3', x: 3915, y: 226, value: 1 },
    { id: 'orb-0-4', x: 5000, y: 270, value: 1 },
    { id: 'orb-0-5', x: 6790, y: 302, value: 1 },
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
    [100, -70, 610, 30], // Ice Gatehouse Roof Cap
    [100, -40, 44, 290], // West Ice Pillar (bottom 250 -> 210px open archway)
    [480, 262, 68, 293], // Solid Glacial Wall sealing valley floor at 480 (flush under 262)!
    [285, 378, 125, 18], // Step 1 (460 -> 378 = 82px; zero overhead overlap!)
    [165, 306, 112, 24], // Step 2 zigzag (378 -> 306 = 72px; clear of Step 1 & West Pillar)
    [290, 230, 420, 32], // Story 3 Frozen Aqueduct over wall (306 -> 230 = 76px)
    [420, 132, 165, 24], // Story 4 Peak Shelf (74px headroom; Shard 1 at 470!)
    [710, 328, 130, 227], // Eastern descent terrace
    [840, 420, 520, 136], // Mehrnaz's Ridge (Mehrnaz at 1020)
    // (Chasm at 1360..1580 spanned by cc-3-bridge1 at x=1312)

    // Section 2 (1580..2680): Mountain Pass -> Over-Under Ice Vault & Enclosed 4-Story Secret Ice Tower
    [1580, GY, 540, 95],
    [1596, -70, 399, 30], // Pass Tower Roof Cap joining Secret Ice Tower at 1995
    [1596, -40, 44, 290], // West Pass Pillar (bottom 250 -> 210px doorway!)
    [2120, 222, 68, 333], // Solid Ice Fortress Wall sealing lower pass at 2120!
    [1720, 374, 84, 18, 1720, 374, 0, 62, 0.038, 0.2], // Vertical lift (clear of Story 2 overhang)
    [1644, 378, 72, 18], // Static half-step (clear of West Pillar & lift)
    [1810, 318, 310, 30], // Story 2 Ice Gallery (headroom underneath: 460 - 348 = 112px)
    [1945, 226, 110, 18], // Step to Story 3 (74px headroom)
    [2075, 188, 325, 34], // Story 3 Mountain Rampart
    // Enclosed 4-Story Secret Ice Tower above Mountain Rampart (x=1995..2455, y=-260..116)
    [1995, -230, 42, 346], // West Ice Spire Wall (bottom 116 -> 72px doorway above 188!)
    [2413, -230, 42, 346], // East Ice Spire Wall (bottom 116 -> 72px doorway above 188!)
    [1995, -260, 460, 30], // Ice Spire Roof Cap (bottom -230)
    [2105, 92, 145, 22], // Secret Floor 2 (188 - 114 = 74px headroom above Rampart!)
    [2265, 20, 140, 22], // Secret Floor 3 (92 -> 20 = 72px)
    [2042, -116, 182, 28], // Secret Floor 4 Kiani Crown Ice Vault! (-46 -> -116 = 70px)
    [2400, 300, 125, 255],
    [2525, 410, 155, 145],

    // Section 3 (2780..3740): Alpine Cliffs -> 3-Tier Switchback Tower & Crystal Door
    [2780, 430, 360, 126],
    [3140, 232, 68, 323], // Solid Peak Wall blocking ground at 3140!
    [2930, 348, 120, 18], // Step 1 (430 -> 348 = 82px; 64px headroom)
    [2790, 282, 125, 24], // Step 2 zigzag (348 -> 282 = 66px)
    [2950, 206, 405, 32], // Story 3 Summit Bridge (Heavy Gate bw-3-heavy at 3220)
    [3202, -40, 74, 106], // Lintel above Heavy Gate (-40..66)
    [3010, 108, 165, 24], // Story 4 Simorgh Perch (74px headroom & clear of bw-3-heavy!)
    [3355, 294, 130, 261],
    [3485, 366, 255, 190], // Crystal Door at 3600

    [3795, 382, 105, 20, 3795, 382, 0, 62, 0.045, 0],

    // Section 4 (3960..5020): Star-Mirror Ridge (Mehrnaz Relic at 4120) & Twin-Story Sanctuary
    [3960, 444, 440, 112], // Mehrnaz Mirror terrace (relicX 4120!)
    [4400, 252, 68, 303], // Solid Ridge Wall at 4400!
    [4220, 362, 118, 18], // Step 1 (444 -> 362 = 82px; 64px headroom)
    [4075, 294, 125, 24], // Step 2 (362 -> 294 = 68px)
    [4240, 222, 415, 30], // Story 3 Starlight Bridge
    [4655, 314, 145, 241],
    [4800, 396, 220, 160],

    [5068, 396, 105, 20, 5068, 396, 38, 0, 0.03, 1],

    // Section 5 (5220..6320): Descending Glacial Gorge & High Collapsible Bridge Tower
    [5220, 404, 240, 151],
    ...buildStaircase(5460, 404, 492, 2, 40),
    [5540, 492, 400, 92], // Sunken ice trench
    [5715, 408, 120, 18], // Climb out step (66px headroom)
    [5530, 338, 160, 26], // Tier 2 walkway
    [5725, 260, 215, 28], // Tier 3 walkway (cleanly clears 5940 battlement!)
    [5940, 306, 380, 249], // High Battlement (y=306) sealing trench -> cc-3-bridge2 at 6272!
    // (Chasm at 6320..6560 spanned by cc-3-bridge2 at x=6272)

    // Section 6 (6560..7900): Frozen Two-Story Aqueduct & Dash Gate Tower
    [6560, 456, 520, 100],
    [7080, 224, 68, 331], // Solid Ice Wall sealing lower route!
    [6820, 374, 115, 18], // Step 1 (456 -> 374 = 82px; 64px headroom)
    [6670, 306, 128, 24], // Step 2 (374 -> 306 = 68px)
    [6835, 224, 490, 34], // Story 3 Frozen Aqueduct (Dash Gate bw-3-dash at 7140)
    [7122, -40, 74, 124], // Lintel flush atop Dash Gate (-40..84)
    [7325, 318, 155, 237],
    [7480, 412, 420, 144],

    [7960, 412, 105, 20, 7960, 412, 46, 0, 0.034, 0],

    // Section 7 (8120..9480): Blizzard Watchtowers & Sky Catwalks
    [8120, GY, 500, 95],
    [8620, 214, 70, 341], // Solid Watchtower Core!
    [8380, 376, 120, 18], // Step 1 (66px headroom)
    [8230, 300, 125, 24], // Step 2
    [8390, 214, 520, 34], // Story 3 Skyway (Dash Gate bw-3-dash2 at 8720)
    [8702, -40, 74, 114], // Lintel flush atop Dash Gate (-40..74)
    [8460, 116, 175, 24], // Story 4 Simorgh Wing Peak (74px headroom; Shard 3 at 8548!)
    [8910, 310, 155, 245],
    [9065, 404, 415, 152],

    [9540, 404, 105, 20, 9540, 404, 0, 54, 0.04, 1.4],

    // Section 8 (9700..10940): Simorgh Spire Ascent & Vaults
    [9700, 448, 440, 108],
    [10140, 236, 68, 319], // Solid Spire Wall!
    [9930, 366, 118, 18], // (64px headroom)
    [9780, 294, 128, 24],
    [9940, 216, 420, 34], // Story 3 Spire Bridge
    [10360, 324, 160, 231],
    [10520, 440, 420, 116], // Stele 2 at 10640 -> cc-3-bridge3 at 10892!
    // (Chasm at 10940..11160 spanned by cc-3-bridge3 at x=10892)

    // Section 9 (11160..13200): 3D Ice Crystal Puzzle Sanctuary -> Stepped Gate -> Bahman-Div Arena
    [11160, 424, 410, 132], // Puzzle Gate at 11290
    [11570, 304, 64, 251], // Solid Citadel Wall past puzzle (flush under 304)!
    [11405, 344, 115, 18], // Step up (424 -> 344 = 80px; 30px clear jump to 11550!)
    [11550, 272, 210, 32], // Elevated Ice Overpass
    [11760, 366, 110, 189],
    ...buildStaircase(11870, 366, GY, 3, 38),
    [11984, GY, 1216, 95], // Arena 12050..12860 & Exit 12980/13060
    [12080, GY - 64, 128, 64],
    [12620, GY - 64, 128, 64],
    [12340, GY - 152, 180, 26],
  ],
  sp: [
    [1910, 58],
    [2865, 52],
    [5640, 58],
    [6940, 56],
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
    ['a', 465, 390, 540, undefined, 230], // Story 3 Frozen Aqueduct archer!
    ['s', 1105, 1055, 1280, undefined, 420],
    ['b', 1190, 1055, 1280, undefined, 420],
    ['a', 1255, 1055, 1280, undefined, 420],
    ['s', 1960, 1835, 2095, undefined, 318], // Story 2 Ice Gallery guard!
    ['x', 2265, 2210, 2380, undefined, 188], // Story 3 Rampart bomber!
    ['w', 3010, 2850, 3380],
    ['s', 3035, 2975, 3115],
    ['a', 3100, 2975, 3200, undefined, 206],
    ['b', 4460, 4265, 4630, undefined, 222], // Story 3 Starlight Bridge brute!
    ['x', 4935, 4830, 5005],
    ['s', 5815, 5755, 5910, undefined, 492], // Sunken ice trench guard
    ['s', 6070, 6040, 6230, undefined, 306],
    ['a', 6135, 6040, 6230, undefined, 306], // High battlement archer
    ['k', 6195, 6040, 6230, undefined, 306],
    ['b', 6960, 6855, 7115, undefined, 224], // Story 3 Frozen Aqueduct brute
    ['s', 7555, 7490, 7860, undefined, 412],
    ['x', 7650, 7490, 7860, undefined, 412],
    ['k', 7750, 7490, 7860, undefined, 412],
    ['a', 7820, 7490, 7860, undefined, 412],
    ['s', 8450, 8260, 8590],
    ['b', 8585, 8525, 8695, undefined, 214], // Story 3 Watchtower brute
    ['a', 8840, 8780, 8895, undefined, 214],
    ['w', 10050, 9850, 10350],
    ['b', 10160, 9965, 10335, undefined, 216], // Story 3 Spire Bridge brute
    ['k', 10615, 10530, 10855, undefined, 440],
    ['b', 10690, 10530, 10855, undefined, 440],
    ['s', 10775, 10530, 10855, undefined, 440],
    ['a', 10828, 10530, 10855, undefined, 440],
  ],
  boss: [12420, 12050, 12860, 5],
  pe: [
    [762, 52, 140, 0.048, 0, 'boulder'],
    [1792, 154, 112, 0.048, 1, 'mace'],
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
    { x: 2411, y: 20 - 32, dir: -1, period: 158, offset: 40, range: 132 },
    { x: 7078, y: 456 - 48, dir: -1, period: 160, offset: 60, range: 140 },
    { x: 8618, y: GY - 48, dir: -1, period: 165, offset: 30, range: 140 },
  ],
  fr: [
    { x: 3305, y: 206 - 105, r: 58, spd: 0.036, arms: 3 },
    { x: 5850, y: 260 - 105, r: 62, spd: -0.038, arms: 3 },
  ],
  gb: [
    { x: 325, y: 230, w: 54, period: 150, offset: 15 },
    { x: 2105, y: 188, w: 54, period: 145, offset: 45 },
    { x: 2115, y: 92, w: 48, period: 140, offset: 25 },
    { x: 2165, y: -116, w: 48, period: 138, offset: 60 },
    { x: 4320, y: 222, w: 56, period: 145, offset: 70 },
    { x: 5975, y: 306, w: 54, period: 150, offset: 25 },
    { x: 8410, y: 214, w: 54, period: 142, offset: 60 },
    { x: 10030, y: 216, w: 54, period: 148, offset: 30 },
  ],
  cr: [
    { x: 720, y: 210, w: 96, h: 22, delay: 38, respawn: 170 },
    { x: 2295, y: 102, w: 82, h: 22, delay: 34, respawn: 165 },
    { x: 2232, y: -60, w: 78, h: 20, delay: 32, respawn: 160 },
    { x: 3365, y: 186, w: 98, h: 22, delay: 38, respawn: 170 },
    { x: 5975, y: 196, w: 102, h: 22, delay: 40, respawn: 175 },
    { x: 8930, y: 204, w: 98, h: 22, delay: 38, respawn: 170 },
  ],
  wd: [
    { x: 478, y: GY - 34, dir: -1, period: 150, offset: 30, speed: 6.5 },
    { x: 2118, y: 318 - 34, dir: -1, period: 148, offset: 55, speed: 6.6 },
    { x: 2038, y: 92 - 30, dir: 1, period: 144, offset: 20, speed: 6.5 },
    { x: 2411, y: -116 - 30, dir: -1, period: 152, offset: 65, speed: 6.6 },
    { x: 5938, y: 492 - 34, dir: -1, period: 152, offset: 20, speed: 6.5 },
  ],
  bw: [],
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
    [890, 'a', 420],
    [2585, 'h', 410],
    [3415, 'b', 294],
    [4010, 'a', 444],
    [6640, 'b', 456],
    [7770, 'h', 412],
    [9125, 'a', 404],
    [9735, 'h', 448],
    [11655, 'a', 272],
  ],
  combatGates: [
    { id: 'cg-3-1', x: 1292, y: 420, arenaMinX: 1045, arenaMaxX: 1288, title: 'دروازهٔ گذرگاه برفی' },
    { id: 'cg-3-mid', x: 6240, y: 306, arenaMinX: 6035, arenaMaxX: 6235, title: 'دروازهٔ گردنهٔ البرز' },
    { id: 'cg-3-2', x: 7875, y: 412, arenaMinX: 7480, arenaMaxX: 7870, title: 'دروازهٔ دیدهٔ یخین' },
    { id: 'cg-3-3', x: 10864, y: 440, arenaMinX: 10520, arenaMaxX: 10860, title: 'دروازهٔ قلهٔ بهمن‌دیو' },
  ],
  dr: [
    [3600, -400, 34, 766, 3545, 224],
    [4860, -400, 34, 796, 4815, 242],
  ],
  secrets: [
    {
      id: 'sec-alborz-3',
      relicId: 'relic-alborz-kiani-crown',
      entranceX: 2320,
      entranceY: 188,
      chestX: 2088,
      chestY: -116,
      hintFa: 'برج یخی مخفی چهارطبقه و پر از تله بر فراز باروهای البرز می‌لرزد',
      kind: 'high_vault',
    },
  ],
  orbs: [
    { id: 'orb-3-1', x: 220, y: 272, value: 1 },
    { id: 'orb-3-2', x: 2230, y: 58, value: 1 },
    { id: 'orb-3-3', x: 2852, y: 248, value: 1 },
    { id: 'orb-3-4', x: 4135, y: 260, value: 1 },
    { id: 'orb-3-5', x: 5610, y: 304, value: 1 },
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

const L1 = gen({
  th: 2,
  len: 12200,
  seed: 11,
  types: ['g', 's', 'g', 'w', 'a'],
  ab: [[320, 430, 'gz']],
  boss: 3,
  name: 'مرحله‌ی ۲: جنگل‌های هیرکانی',
  sub: 'مه، گرگ‌های سایه و نبرد با دیو اکوان',
});

const L2 = gen({
  th: 3,
  len: 12600,
  seed: 23,
  types: ['c', 's', 'x', 'c', 'b'],
  boss: 4,
  name: 'مرحله‌ی ۳: کویر لوت',
  sub: 'گرمای سوزان و نبرد با عقرب‌شاهِ سراب',
});

const L4 = gen({
  th: 4,
  len: 13600,
  seed: 37,
  types: ['k', 'm', 'b', 'w', 'x'],
  boss: 1,
  name: 'مرحله‌ی ۵: دماوند و کوه قاف',
  sub: 'ضحاک ماردوش در قله منتظر است',
});

const L5 = gen({
  th: 5,
  len: 14000,
  seed: 51,
  types: ['k', 'a', 'm', 'g', 'b'],
  boss: 6,
  name: 'مرحله‌ی ۶: دژ الموت و پاسارگاد',
  sub: 'برج‌های ابسیدین الموت و نبرد با سپهبد تاریک',
});

const L6 = gen({
  th: 6,
  len: 14600,
  seed: 67,
  types: ['k', 'm', 'c', 'b', 'g', 'w', 'x', 'a'],
  boss: 2,
  name: 'مرحله‌ی ۷: آشیانۀ سیمرغ و هگمتانه',
  sub: 'قلهٔ قاف، طوفان آذرخش و نبرد پایانی با اهریمن',
});

export const LEVELS: LevelDef[] = [L0, L1, L2, L3, L4, L5, L6];


// ---------------------------------------------------------------------------------------------
// Ladders, ropes and hanging pipes: placed automatically on every Khan from its platform layout.
// ---------------------------------------------------------------------------------------------
function solidHit(S: number[][], x: number, y: number, w: number, h: number): boolean {
  for (const s of S) {
    if (x < s[0] + s[2] && x + w > s[0] && y < s[1] + s[3] && y + h > s[1]) return true;
  }
  return false;
}

function buildClimbables(l: LevelDef): ClimbDef[] {
  const S = l.S;
  const out: ClimbDef[] = [];
  const sorted = S.filter((s) => s[2] >= 60 && s[3] >= 8 && s[1] > 60).sort((a, b) => a[0] - b[0]);
  const arena = l.boss ? [l.boss[1] - 40, l.boss[2] + 40] : null;
  const inArena = (x: number): boolean => !!arena && x > arena[0] && x < arena[1];
  const near = (x: number, k: string[], d: number): boolean => out.some((c) => k.includes(c.k) && Math.abs(c.x - x) < d);
  // ladders and ropes: connect elevated platforms with the floor below them
  let n = 0;
  for (const s of sorted) {
    if (n >= 5) break;
    const top = s[1];
    if (top < 150 || top > GY - 80 || s[2] < 80 || s[0] < 500) continue;
    for (const side of [-1, 1]) {
      const x = side < 0 ? s[0] - 15 : s[0] + s[2] + 15;
      if (inArena(x) || near(x, ['ladder', 'rope'], 420)) continue;
      const g = getGroundYAt(S, x);
      if (!hasWalkableGroundAt(S, x) || g - top < 80 || g - top > 340) continue;
      if (solidHit(S, x - 9, top + 4, 18, g - top - 8)) continue;
      out.push({ k: n % 2 === 0 ? 'ladder' : 'rope', x, y1: top, y2: g, exit: side < 0 ? 1 : -1 });
      n++;
      break;
    }
  }
  // pipes: bridge the gaps between neighbouring platforms (the hero hangs below and shimmies across)
  let pc = 0;
  for (let i = 0; i < sorted.length - 1 && pc < 3; i++) {
    const a = sorted[i];
    for (let j = i + 1; j < Math.min(sorted.length, i + 7); j++) {
      const b = sorted[j];
      const gap = b[0] - (a[0] + a[2]);
      if (gap < 110 || gap > 360 || Math.abs(a[1] - b[1]) > 40 || a[0] < 500) continue;
      const y1 = Math.min(a[1], b[1]) + 6;
      if (inArena(a[0] + a[2]) || near(a[0], ['pipe'], 520)) continue;
      if (solidHit(S, a[0] + a[2], y1 - 60, gap, 60)) continue; // headroom over the gap
      if (solidHit(S, a[0] + a[2], y1 + 4, gap, 62)) continue; // room to hang
      out.push({ k: 'pipe', x: a[0] + a[2] - 8, x2: b[0] + 8, y1, y2: y1 });
      pc++;
      break;
    }
  }
  return out;
}

LEVELS.forEach((l) => {
  l.climb = buildClimbables(l);
});
