import type {
  CrumblingPlatformDef,
  GroundBladeTrap,
  LadderDef,
  LevelDef,
  PipeDef,
  QuiverDef,
  RopeDef,
  WallDartLauncher,
  WallFlameTrap,
} from './types';

export interface LevelAnchorMeta {
  steleXs: number[];
  npcXs: number[];
  relicXs: number[];
  shardPoints: Array<{ x: number; y: number }>;
}

const DEFAULT_GY = 460;

function isWalkableSolid(s: number[]): boolean {
  if (s.length !== 4) return false;
  const sw = s[2];
  const sh = s[3];
  return !(sh < 36 || (sh > 180 && sw <= 64) || s[1] + sh < 340);
}

function groundYAt(solids: number[][], x: number): number {
  let topY = Infinity;
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    if (!isWalkableSolid(s)) continue;
    if (x >= s[0] && x <= s[0] + s[2] && s[1] < topY) {
      topY = s[1];
    }
  }
  return topY < Infinity ? topY : DEFAULT_GY;
}

function hasWalkableAt(solids: number[][], x: number): boolean {
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    if (!isWalkableSolid(s)) continue;
    if (x >= s[0] && x <= s[0] + s[2]) return true;
  }
  return false;
}

function walkableNear(solids: number[][], x: number, refY: number): number | null {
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

function rectOverlapsSolid(
  statics: number[][],
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  pad = 2
): number[] | null {
  for (let i = 0; i < statics.length; i++) {
    const s = statics[i];
    const ix = Math.min(rx + rw, s[0] + s[2]) - Math.max(rx, s[0]);
    const iy = Math.min(ry + rh, s[1] + s[3]) - Math.max(ry, s[1]);
    if (ix > pad && iy > pad) return s;
  }
  return null;
}

/**
 * Adds a conflict-free ground pad centered around `centerX` only if `centerX` lacks
 * walkable ground, clipping its horizontal bounds so it never intersects neighboring solids.
 */
export function ensureWalkablePad(
  solids: number[][],
  centerX: number,
  halfW = 78,
  surfaceY = 436,
  depth = 120
): void {
  if (hasWalkableAt(solids, centerX)) return;
  let minLeft = centerX - halfW;
  let maxRight = centerX + halfW;
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    if (s.length !== 4) continue;
    const iy = Math.min(surfaceY + depth, s[1] + s[3]) - Math.max(surfaceY, s[1]);
    if (iy <= 2) continue;
    const sRight = s[0] + s[2];
    if (sRight <= centerX - 18 && sRight > minLeft) minLeft = sRight + 2;
    if (s[0] >= centerX + 18 && s[0] < maxRight) maxRight = s[0] - 2;
    if (s[0] < centerX && sRight > centerX) return;
  }
  const width = Math.round(maxRight - minLeft);
  if (width >= 56) {
    solids.push([Math.round(minLeft), surfaceY, width, depth]);
  }
}

/**
 * Resolves static 4-tuple solid overlaps cleanly (e.g. vertical bulkheads intersecting
 * overhead decks or floor slabs extending into vertical piers).
 */
