import { GY, LEVELS, W } from './levels';
import type { WeatherBiome, WeatherCyclePhase, WeatherParticle } from './types';

const SPAN_X = W + 680; // 1640px buffer so 0.7x zoom-out never clips edges
const MIN_SCREEN_X = -340;
const MIN_Y = -250;
const MAX_Y = GY + 65;
const SPAN_Y = MAX_Y - MIN_Y;

interface BiomeWeatherConfig {
  biome: WeatherBiome;
  baseCount: number;
  baseWind: number;
  gustAmp: number;
  gustFreq: number;
  stormWindMul: number;
  hasLightning?: boolean;
}

const BIOME_BY_THEME: Record<number, BiomeWeatherConfig> = {
  // 0: Persepolis Halls — subtle sunlit dust motes
  0: {
    biome: 'persepolis_dust',
    baseCount: 70,
    baseWind: 0.2,
    gustAmp: 0.55,
    gustFreq: 0.008,
    stormWindMul: 2.2,
  },
  // 1: Alborz Mountains — layered snowfall, crystalline flakes & wind streaks
  1: {
    biome: 'mountain_snow',
    baseCount: 96,
    baseWind: -1.1,
    gustAmp: 1.75,
    gustFreq: 0.011,
    stormWindMul: 2.5,
  },
  // 2: Hyrcanian Forests — soft drifting leaves, delicate pollen & canopy rain squalls
  2: {
    biome: 'hyrcanian_forest',
    baseCount: 84,
    baseWind: 0.42,
    gustAmp: 0.85,
    gustFreq: 0.009,
    stormWindMul: 2.3,
    hasLightning: true,
  },
  // 3: Lut Desert — wind-swept sand grains & crisp desert streaks
  3: {
    biome: 'desert_sand',
    baseCount: 94,
    baseWind: -2.4,
    gustAmp: 2.2,
    gustFreq: 0.014,
    stormWindMul: 2.4,
  },
  // 4: Mount Damavand & Qaf — sparse rising embers & volcanic ash
  4: {
    biome: 'volcanic_ash',
    baseCount: 82,
    baseWind: 0.48,
    gustAmp: 0.9,
    gustFreq: 0.012,
    stormWindMul: 2.3,
    hasLightning: true,
  },
  // 5: Pasargadae — serene golden breeze leaves & delicate dusk dust
  5: {
    biome: 'pasargadae_mist',
    baseCount: 68,
    baseWind: 0.25,
    gustAmp: 0.45,
    gustFreq: 0.007,
    stormWindMul: 2.0,
  },
  // 6: Ecbatana — subtle arcane embers, drifting feathers & ash
  6: {
    biome: 'eclipse_spores',
    baseCount: 84,
    baseWind: -0.58,
    gustAmp: 1.15,
    gustFreq: 0.013,
    stormWindMul: 2.4,
    hasLightning: true,
  },
};

export class WeatherSystem {
  private biome: WeatherBiome = 'persepolis_dust';
  private themeId = 0;
  private windX = 0;
  private gustStrength = 0;
  private intensity = 0.42;
  private cyclePhase: WeatherCyclePhase = 'calm';
  private cycleTimer = 420;
  private lightningFlash = 0;
  private lightningCooldown = 240;
  private particles: WeatherParticle[] = [];
  private densityMult = 1;

  public reset(levelIndex: number, partsSetting: string): void {
    const th = LEVELS[levelIndex]?.th ?? 0;
    this.themeId = th;
    const cfg = BIOME_BY_THEME[th] ?? BIOME_BY_THEME[0];
    this.biome = cfg.biome;
    this.densityMult = Math.max(0.45, Math.min(1.6, Number(partsSetting) || 1));
    this.windX = cfg.baseWind;
    this.gustStrength = 0.24;
    this.cyclePhase = 'calm';
    this.cycleTimer = 360 + Math.floor(Math.random() * 180);
    this.intensity = 0.42;
    this.lightningFlash = 0;
    this.lightningCooldown = 200;
    this.rebuildParticles();
  }

