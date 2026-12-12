import { foregroundArtCache } from './foregroundArt';
import { GY, H, LEVELS, W } from './levels';
import { getStitchedPanorama, type StitchedPanorama } from './panoramas';
import type { DynamicLightingState, ParallaxSceneState } from './types';

export type ParallaxLayerId =
  | 'sky_dome'
  | 'far_clouds'
  | 'tiled_panorama'
  | 'far_trees'
  | 'mid_volumetric'
  | 'mid_columns'
  | 'near_depth';

export interface ParallaxLayerSpec {
  id: ParallaxLayerId;
  /** Horizontal scroll factor relative to camera X (0 = locked, 1 = world foreground) */
  speedX: number;
  /** Vertical scroll factor relative to camera Y */
  speedY: number;
  /** Autonomous ambient horizontal drift in px/tick */
  driftX: number;
  opacity: number;
}

export const PARALLAX_LAYERS: ReadonlyArray<ParallaxLayerSpec> = [
  { id: 'sky_dome', speedX: 0.012, speedY: 0.008, driftX: 0, opacity: 1 },
  { id: 'far_clouds', speedX: 0.05, speedY: 0.018, driftX: 0.28, opacity: 0.36 },
  { id: 'tiled_panorama', speedX: 0.09, speedY: 0.025, driftX: 0, opacity: 1 },
  { id: 'far_trees', speedX: 0.22, speedY: 0.06, driftX: 0, opacity: 0.28 },
  { id: 'mid_volumetric', speedX: 0.44, speedY: 0.13, driftX: 0.28, opacity: 0.34 },
  { id: 'mid_columns', speedX: 0.64, speedY: 0.2, driftX: 0, opacity: 0.4 },
  { id: 'near_depth', speedX: 0.82, speedY: 0.26, driftX: -0.18, opacity: 0.26 },
];

const getLayerSpec = (id: ParallaxLayerId): ParallaxLayerSpec =>
  PARALLAX_LAYERS.find((l) => l.id === id) || PARALLAX_LAYERS[0];

export interface ParallaxThemePalette {
  sky: readonly [string, string, string];
  mistRgb: string;
  sunRgb: string;
  shaftRgb: string;
  nearHazeRgb: string;
}

interface BiomeParallaxTiles {
  farClouds: HTMLCanvasElement;
  midVolumetric: HTMLCanvasElement;
  nearDepth: HTMLCanvasElement;
  glowSun: HTMLCanvasElement;
  glowAccent: HTMLCanvasElement;
}

export interface ParallaxRenderParams {
  ctx: CanvasRenderingContext2D;
  lv: number;
  cam: number;
  camY: number;
  tick: number;
  sunX: number;
  zoom?: number;
  palette: ParallaxThemePalette;
  sceneState?: ParallaxSceneState;
  lighting?: DynamicLightingState;
  onPushAmbientLight: (x: number, y: number, r: number, cr: number, cg: number, cb: number, a: number) => void;
}

const FAR_TILE_W = 1280;
const FAR_TILE_H = 240;
const MID_TILE_W = 1120;
const MID_TILE_H = 420;
const NEAR_TILE_W = 960;
const NEAR_TILE_H = 210;

// Wide horizontal bounds guarantee zero edge gaps even at minimum zoom (0.7x) + camera shake
const EXTENDED_MIN_X = -960;
const EXTENDED_MAX_X = W + 960;
const EXTENDED_SPAN_W = EXTENDED_MAX_X - EXTENDED_MIN_X;

const BIOME_PALETTES: ReadonlyArray<{ sunRgb: string; shaftRgb: string; nearHazeRgb: string }> = [
  // 0: Persepolis (warm amber-gold sunset)
  { sunRgb: '255,220,150', shaftRgb: '255,212,140', nearHazeRgb: '48,22,42' },
  // 1: Alborz (cool alpine moonlight & frost mist)
  { sunRgb: '215,235,255', shaftRgb: '195,225,255', nearHazeRgb: '20,30,62' },
  // 2: Hyrcanian (emerald canopy sunbeams)
  { sunRgb: '220,248,175', shaftRgb: '195,240,150', nearHazeRgb: '14,34,28' },
  // 3: Lut Desert (blazing golden-ochre heat haze)
  { sunRgb: '255,214,132', shaftRgb: '255,198,112', nearHazeRgb: '68,32,16' },
  // 4: Damavand & Mount Qaf (celestial purple-ember & turquoise aura)
  { sunRgb: '255,168,94', shaftRgb: '126,238,230', nearHazeRgb: '34,14,46' },
  // 5: Alamut Fortress & Pasargadae (moonlit obsidian citadel & warm torch amber)
  { sunRgb: '185,220,255', shaftRgb: '255,188,96', nearHazeRgb: '16,18,34' },
  // 6: Mount Qaf & Simurgh's Nest / Ecbatana (ethereal purple/turquoise celestial sky)
  { sunRgb: '132,248,236', shaftRgb: '205,155,255', nearHazeRgb: '22,10,46' },
];

export class ParallaxBackgroundEngine {
  private biomeTiles = new Map<number, BiomeParallaxTiles>();
  private smoothedCamVelX = 0;
  private smoothedPlayerVelX = 0;
  private velLagOffset = 0;