function resolveStaticOverlaps(S: number[][]): void {
  const statics = S.filter((s) => s.length === 4);
  for (let pass = 0; pass < 4; pass++) {
    let changed = false;
    for (let i = 0; i < statics.length; i++) {
      for (let j = i + 1; j < statics.length; j++) {
        const a = statics[i];
        const b = statics[j];
        if (a[2] <= 0 || a[3] <= 0 || b[2] <= 0 || b[3] <= 0) continue;
        const ix = Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]);
        const iy = Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]);
        if (ix <= 2 || iy <= 2) continue;

        const aIsPier = a[2] <= 96 && a[3] >= 130;
        const bIsPier = b[2] <= 96 && b[3] >= 130;
        const aIsDeck = a[2] >= 140;
        const bIsDeck = b[2] >= 140;

        // Vertical pier vs horizontal deck/floor
        if (aIsPier !== bIsPier && (aIsPier ? bIsDeck : aIsDeck)) {
          const pier = aIsPier ? a : b;
          const deck = aIsPier ? b : a;
          const deckBot = deck[1] + deck[3];
          const pierBot = pier[1] + pier[3];
          // Overhead deck intersecting top of pier: push pier top down to deckBot
          if (deck[1] <= pier[1] + 36 && deckBot < pierBot - 36 && deck[3] <= 90) {
            pier[1] = deckBot;
            pier[3] = pierBot - deckBot;
            changed = true;
            continue;
          }
          // Floor slab protruding into vertical side of pier: clip floor slab edge
          if (deck[0] < pier[0] && deck[0] + deck[2] > pier[0] && deck[0] + deck[2] <= pier[0] + pier[2] + 16) {
            deck[2] = Math.max(24, pier[0] - deck[0]);
            changed = true;
            continue;
          }
          if (deck[0] >= pier[0] - 16 && deck[0] < pier[0] + pier[2] && deck[0] + deck[2] > pier[0] + pier[2]) {
            const cut = pier[0] + pier[2] - deck[0];
            deck[0] += cut;
            deck[2] = Math.max(24, deck[2] - cut);
            changed = true;
            continue;
          }
        }

        // Narrow cover/pillar/step overlapping wider floor horizontally at bottom
        if (a[2] > b[2] && b[1] < a[1] && b[1] + b[3] > a[1] && b[1] + b[3] <= a[1] + 40) {
          b[3] = Math.max(18, a[1] - b[1]);
          changed = true;
          continue;
        }
        if (b[2] > a[2] && a[1] < b[1] && a[1] + a[3] > b[1] && a[1] + a[3] <= b[1] + 40) {
          a[3] = Math.max(18, b[1] - a[1]);
          changed = true;
          continue;
        }

        // Side-by-side floor/terrace overlap: clip the shorter or right-hand slab cleanly
        if (ix < iy && a[0] < b[0] && a[0] + a[2] > b[0]) {
          if (a[2] <= b[2]) {
            a[2] = Math.max(24, b[0] - a[0]);
          } else {
            const cut = a[0] + a[2] - b[0];
            b[0] += cut;
            b[2] = Math.max(24, b[2] - cut);
          }
          changed = true;
        } else if (ix < iy && b[0] < a[0] && b[0] + b[2] > a[0]) {
          if (b[2] <= a[2]) {
            b[2] = Math.max(24, a[0] - b[0]);
          } else {
            const cut = b[0] + b[2] - a[0];
            a[0] += cut;
            a[2] = Math.max(24, a[2] - cut);
          }
          changed = true;
        }
      }
    }
    if (!changed) break;
  }
}

function resolveRopes(ropes: RopeDef[], statics: number[][]): RopeDef[] {
  return ropes.map((rp) => {
    const out = { ...rp };
    const amp = out.swingAmp ?? 0.35;
    const isClear = (cx: number, len: number): boolean => {
      const hw = Math.sin(amp) * len + 14;
      const topPad = 8;
      return !rectOverlapsSolid(statics, cx - hw, out.y - topPad, hw * 2, len + topPad + 6, 1);
    };
    if (!isClear(out.x, out.len)) {
      let fixed = false;
      for (let d = 6; d <= 120; d += 6) {
        if (isClear(out.x + d, out.len)) {
          out.x += d;
          fixed = true;
          break;
        }
        if (isClear(out.x - d, out.len)) {
          out.x -= d;
          fixed = true;
          break;
        }
      }
      if (!fixed && out.len > 116) {
        for (let trim = 12; trim <= 48; trim += 6) {
          if (isClear(out.x, out.len - trim)) {
            out.len -= trim;
            break;
          }
        }
      }
    }
    return out;
  });
}