  public setDensity(partsSetting: string): void {
    const next = Math.max(0.45, Math.min(1.6, Number(partsSetting) || 1));
    if (Math.abs(next - this.densityMult) < 0.05) return;
    this.densityMult = next;
    this.rebuildParticles();
  }

  public getBiome(): WeatherBiome {
    return this.biome;
  }

  public getWindX(): number {
    return this.windX;
  }

  public getGustStrength(): number {
    return this.gustStrength;
  }

  public getIntensity(): number {
    return this.intensity;
  }

  public getCyclePhase(): WeatherCyclePhase {
    return this.cyclePhase;
  }

  public getLightningFlash(): number {
    return this.lightningFlash;
  }

  public getParticles(): readonly WeatherParticle[] {
    return this.particles;
  }

  /**
   * Applies an aerodynamic swirl/scatter impulse in world coordinates
   * (e.g., sword slashes, dashes, boss slams, shockwaves).
   */
  public applyImpulse(worldX: number, worldY: number, cam: number, radius: number, strength: number, dirX = 0): void {
    if (!this.particles.length) return;
    const r2 = radius * radius;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (p.layer === 'bg') continue; // Distant background flakes sit behind the action
      const screenX = p.x - cam * p.depth;
      const pWorldX = screenX + cam;
      const dx = pWorldX - worldX;
      const dy = p.y - worldY;
      const d2 = dx * dx + dy * dy;
      if (d2 > r2 || d2 < 1) continue;
      const dist = Math.sqrt(d2);
      const falloff = (1 - dist / radius) * strength;
      const nx = dx / dist;
      const ny = dy / dist;
      p.vx += (nx * 1.15 + dirX * 0.65) * falloff;
      p.vy += (ny * 0.9 - 0.35) * falloff;
    }
  }

  public step(tick: number, cam: number, bossIntensity = 0, windOverride?: number, gustBoost = 0): void {
    const cfg = BIOME_BY_THEME[this.themeId] ?? BIOME_BY_THEME[0];

    // Advance organic dynamic weather cycle (calm -> gathering -> storm -> clearing)
    this.cycleTimer--;
    if (this.cycleTimer <= 0) {
      if (this.cyclePhase === 'calm') {
        this.cyclePhase = 'gathering';
        this.cycleTimer = 260 + Math.floor(Math.random() * 140);
      } else if (this.cyclePhase === 'gathering') {
        this.cyclePhase = 'storm';
        this.cycleTimer = 460 + Math.floor(Math.random() * 240);
      } else if (this.cyclePhase === 'storm') {
        this.cyclePhase = 'clearing';
        this.cycleTimer = 240 + Math.floor(Math.random() * 120);
      } else {
        this.cyclePhase = 'calm';
        this.cycleTimer = 460 + Math.floor(Math.random() * 240);
      }
    }

    const baseTargetIntensity =
      this.cyclePhase === 'calm'
        ? 0.36
        : this.cyclePhase === 'gathering'
          ? 0.68
          : this.cyclePhase === 'storm'
            ? 1.0
            : 0.48;
    const targetIntensity = Math.min(
      1.0,
      baseTargetIntensity + bossIntensity * 0.28 + gustBoost * 0.45
    );
    this.intensity += (targetIntensity - this.intensity) * 0.015;

    // Distant storm sheet-lightning flash for stormy biomes
    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash * 0.84 - 0.012);
    }
    if (cfg.hasLightning && (this.cyclePhase === 'storm' || bossIntensity > 0.5)) {
      this.lightningCooldown--;
      if (this.lightningCooldown <= 0) {
        this.lightningFlash = 0.22 + Math.random() * 0.16;
        this.lightningCooldown = 190 + Math.floor(Math.random() * 240);
      }
    }

    const gustWave =
      Math.sin(tick * cfg.gustFreq) * 0.6 +
      Math.sin(tick * cfg.gustFreq * 2.35 + 1.4) * 0.4;
    this.gustStrength = Math.max(
      0,
      Math.min(1, 0.22 + this.intensity * 0.46 + gustWave * 0.34 + bossIntensity * 0.32 + gustBoost)
    );
    const stormBoost = 1 + Math.max(0, this.intensity - 0.35) * (cfg.stormWindMul - 1);
    const targetWind =
      windOverride !== undefined
        ? windOverride
        : cfg.baseWind * stormBoost + gustWave * cfg.gustAmp * stormBoost;
    this.windX += (targetWind - this.windX) * (windOverride !== undefined ? 0.08 : 0.04);

    const activeCount = Math.min(
      this.particles.length,
      Math.max(12, Math.round(this.particles.length * (0.44 + 0.56 * this.intensity)))
    );

    for (let i = 0; i < activeCount; i++) {
      const p = this.particles[i];
      const sway = Math.sin(tick * (p.kind === 'leaf' ? 0.045 : 0.032) + p.phase);

      // Gentle relaxation back toward natural terminal drift after combat impulses
      p.vx += (p.baseVx - p.vx) * 0.045;
      p.vy += (p.baseVy - p.vy) * 0.045;

      const windFactor =
        p.kind === 'streak'
          ? p.depth * 1.45
          : p.kind === 'sand'
            ? p.depth * 1.25
            : p.kind === 'rain'
              ? p.depth * 1.15
              : p.kind === 'mote' || p.kind === 'pollen'
                ? p.depth * 0.35
                : p.depth * 0.85;

      const swayX =
        p.kind === 'leaf' || p.kind === 'feather'
          ? sway * 0.72
          : p.kind === 'snow' || p.kind === 'crystal'
            ? sway * 0.42
            : p.kind === 'mote' || p.kind === 'pollen' || p.kind === 'spore'
              ? sway * 0.24
              : 0;

      const swayY =
        p.kind === 'mote' || p.kind === 'pollen'
          ? Math.cos(tick * 0.025 + p.phase) * 0.16
          : p.kind === 'ember'
            ? Math.sin(tick * 0.09 + p.phase) * 0.28
            : p.kind === 'leaf' || p.kind === 'feather'
              ? Math.cos(tick * 0.065 + p.phase) * 0.26
              : 0;

      const vyBoost = p.kind === 'rain' ? 1 + this.intensity * 0.35 : 1 + this.intensity * 0.18;
      p.x += p.vx + this.windX * windFactor + swayX;
      p.y += p.vy * vyBoost + swayY;
      p.angle += p.spin;

      // Seamless horizontal wrap around parallax camera window
      let screenX = p.x - cam * p.depth;
      if (screenX < MIN_SCREEN_X) {
        const shifts = Math.floor((MIN_SCREEN_X - screenX) / SPAN_X) + 1;
        p.x += shifts * SPAN_X;
        screenX = p.x - cam * p.depth;
      } else if (screenX > MIN_SCREEN_X + SPAN_X) {
        const shifts = Math.floor((screenX - (MIN_SCREEN_X + SPAN_X)) / SPAN_X) + 1;
        p.x -= shifts * SPAN_X;
      }

      // Vertical wrap according to whether particle falls or rises
      if (p.baseVy > 0.15) {
        if (p.y > MAX_Y) {
          p.y = MIN_Y - Math.random() * 24;
          p.x = cam * p.depth + MIN_SCREEN_X + Math.random() * SPAN_X;
        } else if (p.y < MIN_Y - 40) {
          p.y = MAX_Y - 12;
        }
      } else if (p.baseVy < -0.15) {
        if (p.y < MIN_Y) {
          p.y = GY + 6 + Math.random() * 18;
          p.x = cam * p.depth + MIN_SCREEN_X + Math.random() * SPAN_X;
        } else if (p.y > MAX_Y + 20) {
          p.y = MIN_Y + 20;
        }
      } else {
        if (p.y < MIN_Y) p.y += SPAN_Y;
        else if (p.y > MAX_Y) p.y -= SPAN_Y;
      }
    }
  }

  private rebuildParticles(): void {
    const cfg = BIOME_BY_THEME[this.themeId] ?? BIOME_BY_THEME[0];
    const count = Math.round(cfg.baseCount * this.densityMult);
    const list: WeatherParticle[] = [];
    for (let i = 0; i < count; i++) {
      list.push(this.spawnParticle(cfg.biome, i, count));
    }
    this.particles = list;
  }

  private spawnParticle(biome: WeatherBiome, idx: number, total: number): WeatherParticle {
    const r = Math.random();
    const layerPick = idx % 10;
    const layer: 'bg' | 'mid' | 'fg' =
      layerPick < 4 ? 'bg' : layerPick < 8 ? 'mid' : 'fg';
    const depth =
      layer === 'bg'
        ? 0.35 + Math.random() * 0.25
        : layer === 'mid'
          ? 0.85 + Math.random() * 0.2
          : 1.16 + Math.random() * 0.22;

    const x = MIN_SCREEN_X + (idx / Math.max(1, total)) * SPAN_X + (Math.random() - 0.5) * 40;
    const y = MIN_Y + Math.random() * SPAN_Y;
    const phase = Math.random() * Math.PI * 2;

    switch (biome) {
      case 'mountain_snow': {
        if (layer === 'fg' && r < 0.26) {
          return {
            x,
            y,
            vx: 0,
            vy: 0,
            baseVx: -0.28,
            baseVy: 1.45 + Math.random() * 0.9,
            size: 3.4 + Math.random() * 2.3,
            alpha: 0.68 + Math.random() * 0.26,
            depth,
            phase,
            spin: (Math.random() - 0.5) * 0.038,
            angle: Math.random() * Math.PI,
            kind: 'crystal',
            color: '#f4faff',
            layer,
          };
        }
        if (layer !== 'bg' && r > 0.84) {
          return {
            x,
            y,
            vx: 0,
            vy: 0,
            baseVx: -3.5 - Math.random() * 2.6,
            baseVy: 0.95 + Math.random() * 0.7,
            size: 20 + Math.random() * 26,
            alpha: 0.16 + Math.random() * 0.14,
            depth,
            phase,
            spin: 0,
            angle: -0.24,
            kind: 'streak',
            color: '#e2f2ff',
            layer,
          };
        }
        const fall = layer === 'bg' ? 0.65 + Math.random() * 0.5 : layer === 'mid' ? 1.05 + Math.random() * 0.7 : 1.65 + Math.random() * 0.95;
        const size = layer === 'bg' ? 1.3 + Math.random() * 1.1 : layer === 'mid' ? 1.9 + Math.random() * 1.6 : 2.7 + Math.random() * 1.9;
        return {
          x,
          y,
          vx: 0,
          vy: 0,
          baseVx: -0.22 + (Math.random() - 0.5) * 0.25,
          baseVy: fall,
          size,
          alpha: layer === 'bg' ? 0.38 + Math.random() * 0.25 : 0.64 + Math.random() * 0.32,
          depth,
          phase,
          spin: 0,
          angle: 0,
          kind: 'snow',
          color: r < 0.7 ? '#ffffff' : '#d6ebff',
          layer,
        };
      }

      case 'persepolis_dust': {
        // Delicate warm hall dust motes (never oversized glowing orbs)
        const isWarm = r < 0.72;
        return {
          x,
          y,
          vx: 0,
          vy: 0,
          baseVx: (Math.random() - 0.38) * 0.26,
          baseVy: -0.06 - Math.random() * 0.12,
          size: layer === 'bg' ? 0.9 + Math.random() * 0.6 : layer === 'mid' ? 1.1 + Math.random() * 0.8 : 1.3 + Math.random() * 0.8,
          alpha: layer === 'bg' ? 0.18 + Math.random() * 0.12 : 0.22 + Math.random() * 0.16,
          depth,
          phase,
          spin: 0,
          angle: 0,
          kind: 'mote',
          color: isWarm ? '#ffe29c' : '#f4d1ae',
          layer,
          additive: r > 0.75,
        };
      }

      case 'hyrcanian_forest': {
        if (r > 0.72) {
          return {
            x,
            y,
            vx: 0,
            vy: 0,
            baseVx: 0.35 + Math.random() * 0.3,
            baseVy: 5.4 + Math.random() * 2.8,
            size: layer === 'bg' ? 8 : 11 + Math.random() * 7,
            alpha: layer === 'bg' ? 0.14 : 0.22 + Math.random() * 0.14,
            depth,
            phase,
            spin: 0,
            angle: 0,
            kind: 'rain',
            color: '#bfe8d8',
            layer,
          };
        }
        if (r < 0.38) {
          const leafColors = ['#7ac26b', '#b8d669', '#d8a64e', '#c97848'];
          return {
            x,
            y,
            vx: 0,
            vy: 0,
            baseVx: 0.22 + Math.random() * 0.35,
            baseVy: 0.55 + Math.random() * 0.5,
            size: layer === 'bg' ? 2.4 : 3.2 + Math.random() * 1.8,
            alpha: layer === 'bg' ? 0.42 : 0.72,
            depth,
            phase,
            spin: (Math.random() - 0.5) * 0.06,
            angle: Math.random() * Math.PI * 2,
            kind: 'leaf',
            color: leafColors[idx % leafColors.length],
            layer,
          };
        }
        return {
          x,
          y,
          vx: 0,
          vy: 0,
          baseVx: (Math.random() - 0.5) * 0.24,
          baseVy: -0.07 - Math.random() * 0.12,
          size: layer === 'fg' ? 1.3 + Math.random() * 0.7 : 1.0 + Math.random() * 0.6,
          alpha: 0.2 + Math.random() * 0.16,
          depth,
          phase,
          spin: 0,
          angle: 0,
          kind: 'pollen',
          color: r < 0.65 ? '#c8ff8c' : '#ffe88a',
          layer,
          additive: r > 0.68,
        };
      }

      case 'desert_sand': {
        if (r < 0.28 && layer !== 'bg') {
          return {
            x,
            y,
            vx: 0,
            vy: 0,
            baseVx: -3.2 - Math.random() * 2.6,
            baseVy: 0.12 + Math.random() * 0.2,
            size: 18 + Math.random() * 24,
            alpha: 0.15 + Math.random() * 0.12,
            depth,
            phase,
            spin: 0,
            angle: -0.05,
            kind: 'streak',
            color: '#ffd996',
            layer,
          };
        }
        return {
          x,
          y,
          vx: 0,
          vy: 0,
          baseVx: -1.4 - Math.random() * 1.6,
          baseVy: r > 0.7 ? -0.18 - Math.random() * 0.2 : 0.15 + Math.random() * 0.25,
          size: layer === 'bg' ? 1.0 : 1.2 + Math.random() * 1.0,
          alpha: layer === 'bg' ? 0.22 : 0.34 + Math.random() * 0.22,
          depth,
          phase,
          spin: 0,
          angle: 0,
          kind: 'sand',
          color: r < 0.6 ? '#f4c67a' : '#ffe0a8',
          layer,
          additive: false,
        };
      }

      case 'volcanic_ash': {
        if (r < 0.16) {
          return {
            x,
            y,
            vx: 0,
            vy: 0,
            baseVx: 0.12 + (Math.random() - 0.5) * 0.2,
            baseVy: 0.34 + Math.random() * 0.36,
            size: layer === 'fg' ? 4.4 + Math.random() * 1.6 : 3.5 + Math.random() * 1.2,
            alpha: 0.52 + Math.random() * 0.18,
            depth,
            phase,
            spin: (Math.random() - 0.5) * 0.035,
            angle: Math.random() * Math.PI * 2,
            kind: 'feather',
            color: idx % 2 === 0 ? '#ffd874' : '#7fe8ff',
            layer,
            additive: false,
          };
        }
        if (r < 0.54) {
          const emberCols = ['#ff7828', '#ffad42', '#ff4c24', '#ffd878'];
          return {
            x,
            y,
            vx: 0,
            vy: 0,
            baseVx: (Math.random() - 0.4) * 0.4,
            baseVy: -(0.75 + Math.random() * 1.0),
            size: layer === 'fg' ? 1.4 + Math.random() * 0.8 : 1.0 + Math.random() * 0.7,
            alpha: 0.24 + Math.random() * 0.2,
            depth,
            phase,
            spin: 0,
            angle: 0,
            kind: 'ember',
            color: emberCols[idx % emberCols.length],
            layer,
            additive: r < 0.36,
          };
        }
        return {
          x,
          y,
          vx: 0,
          vy: 0,
          baseVx: 0.18 + Math.random() * 0.25,
          baseVy: 0.48 + Math.random() * 0.55,
          size: 1.4 + Math.random() * 1.4,
          alpha: 0.32 + Math.random() * 0.24,
          depth,
          phase,
          spin: (Math.random() - 0.5) * 0.05,
          angle: Math.random() * Math.PI,
          kind: 'ash',
          color: r < 0.8 ? '#c7bcc6' : '#8d808c',
          layer,
        };
      }

      case 'pasargadae_mist': {
        if (r < 0.26) {
          return {
            x,
            y,
            vx: 0,
            vy: 0,
            baseVx: 0.25,
            baseVy: 0.45 + Math.random() * 0.35,
            size: 2.9 + Math.random() * 1.4,
            alpha: 0.55,
            depth,
            phase,
            spin: (Math.random() - 0.5) * 0.04,
            angle: Math.random() * Math.PI,
            kind: 'leaf',
            color: '#e8c468',
            layer,
          };
        }
        return {
          x,
          y,
          vx: 0,
          vy: 0,
          baseVx: (Math.random() - 0.4) * 0.2,
          baseVy: -0.05 - Math.random() * 0.11,
          size: 0.95 + Math.random() * 0.75,
          alpha: 0.18 + Math.random() * 0.16,
          depth,
          phase,
          spin: 0,
          angle: 0,
          kind: 'mote',
          color: r < 0.65 ? '#ffe7aa' : '#cbe8ff',
          layer,
          additive: r > 0.76,
        };
      }

      case 'eclipse_spores':
      default: {
        if (r < 0.18) {
          return {
            x,
            y,
            vx: 0,
            vy: 0,
            baseVx: -0.15 + (Math.random() - 0.5) * 0.22,
            baseVy: 0.32 + Math.random() * 0.35,
            size: layer === 'fg' ? 4.4 + Math.random() * 1.5 : 3.4 + Math.random() * 1.2,
            alpha: 0.52 + Math.random() * 0.18,
            depth,
            phase,
            spin: (Math.random() - 0.5) * 0.032,
            angle: Math.random() * Math.PI * 2,
            kind: 'feather',
            color: idx % 3 === 0 ? '#7fe8ff' : idx % 2 === 0 ? '#ffe17a' : '#e6a6ff',
            layer,
            additive: false,
          };
        }
        if (r < 0.48) {
          return {
            x,
            y,
            vx: 0,
            vy: 0,
            baseVx: -0.25 + (Math.random() - 0.5) * 0.2,
            baseVy: 0.42 + Math.random() * 0.45,
            size: 1.4 + Math.random() * 1.3,
            alpha: 0.32 + Math.random() * 0.24,
            depth,
            phase,
            spin: (Math.random() - 0.5) * 0.04,
            angle: Math.random() * Math.PI,
            kind: 'ash',
            color: '#a894be',
            layer,
          };
        }
        return {
          x,
          y,
          vx: 0,
          vy: 0,
          baseVx: (Math.random() - 0.5) * 0.3,
          baseVy: -(0.28 + Math.random() * 0.48),
          size: 1.0 + Math.random() * 0.8,
          alpha: 0.2 + Math.random() * 0.18,
          depth,
          phase,
          spin: 0,
          angle: 0,
          kind: 'spore',
          color: r < 0.65 ? '#d08aff' : '#ff7ab8',
          layer,
          additive: r > 0.72,
        };
      }
    }
  }
}