  private makeGlowSprite(rgb: string, size = 64): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const gctx = c.getContext('2d')!;
    const half = size * 0.5;
    const g = gctx.createRadialGradient(half, half, 0, half, half, half);
    g.addColorStop(0, `rgba(${rgb},1)`);
    g.addColorStop(0.36, `rgba(${rgb},0.48)`);
    g.addColorStop(0.72, `rgba(${rgb},0.12)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    gctx.fillStyle = g;
    gctx.fillRect(0, 0, size, size);
    return c;
  }

  private seededRng(seed: number): () => number {
    let s = (seed + 1) * 1664525 + 1013904223;
    return () => {
      s = (s * 1664525 + 1013904223) % 4294967296;
      return s / 4294967296;
    };
  }

  private drawWrapped(
    tileW: number,
    drawFn: (offsetX: number) => void
  ): void {
    drawFn(0);
    drawFn(-tileW);
    drawFn(tileW);
  }

  private getOrBuildBiomeTiles(lv: number, mistRgb: string): BiomeParallaxTiles {
    const th = LEVELS[lv]?.th ?? 0;
    const cached = this.biomeTiles.get(th);
    if (cached) {
      this.biomeTiles.delete(th);
      this.biomeTiles.set(th, cached);
      return cached;
    }

    const pal = BIOME_PALETTES[th] || BIOME_PALETTES[0];
    const rng = this.seededRng(th * 97 + 17);

    // 1. Far clouds & sunlit high-altitude mist banks (crisp luminous layers, zero dark smudge undersides)
    const farClouds = document.createElement('canvas');
    farClouds.width = FAR_TILE_W;
    farClouds.height = FAR_TILE_H;
    const fctx = farClouds.getContext('2d')!;
    for (let i = 0; i < 20; i++) {
      const cx = rng() * FAR_TILE_W;
      const cy = 26 + rng() * (FAR_TILE_H - 64);
      const rx = 110 + rng() * 150;
      const ry = 18 + rng() * 24;
      const alpha = 0.13 + rng() * 0.14;
      this.drawWrapped(FAR_TILE_W, (ox) => {
        const x = cx + ox;
        if (x + rx < 0 || x - rx > FAR_TILE_W) return;

        // Luminous warm-tinted cloud core with delicate top rim highlight
        fctx.save();
        fctx.translate(x, cy);
        fctx.scale(1, ry / rx);
        const g = fctx.createRadialGradient(0, -ry * 0.2, rx * 0.05, 0, 0, rx);
        g.addColorStop(0, `rgba(${pal.sunRgb},${Math.min(0.36, alpha * 1.15).toFixed(3)})`);
        g.addColorStop(0.52, `rgba(${mistRgb},${(alpha * 0.85).toFixed(3)})`);
        g.addColorStop(1, `rgba(${mistRgb},0)`);
        fctx.fillStyle = g;
        fctx.beginPath();
        fctx.arc(0, 0, rx, 0, Math.PI * 2);
        fctx.fill();
        fctx.restore();
      });
    }

    // 2. Mid-depth diagonal volumetric light shafts & haze bands (seamless modulo MID_TILE_W)
    const midVolumetric = document.createElement('canvas');
    midVolumetric.width = MID_TILE_W;
    midVolumetric.height = MID_TILE_H;
    const mctx = midVolumetric.getContext('2d')!;
    for (let i = 0; i < 8; i++) {
      const baseX = (i / 8) * MID_TILE_W + (rng() - 0.5) * 85;
      const topW = 46 + rng() * 62;
      const botW = topW * (2.1 + rng() * 0.7);
      const slant = 95 + rng() * 55;
      const alpha = 0.055 + rng() * 0.055;
      this.drawWrapped(MID_TILE_W, (ox) => {
        const x = baseX + ox;
        if (x + botW + slant < 0 || x - topW > MID_TILE_W) return;
        const g = mctx.createLinearGradient(x, 0, x + slant * 0.7, MID_TILE_H);
        g.addColorStop(0, `rgba(${pal.shaftRgb},${(alpha * 0.18).toFixed(3)})`);
        g.addColorStop(0.32, `rgba(${pal.shaftRgb},${alpha.toFixed(3)})`);
        g.addColorStop(0.75, `rgba(${pal.shaftRgb},${(alpha * 0.48).toFixed(3)})`);
        g.addColorStop(1, `rgba(${pal.shaftRgb},0)`);
        mctx.fillStyle = g;
        mctx.beginPath();
        mctx.moveTo(x - topW * 0.5, 0);
        mctx.lineTo(x + topW * 0.5, 0);
        mctx.lineTo(x + slant + botW * 0.5, MID_TILE_H);
        mctx.lineTo(x + slant - botW * 0.5, MID_TILE_H);
        mctx.closePath();
        mctx.fill();
      });
    }

    // 3. Near-background depth mist & bokeh motes right behind world foreground (seamless modulo NEAR_TILE_W)
    const nearDepth = document.createElement('canvas');
    nearDepth.width = NEAR_TILE_W;
    nearDepth.height = NEAR_TILE_H;
    const nctx = nearDepth.getContext('2d')!;
    for (let i = 0; i < 12; i++) {
      const cx = (i / 12) * NEAR_TILE_W + rng() * 48;
      const cy = NEAR_TILE_H * (0.48 + rng() * 0.36);
      const rx = 120 + rng() * 110;
      const ry = 26 + rng() * 24;
      const a = 0.14 + rng() * 0.12;
      this.drawWrapped(NEAR_TILE_W, (ox) => {
        const x = cx + ox;
        if (x + rx < 0 || x - rx > NEAR_TILE_W) return;
        nctx.save();
        nctx.translate(x, cy);
        nctx.scale(1, ry / rx);
        const g = nctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
        g.addColorStop(0, `rgba(${pal.nearHazeRgb},${a.toFixed(3)})`);
        g.addColorStop(0.6, `rgba(${pal.nearHazeRgb},${(a * 0.5).toFixed(3)})`);
        g.addColorStop(1, `rgba(${pal.nearHazeRgb},0)`);
        nctx.fillStyle = g;
        nctx.beginPath();
        nctx.arc(0, 0, rx, 0, Math.PI * 2);
        nctx.fill();
        nctx.restore();
      });
    }
    for (let i = 0; i < 22; i++) {
      const mx = rng() * NEAR_TILE_W;
      const my = 18 + rng() * (NEAR_TILE_H - 46);
      const mr = 3 + rng() * 6;
      const ma = 0.08 + rng() * 0.1;
      this.drawWrapped(NEAR_TILE_W, (ox) => {
        const x = mx + ox;
        if (x + mr < 0 || x - mr > NEAR_TILE_W) return;
        const g = nctx.createRadialGradient(x, my, 0, x, my, mr);
        g.addColorStop(0, `rgba(${pal.sunRgb},${ma.toFixed(3)})`);
        g.addColorStop(1, `rgba(${pal.sunRgb},0)`);
        nctx.fillStyle = g;
        nctx.beginPath();
        nctx.arc(x, my, mr, 0, Math.PI * 2);
        nctx.fill();
      });
    }

    const accentRgb =
      th === 4
        ? '255,130,52'
        : th === 2
          ? '195,255,140'
          : th === 6
            ? '215,145,255'
            : th === 1
              ? '210,242,255'
              : pal.shaftRgb;
    const glowSun = this.makeGlowSprite(pal.sunRgb, 64);
    const glowAccent = this.makeGlowSprite(accentRgb, 64);

    const built = { farClouds, midVolumetric, nearDepth, glowSun, glowAccent };
    this.biomeTiles.set(th, built);
    while (this.biomeTiles.size > 3) {
      const oldestKey = this.biomeTiles.keys().next().value as number | undefined;
      if (oldestKey === undefined || oldestKey === th) break;
      const old = this.biomeTiles.get(oldestKey);
      this.biomeTiles.delete(oldestKey);
      if (old) {
        old.farClouds.width = 0;
        old.farClouds.height = 0;
        old.midVolumetric.width = 0;
        old.midVolumetric.height = 0;
        old.nearDepth.width = 0;
        old.nearDepth.height = 0;
        old.glowSun.width = 0;
        old.glowSun.height = 0;
        old.glowAccent.width = 0;
        old.glowAccent.height = 0;
      }
    }
    return built;
  }

  public dispose(): void {
    for (const tiles of this.biomeTiles.values()) {
      tiles.farClouds.width = 0;
      tiles.farClouds.height = 0;
      tiles.midVolumetric.width = 0;
      tiles.midVolumetric.height = 0;
      tiles.nearDepth.width = 0;
      tiles.nearDepth.height = 0;
      tiles.glowSun.width = 0;
      tiles.glowSun.height = 0;
      tiles.glowAccent.width = 0;
      tiles.glowAccent.height = 0;
    }
    this.biomeTiles.clear();
  }

  /**
   * Tiles any horizontally seamless source strip across [minX .. maxX] using exact
   * Euclidean modulo wrapping so edges never stretch, gap, or crop out.
   */
  private drawTiledStrip(
    ctx: CanvasRenderingContext2D,
    source: HTMLCanvasElement,
    offsetX: number,
    drawY: number,
    tileW: number,
    tileH: number,
    minX = EXTENDED_MIN_X,
    maxX = EXTENDED_MAX_X
  ): void {
    let startX = ((offsetX % tileW) + tileW) % tileW;
    if (startX > minX) {
      startX -= tileW;
    }
    for (let x = startX; x < maxX; x += tileW) {
      ctx.drawImage(source, x, drawY, tileW, tileH);
    }
  }

  public render(params: ParallaxRenderParams): void {
    const { ctx, lv, cam, camY, tick, palette, sceneState, lighting, zoom = 1 } = params;
    const th = LEVELS[lv]?.th ?? 0;
    const biomePal = BIOME_PALETTES[th] || BIOME_PALETTES[0];
    const pano = getStitchedPanorama(lv);
    const tiles = this.getOrBuildBiomeTiles(lv, palette.mistRgb);
    const art = foregroundArtCache.get(th);
    const zoomSafe = Math.max(0.7, zoom);
    const bgScale = Math.max(0.84, Math.min(1.0, 0.96 / Math.pow(zoomSafe, 0.22)));

    // Sync subtle atmospheric inertia with camera & player horizontal velocity (prevents sudden jerks)
    const rawCamVelX = sceneState?.camVelX ?? 0;
    const rawPlayerVelX = sceneState?.playerVelX ?? 0;
    this.smoothedCamVelX += (Math.max(-24, Math.min(24, rawCamVelX)) - this.smoothedCamVelX) * 0.12;
    this.smoothedPlayerVelX += (Math.max(-16, Math.min(16, rawPlayerVelX)) - this.smoothedPlayerVelX) * 0.14;
    const targetLag = Math.max(-28, Math.min(28, -(this.smoothedCamVelX * 1.4 + this.smoothedPlayerVelX * 0.9)));
    this.velLagOffset += (targetLag - this.velLagOffset) * 0.08;

    const skyLayer = getLayerSpec('sky_dome');
    const farCloudLayer = getLayerSpec('far_clouds');
    const farTreeLayer = getLayerSpec('far_trees');
    const midVolLayer = getLayerSpec('mid_volumetric');
    const nearLayer = getLayerSpec('near_depth');

    // -------------------------------------------------------------------------
    // LAYER 0: Infinite Sky Dome (0.02x X / 0.01x Y)
    // -------------------------------------------------------------------------
    const skyShiftY = -camY * skyLayer.speedY;
    const skyTop = lighting ? lighting.skyTop : pano ? pano.skyTopColor : palette.sky[0];
    const skyMid = lighting ? lighting.skyMid : palette.sky[1];
    const skyBottom = lighting ? lighting.skyBottom : pano ? pano.groundBottomColor : palette.sky[2];

    const domeGrad = ctx.createLinearGradient(0, -360 + skyShiftY, 0, H + 180 + skyShiftY);
    domeGrad.addColorStop(0, skyTop);
    domeGrad.addColorStop(0.45, skyMid);
    domeGrad.addColorStop(1, skyBottom);
    ctx.fillStyle = domeGrad;
    ctx.fillRect(EXTENDED_MIN_X, -640, EXTENDED_SPAN_W, H + 1280);

    // -------------------------------------------------------------------------
    // LAYER 1: Distant Tiled 6-Panel Vista (anchored cleanly in far depth ~0.16x)
    // -------------------------------------------------------------------------
    if (pano) {
      this.drawCoreTiledPanorama(ctx, pano, lv, cam, camY, tick, skyTop, sceneState);
      // Soft upper atmospheric veil behind HUD bar so controls read cleanly over painted sky
      const hudVeil = ctx.createLinearGradient(0, -40, 0, 118);
      hudVeil.addColorStop(0, `rgba(${biomePal.nearHazeRgb},0.32)`);
      hudVeil.addColorStop(0.55, `rgba(${biomePal.nearHazeRgb},0.12)`);
      hudVeil.addColorStop(1, `rgba(${biomePal.nearHazeRgb},0)`);
      ctx.fillStyle = hudVeil;
      ctx.fillRect(EXTENDED_MIN_X, -40, EXTENDED_SPAN_W, 158);
    } else {
      this.drawFallbackHorizonRidge(ctx, cam, camY, biomePal.nearHazeRgb);
      this.drawMonumentalSkyline(ctx, th, cam, camY, tick, biomePal);
    }

    // Dynamic time-of-day atmospheric sky wash across backdrop vista (keep vivid saturation intact)
    if (lighting) {
      ctx.save();
      const skyWash = ctx.createLinearGradient(0, -180 + skyShiftY, 0, GY);
      skyWash.addColorStop(0, lighting.skyTop);
      skyWash.addColorStop(0.55, lighting.skyMid);
      skyWash.addColorStop(1, lighting.horizonGlow);
      ctx.globalAlpha = lighting.phase === 'night' ? 0.18 : lighting.phase === 'noon' ? 0.08 : 0.14;
      ctx.fillStyle = skyWash;
      ctx.fillRect(EXTENDED_MIN_X, -420, EXTENDED_SPAN_W, GY + 420);
      ctx.restore();
    }

    // Dynamic starfield & moonlight whenever twilight/night lighting is active
    if (lighting && lighting.starAlpha > 0.08) {
      ctx.save();
      for (let s = 0; s < 28; s++) {
        const sx =
          (((s * 173 - cam * 0.03) % EXTENDED_SPAN_W) + EXTENDED_SPAN_W) % EXTENDED_SPAN_W + EXTENDED_MIN_X;
        const sy = 16 + ((s * 67) % 158) - camY * 0.03;
        const tw = 0.35 + 0.65 * (Math.sin(tick * 0.055 + s * 1.9) * 0.5 + 0.5);
        ctx.fillStyle = `rgba(225,240,255,${(tw * lighting.starAlpha * 0.82).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s % 4 === 0 ? 1.7 : 1.0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (lighting && lighting.moonAlpha > 0.12 && th !== 5) {
      const mx = W * Math.max(0.18, Math.min(0.84, 1 - lighting.sunXNorm * 0.62)) - cam * 0.032;
      const my = 72 + (1 - lighting.moonAlpha) * 45 + skyShiftY;
      ctx.save();
      ctx.globalAlpha = lighting.moonAlpha;
      const mg = ctx.createRadialGradient(mx, my, 6, mx, my, 82);
      mg.addColorStop(0, 'rgba(225,242,255,0.46)');
      mg.addColorStop(0.45, 'rgba(160,198,255,0.16)');
      mg.addColorStop(1, 'rgba(130,170,255,0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, 82, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(236,245,255,0.9)';
      ctx.beginPath();
      ctx.arc(mx, my, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // LAYER 2: Gentle Upper-Sky Clouds, Celestial Disc & Living Sky Silhouettes
    // -------------------------------------------------------------------------
    const celestialX =
      (lighting ? W * lighting.sunXNorm : W * 0.64) - cam * skyLayer.speedX + this.velLagOffset * 0.15;
    const celestialY = (lighting ? 28 + lighting.sunYNorm * (GY - 130) : 98) + skyShiftY;
    const coronaPulse = 1 + Math.sin(tick * 0.025) * 0.08;
    const coronaR = 225 * coronaPulse;
    const sunVisibility = lighting ? lighting.sunAlpha : 1;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.28 * sunVisibility;
    if (lighting) {
      const sunCg = ctx.createRadialGradient(celestialX, celestialY, 4, celestialX, celestialY, coronaR);
      sunCg.addColorStop(0, `rgba(${lighting.sunRgb},0.92)`);
      sunCg.addColorStop(0.42, `rgba(${lighting.sunRgb},0.34)`);
      sunCg.addColorStop(1, `rgba(${lighting.sunRgb},0)`);
      ctx.fillStyle = sunCg;
      ctx.beginPath();
      ctx.arc(celestialX, celestialY, coronaR, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.drawImage(tiles.glowSun, celestialX - coronaR, celestialY - coronaR, coronaR * 2, coronaR * 2);
    }

    if (th !== 5 && sunVisibility > 0.08) {
      const discR = th === 6 ? 26 : th === 4 ? 29 : 22;
      ctx.globalAlpha = 0.72 * sunVisibility;
      if (lighting) {
        const dg = ctx.createRadialGradient(celestialX, celestialY, 2, celestialX, celestialY, discR * 1.45);
        dg.addColorStop(0, '#fffdf0');
        dg.addColorStop(0.45, `rgba(${lighting.sunRgb},0.85)`);
        dg.addColorStop(1, `rgba(${lighting.sunRgb},0)`);
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.arc(celestialX, celestialY, discR * 1.45, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.drawImage(tiles.glowSun, celestialX - discR * 1.4, celestialY - discR * 1.4, discR * 2.8, discR * 2.8);
      }
    }
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = farCloudLayer.opacity;
    const farOffsetX = -(cam * farCloudLayer.speedX + tick * farCloudLayer.driftX) + this.velLagOffset * 0.25;
    const farY = -36 - camY * farCloudLayer.speedY + Math.sin(tick * 0.01) * 2.5;
    this.drawTiledStrip(ctx, tiles.farClouds, farOffsetX, farY, FAR_TILE_W, FAR_TILE_H * 0.72);
    ctx.restore();

    this.drawAnimatedSkyLife(ctx, th, cam, camY, tick, biomePal);

    // Arena-specific curated Khan architectural silhouette framing (only when no panorama or subtle framing)
    if (sceneState?.isArena && !pano) {
      this.drawArenaKhanBackdrop(ctx, th, cam, camY, tick, biomePal);
    }

    // Deep Background Suspended Particle Layer 1 (0.24x depth, subtle atmospheric specks)
    this.drawBackgroundSuspendedParticles(ctx, th, cam, camY, tick, 0.24, 9, biomePal, 0, tiles);

    // -------------------------------------------------------------------------
    // LAYER 2B & 3 (0.24x / 0.42x): 3D Spatial Depth Planes + Receding Perspective Floor
    // Gives both painted panoramas and fallback vistas true 3D multi-plane depth
    // -------------------------------------------------------------------------
    this.draw3DPerspectiveDepthPlanes(ctx, th, cam, camY, tick, biomePal, Boolean(pano));

    // -------------------------------------------------------------------------
    // LAYER 3B (0.28x X / 0.08x Y): Soft Atmospheric Distant Foliage Accent
    // Kept delicate when painted panorama is active so it never looks like a dark strip
    // -------------------------------------------------------------------------
    if (!pano) {
      const treeW = art.farTreeW * bgScale;
      const treeH = art.farTreeH * bgScale;
      const treeBaseY = GY + 6 - camY * farTreeLayer.speedY;
      const treeDrawY = treeBaseY - (treeH - 14 * bgScale);
      ctx.save();
      ctx.globalAlpha = farTreeLayer.opacity;
      this.drawTiledStrip(
        ctx,
        art.farTreeStrip,
        -(cam * farTreeLayer.speedX),
        treeDrawY,
        treeW,
        treeH
      );
      ctx.restore();
    } else {
      // Subtle atmospheric horizon details matching biome (never draws dark walls across panorama)
      this.drawAnimatedHorizonEffects(ctx, th, cam, camY, tick, biomePal, true, tiles);
    }

    if (!pano) {
      this.drawAnimatedHorizonEffects(ctx, th, cam, camY, tick, biomePal, false, tiles);
    }

    // -------------------------------------------------------------------------
    // LAYER 4 (0.40x X / 0.12x Y): Subtle Volumetric Light Shafts & Dust Motes
    // -------------------------------------------------------------------------
    const beamBreath = 0.88 + 0.14 * Math.sin(tick * 0.022);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = midVolLayer.opacity * beamBreath;
    const midOffsetX =
      -(cam * midVolLayer.speedX + tick * midVolLayer.driftX + Math.sin(tick * 0.012) * 14) +
      this.velLagOffset * 0.48;
    const midY = -36 - camY * midVolLayer.speedY;
    this.drawTiledStrip(ctx, tiles.midVolumetric, midOffsetX, midY, MID_TILE_W, MID_TILE_H);
    ctx.restore();

    this.drawBackgroundSuspendedParticles(ctx, th, cam, camY, tick, 0.46, 8, biomePal, 1, tiles);

    // -------------------------------------------------------------------------
    // LAYER 5 (0.54x X / 0.16x Y): Clean Spaced Midground Columns (lightweight when pano active)
    // -------------------------------------------------------------------------
    this.drawMidgroundDepthProps(ctx, th, cam, camY, tick, biomePal, bgScale, Boolean(pano));

    // Dedicated multi-layer Hyrcanian canopy, trunks, boughs & hanging rope-like creepers
    if (th === 2) {
      this.drawHyrcanianBotanicalParallax(ctx, cam, camY, tick, Boolean(pano));
    }

    // -------------------------------------------------------------------------
    // LAYER 6 (0.68x X / 0.20x Y): Delicate Ground-Plane Atmospheric Mist Separation
    // -------------------------------------------------------------------------
    ctx.save();
    ctx.globalAlpha = (pano ? 0.28 : 0.48) * nearLayer.opacity;
    const nearOffsetX = -(cam * nearLayer.speedX + tick * nearLayer.driftX) + this.velLagOffset * 0.75;
    const nearY = GY - 140 - camY * nearLayer.speedY + Math.sin(tick * 0.018) * 2.5;
    this.drawTiledStrip(ctx, tiles.nearDepth, nearOffsetX, nearY, NEAR_TILE_W, NEAR_TILE_H);
    ctx.restore();

    // Feather-light separation sheen near ground level (keeps bright clear foreground contrast)
    const sepScrim = ctx.createLinearGradient(0, GY - 160, 0, GY + 24);
    sepScrim.addColorStop(0, `rgba(${biomePal.nearHazeRgb},0)`);
    sepScrim.addColorStop(1, `rgba(${biomePal.nearHazeRgb},${pano ? '0.045' : '0.08'})`);
    ctx.fillStyle = sepScrim;
    ctx.fillRect(EXTENDED_MIN_X, GY - 160, EXTENDED_SPAN_W, 184);
  }

  /**
   * Multi-plane 2.5D/3D spatial depth system:
   * - Aerial-perspective horizon haze separating far vista from midground architecture
   * - True perspective-extruded side faces on pillars, mesas, peaks & trees (side-face shifts with screen X)
   * - Foreshortened 3D receding ground plane from distant horizon line to playable ground lip
   */
  private draw3DPerspectiveDepthPlanes(
    ctx: CanvasRenderingContext2D,
    th: number,
    cam: number,
    camY: number,
    tick: number,
    biomePal: { sunRgb: string; shaftRgb: string; nearHazeRgb: string },
    panoramaActive: boolean
  ): void {
    const horizonY = GY - 138 - camY * 0.04;
    const midBaseY = GY + 6 - camY * 0.16;
    const nearBaseY = GY + 22 - camY * 0.25;
    const nearFloorY = GY + 28 - camY * 0.27;
    const vanishX = W * 0.5;

    ctx.save();

    // 1. Aerial perspective atmospheric depth veil separating far vista from midground terrain
    const hazeGrad = ctx.createLinearGradient(0, horizonY - 130, 0, nearFloorY);
    hazeGrad.addColorStop(0, `rgba(${biomePal.sunRgb},0)`);
    hazeGrad.addColorStop(0.5, `rgba(${biomePal.sunRgb},${panoramaActive ? '0.075' : '0.13'})`);
    hazeGrad.addColorStop(1, `rgba(${biomePal.nearHazeRgb},${panoramaActive ? '0.18' : '0.22'})`);
    ctx.fillStyle = hazeGrad;
    ctx.fillRect(EXTENDED_MIN_X, horizonY - 130, EXTENDED_SPAN_W, nearFloorY - (horizonY - 130));

    // When painted 6-panel panorama is active, keep the vista unobstructed by flat boxy pillars or wireframe lines
    if (panoramaActive) {
      ctx.restore();
      return;
    }

    // 2. Far-mid 3D perspective plane (0.18x X, 0.04x Y — slow distant silhouette with aerial mist)
    const farShiftX = -(cam * 0.18);
    const farSpan = th === 2 ? 320 : th === 4 ? 380 : 340;
    let farStart = ((farShiftX % farSpan) + farSpan) % farSpan;
    if (farStart > EXTENDED_MIN_X - farSpan) farStart -= farSpan;

    ctx.save();
    ctx.globalAlpha = panoramaActive ? 0.24 : 0.44;
    for (let x = farStart, i = 0; x < EXTENDED_MAX_X + farSpan; x += farSpan, i++) {
      const cx = x + farSpan * 0.5;
      const perspShift = Math.max(-28, Math.min(28, (vanishX - cx) * 0.052));
      if (th === 0 || th === 5 || th === 6) {
        const w = 42;
        const h = 114 + (i % 3) * 20;
        ctx.fillStyle = th === 6 ? 'rgba(54,28,96,0.72)' : th === 5 ? 'rgba(52,58,88,0.68)' : 'rgba(68,38,48,0.68)';
        ctx.fillRect(cx - w * 0.5, horizonY - h + 48, w, h);
        ctx.fillStyle = 'rgba(18,10,28,0.54)';
        ctx.beginPath();
        const sideX = perspShift >= 0 ? cx + w * 0.5 : cx - w * 0.5;
        ctx.moveTo(sideX, horizonY - h + 48);
        ctx.lineTo(sideX + perspShift, horizonY - h + 56);
        ctx.lineTo(sideX + perspShift, horizonY + 48);
        ctx.lineTo(sideX, horizonY + 48);
        ctx.closePath();
        ctx.fill();
      } else if (th === 1 || th === 4) {
        const peakH = 134 + (i % 2) * 32;
        const peakX = cx + perspShift * 0.65;
        ctx.fillStyle = th === 1 ? 'rgba(42,74,122,0.72)' : 'rgba(52,18,22,0.74)';
        ctx.beginPath();
        ctx.moveTo(cx - farSpan * 0.48, horizonY + 46);
        ctx.lineTo(peakX, horizonY - peakH + 46);
        ctx.lineTo(cx + farSpan * 0.48, horizonY + 46);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = th === 1 ? 'rgba(205,238,255,0.24)' : 'rgba(255,124,48,0.2)';
        ctx.beginPath();
        ctx.moveTo(cx - farSpan * 0.48, horizonY + 46);
        ctx.lineTo(peakX, horizonY - peakH + 46);
        ctx.lineTo(cx + 8, horizonY + 46);
        ctx.closePath();
        ctx.fill();
      } else if (th === 3) {
        const peakX = cx + (i % 2 === 0 ? -34 : 34);
        const crestY = horizonY - 48 - (i % 3) * 16;
        ctx.fillStyle = 'rgba(218,142,68,0.54)';
        ctx.beginPath();
        ctx.moveTo(cx - farSpan * 0.55, horizonY + 48);
        ctx.quadraticCurveTo(cx - farSpan * 0.2, crestY + 14, peakX, crestY);
        ctx.lineTo(cx + 12, horizonY + 48);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(92,42,18,0.5)';
        ctx.beginPath();
        ctx.moveTo(peakX, crestY);
        ctx.quadraticCurveTo(cx + farSpan * 0.25, crestY + 14, cx + farSpan * 0.55, horizonY + 48);
        ctx.lineTo(cx + 12, horizonY + 48);
        ctx.closePath();
        ctx.fill();
      } else {
        const tw = 22 + (i % 2) * 8;
        const thH = 122 + (i % 3) * 24;
        ctx.fillStyle = 'rgba(18,46,32,0.68)';
        ctx.fillRect(cx - tw * 0.5, horizonY - thH + 46, tw, thH);
        ctx.fillStyle = 'rgba(32,74,46,0.54)';
        ctx.beginPath();
        ctx.ellipse(cx + perspShift * 0.45, horizonY - thH + 50, 76, 26, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 3. Foreshortened 3D receding ground plane between horizonY and nearFloorY
    const floorSpanH = Math.max(28, nearFloorY - horizonY);
    const floorGrad = ctx.createLinearGradient(0, horizonY, 0, nearFloorY);
    floorGrad.addColorStop(0, `rgba(${biomePal.sunRgb},${panoramaActive ? '0.045' : '0.09'})`);
    floorGrad.addColorStop(0.45, `rgba(${biomePal.nearHazeRgb},${panoramaActive ? '0.11' : '0.17'})`);
    floorGrad.addColorStop(1, `rgba(${biomePal.nearHazeRgb},${panoramaActive ? '0.22' : '0.32'})`);
    ctx.fillStyle = floorGrad;
    ctx.fillRect(EXTENDED_MIN_X, horizonY, EXTENDED_SPAN_W, floorSpanH);

    // Quadratic horizontal depth bands creating strong stereoscopic 3D ground foreshortening
    ctx.strokeStyle = `rgba(${biomePal.sunRgb},${panoramaActive ? '0.14' : '0.22'})`;
    ctx.lineWidth = 1.15;
    const depthBands = 6;
    for (let b = 1; b <= depthBands; b++) {
      const t = b / depthBands;
      const y = horizonY + floorSpanH * (t * t);
      ctx.globalAlpha = 0.22 + t * 0.62;
      ctx.beginPath();
      ctx.moveTo(EXTENDED_MIN_X, y);
      ctx.lineTo(EXTENDED_MAX_X, y);
      ctx.stroke();
    }

    // Perspective-converging ground ribs (near end sweeps at 0.78x while far end trails at ~0.22x)
    const gridPeriod = 150;
    const gridShift = -(cam * 0.78);
    let gridStart = ((gridShift % gridPeriod) + gridPeriod) % gridPeriod;
    if (gridStart > EXTENDED_MIN_X - gridPeriod) gridStart -= gridPeriod;
    ctx.globalAlpha = panoramaActive ? 0.22 : 0.34;
    ctx.strokeStyle = `rgba(${biomePal.sunRgb},0.56)`;
    ctx.lineWidth = 1.25;
    for (let gx = gridStart; gx < EXTENDED_MAX_X + gridPeriod; gx += gridPeriod) {
      const topX = vanishX + (gx - vanishX) * 0.28;
      ctx.beginPath();
      ctx.moveTo(topX, horizonY);
      ctx.lineTo(gx, nearFloorY);
      ctx.stroke();
    }

    // 4. Mid-near 2.5D extruded structures (0.50x X, 0.16x Y) with pronounced stereoscopic side-face swing
    const midSpan = th === 2 ? 360 : 320;
    const midShiftX = -(cam * 0.5);
    let midStart = ((midShiftX % midSpan) + midSpan) % midSpan;
    if (midStart > EXTENDED_MIN_X - midSpan) midStart -= midSpan;

    ctx.globalAlpha = panoramaActive ? 0.36 : 0.56;
    for (let x = midStart, i = 0; x < EXTENDED_MAX_X + midSpan; x += midSpan, i++) {
      const cx = x + midSpan * 0.5;
      const perspSide = Math.max(-38, Math.min(38, (vanishX - cx) * 0.082));
      if (th === 0 || th === 5 || th === 6) {
        const pw = 36;
        const ph = 156 + (i % 2) * 28;
        const topY = midBaseY - ph;
        const frontGrad = ctx.createLinearGradient(cx - pw * 0.5, topY, cx + pw * 0.5, midBaseY);
        if (th === 6) {
          frontGrad.addColorStop(0, 'rgba(98,62,148,0.82)');
          frontGrad.addColorStop(1, 'rgba(34,18,66,0.86)');
        } else if (th === 5) {
          frontGrad.addColorStop(0, 'rgba(136,132,148,0.78)');
          frontGrad.addColorStop(1, 'rgba(42,42,64,0.84)');
        } else {
          frontGrad.addColorStop(0, 'rgba(148,104,68,0.8)');
          frontGrad.addColorStop(1, 'rgba(48,26,34,0.86)');
        }
        ctx.fillStyle = frontGrad;
        ctx.fillRect(cx - pw * 0.5, topY, pw, ph);

        const sideEdgeX = perspSide >= 0 ? cx + pw * 0.5 : cx - pw * 0.5;
        ctx.fillStyle = 'rgba(16,8,26,0.7)';
        ctx.beginPath();
        ctx.moveTo(sideEdgeX, topY);
        ctx.lineTo(sideEdgeX + perspSide, topY + 14);
        ctx.lineTo(sideEdgeX + perspSide, midBaseY - 10);
        ctx.lineTo(sideEdgeX, midBaseY);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = `rgba(${biomePal.sunRgb},0.48)`;
        ctx.fillRect(cx - pw * 0.5 - 3, topY - 4, pw + 6, 4);
      } else if (th === 1 || th === 4) {
        const w = 56;
        const ph = 158 + (i % 3) * 26;
        const topY = midBaseY - ph;
        const apexX = cx + perspSide * 0.55;
        ctx.fillStyle = th === 1 ? 'rgba(92,158,214,0.76)' : 'rgba(66,26,24,0.82)';
        ctx.beginPath();
        ctx.moveTo(cx - w * 0.5, midBaseY);
        ctx.lineTo(apexX, topY);
        ctx.lineTo(cx + 4, midBaseY);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = th === 1 ? 'rgba(20,38,76,0.76)' : 'rgba(22,8,12,0.84)';
        ctx.beginPath();
        ctx.moveTo(apexX, topY);
        ctx.lineTo(cx + w * 0.5 + perspSide * 0.38, midBaseY);
        ctx.lineTo(cx + 4, midBaseY);
        ctx.closePath();
        ctx.fill();

        if (th === 4) {
          const emberPulse = 0.45 + 0.35 * Math.sin(tick * 0.08 + i);
          ctx.strokeStyle = `rgba(255,126,42,${emberPulse.toFixed(2)})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(apexX, topY + 18);
          ctx.lineTo(cx + 4, midBaseY - 12);
          ctx.stroke();
        }
      } else if (th === 3) {
        const mw = 70;
        const mh = 124 + (i % 2) * 30;
        const topY = midBaseY - mh;
        ctx.fillStyle = 'rgba(156,88,42,0.78)';
        ctx.beginPath();
        ctx.moveTo(cx - mw * 0.56, midBaseY);
        ctx.lineTo(cx - mw * 0.38, topY);
        ctx.lineTo(cx + mw * 0.38, topY);
        ctx.lineTo(cx + mw * 0.56, midBaseY);
        ctx.closePath();
        ctx.fill();

        const edgeX = perspSide >= 0 ? cx + mw * 0.38 : cx - mw * 0.38;
        const botEdgeX = perspSide >= 0 ? cx + mw * 0.56 : cx - mw * 0.56;
        ctx.fillStyle = 'rgba(64,28,12,0.74)';
        ctx.beginPath();
        ctx.moveTo(edgeX, topY);
        ctx.lineTo(edgeX + perspSide, topY + 12);
        ctx.lineTo(botEdgeX + perspSide * 0.9, midBaseY - 8);
        ctx.lineTo(botEdgeX, midBaseY);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 5. Near-background rapid stereoscopic stratum (0.76x X, 0.25x Y) right behind combat platforms
    const nearSpan = 460;
    const nearShiftX = -(cam * 0.76);
    let nearStart = ((nearShiftX % nearSpan) + nearSpan) % nearSpan;
    if (nearStart > EXTENDED_MIN_X - nearSpan) nearStart -= nearSpan;
    ctx.globalAlpha = panoramaActive ? 0.22 : 0.36;
    for (let x = nearStart, i = 0; x < EXTENDED_MAX_X + nearSpan; x += nearSpan, i++) {
      const cx = x + 150;
      const perspNear = Math.max(-42, Math.min(42, (vanishX - cx) * 0.1));
      const bw = 38;
      const bh = 84 + (i % 2) * 28;
      const topY = nearBaseY - bh;
      ctx.fillStyle = `rgba(${biomePal.nearHazeRgb},0.82)`;
      ctx.fillRect(cx - bw * 0.5, topY, bw, bh);
      const edgeX = perspNear >= 0 ? cx + bw * 0.5 : cx - bw * 0.5;
      ctx.fillStyle = 'rgba(10,5,18,0.62)';
      ctx.beginPath();
      ctx.moveTo(edgeX, topY);
      ctx.lineTo(edgeX + perspNear * 0.85, topY + 10);
      ctx.lineTo(edgeX + perspNear * 0.85, nearBaseY - 6);
      ctx.lineTo(edgeX, nearBaseY);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  private drawAnimatedSkyLife(
    ctx: CanvasRenderingContext2D,
    th: number,
    cam: number,
    camY: number,
    tick: number,
    biomePal: { sunRgb: string; shaftRgb: string; nearHazeRgb: string }
  ): void {
    const syShift = -camY * 0.06;
    ctx.save();

    if (th === 1) {
      // Alborz: Twinkling alpine stars + multi-band undulating aurora curtains
      for (let s = 0; s < 18; s++) {
        const sx = (((s * 147 - cam * 0.04) % EXTENDED_SPAN_W) + EXTENDED_SPAN_W) % EXTENDED_SPAN_W + EXTENDED_MIN_X;
        const sy = 22 + ((s * 59) % 115) + syShift;
        const tw = 0.25 + 0.55 * (Math.sin(tick * 0.06 + s * 2.4) * 0.5 + 0.5);
        ctx.fillStyle = `rgba(220,242,255,${tw.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s % 3 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'screen';
      for (let band = 0; band < 3; band++) {
        const baseY = 52 + band * 28 + syShift;
        const grad = ctx.createLinearGradient(0, baseY - 32, 0, baseY + 38);
        grad.addColorStop(0, 'rgba(90,245,215,0)');
        grad.addColorStop(
          0.5,
          band === 0
            ? 'rgba(95,245,215,0.2)'
            : band === 1
              ? 'rgba(145,195,255,0.16)'
              : 'rgba(165,130,255,0.12)'
        );
        grad.addColorStop(1, 'rgba(90,245,215,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(EXTENDED_MIN_X, baseY - 26);
        for (let x = EXTENDED_MIN_X; x <= EXTENDED_MAX_X; x += 56) {
          const wave =
            Math.sin(x * 0.0055 + cam * 0.001 + tick * (0.02 + band * 0.004) + band * 1.9) * 20 +
            Math.cos(x * 0.011 - tick * 0.015) * 6;
          ctx.lineTo(x, baseY - 12 + wave);
        }
        for (let x = EXTENDED_MAX_X; x >= EXTENDED_MIN_X; x -= 56) {
          const wave =
            Math.sin(x * 0.0055 + cam * 0.001 + tick * (0.02 + band * 0.004) + band * 1.9) * 20 +
            Math.cos(x * 0.011 - tick * 0.015) * 6;
          ctx.lineTo(x, baseY + 28 + wave);
        }
        ctx.closePath();
        ctx.fill();
      }
    } else if (th === 5) {
      // Alamut Moonlit Fortress: Full silver moon & high mountain stars
      for (let s = 0; s < 16; s++) {
        const sx = (((s * 163 - cam * 0.03) % EXTENDED_SPAN_W) + EXTENDED_SPAN_W) % EXTENDED_SPAN_W + EXTENDED_MIN_X;
        const sy = 20 + ((s * 61) % 120) + syShift;
        const tw = 0.28 + 0.52 * (Math.sin(tick * 0.055 + s * 2.1) * 0.5 + 0.5);
        ctx.fillStyle = `rgba(210,232,255,${tw.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s % 3 === 0 ? 1.6 : 1.0, 0, Math.PI * 2);
        ctx.fill();
      }
      const mx = W * 0.72 - cam * 0.04;
      const my = 92 + syShift;
      const mg = ctx.createRadialGradient(mx, my, 8, mx, my, 92);
      mg.addColorStop(0, 'rgba(225,240,255,0.45)');
      mg.addColorStop(0.45, 'rgba(170,205,255,0.16)');
      mg.addColorStop(1, 'rgba(140,180,255,0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, 92, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(235,244,255,0.85)';
      ctx.beginPath();
      ctx.arc(mx, my, 24, 0, Math.PI * 2);
      ctx.fill();
    } else if (th === 6 || th === 4) {
      // Mount Qaf & Simurgh's Nest / Ecbatana: Twinkling stars, turquoise-violet nebula & floating monolith silhouettes
      for (let s = 0; s < 24; s++) {
        const sx = (((s * 133 - cam * 0.04) % EXTENDED_SPAN_W) + EXTENDED_SPAN_W) % EXTENDED_SPAN_W + EXTENDED_MIN_X;
        const sy = 18 + ((s * 67) % 145) + syShift;
        const tw = 0.28 + 0.6 * (Math.sin(tick * 0.07 + s * 1.7) * 0.5 + 0.5);
        ctx.fillStyle = s % 2 === 0 ? `rgba(135,248,238,${tw.toFixed(3)})` : `rgba(240,210,255,${tw.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s % 4 === 0 ? 1.9 : 1.15, 0, Math.PI * 2);
        ctx.fill();
      }
      const ex = W * 0.54 - cam * 0.06;
      const ey = 122 + syShift;
      ctx.globalCompositeOperation = 'screen';
      for (let r = 0; r < 3; r++) {
        ctx.save();
        ctx.translate(ex, ey);
        ctx.rotate(tick * (r % 2 === 0 ? 0.0038 : -0.0048));
        ctx.strokeStyle =
          r === 0
            ? 'rgba(120,245,235,0.24)'
            : r === 1
              ? 'rgba(255,212,135,0.22)'
              : 'rgba(185,120,255,0.18)';
        ctx.lineWidth = r === 1 ? 1.6 : 2.1;
        ctx.setLineDash(r === 2 ? [8, 16] : [18, 12]);
        ctx.beginPath();
        ctx.arc(0, 0, 86 + r * 28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      // Distant floating monolith silhouettes in sky
      ctx.globalCompositeOperation = 'source-over';
      for (let m = 0; m < 4; m++) {
        const mx =
          (((m * 420 - cam * 0.22) % EXTENDED_SPAN_W) + EXTENDED_SPAN_W) % EXTENDED_SPAN_W +
          EXTENDED_MIN_X;
        const my = 115 + (m % 2) * 38 + Math.sin(tick * 0.028 + m * 1.9) * 9 + syShift;
        ctx.fillStyle = 'rgba(24,14,48,0.48)';
        ctx.beginPath();
        ctx.moveTo(mx - 18, my);
        ctx.lineTo(mx, my - 54);
        ctx.lineTo(mx + 18, my);
        ctx.lineTo(mx, my + 24);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(120,248,236,0.28)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }

    // Gliding distant Persian falcons / doves with articulated wings & atmospheric depth across open sky
    if (th === 0 || th === 1 || th === 3 || th === 5) {
      const birdCount = th === 5 ? 5 : 4;
      const bodyFill =
        th === 5
          ? 'rgba(248,236,214,0.56)'
          : th === 3
            ? 'rgba(98,42,18,0.44)'
            : 'rgba(38,20,48,0.42)';
      const rimStroke =
        th === 5
          ? 'rgba(255,250,238,0.7)'
          : `rgba(${biomePal.sunRgb},0.38)`;
      for (let i = 0; i < birdCount; i++) {
        const bx =
          (((i * 380 + tick * (0.48 + i * 0.08) - cam * 0.16) % EXTENDED_SPAN_W) + EXTENDED_SPAN_W) %
            EXTENDED_SPAN_W +
          EXTENDED_MIN_X;
        const by = 114 + (i % 3) * 32 + Math.sin(tick * 0.032 + i * 1.7) * 9 + syShift;
        const depthScale = 0.72 + (i % 3) * 0.16;
        const flapCycle = Math.sin(tick * 0.12 + i * 2.1);
        const glideMask = Math.sin(tick * 0.024 + i * 1.3) > 0.35 ? 0.35 : 1;
        const innerY = -flapCycle * 4.2 * glideMask * depthScale;
        const tipY = (-flapCycle * 7.8 + Math.cos(tick * 0.12 + i * 2.1) * 2.4) * glideMask * depthScale;
        const span = 14 * depthScale;
        const bank = flapCycle * 0.08 * glideMask;

        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(bank);
        ctx.fillStyle = bodyFill;

        // Articulated inner + outer raptor/dove wings
        ctx.beginPath();
        ctx.moveTo(0, -1.6 * depthScale);
        ctx.quadraticCurveTo(span * 0.42, innerY - 3.6 * depthScale, span, tipY);
        ctx.quadraticCurveTo(span * 0.56, innerY + 1.4 * depthScale, 2.8 * depthScale, 1.4 * depthScale);
        // Tapered fanned tail
        ctx.lineTo(-4.5 * depthScale, 4.2 * depthScale);
        ctx.lineTo(-7.2 * depthScale, 1.8 * depthScale);
        ctx.lineTo(-3.2 * depthScale, 0.8 * depthScale);
        // Left swept wing
        ctx.quadraticCurveTo(-span * 0.48, innerY + 1.2 * depthScale, -span * 0.94, tipY + 1.1 * depthScale);
        ctx.quadraticCurveTo(-span * 0.4, innerY - 3.2 * depthScale, 0, -1.6 * depthScale);
        ctx.closePath();
        ctx.fill();

        // Warm atmospheric catchlight along upper leading wing edge
        ctx.strokeStyle = rimStroke;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-span * 0.86, tipY + 0.8 * depthScale);
        ctx.quadraticCurveTo(-span * 0.38, innerY - 3.1 * depthScale, 0, -1.6 * depthScale);
        ctx.quadraticCurveTo(span * 0.4, innerY - 3.4 * depthScale, span * 0.92, tipY);
        ctx.stroke();

        ctx.restore();
      }
    }

    // Damavand (th 4): Rising dark volcanic ash plumes & glowing crater illumination
    if (th === 4) {
      for (let i = 0; i < 6; i++) {
        const px =
          (((i * 290 - cam * 0.28) % EXTENDED_SPAN_W) + EXTENDED_SPAN_W) % EXTENDED_SPAN_W + EXTENDED_MIN_X;
        for (let p = 0; p < 4; p++) {
          const cycle = (tick * 0.45 + i * 37 + p * 42) % 168;
          const t = cycle / 168;
          const puffX = px + Math.sin(tick * 0.02 + p + i) * 16 + t * 28;
          const puffY = GY - 125 - t * 155 + syShift;
          const puffR = 26 + t * 44;
          const a = Math.sin(t * Math.PI) * 0.16;
          const sg = ctx.createRadialGradient(puffX, puffY, 4, puffX, puffY, puffR);
          sg.addColorStop(0, `rgba(42,18,22,${a.toFixed(3)})`);
          sg.addColorStop(1, 'rgba(42,18,22,0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(puffX, puffY, puffR, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) {
        const px =
          (((i * 250 - cam * 0.25) % EXTENDED_SPAN_W) + EXTENDED_SPAN_W) % EXTENDED_SPAN_W + EXTENDED_MIN_X;
        const py = GY - 110 + syShift;
        const glowR = 92 + Math.sin(tick * 0.045 + i) * 20;
        const mg = ctx.createRadialGradient(px, py, 4, px, py, glowR);
        mg.addColorStop(0, `rgba(${biomePal.sunRgb},0.22)`);
        mg.addColorStop(1, `rgba(${biomePal.sunRgb},0)`);
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(px, py, glowR, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawAnimatedHorizonEffects(
    ctx: CanvasRenderingContext2D,
    th: number,
    cam: number,
    camY: number,
    tick: number,
    biomePal: { sunRgb: string; shaftRgb: string; nearHazeRgb: string },
    panoramaActive: boolean,
    tiles: BiomeParallaxTiles
  ): void {
    const hzY = GY - 68 - camY * 0.08;
    ctx.save();

    if (th === 0) {
      if (!panoramaActive) {
        const cypressPeriod = 340;
        let startC = ((-(cam * 0.34) % cypressPeriod) + cypressPeriod) % cypressPeriod;
        if (startC > EXTENDED_MIN_X - cypressPeriod) startC -= cypressPeriod;
        for (let x = startC, idx = 0; x < EXTENDED_MAX_X + cypressPeriod; x += cypressPeriod, idx++) {
          const sway = Math.sin(tick * 0.028 + idx * 1.4) * 4.5;
          const baseY = hzY + 56;
          const treeH = 74 + (idx % 3) * 18;
          ctx.fillStyle = 'rgba(26,18,34,0.34)';
          ctx.beginPath();
          ctx.moveTo(x - 11, baseY);
          ctx.quadraticCurveTo(x - 13, baseY - treeH * 0.55, x + sway, baseY - treeH);
          ctx.quadraticCurveTo(x + 13, baseY - treeH * 0.55, x + 11, baseY);
          ctx.closePath();
          ctx.fill();

          if (idx % 2 === 0) {
            const sx = x + 68;
            const sy = baseY - 52;
            ctx.strokeStyle = 'rgba(218,170,74,0.42)';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(sx, baseY);
            ctx.lineTo(sx, sy);
            ctx.stroke();

            const wave1 = Math.sin(tick * 0.095 + idx) * 4.5;
            const wave2 = Math.cos(tick * 0.12 + idx) * 6;
            ctx.fillStyle = 'rgba(154,28,44,0.52)';
            ctx.beginPath();
            ctx.moveTo(sx, sy + 2);
            ctx.quadraticCurveTo(sx + 16, sy + 4 + wave1, sx + 30, sy + 7 + wave2);
            ctx.lineTo(sx + 25, sy + 13 + wave2 * 0.7);
            ctx.lineTo(sx + 30, sy + 19 + wave2);
            ctx.quadraticCurveTo(sx + 15, sy + 18 + wave1, sx, sy + 17);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // Subtle flickering golden ember glints in far terrace depth (cached sprite)
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) {
        const bx =
          (((i * 360 - cam * 0.28) % EXTENDED_SPAN_W) + EXTENDED_SPAN_W) % EXTENDED_SPAN_W + EXTENDED_MIN_X;
        const by = hzY + 26 + (i % 2) * 14;
        const flicker = 0.72 + 0.28 * Math.sin(tick * 0.19 + i * 2.3);
        const r = 34 * flicker;
        ctx.globalAlpha = (panoramaActive ? 0.16 : 0.28) * flicker;
        ctx.drawImage(tiles.glowSun, bx - r, by - r, r * 2, r * 2);
      }
    } else if (th === 1) {
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < 10; i++) {
        const sx =
          (((i * 240 - tick * (2.2 + (i % 3) * 0.35) - cam * 0.32) % EXTENDED_SPAN_W) + EXTENDED_SPAN_W) %
            EXTENDED_SPAN_W +
          EXTENDED_MIN_X;
        const sy = hzY - 40 + (i % 4) * 26 + Math.sin(tick * 0.04 + i) * 7;
        const len = 75 + (i % 3) * 35;
        ctx.strokeStyle = 'rgba(220,244,255,0.14)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + len, sy + 12);
        ctx.stroke();
      }
    } else if (th === 2) {
      if (!panoramaActive) {
        const treePeriod = 220;
        let startT = ((-(cam * 0.34) % treePeriod) + treePeriod) % treePeriod;
        if (startT > EXTENDED_MIN_X - treePeriod) startT -= treePeriod;
        for (let x = startT, idx = 0; x < EXTENDED_MAX_X + treePeriod; x += treePeriod, idx++) {
          const sway = Math.sin(tick * 0.026 + idx * 1.3) * 6;
          const thH = 105 + (idx % 3) * 30;
          const baseY = hzY + 66;
          ctx.fillStyle = idx % 2 === 0 ? 'rgba(12,34,24,0.34)' : 'rgba(20,48,32,0.26)';
          ctx.beginPath();
          ctx.moveTo(x - 16, baseY);
          ctx.quadraticCurveTo(x - 8 + sway * 0.4, baseY - thH * 0.55, x + sway, baseY - thH);
          ctx.quadraticCurveTo(x + 12 + sway * 0.4, baseY - thH * 0.55, x + 16, baseY);
          ctx.closePath();
          ctx.fill();
        }
      }

      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 8; i++) {
        const fx =
          (((i * 270 + Math.sin(tick * 0.016 + i) * 24 - cam * 0.34) % EXTENDED_SPAN_W) + EXTENDED_SPAN_W) %
            EXTENDED_SPAN_W +
          EXTENDED_MIN_X;
        const fy = hzY - 90 + ((i * 53) % 140) + Math.cos(tick * 0.026 + i * 1.4) * 14;
        const pulse = Math.max(0.12, Math.sin(tick * 0.08 + i * 1.9) * 0.5 + 0.5);
        const r = 6.5 * pulse + 2;
        ctx.globalAlpha = 0.24 * pulse;
        ctx.drawImage(tiles.glowAccent, fx - r, fy - r, r * 2, r * 2);
      }
    } else if (th === 3) {
      ctx.globalCompositeOperation = 'screen';
      for (let b = 0; b < 3; b++) {
        const y0 = hzY + b * 22;
        ctx.strokeStyle = `rgba(255,224,148,${0.1 - b * 0.02})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let x = EXTENDED_MIN_X; x <= EXTENDED_MAX_X; x += 64) {
          const y = y0 + Math.sin(x * 0.022 + tick * 0.08 + b * 2.1 - cam * 0.006) * 4;
          if (x === EXTENDED_MIN_X) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      for (let s = 0; s < 8; s++) {
        const sx =
          (((s * 280 - tick * 2.8 - cam * 0.34) % EXTENDED_SPAN_W) + EXTENDED_SPAN_W) % EXTENDED_SPAN_W +
          EXTENDED_MIN_X;
        const sy = hzY + 14 + (s % 4) * 15;
        ctx.strokeStyle = 'rgba(255,212,135,0.14)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + 130, sy + Math.sin(tick * 0.05 + s) * 3.5);
        ctx.stroke();
      }
    } else if (th === 4) {
      ctx.globalCompositeOperation = 'lighter';
      const pulse = 0.78 + 0.24 * Math.sin(tick * 0.055);
      for (let v = 0; v < 5; v++) {
        const vx =
          (((v * 410 - cam * 0.3) % EXTENDED_SPAN_W) + EXTENDED_SPAN_W) % EXTENDED_SPAN_W + EXTENDED_MIN_X;
        const r = 64 * pulse;
        ctx.globalAlpha = 0.2 * pulse;
        ctx.drawImage(tiles.glowAccent, vx - r, hzY + 16 - r, r * 2, r * 2);
      }
    } else if (th === 5) {
      if (!panoramaActive) {
        const span = 290;
        let startA = ((-(cam * 0.34) % span) + span) % span;
        if (startA > EXTENDED_MIN_X - span) startA -= span;
        for (let x = startA, idx = 0; x < EXTENDED_MAX_X + span; x += span, idx++) {
          const baseY = hzY + 56;
          const towH = 92 + (idx % 3) * 26;
          ctx.fillStyle = 'rgba(14,16,30,0.6)';
          ctx.fillRect(x - 24, baseY - towH, 48, towH + 12);
          ctx.fillStyle = 'rgba(20,22,38,0.46)';
          ctx.fillRect(x + 24, baseY - 52, span - 48, 60);
        }
      }
      ctx.globalCompositeOperation = 'lighter';
      for (let w = 0; w < 10; w++) {
        const wx =
          (((w * 240 + tick * 0.35 - cam * 0.34) % EXTENDED_SPAN_W) + EXTENDED_SPAN_W) % EXTENDED_SPAN_W +
          EXTENDED_MIN_X;
        const wy = hzY + 34 + (w % 3) * 7;
        const glint = Math.max(0.08, Math.sin(tick * 0.09 + w * 1.9) * 0.5 + 0.5);
        ctx.fillStyle = `rgba(180,215,255,${(0.2 * glint).toFixed(3)})`;
        ctx.fillRect(wx - 10 * glint, wy, 20 * glint, 2);
      }
    } else {
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) {
        const bx =
          (((i * 340 - cam * 0.3) % EXTENDED_SPAN_W) + EXTENDED_SPAN_W) % EXTENDED_SPAN_W + EXTENDED_MIN_X;
        const by = hzY + 14 + (i % 3) * 12;
        const flicker = 0.72 + 0.28 * Math.sin(tick * 0.16 + i * 2.1);
        const r = 30 * flicker;
        ctx.globalAlpha = (panoramaActive ? 0.18 : 0.3) * flicker;
        ctx.drawImage(tiles.glowAccent, bx - r, by - r, r * 2, r * 2);
      }
    }

    ctx.restore();
  }

  private drawBackgroundSuspendedParticles(
    ctx: CanvasRenderingContext2D,
    th: number,
    cam: number,
    camY: number,
    tick: number,
    depth: number,
    count: number,
    _biomePal: { sunRgb: string; shaftRgb: string; nearHazeRgb: string },
    planeIdx: number,
    tiles: BiomeParallaxTiles
  ): void {
    const isEmberBiome = th === 4 || th === 0 || th === 6;
    const isSnowBiome = th === 1;
    const isForestBiome = th === 2;
    const spanY = H + 260;

    ctx.save();
    ctx.globalCompositeOperation = isSnowBiome ? 'source-over' : 'lighter';

    for (let i = 0; i < count; i++) {
      const seed = (i + 1) * (th * 19 + planeIdx * 41 + 13);
      const h1 = ((seed * 2654435761) >>> 0) / 4294967296;
      const h2 = (((seed + 7) * 2246822519) >>> 0) / 4294967296;
      const h3 = (((seed + 13) * 3266489917) >>> 0) / 4294967296;

      const vxDrift = isSnowBiome ? -0.55 : th === 3 ? -1.45 : isEmberBiome ? 0.25 : 0.14;
      const vyDrift = isEmberBiome ? -(0.38 + h2 * 0.62) : isSnowBiome ? 0.52 + h2 * 0.48 : -(0.08 + h2 * 0.16);

      const rawX =
        h1 * EXTENDED_SPAN_W +
        tick * vxDrift -
        cam * depth +
        this.velLagOffset * (planeIdx === 0 ? 0.35 : 0.65);
      const x = (((rawX % EXTENDED_SPAN_W) + EXTENDED_SPAN_W) % EXTENDED_SPAN_W) + EXTENDED_MIN_X;

      const rawY = h2 * spanY + tick * vyDrift - camY * (depth * 0.45);
      const y = (((rawY % spanY) + spanY) % spanY) - 120;

      const swayX = Math.sin(tick * (0.025 + h3 * 0.02) + i * 1.3) * (isForestBiome ? 8 : 5);
      const px = x + swayX;
      const twinkle = 0.55 + 0.45 * Math.sin(tick * 0.065 + i * 2.1);
      const radius = (planeIdx === 0 ? 1.1 : 1.45) + h3 * 0.85;
      const alpha = (planeIdx === 0 ? 0.13 : 0.18) * twinkle;

      if (isSnowBiome) {
        ctx.fillStyle = `rgba(232,246,255,${(alpha * 1.35).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, y, radius * 0.85, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const sprite = h3 > 0.48 ? tiles.glowAccent : tiles.glowSun;
        const r = radius * 1.75;
        ctx.globalAlpha = Math.min(0.28, alpha * 1.15);
        ctx.drawImage(sprite, px - r, y - r, r * 2, r * 2);
      }
    }

    ctx.restore();
  }

  private drawArenaKhanBackdrop(
    ctx: CanvasRenderingContext2D,
    th: number,
    cam: number,
    camY: number,
    tick: number,
    biomePal: { sunRgb: string; shaftRgb: string; nearHazeRgb: string }
  ): void {
    const baseY = GY - camY * 0.16;
    // Smooth bounded Arena silhouette parallax (0.34x) so it harmonizes with pano & midground
    const shiftX = -cam * 0.34;
    ctx.save();
    ctx.globalAlpha = 0.76;

    if (th === 0) {
      // Persepolis Arena: Apadana grand limestone colonnade, twin-bull capitals & royal crimson standards
      const rearWallY = baseY - 122;
      ctx.fillStyle = 'rgba(42,20,38,0.54)';
      ctx.fillRect(EXTENDED_MIN_X, rearWallY, EXTENDED_SPAN_W, 145);
      ctx.fillStyle = 'rgba(232,184,90,0.28)';
      ctx.fillRect(EXTENDED_MIN_X, rearWallY - 5, EXTENDED_SPAN_W, 5);

      const colSpan = 190;
      let start = ((shiftX % colSpan) + colSpan) % colSpan;
      if (start > EXTENDED_MIN_X - colSpan) start -= colSpan;
      for (let x = start, i = 0; x < EXTENDED_MAX_X + colSpan; x += colSpan, i++) {
        // Fluted Apadana column
        ctx.fillStyle = 'rgba(54,28,44,0.62)';
        ctx.fillRect(x - 14, baseY - 245, 28, 255);
        ctx.fillStyle = 'rgba(246,204,116,0.24)';
        ctx.fillRect(x - 14, baseY - 245, 5, 255);
        ctx.fillRect(x - 24, baseY - 258, 48, 13);
        ctx.fillRect(x - 20, baseY - 14, 40, 16);

        // Fluttering Achaemenid banner between columns
        if (i % 2 === 0) {
          const bx = x + colSpan * 0.5;
          const sway = Math.sin(tick * 0.06 + i * 1.3) * 4;
          ctx.fillStyle = 'rgba(136,24,40,0.68)';
          ctx.beginPath();
          ctx.moveTo(bx - 12, rearWallY + 4);
          ctx.lineTo(bx + 12, rearWallY + 4);
          ctx.lineTo(bx + 12 + sway, rearWallY + 64);
          ctx.lineTo(bx + sway, rearWallY + 52);
          ctx.lineTo(bx - 12 + sway, rearWallY + 64);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(246,196,83,0.45)';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      }
      ctx.fillStyle = 'rgba(38,18,34,0.58)';
      ctx.fillRect(EXTENDED_MIN_X, baseY - 270, EXTENDED_SPAN_W, 14);
    } else if (th === 1) {
      // Alborz Arena: Frozen mountain bastion walls, crystal obelisks & snow-laden peaks
      const span = 230;
      let start = ((shiftX % span) + span) % span;
      if (start > EXTENDED_MIN_X - span) start -= span;
      ctx.fillStyle = 'rgba(18,32,62,0.52)';
      ctx.fillRect(EXTENDED_MIN_X, baseY - 96, EXTENDED_SPAN_W, 115);
      ctx.fillStyle = 'rgba(205,238,255,0.26)';
      ctx.fillRect(EXTENDED_MIN_X, baseY - 98, EXTENDED_SPAN_W, 4);

      for (let x = start, i = 0; x < EXTENDED_MAX_X + span; x += span, i++) {
        // Frosted alpine fortress spire
        ctx.fillStyle = 'rgba(24,44,80,0.64)';
        ctx.beginPath();
        ctx.moveTo(x - 34, baseY + 10);
        ctx.lineTo(x - 16, baseY - 225);
        ctx.lineTo(x, baseY - 258);
        ctx.lineTo(x + 16, baseY - 225);
        ctx.lineTo(x + 34, baseY + 10);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(190,238,255,0.34)';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Glowing frost obelisk between spires
        const ox = x + span * 0.5;
        const pulse = 0.22 + 0.1 * Math.sin(tick * 0.05 + i);
        ctx.fillStyle = `rgba(135,225,255,${pulse.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(ox - 12, baseY - 92);
        ctx.lineTo(ox, baseY - 178);
        ctx.lineTo(ox + 12, baseY - 92);
        ctx.closePath();
        ctx.fill();
      }
    } else if (th === 2) {
      // Hyrcanian Arena: Ancient mossy Caspian arcade & colossal forest sanctuary
      const span = 220;
      let start = ((shiftX % span) + span) % span;
      if (start > EXTENDED_MIN_X - span) start -= span;
      ctx.fillStyle = 'rgba(14,34,26,0.54)';
      ctx.fillRect(EXTENDED_MIN_X, baseY - 108, EXTENDED_SPAN_W, 125);

      for (let x = start, i = 0; x < EXTENDED_MAX_X + span; x += span, i++) {
        // Woodland temple archways
        ctx.fillStyle = 'rgba(18,46,34,0.64)';
        ctx.fillRect(x - 18, baseY - 235, 36, 245);
        ctx.beginPath();
        ctx.arc(x + span * 0.5, baseY - 135, 86, Math.PI, 0);
        ctx.lineWidth = 18;
        ctx.strokeStyle = 'rgba(20,52,36,0.52)';
        ctx.stroke();
        ctx.strokeStyle = 'rgba(110,190,115,0.22)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Hanging forest vines
        const sway = Math.sin(tick * 0.03 + i) * 5;
        ctx.strokeStyle = 'rgba(42,102,58,0.56)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x + span * 0.5, baseY - 220);
        ctx.quadraticCurveTo(x + span * 0.5 + sway, baseY - 170, x + span * 0.5 + sway * 1.4, baseY - 128);
        ctx.stroke();
      }
    } else if (th === 3) {
      // Lut Desert Arena: Sun-baked Kalut fortress colonnade & arched caravanserai parapet
      const span = 240;
      let start = ((shiftX % span) + span) % span;
      if (start > EXTENDED_MIN_X - span) start -= span;
      ctx.fillStyle = 'rgba(72,34,16,0.52)';
      ctx.fillRect(EXTENDED_MIN_X, baseY - 108, EXTENDED_SPAN_W, 125);
      ctx.fillStyle = 'rgba(255,204,120,0.28)';
      ctx.fillRect(EXTENDED_MIN_X, baseY - 110, EXTENDED_SPAN_W, 4);

      for (let x = start; x < EXTENDED_MAX_X + span; x += span) {
        ctx.fillStyle = 'rgba(84,42,18,0.6)';
        ctx.beginPath();
        ctx.moveTo(x - 42, baseY + 10);
        ctx.lineTo(x - 28, baseY - 196);
        ctx.lineTo(x + 28, baseY - 210);
        ctx.lineTo(x + 42, baseY + 10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,208,125,0.28)';
        ctx.fillRect(x - 28, baseY - 196, 56, 4);

        // Mud-brick merlons along rampart
        for (let m = 0; m < 3; m++) {
          ctx.fillStyle = 'rgba(92,46,20,0.56)';
          ctx.fillRect(x + 68 + m * 36, baseY - 124, 22, 16);
        }
      }
    } else if (th === 4) {
      // Damavand Arena: Volcanic basalt fortress walls, obsidian horns & pulsing magma seams
      const span = 220;
      let start = ((shiftX % span) + span) % span;
      if (start > EXTENDED_MIN_X - span) start -= span;
      ctx.fillStyle = 'rgba(24,8,16,0.64)';
      ctx.fillRect(EXTENDED_MIN_X, baseY - 112, EXTENDED_SPAN_W, 128);

      for (let x = start, i = 0; x < EXTENDED_MAX_X + span; x += span, i++) {
        ctx.fillStyle = 'rgba(32,10,18,0.68)';
        ctx.beginPath();
        ctx.moveTo(x - 34, baseY + 10);
        ctx.lineTo(x - 16, baseY - 224);
        ctx.lineTo(x, baseY - 252);
        ctx.lineTo(x + 16, baseY - 224);
        ctx.lineTo(x + 34, baseY + 10);
        ctx.closePath();
        ctx.fill();
        const pulse = 0.28 + 0.16 * Math.sin(tick * 0.08 + i * 1.4);
        ctx.strokeStyle = `rgba(255,112,42,${pulse.toFixed(3)})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(x - 7, baseY - 58);
        ctx.lineTo(x + 5, baseY - 138);
        ctx.lineTo(x - 2, baseY - 196);
        ctx.stroke();
      }
    } else if (th === 5) {
      // Pasargadae Arena: Stepped limestone sanctuary & Chahar-Bagh reflecting terrace
      const span = 200;
      let start = ((shiftX % span) + span) % span;
      if (start > EXTENDED_MIN_X - span) start -= span;
      // Central stepped Tomb-of-Cyrus homage silhouette
      const tombX = W * 0.5 + shiftX * 0.35;
      ctx.fillStyle = 'rgba(84,72,82,0.48)';
      for (let st = 0; st < 4; st++) {
        const sw = 190 - st * 26;
        ctx.fillRect(tombX - sw * 0.5, baseY - 18 - st * 15, sw, 15);
      }
      ctx.fillRect(tombX - 46, baseY - 132, 92, 60);
      ctx.beginPath();
      ctx.moveTo(tombX - 54, baseY - 132);
      ctx.lineTo(tombX, baseY - 158);
      ctx.lineTo(tombX + 54, baseY - 132);
      ctx.closePath();
      ctx.fill();

      for (let x = start; x < EXTENDED_MAX_X + span; x += span) {
        ctx.fillStyle = 'rgba(78,66,78,0.44)';
        ctx.fillRect(x - 12, baseY - 215, 24, 225);
        ctx.fillStyle = 'rgba(255,240,200,0.32)';
        ctx.fillRect(x - 18, baseY - 222, 36, 8);
      }
      ctx.fillStyle = `rgba(${biomePal.sunRgb},0.16)`;
      ctx.fillRect(EXTENDED_MIN_X, baseY - 62, EXTENDED_SPAN_W, 62);
    } else {
      // Ecbatana Arena: Seven-ringed Median bastion walls & twilight gold/amethyst towers
      const span = 200;
      let start = ((shiftX % span) + span) % span;
      if (start > EXTENDED_MIN_X - span) start -= span;
      ctx.fillStyle = 'rgba(30,14,54,0.56)';
      ctx.fillRect(EXTENDED_MIN_X, baseY - 118, EXTENDED_SPAN_W, 134);
      ctx.fillStyle = 'rgba(225,168,255,0.28)';
      ctx.fillRect(EXTENDED_MIN_X, baseY - 122, EXTENDED_SPAN_W, 4);
      ctx.fillStyle = 'rgba(246,196,83,0.24)';
      ctx.fillRect(EXTENDED_MIN_X, baseY - 84, EXTENDED_SPAN_W, 3);

      for (let x = start, i = 0; x < EXTENDED_MAX_X + span; x += span, i++) {
        ctx.fillStyle = 'rgba(36,16,64,0.62)';
        ctx.fillRect(x - 18, baseY - 235, 36, 245);
        ctx.beginPath();
        ctx.moveTo(x - 24, baseY - 235);
        ctx.lineTo(x, baseY - 270);
        ctx.lineTo(x + 24, baseY - 235);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = i % 2 === 0 ? 'rgba(205,130,255,0.36)' : 'rgba(246,202,110,0.36)';
        ctx.fillRect(x - 6, baseY - 195, 12, 46);
      }
    }

    ctx.restore();
  }

  /**
   * Layer 5 (0.80x): Open-spaced, pre-blurred ruined columns behind the combat plane
   * with no continuous wall so chasms remain completely clear.
   */
  private drawMidgroundDepthProps(
    ctx: CanvasRenderingContext2D,
    th: number,
    cam: number,
    camY: number,
    tick: number,
    biomePal: { sunRgb: string; shaftRgb: string; nearHazeRgb: string },
    bgScale = 1,
    panoramaActive = false
  ): void {
    const colLayer = getLayerSpec('mid_columns');
    const art = foregroundArtCache.get(th);
    const tileW = art.midgroundW * bgScale;
    const tileH = art.midgroundH * bgScale;
    const shiftY = -camY * colLayer.speedY;
    const baseY = GY + 12 + shiftY;
    const drawY = baseY - (tileH - 18 * bgScale);

    ctx.save();
    // Skip blurry translucent midground column strip when painted panorama provides full architecture;
    // levelArt renders crisp foreground-consistent columns & reliefs directly on terraces.
    if (!panoramaActive) {
      ctx.globalAlpha = colLayer.opacity;
      this.drawTiledStrip(ctx, art.midgroundStrip, -(cam * colLayer.speedX), drawY, tileW, tileH);
    }

    // Subtle ground-contact mist veil keeping pit mouths visible
    const mistG = ctx.createLinearGradient(0, baseY - 64, 0, baseY + 18);
    mistG.addColorStop(0, `rgba(${biomePal.nearHazeRgb},0)`);
    mistG.addColorStop(1, `rgba(${biomePal.nearHazeRgb},${panoramaActive ? '0.09' : '0.18'})`);
    ctx.globalAlpha = 1;
    ctx.fillStyle = mistG;
    ctx.fillRect(EXTENDED_MIN_X, baseY - 64, EXTENDED_SPAN_W, 82);

    const shimmerPhase = (Math.sin(tick * 0.018) + 1) * 0.5;
    if (shimmerPhase > 0.08) {
      ctx.fillStyle = `rgba(${biomePal.sunRgb},${(0.02 + shimmerPhase * 0.025).toFixed(3)})`;
      ctx.fillRect(EXTENDED_MIN_X, baseY - 110 * bgScale, EXTENDED_SPAN_W, 2.5);
    }

    ctx.restore();
  }

  /**
   * Dedicated 3-depth botanical parallax specifically for Hyrcanian Forest (th === 2):
   * simulates towering tree trunks, layered branch canopies, and swaying rope-like creepers.
   */
  private drawHyrcanianBotanicalParallax(
    ctx: CanvasRenderingContext2D,
    cam: number,
    camY: number,
    tick: number,
    panoramaActive: boolean
  ): void {
    const baseOpacity = panoramaActive ? 0.56 : 0.86;
    ctx.save();

    // Depth A (0.20x): Misty distant beech trunks & lofty emerald canopy arches
    const farSpan = 340;
    let startFar = ((-(cam * 0.2) % farSpan) + farSpan) % farSpan;
    if (startFar > EXTENDED_MIN_X - farSpan) startFar -= farSpan;
    const farBaseY = GY + 24 - camY * 0.05;
    ctx.globalAlpha = baseOpacity * 0.6;
    for (let x = startFar, i = 0; x < EXTENDED_MAX_X + farSpan; x += farSpan, i++) {
      const trunkW = 24 + (i % 3) * 8;
      const trunkH = 310 + (i % 2) * 55;
      ctx.fillStyle = 'rgba(14,34,26,0.72)';
      ctx.fillRect(x - trunkW * 0.5, farBaseY - trunkH, trunkW, trunkH + 40);
      // Sweeping distant canopy bough
      ctx.fillStyle = 'rgba(20,52,36,0.58)';
      ctx.beginPath();
      ctx.ellipse(x + (i % 2 === 0 ? 48 : -48), farBaseY - trunkH + 26, 118, 42, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Depth B (0.58x): Midground gnarled trunks, diagonal branches, leaf clusters & hanging rope creepers
    const midSpan = 420;
    let startMid = ((-(cam * 0.58) % midSpan) + midSpan) % midSpan;
    if (startMid > EXTENDED_MIN_X - midSpan) startMid -= midSpan;
    const midBaseY = GY + 22 - camY * 0.19;
    ctx.globalAlpha = baseOpacity * 0.78;
    for (let x = startMid, i = 0; x < EXTENDED_MAX_X + midSpan; x += midSpan, i++) {
      const trunkX = x + 120;
      const trunkW = 30 + (i % 2) * 10;
      const lean = i % 2 === 0 ? 18 : -16;
      const sway = Math.sin(tick * 0.022 + i * 1.4) * 4;

      // Trunk silhouette with subtle warm-moss rim
      const tg = ctx.createLinearGradient(trunkX - trunkW, 0, trunkX + trunkW, 0);
      tg.addColorStop(0, '#102419');
      tg.addColorStop(0.35, '#2b4b34');
      tg.addColorStop(1, '#0c1c14');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(trunkX - trunkW * 0.75, midBaseY + 28);
      ctx.quadraticCurveTo(trunkX - trunkW * 0.45, midBaseY - 160, trunkX + lean - trunkW * 0.38, -90);
      ctx.lineTo(trunkX + lean + trunkW * 0.38, -90);
      ctx.quadraticCurveTo(trunkX + trunkW * 0.45, midBaseY - 160, trunkX + trunkW * 0.75, midBaseY + 28);
      ctx.closePath();
      ctx.fill();

      // Diagonal gnarled branch extending across canopy
      const branchDir = i % 2 === 0 ? 1 : -1;
      const brY = 82 + (i % 3) * 28 - camY * 0.14;
      ctx.strokeStyle = '#1b3523';
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(trunkX + lean * 0.6, brY + 34);
      ctx.quadraticCurveTo(trunkX + branchDir * 95, brY - 8, trunkX + branchDir * 195 + sway * 0.4, brY + 12);
      ctx.stroke();

      // Layered leafy tufts along the branch
      for (let li = 0; li < 3; li++) {
        const lx = trunkX + branchDir * (56 + li * 58) + sway * 0.5;
        const ly = brY - 4 + (li % 2) * 12;
        ctx.fillStyle = li === 1 ? 'rgba(42,96,48,0.68)' : 'rgba(24,62,36,0.72)';
        ctx.beginPath();
        ctx.ellipse(lx, ly, 44 - li * 4, 18, branchDir * 0.14, 0, Math.PI * 2);
        ctx.fill();
      }

      // Hanging rope-like liana creepers swaying softly from branch
      for (let vi = 0; vi < 2; vi++) {
        const vx = trunkX + branchDir * (74 + vi * 78);
        const vyTop = brY + 6;
        const vLen = 88 + ((i + vi) % 3) * 34;
        const tipSway = Math.sin(tick * 0.028 + i * 1.7 + vi * 2.1) * (8 + vi * 3);

        ctx.strokeStyle = 'rgba(34,76,40,0.82)';
        ctx.lineWidth = 2.8 - vi * 0.5;
        ctx.beginPath();
        ctx.moveTo(vx, vyTop);
        ctx.bezierCurveTo(
          vx + tipSway * 0.35,
          vyTop + vLen * 0.35,
          vx - tipSway * 0.25,
          vyTop + vLen * 0.72,
          vx + tipSway,
          vyTop + vLen
        );
        ctx.stroke();

        // Leaves sprouting along the hanging creeper
        for (let step = 20; step < vLen - 10; step += 20) {
          const frac = step / vLen;
          const lx = vx + tipSway * frac * 0.7;
          const ly = vyTop + step;
          const side = Math.floor(step / 20 + vi) % 2 === 0 ? 1 : -1;
          ctx.fillStyle = 'rgba(72,142,64,0.76)';
          ctx.beginPath();
          ctx.ellipse(lx + side * 4.5, ly, 5, 2.5, side * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }

  private computeWalkableSpans(solids?: number[][]): Array<{ x0: number; x1: number }> {
    if (!solids || solids.length === 0) return [];
    const raw: Array<{ x0: number; x1: number }> = [];
    for (const q of solids) {
      if (q.length !== 4) continue;
      const pw = q[2];
      const ph = q[3];
      const py = q[1];
      if (ph < 36) continue;
      if (ph > 180 && pw <= 64) continue;
      if (py + ph < 340) continue;
      raw.push({ x0: q[0], x1: q[0] + pw });
    }
    if (raw.length === 0) return [];
    raw.sort((a, b) => a.x0 - b.x0);
    const merged: Array<{ x0: number; x1: number }> = [{ ...raw[0] }];
    for (let i = 1; i < raw.length; i++) {
      const prev = merged[merged.length - 1];
      const cur = raw[i];
      if (cur.x0 <= prev.x1 + 4) {
        if (cur.x1 > prev.x1) prev.x1 = cur.x1;
      } else {
        merged.push({ ...cur });
      }
    }
    return merged;
  }

  /**
   * Prince of Persia: The Lost Crown inspired out-of-focus peripheral foreground framing:
   *  - Zero continuous ground wall/barricade so pits & chasms stay 100% open & readable
   *  - Pre-blurred lens-DOF peripheral stamps scaled down when camera zooms in
   *  - Automatic hero-proximity opacity fade so neither hero nor enemies are ever hidden
   */
  public renderForeground(params: {
    ctx: CanvasRenderingContext2D;
    lv: number;
    cam: number;
    camY: number;
    tick: number;
    zoom?: number;
    heroScreenX?: number;
    heroScreenY?: number;
    solids?: number[][];
  }): void {
    const { ctx, lv, cam, camY, tick, zoom = 1, heroScreenX, heroScreenY, solids } = params;
    const th = LEVELS[lv]?.th ?? 0;
    const art = foregroundArtCache.get(th);
    const tiles = this.getOrBuildBiomeTiles(lv, '28,16,38');

    const zoomSafe = Math.max(0.7, zoom);
    const fgScale = Math.max(0.6, Math.min(0.9, 0.82 / Math.pow(zoomSafe, 0.5)));
    const walkableSpans = this.computeWalkableSpans(solids);
    const isOverSafeGround = (worldX: number, edgeMargin = 54): boolean => {
      if (walkableSpans.length === 0) return true;
      for (const sp of walkableSpans) {
        if (worldX >= sp.x0 + edgeMargin && worldX <= sp.x1 - edgeMargin) return true;
      }
      return false;
    };

    ctx.save();

    // -------------------------------------------------------------------------
    // PLANE 1 (1.16x): Subtle Peripheral Ground Accents (distinct stereoscopic foreground plane)
    // -------------------------------------------------------------------------
    const pillarPeriod = 1040;
    const pillarShiftY = -camY * 0.34;
    let startPillar = ((-(cam * 1.16) % pillarPeriod) + pillarPeriod) % pillarPeriod;
    if (startPillar > EXTENDED_MIN_X - pillarPeriod) startPillar -= pillarPeriod;

    for (let x = startPillar, idx = 0; x < EXTENDED_MAX_X + pillarPeriod; x += pillarPeriod, idx++) {
      const stamp = art.stamps[idx % art.stamps.length];
      if (!stamp) continue;
      const px = x + 210;
      const stampW = stamp.width * fgScale;
      const stampH = stamp.height * fgScale;
      const worldX = cam + px;
      if (!isOverSafeGround(worldX, Math.max(54, stampW * 0.48))) continue;

      const drawX = px - stampW * 0.5;
      const drawY = H + 28 + pillarShiftY * 0.42 - stampH;

      let stampAlpha = 0.28;
      if (heroScreenX !== undefined && heroScreenY !== undefined) {
        const dx = Math.abs(px - heroScreenX);
        if (dx < 230 && heroScreenY > H - 255) {
          const proximity = 1 - dx / 230;
          stampAlpha = Math.max(0.06, stampAlpha * (1 - proximity * 0.8));
        }
      }

      const swayOffset = stamp.swayable ? Math.sin(tick * 0.03 + idx * 1.7) * 2.2 * fgScale : 0;

      ctx.save();
      ctx.globalAlpha = stampAlpha;
      ctx.drawImage(stamp.canvas, drawX + swayOffset, drawY, stampW, stampH);
      ctx.restore();

      if (stamp.lanternAnchor) {
        const lx = drawX + swayOffset + stamp.lanternAnchor.x * fgScale;
        const ly = drawY + stamp.lanternAnchor.y * fgScale;
        const flicker = 0.86 + Math.sin(tick * 0.16 + idx * 2.3) * 0.14;
        const glowR = 32 * fgScale * flicker;
        const glowBoost = stampAlpha / 0.28;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.42 * flicker * glowBoost;
        ctx.drawImage(tiles.glowSun, lx - glowR, ly - glowR, glowR * 2, glowR * 2);
        ctx.restore();
      }
    }

    // -------------------------------------------------------------------------
    // PLANE 1B (1.14x): Upper Canopy Strip & Swaying Foreground Vines (Hyrcanian Focus)
    // -------------------------------------------------------------------------
    if (th === 2) {
      const canW = art.canopyW * fgScale;
      const canH = art.canopyH * fgScale;
      let canAlpha = 0.46;
      if (heroScreenY !== undefined && heroScreenY < 135) {
        canAlpha = Math.max(0.14, canAlpha * (heroScreenY / 135));
      }
      ctx.save();
      ctx.globalAlpha = canAlpha;
      this.drawTiledStrip(
        ctx,
        art.canopyStrip,
        -(cam * 1.14) + Math.sin(tick * 0.022) * 3.2,
        -6 - camY * 0.16,
        canW,
        canH
      );
      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // PLANE 2 (1.28x): Delicate Out-of-Focus Camera-Lens Bokeh Motes (sprite-cached)
    // -------------------------------------------------------------------------
    ctx.globalCompositeOperation = th === 1 ? 'source-over' : 'lighter';
    for (let b = 0; b < 10; b++) {
      const seed = (b + 1) * (th * 31 + 17);
      const h1 = ((seed * 2654435761) >>> 0) / 4294967296;
      const h2 = (((seed + 7) * 2246822519) >>> 0) / 4294967296;
      const vx = th === 3 ? -1.8 : th === 1 ? -0.9 : 0.42;
      const vy = th === 4 ? -0.7 : th === 1 ? 0.8 : -0.2;
      const bx =
        (((h1 * EXTENDED_SPAN_W + tick * vx - cam * 1.28 + this.velLagOffset * 1.15) % EXTENDED_SPAN_W) +
          EXTENDED_SPAN_W) %
          EXTENDED_SPAN_W +
        EXTENDED_MIN_X;
      const by =
        ((((h2 * (H + 140) + tick * vy - camY * 0.36) % (H + 140)) + (H + 140)) % (H + 140)) - 70;
      const br = (5 + h1 * 7) * Math.max(0.75, fgScale);
      const alpha = 0.06 + 0.045 * Math.sin(tick * 0.05 + b * 2.1);
      ctx.globalAlpha = alpha;
      ctx.drawImage(b % 2 === 0 ? tiles.glowSun : tiles.glowAccent, bx - br, by - br, br * 2, br * 2);
    }

    ctx.restore();
  }

  /**
   * Monumental Persian architectural & mountain skyline behind far foliage (0.36x depth).
   * Gives every Khan rich architectural depth and glowing atmosphere without obscuring gameplay.
   */
  private drawMonumentalSkyline(
    ctx: CanvasRenderingContext2D,
    th: number,
    cam: number,
    camY: number,
    tick: number,
    biomePal: { sunRgb: string; shaftRgb: string; nearHazeRgb: string }
  ): void {
    const baseY = GY + 18 - camY * 0.09;
    const shiftX = -(cam * 0.36);

    ctx.save();

    // Soft atmospheric horizon band linking sky & landscape silhouettes
    const hzGlow = ctx.createLinearGradient(0, baseY - 210, 0, baseY + 12);
    hzGlow.addColorStop(0, `rgba(${biomePal.sunRgb},0)`);
    hzGlow.addColorStop(0.68, `rgba(${biomePal.sunRgb},0.09)`);
    hzGlow.addColorStop(1, `rgba(${biomePal.nearHazeRgb},0.16)`);
    ctx.fillStyle = hzGlow;
    ctx.fillRect(EXTENDED_MIN_X, baseY - 210, EXTENDED_SPAN_W, 222);

    if (th === 0) {
      // Persepolis: Monumental stepped Apadana terrace, battlements, pointed iwans & twin-bull columns
      const span = 360;
      let start = ((shiftX % span) + span) % span;
      if (start > EXTENDED_MIN_X - span) start -= span;
      for (let x = start, i = 0; x < EXTENDED_MAX_X + span; x += span, i++) {
        const palW = span - 34;
        const palTop = baseY - 124;
        const tGrad = ctx.createLinearGradient(0, palTop, 0, baseY + 6);
        tGrad.addColorStop(0, 'rgba(54,28,52,0.72)');
        tGrad.addColorStop(0.55, 'rgba(34,16,38,0.58)');
        tGrad.addColorStop(1, 'rgba(24,12,28,0.42)');
        ctx.fillStyle = tGrad;
        ctx.fillRect(x, palTop, palW, 130);

        // Stepped Achaemenid merlon battlements along roofline
        ctx.fillStyle = 'rgba(66,34,58,0.76)';
        for (let bx = x + 6; bx < x + palW - 18; bx += 22) {
          ctx.fillRect(bx, palTop - 8, 12, 8);
          ctx.fillRect(bx + 3, palTop - 13, 6, 5);
        }

        // Gilded lapis-gold rim highlight along palace cornice
        ctx.fillStyle = 'rgba(246,196,83,0.34)';
        ctx.fillRect(x, palTop, palW, 3);

        // Recessed pointed iwan portal between colonnade piers
        const archCx = x + palW * 0.5;
        ctx.fillStyle = 'rgba(18,8,26,0.56)';
        ctx.beginPath();
        ctx.moveTo(archCx - 30, baseY);
        ctx.lineTo(archCx - 30, baseY - 68);
        ctx.quadraticCurveTo(archCx, baseY - 104, archCx + 30, baseY - 68);
        ctx.lineTo(archCx + 30, baseY);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,216,130,0.28)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Fluted Apadana colonnade shafts with twin-bull capitals
        for (let c = 0; c < 3; c++) {
          const cx = x + 46 + c * 116;
          const colH = 156 + (i % 2) * 18;
          const colG = ctx.createLinearGradient(cx - 9, 0, cx + 9, 0);
          colG.addColorStop(0, 'rgba(36,18,40,0.72)');
          colG.addColorStop(0.35, 'rgba(84,48,68,0.72)');
          colG.addColorStop(1, 'rgba(30,14,34,0.72)');
          ctx.fillStyle = colG;
          ctx.fillRect(cx - 9, baseY - colH, 18, colH);
          ctx.fillStyle = 'rgba(246,196,83,0.34)';
          ctx.fillRect(cx - 15, baseY - colH - 7, 30, 7);
          ctx.fillStyle = 'rgba(255,228,150,0.38)';
          ctx.fillRect(cx - 15, baseY - colH - 9, 30, 2);
        }

        // Flickering fire-brazier glow atop terrace gate
        const fl = 0.72 + 0.28 * Math.sin(tick * 0.14 + i * 2.1);
        ctx.fillStyle = `rgba(255,198,96,${(0.32 * fl).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(archCx, palTop - 16, 20 * fl, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (th === 1) {
      // Alborz: Faceted crystalline glacier peaks & snow-capped fortress watchtowers
      const span = 380;
      let start = ((shiftX % span) + span) % span;
      if (start > EXTENDED_MIN_X - span) start -= span;
      for (let x = start, i = 0; x < EXTENDED_MAX_X + span; x += span, i++) {
        const peakH = 185 + (i % 3) * 32;
        const mGrad = ctx.createLinearGradient(0, baseY - peakH, 0, baseY + 10);
        mGrad.addColorStop(0, 'rgba(54,88,136,0.72)');
        mGrad.addColorStop(0.55, 'rgba(22,40,78,0.68)');
        mGrad.addColorStop(1, 'rgba(12,22,48,0.52)');
        ctx.fillStyle = mGrad;
        ctx.beginPath();
        ctx.moveTo(x - 12, baseY + 10);
        ctx.lineTo(x + span * 0.34, baseY - peakH);
        ctx.lineTo(x + span * 0.56, baseY - peakH * 0.62);
        ctx.lineTo(x + span * 0.78, baseY - peakH * 0.88);
        ctx.lineTo(x + span + 12, baseY + 10);
        ctx.closePath();
        ctx.fill();

        // Moonlit frost ridge rim & sunlit facet
        ctx.fillStyle = 'rgba(210,242,255,0.24)';
        ctx.beginPath();
        ctx.moveTo(x + span * 0.34, baseY - peakH);
        ctx.lineTo(x + span * 0.52, baseY - peakH * 0.56);
        ctx.lineTo(x + span * 0.36, baseY - peakH * 0.44);
        ctx.closePath();
        ctx.fill();

        // Distant mountain bastion watchtower on ridge saddle
        const tx = x + span * 0.56;
        const ty = baseY - peakH * 0.62;
        ctx.fillStyle = 'rgba(20,34,68,0.75)';
        ctx.fillRect(tx - 16, ty - 44, 32, 46);
        ctx.fillStyle = 'rgba(145,228,255,0.42)';
        ctx.fillRect(tx - 4, ty - 34, 8, 12);
      }
    } else if (th === 2) {
      // Hyrcanian: Layered ancient cedar canopies & moss-draped Zoroastrian fire-temple domes
      const span = 320;
      let start = ((shiftX % span) + span) % span;
      if (start > EXTENDED_MIN_X - span) start -= span;
      for (let x = start, i = 0; x < EXTENDED_MAX_X + span; x += span, i++) {
        const domeR = 114 + (i % 2) * 24;
        const cx = x + span * 0.5;
        const dGrad = ctx.createLinearGradient(0, baseY - domeR - 30, 0, baseY);
        dGrad.addColorStop(0, 'rgba(34,74,56,0.62)');
        dGrad.addColorStop(1, 'rgba(12,32,26,0.52)');
        ctx.fillStyle = dGrad;
        ctx.beginPath();
        ctx.arc(cx, baseY - 26, domeR, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = 'rgba(145,235,165,0.24)';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Fire-sanctuary portal spire glowing softly through mist
        ctx.fillStyle = 'rgba(18,44,34,0.72)';
        ctx.fillRect(cx - 16, baseY - 156, 32, 146);
        ctx.fillStyle = 'rgba(175,248,155,0.26)';
        ctx.beginPath();
        ctx.arc(cx, baseY - 118, 8, Math.PI, 0);
        ctx.fillRect(cx - 8, baseY - 118, 16, 18);
        ctx.fill();
      }
    } else if (th === 3) {
      // Lut Desert: Stratified sunlit Kalut mesas & carved Badgir wind-catcher towers
      const span = 360;
      let start = ((shiftX % span) + span) % span;
      if (start > EXTENDED_MIN_X - span) start -= span;
      for (let x = start, i = 0; x < EXTENDED_MAX_X + span; x += span, i++) {
        const mGrad = ctx.createLinearGradient(0, baseY - 134, 0, baseY + 10);
        mGrad.addColorStop(0, 'rgba(146,74,34,0.68)');
        mGrad.addColorStop(0.55, 'rgba(84,38,18,0.62)');
        mGrad.addColorStop(1, 'rgba(48,22,10,0.48)');
        ctx.fillStyle = mGrad;
        ctx.beginPath();
        ctx.moveTo(x, baseY + 10);
        ctx.lineTo(x + 48, baseY - 128);
        ctx.lineTo(x + 178, baseY - 134);
        ctx.lineTo(x + 228, baseY - 76);
        ctx.lineTo(x + 318, baseY - 94);
        ctx.lineTo(x + span, baseY + 10);
        ctx.closePath();
        ctx.fill();

        // Sunlit mesa top strata rim
        ctx.strokeStyle = 'rgba(255,214,136,0.34)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 48, baseY - 128);
        ctx.lineTo(x + 178, baseY - 134);
        ctx.stroke();

        // Badgir wind-catcher citadel with vertical ventilation vents
        const bx = x + 112;
        const bh = 168 + (i % 2) * 22;
        ctx.fillStyle = 'rgba(92,44,22,0.74)';
        ctx.fillRect(bx - 18, baseY - bh, 36, bh);
        ctx.fillStyle = 'rgba(255,216,138,0.28)';
        ctx.fillRect(bx - 21, baseY - bh, 42, 4);
        ctx.fillStyle = 'rgba(32,14,8,0.62)';
        for (let v = -11; v <= 11; v += 7) {
          ctx.fillRect(bx + v - 1.5, baseY - bh + 12, 3, 28);
        }
      }
    } else if (th === 4) {
      // Damavand: Towering jagged volcanic cone with glowing magma fissures
      const span = 440;
      let start = ((shiftX % span) + span) % span;
      if (start > EXTENDED_MIN_X - span) start -= span;
      for (let x = start, i = 0; x < EXTENDED_MAX_X + span; x += span, i++) {
        const cx = x + span * 0.5;
        const peakY = baseY - 188 - (i % 2) * 24;
        const vGrad = ctx.createLinearGradient(0, peakY, 0, baseY + 12);
        vGrad.addColorStop(0, 'rgba(64,22,26,0.78)');
        vGrad.addColorStop(0.6, 'rgba(34,12,18,0.68)');
        vGrad.addColorStop(1, 'rgba(22,8,14,0.52)');
        ctx.fillStyle = vGrad;
        ctx.beginPath();
        ctx.moveTo(cx - 190, baseY + 12);
        ctx.lineTo(cx - 48, peakY);
        ctx.lineTo(cx + 48, peakY);
        ctx.lineTo(cx + 190, baseY + 12);
        ctx.closePath();
        ctx.fill();

        const ember = 0.72 + 0.28 * Math.sin(tick * 0.08 + i * 1.9);
        ctx.strokeStyle = `rgba(255,122,48,${(0.36 * ember).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 12, peakY + 4);
        ctx.lineTo(cx - 26, peakY + 56);
        ctx.lineTo(cx - 14, peakY + 98);
        ctx.stroke();

        ctx.fillStyle = `rgba(255,112,38,${(0.32 * ember).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(cx, peakY, 48, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (th === 5) {
      // Pasargadae: Moonlit 6-stepped Tomb of Cyrus silhouette & serene sanctuary columns
      const span = 380;
      let start = ((shiftX % span) + span) % span;
      if (start > EXTENDED_MIN_X - span) start -= span;
      for (let x = start; x < EXTENDED_MAX_X + span; x += span) {
        const cx = x + span * 0.5;
        ctx.fillStyle = 'rgba(34,38,68,0.68)';
        for (let st = 0; st < 3; st++) {
          const w = 136 - st * 24;
          ctx.fillRect(cx - w * 0.5, baseY - 20 - st * 14, w, 14);
        }
        ctx.fillRect(cx - 34, baseY - 106, 68, 48);
        ctx.beginPath();
        ctx.moveTo(cx - 40, baseY - 106);
        ctx.lineTo(cx, baseY - 130);
        ctx.lineTo(cx + 40, baseY - 106);
        ctx.closePath();
        ctx.fill();
        // Moonlit limestone roof edge highlight
        ctx.strokeStyle = 'rgba(205,228,255,0.34)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx - 40, baseY - 106);
        ctx.lineTo(cx, baseY - 130);
        ctx.lineTo(cx + 40, baseY - 106);
        ctx.stroke();
      }
    } else {
      // Ecbatana & Mount Qaf: Concentric seven-walled Median citadel towers & luminous turquoise iwans
      const span = 320;
      let start = ((shiftX % span) + span) % span;
      if (start > EXTENDED_MIN_X - span) start -= span;
      for (let x = start, i = 0; x < EXTENDED_MAX_X + span; x += span, i++) {
        const wallGrad = ctx.createLinearGradient(0, baseY - 118, 0, baseY + 4);
        wallGrad.addColorStop(0, 'rgba(46,22,88,0.72)');
        wallGrad.addColorStop(1, 'rgba(22,10,48,0.54)');
        ctx.fillStyle = wallGrad;
        ctx.fillRect(x + 12, baseY - 118, span - 24, 122);
        ctx.fillStyle = 'rgba(246,204,116,0.3)';
        ctx.fillRect(x + 12, baseY - 121, span - 24, 3);
        const tx = x + span * 0.5;
        const thH = 172 + (i % 2) * 28;
        ctx.fillStyle = 'rgba(38,16,74,0.78)';
        ctx.fillRect(tx - 18, baseY - thH, 36, thH);
        ctx.strokeStyle = 'rgba(132,248,236,0.34)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(tx - 18, baseY - thH, 36, thH);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(132,248,236,0.42)' : 'rgba(255,212,130,0.42)';
        ctx.beginPath();
        ctx.arc(tx, baseY - thH + 30, 7, Math.PI, 0);
        ctx.fillRect(tx - 7, baseY - thH + 30, 14, 20);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawFallbackHorizonRidge(
    ctx: CanvasRenderingContext2D,
    cam: number,
    camY: number,
    nearHazeRgb: string
  ): void {
    const ridgeBaseY = GY - 40 - camY * 0.1;
    ctx.save();
    ctx.fillStyle = `rgba(${nearHazeRgb},0.55)`;
    ctx.beginPath();
    ctx.moveTo(EXTENDED_MIN_X, H + 300);
    for (let x = EXTENDED_MIN_X; x <= EXTENDED_MAX_X; x += 60) {
      const worldX = x + cam * 0.35;
      const h =
        Math.sin(worldX * 0.0024) * 72 +
        Math.cos(worldX * 0.0061) * 34 +
        Math.sin(worldX * 0.013) * 14;
      ctx.lineTo(x, ridgeBaseY - 95 - h);
    }
    ctx.lineTo(EXTENDED_MAX_X, H + 300);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawCoreTiledPanorama(
    ctx: CanvasRenderingContext2D,
    pano: StitchedPanorama,
    lv: number,
    cam: number,
    camY: number,
    _tick: number,
    fallbackSkyColor: string,
    sceneState?: ParallaxSceneState
  ): void {
    const panoLayer = getLayerSpec('tiled_panorama');
    const tileH = H;
    const scale = tileH / pano.height;
    const tileW = pano.width * scale;
    const coreW = pano.coreWidth * scale;

    const maxCam = sceneState?.maxCamX ?? Math.max(1, (LEVELS[lv]?.len || 7500) - W);
    const camRatio =
      sceneState !== undefined
        ? sceneState.camRatio
        : Math.max(0, Math.min(1, cam / maxCam));
    const isArenaLike = Boolean(sceneState?.isArena) || maxCam < W * 1.4;

    let offsetX: number;
    if (isArenaLike) {
      const usableSpan = Math.max(0, coreW - W - 360);
      const khanFocalAnchor = usableSpan * ((lv * 0.14) % 0.6);
      const gentleSpan = Math.min(120, usableSpan * 0.14);
      offsetX = -(khanFocalAnchor + camRatio * gentleSpan);
    } else {
      // Anchor vista in true distant parallax (~0.16x camera travel) instead of chasing hero 1:1
      offsetX = -(cam * panoLayer.speedX);
    }
    const drawY = -camY * panoLayer.speedY;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Seamless periodic horizontal tiling across the extended viewport [EXTENDED_MIN_X .. EXTENDED_MAX_X]
    let startTileX = ((offsetX % tileW) + tileW) % tileW;
    if (startTileX > EXTENDED_MIN_X) {
      startTileX -= tileW;
    }
    for (let tx = startTileX; tx < EXTENDED_MAX_X; tx += tileW) {
      for (let i = 0; i < pano.segments.length; i++) {
        const seg = pano.segments[i];
        const sx = tx + seg.offsetX * scale;
        const sw = seg.width * scale;
        if (sx + sw < EXTENDED_MIN_X || sx > EXTENDED_MAX_X) continue;
        ctx.drawImage(seg.canvas, sx, drawY, sw, tileH);
      }
    }

    // Vertical sky & ground extensions with feathered seams so high climbs or zoom-out never clip
    if (drawY > -640) {
      ctx.fillStyle = pano.skyTopColor || fallbackSkyColor;
      ctx.fillRect(EXTENDED_MIN_X, -640, EXTENDED_SPAN_W, drawY + 642);

      const topFeather = ctx.createLinearGradient(0, drawY, 0, drawY + 32);
      topFeather.addColorStop(0, pano.skyTopColor || fallbackSkyColor);
      topFeather.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topFeather;
      ctx.fillRect(EXTENDED_MIN_X, drawY, EXTENDED_SPAN_W, 32);
    }

    const bottomY = drawY + tileH;
    if (bottomY < H + 640) {
      ctx.fillStyle = pano.groundBottomColor;
      ctx.fillRect(EXTENDED_MIN_X, bottomY - 2, EXTENDED_SPAN_W, H + 642 - bottomY);

      const botFeather = ctx.createLinearGradient(0, bottomY - 30, 0, bottomY);
      botFeather.addColorStop(0, 'rgba(0,0,0,0)');
      botFeather.addColorStop(1, pano.groundBottomColor);
      ctx.fillStyle = botFeather;
      ctx.fillRect(EXTENDED_MIN_X, bottomY - 30, EXTENDED_SPAN_W, 30);
    }

    ctx.restore();
  }
}