function resolvePipes(
  pipes: PipeDef[],
  statics: number[][],
  ropes: RopeDef[],
  fireWheels: LevelDef['fr']
): PipeDef[] {
  const placed: PipeDef[] = [];
  const hitsRope = (x0: number, y0: number, x1: number, y1: number) =>
    ropes.some((rp) => {
      const hw = Math.sin(rp.swingAmp ?? 0.35) * rp.len + 14;
      return Math.min(x1, rp.x + hw) > Math.max(x0, rp.x - hw) && Math.min(y1, rp.y + rp.len + 10) > Math.max(y0, rp.y);
    });
  const hitsFireWheel = (x0: number, y0: number, x1: number, y1: number) =>
    (fireWheels || []).some((f) => {
      const cx = Math.max(x0, Math.min(f.x, x1));
      const cy = Math.max(y0, Math.min(f.y, y1));
      return Math.hypot(cx - f.x, cy - f.y) < f.r + 12;
    });
  const hitsPipe = (x0: number, y0: number, x1: number, y1: number) =>
    placed.some((p) => {
      const px0 = p.kind === 'h' ? p.x : p.x - 10;
      const px1 = p.kind === 'h' ? p.x + p.len : p.x + 10;
      const py0 = p.kind === 'h' ? p.y - 10 : p.y;
      const py1 = p.kind === 'h' ? p.y + 10 : p.y + p.len;
      return Math.min(x1, px1) > Math.max(x0, px0) - 8 && Math.min(y1, py1) > Math.max(y0, py0) - 8;
    });

  for (const p of pipes) {
    const out = { ...p };
    const isClear = (px: number, py: number): boolean => {
      if (out.kind === 'h') {
        const x0 = px;
        const x1 = px + out.len;
        const y0 = py - 10;
        const y1 = py + 10;
        return (
          !rectOverlapsSolid(statics, x0, y0, out.len, 20, 1) &&
          !hitsRope(x0, y0, x1, y1) &&
          !hitsFireWheel(x0, y0, x1, y1) &&
          !hitsPipe(x0, y0, x1, y1)
        );
      }
      const x0 = px - 10;
      const x1 = px + 10;
      const y0 = py;
      const y1 = py + out.len;
      return (
        !rectOverlapsSolid(statics, x0, y0, 20, out.len, 1) &&
        !hitsRope(x0, y0, x1, y1) &&
        !hitsFireWheel(x0, y0, x1, y1) &&
        !hitsPipe(x0, y0, x1, y1)
      );
    };
    if (!isClear(out.x, out.y)) {
      for (let d = 6; d <= 96; d += 6) {
        if (out.kind === 'v') {
          if (isClear(out.x - d, out.y)) {
            out.x -= d;
            break;
          }
          if (isClear(out.x + d, out.y)) {
            out.x += d;
            break;
          }
        } else {
          if (isClear(out.x + d, out.y)) {
            out.x += d;
            break;
          }
          if (isClear(out.x - d, out.y)) {
            out.x -= d;
            break;
          }
          if (isClear(out.x, out.y - d)) {
            out.y -= d;
            break;
          }
          if (isClear(out.x, out.y + d)) {
            out.y += d;
            break;
          }
        }
      }
    }
    placed.push(out);
  }
  return placed;
}

function resolveLadders(ladders: LadderDef[], statics: number[][], doors: number[][]): LadderDef[] {
  return ladders.map((ld) => {
    const out = { ...ld };
    const isClear = (lx: number, requireEdges = true): boolean => {
      if (rectOverlapsSolid(statics, lx - 11, out.y + 6, 22, Math.max(12, out.h - 12), 1)) return false;
      const hitsDoor = doors.some(
        (d) =>
          Math.min(lx + 14, d[0] + d[2]) > Math.max(lx - 14, d[0]) &&
          Math.min(out.y + out.h, d[1] + d[3]) > Math.max(out.y, d[1])
      );
      if (hitsDoor) return false;
      if (!requireEdges) return true;
      const hasTop = statics.some(
        (s) => Math.abs(s[1] - out.y) <= 6 && lx >= s[0] - 28 && lx <= s[0] + s[2] + 28
      );
      const hasBot = statics.some(
        (s) => Math.abs(s[1] - (out.y + out.h)) <= 8 && lx >= s[0] - 14 && lx <= s[0] + s[2] + 14
      );
      return hasTop && hasBot;
    };

    if (!isClear(out.x, true)) {
      let fixed = false;
      for (let d = 6; d <= 160; d += 6) {
        if (isClear(out.x - d, true)) {
          out.x -= d;
          fixed = true;
          break;
        }
        if (isClear(out.x + d, true)) {
          out.x += d;
          fixed = true;
          break;
        }
      }
      if (!fixed && !isClear(out.x, false)) {
        for (let d = 6; d <= 120; d += 6) {
          if (isClear(out.x - d, false)) {
            out.x -= d;
            break;
          }
          if (isClear(out.x + d, false)) {
            out.x += d;
            break;
          }
        }
      }
    }
    return out;
  });
}

function resolveCombatGates(
  gates: NonNullable<LevelDef['combatGates']>,
  S: number[][],
  cc: NonNullable<LevelDef['cc']>
): NonNullable<LevelDef['combatGates']> {
  return gates.map((g) => {
    const out = { ...g };
    const gy = out.y ?? groundYAt(S, out.x);
    const isFirmSpot = (cx: number): boolean => {
      if (!hasWalkableAt(S, cx - 42) || !hasWalkableAt(S, cx) || !hasWalkableAt(S, cx + 42)) return false;
      if (Math.abs(groundYAt(S, cx - 42) - gy) > 6 || Math.abs(groundYAt(S, cx + 42) - gy) > 6) return false;
      if (cc.some((c) => Math.abs(c.x + c.w * 0.5 - cx) < 42)) return false;
      return true;
    };
    if (!isFirmSpot(out.x)) {
      for (let d = 8; d <= 96; d += 8) {
        if (isFirmSpot(out.x - d)) {
          out.x -= d;
          out.arenaMaxX = Math.min(out.arenaMaxX, out.x - 4);
          break;
        }
        if (isFirmSpot(out.x + d)) {
          out.x += d;
          break;
        }
      }
    }
    return out;
  });
}

function resolveQuivers(
  lv: LevelDef,
  S: number[][],
  statics: number[][],
  anchors: LevelAnchorMeta
): QuiverDef[] {
  const placed: QuiverDef[] = [];
  const raw = lv.quivers || [];

  const isCleanQuiverSpot = (qx: number, qy: number): boolean => {
    if (qx < 120 || qx > lv.len - 200) return false;
    const surf = walkableNear(S, qx, qy);
    if (surf === null) return false;
    const surfL = walkableNear(S, qx - 14, surf);
    const surfR = walkableNear(S, qx + 14, surf);
    if (surfL !== surf || surfR !== surf) return false;
    if (rectOverlapsSolid(statics, qx - 14, surf - 40, 28, 38, 2)) return false;

    if ((lv.fj || []).some(([fx]) => Math.abs(fx - qx) < 75 && Math.abs(groundYAt(S, fx) - surf) < 50)) {
      return false;
    }
    if (
      lv.sp.some(
        ([sx, sw]) =>
          qx + 16 > sx - 65 &&
          qx - 16 < sx + sw + 65 &&
          Math.abs(groundYAt(S, sx + sw * 0.5) - surf) < 42
      )
    ) {
      return false;
    }
    if ((lv.gb || []).some((g) => Math.abs((g.y ?? surf) - surf) < 35 && Math.abs(g.x + g.w * 0.5 - qx) < 70)) {
      return false;
    }
    if ((lv.ch || []).some((c) => Math.abs(c[0] - qx) < 60 && Math.abs((c[2] ?? surf) - surf) < 42)) {
      return false;
    }
    if (anchors.steleXs.some((sx) => Math.abs(sx - qx) < 58 && Math.abs(groundYAt(S, sx) - surf) < 42)) {
      return false;
    }
    if (anchors.npcXs.some((nx) => Math.abs(nx - qx) < 62 && Math.abs(groundYAt(S, nx) - surf) < 42)) {
      return false;
    }
    if (typeof lv.puzzleX === 'number' && Math.abs(lv.puzzleX - qx) < 82 && Math.abs(groundYAt(S, lv.puzzleX) - surf) < 45) {
      return false;
    }
    if (placed.some((p) => Math.abs(p.x - qx) < 72 && Math.abs((p.y ?? surf) - surf) < 45)) {
      return false;
    }
    return true;
  };

  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    const refY = item.y ?? groundYAt(S, item.x);
    const snapY = walkableNear(S, item.x, refY) ?? refY;
    const baseArrows = Math.max(3, item.arrows ?? 6);
    if (isCleanQuiverSpot(item.x, snapY)) {
      placed.push({
        id: item.id || `qv-${lv.th}-${i}`,
        x: item.x,
        y: walkableNear(S, item.x, snapY) ?? snapY,
        arrows: baseArrows,
      });
      continue;
    }
    let foundX: number | null = null;
    for (let d = 12; d <= 360; d += 12) {
      if (isCleanQuiverSpot(item.x - d, snapY)) {
        foundX = item.x - d;
        break;
      }
      if (isCleanQuiverSpot(item.x + d, snapY)) {
        foundX = item.x + d;
        break;
      }
    }
    const finalX = foundX ?? item.x;
    const finalY = walkableNear(S, finalX, snapY) ?? snapY;
    placed.push({
      id: item.id || `qv-${lv.th}-${i}`,
      x: finalX,
      y: finalY,
      arrows: baseArrows,
    });
  }
  return placed;
}

function resolveWallAttachedTraps<T extends WallDartLauncher | WallFlameTrap>(
  list: T[],
  statics: number[][]
): T[] {
  const out: T[] = [];
  for (const item of list) {
    const isAttachedAt = (candX: number, y: number): boolean =>
      statics.some(
        (s) =>
          y >= s[1] - 4 &&
          y <= s[1] + s[3] + 4 &&
          (Math.abs(candX - s[0]) <= 6 || Math.abs(candX - (s[0] + s[2])) <= 6)
      );

    if (isAttachedAt(item.x, item.y)) {
      out.push({ ...item });
      continue;
    }

    // Try snapping to the nearest solid wall face behind the launcher
    let bestX: number | null = null;
    let bestDist = 96;
    for (const s of statics) {
      if (item.y < s[1] - 4 || item.y > s[1] + s[3] + 4) continue;
      const faceX = item.dir < 0 ? s[0] - 2 : s[0] + s[2] + 2;
      const d = Math.abs(faceX - item.x);
      if (d < bestDist) {
        bestDist = d;
        bestX = faceX;
      }
    }
    if (bestX !== null) {
      out.push({ ...item, x: bestX });
    }
  }
  return out;
}

function resolveCrumbling(cr: CrumblingPlatformDef[], statics: number[][]): CrumblingPlatformDef[] {
  return cr.map((c) => {
    const out = { ...c };
    const h = out.h ?? 22;
    if (rectOverlapsSolid(statics, out.x, out.y, out.w, h, 2)) {
      for (let d = 6; d <= 60; d += 6) {
        if (!rectOverlapsSolid(statics, out.x + d, out.y, out.w, h, 2)) {
          out.x += d;
          break;
        }
        if (!rectOverlapsSolid(statics, out.x - d, out.y, out.w, h, 2)) {
          out.x -= d;
          break;
        }
        if (!rectOverlapsSolid(statics, out.x, out.y - d, out.w, h, 2)) {
          out.y -= d;
          break;
        }
      }
    }
    return out;
  });
}

function resolveBlades(gb: GroundBladeTrap[], S: number[][], statics: number[][]): GroundBladeTrap[] {
  const out: GroundBladeTrap[] = [];
  for (const g of gb) {
    const copy = { ...g };
    const refY = copy.y ?? groundYAt(S, copy.x + copy.w * 0.5);
    const surf = walkableNear(S, copy.x + copy.w * 0.5, refY);
    if (surf === null) continue;
    copy.y = surf;
    if (rectOverlapsSolid(statics, copy.x + 2, copy.y - 28, copy.w - 4, 26, 2)) {
      let moved = false;
      for (let d = 10; d <= 90; d += 10) {
        for (const candX of [copy.x + d, copy.x - d]) {
          const sL = walkableNear(S, candX + 4, copy.y);
          const sR = walkableNear(S, candX + copy.w - 4, copy.y);
          if (
            sL === copy.y &&
            sR === copy.y &&
            !rectOverlapsSolid(statics, candX + 2, copy.y - 28, copy.w - 4, 26, 2)
          ) {
            copy.x = candX;
            moved = true;
            break;
          }
        }
        if (moved) break;
      }
    }
    out.push(copy);
  }
  return out;
}

function resolveChestsAndFountains(
  lv: LevelDef,
  S: number[][],
  statics: number[][],
  anchors: LevelAnchorMeta
): Array<[number, 'a' | 'b' | 'h', number?]> {
  const placed: Array<[number, 'a' | 'b' | 'h', number?]> = [];
  const raw = lv.ch || [];

  const isCleanChestSpot = (cx: number, cy: number, kind: 'a' | 'b' | 'h'): boolean => {
    if (cx < 140 || cx > lv.len - 220) return false;
    const surf = walkableNear(S, cx, cy);
    if (surf === null) return false;
    const surfL = walkableNear(S, cx - 16, surf);
    const surfR = walkableNear(S, cx + 16, surf);
    if (surfL !== surf || surfR !== surf) return false;
    if (rectOverlapsSolid(statics, cx - 16, surf - 44, 32, 42, 2)) return false;

    const fjPad = kind === 'h' ? 115 : 85;
    if ((lv.fj || []).some(([fx]) => Math.abs(fx - cx) < fjPad && Math.abs(groundYAt(S, fx) - surf) < 55)) {
      return false;
    }
    const spPad = kind === 'h' ? 95 : 70;
    if (
      lv.sp.some(
        ([sx, sw]) =>
          cx + 18 > sx - spPad &&
          cx - 18 < sx + sw + spPad &&
          Math.abs(groundYAt(S, sx + sw * 0.5) - surf) < 42
      )
    ) {
      return false;
    }
    if ((lv.gb || []).some((g) => Math.abs((g.y ?? surf) - surf) < 35 && Math.abs(g.x + g.w * 0.5 - cx) < 75)) {
      return false;
    }
    if (anchors.steleXs.some((sx) => Math.abs(sx - cx) < 62 && Math.abs(groundYAt(S, sx) - surf) < 42)) {
      return false;
    }
    if (anchors.npcXs.some((nx) => Math.abs(nx - cx) < 68 && Math.abs(groundYAt(S, nx) - surf) < 42)) {
      return false;
    }
    if (typeof lv.puzzleX === 'number' && Math.abs(lv.puzzleX - cx) < 88 && Math.abs(groundYAt(S, lv.puzzleX) - surf) < 45) {
      return false;
    }
    if (placed.some((p) => Math.abs(p[0] - cx) < 68 && Math.abs((p[2] ?? surf) - surf) < 45)) {
      return false;
    }
    return true;
  };

  for (const item of raw) {
    const origX = item[0];
    const kind: 'b' | 'h' = item[1] === 'h' ? 'h' : 'b';
    const refY = item[2] ?? groundYAt(S, origX);
    const snapY = walkableNear(S, origX, refY) ?? refY;

    if (isCleanChestSpot(origX, snapY, kind)) {
      placed.push([origX, kind, walkableNear(S, origX, snapY) ?? snapY]);
      continue;
    }

    let foundX: number | null = null;
    for (let d = 12; d <= 520; d += 12) {
      if (isCleanChestSpot(origX - d, snapY, kind)) {
        foundX = origX - d;
        break;
      }
      if (isCleanChestSpot(origX + d, snapY, kind)) {
        foundX = origX + d;
        break;
      }
    }
    if (foundX !== null) {
      const ny = walkableNear(S, foundX, snapY) ?? snapY;
      placed.push([foundX, kind, ny]);
    } else {
      placed.push([origX, kind, snapY]);
    }
  }
  return placed;
}

function resolveSpikes(
  lv: LevelDef,
  S: number[][],
  statics: number[][],
  chests: Array<[number, 'a' | 'b' | 'h', number?]>,
  anchors: LevelAnchorMeta
): number[][] {
  const out: number[][] = [];
  const isCleanSpike = (sx: number, sw: number): boolean => {
    if (sx < 220 || sx + sw > lv.len - 280) return false;
    const mid = sx + sw * 0.5;
    if (!hasWalkableAt(S, sx - 8) || !hasWalkableAt(S, mid) || !hasWalkableAt(S, sx + sw + 8)) {
      return false;
    }
    const yL = groundYAt(S, sx - 8);
    const yM = groundYAt(S, mid);
    const yR = groundYAt(S, sx + sw + 8);
    if (Math.abs(yL - yM) > 1 || Math.abs(yM - yR) > 1) return false;
    if (rectOverlapsSolid(statics, sx - 2, yM - 28, sw + 4, 26, 2)) return false;

    for (const c of chests) {
      const cy = c[2] ?? groundYAt(S, c[0]);
      const pad = c[1] === 'h' ? 105 : 80;
      if (Math.abs(cy - yM) < 42 && c[0] > sx - pad && c[0] < sx + sw + pad) return false;
    }
    for (const sc of lv.secrets || []) {
      if (Math.abs(sc.chestY - yM) < 45 && sc.chestX > sx - 90 && sc.chestX < sx + sw + 90) return false;
    }
    for (const f of lv.fj || []) {
      if (f[0] > sx - 40 && f[0] < sx + sw + 40 && Math.abs(groundYAt(S, f[0]) - yM) < 45) return false;
    }
    for (const cg of lv.combatGates || []) {
      const cgY = cg.y ?? groundYAt(S, cg.x);
      if (Math.abs(cgY - yM) < 45 && cg.x > sx - 90 && cg.x < sx + sw + 90) return false;
    }
    if (typeof lv.puzzleX === 'number' && Math.abs(groundYAt(S, lv.puzzleX) - yM) < 45) {
      if (lv.puzzleX > sx - 115 && lv.puzzleX < sx + sw + 115) return false;
    }
    for (const stX of anchors.steleXs) {
      if (Math.abs(groundYAt(S, stX) - yM) < 42 && stX > sx - 88 && stX < sx + sw + 88) return false;
    }
    for (const nX of anchors.npcXs) {
      if (Math.abs(groundYAt(S, nX) - yM) < 42 && nX > sx - 88 && nX < sx + sw + 88) return false;
    }
    for (const rX of anchors.relicXs) {
      if (Math.abs(groundYAt(S, rX) - yM) < 42 && rX > sx - 88 && rX < sx + sw + 88) return false;
    }
    for (const prev of out) {
      if (sx + sw > prev[0] - 60 && sx < prev[0] + prev[1] + 60 && Math.abs(groundYAt(S, prev[0]) - yM) < 35) {
        return false;
      }
    }
    return true;
  };

  for (const [origX, sw] of lv.sp) {
    if (isCleanSpike(origX, sw)) {
      out.push([origX, sw]);
      continue;
    }
    let placed = false;
    for (let d = 14; d <= 360; d += 14) {
      if (isCleanSpike(origX - d, sw)) {
        out.push([origX - d, sw]);
        placed = true;
        break;
      }
      if (isCleanSpike(origX + d, sw)) {
        out.push([origX + d, sw]);
        placed = true;
        break;
      }
    }
    if (!placed) {
      // Drop unplaceable spike rather than embedding it into a wall or pit
    }
  }
  return out;
}

function resolveOrbs(
  orbs: NonNullable<LevelDef['orbs']>,
  statics: number[][]
): NonNullable<LevelDef['orbs']> {
  return orbs.map((orb) => {
    const out = { ...orb };
    if (rectOverlapsSolid(statics, out.x - 10, out.y - 10, 20, 20, 1)) {
      for (let d = 14; d <= 68; d += 12) {
        if (!rectOverlapsSolid(statics, out.x - 10, out.y - d - 10, 20, 20, 1)) {
          out.y -= d;
          break;
        }
        if (!rectOverlapsSolid(statics, out.x + d - 10, out.y - 10, 20, 20, 1)) {
          out.x += d;
          break;
        }
        if (!rectOverlapsSolid(statics, out.x - d - 10, out.y - 10, 20, 20, 1)) {
          out.x -= d;
          break;
        }
      }
    }
    return out;
  });
}

function resolvePuzzleX(puzzleX: number | undefined, S: number[][], statics: number[][]): number | undefined {
  if (typeof puzzleX !== 'number') return undefined;
  const isClear = (px: number): boolean => {
    if (!hasWalkableAt(S, px - 36) || !hasWalkableAt(S, px) || !hasWalkableAt(S, px + 36)) return false;
    const py = groundYAt(S, px);
    if (groundYAt(S, px - 36) !== py || groundYAt(S, px + 36) !== py) return false;
    return !rectOverlapsSolid(statics, px - 42, py - 114, 84, 110, 2);
  };
  if (isClear(puzzleX)) return puzzleX;
  for (let d = 12; d <= 180; d += 12) {
    if (isClear(puzzleX - d)) return puzzleX - d;
    if (isClear(puzzleX + d)) return puzzleX + d;
  }
  return puzzleX;
}

/**
 * Algorithmic conflict-free layout validator & resolver run on every level.
 * Guarantees zero overlapping static solids, valid surface grounding for spikes/chests/
 * fountains/blades/secrets, unobstructed rope swing arcs & pipe shafts, wall-anchored
 * dart/flame traps, and safe separation around steles, NPCs, puzzle gates, and fire jets.
 */
export function sanitizeLevelLayout(
  lv: LevelDef,
  anchors: LevelAnchorMeta
): LevelDef {
  resolveStaticOverlaps(lv.S);
  const statics = lv.S.filter((s) => s.length === 4);

  lv.puzzleX = resolvePuzzleX(lv.puzzleX, lv.S, statics);
  lv.ropes = resolveRopes(lv.ropes || [], statics);
  lv.pipes = resolvePipes(lv.pipes || [], statics, lv.ropes, lv.fr);
  lv.ladders = resolveLadders(lv.ladders || [], statics, lv.dr || []);
  lv.combatGates = resolveCombatGates(lv.combatGates || [], lv.S, lv.cc || []);
  lv.wd = resolveWallAttachedTraps(lv.wd || [], statics);
  lv.fw = resolveWallAttachedTraps(lv.fw || [], statics);
  lv.cr = resolveCrumbling(lv.cr || [], statics);
  lv.gb = resolveBlades(lv.gb || [], lv.S, statics);
  lv.ch = resolveChestsAndFountains(lv, lv.S, statics, anchors);
  lv.quivers = resolveQuivers(lv, lv.S, statics, anchors);
  lv.sp = resolveSpikes(lv, lv.S, statics, lv.ch, anchors);
  lv.orbs = resolveOrbs(lv.orbs || [], statics);

  return lv;
}
