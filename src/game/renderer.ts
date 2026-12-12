import { getShardBiomeMotif } from './ancientRelics';
import { bossSpritesReady, drawBossSprite } from './bossSprites';
import {
  HERO_ARROW_TIP_DIST,
  HERO_BOW_GEOM,
  HERO_BOW_PULL,
  drawHeroArrow,
  drawHeroArrowProjectile,
  drawHeroBow,
  drawHeroBowArms,
  drawHeroShieldSprite,
  heroBowOrigin,
  drawPuppetBody,
  drawPuppetSwordArm,
  puppetReady,
} from './puppetHero';
import { CHARACTERS, ENDINGS } from './characters';
import { GY, H, LEVELS, W, evalPendulumPose, getGroundYAt } from './levels';
import { ensureAllPanoramasLoaded, preloadAllPanoramas } from './panoramas';
import { ParallaxBackgroundEngine } from './parallax';
import { LevelArtSystem, type LevelArtAvoidZone } from './levelArt';
import { ABILITY_CODES, STONES_OF_LORE } from './story';
import {
  getLanguage,
  getLocalizedBossDialogue,
  getLocalizedCharacter,
  getLocalizedEnding,
  getLocalizedIntroBeats,
  getLocalizedLevelName,
  getLocalizedLevelSub,
  getLocalizedSpeakerLabel,
} from '../i18n';
import type {
  AncientShardWorldState,
  ArenaHudState,
  BossVictoryCinematic,
  BreakableWallState,
  CharacterId,
  CollapsibleColumnState,
  CombatGateState,
  CrumblingPlatformState,
  CustomHeroProfile,
  DebrisChunk,
  EndingId,
  EnemyEntity,
  EnemyType,
  FacialMood,
  FlameWheelTrap,
  GameMode,
  GamePhase,
  GameSettings,
  GroundBladeTrap,
  LadderDef,
  Language,
  LightningHazard,
  NpcWorldState,
  ParallaxSceneState,
  Particle,
  PendulumKind,
  PipeDef,
  PlayerState,
  PuzzleGateState,
  QuestRelicWorldState,
  QuiverWorldState,
  ReactivePropState,
  RopeRuntimeState,
  SecretChestWorldState,
  ShockwaveVfx,
  SimurghWaveVfx,
  SpeakerRole,
  StoryBeamVfx,
  SubtitleState,
  SwordStyleId,
  TimeAttackHudState,
  TorchLightDef,
  TrialEventState,
  WallDartLauncher,
  WallFlameTrap,
  WeatherBiome,
  WeatherParticle,
  WorldLightOrbState,
} from './types';
import {
  MAX_HERO_LEVEL,
  getBowTierByLevel,
  getEffectiveWeaponConfig,
  getMaceTierByLevel,
} from './weapons';

export interface RenderContextState {
  phase: GamePhase;
  gameMode?: GameMode;
  arena?: ArenaHudState;
  timeAttack?: TimeAttackHudState;
  lv: number;
  tick: number;
  renderTick?: number;
  cam: number;
  camY?: number;
  zoom?: number;
  shk: number;
  shkX?: number;
  shkY?: number;
  shkPhase?: number;
  alive: number;
  total: number;
  inv: number;
  farr: number;
  ban: number;
  bnT: number;
  bnS: string;
  introT: number;
  introTimeSec?: number;
  introF: number;
  comboCount: number;
  comboTimer: number;
  heroMood: FacialMood;
  rewinding: boolean;
  passThroughTicks?: number;
  passThroughKind?: 'up' | 'down';
  nearbyId: string | null;
  endingId: EndingId | null;
  weaponTier: number;
  maceTier?: number;
  bowTier?: number;
  maxArrows?: number;
  equippedSwordStyle: SwordStyleId;
  maxHp?: number;
  heroLevel?: number;
  xp?: number;
  xpToNext?: number;
  score?: number;
  dashCooldownRatio?: number;
  isCompactHud?: boolean;
  hudTopInset?: number;
  bowAiming?: boolean;
  bowAimAngle?: number;
  bowAimWorldX?: number;
  bowAimWorldY?: number;
  bowSpeed?: number;
  P: PlayerState;
  E: EnemyEntity[];
  npcs: NpcWorldState[];
  relics: QuestRelicWorldState[];
  worldShards: AncientShardWorldState[];
  secretChests?: SecretChestWorldState[];
  secretProximity?: number;
  breakableWalls: BreakableWallState[];
  collapsibleColumns: CollapsibleColumnState[];
  ropes?: RopeRuntimeState[];
  pipes?: PipeDef[];
  ladders?: LadderDef[];
  quivers?: QuiverWorldState[];
  puzzleGate: PuzzleGateState | null;
  combatGates?: CombatGateState[];
  wallFlames: WallFlameTrap[];
  flameWheels: FlameWheelTrap[];
  groundBlades?: GroundBladeTrap[];
  crumblingPlatforms?: CrumblingPlatformState[];
  wallDarts?: WallDartLauncher[];
  reactiveProps: ReactivePropState[];
  debris?: DebrisChunk[];
  customHero?: CustomHeroProfile | null;
  weatherParticles: readonly WeatherParticle[];
  weatherBiome: WeatherBiome;
  weatherWind: number;
  weatherGust: number;
  weatherIntensity?: number;
  weatherLightning?: number;
  trialEvent: TrialEventState;
  bossVictory?: BossVictoryCinematic | null;
  shockwaves: ShockwaveVfx[];
  storyBeams: StoryBeamVfx[];
  worldLightOrbs?: WorldLightOrbState[];
  simurghWaves?: SimurghWaveVfx[];
  lightningHazards?: LightningHazard[];
  torches?: TorchLightDef[];
  S: number[][];
  spikes: number[][];
  tr: Array<{ x: number; y: number }>;
  gh: Array<{ x: number; y: number; a: number }>;
  Pt: Particle[];
  Rk: Array<{ x: number; y: number; vy: number; t: number; d?: number; kind?: 'rock' | 'ice' | 'eruption' | 'void_rift' }>;
  WV: Array<{ x: number; d: number; l?: number; spd?: number; kind?: 'earth' | 'frost' | 'fire' | 'void' }>;
  AR: Array<{ x: number; y: number; vx: number; vy: number; l: number }>;
  EA: Array<{
    x: number;
    y: number;
    vx: number;
    vy?: number;
    hm?: number;
    l: number;
    kind?: 'arrow' | 'venom' | 'void_orb' | 'wall_dart' | 'seismic';
    reflected?: number;
  }>;
  Orb: Array<{ x: number; y: number; vx: number; vy: number; v: number; l: number; d?: number }>;
  CH: Array<{ x: number; k: string; o: number; y?: number }>;
  Fx: Array<{ x: number; y: number; s: string; l: number; col?: string }>;
  AB: Array<{ x: number; y: number; k: keyof typeof ABILITY_CODES; t?: number }>;
  DR: Array<{ s: number[]; tx: number; ty: number; o: number }>;
  WF: Array<{ x: number; u: number; y?: number }>;
  SV: Array<{ x: number; on: number }>;
  discoveredSteles: Set<string>;
  okToExit: boolean;
  Q: GameSettings;
  parallaxState?: ParallaxSceneState;
  introSubtitle?: string;
  introSubtitleState?: SubtitleState;
  debugHitboxes?: boolean;
  debugInfo?: {
    prevValidPos: { x: number; y: number; lv: number };
    lastSafePos: { x: number; y: number; lv: number };
    embedded: boolean;
    stuckFrames: number;
    snapCount: number;
    lastSnapTick: number;
    lastSnapFrom?: { x: number; y: number };
    lastSnapTo?: { x: number; y: number };
    lastSnapReason?: string;
  };
  onIntroBeat: (text: string, speaker: SpeakerRole, key: string) => void;
  onIntroFlash: (x: number, y: number) => void;
  onIntroCue?: (cue: string) => void;
}

const BP = ['#e8e4f0', '#a83a30', '#6a4a9a', '#e89838', '#e6b84c', '#7fe8ff', '#d4a64a'];

export class GameRenderer {
  private canvas: HTMLCanvasElement;
  private X: CanvasRenderingContext2D;
  private LC: HTMLCanvasElement;
  private LX: CanvasRenderingContext2D;
  private BC: HTMLCanvasElement;
  private BX: CanvasRenderingContext2D;
  private BD: HTMLCanvasElement;
  private BDX: CanvasRenderingContext2D;
  private BLR = false;
  private vg: CanvasGradient;
  private Lt: Array<[number, number, number, number, number, number, number]> = [];
  private TX: Record<string, CanvasPattern | null> = {};
  private swordTrail: Array<{ x1: number; y1: number; x2: number; y2: number; a: number }> = [];
  private parallax = new ParallaxBackgroundEngine();
  private levelArt = new LevelArtSystem();
  private rs = 12345;
  private viewW = W;
  private viewH = H;
  private scaleX = 1;
  private scaleY = 1;
  private padX = 0;
  private padY = 0;
  private cullPadX = 0;
  private isCoarseViewport = false;
  private lightMaskCanvas: HTMLCanvasElement;
  private colorGlowCache = new Map<string, HTMLCanvasElement>();
  private flameAnchorXs: number[] = [];
  private activeLang: Language = getLanguage();

  public syncLevelArt(
    biomeIndex: number,
    solids: number[][],
    levelLength: number,
    avoidZones: LevelArtAvoidZone[]
  ): void {
    this.levelArt.loadForBiome(biomeIndex, solids, levelLength, avoidZones);
  }

  private tryClaimFlameAnchor(wx: number, minDist = 260): boolean {
    for (let i = 0; i < this.flameAnchorXs.length; i++) {
      if (Math.abs(this.flameAnchorXs[i] - wx) < minDist) return false;
    }
    this.flameAnchorXs.push(wx);
    return true;
  }

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.X = ctx;

    this.vg = this.X.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, H * 0.96);
    this.vg.addColorStop(0, 'rgba(10,0,30,0)');
    this.vg.addColorStop(1, 'rgba(8,2,20,0.56)');

    this.LC = document.createElement('canvas');
    this.LC.width = 480;
    this.LC.height = 270;
    this.LX = this.LC.getContext('2d')!;

    this.BC = document.createElement('canvas');
    this.BC.width = 240;
    this.BC.height = 135;
    this.BX = this.BC.getContext('2d')!;

    this.BD = document.createElement('canvas');
    this.BD.width = 240;
    this.BD.height = 135;
    this.BDX = this.BD.getContext('2d')!;
    try {
      this.BDX.filter = 'blur(4px)';
      this.BLR = this.BDX.filter === 'blur(4px)';
      this.BDX.filter = 'none';
    } catch {
      this.BLR = false;
    }

    // Pre-bake white/alpha radial cutout mask once for destination-out lighting
    this.lightMaskCanvas = document.createElement('canvas');
    this.lightMaskCanvas.width = 128;
    this.lightMaskCanvas.height = 128;
    const lmCtx = this.lightMaskCanvas.getContext('2d')!;
    const lg = lmCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
    lg.addColorStop(0, 'rgba(0,0,0,1)');
    lg.addColorStop(0.35, 'rgba(0,0,0,0.72)');
    lg.addColorStop(0.7, 'rgba(0,0,0,0.24)');
    lg.addColorStop(1, 'rgba(0,0,0,0)');
    lmCtx.fillStyle = lg;
    lmCtx.fillRect(0, 0, 128, 128);

    this.isCoarseViewport =
      typeof window !== 'undefined' &&
      (Boolean(window.matchMedia?.('(pointer: coarse)').matches) ||
        (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0));

    preloadAllPanoramas();
    this.buildTextures();
  }

  private rnd(): number {
    this.rs = (this.rs * 1664525 + 1013904223) % 4294967296;
    return this.rs / 4294967296;
  }

  private mkTex(
    w: number,
    h: number,
    b: [number, number, number],
    vr: number,
    fn?: (g: CanvasRenderingContext2D, w: number, h: number) => void
  ): CanvasPattern | null {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d')!;
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const n = (this.rnd() - 0.5) * vr + Math.sin(x * 0.21 + Math.sin(y * 0.13) * 3) * vr * 0.25;
        const i = (y * w + x) * 4;
        im.data[i] = Math.max(0, Math.min(255, b[0] + n));
        im.data[i + 1] = Math.max(0, Math.min(255, b[1] + n));
        im.data[i + 2] = Math.max(0, Math.min(255, b[2] + n));
        im.data[i + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
    if (fn) fn(g, w, h);
    return this.X.createPattern(c, 'repeat');
  }

  private brick(g: CanvasRenderingContext2D, w: number, h: number): void {
    g.strokeStyle = 'rgba(72,36,14,0.52)';
    g.lineWidth = 2;
    for (let r = 0; r < 4; r++) {
      const y = r * 32;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
      for (let x = r % 2 ? 32 : 0; x < w + 32; x += 64) {
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, y + 32);
        g.stroke();
      }
    }
    g.strokeStyle = 'rgba(255,236,190,0.26)';
    for (let r = 0; r < 4; r++) {
      g.beginPath();
      g.moveTo(0, r * 32 + 2);
      g.lineTo(w, r * 32 + 2);
      g.stroke();
    }
  }

  private buildTextures(): void {
    this.TX.sand = this.mkTex(128, 128, [205, 158, 94], 26, (g, w, h) => this.brick(g, w, h));
    this.TX.dsand = this.mkTex(128, 128, [164, 120, 70], 24, (g, w, h) => this.brick(g, w, h));
    this.TX.ice = this.mkTex(128, 128, [168, 188, 222], 18, (g, w, h) => {
      g.lineWidth = 1.5;
      for (let i = 0; i < 8; i++) {
        let x = this.rnd() * w;
        let y = this.rnd() * h;
        g.strokeStyle = i % 2 ? 'rgba(255,255,255,0.6)' : 'rgba(80,110,175,0.45)';
        g.beginPath();
        g.moveTo(x, y);
        for (let k = 0; k < 5; k++) {
          x += (this.rnd() - 0.5) * 44;
          y += (this.rnd() - 0.3) * 32;
          g.lineTo(x, y);
        }
        g.stroke();
      }
    });
    this.TX.marble = this.mkTex(64, 128, [238, 216, 170], 14, (g, w, h) => {
      g.strokeStyle = 'rgba(150,110,70,0.35)';
      g.lineWidth = 1;
      for (let i = 0; i < 6; i++) {
        let x = this.rnd() * w;
        g.beginPath();
        g.moveTo(x, 0);
        for (let y = 0; y < h; y += 16) {
          x += (this.rnd() - 0.5) * 12;
          g.lineTo(x, y);
        }
        g.stroke();
      }
    });
    this.TX.lapis = this.mkTex(64, 16, [36, 68, 162], 20, (g, w, h) => {
      g.fillStyle = 'rgba(255,215,120,0.85)';
      for (let i = 0; i < 14; i++) g.fillRect(this.rnd() * w, this.rnd() * h, 1.5, 1.5);
    });
    this.TX.gold = this.mkTex(64, 16, [238, 188, 82], 20, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, 'rgba(255,250,210,0.8)');
      gr.addColorStop(0.4, 'rgba(255,255,255,0)');
      gr.addColorStop(1, 'rgba(120,70,10,0.5)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    });
    this.TX.grain = this.mkTex(128, 128, [128, 128, 128], 110);
    this.TX.moss = this.mkTex(128, 128, [62, 86, 54], 22, (g, w, h) => this.brick(g, w, h));
    this.TX.lime = this.mkTex(128, 128, [224, 214, 188], 14, (g, w, h) => this.brick(g, w, h));
    this.TX.ecb = this.mkTex(128, 128, [228, 228, 238], 12, (g, w, h) => this.brick(g, w, h));
    this.TX.dune = this.mkTex(128, 128, [216, 172, 106], 18, (g, w, h) => {
      g.strokeStyle = 'rgba(150,100,50,0.35)';
      g.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        g.beginPath();
        g.moveTo(0, i * 16 + 4);
        for (let x = 0; x <= w; x += 16) g.lineTo(x, i * 16 + 4 + Math.sin(x * 0.1 + i) * 3);
        g.stroke();
      }
    });
    this.TX.bas = this.mkTex(128, 128, [54, 40, 50], 16, (g, w, h) => {
      this.brick(g, w, h);
      g.strokeStyle = 'rgba(255,110,40,0.6)';
      g.lineWidth = 1.5;
      for (let i = 0; i < 5; i++) {
        let x = this.rnd() * w;
        let y = this.rnd() * h;
        g.beginPath();
        g.moveTo(x, y);
        for (let k = 0; k < 4; k++) {
          x += (this.rnd() - 0.5) * 40;
          y += (this.rnd() - 0.3) * 30;
          g.lineTo(x, y);
        }
        g.stroke();
      }
    });
  }

  public getViewWidth(): number {
    return this.viewW;
  }

  public getViewHeight(): number {
    return this.viewH;
  }

  public getPadX(): number {
    return this.padX;
  }

  public getPadY(): number {
    return this.padY;
  }

  public fit(Q: GameSettings): void {
    const cw = this.canvas.clientWidth || W;
    const ch = this.canvas.clientHeight || H;
    const dpr = window.devicePixelRatio || 1;
    const aspect = cw / Math.max(1, ch);
    const baseAspect = W / H;

    if (Math.abs(aspect - baseAspect) < 0.035) {
      this.viewW = W;
      this.viewH = H;
      this.padX = 0;
      this.padY = 0;
    } else if (aspect >= baseAspect) {
      this.viewH = H;
      this.viewW = Math.round(H * aspect);
      this.padX = (this.viewW - W) * 0.5;
      this.padY = 0;
    } else if (aspect >= 1.15) {
      this.viewW = W;
      this.viewH = Math.round(W / aspect);
      this.padX = 0;
      this.padY = (this.viewH - H) * 0.55;
    } else {
      this.viewW = 620;
      this.viewH = Math.round(this.viewW / Math.max(0.36, aspect));
      this.padX = (this.viewW - W) * 0.5;
      this.padY = Math.round((this.viewH - H) * 0.44);
    }
    this.cullPadX = Math.max(0, Math.ceil(Math.abs(this.padX)) + 80);

    this.isCoarseViewport =
      typeof window !== 'undefined' &&
      (Boolean(window.matchMedia?.('(pointer: coarse)').matches) ||
        (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0));
    let rs =
      Q.res === 'auto'
        ? Math.min(this.isCoarseViewport ? 1.2 : 2, Math.max(1, (cw * dpr) / this.viewW))
        : Math.max(0.75, Math.min(this.isCoarseViewport ? 1.35 : 2, +Q.res));
    const maxPixels = this.isCoarseViewport ? 680_000 : 2_600_000;
    const rawPixels = this.viewW * rs * (this.viewH * rs);
    if (rawPixels > maxPixels) {
      rs = Math.max(0.75, rs * Math.sqrt(maxPixels / rawPixels));
    }
    const nw = Math.max(320, Math.round(this.viewW * rs));
    const nh = Math.max(200, Math.round(this.viewH * rs));
    if (this.canvas.width !== nw || this.canvas.height !== nh) {
      this.canvas.width = nw;
      this.canvas.height = nh;
    }
    this.scaleX = nw / this.viewW;
    this.scaleY = nh / this.viewH;
    this.X.setTransform(this.scaleX, 0, 0, this.scaleY, 0, 0);
    this.X.direction = 'rtl';
    const ls = this.isCoarseViewport ? 0.28 : Math.max(0.35, Math.min(0.85, rs * 0.45));
    const lw = Math.max(160, Math.min(this.isCoarseViewport ? 340 : 960, Math.round(this.viewW * ls)));
    const lh = Math.max(90, Math.min(this.isCoarseViewport ? 192 : 540, Math.round(this.viewH * ls)));
    if (this.LC.width !== lw || this.LC.height !== lh) {
      this.LC.width = lw;
      this.LC.height = lh;
    }

    this.vg = this.X.createRadialGradient(
      this.viewW / 2,
      this.viewH / 2,
      Math.min(this.viewW, this.viewH) * 0.34,
      this.viewW / 2,
      this.viewH / 2,
      Math.max(this.viewW, this.viewH) * 0.72
    );
    this.vg.addColorStop(0, 'rgba(10,0,30,0)');
    this.vg.addColorStop(1, 'rgba(8,2,20,0.56)');
  }

  private resetMainContext(clearBackdrop = true): void {
    const X = this.X;
    X.setTransform(this.scaleX, 0, 0, this.scaleY, 0, 0);
    X.globalAlpha = 1;
    X.globalCompositeOperation = 'source-over';
    X.shadowBlur = 0;
    X.shadowColor = 'transparent';
    X.filter = 'none';
    X.setLineDash([]);
    if (clearBackdrop && this.viewW > 0 && this.viewH > 0) {
      X.clearRect(0, 0, this.viewW, this.viewH);
    }
  }

  private getGlowSprite(rgbKey: string): HTMLCanvasElement {
    let spr = this.colorGlowCache.get(rgbKey);
    if (spr) return spr;
    if (this.colorGlowCache.size >= 36) {
      const oldest = this.colorGlowCache.keys().next().value;
      if (oldest !== undefined) this.colorGlowCache.delete(oldest);
    }
    spr = document.createElement('canvas');
    spr.width = 96;
    spr.height = 96;
    const gctx = spr.getContext('2d')!;
    const g = gctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    g.addColorStop(0, `rgba(${rgbKey},1)`);
    g.addColorStop(0.28, `rgba(${rgbKey},0.45)`);
    g.addColorStop(0.65, `rgba(${rgbKey},0.13)`);
    g.addColorStop(1, `rgba(${rgbKey},0)`);
    gctx.fillStyle = g;
    gctx.fillRect(0, 0, 96, 96);
    this.colorGlowCache.set(rgbKey, spr);
    return spr;
  }

  private pat(p: CanvasPattern | null, ox: number): CanvasPattern | string {
    if (!p) return '#b88a4e';
    p.setTransform(new DOMMatrix().translate(-ox, 0));
    return p;
  }

  private getTheme(lv: number) {
    const th = LEVELS[lv]?.th || 0;
    const TMS = [
      {
        sky: ['#2a2356', '#c66848', '#f6c878'],
        mist: '255,222,170',
        mote: 'rgba(255,226,150,0.65)',
        g: ['rgba(85,105,215,0.22)', 'rgba(255,200,120,0.26)', 'rgba(120,40,90,0.2)'],
        amb: 'rgba(26,14,40,0.12)',
        tx: this.TX.sand,
        tx2: this.TX.dsand,
        trim: '',
        sim: 0,
      },
      {
        sky: ['#1b2b5c', '#886ea0', '#f4d9c4'],
        mist: '225,238,255',
        mote: 'rgba(235,245,255,0.8)',
        g: ['rgba(105,145,255,0.26)', 'rgba(255,200,130,0.22)', 'rgba(100,45,95,0.2)'],
        amb: 'rgba(14,22,52,0.14)',
        tx: this.TX.ice,
        tx2: this.TX.ice,
        trim: '#eaf6ff',
        sim: 1,
      },
      {
        sky: ['#183838', '#568c64', '#cfe4b0'],
        mist: '205,240,210',
        mote: 'rgba(205,255,150,0.62)',
        g: ['rgba(70,155,130,0.24)', 'rgba(210,240,150,0.24)', 'rgba(30,70,58,0.2)'],
        amb: 'rgba(10,26,22,0.14)',
        tx: this.TX.moss,
        tx2: this.TX.moss,
        trim: '#8ab05a',
        sim: 0,
      },
      {
        sky: ['#783b24', '#de9046', '#fbdca0'],
        mist: '255,225,170',
        mote: 'rgba(255,220,160,0.6)',
        g: ['rgba(210,115,48,0.22)', 'rgba(255,210,115,0.28)', 'rgba(140,50,20,0.2)'],
        amb: 'rgba(42,18,10,0.11)',
        tx: this.TX.dune,
        tx2: this.TX.dune,
        trim: '#f0d090',
        sim: 0,
      },
      {
        sky: ['#200e28', '#963424', '#ee9c56'],
        mist: '255,155,95',
        mote: 'rgba(255,145,65,0.8)',
        g: ['rgba(175,60,42,0.26)', 'rgba(255,140,58,0.26)', 'rgba(60,12,38,0.24)'],
        amb: 'rgba(24,8,20,0.18)',
        tx: this.TX.bas,
        tx2: this.TX.bas,
        trim: '#ff7a3a',
        sim: 0,
      },
      {
        sky: ['#162448', '#685b86', '#d8d0ec'],
        mist: '205,222,250',
        mote: 'rgba(210,228,255,0.65)',
        g: ['rgba(95,135,230,0.22)', 'rgba(255,196,120,0.2)', 'rgba(65,45,110,0.2)'],
        amb: 'rgba(14,18,38,0.18)',
        tx: this.TX.lime,
        tx2: this.TX.lime,
        trim: '#b8d0ff',
        sim: 0,
      },
      {
        sky: ['#1f1448', '#8a3e74', '#eeb88c'],
        mist: '240,210,255',
        mote: 'rgba(230,200,255,0.7)',
        g: ['rgba(130,80,230,0.24)', 'rgba(255,175,205,0.22)', 'rgba(85,35,115,0.22)'],
        amb: 'rgba(18,10,42,0.16)',
        tx: this.TX.ecb,
        tx2: this.TX.ecb,
        trim: '#cfa8ff',
        sim: 1,
      },
    ];
    return TMS[th] || TMS[0];
  }

  private txt(s: string, x: number, y: number, size: number, col: string, al: CanvasTextAlign = 'center'): void {
    const fontStack =
      this.activeLang === 'en'
        ? 'Cinzel, system-ui, -apple-system, sans-serif'
        : 'Vazirmatn, Tahoma, sans-serif';
    this.X.font = `700 ${size}px ${fontStack}`;
    this.X.fillStyle = col;
    this.X.textAlign = al;
    this.X.fillText(s, x, y);
  }

  private limb(a: number, b: number, c: number, d: number, w: number, col: string): void {
    const X = this.X;
    X.lineCap = 'round';
    if (w >= 4 && col[0] === '#') {
      X.strokeStyle = 'rgba(12,4,24,0.65)';
      X.lineWidth = w + 2.4;
      X.beginPath();
      X.moveTo(a, b);
      X.lineTo(c, d);
      X.stroke();
    }
    X.strokeStyle = col;
    X.lineWidth = w;
    X.beginPath();
    X.moveTo(a, b);
    X.lineTo(c, d);
    X.stroke();
  }

  private drawTaperedLimb(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    r1: number,
    r2: number,
    fill: string | CanvasGradient,
    outline = 'rgba(12,4,24,0.72)'
  ): void {
    const X = this.X;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    X.beginPath();
    X.moveTo(x1 + nx * r1, y1 + ny * r1);
    X.lineTo(x2 + nx * r2, y2 + ny * r2);
    X.arc(x2, y2, r2, Math.atan2(ny, nx), Math.atan2(-ny, -nx));
    X.lineTo(x1 - nx * r1, y1 - ny * r1);
    X.arc(x1, y1, r1, Math.atan2(-ny, -nx), Math.atan2(ny, nx));
    X.closePath();
    X.fillStyle = fill;
    X.fill();
    if (outline) {
      X.strokeStyle = outline;
      X.lineWidth = 1.4;
      X.stroke();
    }
  }

  private parseGlowColor(col: string): { rgb: string; alpha: number } | null {
    const trimmed = col.trim();
    const rgbaMatch = trimmed.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
    if (rgbaMatch) {
      const a = rgbaMatch[4] !== undefined ? Math.max(0, Math.min(1, parseFloat(rgbaMatch[4]))) : 1;
      return { rgb: `${rgbaMatch[1]},${rgbaMatch[2]},${rgbaMatch[3]}`, alpha: a };
    }
    if (trimmed.startsWith('#')) {
      const hex = trimmed.slice(1);
      if (hex.length === 6 || hex.length === 8) {
        const r = parseInt(hex.slice(0, 2), 16);
        const g = parseInt(hex.slice(2, 4), 16);
        const b = parseInt(hex.slice(4, 6), 16);
        const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
        if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b) && Number.isFinite(a)) {
          return { rgb: `${r},${g},${b}`, alpha: Math.max(0, Math.min(1, a)) };
        }
      }
    }
    return null;
  }

  private glow(x: number, y: number, r: number, col: string): void {
    if (r <= 0.5) return;
    const X = this.X;
    const parsed = this.parseGlowColor(col);
    if (parsed) {
      if (parsed.alpha <= 0.005) return;
      const spr = this.getGlowSprite(parsed.rgb);
      const prevComp = X.globalCompositeOperation;
      const prevAlpha = X.globalAlpha;
      X.globalCompositeOperation = 'screen';
      X.globalAlpha = prevAlpha * parsed.alpha;
      X.drawImage(spr, x - r, y - r, r * 2, r * 2);
      X.globalAlpha = prevAlpha;
      X.globalCompositeOperation = prevComp;
      return;
    }
    X.save();
    X.globalCompositeOperation = 'screen';
    const g = X.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    X.fillStyle = g;
    X.beginPath();
    X.arc(x, y, r, 0, 7);
    X.fill();
    X.restore();
  }

  private shad(x: number, y: number, w: number, cam: number): void {
    let best: [number, number, number, number, number, number, number] | null = null;
    let bd = 1e9;
    for (const l of this.Lt) {
      if (l[2] < 130 || l[2] > 650) continue;
      const d = Math.abs(x - l[0]);
      if (d < l[2] && d < bd) {
        bd = d;
        best = l;
      }
    }
    let off: number;
    let a: number;
    if (best) {
      const f = 1 - bd / best[2];
      off = (x - best[0] >= 0 ? 1 : -1) * (26 * f + 6);
      a = 0.24 + 0.34 * f;
    } else {
      off = (x > 700 - cam * 0.02 ? 1 : -1) * 20;
      a = 0.34;
    }
    const X = this.X;
    const sx = x + off * 0.5;
    const rx = w + Math.abs(off) * 0.65;
    const sg = X.createRadialGradient(sx, y + 1, 1, sx, y + 1, rx);
    sg.addColorStop(0, `rgba(10,3,22,${a})`);
    sg.addColorStop(0.6, `rgba(14,4,26,${a * 0.55})`);
    sg.addColorStop(1, 'rgba(14,4,26,0)');
    X.fillStyle = sg;
    X.beginPath();
    X.ellipse(sx, y + 2, rx, 6.5, 0, 0, 7);
    X.fill();
  }

  private drawHeroDynamicBlobShadow(rc: RenderContextState): void {
    const P = rc.P;
    const cam = rc.cam;
    const feetX = P.x + P.w * 0.5;
    const feetY = P.y;

    // Locate the highest supporting surface directly underneath Haman's feet
    let bestY = Infinity;
    let bestLeft = -Infinity;
    let bestRight = Infinity;

    for (let i = 0; i < rc.S.length; i++) {
      const s = rc.S[i];
      const sw = s[2];
      const sh = s[3];
      // Skip thin tall vertical wall shafts unless Haman is actually above their top cap
      if (feetX >= s[0] - 8 && feetX <= s[0] + sw + 8 && s[1] >= feetY - 8) {
        if (s[1] < bestY) {
          bestY = s[1];
          bestLeft = s[0];
          bestRight = s[0] + sw;
        }
      } else if (sh > 0 && feetX >= s[0] - 8 && feetX <= s[0] + sw + 8 && feetY > s[1] && feetY < s[1] + 6) {
        if (s[1] < bestY) {
          bestY = s[1];
          bestLeft = s[0];
          bestRight = s[0] + sw;
        }
      }
    }

    for (const cr of rc.crumblingPlatforms || []) {
      if (cr.state === 'fallen') continue;
      if (feetX >= cr.x - 6 && feetX <= cr.x + cr.w + 6 && cr.y >= feetY - 8 && cr.y < bestY) {
        bestY = cr.y;
        bestLeft = cr.x;
        bestRight = cr.x + cr.w;
      }
    }

    for (const cc of rc.collapsibleColumns) {
      if (cc.collapsed && cc.bridgeSolid) {
        const bs = cc.bridgeSolid;
        if (feetX >= bs[0] - 6 && feetX <= bs[0] + bs[2] + 6 && bs[1] >= feetY - 8 && bs[1] < bestY) {
          bestY = bs[1];
          bestLeft = bs[0];
          bestRight = bs[0] + bs[2];
        }
      } else if (!cc.collapsed && feetX >= cc.x - 4 && feetX <= cc.x + cc.w + 4 && cc.y >= feetY - 8 && cc.y < bestY) {
        bestY = cc.y;
        bestLeft = cc.x;
        bestRight = cc.x + cc.w;
      }
    }

    for (const d of rc.DR) {
      if (d.o) continue;
      const ds = d.s;
      if (feetX >= ds[0] - 4 && feetX <= ds[0] + ds[2] + 4 && ds[1] >= feetY - 8 && ds[1] < bestY) {
        bestY = ds[1];
        bestLeft = ds[0];
        bestRight = ds[0] + ds[2];
      }
    }

    if (bestY === Infinity) return;

    const height = Math.max(0, bestY - feetY);
    const maxDist = 290;
    if (height >= maxDist) return;

    const hNorm = height / maxDist;
    const sizeScale = 1 - 0.56 * Math.pow(hNorm, 0.85);
    const alphaScale = Math.pow(1 - hNorm, 1.45);
    const blinkScale = rc.inv > 0 && rc.tick % 6 < 3 && P.dash <= 0 ? 0.58 : 1;

    const screenX = feetX - cam;
    let bestLight: [number, number, number, number, number, number, number] | null = null;
    let bd = 1e9;
    for (const l of this.Lt) {
      if (l[2] < 130 || l[2] > 650) continue;
      const d = Math.abs(screenX - l[0]);
      if (d < l[2] && d < bd) {
        bd = d;
        bestLight = l;
      }
    }

    let lightShift: number;
    let lightIntensity: number;
    if (bestLight) {
      const prox = 1 - bd / bestLight[2];
      lightShift = (screenX - bestLight[0] >= 0 ? 1 : -1) * (18 * prox + 4);
      lightIntensity = 0.82 + 0.34 * prox;
    } else {
      lightShift = (screenX > 700 - cam * 0.02 ? 1 : -1) * 14;
      lightIntensity = 0.92;
    }

    // Shadow stretches subtly while dashing and shifts more away from light as height rises
    const dashStretch = P.dash > 0 ? 8 : Math.min(4, Math.abs(P.vx) * 0.55);
    const sx = screenX + lightShift * (0.22 + 0.55 * hNorm);
    const sy = bestY + 1.5;

    const outerRx = (24 + dashStretch + Math.abs(lightShift) * 0.25) * sizeScale;
    const outerRy = Math.max(2.2, 6.4 * (1 - 0.48 * hNorm));
    const outerAlpha = Math.min(0.42, 0.36 * alphaScale * lightIntensity * blinkScale);

    const coreRx = Math.max(5.5, (15 + dashStretch * 0.65) * (1 - 0.6 * Math.pow(hNorm, 0.82)));
    const coreRy = Math.max(1.6, 4.1 * (1 - 0.55 * hNorm));
    const coreAlpha = Math.min(0.68, 0.58 * Math.pow(1 - hNorm, 1.72) * lightIntensity * blinkScale);

    const X = this.X;
    if (this.isCoarseViewport) {
      X.fillStyle = `rgba(10,3,22,${(coreAlpha * 0.85).toFixed(3)})`;
      X.beginPath();
      X.ellipse(sx, sy, Math.min(outerRx, Math.max(8, (bestRight - bestLeft) * 0.48)), Math.max(2, coreRy * 1.1), 0, 0, Math.PI * 2);
      X.fill();
      return;
    }
    X.save();
    // Clip horizontally to the supporting surface so shadow doesn't spill off narrow ledges
    const clipX = bestLeft - cam - 3;
    const clipW = Math.max(12, bestRight - bestLeft + 6);
    X.beginPath();
    X.rect(clipX, bestY - 12, clipW, 28);
    X.clip();

    // 1. Soft diffuse outer penumbra
    X.save();
    X.translate(sx, sy);
    X.scale(1, outerRy / Math.max(1, outerRx));
    const pg = X.createRadialGradient(0, 0, 1, 0, 0, outerRx);
    pg.addColorStop(0, `rgba(10,3,22,${outerAlpha})`);
    pg.addColorStop(0.55, `rgba(14,4,26,${outerAlpha * 0.52})`);
    pg.addColorStop(1, 'rgba(14,4,26,0)');
    X.fillStyle = pg;
    X.beginPath();
    X.arc(0, 0, outerRx, 0, Math.PI * 2);
    X.fill();
    X.restore();

    // 2. Crisp inner umbra core (intensity and size tighten smoothly near ground)
    X.save();
    X.translate(sx, sy);
    X.scale(1, coreRy / Math.max(1, coreRx));
    const cg = X.createRadialGradient(0, 0, 0.5, 0, 0, coreRx);
    cg.addColorStop(0, `rgba(6,2,14,${coreAlpha})`);
    cg.addColorStop(0.65, `rgba(10,3,20,${coreAlpha * 0.45})`);
    cg.addColorStop(1, 'rgba(10,3,20,0)');
    X.fillStyle = cg;
    X.beginPath();
    X.arc(0, 0, coreRx, 0, Math.PI * 2);
    X.fill();
    X.restore();

    // 3. Tight grounded contact occlusion directly beneath boots
    if (height < 8) {
      const contactA = 0.42 * (1 - height / 8) * blinkScale;
      X.fillStyle = `rgba(6,2,12,${contactA})`;
      X.beginPath();
      X.ellipse(screenX + P.f * 1.5, sy - 0.5, 11.5 * (1 - height / 16), 2.3, 0, 0, Math.PI * 2);
      X.fill();
    }

    X.restore();
  }

  private drawPanoramaBackground(
    lv: number,
    cam: number,
    camY: number,
    sx: number,
    tick: number,
    parallaxState?: ParallaxSceneState,
    zoom = 1
  ): void {
    const tm = this.getTheme(lv);
    this.parallax.render({
      ctx: this.X,
      lv,
      cam,
      camY,
      tick,
      sunX: sx,
      zoom,
      palette: {
        sky: [tm.sky[0], tm.sky[1], tm.sky[2]],
        mistRgb: tm.mist,
        sunRgb: '255,220,150',
        shaftRgb: '255,212,140',
        nearHazeRgb: '28,16,38',
      },
      sceneState: parallaxState,
      onPushAmbientLight: (x, y, r, cr, cg, cb, a) => {
        this.Lt.push([x, y, r, cr, cg, cb, a]);
      },
    });
  }

  private drawMythicSimorghCrest(x: number, y: number, scale: number, tick: number): void {
    const X = this.X;
    const flap = Math.sin(tick * 0.055) * 8;
    const tailWave = Math.sin(tick * 0.045) * 6;
    const plumeColors = ['#ff6b5a', '#ffb84d', '#ffe27a', '#4fd8c4', '#63a8ff', '#b982ff', '#ff7a9e'];

    X.save();
    X.translate(x, y);
    X.scale(scale, scale);

    // 1. Delicate rotating golden sunburst filigree rays behind the Simorgh (no solid circles)
    X.save();
    X.rotate(tick * 0.004);
    X.globalCompositeOperation = 'screen';
    for (let i = 0; i < 16; i++) {
      const ang = (i * Math.PI) / 8;
      const rLen = i % 2 === 0 ? 118 : 84;
      const rg = X.createLinearGradient(0, 0, Math.cos(ang) * rLen, Math.sin(ang) * rLen);
      rg.addColorStop(0, 'rgba(255,226,130,0.28)');
      rg.addColorStop(1, 'rgba(255,190,80,0)');
      X.fillStyle = rg;
      X.beginPath();
      X.moveTo(Math.cos(ang - 0.045) * 14, Math.sin(ang - 0.045) * 14);
      X.lineTo(Math.cos(ang) * rLen, Math.sin(ang) * rLen);
      X.lineTo(Math.cos(ang + 0.045) * 14, Math.sin(ang + 0.045) * 14);
      X.closePath();
      X.fill();
    }
    X.restore();

    // 2. Seven flowing peacock-phoenix tail plumes with almond eye-feathers
    for (let i = 0; i < 7; i++) {
      const u = i - 3; // -3 .. +3
      const endX = u * 23 + Math.sin(tick * 0.05 + i * 0.85) * 7 + tailWave * (u * 0.15);
      const endY = 82 + (3 - Math.abs(u)) * 10 + Math.cos(tick * 0.04 + i) * 3;
      const cpX = u * 11 + Math.sin(tick * 0.045 + i) * 5;
      const cpY = 46;

      X.strokeStyle = plumeColors[i];
      X.lineWidth = 3.2;
      X.lineCap = 'round';
      X.beginPath();
      X.moveTo(u * 2.5, 16);
      X.quadraticCurveTo(cpX, cpY, endX, endY);
      X.stroke();

      // Luminous almond teardrop eye at tip of each tail feather
      X.save();
      X.translate(endX, endY);
      X.rotate(u * 0.18);
      X.fillStyle = '#ffe99e';
      X.beginPath();
      X.moveTo(0, -6);
      X.quadraticCurveTo(5, 0, 0, 7);
      X.quadraticCurveTo(-5, 0, 0, -6);
      X.fill();
      X.fillStyle = i % 2 === 0 ? '#3fd7c8' : '#7a52ff';
      X.beginPath();
      X.moveTo(0, -3);
      X.quadraticCurveTo(2.6, 0.5, 0, 4);
      X.quadraticCurveTo(-2.6, 0.5, 0, -3);
      X.fill();
      X.restore();
    }

    // 3. Dual majestic spread wings with 9 sculpted scimitar flight feathers per side
    for (const s of [-1, 1] as const) {
      X.save();
      for (let f = 0; f < 9; f++) {
        const t = f / 8; // 0 = outer sweeping tip, 1 = inner covert near body
        const reach = 168 - f * 13;
        const tipX = s * (reach * Math.cos(0.14 + t * 0.56));
        const tipY = -58 + f * 11 + flap * (1 - t * 0.55);
        const rootX = s * (12 + f * 3.5);
        const rootY = -4 + f * 3.2;
        const w = 10.5 - t * 3.2;

        const fg = X.createLinearGradient(rootX, rootY, tipX, tipY);
        fg.addColorStop(0, '#c67d1b');
        fg.addColorStop(0.55, '#f6c453');
        fg.addColorStop(0.88, '#fff2bc');
        fg.addColorStop(1, f < 3 ? '#9cf0ff' : '#ffe89c');

        X.fillStyle = fg;
        X.beginPath();
        X.moveTo(rootX, rootY - w * 0.35);
        X.quadraticCurveTo(
          s * (reach * 0.54),
          tipY - 16 - (1 - t) * 8,
          tipX,
          tipY
        );
        X.quadraticCurveTo(
          s * (reach * 0.52),
          tipY + w * 0.72,
          rootX,
          rootY + w * 0.55
        );
        X.closePath();
        X.fill();

        X.strokeStyle = 'rgba(72,28,10,0.48)';
        X.lineWidth = 1;
        X.stroke();

        // Glowing central feather quill vein
        X.strokeStyle = 'rgba(255,250,224,0.52)';
        X.lineWidth = 0.85;
        X.beginPath();
        X.moveTo(rootX, rootY);
        X.quadraticCurveTo(s * (reach * 0.52), tipY - 3, tipX * 0.94, tipY);
        X.stroke();
      }

      // Layered golden shoulder covert mantle
      const mg = X.createLinearGradient(0, -16, s * 74, 14);
      mg.addColorStop(0, '#fff4c8');
      mg.addColorStop(0.55, '#f0b63d');
      mg.addColorStop(1, '#9c5912');
      X.fillStyle = mg;
      X.beginPath();
      X.moveTo(s * 6, -14);
      X.quadraticCurveTo(s * 54, -36 + flap * 0.4, s * 96, -16 + flap * 0.5);
      X.quadraticCurveTo(s * 64, 4 + flap * 0.2, s * 10, 12);
      X.closePath();
      X.fill();
      X.strokeStyle = 'rgba(84,36,12,0.55)';
      X.lineWidth = 1.1;
      X.stroke();
      X.restore();
    }

    // 4. Sculpted avian chest, arched S-neck & layered breast-feather chevrons
    const bg = X.createLinearGradient(0, -52, 0, 26);
    bg.addColorStop(0, '#fff7d6');
    bg.addColorStop(0.45, '#f6c453');
    bg.addColorStop(1, '#9b5916');
    X.fillStyle = bg;
    X.beginPath();
    X.moveTo(0, -48);
    X.bezierCurveTo(10, -34, 17, -14, 15, 6);
    X.bezierCurveTo(12, 20, 4, 28, 0, 32);
    X.bezierCurveTo(-4, 28, -12, 20, -15, 6);
    X.bezierCurveTo(-17, -14, -10, -34, 0, -48);
    X.closePath();
    X.fill();
    X.strokeStyle = 'rgba(72,28,10,0.6)';
    X.lineWidth = 1.2;
    X.stroke();

    // Chest chevron plumage texture
    X.strokeStyle = 'rgba(255,248,215,0.58)';
    X.lineWidth = 1.15;
    for (let r = 0; r < 4; r++) {
      const py = -14 + r * 9;
      const pw = 10 - r * 1.3;
      X.beginPath();
      X.moveTo(-pw, py);
      X.quadraticCurveTo(0, py + 6, pw, py);
      X.stroke();
    }

    // 5. Noble Persian eagle-phoenix head with curved hooked beak & sweeping 3-plume crown crest
    X.save();
    X.translate(0, -48);

    // Sweeping triple crown crest plumes arching gracefully up and back
    for (let c = 0; c < 3; c++) {
      const sway = Math.sin(tick * 0.06 + c * 0.9) * 2.5;
      X.strokeStyle = c === 1 ? '#7fe8ff' : '#ffe38c';
      X.lineWidth = 2.4 - c * 0.35;
      X.lineCap = 'round';
      X.beginPath();
      X.moveTo(-2, -10);
      X.quadraticCurveTo(-14 - c * 4, -26 - c * 4, -26 - c * 6 + sway, -18 - c * 7);
      X.stroke();

      // Jewel pearl-drop at crest tip
      X.fillStyle = c === 1 ? '#9ef4ff' : '#fff3b8';
      X.beginPath();
      X.moveTo(-26 - c * 6 + sway, -21 - c * 7);
      X.quadraticCurveTo(-22 - c * 6 + sway, -18 - c * 7, -26 - c * 6 + sway, -14 - c * 7);
      X.quadraticCurveTo(-30 - c * 6 + sway, -18 - c * 7, -26 - c * 6 + sway, -21 - c * 7);
      X.fill();
    }

    // Sculpted head crest silhouette facing right
    X.fillStyle = '#ffe79e';
    X.beginPath();
    X.moveTo(-8, 2);
    X.quadraticCurveTo(-11, -13, 2, -16);
    X.quadraticCurveTo(13, -15, 13, -6);
    X.quadraticCurveTo(8, 2, 0, 5);
    X.closePath();
    X.fill();

    // Fierce hooked golden-amber beak
    X.fillStyle = '#ff9a2e';
    X.beginPath();
    X.moveTo(11, -11);
    X.quadraticCurveTo(25, -10, 26, -1);
    X.quadraticCurveTo(19, -5, 11, -4);
    X.closePath();
    X.fill();
    X.strokeStyle = '#6c3408';
    X.lineWidth = 1;
    X.stroke();

    // Luminous turquoise eye
    X.fillStyle = '#5ae8ff';
    X.beginPath();
    X.moveTo(3, -10);
    X.quadraticCurveTo(7, -12, 10, -9.5);
    X.quadraticCurveTo(7, -7.5, 3, -10);
    X.fill();
    X.restore();

    X.restore();
  }

  private mist(a: number, tm: ReturnType<GameRenderer['getTheme']>, cam: number, tick: number, Q: GameSettings): void {
    if (!Q.fog) return;
    const X = this.X;
    // Ground-hugging rolling mist & dust banks
    for (let i = 0; i < 10; i++) {
      const x = (((i * 250 - cam * 0.85 + tick * 0.42 * (1 + (i % 3))) % 1760) + 1760) % 1760 - 380;
      const y = GY - 6 - (i % 3) * 8 + Math.sin(tick * 0.02 + i) * 3;
      X.save();
      X.translate(x, y);
      X.scale(1.15, 0.17);
      const g = X.createRadialGradient(0, 0, 0, 0, 0, 175);
      g.addColorStop(0, `rgba(${tm.mist},${a})`);
      g.addColorStop(1, `rgba(${tm.mist},0)`);
      X.fillStyle = g;
      X.beginPath();
      X.arc(0, 0, 175, 0, 7);
      X.fill();
      X.restore();
    }
    // Elevated drifting atmospheric haze wisps across vertical platform tiers
    for (let i = 0; i < 7; i++) {
      const x = (((i * 310 - cam * 0.62 + tick * (0.55 + (i % 2) * 0.25)) % 1860) + 1860) % 1860 - 420;
      const y = GY - 125 - (i % 3) * 95 + Math.sin(tick * 0.018 + i * 1.7) * 14;
      X.save();
      X.translate(x, y);
      X.scale(1.35, 0.22);
      const g = X.createRadialGradient(0, 0, 0, 0, 0, 165);
      g.addColorStop(0, `rgba(${tm.mist},${a * 0.52})`);
      g.addColorStop(1, `rgba(${tm.mist},0)`);
      X.fillStyle = g;
      X.beginPath();
      X.arc(0, 0, 165, 0, 7);
      X.fill();
      X.restore();
    }
  }

  private getBiomeFlamePalette(th: number): {
    outer: string;
    mid: string;
    core: string;
    aura: string | null;
    glow: string;
    lt: [number, number, number];
    sparkAlt: string;
  } {
    switch (th) {
      case 1:
        return {
          outer: 'rgba(255,122,42,0.9)',
          mid: 'rgba(255,214,108,0.96)',
          core: 'rgba(232,251,255,0.94)',
          aura: 'rgba(110,208,255,0.34)',
          glow: 'rgba(128,214,255,0.17)',
          lt: [175, 224, 255],
          sparkAlt: 'rgba(165,238,255,0.85)',
        };
      case 2:
        return {
          outer: 'rgba(255,108,28,0.9)',
          mid: 'rgba(255,204,76,0.95)',
          core: 'rgba(255,248,200,0.9)',
          aura: 'rgba(130,224,112,0.22)',
          glow: 'rgba(255,175,68,0.15)',
          lt: [255, 198, 92],
          sparkAlt: 'rgba(170,255,130,0.82)',
        };
      case 3:
        return {
          outer: 'rgba(235,54,18,0.94)',
          mid: 'rgba(255,164,42,0.96)',
          core: 'rgba(255,242,166,0.92)',
          aura: 'rgba(255,112,38,0.28)',
          glow: 'rgba(255,120,38,0.17)',
          lt: [255, 148, 56],
          sparkAlt: 'rgba(255,196,86,0.85)',
        };
      case 4:
        return {
          outer: 'rgba(218,36,14,0.95)',
          mid: 'rgba(255,118,28,0.96)',
          core: 'rgba(255,232,126,0.94)',
          aura: 'rgba(255,64,20,0.32)',
          glow: 'rgba(255,90,28,0.19)',
          lt: [255, 118, 42],
          sparkAlt: 'rgba(255,142,48,0.88)',
        };
      case 5:
        return {
          outer: 'rgba(255,116,28,0.92)',
          mid: 'rgba(255,208,74,0.96)',
          core: 'rgba(255,248,206,0.94)',
          aura: 'rgba(48,224,208,0.32)',
          glow: 'rgba(90,228,208,0.15)',
          lt: [195, 240, 212],
          sparkAlt: 'rgba(120,248,232,0.85)',
        };
      case 6:
        return {
          outer: 'rgba(242,126,38,0.92)',
          mid: 'rgba(255,216,104,0.96)',
          core: 'rgba(255,250,222,0.95)',
          aura: 'rgba(176,98,255,0.36)',
          glow: 'rgba(196,136,255,0.17)',
          lt: [228, 178, 255],
          sparkAlt: 'rgba(214,162,255,0.88)',
        };
      default:
        return {
          outer: 'rgba(255,95,22,0.92)',
          mid: 'rgba(255,178,44,0.96)',
          core: 'rgba(255,244,180,0.92)',
          aura: null,
          glow: 'rgba(255,148,48,0.15)',
          lt: [255, 168, 66],
          sparkAlt: 'rgba(255,212,96,0.8)',
        };
    }
  }

  private flame(x: number, y: number, s: number, sd: number, tick: number, th = 0): void {
    const X = this.X;
    const pal = this.getBiomeFlamePalette(th);
    const w = Math.sin(tick * 0.3 + sd) * 3.1 * s;
    const w2 = Math.cos(tick * 0.24 + sd * 1.7) * 2.2 * s;
    const h = (1 + Math.sin(tick * 0.21 + sd * 2) * 0.13) * s;
    X.save();
    if (pal.aura) {
      X.fillStyle = pal.aura;
      X.beginPath();
      X.moveTo(x - 11.5 * s, y);
      X.quadraticCurveTo(x - 15 * s + w * 0.9, y - 24 * h, x + w * 1.4, y - 48 * h);
      X.quadraticCurveTo(x + 15 * s + w * 0.9, y - 24 * h, x + 11.5 * s, y);
      X.fill();
    }

    // Main outer flame tongue + curling side licks
    X.fillStyle = pal.outer;
    X.beginPath();
    X.moveTo(x - 9.5 * s, y);
    X.quadraticCurveTo(x - 13.5 * s + w, y - 22 * h, x + w * 1.45, y - 45 * h);
    X.quadraticCurveTo(x + 13.5 * s + w, y - 22 * h, x + 9.5 * s, y);
    X.fill();

    X.beginPath();
    X.moveTo(x - 8 * s, y - 2 * s);
    X.quadraticCurveTo(x - 12 * s + w2, y - 16 * h, x - 5 * s + w2, y - 27 * h);
    X.quadraticCurveTo(x - 3 * s, y - 12 * h, x - 2 * s, y);
    X.moveTo(x + 8 * s, y - 2 * s);
    X.quadraticCurveTo(x + 12 * s - w2, y - 15 * h, x + 5.2 * s - w2, y - 25 * h);
    X.quadraticCurveTo(x + 3 * s, y - 11 * h, x + 2 * s, y);
    X.fill();

    X.fillStyle = pal.mid;
    X.beginPath();
    X.moveTo(x - 6.2 * s, y);
    X.quadraticCurveTo(x - 8.4 * s + w, y - 17 * h, x + w, y - 33 * h);
    X.quadraticCurveTo(x + 8.4 * s + w, y - 17 * h, x + 6.2 * s, y);
    X.fill();

    X.globalCompositeOperation = 'screen';
    X.fillStyle = pal.core;
    X.beginPath();
    X.moveTo(x - 3.2 * s, y);
    X.quadraticCurveTo(x - 4.4 * s + w * 0.5, y - 11 * h, x + w * 0.5, y - 21 * h);
    X.quadraticCurveTo(x + 4.4 * s + w * 0.5, y - 11 * h, x + 3.2 * s, y);
    X.fill();

    for (let k = 0; k < 4; k++) {
      const t = (tick * 0.92 + k * 17 + sd * 13) % 52;
      const alpha = (1 - t / 52) * 0.78;
      X.fillStyle = k % 2 === 1 ? pal.sparkAlt : `rgba(255,${172 + k * 18},68,${alpha.toFixed(2)})`;
      X.globalAlpha = k % 2 === 1 ? alpha : 1;
      X.beginPath();
      X.arc(x + Math.sin(tick * 0.07 + k * 2 + sd) * 9.5 * s, y - 25 * s - t * s, 1.55, 0, Math.PI * 2);
      X.fill();
    }
    X.restore();
    this.glow(x, y - 17 * s, 28 * s, pal.glow);
  }

  private drawBiomeTorch(x: number, y: number, th: number, flk: number, seed: number, tick: number, radius: number): void {
    const X = this.X;
    const pal = this.getBiomeFlamePalette(th);
    X.save();
    let flameY = y - 5;

    if (th === 1) {
      // Alborz: Snow-capped wrought-iron wind-shielded lantern cage & icicle tail
      X.fillStyle = '#384c66';
      X.fillRect(x - 4, y - 2, 8, 25);
      X.fillStyle = '#d9f2ff';
      X.fillRect(x - 7, y + 18, 14, 4);
      X.fillStyle = '#627d9e';
      X.fillRect(x - 10, y - 5, 20, 4);
      X.strokeStyle = '#9ec4e6';
      X.lineWidth = 1.6;
      X.strokeRect(x - 8, y - 21, 16, 16);
      X.beginPath();
      X.moveTo(x - 10, y - 21);
      X.lineTo(x, y - 28);
      X.lineTo(x + 10, y - 21);
      X.closePath();
      X.fillStyle = '#476182';
      X.fill();
      X.stroke();
      X.fillStyle = 'rgba(220,246,255,0.8)';
      X.fillRect(x - 9, y - 22, 18, 2.5);
      flameY = y - 7;
    } else if (th === 2) {
      // Hyrcanian Forest: Gnarled cedar bracket with moss & suspended copper kettle
      X.fillStyle = '#4f2f18';
      X.fillRect(x - 4, y - 2, 8, 24);
      X.fillStyle = '#3a2210';
      X.fillRect(x - 9, y + 4, 18, 4);
      X.fillStyle = '#6ea858';
      X.beginPath();
      X.arc(x - 6, y + 10, 4, 0, Math.PI * 2);
      X.arc(x + 6, y + 12, 3.5, 0, Math.PI * 2);
      X.fill();
      X.fillStyle = '#9e6232';
      X.beginPath();
      X.arc(x, y - 4, 8, 0, Math.PI);
      X.fill();
      X.fillStyle = '#d49a4c';
      X.fillRect(x - 9, y - 6, 18, 3);
      flameY = y - 6;
    } else if (th === 3) {
      // Lut Desert: Stepped terracotta bracket & hammered brass sun-disc sconce
      X.fillStyle = '#8b4e2b';
      X.fillRect(x - 5, y, 10, 22);
      X.fillStyle = '#c88246';
      X.fillRect(x - 8, y + 10, 16, 4);
      X.fillStyle = '#d99e3b';
      X.beginPath();
      X.arc(x, y + 3, 7, 0, Math.PI * 2);
      X.fill();
      X.fillStyle = '#e6b85c';
      X.beginPath();
      X.moveTo(x - 11, y - 4);
      X.lineTo(x + 11, y - 4);
      X.lineTo(x + 7, y + 1);
      X.lineTo(x - 7, y + 1);
      X.closePath();
      X.fill();
      flameY = y - 4;
    } else if (th === 4) {
      // Damavand: Obsidian iron fang sconce with glowing magma fissure
      X.fillStyle = '#251a1d';
      X.beginPath();
      X.moveTo(x - 6, y);
      X.lineTo(x + 6, y);
      X.lineTo(x + 3, y + 25);
      X.lineTo(x - 3, y + 25);
      X.closePath();
      X.fill();
      X.strokeStyle = '#ff6a24';
      X.lineWidth = 1.6;
      X.beginPath();
      X.moveTo(x - 1, y + 4);
      X.lineTo(x + 1.5, y + 13);
      X.lineTo(x - 1, y + 20);
      X.stroke();
      X.fillStyle = '#472a26';
      X.beginPath();
      X.moveTo(x - 11, y - 5);
      X.lineTo(x - 6, y + 1);
      X.lineTo(x + 6, y + 1);
      X.lineTo(x + 11, y - 5);
      X.closePath();
      X.fill();
      flameY = y - 4;
    } else if (th === 5) {
      // Pasargadae / Alamut: Stepped white limestone & turquoise glazed sconce
      X.fillStyle = '#ccb999';
      X.fillRect(x - 5, y, 10, 22);
      X.fillStyle = '#2fa8a4';
      X.fillRect(x - 7, y + 4, 14, 4);
      X.fillStyle = '#e5d4b3';
      X.fillRect(x - 10, y - 4, 20, 4);
      X.fillStyle = '#d9a441';
      X.fillRect(x - 8, y - 6, 16, 2.5);
      flameY = y - 6;
    } else if (th === 6) {
      // Ecbatana: Seven-ring gilded & lapis royal scepter sconce
      X.fillStyle = '#3b245e';
      X.fillRect(x - 4, y, 8, 24);
      X.fillStyle = '#f0c44e';
      X.fillRect(x - 7, y + 6, 14, 3);
      X.fillStyle = '#2d5ec4';
      X.fillRect(x - 6, y + 12, 12, 3);
      X.fillStyle = '#f0c44e';
      X.beginPath();
      X.moveTo(x - 11, y - 6);
      X.lineTo(x + 11, y - 6);
      X.lineTo(x + 6, y + 1);
      X.lineTo(x - 6, y + 1);
      X.closePath();
      X.fill();
      flameY = y - 6;
    } else {
      // Persepolis (th === 0): Fluted bronze & lapis imperial sconce with lotus cup
      X.fillStyle = '#352642';
      X.fillRect(x - 4.5, y, 9, 22);
      X.fillStyle = '#254a96';
      X.fillRect(x - 6, y + 5, 12, 4);
      X.fillStyle = '#d6a244';
      X.beginPath();
      X.moveTo(x - 10, y - 5);
      X.lineTo(x + 10, y - 5);
      X.lineTo(x + 6, y + 1);
      X.lineTo(x - 6, y + 1);
      X.closePath();
      X.fill();
      X.fillStyle = '#ffe28a';
      X.fillRect(x - 11, y - 6, 22, 2);
      flameY = y - 6;
    }
    X.restore();

    this.flame(x, flameY, 0.98 * flk, seed, tick, th);
    this.glow(x, flameY - 12, 50 * flk, pal.glow);
    this.Lt.push([x, flameY - 10, radius * flk, pal.lt[0], pal.lt[1], pal.lt[2], 0.84]);
  }

  private drawBiomeBrazier(
    x: number,
    baseY: number,
    th: number,
    kind: 'save' | 'exit' | 'altar',
    lit: boolean,
    tick: number,
    seed: number
  ): void {
    const X = this.X;
    const pal = this.getBiomeFlamePalette(th);
    const sc = kind === 'exit' ? 1.55 : kind === 'save' ? 1.0 : 0.72;
    let flameY = baseY - Math.round(38 * sc);

    X.save();
    if (kind === 'altar') {
      // Compact pedestal fire bowl seated directly on a terrace / altar slab
      const bw = 34;
      if (th === 5) {
        X.fillStyle = '#d6c3a3';
        X.fillRect(x - 15, baseY - 7, 30, 7);
        X.fillStyle = '#2fa8a4';
        X.fillRect(x - 17, baseY - 10, 34, 3);
        X.fillStyle = '#d9a441';
        X.fillRect(x - 12, baseY - 13, 24, 3);
        flameY = baseY - 13;
      } else if (th === 6) {
        X.fillStyle = '#47286e';
        X.beginPath();
        X.moveTo(x - 16, baseY - 9);
        X.lineTo(x + 16, baseY - 9);
        X.lineTo(x + 10, baseY);
        X.lineTo(x - 10, baseY);
        X.closePath();
        X.fill();
        X.fillStyle = '#f2c44e';
        X.fillRect(x - 18, baseY - 12, 36, 3.5);
        flameY = baseY - 12;
      } else {
        X.fillStyle = '#7e5222';
        X.beginPath();
        X.moveTo(x - bw * 0.48, baseY - 9);
        X.lineTo(x + bw * 0.48, baseY - 9);
        X.lineTo(x + bw * 0.32, baseY);
        X.lineTo(x - bw * 0.32, baseY);
        X.closePath();
        X.fill();
        X.fillStyle = '#f2c14e';
        X.fillRect(x - bw * 0.54, baseY - 12, bw * 1.08, 3);
        flameY = baseY - 12;
      }
      X.restore();
      if (lit) {
        this.flame(x, flameY, 0.88, seed, tick, th);
        this.Lt.push([x, flameY - 18, 120, pal.lt[0], pal.lt[1], pal.lt[2], 0.46]);
      }
      return;
    }

    // Monumental Savepoint (kind === 'save') or Sacred Exit Atashkadeh (kind === 'exit')
    const baseW = Math.round(44 * sc);
    const stemH = Math.round(24 * sc);
    const bowlW = Math.round(32 * sc);

    if (th === 1) {
      // Alborz: Carved frost-slate pedestal + riveted iron beacon cage
      X.fillStyle = '#48607d';
      X.fillRect(x - baseW * 0.46, baseY - 12 * sc, baseW * 0.92, 12 * sc);
      X.fillStyle = '#6d8bad';
      X.fillRect(x - baseW * 0.54, baseY - 19 * sc, baseW * 1.08, 7 * sc);
      X.fillStyle = '#33465e';
      X.fillRect(x - bowlW * 0.4, baseY - 35 * sc, bowlW * 0.8, 16 * sc);
      X.fillStyle = '#d6f2ff';
      X.fillRect(x - baseW * 0.5, baseY - 20 * sc, 9 * sc, 2.5 * sc);
      X.fillRect(x + baseW * 0.5 - 9 * sc, baseY - 20 * sc, 9 * sc, 2.5 * sc);
      X.fillStyle = '#9cc6ea';
      X.fillRect(x - bowlW * 0.52, baseY - 38 * sc, bowlW * 1.04, 4 * sc);
      flameY = baseY - Math.round(38 * sc);
    } else if (th === 2) {
      // Hyrcanian Forest: Mossy carved forest stone & bronze-hooped cauldron
      X.fillStyle = '#4a3d2e';
      X.fillRect(x - baseW * 0.44, baseY - 16 * sc, baseW * 0.88, 16 * sc);
      X.fillStyle = '#5a8f49';
      X.beginPath();
      X.arc(x - baseW * 0.34, baseY - 14 * sc, 6 * sc, 0, Math.PI * 2);
      X.arc(x + baseW * 0.3, baseY - 12 * sc, 5 * sc, 0, Math.PI * 2);
      X.fill();
      X.fillStyle = '#7d4d25';
      X.beginPath();
      X.arc(x, baseY - 30 * sc, bowlW * 0.46, 0, Math.PI);
      X.fill();
      X.fillRect(x - bowlW * 0.46, baseY - 34 * sc, bowlW * 0.92, 5 * sc);
      X.fillStyle = '#d49a4a';
      X.fillRect(x - bowlW * 0.54, baseY - 37 * sc, bowlW * 1.08, 3.5 * sc);
      flameY = baseY - Math.round(37 * sc);
    } else if (th === 3) {
      // Lut Desert: Stepped sun-baked adobe Atashdan with crenellated horns & brass dish
      X.fillStyle = '#9e6234';
      X.fillRect(x - baseW * 0.5, baseY - 12 * sc, baseW, 12 * sc);
      X.fillStyle = '#c48349';
      X.fillRect(x - baseW * 0.4, baseY - 26 * sc, baseW * 0.8, 14 * sc);
      X.fillStyle = '#b57138';
      X.fillRect(x - baseW * 0.52, baseY - 32 * sc, 8 * sc, 9 * sc);
      X.fillRect(x + baseW * 0.52 - 8 * sc, baseY - 32 * sc, 8 * sc, 9 * sc);
      X.fillStyle = '#e0a943';
      X.fillRect(x - bowlW * 0.5, baseY - 34 * sc, bowlW, 5 * sc);
      flameY = baseY - Math.round(34 * sc);
    } else if (th === 4) {
      // Damavand: Jagged obsidian basalt altar with magma seams & iron cauldron
      X.fillStyle = '#291a1d';
      X.beginPath();
      X.moveTo(x - baseW * 0.52, baseY);
      X.lineTo(x - baseW * 0.36, baseY - 26 * sc);
      X.lineTo(x + baseW * 0.36, baseY - 26 * sc);
      X.lineTo(x + baseW * 0.52, baseY);
      X.closePath();
      X.fill();
      X.strokeStyle = 'rgba(255,96,28,0.75)';
      X.lineWidth = 1.8;
      X.beginPath();
      X.moveTo(x - 4 * sc, baseY - 4 * sc);
      X.lineTo(x + 2 * sc, baseY - 14 * sc);
      X.lineTo(x - 3 * sc, baseY - 23 * sc);
      X.stroke();
      X.fillStyle = '#4f2c26';
      X.fillRect(x - bowlW * 0.52, baseY - 37 * sc, bowlW * 1.04, 11 * sc);
      X.fillStyle = '#d96c2b';
      X.fillRect(x - bowlW * 0.58, baseY - 40 * sc, bowlW * 1.16, 3.5 * sc);
      flameY = baseY - Math.round(40 * sc);
    } else if (th === 5) {
      // Pasargadae / Alamut: Classic 3-stepped Achaemenid Limestone Atashgah + Turquoise Collar
      X.fillStyle = '#c8b391';
      X.fillRect(x - baseW * 0.54, baseY - 10 * sc, baseW * 1.08, 10 * sc);
      X.fillStyle = '#e6d4b5';
      X.fillRect(x - baseW * 0.4, baseY - 22 * sc, baseW * 0.8, 12 * sc);
      X.fillStyle = '#2fa8a4';
      X.fillRect(x - baseW * 0.34, baseY - 27 * sc, baseW * 0.68, 5 * sc);
      X.fillStyle = '#f0dfc0';
      X.fillRect(x - bowlW * 0.58, baseY - 38 * sc, bowlW * 1.16, 11 * sc);
      X.fillStyle = '#e8b948';
      X.fillRect(x - bowlW * 0.64, baseY - 41 * sc, bowlW * 1.28, 3.5 * sc);
      flameY = baseY - Math.round(41 * sc);
    } else if (th === 6) {
      // Ecbatana: Seven-Ring Royal Gilded & Lapis Median Fire Stand
      X.fillStyle = '#3c235c';
      X.fillRect(x - baseW * 0.52, baseY - 12 * sc, baseW * 1.04, 12 * sc);
      X.fillStyle = '#2a56b8';
      X.fillRect(x - baseW * 0.42, baseY - 20 * sc, baseW * 0.84, 8 * sc);
      X.fillStyle = '#e8b843';
      X.fillRect(x - baseW * 0.46, baseY - 24 * sc, baseW * 0.92, 4 * sc);
      X.fillStyle = '#533080';
      X.fillRect(x - bowlW * 0.44, baseY - 38 * sc, bowlW * 0.88, 14 * sc);
      X.fillStyle = '#ffd562';
      X.fillRect(x - bowlW * 0.6, baseY - 42 * sc, bowlW * 1.2, 4.5 * sc);
      flameY = baseY - Math.round(42 * sc);
    } else {
      // Persepolis (th === 0): Imperial Limestone & Lapis Plinth with Winged Bronze Bowl
      X.fillStyle = '#b89462';
      X.fillRect(x - baseW * 0.5, baseY - 14 * sc, baseW, 14 * sc);
      X.fillStyle = '#244792';
      X.fillRect(x - baseW * 0.42, baseY - 20 * sc, baseW * 0.84, 6 * sc);
      X.fillStyle = '#dfbe86';
      X.fillRect(x - baseW * 0.54, baseY - 25 * sc, baseW * 1.08, 5 * sc);
      X.fillStyle = '#7c5324';
      X.fillRect(x - bowlW * 0.46, baseY - (stemH + 15 * sc), bowlW * 0.92, 14 * sc);
      X.fillStyle = '#f2c14e';
      X.fillRect(x - bowlW * 0.6, baseY - (stemH + 18 * sc), bowlW * 1.2, 4 * sc);
      flameY = baseY - Math.round(stemH + 18 * sc);
    }

    // Glowing coal bed inside dish
    X.fillStyle = lit ? '#ffae42' : '#4a3040';
    X.fillRect(x - bowlW * 0.36, flameY - 2, bowlW * 0.72, 3);
    X.restore();

    if (lit) {
      const fScale = kind === 'exit' ? 2.15 : 1.18;
      this.flame(x, flameY, fScale, seed, tick, th);
      if (kind === 'exit') {
        this.glow(x, flameY - 38, 95, pal.glow);
        this.Lt.push([x, flameY - 40, 225, pal.lt[0], pal.lt[1], pal.lt[2], 0.78]);
      } else {
        this.Lt.push([x, flameY - 24, 175, pal.lt[0], pal.lt[1], pal.lt[2], 0.65]);
      }
    } else if (kind === 'save') {
      // Dormant pulsing ember cue inviting hero to kindle the fire altar
      X.save();
      X.fillStyle = '#ff7e3a';
      X.beginPath();
      X.arc(x, flameY - 3, 3.4 + Math.sin(tick * 0.14) * 0.9, 0, Math.PI * 2);
      X.fill();
      X.restore();
    } else {
      // Locked exit seal crystal
      X.save();
      X.fillStyle = '#6b5a8a';
      X.fillRect(x - 10, flameY - 10, 20, 10);
      X.restore();
    }
  }

  private computeGroundSpans(
    S: number[][]
  ): Array<{ x0: number; x1: number; leftTopY: number; rightTopY: number; bottomY: number }> {
    const parts: Array<{ x0: number; x1: number; y: number; bot: number }> = [];
    for (const q of S) {
      if (q.length !== 4) continue;
      const pw = q[2];
      const ph = q[3];
      const py = q[1];
      if (ph < 36 || (ph > 180 && pw <= 64) || py + ph < 340) continue;
      parts.push({ x0: q[0], x1: q[0] + pw, y: py, bot: py + ph });
    }
    if (parts.length === 0) return [];
    parts.sort((a, b) => a.x0 - b.x0);
    const merged: Array<{ x0: number; x1: number; leftTopY: number; rightTopY: number; bottomY: number }> = [
      {
        x0: parts[0].x0,
        x1: parts[0].x1,
        leftTopY: parts[0].y,
        rightTopY: parts[0].y,
        bottomY: parts[0].bot,
      },
    ];
    for (let i = 1; i < parts.length; i++) {
      const prev = merged[merged.length - 1];
      const cur = parts[i];
      if (cur.x0 <= prev.x1 + 4) {
        if (cur.x0 <= prev.x0 + 2 && cur.y < prev.leftTopY) prev.leftTopY = cur.y;
        if (cur.x1 >= prev.x1) {
          prev.x1 = cur.x1;
          prev.rightTopY = cur.y;
        }
        if (cur.bot > prev.bottomY) prev.bottomY = cur.bot;
      } else {
        merged.push({
          x0: cur.x0,
          x1: cur.x1,
          leftTopY: cur.y,
          rightTopY: cur.y,
          bottomY: cur.bot,
        });
      }
    }
    return merged;
  }

  private drawChasmsAndGroundFoundations(
    lv: number,
    spans: Array<{ x0: number; x1: number; leftTopY: number; rightTopY: number; bottomY: number }>,
    cam: number,
    tick: number
  ): Array<{ x0: number; x1: number; lipL: number; lipR: number }> {
    const X = this.X;
    const th = LEVELS[lv]?.th ?? 0;

    const palMap: ReadonlyArray<{
      bedrockTop: string;
      bedrockBot: string;
      pierCol: string;
      rimHex: string;
      abyssGlowRgb: string;
      cliffFace: string;
      cliffDark: string;
    }> = [
      { bedrockTop: '#241224', bedrockBot: '#09040f', pierCol: 'rgba(242,193,78,0.14)', rimHex: '#f3c173', abyssGlowRgb: '185,95,72', cliffFace: '#311a2c', cliffDark: '#120715' },
      { bedrockTop: '#13203b', bedrockBot: '#050915', pierCol: 'rgba(149,226,255,0.16)', rimHex: '#bfefff', abyssGlowRgb: '90,185,245', cliffFace: '#1a2d4f', cliffDark: '#091124' },
      { bedrockTop: '#112219', bedrockBot: '#040a07', pierCol: 'rgba(141,198,107,0.14)', rimHex: '#a5db85', abyssGlowRgb: '78,175,112', cliffFace: '#193224', cliffDark: '#07140d' },
      { bedrockTop: '#2d170c', bedrockBot: '#0c0502', pierCol: 'rgba(244,185,96,0.15)', rimHex: '#ffd188', abyssGlowRgb: '235,145,65', cliffFace: '#442312', cliffDark: '#180a04' },
      { bedrockTop: '#1c0b0e', bedrockBot: '#060203', pierCol: 'rgba(255,115,48,0.2)', rimHex: '#ff9652', abyssGlowRgb: '255,88,28', cliffFace: '#2b1014', cliffDark: '#0d0305' },
      { bedrockTop: '#281f30', bedrockBot: '#0b0811', pierCol: 'rgba(255,224,148,0.14)', rimHex: '#ffe29c', abyssGlowRgb: '185,155,115', cliffFace: '#392c42', cliffDark: '#140e1a' },
      { bedrockTop: '#1a0d2d', bedrockBot: '#05020c', pierCol: 'rgba(205,145,255,0.16)', rimHex: '#d7a8ff', abyssGlowRgb: '165,90,255', cliffFace: '#271442', cliffDark: '#0c0519' },
    ];
    const pal = palMap[th] || palMap[0];

    const solidBands: Array<{ x0: number; x1: number; topY: number }> = [];
    if (spans.length === 0) {
      solidBands.push({ x0: cam - 520 - this.cullPadX, x1: cam + W + 520 + this.cullPadX, topY: GY + 55 });
    } else {
      solidBands.push({
        x0: Math.min(cam - 560 - this.cullPadX, spans[0].x0 - 560),
        x1: spans[0].x0,
        topY: spans[0].leftTopY + 55,
      });
      for (const sp of spans) {
        solidBands.push({ x0: sp.x0, x1: sp.x1, topY: Math.max(sp.leftTopY + 42, sp.bottomY - 10) });
      }
      const last = spans[spans.length - 1];
      solidBands.push({
        x0: last.x1,
        x1: Math.max(cam + W + 560 + this.cullPadX, last.x1 + 560),
        topY: last.rightTopY + 55,
      });
    }

    // 1. Subterranean stone foundation cutaway strictly under walkable landmasses
    const abyssBotY = Math.max(H, this.viewH) + 460;
    for (const band of solidBands) {
      const sx = band.x0 - cam;
      const ex = band.x1 - cam;
      if (ex < -480 - this.cullPadX || sx > W + 480 + this.cullPadX) continue;
      const bw = ex - sx;
      const fg = X.createLinearGradient(0, band.topY - 24, 0, abyssBotY);
      fg.addColorStop(0, pal.bedrockTop);
      fg.addColorStop(0.45, pal.cliffDark);
      fg.addColorStop(1, pal.bedrockBot);
      X.fillStyle = fg;
      X.fillRect(sx, band.topY - 24, bw, abyssBotY - (band.topY - 24));

      // Subtle subterranean masonry courses & vaulted cellar piers
      X.save();
      X.beginPath();
      X.rect(sx, band.topY - 20, bw, abyssBotY - band.topY + 20);
      X.clip();
      X.strokeStyle = pal.pierCol;
      X.lineWidth = 1.4;
      const startGrid = Math.floor(Math.max(band.x0, cam - 360 - this.cullPadX) / 140) * 140;
      const endGrid = Math.min(band.x1, cam + W + 360 + this.cullPadX);
      for (let wx = startGrid; wx <= endGrid; wx += 140) {
        const px = wx - cam;
        X.beginPath();
        X.moveTo(px, band.topY - 12);
        X.lineTo(px, band.topY + 220);
        X.stroke();
        X.beginPath();
        X.arc(px + 70, band.topY + 62, 46, Math.PI, 0);
        X.stroke();
      }
      X.restore();
    }

    // 2. Unmistakable Prince of Persia: The Lost Crown vertical chasms / pits
    const chasms: Array<{ x0: number; x1: number; lipL: number; lipR: number }> = [];
    for (let i = 0; i < spans.length - 1; i++) {
      const left = spans[i];
      const right = spans[i + 1];
      const gapW = right.x0 - left.x1;
      if (gapW < 40) continue;
      chasms.push({ x0: left.x1, x1: right.x0, lipL: left.rightTopY, lipR: right.leftTopY });

      const sx = left.x1 - cam;
      const ex = right.x0 - cam;
      if (ex < -420 || sx > W + 420) continue;

      const mouthTopY = Math.min(left.rightTopY, right.leftTopY);
      const mouthBotY = Math.max(left.rightTopY, right.leftTopY);

      // Sloped chasm mouth abyss gradient — never blocks sky above the lower lip
      const ag = X.createLinearGradient(0, mouthTopY, 0, mouthBotY + 230);
      ag.addColorStop(0, 'rgba(8,4,18,0.16)');
      ag.addColorStop(0.28, 'rgba(5,2,14,0.74)');
      ag.addColorStop(0.6, 'rgba(2,1,8,0.95)');
      ag.addColorStop(1, '#020106');
      X.fillStyle = ag;
      X.beginPath();
      X.moveTo(sx, left.rightTopY + 1);
      X.lineTo(ex, right.leftTopY + 1);
      X.lineTo(ex, abyssBotY);
      X.lineTo(sx, abyssBotY);
      X.closePath();
      X.fill();

      // 2.5D receding left chasm cliff face
      const wallW = Math.min(34, gapW * 0.16);
      const lg = X.createLinearGradient(sx, 0, sx + wallW, 0);
      lg.addColorStop(0, pal.cliffFace);
      lg.addColorStop(0.65, pal.cliffDark);
      lg.addColorStop(1, 'rgba(2,1,6,0)');
      X.fillStyle = lg;
      X.beginPath();
      X.moveTo(sx - 2, left.rightTopY);
      X.lineTo(sx + wallW, left.rightTopY + 14);
      X.lineTo(sx + wallW * 0.72, abyssBotY);
      X.lineTo(sx - 2, abyssBotY);
      X.closePath();
      X.fill();

      // 2.5D receding right chasm cliff face
      const rg = X.createLinearGradient(ex, 0, ex - wallW, 0);
      rg.addColorStop(0, pal.cliffFace);
      rg.addColorStop(0.65, pal.cliffDark);
      rg.addColorStop(1, 'rgba(2,1,6,0)');
      X.fillStyle = rg;
      X.beginPath();
      X.moveTo(ex + 2, right.leftTopY);
      X.lineTo(ex - wallW, right.leftTopY + 14);
      X.lineTo(ex - wallW * 0.72, abyssBotY);
      X.lineTo(ex + 2, abyssBotY);
      X.closePath();
      X.fill();

      // Cracked masonry ledges visible immediately below pit lip
      X.fillStyle = pal.cliffDark;
      for (let step = 0; step < 3; step++) {
        const ly = left.rightTopY + 16 + step * 24;
        const ry = right.leftTopY + 20 + step * 24;
        X.fillRect(sx - 2, ly, 16 - step * 3, 8);
        X.fillRect(ex - (14 - step * 3), ry, 16 - step * 3, 8);
      }

      // Gently swaying dangling chain / root silhouette inside chasm mouth
      const sway = Math.sin(tick * 0.032 + i * 1.9) * 4;
      const chainX = sx + 14;
      const chainLen = 44 + (i % 2) * 18;
      X.strokeStyle = 'rgba(26,16,36,0.82)';
      X.lineWidth = 2.2;
      X.beginPath();
      X.moveTo(chainX, left.rightTopY + 6);
      X.quadraticCurveTo(chainX + sway * 0.5, left.rightTopY + chainLen * 0.55, chainX + sway, left.rightTopY + chainLen);
      X.stroke();

      // Rising abyssal updraft glow & mist wisps visible right in the chasm mouth
      const updraftY = Math.max(left.rightTopY, right.leftTopY) + 6;
      const ug = X.createLinearGradient(0, updraftY - 6, 0, updraftY + 95);
      ug.addColorStop(0, `rgba(${pal.abyssGlowRgb},0)`);
      ug.addColorStop(0.55, `rgba(${pal.abyssGlowRgb},0.22)`);
      ug.addColorStop(1, `rgba(${pal.abyssGlowRgb},0.06)`);
      X.fillStyle = ug;
      X.fillRect(sx + 6, updraftY - 6, Math.max(0, gapW - 12), 101);

      for (let w = 0; w < 4; w++) {
        const cycle = ((tick * (0.45 + w * 0.08) + w * 38 + i * 29) % 110) / 110;
        const wx = sx + gapW * (0.2 + w * 0.2) + Math.sin(tick * 0.04 + w * 2.1) * 10;
        const wy = updraftY + 78 - cycle * 88;
        const wa = Math.sin(cycle * Math.PI) * 0.28;
        const wr = 20 + cycle * 16;
        const wg = X.createRadialGradient(wx, wy, 2, wx, wy, wr);
        wg.addColorStop(0, `rgba(${pal.abyssGlowRgb},${wa.toFixed(3)})`);
        wg.addColorStop(1, `rgba(${pal.abyssGlowRgb},0)`);
        X.fillStyle = wg;
        X.beginPath();
        X.arc(wx, wy, wr, 0, Math.PI * 2);
        X.fill();
      }
    }

    return chasms;
  }

  private drawPitLipHighlights(
    lv: number,
    chasms: Array<{ x0: number; x1: number; lipL: number; lipR: number }>,
    cam: number,
    tick: number
  ): void {
    const X = this.X;
    const th = LEVELS[lv]?.th ?? 0;
    const lipHex =
      th === 1 ? '#d8f4ff' : th === 4 ? '#ffae6e' : th === 2 ? '#b8eb96' : th === 6 ? '#e2b8ff' : '#ffe49e';
    const pulse = 0.72 + 0.18 * Math.sin(tick * 0.08);

    X.save();
    for (const ch of chasms) {
      const sx = ch.x0 - cam;
      const ex = ch.x1 - cam;
      if (ex < -120 || sx > W + 120) continue;

      // Left chasm takeoff corner stone bevel & rim highlight
      X.fillStyle = `rgba(255,244,210,${(0.42 * pulse).toFixed(3)})`;
      X.fillRect(sx - 18, ch.lipL, 18, 6);
      X.fillStyle = lipHex;
      X.fillRect(sx - 4, ch.lipL, 4, 24);
      X.fillStyle = 'rgba(10,4,18,0.55)';
      X.fillRect(sx, ch.lipL + 2, 3, 28);

      // Right chasm landing corner stone bevel & rim highlight
      X.fillStyle = `rgba(255,244,210,${(0.42 * pulse).toFixed(3)})`;
      X.fillRect(ex, ch.lipR, 18, 6);
      X.fillStyle = lipHex;
      X.fillRect(ex, ch.lipR, 4, 24);
      X.fillStyle = 'rgba(10,4,18,0.55)';
      X.fillRect(ex - 3, ch.lipR + 2, 3, 28);
    }
    X.restore();
  }

  private drawPersepolisDepthStructures(lv: number, S: number[][], cam: number, tick: number): void {
    const X = this.X;
    const th = LEVELS[lv]?.th ?? 0;

    const stoneDark =
      th === 1
        ? '#263a58'
        : th === 2
          ? '#243a2c'
          : th === 3
            ? '#4a3022'
            : th === 4
              ? '#361b18'
              : th === 6
                ? '#291a42'
                : '#442b23';
    const stoneMid =
      th === 1
        ? '#5b7ca6'
        : th === 2
          ? '#4b6c4c'
          : th === 3
            ? '#8b6340'
            : th === 4
              ? '#643a30'
              : th === 6
                ? '#553a7a'
                : '#85603c';
    const stoneLight =
      th === 1
        ? '#b8d7f5'
        : th === 2
          ? '#8dae78'
          : th === 3
            ? '#c99c68'
            : th === 4
              ? '#9a614f'
              : th === 6
                ? '#8e6ab8'
                : '#c7a069';

    X.save();

    // Helper: draw 3D-shaded fluted Persepolis column in midground behind hero
    const drawDepthColumn = (cx: number, baseY: number, colH: number, colW: number, broken = false, seed = 0) => {
      if (cx < -140 || cx > W + 140 || colH < 42) return;
      X.save();
      X.globalAlpha = 0.72;
      const left = cx - colW * 0.5;
      // Stepped Achaemenid stone plinth
      X.fillStyle = stoneDark;
      X.fillRect(cx - colW * 0.74, baseY - 9, colW * 1.48, 9);
      X.fillStyle = stoneMid;
      X.fillRect(cx - colW * 0.6, baseY - 18, colW * 1.2, 9);

      // Cylindrical 3D fluted shaft
      const cg = X.createLinearGradient(left, 0, left + colW, 0);
      cg.addColorStop(0, stoneDark);
      cg.addColorStop(0.28, stoneLight);
      cg.addColorStop(0.72, stoneMid);
      cg.addColorStop(1, stoneDark);
      X.fillStyle = cg;
      X.beginPath();
      X.moveTo(left, baseY - 18);
      if (broken) {
        const jag = ((seed % 3) - 1) * 8;
        X.lineTo(left, baseY - colH);
        X.lineTo(left + colW * 0.28, baseY - colH - 11 + jag * 0.4);
        X.lineTo(left + colW * 0.56, baseY - colH + 7);
        X.lineTo(left + colW * 0.84, baseY - colH - 7 - jag * 0.3);
        X.lineTo(left + colW, baseY - colH + 5);
      } else {
        X.lineTo(left, baseY - colH + 22);
        X.lineTo(left + colW, baseY - colH + 22);
      }
      X.lineTo(left + colW, baseY - 18);
      X.closePath();
      X.fill();

      // 3D fluting grooves
      X.strokeStyle = 'rgba(14,6,22,0.38)';
      X.lineWidth = 1.4;
      for (let fx = 6; fx < colW - 4; fx += 6) {
        X.beginPath();
        X.moveTo(left + fx, baseY - 20);
        X.lineTo(left + fx, baseY - colH + (broken ? 6 : 24));
        X.stroke();
      }

      if (broken) {
        // Fallen carved column drum beside the broken shaft
        const side = seed % 2 === 0 ? 1 : -1;
        const dx = cx + side * (colW * 1.15);
        const dy = baseY - 11;
        X.save();
        X.translate(dx, dy);
        X.rotate(side * 0.22);
        X.fillStyle = stoneMid;
        X.fillRect(-13, -10, 26, 20);
        X.fillStyle = stoneDark;
        X.fillRect(-13, 4, 26, 6);
        X.fillStyle = stoneLight;
        X.beginPath();
        X.ellipse(side * 13, 0, 5, 10, 0, 0, Math.PI * 2);
        X.fill();
        X.restore();
      } else {
        // Twin-bull Persepolis capital + lapis collar
        const capY = baseY - colH + 22;
        X.fillStyle = th === 1 ? '#29578c' : '#26448a';
        X.fillRect(cx - colW * 0.54, capY - 6, colW * 1.08, 6);
        X.fillStyle = stoneLight;
        X.fillRect(cx - colW * 0.72, capY - 17, colW * 1.44, 11);
        for (const dir of [-1, 1]) {
          X.fillStyle = stoneMid;
          X.beginPath();
          X.ellipse(cx + dir * colW * 0.58, capY - 21, 9, 6, 0, 0, Math.PI * 2);
          X.fill();
          X.strokeStyle = 'rgba(255,228,150,0.45)';
          X.lineWidth = 1.3;
          X.beginPath();
          X.moveTo(cx + dir * colW * 0.64, capY - 26);
          X.lineTo(cx + dir * colW * 0.85, capY - 34);
          X.stroke();
        }
      }
      X.restore();
    };

    // Helper: draw carved pointed Persian iwan archway anchored cleanly on solid stone
    const drawCarvedIwanArch = (
      ax: number,
      baseY: number,
      archW: number,
      archH: number,
      showTorch = false,
      seed = 0
    ) => {
      this.drawCarvedIwanArchWithPalette(ax, baseY, archW, archH, th, stoneDark, stoneMid, stoneLight, showTorch, seed);
    };

    for (let idx = 0; idx < S.length; idx++) {
      const q = S[idx];
      if (q.length !== 4) continue;
      const px = q[0];
      const py = q[1];
      const pw = q[2];
      const ph = q[3];
      const x = px - cam;
      if (x > W + 360 + this.cullPadX || x + pw < -360 - this.cullPadX) continue;

      const isTowerWall = ph > 170 && pw > 64 && pw <= 220;
      const isUpperDeck = py < 355 && ph >= 22 && ph <= 72 && pw >= 155;
      const isGround = ph >= 80 && pw > 240;

      // 1. Multi-story Persepolis colonnades & grounded iwan arches under elevated decks
      if (isUpperDeck) {
        const floorBelow = getGroundYAt(S, px + pw * 0.5);
        const spanH = floorBelow - (py + ph);
        if (spanH > 72 && spanH < 320) {
          // Grounded carved iwan arch beneath deck instead of flat shadow rectangle
          if (pw >= 210) {
            drawCarvedIwanArch(x + pw * 0.5, floorBelow, Math.min(132, pw * 0.46), spanH - 6, false, idx);
          }

          // Supporting 3D twin-bull Persepolis columns
          drawDepthColumn(x + 34, floorBelow, spanH, 26, false, idx);
          if (pw >= 260) {
            drawDepthColumn(x + pw * 0.5, floorBelow, spanH, 26, false, idx + 3);
          }
          drawDepthColumn(x + pw - 34, floorBelow, spanH, 26, false, idx + 7);

          // Warm palace torch sconce inside covered colonnade (palace realms only, spaced away from braziers & torches)
          if ((th === 0 || th === 5 || th === 6) && this.tryClaimFlameAnchor(px + pw * 0.5, 300)) {
            const sconceX = x + pw * 0.5;
            const sconceY = py + ph + Math.min(54, spanH * 0.42);
            const pal = this.getBiomeFlamePalette(th);
            this.glow(sconceX, sconceY, 44, pal.glow);
            this.Lt.push([sconceX, sconceY, 125, pal.lt[0], pal.lt[1], pal.lt[2], 0.42]);
            X.fillStyle = th === 6 ? '#f0c44e' : '#c89b4b';
            X.fillRect(sconceX - 5, sconceY, 10, 6);
            this.flame(sconceX, sconceY, 0.72, px * 0.02, tick, th);
          }
        } else if (pw >= 210) {
          // Grounded ornamental columns on upper sky-bridge deck itself
          drawDepthColumn(x + 36, py, 74, 22, true, idx + 11);
          drawDepthColumn(x + pw - 36, py, 96, 22, false, idx + 19);
        }
      }

      // 2. Decorative broken columns & tall background pilasters on ground terraces
      if (isGround) {
        const startC = Math.ceil((px + 95) / 360) * 360;
        for (let wx = startC; wx < px + pw - 95; wx += 360) {
          const sx = wx - cam;
          if (sx < -120 || sx > W + 120) continue;
          const variant = Math.abs(Math.floor(wx / 360)) % 3;
          if (variant === 0) {
            // Broken fluted Persepolis column («ستون شکسته») + fallen drum
            drawDepthColumn(sx, py, 92 + ((wx * 7) % 36), 28, true, wx);
          } else if (variant === 1) {
            // Tall background Persepolis column framing courtyard depth
            drawDepthColumn(sx, py, 168 + ((wx * 5) % 28), 26, false, wx);
          } else {
            // Grounded carved iwan pavilion framing courtyard terrace
            drawCarvedIwanArch(sx, py, 96, 118, true, wx);
          }
        }
      }

      // 3. Vaulted palace gateway crowns atop solid tower walls
      if (isTowerWall) {
        drawCarvedIwanArch(x + pw * 0.5, py, Math.min(98, pw * 0.86), 54, false, idx + 5);
      }
    }

    X.restore();
  }

  private drawCarvedIwanArchWithPalette(
    ax: number,
    baseY: number,
    archW: number,
    archH: number,
    th: number,
    stoneDark: string,
    stoneMid: string,
    stoneLight: string,
    showTorch = false,
    seed = 0
  ): void {
    const X = this.X;
    if (ax + archW < -140 || ax - archW > W + 140 || archH < 46) return;
    X.save();
    X.globalAlpha = 0.88;
    const halfW = archW * 0.5;
    const topY = baseY - archH;
    const pilasterW = Math.max(9, archW * 0.14);

    const frameGrad = X.createLinearGradient(0, topY, 0, baseY);
    frameGrad.addColorStop(0, stoneLight);
    frameGrad.addColorStop(0.28, stoneMid);
    frameGrad.addColorStop(1, stoneDark);
    X.fillStyle = frameGrad;
    X.fillRect(ax - halfW, topY, archW, archH);

    const innerHalf = halfW - pilasterW;
    const springY = topY + archH * 0.42;
    const alcoveGrad = X.createLinearGradient(0, topY + 8, 0, baseY);
    alcoveGrad.addColorStop(0, 'rgba(12,6,22,0.88)');
    alcoveGrad.addColorStop(1, 'rgba(26,14,42,0.52)');
    X.fillStyle = alcoveGrad;
    X.beginPath();
    X.moveTo(ax - innerHalf, baseY);
    X.lineTo(ax - innerHalf, springY);
    X.quadraticCurveTo(ax - innerHalf * 0.72, topY + 14, ax, topY + 8);
    X.quadraticCurveTo(ax + innerHalf * 0.72, topY + 14, ax + innerHalf, springY);
    X.lineTo(ax + innerHalf, baseY);
    X.closePath();
    X.fill();

    X.strokeStyle = th === 1 ? 'rgba(165,235,255,0.58)' : 'rgba(246,196,83,0.62)';
    X.lineWidth = 2;
    X.stroke();

    X.fillStyle = th === 1 ? '#29578c' : th === 2 ? '#235946' : '#26448a';
    X.fillRect(ax - halfW - 3, topY - 6, archW + 6, 7);
    X.fillStyle = stoneLight;
    X.fillRect(ax - halfW - 5, topY - 11, archW + 10, 5);
    X.fillStyle = '#ffe28a';
    for (let rx = -halfW + 8; rx < halfW - 6; rx += 16) {
      X.fillRect(ax + rx, topY - 4, 4, 3);
    }

    if (showTorch && seed % 2 === 0 && (th === 0 || th === 5 || th === 6)) {
      const ty = baseY - archH * 0.34;
      this.glow(ax, ty, 32, 'rgba(255,196,92,0.22)');
    }
    X.restore();
  }

  private drawSolids(lv: number, S: number[][], cam: number, tick: number, isReflection = false): void {
    const X = this.X;
    const th = LEVELS[lv]?.th || 0;
    const tm = this.getTheme(lv);
    const T = tm.tx;
    const D = tm.tx2;
    const isPalace = th === 0 || th === 5 || th === 6;

    for (const q of S) {
      const px = q[0];
      const py = q[1];
      const pw = q[2];
      const ph = q[3];
      const x = px - cam;
      if (x > W + 320 + this.cullPadX || x + pw < -320 - this.cullPadX) continue;
      const tall = ph > 180 && pw <= 64;
      const isLintel = py < 0 && py + ph < 340;
      const towerWall = !tall && !isLintel && ph > 170 && pw > 64 && pw <= 220;
      const stair = !tall && !isLintel && !towerWall && ph >= 36 && ph <= 220 && pw >= 24 && pw <= 75;
      const altar = !tall && !isLintel && !towerWall && !stair && ph >= 36 && ph <= 170 && pw > 75 && pw <= 220;
      const gnd = !tall && !isLintel && !towerWall && !stair && !altar && ph >= 80 && pw > 220;

      X.fillStyle = this.pat(tall ? D : T, cam);
      X.fillRect(x, py, pw, ph);

      let g = X.createLinearGradient(0, py, 0, py + Math.min(ph, 130));
      g.addColorStop(0, 'rgba(255,232,170,0.24)');
      g.addColorStop(0.32, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(20,5,35,0.62)');
      X.fillStyle = g;
      X.fillRect(x, py, pw, ph);

      if (isLintel) {
        // Overhead carved Persepolis stone archway header / gate lintel
        const soffitY = py + ph;
        X.fillStyle = 'rgba(22,8,34,0.45)';
        X.fillRect(x, Math.max(0, soffitY - 34), pw, 16);
        X.fillStyle = this.pat(this.TX.lapis, cam);
        X.fillRect(x, soffitY - 18, pw, 10);
        X.fillStyle = '#ffe9a8';
        for (let i = 6; i < pw - 6; i += 14) {
          X.fillRect(x + i, soffitY - 15, 5, 4);
        }
        // Stepped stone architrave lip along bottom soffit
        X.fillStyle = 'rgba(255,232,175,0.26)';
        X.fillRect(x - 3, soffitY - 8, pw + 6, 8);
        X.strokeStyle = 'rgba(20,6,28,0.55)';
        X.lineWidth = 1.5;
        X.strokeRect(x, soffitY - 8, pw, 8);
      } else if (tall) {
        g = X.createLinearGradient(x, 0, x + pw, 0);
        g.addColorStop(0, 'rgba(255,232,170,0.28)');
        g.addColorStop(0.5, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(10,0,25,0.5)');
        X.fillStyle = g;
        X.fillRect(x, py, pw, ph);
        X.fillStyle = this.pat(this.TX.lapis, cam);
        X.fillRect(x + pw / 2 - 5, py + 6, 10, ph - 6);
        X.fillStyle = '#ffe9a8';
        for (let i = py + 20; i < py + ph; i += 36) X.fillRect(x + pw / 2 - 3, i, 6, 6);
      } else if (towerWall) {
        // Multi-story citadel wall / bastion tier with coursed masonry & recessed Persian arches
        X.fillStyle = this.pat(this.TX.lapis, cam);
        X.fillRect(x, py + 10, pw, 8);
        X.fillStyle = '#ffe9a8';
        for (let i = 8; i < pw - 8; i += 20) X.fillRect(x + i, py + 12, 5, 3);
        X.strokeStyle = 'rgba(20,8,28,0.38)';
        X.lineWidth = 1.4;
        for (let sy = py + 34; sy < py + ph - 12; sy += 32) {
          X.beginPath();
          X.moveTo(x, sy);
          X.lineTo(x + pw, sy);
          X.stroke();
        }
        // Central recessed pointed arch niche & biome-distinct obstacle silhouette
        const archW = Math.min(40, pw * 0.52);
        const archX = x + pw * 0.5;
        const archBot = py + Math.min(ph - 18, 168);
        const archTop = py + 44;
        if (archBot - archTop > 54) {
          X.fillStyle = th === 4 ? 'rgba(42,10,8,0.68)' : 'rgba(14,5,24,0.48)';
          X.beginPath();
          X.moveTo(archX - archW * 0.5, archBot);
          X.lineTo(archX - archW * 0.5, archTop + 18);
          X.quadraticCurveTo(archX, archTop - 10, archX + archW * 0.5, archTop + 18);
          X.lineTo(archX + archW * 0.5, archBot);
          X.closePath();
          X.fill();
          X.strokeStyle =
            th === 1
              ? 'rgba(155,232,255,0.45)'
              : th === 2
                ? 'rgba(120,210,120,0.4)'
                : th === 4
                  ? 'rgba(255,110,48,0.52)'
                  : th === 5
                    ? 'rgba(110,225,215,0.45)'
                    : th === 6
                      ? 'rgba(218,165,255,0.48)'
                      : 'rgba(242,193,78,0.32)';
          X.lineWidth = 1.2;
          X.stroke();
        }
        // Biome-specific wall top & surface detailing
        if (th === 1) {
          // Alborz: glacial crystal crest & snow-packed crown
          X.fillStyle = 'rgba(215,245,255,0.72)';
          X.fillRect(x - 2, py - 4, pw + 4, 6);
          X.fillStyle = 'rgba(125,215,255,0.45)';
          for (let ci = 12; ci < pw - 12; ci += 28) {
            X.beginPath();
            X.moveTo(x + ci - 7, py);
            X.lineTo(x + ci, py - 14);
            X.lineTo(x + ci + 7, py);
            X.closePath();
            X.fill();
          }
        } else if (th === 2) {
          // Hyrcanian: heavy iron-bound timber beam braces & hanging moss
          X.fillStyle = 'rgba(54,32,16,0.78)';
          X.fillRect(x + 4, py + 22, pw - 8, 7);
          X.fillRect(x + 4, py + ph * 0.55, pw - 8, 7);
          X.fillStyle = 'rgba(84,158,76,0.75)';
          for (let mi = 10; mi < pw - 10; mi += 24) {
            X.fillRect(x + mi, py + 6, 4, 14 + (mi % 10));
          }
        } else if (th === 3) {
          // Lut Desert: stepped adobe crenellations (kongereh)
          X.fillStyle = '#c88b4b';
          for (let mi = 4; mi < pw - 14; mi += 24) {
            X.fillRect(x + mi, py - 9, 14, 9);
            X.fillRect(x + mi + 3, py - 14, 8, 5);
          }
        } else if (th === 4) {
          // Damavand: glowing molten magma veins across volcanic basalt walls
          const pulse = 0.55 + 0.35 * Math.sin(tick * 0.08 + px * 0.03);
          X.strokeStyle = `rgba(255,98,32,${pulse.toFixed(2)})`;
          X.lineWidth = 2.2;
          X.beginPath();
          X.moveTo(x + pw * 0.25, py + 12);
          X.lineTo(x + pw * 0.48, py + ph * 0.42);
          X.lineTo(x + pw * 0.32, py + ph * 0.72);
          X.lineTo(x + pw * 0.65, py + ph - 12);
          X.stroke();
        } else if (th === 5) {
          // Pasargadae: turquoise Achaemenid tile band & stepped limestone cornice
          X.fillStyle = '#2fa8a4';
          X.fillRect(x, py + 18, pw, 6);
          X.fillStyle = '#f2e4c4';
          X.fillRect(x - 3, py - 5, pw + 6, 6);
        } else if (th === 6) {
          // Ecbatana: Seven-Ring polychrome enamel trim (gold, lapis, crimson, violet)
          const ringCols = ['#d9a441', '#2c5ab8', '#9e2a3b', '#6d44a8'];
          for (let ri = 0; ri < ringCols.length; ri++) {
            X.fillStyle = ringCols[ri];
            X.fillRect(x, py + 10 + ri * 5, pw, 4);
          }
        }
      } else if (stair) {
        // Carved walkable stair step with sunlit lip and biome-distinct stone joint
        X.fillStyle =
          th === 1
            ? 'rgba(210,245,255,0.68)'
            : th === 2
              ? 'rgba(92,152,72,0.5)'
              : th === 4
                ? 'rgba(255,112,48,0.4)'
                : 'rgba(255,240,195,0.28)';
        X.fillRect(x, py + 6, pw, 4);
        X.fillStyle = 'rgba(18,8,28,0.34)';
        X.fillRect(x + pw - 4, py + 6, 4, ph - 6);
        X.strokeStyle = th === 4 ? 'rgba(255,90,32,0.35)' : 'rgba(42,20,16,0.35)';
        X.lineWidth = 1.2;
        for (let sy = py + 22; sy < py + ph - 8; sy += 22) {
          X.beginPath();
          X.moveTo(x, sy);
          X.lineTo(x + pw, sy);
          X.stroke();
        }
      } else if (altar) {
        if (isPalace) {
          // Carved Persepolis / Pasargadae / Ecbatana pedestal/altar with stepped cornice & sacred fire bowl
          X.fillStyle = th === 6 ? 'rgba(218,165,255,0.34)' : th === 5 ? 'rgba(120,230,220,0.3)' : 'rgba(255,234,185,0.28)';
          X.fillRect(x - 3, py, pw + 6, 9);
          X.fillStyle = this.pat(this.TX.lapis, cam);
          X.fillRect(x, py + 11, pw, 8);
          X.fillStyle = '#ffe9a8';
          for (let i = 6; i < pw - 6; i += 18) X.fillRect(x + i, py + 13, 5, 3);
          X.strokeStyle = 'rgba(45,22,12,0.42)';
          X.lineWidth = 1.3;
          for (let sy = py + 26; sy < py + ph - 6; sy += 18) {
            X.beginPath();
            X.moveTo(x, sy);
            X.lineTo(x + pw, sy);
            X.stroke();
          }
          // Glowing bronze fire brazier atop altar (only when uncrowded & not in reflection duplicate pass)
          if (!isReflection && this.tryClaimFlameAnchor(px + pw * 0.5, 320)) {
            this.drawBiomeBrazier(x + pw * 0.5, py, th, 'altar', true, tick, px * 0.02);
          }
        } else {
          // Biome-distinct natural outcrop: Alborz ice pillar, Hyrcanian gnarled trunk-stone, Lut mudbrick parapet, Damavand magma basalt
          X.fillStyle =
            th === 1
              ? 'rgba(220,244,255,0.48)'
              : th === 2
                ? 'rgba(88,148,68,0.36)'
                : th === 4
                  ? 'rgba(255,110,45,0.36)'
                  : 'rgba(235,180,105,0.32)';
          X.beginPath();
          X.moveTo(x + 4, py + 6);
          X.lineTo(x + pw * 0.42, py + 6);
          X.lineTo(x + pw * 0.25, py + ph);
          X.lineTo(x, py + ph);
          X.closePath();
          X.fill();
          if (th === 2) {
            // Hyrcanian timber crossbeam & hanging moss
            X.fillStyle = '#4a2b16';
            X.fillRect(x, py + 6, pw, 7);
          } else if (th === 3) {
            // Lut crenellated adobe cap
            X.fillStyle = '#c48646';
            for (let ci = 4; ci < pw - 12; ci += 22) X.fillRect(x + ci, py - 6, 12, 6);
          } else if (th === 4) {
            // Damavand glowing obsidian seam
            X.strokeStyle = 'rgba(255,95,28,0.65)';
            X.lineWidth = 2;
            X.beginPath();
            X.moveTo(x + pw * 0.35, py + 8);
            X.lineTo(x + pw * 0.55, py + ph - 6);
            X.stroke();
          }
          X.strokeStyle = 'rgba(25,10,20,0.4)';
          X.lineWidth = 1.5;
          X.strokeRect(x + 1, py + 6, pw - 2, ph - 7);
        }
      } else {
        X.fillStyle = this.pat(this.TX.lapis, cam);
        X.fillRect(x, py + 10, pw, 8);
        X.fillStyle = '#ffe9a8';
        for (let i = 0; i < pw; i += 24) X.fillRect(x + i + 8, py + 12, 5, 3);
        // Underside stone corbel brackets for elevated upper-story bridges & decks
        if (py < 420 && ph >= 22 && ph <= 78 && pw >= 110) {
          X.fillStyle = 'rgba(22,8,30,0.5)';
          X.fillRect(x, py + ph - 5, pw, 5);
          for (let ci = 18; ci < pw - 18; ci += 68) {
            X.fillStyle = 'rgba(42,22,38,0.68)';
            X.beginPath();
            X.moveTo(x + ci - 9, py + ph);
            X.lineTo(x + ci + 9, py + ph);
            X.lineTo(x + ci + 3, py + ph + 10);
            X.lineTo(x + ci - 3, py + ph + 10);
            X.closePath();
            X.fill();
            X.fillStyle = 'rgba(242,193,78,0.24)';
            X.fillRect(x + ci - 7, py + ph, 14, 2);
          }
        }
      }

      if (gnd) {
        // Ashlar stone masonry grid on terraces & cliffs
        X.strokeStyle = 'rgba(28,12,24,0.26)';
        X.lineWidth = 1.2;
        const stepX = 56;
        const firstGridX = Math.max(px, Math.floor((cam - 120) / stepX) * stepX);
        const lastGridX = Math.min(px + pw, cam + W + 120);
        for (let wx = firstGridX; wx <= lastGridX; wx += stepX) {
          const sx = wx - cam;
          X.beginPath();
          X.moveTo(sx, py + 20);
          X.lineTo(sx, py + Math.min(ph, 76));
          X.stroke();
        }
        // Achaemenid winged-lion relief frieze medallions & courtyard moss/blossom tufts
        if (isPalace) {
          for (let wx = firstGridX + 28; wx <= lastGridX - 28; wx += 168) {
            const rx = wx - cam;
            X.fillStyle = 'rgba(40,18,32,0.34)';
            X.fillRect(rx - 22, py + 24, 44, 24);
            X.strokeStyle = 'rgba(242,193,78,0.28)';
            X.lineWidth = 1;
            X.strokeRect(rx - 22, py + 24, 44, 24);
            X.fillStyle = 'rgba(242,193,78,0.25)';
            X.beginPath();
            X.arc(rx, py + 36, 7, 0, 7);
            X.fill();
            // Moss & pomegranate blossom accents along terrace rim
            if (th === 0 || th === 5) {
              X.fillStyle = 'rgba(72,126,56,0.72)';
              X.beginPath();
              X.arc(rx - 34, py + 5, 5, 0, 7);
              X.arc(rx - 28, py + 7, 4, 0, 7);
              X.fill();
              if (Math.abs(wx) % 3 === 0) {
                X.fillStyle = '#d94858';
                X.beginPath();
                X.arc(rx - 31, py + 3, 2.2, 0, 7);
                X.fill();
              }
            }
          }
        }
      }

      X.fillStyle = tm.trim ? tm.trim : this.pat(this.TX.gold, cam);
      X.fillRect(x, py, pw, 6);

      // Shimmering trim reflection
      X.save();
      X.beginPath();
      X.rect(x, py, pw, 6);
      X.clip();
      X.fillStyle = 'rgba(255,255,255,0.68)';
      X.fillRect(x + ((tick * 2.2 + px * 0.37) % (pw + 160)) - 60, py, 24, 6);
      X.restore();

      X.fillStyle = 'rgba(255,248,214,0.55)';
      X.fillRect(x, py, pw, 1.5);

      // Central fire bowl on wide static floating stone slabs in palace realms (deduplicated to avoid crowding)
      if (!isReflection && !tall && !stair && !altar && !gnd && q.length === 4 && pw >= 165 && isPalace) {
        if (this.tryClaimFlameAnchor(px + pw * 0.5, 320)) {
          this.drawBiomeBrazier(x + pw * 0.5, py, th, 'altar', true, tick, px * 0.03);
        }
      }

      // Biome-specific platform flourishes (moss vines, icicles)
      if (!tall && th === 2) {
        X.fillStyle = 'rgba(72,130,66,0.75)';
        for (let i = 16; i < pw - 16; i += 44) {
          const drop = 8 + ((i * 7) % 10);
          X.beginPath();
          X.moveTo(x + i - 6, py + 6);
          X.quadraticCurveTo(x + i, py + 6 + drop, x + i + 6, py + 6);
          X.fill();
        }
      } else if (!tall && th === 1) {
        X.fillStyle = 'rgba(220,242,255,0.7)';
        for (let i = 12; i < pw - 12; i += 34) {
          const ic = 7 + ((i * 5) % 9);
          X.beginPath();
          X.moveTo(x + i - 4, py + ph);
          X.lineTo(x + i, py + ph + ic);
          X.lineTo(x + i + 4, py + ph);
          X.fill();
        }
      }

      if (q.length > 4) {
        // Guide track & end-caps for moving platforms
        const cx0 = q[4] + pw / 2 - cam;
        const cy0 = q[5] + ph / 2;
        const dx = q[6] || 0;
        const dy = q[7] || 0;
        X.save();
        X.strokeStyle = th === 4 || th === 6 ? 'rgba(155, 225, 255, 0.45)' : 'rgba(242, 193, 78, 0.34)';
        X.lineWidth = 3;
        X.setLineDash([7, 6]);
        X.beginPath();
        X.moveTo(cx0 - dx, cy0 - dy);
        X.lineTo(cx0 + dx, cy0 + dy);
        X.stroke();
        X.setLineDash([]);
        for (const sign of [-1, 1]) {
          X.fillStyle = '#4f9be8';
          X.beginPath();
          X.arc(cx0 + sign * dx, cy0 + sign * dy, 4.5, 0, 7);
          X.fill();
          X.strokeStyle = '#f2c14e';
          X.lineWidth = 1.5;
          X.stroke();
        }
        if (th === 4 || th === 6) {
          // Mount Qaf / Damavand glowing rune underline beneath floating monolith slabs
          const pulse = 0.48 + 0.35 * Math.sin(tick * 0.1 + px * 0.02);
          X.strokeStyle = `rgba(140,225,255,${pulse.toFixed(2)})`;
          X.lineWidth = 2.4;
          X.beginPath();
          X.moveTo(x + 8, py + ph + 3);
          X.lineTo(x + pw - 8, py + ph + 3);
          X.stroke();
        }
        X.restore();
      } else if (th === 1 && !tall && !isLintel) {
        // Alborz specular frost sheen along icy platforms
        X.fillStyle = 'rgba(218,246,255,0.42)';
        X.fillRect(x + 2, py + 1, pw - 4, 3);
      }

      if (!gnd && !tall && !towerWall && !stair && !altar) {
        g = X.createLinearGradient(0, py + ph, 0, py + ph + 28);
        g.addColorStop(0, 'rgba(20,5,30,0.42)');
        g.addColorStop(1, 'rgba(20,5,30,0)');
        X.fillStyle = g;
        X.fillRect(x - 4, py + ph, pw + 8, 28);
      }

      // 2.5D Extruded 3D Stone Depth Faces (right bevel slab + underside soffit) for tactile vertical volume
      if (!isLintel) {
        const extrudeX = tall || towerWall ? 10 : stair ? 8 : 7;
        const extrudeY = !gnd && !tall && !towerWall ? 6 : 0;
        // Shaded 3D right extrusion face
        X.fillStyle = 'rgba(12,6,22,0.56)';
        X.beginPath();
        X.moveTo(x + pw, py + 2);
        X.lineTo(x + pw + extrudeX, py + 8);
        X.lineTo(x + pw + extrudeX, py + ph + extrudeY);
        X.lineTo(x + pw, py + ph);
        X.closePath();
        X.fill();
        // Crisp 3D rim catchlight along extruded right edge
        X.strokeStyle = 'rgba(242,193,78,0.22)';
        X.lineWidth = 1;
        X.beginPath();
        X.moveTo(x + pw + extrudeX, py + 8);
        X.lineTo(x + pw + extrudeX, py + ph + extrudeY);
        X.stroke();

        // Underside stone soffit thickness under elevated platforms & stairs
        if (extrudeY > 0) {
          X.fillStyle = 'rgba(18,8,30,0.62)';
          X.beginPath();
          X.moveTo(x, py + ph);
          X.lineTo(x + pw, py + ph);
          X.lineTo(x + pw + extrudeX, py + ph + extrudeY);
          X.lineTo(x + extrudeX, py + ph + extrudeY);
          X.closePath();
          X.fill();
        }
      }
    }
  }

  private drawReactiveProps(rc: RenderContextState): void {
    const X = this.X;
    const tick = rc.tick;

    for (const p of rc.reactiveProps) {
      const jitterX = p.shake > 0 ? Math.sin(tick * 1.7 + p.seed) * p.shake * 0.5 : 0;
      const x = p.x - rc.cam + jitterX;
      if (x < -160 || x > W + 160) continue;

      const y = p.y;
      const st = p.stage; // 0..3
      const broken = st === 3;
      const effH = broken ? Math.round(p.h * 0.46) : st === 2 ? Math.round(p.h * 0.94) : p.h;
      const flash = p.flash > 0;

      const elTint =
        p.element === 'fire'
          ? 'rgba(255,95,28,0.42)'
          : p.element === 'frost'
            ? 'rgba(135,230,255,0.44)'
            : p.element === 'void'
              ? 'rgba(195,95,255,0.42)'
              : 'rgba(30,14,18,0.34)';

      X.save();
      X.globalAlpha = 0.88;

      if (p.kind === 'persepolis_column') {
        const cw = p.w;
        const left = x - cw * 0.5;
        // Stepped Achaemenid plinth base
        X.fillStyle = flash ? '#fff2d0' : '#b78b4b';
        X.fillRect(x - cw * 0.72, y - 10, cw * 1.44, 10);
        X.fillRect(x - cw * 0.58, y - 20, cw * 1.16, 10);

        // Column shaft (jagged top if stage === 3)
        const sg = X.createLinearGradient(left, 0, left + cw, 0);
        if (flash) {
          sg.addColorStop(0, '#fff4dc');
          sg.addColorStop(1, '#ffe5a8');
        } else {
          sg.addColorStop(0, '#785834');
          sg.addColorStop(0.28, '#e3c68d');
          sg.addColorStop(0.68, '#b58d53');
          sg.addColorStop(1, '#583d22');
        }
        X.fillStyle = sg;
        X.beginPath();
        X.moveTo(left, y - 20);
        if (broken) {
          X.lineTo(left, y - effH);
          X.lineTo(left + cw * 0.25, y - effH - 12);
          X.lineTo(left + cw * 0.56, y - effH + 6);
          X.lineTo(left + cw * 0.82, y - effH - 8);
          X.lineTo(left + cw, y - effH + 4);
        } else {
          X.lineTo(left, y - effH + 22);
          X.lineTo(left + cw, y - effH + 22);
        }
        X.lineTo(left + cw, y - 20);
        X.closePath();
        X.fill();

        // Fluting lines
        X.strokeStyle = 'rgba(42,22,12,0.34)';
        X.lineWidth = 1.5;
        for (let fl = 7; fl < cw - 4; fl += 7) {
          X.beginPath();
          X.moveTo(left + fl, y - 22);
          X.lineTo(left + fl, y - effH + (broken ? 6 : 24));
          X.stroke();
        }

        // Missing edge notches in Stage 2+
        if (st >= 2) {
          X.fillStyle = '#180c24';
          X.beginPath();
          X.moveTo(left, y - effH * 0.55);
          X.lineTo(left + 12, y - effH * 0.52);
          X.lineTo(left + 4, y - effH * 0.44);
          X.lineTo(left, y - effH * 0.42);
          X.closePath();
          X.fill();
          if (!broken) {
            X.beginPath();
            X.moveTo(left + cw, y - effH * 0.72);
            X.lineTo(left + cw - 11, y - effH * 0.68);
            X.lineTo(left + cw - 3, y - effH * 0.6);
            X.lineTo(left + cw, y - effH * 0.58);
            X.closePath();
            X.fill();
          }
        }

        // Twin-Bull Persepolis Capital (tilted in Stage 2, gone in Stage 3)
        if (!broken) {
          X.save();
          X.translate(x, y - effH + 22);
          if (st === 2) X.rotate((p.seed % 2 ? 1 : -1) * 0.08);
          X.fillStyle = flash ? '#fff2d0' : '#d5b172';
          X.fillRect(-cw * 0.62, -14, cw * 1.24, 14);
          X.fillStyle = '#264896';
          X.fillRect(-cw * 0.5, -18, cw, 4);
          // Bull protomes
          for (const dir of [-1, 1]) {
            if (st === 2 && dir === 1) continue; // right bull horn sheared off at stage 2!
            X.fillStyle = '#e4c78d';
            X.beginPath();
            X.ellipse(dir * (cw * 0.54), -24, 13, 8, 0, 0, 7);
            X.fill();
            X.strokeStyle = '#6c4b24';
            X.lineWidth = 1.6;
            X.beginPath();
            X.moveTo(dir * (cw * 0.62), -30);
            X.lineTo(dir * (cw * 0.8), -40);
            X.stroke();
          }
          X.restore();
        }
      } else if (p.kind === 'relief_wall') {
        const w = p.w;
        const left = x - w * 0.5;
        const wg = X.createLinearGradient(left, y - effH, left + w, y);
        if (flash) {
          wg.addColorStop(0, '#fff2d0');
          wg.addColorStop(1, '#ffd98a');
        } else {
          wg.addColorStop(0, '#8d6c45');
          wg.addColorStop(0.5, '#c7a46c');
          wg.addColorStop(1, '#63462a');
        }
        X.fillStyle = wg;
        X.beginPath();
        X.moveTo(left, y);
        if (broken) {
          X.lineTo(left, y - effH);
          X.lineTo(left + w * 0.34, y - effH - 18);
          X.lineTo(left + w * 0.65, y - effH + 10);
          X.lineTo(left + w, y - effH - 6);
        } else {
          X.lineTo(left + (st >= 2 ? 12 : 0), y - effH);
          X.lineTo(left + w - (st >= 1 ? 10 : 0), y - effH + (st >= 1 ? 10 : 0));
          X.lineTo(left + w, y - effH + 22);
        }
        X.lineTo(left + w, y);
        X.closePath();
        X.fill();
        X.strokeStyle = '#3a2414';
        X.lineWidth = 2;
        X.stroke();

        // Carved Achaemenid frieze border & solar rosette emblem
        if (!broken) {
          X.fillStyle = 'rgba(34,64,148,0.65)';
          X.fillRect(left + 6, y - effH + 16, w - 12, 6);
          X.strokeStyle = 'rgba(255,224,148,0.42)';
          X.lineWidth = 1.6;
          X.beginPath();
          X.arc(x, y - effH * 0.56, 16, 0, 7);
          X.stroke();
          // Winged relief motif
          X.beginPath();
          X.moveTo(x - 28, y - effH * 0.58);
          X.lineTo(x + 28, y - effH * 0.58);
          X.stroke();
        }
      } else if (p.kind === 'royal_arch_banner') {
        const w = p.w;
        const left = x - w * 0.5;
        // Twin flanking pilasters
        for (const side of [-1, 1]) {
          const px = x + side * (w * 0.36) - 8;
          const pH = broken && side > 0 ? effH * 0.72 : effH;
          X.fillStyle = flash ? '#fff2d0' : '#b89056';
          X.fillRect(px, y - pH, 16, pH);
          X.strokeStyle = '#4c321a';
          X.lineWidth = 1.5;
          X.strokeRect(px, y - pH, 16, pH);
        }
        // Top lintel & fluttering royal crimson tapestry
        if (!broken) {
          X.fillStyle = flash ? '#fff2d0' : '#d2a968';
          X.fillRect(left, y - effH - 12, w, 16);
          X.fillStyle = '#274896';
          X.fillRect(left + 4, y - effH + 2, w - 8, 5);

          const sway = Math.sin(tick * 0.055 + p.seed) * 6;
          const bH = st === 2 ? 58 : 96;
          X.fillStyle = '#9a1f28';
          X.beginPath();
          X.moveTo(x - 20, y - effH + 7);
          X.lineTo(x + 20, y - effH + 7);
          X.quadraticCurveTo(x + 22 + sway * 0.5, y - effH + bH * 0.55, x + 16 + sway, y - effH + bH);
          if (st >= 1) {
            // Torn jagged bottom edge
            X.lineTo(x + 5 + sway, y - effH + bH - 14);
            X.lineTo(x - 6 + sway, y - effH + bH + 4);
            X.lineTo(x - 18 + sway, y - effH + bH - 10);
          } else {
            X.lineTo(x + sway, y - effH + bH - 16);
            X.lineTo(x - 16 + sway, y - effH + bH);
          }
          X.closePath();
          X.fill();
          X.fillStyle = '#f2c14e';
          X.beginPath();
          X.arc(x + sway * 0.35, y - effH + 38, 7, 0, 7);
          X.fill();
        }
      } else if (p.kind === 'pasargadae_column' || p.kind === 'ecbatana_column') {
        const isEcbatana = p.kind === 'ecbatana_column';
        const cw = p.w;
        const left = x - cw * 0.5;
        X.fillStyle = flash ? '#fff6e0' : isEcbatana ? '#3b4e8f' : '#d8ccb4';
        X.fillRect(x - cw * 0.68, y - 10, cw * 1.36, 10);
        X.fillStyle = flash ? '#fff6e0' : '#d9a441';
        X.fillRect(x - cw * 0.56, y - 17, cw * 1.12, 7);

        const sg = X.createLinearGradient(left, 0, left + cw, 0);
        if (flash) {
          sg.addColorStop(0, '#fffaf0');
          sg.addColorStop(1, '#ffe6b0');
        } else if (isEcbatana) {
          sg.addColorStop(0, '#1e2c5c');
          sg.addColorStop(0.35, '#4668b8');
          sg.addColorStop(0.7, '#293e7a');
          sg.addColorStop(1, '#141d3f');
        } else {
          sg.addColorStop(0, '#9c927e');
          sg.addColorStop(0.32, '#f2eadc');
          sg.addColorStop(0.7, '#cbc0a8');
          sg.addColorStop(1, '#7a7060');
        }
        X.fillStyle = sg;
        X.beginPath();
        X.moveTo(left, y - 17);
        if (broken) {
          X.lineTo(left, y - effH);
          X.lineTo(left + cw * 0.35, y - effH - 10);
          X.lineTo(left + cw * 0.68, y - effH + 7);
          X.lineTo(left + cw, y - effH - 4);
        } else {
          X.lineTo(left, y - effH + 18);
          X.lineTo(left + cw, y - effH + 18);
        }
        X.lineTo(left + cw, y - 17);
        X.closePath();
        X.fill();

        X.strokeStyle = isEcbatana ? 'rgba(235,196,95,0.45)' : 'rgba(72,62,48,0.28)';
        X.lineWidth = 1.3;
        for (let fl = 6; fl < cw - 4; fl += 6) {
          X.beginPath();
          X.moveTo(left + fl, y - 19);
          X.lineTo(left + fl, y - effH + (broken ? 6 : 20));
          X.stroke();
        }
        if (!broken) {
          X.fillStyle = isEcbatana ? '#f0c24e' : '#e6dcc8';
          X.fillRect(x - cw * 0.68, y - effH, cw * 1.36, 16);
          X.strokeStyle = isEcbatana ? '#223468' : '#7a6c56';
          X.lineWidth = 1.4;
          X.strokeRect(x - cw * 0.68, y - effH, cw * 1.36, 16);
        }
      } else if (p.kind === 'ice_obelisk' || p.kind === 'frost_column') {
        const w = p.w;
        const og = X.createLinearGradient(x - w * 0.5, y - effH, x + w * 0.5, y);
        if (flash) {
          og.addColorStop(0, '#ffffff');
          og.addColorStop(1, '#d8f6ff');
        } else if (p.kind === 'frost_column') {
          og.addColorStop(0, '#8cc8e8');
          og.addColorStop(0.5, '#527da3');
          og.addColorStop(1, '#284064');
        } else {
          og.addColorStop(0, '#b8ecff');
          og.addColorStop(0.5, '#6da8d8');
          og.addColorStop(1, '#365884');
        }
        X.fillStyle = og;
        X.beginPath();
        X.moveTo(x - w * 0.5, y);
        if (p.kind === 'frost_column') {
          X.lineTo(x - w * 0.46, y - effH + (broken ? 4 : 18));
          X.lineTo(x + (broken ? 5 : 0), y - effH - (broken ? 6 : 4));
          X.lineTo(x + w * 0.46, y - effH + (broken ? 9 : 18));
        } else {
          X.lineTo(x - w * 0.36, y - effH + (broken ? 4 : 28));
          X.lineTo(broken ? x + 4 : x, y - effH - (broken ? 8 : 14));
          X.lineTo(x + w * 0.36, y - effH + (broken ? 10 : 28));
        }
        X.lineTo(x + w * 0.5, y);
        X.closePath();
        X.fill();
        X.strokeStyle = 'rgba(235,250,255,0.75)';
        X.lineWidth = 1.8;
        X.stroke();
        if (p.kind === 'frost_column' && !broken) {
          X.fillStyle = 'rgba(210,248,255,0.78)';
          X.fillRect(x - w * 0.54, y - effH + 14, w * 1.08, 7);
        }
      } else if (p.kind === 'hyrcanian_trunk' || p.kind === 'vine_totem') {
        const w = p.w;
        const left = x - w * 0.5;
        const isTotem = p.kind === 'vine_totem';
        const tg = X.createLinearGradient(left, y - effH, left + w, y);
        if (flash) {
          tg.addColorStop(0, '#fff2d8');
          tg.addColorStop(1, '#d8f4b8');
        } else if (isTotem) {
          tg.addColorStop(0, '#44584c');
          tg.addColorStop(0.5, '#687f6e');
          tg.addColorStop(1, '#2b3932');
        } else {
          tg.addColorStop(0, '#3a2216');
          tg.addColorStop(0.45, '#5f3b26');
          tg.addColorStop(1, '#29150e');
        }
        X.fillStyle = tg;
        X.beginPath();
        X.moveTo(left - 5, y);
        X.lineTo(left + 3, y - effH + (broken ? 6 : 12));
        if (broken) {
          X.lineTo(x - 2, y - effH - 8);
          X.lineTo(x + 9, y - effH + 4);
        }
        X.lineTo(left + w - 3, y - effH + (broken ? 10 : 12));
        X.lineTo(left + w + 5, y);
        X.closePath();
        X.fill();

        // Bark / carved totem grooves & emerald moss patches
        X.strokeStyle = isTotem ? 'rgba(130,224,148,0.45)' : 'rgba(26,12,8,0.5)';
        X.lineWidth = 1.4;
        for (let b = 0; b < 3; b++) {
          const bx = left + 8 + b * (w * 0.28);
          X.beginPath();
          X.moveTo(bx, y - 10);
          X.lineTo(bx + (b % 2 ? 2 : -2), y - effH + 18);
          X.stroke();
        }
        X.fillStyle = 'rgba(72,158,64,0.72)';
        X.beginPath();
        X.ellipse(x - w * 0.16, y - effH * 0.35, w * 0.28, 7, 0.2, 0, 7);
        X.fill();
        if (!broken) {
          X.beginPath();
          X.ellipse(x + w * 0.18, y - effH * 0.72, w * 0.24, 6, -0.25, 0, 7);
          X.fill();
        }
      } else if (p.kind === 'kalut_pillar' || p.kind === 'adobe_wall') {
        const w = p.w;
        const left = x - w * 0.5;
        const dg = X.createLinearGradient(left, y - effH, left + w, y);
        if (flash) {
          dg.addColorStop(0, '#fff5db');
          dg.addColorStop(1, '#ffd999');
        } else {
          dg.addColorStop(0, '#996034');
          dg.addColorStop(0.5, '#d39759');
          dg.addColorStop(1, '#6c3f1f');
        }
        X.fillStyle = dg;
        X.beginPath();
        X.moveTo(left - (p.kind === 'kalut_pillar' ? 6 : 0), y);
        if (broken) {
          X.lineTo(left + 4, y - effH);
          X.lineTo(x + 2, y - effH - 9);
          X.lineTo(left + w - 4, y - effH + 6);
        } else if (p.kind === 'kalut_pillar') {
          X.quadraticCurveTo(left + 6, y - effH * 0.5, left + 10, y - effH);
          X.lineTo(left + w - 10, y - effH + 8);
          X.quadraticCurveTo(left + w - 6, y - effH * 0.5, left + w + 6, y);
        } else {
          X.lineTo(left, y - effH);
          X.lineTo(left + w * 0.32, y - effH);
          X.lineTo(left + w * 0.32, y - effH + 10);
          X.lineTo(left + w * 0.68, y - effH + 10);
          X.lineTo(left + w * 0.68, y - effH);
          X.lineTo(left + w, y - effH);
        }
        X.lineTo(left + w + (p.kind === 'kalut_pillar' ? 6 : 0), y);
        X.closePath();
        X.fill();
        X.strokeStyle = 'rgba(72,34,14,0.45)';
        X.lineWidth = 1.3;
        for (let stY = 18; stY < effH - 12; stY += 18) {
          X.beginPath();
          X.moveTo(left + 6, y - stY);
          X.lineTo(left + w - 6, y - stY + 2);
          X.stroke();
        }
      } else {
        // obsidian_pillar or basalt_wall
        const w = p.w;
        const isWall = p.kind === 'basalt_wall';
        X.fillStyle = flash ? '#ffe2c0' : isWall ? '#241422' : '#2a1828';
        X.beginPath();
        X.moveTo(x - w * 0.5, y);
        if (isWall && !broken) {
          X.lineTo(x - w * 0.48, y - effH + 6);
          X.lineTo(x - w * 0.12, y - effH);
          X.lineTo(x + w * 0.16, y - effH - 4);
          X.lineTo(x + w * 0.48, y - effH + 8);
        } else {
          X.lineTo(x - w * 0.38, y - effH + 14);
          X.lineTo(x + (broken ? 6 : 0), y - effH - (broken ? 6 : 12));
          X.lineTo(x + w * 0.38, y - effH + 18);
        }
        X.lineTo(x + w * 0.5, y);
        X.closePath();
        X.fill();
        X.strokeStyle = st >= 1 ? 'rgba(255,120,40,0.85)' : 'rgba(255,105,35,0.45)';
        X.lineWidth = st >= 2 ? 2.6 : 1.6;
        X.stroke();
      }

      // Stage 1-3 progressive fracture cracks strictly clipped inside prop silhouette
      if (st >= 1) {
        X.save();
        X.beginPath();
        X.rect(x - p.w * 0.46, y - effH + 4, p.w * 0.92, Math.max(12, effH - 8));
        X.clip();

        X.strokeStyle =
          p.element === 'void'
            ? '#d88aff'
            : p.element === 'frost'
              ? '#c8f6ff'
              : p.element === 'fire'
                ? '#ff9442'
                : '#2c1812';
        X.lineWidth = st >= 2 ? 1.8 : 1.25;
        const crackCount = st === 1 ? 2 : st === 2 ? 3 : 2;
        for (let c = 0; c < crackCount; c++) {
          const cy0 = y - 24 - c * (effH * 0.23);
          const dir = (c + p.seed) % 2 ? 1 : -1;
          X.beginPath();
          X.moveTo(x - dir * p.w * 0.28, cy0);
          X.lineTo(x + dir * p.w * 0.06, cy0 - 9);
          X.lineTo(x - dir * p.w * 0.08, cy0 - 17);
          X.lineTo(x + dir * p.w * 0.24, cy0 - 25);
          X.stroke();
        }

        if (p.element !== 'stone') {
          X.fillStyle = elTint;
          X.beginPath();
          X.ellipse(x, y - effH * 0.42, p.w * 0.44, Math.min(32, effH * 0.3), 0, 0, 7);
          X.fill();
        }
        X.restore();
      }

      if (!broken && st >= 1) {
        const readyGlow = 0.22 + 0.16 * Math.sin(tick * 0.14 + p.seed);
        this.glow(x, y - effH * 0.5, 34, `rgba(255, 214, 118, ${readyGlow.toFixed(2)})`);
      }

      // Fallen rubble & shattered stone blocks at base in Stage 2-3
      if (st >= 2) {
        const chunks = st === 3 ? 5 : 3;
        for (let r = 0; r < chunks; r++) {
          const rx = x + (r - (chunks - 1) / 2) * 14 + Math.sin(p.seed + r) * 4;
          const rw = 9 + ((r * 5 + p.seed) % 6);
          const rh = 6 + ((r * 3 + p.seed) % 5);
          X.fillStyle =
            p.kind === 'ice_obelisk' || p.kind === 'frost_column'
              ? '#98d8f8'
              : p.kind === 'obsidian_pillar' || p.kind === 'basalt_wall'
                ? '#3b2238'
                : p.kind === 'hyrcanian_trunk' || p.kind === 'vine_totem'
                  ? r % 2
                    ? '#5c3c24'
                    : '#4b7e48'
                  : p.kind === 'pasargadae_column'
                    ? '#ddd2ba'
                    : p.kind === 'ecbatana_column'
                      ? '#3858a8'
                      : p.kind === 'kalut_pillar' || p.kind === 'adobe_wall'
                        ? '#c7894c'
                        : r % 2
                          ? '#b89056'
                          : '#846238';
          X.fillRect(rx - rw * 0.5, y - rh, rw, rh);
          X.strokeStyle = 'rgba(18,8,24,0.65)';
          X.lineWidth = 1;
          X.strokeRect(rx - rw * 0.5, y - rh, rw, rh);
        }
      }

      X.restore();
    }
  }

  private drawBreakableWalls(rc: RenderContextState): void {
    const walls = rc.breakableWalls;
    if (!walls || walls.length === 0) return;
    const X = this.X;
    const th = LEVELS[rc.lv]?.th ?? 0;

    // Biome masonry colors
    const palette =
      th === 1
        ? { main: '#587fa6', light: '#9bc4e6', dark: '#293f5a', trim: '#bfe8ff' }
        : th === 2
          ? { main: '#4f3a29', light: '#7a5c3f', dark: '#281a11', trim: '#7fd476' }
          : th === 3
            ? { main: '#b97b43', light: '#dfb076', dark: '#6d3f1d', trim: '#ffe094' }
            : th === 4
              ? { main: '#33202a', light: '#56343e', dark: '#180c14', trim: '#ff8a38' }
              : th === 5
                ? { main: '#cfc4ad', light: '#efe7d6', dark: '#796d59', trim: '#e5bd5c' }
                : th === 6
                  ? { main: '#2c417a', light: '#4e6fc4', dark: '#152046', trim: '#f2c14e' }
                  : { main: '#9b7444', light: '#cfa86b', dark: '#54391c', trim: '#f0c25a' };

    for (const bw of walls) {
      const jitterX = bw.shake > 0 ? Math.sin(rc.tick * 1.9 + bw.seed) * bw.shake * 0.55 : 0;
      const sx = bw.x - rc.cam + jitterX;
      if (sx + bw.w < -160 - this.cullPadX || sx > W + 160 + this.cullPadX) continue;
      const sy = bw.y;
      const baseY = sy + bw.h;

      X.save();
      if (bw.broken) {
        // Shattered threshold sill & scattered stone chunks at bottom
        X.fillStyle = palette.dark;
        X.fillRect(sx - 4, baseY - 12, bw.w + 8, 12);
        X.fillStyle = palette.main;
        X.beginPath();
        X.moveTo(sx, baseY - 12);
        X.lineTo(sx + bw.w * 0.25, baseY - 22);
        X.lineTo(sx + bw.w * 0.55, baseY - 14);
        X.lineTo(sx + bw.w * 0.8, baseY - 20);
        X.lineTo(sx + bw.w, baseY - 12);
        X.closePath();
        X.fill();
        X.restore();
        continue;
      }

      const flash = bw.flash > 0;
      const g = X.createLinearGradient(sx, sy, sx + bw.w, baseY);
      if (flash) {
        g.addColorStop(0, '#fff7dc');
        g.addColorStop(1, '#ffe29c');
      } else {
        g.addColorStop(0, palette.light);
        g.addColorStop(0.55, palette.main);
        g.addColorStop(1, palette.dark);
      }

      X.fillStyle = g;
      X.fillRect(sx, sy, bw.w, bw.h);
      X.strokeStyle = flash ? '#ffffff' : palette.dark;
      X.lineWidth = 2.2;
      X.strokeRect(sx, sy, bw.w, bw.h);

      // Ashlar stone blocks / ancient doorway paneling
      const rowH = Math.max(22, Math.round(bw.h / 5));
      X.strokeStyle = 'rgba(20, 10, 18, 0.36)';
      X.lineWidth = 1.4;
      for (let ry = sy + rowH; ry < baseY - 4; ry += rowH) {
        X.beginPath();
        X.moveTo(sx + 2, ry);
        X.lineTo(sx + bw.w - 2, ry);
        X.stroke();
      }
      if (bw.kind === 'stone_door') {
        // Carved monumental lintel & twin door seam
        X.strokeStyle = palette.trim;
        X.lineWidth = 1.8;
        X.strokeRect(sx + 6, sy + 8, bw.w - 12, bw.h - 14);
        X.beginPath();
        X.moveTo(sx + bw.w * 0.5, sy + 10);
        X.lineTo(sx + bw.w * 0.5, baseY - 6);
        X.stroke();
      }

      // Vulnerability sigil glow in center
      const cx = sx + bw.w * 0.5;
      const cy = sy + bw.h * 0.5;
      const sigilCol =
        bw.kind === 'dash'
          ? '#7fe8ff'
          : bw.kind === 'bow'
            ? '#9be8ff'
            : bw.kind === 'heavy'
              ? '#ff9d42'
              : '#ffd874';
      const pulse = 0.45 + 0.35 * Math.sin(rc.tick * 0.1 + bw.seed);
      this.glow(cx, cy, 26, bw.kind === 'dash' ? `rgba(127,232,255,${(pulse * 0.5).toFixed(2)})` : `rgba(255,195,95,${(pulse * 0.45).toFixed(2)})`);

      X.strokeStyle = sigilCol;
      X.lineWidth = 2;
      X.beginPath();
      if (bw.kind === 'bow') {
        X.moveTo(cx, cy - 12);
        X.lineTo(cx + 9, cy);
        X.lineTo(cx, cy + 12);
        X.lineTo(cx - 9, cy);
        X.closePath();
      } else {
        X.arc(cx, cy, 11, 0, Math.PI * 2);
      }
      X.stroke();

      // Progressive crack lines for stage 1 & stage 2
      if (bw.stage >= 1) {
        X.strokeStyle = bw.stage >= 2 ? sigilCol : 'rgba(24, 12, 16, 0.8)';
        X.lineWidth = bw.stage >= 2 ? 2.4 : 1.7;
        const lines = bw.stage >= 2 ? 4 : 2;
        for (let i = 0; i < lines; i++) {
          const y0 = sy + bw.h * (0.2 + i * 0.2);
          X.beginPath();
          X.moveTo(sx + 4, y0);
          X.lineTo(cx - 4 + (i % 2) * 8, y0 - 8);
          X.lineTo(sx + bw.w - 4, y0 + 5);
          X.stroke();
        }
      }

      // Nearby subtle hint label
      const distToHero = Math.abs(rc.P.x + 12 - (bw.x + bw.w * 0.5));
      if (distToHero < 210) {
        const hint =
          this.activeLang === 'en'
            ? bw.kind === 'dash'
              ? 'Dash / Heavy'
              : bw.kind === 'bow'
                ? 'Arrow / Heavy'
                : bw.kind === 'stone_door'
                  ? 'Break Gate'
                  : 'Heavy / Gurz'
            : bw.kind === 'dash'
              ? 'یورش / ضربه سنگین'
              : bw.kind === 'bow'
                ? 'تیر / ضربه سنگین'
                : bw.kind === 'stone_door'
                  ? 'در سنگی (بشکن)'
                  : 'گرز / ضربه سنگین';
        this.txt(hint, cx, sy - 14 + Math.sin(rc.tick * 0.08) * 2, 11.5, sigilCol);
      }
      X.restore();
    }
  }

  private drawDebris(rc: RenderContextState): void {
    const list = rc.debris;
    if (!list || list.length === 0) return;
    const X = this.X;
    X.save();
    X.lineWidth = 1.1;
    for (let i = 0; i < list.length; i++) {
      const d = list[i];
      const sx = d.x - rc.cam;
      if (sx < -60 - this.cullPadX || sx > W + 60 + this.cullPadX) continue;
      const alpha = Math.min(1, d.life / 28);
      if (alpha <= 0.02) continue;

      X.save();
      X.globalAlpha = alpha;
      X.translate(sx, d.y);
      X.rotate(d.rot);

      const hw = d.w * 0.5;
      const hh = d.h * 0.5;
      // Fast halo without expensive per-debris canvas shadowBlur
      if (d.glowColor && !d.settled) {
        X.globalAlpha = alpha * 0.32;
        X.fillStyle = d.glowColor;
        X.fillRect(-hw - 2.5, -hh - 2.5, d.w + 5, d.h + 5);
        X.globalAlpha = alpha;
      }

      X.fillStyle = d.color;
      if (d.shape === 'shard') {
        X.beginPath();
        X.moveTo(-hw, hh);
        X.lineTo(-hw * 0.3, -hh);
        X.lineTo(hw, -hh * 0.4);
        X.lineTo(hw * 0.6, hh);
        X.closePath();
        X.fill();
        X.strokeStyle = d.edgeColor;
        X.stroke();
      } else if (d.shape === 'splinter') {
        X.beginPath();
        X.moveTo(-hw, 0);
        X.lineTo(-hw * 0.2, -hh);
        X.lineTo(hw, -hh * 0.3);
        X.lineTo(hw * 0.4, hh);
        X.closePath();
        X.fill();
      } else {
        X.fillRect(-hw, -hh, d.w, d.h);
        X.fillStyle = d.shadeColor;
        X.fillRect(-hw, hh * 0.2, d.w, hh * 0.8);
        X.strokeStyle = d.edgeColor;
        X.strokeRect(-hw, -hh, d.w, d.h);
      }

      X.restore();
    }
    X.restore();
  }

  private drawCollapsibleColumns(rc: RenderContextState): void {
    const X = this.X;
    for (const cc of rc.collapsibleColumns) {
      const baseY = cc.y + cc.h;
      const pivotX = cc.fallDir > 0 ? cc.x + cc.w - rc.cam : cc.x - rc.cam;
      if (pivotX < -360 || pivotX > W + 360) continue;

      X.save();
      const jitterX = cc.shake > 0 ? Math.sin(rc.tick * 1.9) * cc.shake * 0.45 : 0;

      // Stepped Persepolis limestone pedestal base
      const pedG = X.createLinearGradient(0, baseY - 12, 0, baseY);
      pedG.addColorStop(0, cc.flash > 0 ? '#fff2cc' : '#9c7848');
      pedG.addColorStop(1, cc.flash > 0 ? '#ffe4a2' : '#573d21');
      X.fillStyle = pedG;
      X.fillRect(cc.x - 10 - rc.cam + jitterX, baseY - 12, cc.w + 20, 12);
      X.strokeStyle = '#2d1a0e';
      X.lineWidth = 1.5;
      X.strokeRect(cc.x - 10 - rc.cam + jitterX, baseY - 12, cc.w + 20, 12);

      // Physical gravity-accelerated topple with subtle stone rebound on chasm lip
      const p = cc.collapsed ? Math.max(0, Math.min(1, cc.collapseProgress)) : 0;
      const fallFactor =
        p < 0.92
          ? Math.pow(p / 0.92, 2.2)
          : 1 - Math.sin(((p - 0.92) / 0.08) * Math.PI) * 0.028;
      const angle = fallFactor * cc.fallDir * (Math.PI * 0.5);

      // Sheared stone stump left atop pedestal once column breaks loose
      if (cc.collapsed && p > 0.05) {
        X.fillStyle = '#7c5c36';
        X.beginPath();
        X.moveTo(cc.x - rc.cam + 2, baseY - 12);
        X.lineTo(cc.x - rc.cam + 6, baseY - 26);
        X.lineTo(cc.x - rc.cam + cc.w * 0.48, baseY - 19);
        X.lineTo(cc.x - rc.cam + cc.w - 7, baseY - 29);
        X.lineTo(cc.x - rc.cam + cc.w - 2, baseY - 12);
        X.closePath();
        X.fill();
        X.strokeStyle = '#2d1a0e';
        X.lineWidth = 1.2;
        X.stroke();
      }

      // Sink pivot smoothly as column settles so top walking surface aligns 1:1 with cc.bridgeSolid (baseY - 6)
      const settleSinkY = fallFactor * (cc.w - 6);

      X.save();
      X.translate(pivotX + jitterX, baseY + settleSinkY);
      X.rotate(angle);

      const drawX = cc.fallDir > 0 ? -cc.w : 0;
      // True column length ALWAYS equals cc.h — zero artificial stretching!
      const shaftLen = cc.h;
      const sg = X.createLinearGradient(drawX, 0, drawX + cc.w, 0);
      if (cc.flash > 0) {
        sg.addColorStop(0, '#fff7dc');
        sg.addColorStop(1, '#ffe4a2');
      } else {
        sg.addColorStop(0, '#5a3f22');
        sg.addColorStop(0.28, '#c8a66a');
        sg.addColorStop(0.55, '#e2c58a');
        sg.addColorStop(0.82, '#9a7340');
        sg.addColorStop(1, '#473019');
      }

      X.fillStyle = sg;
      X.fillRect(drawX, -shaftLen, cc.w, shaftLen);
      X.strokeStyle = '#25150b';
      X.lineWidth = 1.6;
      X.strokeRect(drawX, -shaftLen, cc.w, shaftLen);

      // Vertical stone fluting grooves + subtle masonry ring bands
      X.strokeStyle = 'rgba(34, 18, 8, 0.4)';
      X.lineWidth = 1.3;
      for (let fl = 7; fl < cc.w - 4; fl += 7) {
        X.beginPath();
        X.moveTo(drawX + fl, -10);
        X.lineTo(drawX + fl, -shaftLen + 18);
        X.stroke();
      }
      for (let band = 44; band < shaftLen - 28; band += 52) {
        X.fillStyle = 'rgba(28, 14, 6, 0.25)';
        X.fillRect(drawX + 1, -band, cc.w - 2, 3);
      }

      // Carved Persepolis capital / bronze-lapis crown
      X.fillStyle = '#cfa045';
      X.fillRect(drawX - 5, -shaftLen - 12, cc.w + 10, 13);
      X.strokeStyle = '#3a220c';
      X.lineWidth = 1.2;
      X.strokeRect(drawX - 5, -shaftLen - 12, cc.w + 10, 13);
      X.fillStyle = '#22458f';
      X.fillRect(drawX - 2, -shaftLen - 16, cc.w + 4, 4);

      if (!cc.collapsed) {
        // Luminous gold-amber stress fracture along base indicating it can be toppled
        X.strokeStyle = '#ffd66b';
        X.lineWidth = 2.2;
        X.beginPath();
        X.moveTo(drawX + 3, -36);
        X.lineTo(drawX + cc.w * 0.56, -50);
        X.lineTo(drawX + cc.w * 0.34, -64);
        X.lineTo(drawX + cc.w - 3, -80);
        X.stroke();
        this.glow(drawX + cc.w * 0.5, -56, 24, 'rgba(255, 210, 90, 0.34)');
      }
      X.restore();

      if (!cc.collapsed && Math.abs(rc.P.x + 12 - (cc.x + cc.w * 0.5)) < 175) {
        this.txt(
          this.activeLang === 'en'
            ? 'Bridge Column (Strike to topple!)'
            : 'ستون پل‌ساز (ضربه بزن تا پل شود!)',
          cc.x + cc.w * 0.5 - rc.cam,
          Math.max(46, cc.y + 42) + Math.sin(rc.tick * 0.08) * 2,
          12,
          '#ffe27a'
        );
      }
      X.restore();
    }
  }

  private getGateBiomePalette(th: number): {
    stoneDark: string;
    stoneMid: string;
    stoneLight: string;
    frieze: string;
    trim: string;
  } {
    if (th === 1) {
      return {
        stoneDark: '#233856',
        stoneMid: '#51739e',
        stoneLight: '#a9cce8',
        frieze: '#204d82',
        trim: '#bfe8ff',
      };
    }
    if (th === 2) {
      return {
        stoneDark: '#22382a',
        stoneMid: '#496b4d',
        stoneLight: '#89ae79',
        frieze: '#215442',
        trim: '#d6b35a',
      };
    }
    if (th === 3) {
      return {
        stoneDark: '#4a2e1e',
        stoneMid: '#8c623d',
        stoneLight: '#cf9e67',
        frieze: '#25437c',
        trim: '#f0c458',
      };
    }
    if (th === 4) {
      return {
        stoneDark: '#331919',
        stoneMid: '#683931',
        stoneLight: '#9e6250',
        frieze: '#4e1d1d',
        trim: '#ff9b4a',
      };
    }
    if (th === 5) {
      return {
        stoneDark: '#2b2d42',
        stoneMid: '#5c627e',
        stoneLight: '#98a2c2',
        frieze: '#243e78',
        trim: '#e8bf5c',
      };
    }
    if (th === 6) {
      return {
        stoneDark: '#291a40',
        stoneMid: '#5a3d7e',
        stoneLight: '#9672bd',
        frieze: '#23458c',
        trim: '#f4c654',
      };
    }
    return {
      stoneDark: '#462c20',
      stoneMid: '#8a623c',
      stoneLight: '#cca46b',
      frieze: '#22458f',
      trim: '#f0c25a',
    };
  }

  /**
   * Draws a cohesive 3/4 angled 2.5D carved Persian pointed-arch gateway.
   * Left near pier & foreground arch rim render in 'front' pass over the hero;
   * right far pier, threshold, inner soffit vault, and gate interior render in 'back' pass behind the hero.
   */
  private drawPersian25DArchFrame(
    x: number,
    y: number,
    rc: RenderContextState,
    pass: 'back' | 'front',
    opts: {
      halfSpan: number;
      pierW: number;
      springH: number;
      archH: number;
      accentColor: string;
      drawInteriorBack?: (geom: {
        nx: number;
        ny: number;
        fx: number;
        fy: number;
        springH: number;
        archH: number;
        midX: number;
        midY: number;
        clipArchPath: () => void;
      }) => void;
      drawFrontDecor?: (geom: {
        nx: number;
        ny: number;
        fx: number;
        fy: number;
        springH: number;
        archH: number;
        midX: number;
        midY: number;
      }) => void;
    }
  ): void {
    const X = this.X;
    const th = LEVELS[rc.lv]?.th ?? 0;
    const pal = this.getGateBiomePalette(th);
    const { halfSpan, pierW, springH, archH, accentColor } = opts;

    // 3/4 oblique gateway baseline: near-left jamb slightly closer/lower, far-right jamb recessed back/higher
    const tiltX = halfSpan; // e.g., 26..30px
    const tiltY = 7; // subtle 3/4 oblique rise from near-left (+7) to far-right (-7)
    const nx = x - tiltX;
    const ny = y + tiltY;
    const fx = x + tiltX;
    const fy = y - tiltY;
    const midX = x;
    const midY = y;

    // Inner opening points along angled doorway
    const inL = nx + pierW * 0.45;
    const inLy = ny - 2;
    const inR = fx - pierW * 0.45;
    const inRy = fy + 2;
    const crownY = midY - archH;
    const soffitDepthX = 11;
    const soffitDepthY = -5;
    const topWallH = archH + 22;

    const traceArchInteriorPath = () => {
      X.beginPath();
      X.moveTo(inL, inLy);
      X.lineTo(inL, inLy - springH);
      X.quadraticCurveTo(inL + 2, crownY + 4, midX, crownY);
      X.quadraticCurveTo(inR - 2, crownY - 2, inR, inRy - springH);
      X.lineTo(inR, inRy);
      X.closePath();
    };

    const drawCarvedPier = (px: number, py: number, isNear: boolean) => {
      const hw = pierW * 0.5;
      const colTop = py - springH;
      const g = X.createLinearGradient(px - hw, 0, px + hw, 0);
      g.addColorStop(0, pal.stoneDark);
      g.addColorStop(0.35, pal.stoneLight);
      g.addColorStop(0.78, pal.stoneMid);
      g.addColorStop(1, pal.stoneDark);

      // Stepped Achaemenid stone plinth base
      X.fillStyle = pal.stoneDark;
      X.fillRect(px - hw - 3, py - 8, pierW + 6, 8);
      X.fillStyle = pal.stoneMid;
      X.fillRect(px - hw - 1.5, py - 14, pierW + 3, 6);

      // Main ashlar shaft
      X.fillStyle = g;
      X.fillRect(px - hw, colTop, pierW, springH - 14);

      // Oblique 3D inner jamb reveal face showing genuine stone wall depth
      if (isNear) {
        X.fillStyle = pal.stoneDark;
        X.beginPath();
        X.moveTo(px + hw, colTop);
        X.lineTo(px + hw + soffitDepthX * 0.72, colTop + soffitDepthY * 0.72);
        X.lineTo(px + hw + soffitDepthX * 0.72, py + soffitDepthY * 0.72);
        X.lineTo(px + hw, py);
        X.closePath();
        X.fill();
      }

      // Vertical Persepolis fluting + ashlar block mortar joints
      X.strokeStyle = 'rgba(14, 6, 20, 0.34)';
      X.lineWidth = 1.1;
      for (let fxOff = -hw + 4; fxOff <= hw - 4; fxOff += 4) {
        X.beginPath();
        X.moveTo(px + fxOff, colTop + 12);
        X.lineTo(px + fxOff, py - 16);
        X.stroke();
      }
      for (let by = colTop + 26; by < py - 18; by += 26) {
        X.beginPath();
        X.moveTo(px - hw + 1, by);
        X.lineTo(px + hw - 1, by);
        X.stroke();
      }

      X.strokeStyle = 'rgba(14, 6, 20, 0.7)';
      X.lineWidth = 1.3;
      X.strokeRect(px - hw, colTop, pierW, springH - 14);

      // Carved stone & lapis capital at arch spring
      X.fillStyle = pal.frieze;
      X.fillRect(px - hw - 1, colTop - 4, pierW + 2, 4);
      X.fillStyle = pal.stoneLight;
      X.fillRect(px - hw - 2.5, colTop - 10, pierW + 5, 6);
      X.fillStyle = accentColor;
      X.fillRect(px - hw - 2, colTop - 11, pierW + 4, 2);
    };

    if (pass === 'back') {
      // 1. Angled stone threshold sill under hero's feet
      X.fillStyle = pal.stoneDark;
      X.beginPath();
      X.moveTo(nx - pierW * 0.65, ny + 2);
      X.lineTo(fx + pierW * 0.65, fy + 2);
      X.lineTo(fx + pierW * 0.65 + 8, fy - 4);
      X.lineTo(nx - pierW * 0.65 + 8, ny - 4);
      X.closePath();
      X.fill();
      X.strokeStyle = accentColor;
      X.globalAlpha = 0.45;
      X.lineWidth = 1.4;
      X.beginPath();
      X.moveTo(nx - pierW * 0.5, ny - 1);
      X.lineTo(fx + pierW * 0.5, fy - 1);
      X.stroke();
      X.globalAlpha = 1;

      // 2. Far-right recessed jamb pier (behind hero)
      drawCarvedPier(fx, fy, false);

      // 3. Recessed 3D inner vault soffit curving from near pier over apex to far pier
      X.fillStyle = pal.stoneDark;
      X.beginPath();
      X.moveTo(inL, inLy - springH);
      X.quadraticCurveTo(inL + 2, crownY + 4, midX, crownY);
      X.quadraticCurveTo(inR - 2, crownY - 2, inR, inRy - springH);
      X.lineTo(inR + soffitDepthX, inRy - springH + soffitDepthY);
      X.quadraticCurveTo(inR - 2 + soffitDepthX, crownY - 2 + soffitDepthY, midX + soffitDepthX, crownY + soffitDepthY);
      X.quadraticCurveTo(inL + 2 + soffitDepthX, crownY + 4 + soffitDepthY, inL + soffitDepthX, inLy - springH + soffitDepthY);
      X.closePath();
      X.fill();

      // 4. Gate interior visual (portcullis, astral portal, or golden veil) clipped cleanly inside pointed arch
      if (opts.drawInteriorBack) {
        opts.drawInteriorBack({
          nx,
          ny,
          fx,
          fy,
          springH,
          archH,
          midX,
          midY,
          clipArchPath: traceArchInteriorPath,
        });
      }
    } else {
      // FRONT PASS: Hero walks cleanly inside/behind foreground arch!
      // 1. Near-left carved jamb pier
      drawCarvedPier(nx, ny, true);

      // 2. Angled pointed-arch stone spandrel & Persepolis cornice spanning near -> far
      const outerL = nx - pierW * 0.58;
      const outerR = fx + pierW * 0.58;
      const topL = ny - topWallH;
      const topR = fy - topWallH;
      const roofDepthX = 11;
      const roofDepthY = -6;

      // Top 3D beveled stone roof slab connecting neatly to rear cornice
      X.fillStyle = pal.stoneLight;
      X.beginPath();
      X.moveTo(outerL - 3, topL);
      X.lineTo(outerR + 3, topR);
      X.lineTo(outerR + 3 + roofDepthX, topR + roofDepthY);
      X.lineTo(outerL - 3 + roofDepthX, topL + roofDepthY);
      X.closePath();
      X.fill();

      // Front carved spandrel block with pointed arch cutout (evenodd)
      const spandrelG = X.createLinearGradient(0, Math.min(topL, topR), 0, Math.max(ny - springH, fy - springH));
      spandrelG.addColorStop(0, pal.stoneLight);
      spandrelG.addColorStop(0.45, pal.stoneMid);
      spandrelG.addColorStop(1, pal.stoneDark);
      X.fillStyle = spandrelG;
      X.beginPath();
      X.moveTo(outerL, topL);
      X.lineTo(outerR, topR);
      X.lineTo(outerR, fy - springH);
      X.lineTo(inR, inRy - springH);
      X.quadraticCurveTo(inR - 2, crownY - 2, midX, crownY);
      X.quadraticCurveTo(inL + 2, crownY + 4, inL, inLy - springH);
      X.lineTo(outerL, ny - springH);
      X.closePath();
      X.fill();

      // Royal lapis lazuli frieze band & gold rosette accents following the angled crown
      X.fillStyle = pal.frieze;
      X.beginPath();
      X.moveTo(outerL - 2, topL + 5);
      X.lineTo(outerR + 2, topR + 5);
      X.lineTo(outerR + 2, topR + 13);
      X.lineTo(outerL - 2, topL + 13);
      X.closePath();
      X.fill();

      X.fillStyle = accentColor;
      for (let t = 0.12; t <= 0.88; t += 0.19) {
        const rx = outerL + (outerR - outerL) * t;
        const ry = topL + (topR - topL) * t + 7.5;
        X.fillRect(rx - 2, ry, 4, 3);
      }

      // Subtle chiseled arch molding along pointed arch rim
      X.strokeStyle = accentColor;
      X.globalAlpha = 0.72;
      X.lineWidth = 1.8;
      X.beginPath();
      X.moveTo(inL, inLy - springH);
      X.quadraticCurveTo(inL + 2, crownY + 4, midX, crownY);
      X.quadraticCurveTo(inR - 2, crownY - 2, inR, inRy - springH);
      X.stroke();
      X.globalAlpha = 1;

      // Stepped Persepolis stone cornice cap & modest crenellations
      X.fillStyle = pal.stoneMid;
      X.beginPath();
      X.moveTo(outerL - 3, topL);
      X.lineTo(outerR + 3, topR);
      X.lineTo(outerR + 3, topR + 5);
      X.lineTo(outerL - 3, topL + 5);
      X.closePath();
      X.fill();
      X.strokeStyle = 'rgba(14, 6, 20, 0.72)';
      X.lineWidth = 1.2;
      X.stroke();

      for (const t of [0.16, 0.5, 0.84]) {
        const mx = outerL + (outerR - outerL) * t;
        const my = topL + (topR - topL) * t + roofDepthY * 0.35;
        X.fillStyle = pal.stoneLight;
        X.fillRect(mx - 5, my - 6, 10, 6);
        X.fillStyle = pal.stoneMid;
        X.fillRect(mx - 3, my - 10, 6, 4);
      }

      if (opts.drawFrontDecor) {
        opts.drawFrontDecor({ nx, ny, fx, fy, springH, archH, midX, midY });
      }
    }
  }

  private drawPuzzleGate(rc: RenderContextState, pass: 'back' | 'front' = 'back'): void {
    const pg = rc.puzzleGate;
    if (!pg) return;
    const X = this.X;
    const x = pg.x - rc.cam;
    if (x < -190 - this.cullPadX || x > W + 190 + this.cullPadX) return;
    const y = getGroundYAt(rc.S, pg.x);
    const pulse = Math.sin(rc.tick * 0.07) * 0.5 + 0.5;
    const accent = pg.solved ? '#6dffb8' : '#7fe8ff';

    X.save();
    this.drawPersian25DArchFrame(x, y, rc, pass, {
      halfSpan: 28,
      pierW: 16,
      springH: 104,
      archH: 142,
      accentColor: accent,
      drawInteriorBack: ({ midX, midY, clipArchPath }) => {
        X.save();
        clipArchPath();
        X.fillStyle = 'rgba(18, 12, 34, 0.72)';
        X.fillRect(midX - 38, midY - 150, 76, 160);

        // Swirling 2.5D astral seal vortex inside pointed arch
        X.save();
        X.translate(midX, midY - 72);
        X.transform(1, -0.14, 0, 1, 0, 0);
        const vortex = X.createRadialGradient(0, 0, 3, 0, 0, 42);
        vortex.addColorStop(0, '#ffffff');
        vortex.addColorStop(0.35, pg.solved ? 'rgba(91,232,168,0.58)' : 'rgba(127,232,255,0.75)');
        vortex.addColorStop(1, 'rgba(70,35,140,0)');
        X.fillStyle = vortex;
        X.beginPath();
        X.ellipse(0, 0, 24, 54, 0, 0, Math.PI * 2);
        X.fill();

        X.rotate(rc.tick * 0.025);
        X.strokeStyle = pg.solved ? '#a8ffd6' : '#ffe27a';
        X.lineWidth = 1.8;
        X.strokeRect(-11, -11, 22, 22);
        X.rotate(Math.PI / 4);
        X.strokeStyle = accent;
        X.strokeRect(-9, -9, 18, 18);
        X.restore();
        X.restore();

        // Thin vertical mystic tether behind front pier if locked
        if (!pg.solved) {
          const bx = pg.x + 34 - rc.cam;
          const bg = X.createLinearGradient(bx, 0, bx + 14, 0);
          bg.addColorStop(0, 'rgba(127,232,255,0.06)');
          bg.addColorStop(0.5, `rgba(127,232,255,${(0.24 + pulse * 0.2).toFixed(2)})`);
          bg.addColorStop(1, 'rgba(127,232,255,0.06)');
          X.fillStyle = bg;
          X.fillRect(bx, y - 205, 14, 205);
          X.strokeStyle = '#7fe8ff';
          X.lineWidth = 1.4;
          X.setLineDash([7, 5]);
          X.beginPath();
          X.moveTo(bx + 7, y - 200);
          X.lineTo(bx + 7, y);
          X.stroke();
          X.setLineDash([]);
        }
        this.Lt.push([x, y - 74, 200, pg.solved ? 95 : 130, 232, 255, 0.88]);
      },
      drawFrontDecor: () => {
        const pgLabel = pg.solved
          ? this.activeLang === 'en'
            ? `✦ ${pg.title} (Unlocked)`
            : `✦ ${pg.title} (گشوده شد)`
          : this.activeLang === 'en'
            ? `◆ Seal Gate: ${pg.title}`
            : `◆ دروازه سه‌بعدی: ${pg.title}`;
        this.txt(pgLabel, x, y - 196 + Math.sin(rc.tick * 0.08) * 2, 12.5, pg.solved ? '#88ffbe' : '#ffe27a');
        this.txt(pg.difficultyLabel, x, y - 179, 11, '#9ceeff');
      },
    });
    X.restore();
  }

  private drawExitPortalGate(rc: RenderContextState, pass: 'back' | 'front'): void {
    const lv = LEVELS[rc.lv];
    if (!lv) return;
    const X = this.X;
    const axWorld = lv.ax || 4000;
    const x = axWorld - rc.cam;
    if (x < -220 - this.cullPadX || x > W + 220 + this.cullPadX) return;
    const y = getGroundYAt(rc.S, axWorld);
    const th = lv.th ?? 0;
    const tm = this.getTheme(rc.lv);
    const open = Boolean(rc.okToExit);
    const pulse = 0.5 + 0.5 * Math.sin(rc.tick * 0.08);
    const accent = open ? '#ffe27a' : '#8e9ab6';

    X.save();
    this.drawPersian25DArchFrame(x, y, rc, pass, {
      halfSpan: 31,
      pierW: 17,
      springH: 118,
      archH: 162,
      accentColor: accent,
      drawInteriorBack: ({ midX, midY, clipArchPath }) => {
        X.save();
        clipArchPath();
        X.fillStyle = open ? 'rgba(34, 22, 48, 0.58)' : 'rgba(18, 12, 28, 0.68)';
        X.fillRect(midX - 38, midY - 170, 76, 180);
        if (open) {
          const pg = X.createLinearGradient(midX, midY - 160, midX, midY);
          pg.addColorStop(0, `rgba(255,232,140,${(0.45 + pulse * 0.18).toFixed(2)})`);
          pg.addColorStop(0.55, `rgba(127,232,255,${(0.28 + pulse * 0.14).toFixed(2)})`);
          pg.addColorStop(1, 'rgba(255,215,120,0.08)');
          X.fillStyle = pg;
          X.fillRect(midX - 34, midY - 165, 68, 172);
        }
        X.restore();
        if (open) {
          this.glow(midX, midY - 82, 82, 'rgba(255,220,120,0.28)');
        }
        this.drawBiomeBrazier(x + 42, y - 2, th, 'exit', open, rc.tick, axWorld * 0.01);
        if (tm.sim && open) this.drawSimorgh(x + 8, y - 216, rc.tick);
      },
    });
    X.restore();
  }

  private drawCombatGates(rc: RenderContextState, pass: 'back' | 'front' = 'back'): void {
    const gates = rc.combatGates;
    if (!gates || gates.length === 0) return;
    const X = this.X;
    const th = LEVELS[rc.lv]?.th ?? 0;
    const pal = this.getGateBiomePalette(th);
    const pulse = Math.sin(rc.tick * 0.09) * 0.5 + 0.5;

    for (const cg of gates) {
      const x = cg.x - rc.cam;
      if (x < -240 - this.cullPadX || x > W + 240 + this.cullPadX) continue;
      const y = cg.y;
      const openRatio = cg.unlocked ? Math.min(1, cg.unlockAnim) : 0;
      const gateLift = openRatio * 158;
      const accent = cg.unlocked ? '#70f2b0' : pal.trim;

      X.save();
      if (pass === 'back' && !cg.unlocked) {
        // Arena perimeter threshold tether & marker obelisk
        const axMin = cg.arenaMinX - rc.cam;
        const axMax = cg.arenaMaxX - rc.cam;
        if (axMax > -60 && axMin < W + 60) {
          X.save();
          const floorG = X.createLinearGradient(axMin, y - 3, axMax, y - 3);
          floorG.addColorStop(0, `rgba(255,140,65,${(0.42 + pulse * 0.25).toFixed(2)})`);
          floorG.addColorStop(0.5, `rgba(255,95,45,${(0.16 + pulse * 0.16).toFixed(2)})`);
          floorG.addColorStop(1, `rgba(255,140,65,${(0.5 + pulse * 0.25).toFixed(2)})`);
          X.strokeStyle = floorG;
          X.lineWidth = 2;
          X.setLineDash([9, 7]);
          X.beginPath();
          X.moveTo(axMin, y - 2);
          X.lineTo(axMax, y - 2);
          X.stroke();
          X.setLineDash([]);

          X.fillStyle = pal.stoneDark;
          X.beginPath();
          X.moveTo(axMin - 5, y);
          X.lineTo(axMin - 3, y - 34);
          X.lineTo(axMin, y - 42);
          X.lineTo(axMin + 3, y - 34);
          X.lineTo(axMin + 5, y);
          X.closePath();
          X.fill();
          X.fillStyle = `rgba(255,145,65,${(0.65 + pulse * 0.35).toFixed(2)})`;
          X.fillRect(axMin - 1.5, y - 28, 3, 14);
          X.restore();
        }
      }

      this.drawPersian25DArchFrame(x, y, rc, pass, {
        halfSpan: 28,
        pierW: 16,
        springH: 120,
        archH: 164,
        accentColor: accent,
        drawInteriorBack: ({ midX, midY, clipArchPath }) => {
          X.save();
          clipArchPath();
          X.fillStyle = cg.unlocked ? 'rgba(40, 120, 90, 0.16)' : 'rgba(18, 8, 22, 0.64)';
          X.fillRect(midX - 38, midY - 172, 76, 182);

          // Sliding Iron & Bronze Portcullis inside angled arch opening
          const grilleVisibleH = Math.max(0, 162 - gateLift);
          if (grilleVisibleH > 4) {
            if (!cg.unlocked) {
              const veilG = X.createLinearGradient(midX - 24, 0, midX + 24, 0);
              veilG.addColorStop(0, 'rgba(255,60,35,0.06)');
              veilG.addColorStop(0.5, `rgba(255,88,42,${(0.24 + pulse * 0.18).toFixed(2)})`);
              veilG.addColorStop(1, 'rgba(255,60,35,0.06)');
              X.fillStyle = veilG;
              X.fillRect(midX - 28, midY - 170, 56, 178);
            }

            const portTop = midY - 166 - gateLift;
            const portBot = midY - gateLift;
            for (const vxOff of [-15, -7, 1, 9, 17]) {
              X.fillStyle = '#2d1e26';
              X.fillRect(midX + vxOff - 1.5, portTop, 3, 166);
              X.fillStyle = cg.unlocked ? '#88ffbe' : '#b87a3d';
              X.fillRect(midX + vxOff - 0.5, portTop, 1, 162);
              X.fillStyle = '#e0e7f2';
              X.beginPath();
              X.moveTo(midX + vxOff - 2.3, portBot - 9);
              X.lineTo(midX + vxOff + 2.3, portBot - 9);
              X.lineTo(midX + vxOff, portBot);
              X.closePath();
              X.fill();
            }
            for (let by = portBot - 32; by >= portTop + 18; by -= 36) {
              X.fillStyle = '#38202c';
              X.fillRect(midX - 24, by - 3, 48, 6);
              X.fillStyle = cg.unlocked
                ? 'rgba(130,255,190,0.85)'
                : `rgba(255,148,64,${(0.65 + pulse * 0.35).toFixed(2)})`;
              X.fillRect(midX - 22, by - 1, 44, 2);
            }
          }

          if (cg.unlocked) {
            const passG = X.createLinearGradient(0, midY - 160, 0, midY);
            passG.addColorStop(0, 'rgba(110,255,180,0.22)');
            passG.addColorStop(1, 'rgba(110,255,180,0.03)');
            X.fillStyle = passG;
            X.fillRect(midX - 28, midY - 160, 56, 166);
          }
          X.restore();
        },
        drawFrontDecor: ({ nx, ny }) => {
          // Warm hanging bronze lantern mounted cleanly on the near pier
          const lx = nx - 13;
          const ly = ny - 102;
          X.strokeStyle = pal.trim;
          X.lineWidth = 1.8;
          X.beginPath();
          X.moveTo(nx - 7, ny - 114);
          X.lineTo(lx, ny - 114);
          X.lineTo(lx, ly - 3);
          X.stroke();
          X.fillStyle = '#291a16';
          X.beginPath();
          X.moveTo(lx - 5, ly - 3);
          X.lineTo(lx + 5, ly - 3);
          X.lineTo(lx + 3.5, ly + 6);
          X.lineTo(lx - 3.5, ly + 6);
          X.closePath();
          X.fill();
          const flameCol = cg.unlocked ? '#6dffb8' : '#ff7b38';
          const flameGlow = cg.unlocked ? 'rgba(90,255,175,0.42)' : 'rgba(255,120,45,0.46)';
          this.glow(lx, ly - 6, 20 + pulse * 5, flameGlow);
          X.fillStyle = flameCol;
          X.beginPath();
          X.ellipse(lx, ly - 7, 3.2, 5.5 + pulse * 1.4, 0, 0, Math.PI * 2);
          X.fill();

          if (!cg.unlocked) {
            const sy = y - 86;
            X.save();
            X.translate(x, sy);
            X.save();
            X.rotate(rc.tick * 0.025);
            X.fillStyle = '#220c1b';
            X.strokeStyle = '#ff8a3d';
            X.lineWidth = 2;
            for (let r = 0; r < 2; r++) {
              X.save();
              X.rotate((r * Math.PI) / 4);
              X.fillRect(-12, -12, 24, 24);
              X.strokeRect(-12, -12, 24, 24);
              X.restore();
            }
            X.restore();
            X.fillStyle = '#331224';
            X.beginPath();
            X.arc(0, 0, 10, 0, Math.PI * 2);
            X.fill();
            X.strokeStyle = '#ffd26a';
            X.lineWidth = 1.8;
            X.stroke();
            X.strokeStyle = '#fff0b8';
            X.lineWidth = 2;
            X.beginPath();
            X.moveTo(-5.5, 5.5);
            X.lineTo(5.5, -5.5);
            X.moveTo(-5.5, -5.5);
            X.lineTo(5.5, 5.5);
            X.stroke();
            X.restore();

            this.Lt.push([x, y - 86, 210, 255, 115, 62, 0.85]);
            const rem = cg.remainingEnemies ?? 0;
            const totalG = cg.totalEnemies ?? rem;
            this.txt(`⚔ ${cg.title}`, x, y - 224 + Math.sin(rc.tick * 0.08) * 2, 12.5, '#ffe08a');
            this.txt(
              this.activeLang === 'en'
                ? `Defeat all guardians to open (${rem} of ${totalG})`
                : `برای گشودن دروازه دشمنان را شکست ده (${rem} از ${totalG})`,
              x,
              y - 207,
              11,
              '#ff9b7a'
            );
          } else {
            if (openRatio < 1) {
              X.save();
              X.globalCompositeOperation = 'lighter';
              X.strokeStyle = `rgba(127,232,168,${((1 - openRatio) * 0.9).toFixed(2)})`;
              X.lineWidth = 3;
              X.beginPath();
              X.arc(x, y - 86, 16 + openRatio * 48, 0, Math.PI * 2);
              X.stroke();
              X.restore();
            }
            this.Lt.push([x, y - 86, 165, 110, 245, 180, 0.54]);
            this.txt(
              this.activeLang === 'en' ? `✦ ${cg.title} Unlocked` : `✦ ${cg.title} گشوده شد`,
              x,
              y - 216,
              12,
              '#88ffbe'
            );
          }
        },
      });
      X.restore();
    }
  }

  private findCeilingAnchorY(S: number[][], wx: number, fromY: number): number {
    let bestBottom = -28;
    for (let i = 0; i < S.length; i++) {
      const s = S[i];
      if (s.length !== 4) continue;
      if (wx >= s[0] - 4 && wx <= s[0] + s[2] + 4 && s[1] + s[3] <= fromY - 6) {
        if (s[1] + s[3] > bestBottom) {
          bestBottom = s[1] + s[3];
        }
      }
    }
    return bestBottom;
  }

  private drawChainLinks(x: number, yStart: number, yEnd: number, col = '#6d5e58', hi = '#cfa652'): void {
    const X = this.X;
    const topY = Math.min(yStart, yEnd);
    const botY = Math.max(yStart, yEnd);
    if (botY - topY < 6) return;
    X.strokeStyle = col;
    X.lineWidth = 3;
    X.beginPath();
    X.moveTo(x, topY);
    X.lineTo(x, botY);
    X.stroke();
    X.strokeStyle = hi;
    X.lineWidth = 1.4;
    for (let cy = botY - 6; cy > topY + 2; cy -= 9) {
      X.beginPath();
      X.ellipse(x, cy, 2.2, 3.6, 0, 0, Math.PI * 2);
      X.stroke();
    }
  }

  private drawTraversalStructures(rc: RenderContextState): void {
    const X = this.X;
    const th = LEVELS[rc.lv]?.th ?? 0;
    const pal = this.getGateBiomePalette(th);
    const tick = rc.tick;

    // 1. Ladders (نردبان‌های چوبی و مفرغی کاخ و دژ با قلاب سکو و پایه سنگی)
    for (const ld of rc.ladders || []) {
      const lx = ld.x - rc.cam;
      if (lx < -80 - this.cullPadX || lx > W + 80 + this.cullPadX) continue;
      const w = ld.w ?? 32;
      const hw = w * 0.5;
      const topY = ld.y;
      const botY = ld.y + ld.h;

      // Detect which side holds the upper platform edge so forged iron hooks grip it visually
      let hookDir = 0;
      for (const s of rc.S) {
        if (s.length !== 4 || Math.abs(s[1] - topY) > 10) continue;
        if (Math.abs(ld.x - s[0]) <= 34 && ld.x <= s[0] + 6) {
          hookDir = 1; // platform is on the right
          break;
        }
        if (Math.abs(ld.x - (s[0] + s[2])) <= 34 && ld.x >= s[0] + s[2] - 6) {
          hookDir = -1; // platform is on the left
          break;
        }
      }

      X.save();
      // Wall drop shadow behind ladder rails
      X.fillStyle = 'rgba(8,4,16,0.42)';
      X.fillRect(lx - hw + 5, topY + 2, 5, ld.h);
      X.fillRect(lx + hw - 2, topY + 2, 5, ld.h);

      // Rungs every 22px
      for (let ry = topY + 14; ry < botY - 8; ry += 22) {
        X.fillStyle = '#4a2b14';
        X.fillRect(lx - hw, ry, w, 4.5);
        X.fillStyle = '#dfb15b';
        X.fillRect(lx - hw + 2, ry + 0.8, w - 4, 1.5);
      }

      // Twin carved cedar rails + brass end caps
      for (const side of [-1, 1]) {
        const rx = lx + side * hw - 3;
        X.fillStyle = th === 1 ? '#5e738c' : '#6b3e1d';
        X.fillRect(rx, topY, 6, ld.h);
        X.fillStyle = th === 1 ? '#9dc1e6' : '#c78c48';
        X.fillRect(rx + 1, topY, 2, ld.h);
        // Brass rail joints
        X.fillStyle = '#e8b948';
        X.fillRect(rx - 1, topY, 8, 5);
        X.fillRect(rx - 1, botY - 5, 8, 5);
      }

      // Forged upper mounting hooks gripping upper platform edge + lower stone floor shoes
      if (hookDir !== 0) {
        X.strokeStyle = '#d9a441';
        X.lineWidth = 3;
        X.beginPath();
        X.moveTo(lx + hookDir * (hw - 2), topY + 2);
        X.lineTo(lx + hookDir * (hw + 12), topY + 2);
        X.lineTo(lx + hookDir * (hw + 12), topY + 9);
        X.stroke();
      }
      X.fillStyle = pal.stoneDark;
      X.fillRect(lx - hw - 5, botY - 4, w + 10, 4);
      X.restore();
    }

    // 2. Pipes & Vertical Climbing Poles (لوله‌ها و میله‌های مفرغی با بست دیواری یا زنجیر معلق)
    for (const p of rc.pipes || []) {
      const px = p.x - rc.cam;
      if (p.kind === 'h') {
        if (px + p.len < -80 - this.cullPadX || px > W + 80 + this.cullPadX) continue;
        const leftWallAnchor = rc.S.some(
          (s) => s.length === 4 && p.y >= s[1] - 12 && p.y <= s[1] + s[3] + 12 && Math.abs(p.x - (s[0] + s[2])) <= 28
        );
        const rightWallAnchor = rc.S.some(
          (s) => s.length === 4 && p.y >= s[1] - 12 && p.y <= s[1] + s[3] + 12 && Math.abs(p.x + p.len - s[0]) <= 28
        );
        const supLeftX = p.x + 14;
        const supRightX = p.x + p.len - 14;
        const ceilL = this.findCeilingAnchorY(rc.S, supLeftX, p.y - 6);
        const ceilR = this.findCeilingAnchorY(rc.S, supRightX, p.y - 6);

        X.save();
        // Overhead suspension chains for open-air spans (no floating sticks in mid-sky!)
        if (!leftWallAnchor) {
          this.drawChainLinks(px + 14, ceilL, p.y - 6, pal.stoneDark, '#d9a441');
          X.fillStyle = '#4a2f1c';
          X.fillRect(px + 10, p.y - 9, 8, 5);
        } else {
          X.fillStyle = pal.stoneDark;
          X.fillRect(px - 18, p.y - 8, 18, 16);
          X.fillStyle = '#d9a441';
          X.fillRect(px - 6, p.y - 10, 6, 20);
        }
        if (!rightWallAnchor) {
          this.drawChainLinks(px + p.len - 14, ceilR, p.y - 6, pal.stoneDark, '#d9a441');
          X.fillStyle = '#4a2f1c';
          X.fillRect(px + p.len - 18, p.y - 9, 8, 5);
        } else {
          X.fillStyle = pal.stoneDark;
          X.fillRect(px + p.len, p.y - 8, 18, 16);
          X.fillStyle = '#d9a441';
          X.fillRect(px + p.len, p.y - 10, 6, 20);
        }

        X.fillStyle = 'rgba(8,4,14,0.45)';
        X.fillRect(px, p.y + 4, p.len, 6);
        const pg = X.createLinearGradient(0, p.y - 5, 0, p.y + 5);
        pg.addColorStop(0, '#c89b4b');
        pg.addColorStop(0.4, '#f5d78c');
        pg.addColorStop(1, '#58381d');
        X.fillStyle = pg;
        X.fillRect(px, p.y - 5, p.len, 10);
        // Pipe collars
        X.fillStyle = '#4a2f1c';
        for (let cx = 24; cx < p.len - 18; cx += 64) {
          X.fillRect(px + cx - 3, p.y - 7, 6, 14);
        }
        X.fillStyle = '#dfb15b';
        X.fillRect(px - 3, p.y - 8, 6, 16);
        X.fillRect(px + p.len - 3, p.y - 8, 6, 16);
        X.restore();
      } else {
        if (px < -60 - this.cullPadX || px > W + 60 + this.cullPadX) continue;
        // Find adjacent wall strap or overhead chain
        const sideWall = rc.S.find(
          (s) =>
            s.length === 4 &&
            p.y + 24 >= s[1] &&
            p.y <= s[1] + s[3] &&
            (Math.abs(p.x - s[0]) <= 36 || Math.abs(p.x - (s[0] + s[2])) <= 36)
        );
        const ceilY = this.findCeilingAnchorY(rc.S, p.x, p.y - 4);
        const grounded = rc.S.some(
          (s) =>
            s.length === 4 &&
            p.x >= s[0] - 8 &&
            p.x <= s[0] + s[2] + 8 &&
            Math.abs(p.y + p.len - s[1]) <= 22
        );

        X.save();
        if (sideWall) {
          const wallEdgeX = p.x < sideWall[0] + sideWall[2] * 0.5 ? sideWall[0] - rc.cam : sideWall[0] + sideWall[2] - rc.cam;
          for (const strapY of [p.y + 12, p.y + Math.min(p.len - 16, 96)]) {
            X.fillStyle = '#4a2f1c';
            X.fillRect(Math.min(px, wallEdgeX), strapY - 3, Math.abs(wallEdgeX - px), 6);
            X.fillStyle = '#d9a441';
            X.fillRect(Math.min(px, wallEdgeX), strapY - 1, Math.abs(wallEdgeX - px), 2);
          }
        } else {
          this.drawChainLinks(px, ceilY, p.y - 3, pal.stoneDark, '#d9a441');
        }

        X.fillStyle = 'rgba(8,4,14,0.42)';
        X.fillRect(px + 4, p.y, 5, p.len);
        const pg = X.createLinearGradient(px - 5, 0, px + 5, 0);
        pg.addColorStop(0, '#5a3a1e');
        pg.addColorStop(0.45, '#f2c86c');
        pg.addColorStop(1, '#472b14');
        X.fillStyle = pg;
        X.fillRect(px - 5, p.y, 10, p.len);
        X.fillStyle = '#3d2414';
        for (let cy = 22; cy < p.len - 18; cy += 48) {
          X.fillRect(px - 7, p.y + cy - 3, 14, 6);
        }
        X.fillStyle = '#e8b948';
        X.fillRect(px - 8, p.y - 3, 16, 6);
        if (grounded) {
          X.fillStyle = pal.stoneDark;
          X.fillRect(px - 10, p.y + p.len - 5, 20, 7);
          X.fillStyle = '#e8b948';
          X.fillRect(px - 8, p.y + p.len - 7, 16, 3);
        } else {
          X.fillRect(px - 8, p.y + p.len - 3, 16, 6);
        }
        X.restore();
      }
    }

    // 3. Swinging Overhead Ropes (طناب‌های آویخته با تیر و زنجیر تکیه‌گاه سقفی)
    for (const r of rc.ropes || []) {
      const ax = r.x - rc.cam;
      if (ax < -180 - this.cullPadX || ax > W + 180 + this.cullPadX) continue;
      const ay = r.y;
      const tipX = ax + Math.sin(r.ang) * r.len;
      const tipY = ay + Math.cos(r.ang) * r.len;
      const ceilY = this.findCeilingAnchorY(rc.S, r.x, ay - 10);

      X.save();
      // Overhead suspension shackle & centered heavy chain (clearly reads as a rope anchor, not a floating platform)
      if (ceilY > -20) {
        this.drawChainLinks(ax, ceilY, ay - 9, pal.stoneDark, '#d9a441');
        X.fillStyle = '#3c2516';
        X.fillRect(ax - 10, ceilY - 2, 20, 5);
      } else {
        this.drawChainLinks(ax, ceilY, ay - 14, pal.stoneDark, '#d9a441');
        X.strokeStyle = '#6d5e58';
        X.lineWidth = 2.4;
        X.beginPath();
        X.moveTo(ax, ay - 14);
        X.lineTo(ax - 7, ay - 5);
        X.moveTo(ax, ay - 14);
        X.lineTo(ax + 7, ay - 5);
        X.stroke();
      }
      X.fillStyle = '#3c2516';
      X.beginPath();
      X.roundRect(ax - 9, ay - 8, 18, 7, 3);
      X.fill();
      X.strokeStyle = '#d9a441';
      X.lineWidth = 1.4;
      X.stroke();
      X.strokeStyle = '#e2b54d';
      X.lineWidth = 2.2;
      X.beginPath();
      X.arc(ax, ay, 4.8, 0, Math.PI * 2);
      X.stroke();

      // Braided hemp rope shaft
      X.strokeStyle = '#6f4c24';
      X.lineWidth = 6;
      X.lineCap = 'round';
      X.beginPath();
      X.moveTo(ax, ay);
      X.lineTo(tipX, tipY);
      X.stroke();

      X.strokeStyle = '#d9b06c';
      X.lineWidth = 2.5;
      X.beginPath();
      X.moveTo(ax, ay);
      X.lineTo(tipX, tipY);
      X.stroke();

      // Grip knots along rope + weighted brass tassel at bottom
      const knots = Math.max(2, Math.floor(r.len / 34));
      X.fillStyle = '#8b5e2c';
      for (let ki = 1; ki < knots; ki++) {
        const f = ki / knots;
        X.beginPath();
        X.arc(ax + (tipX - ax) * f, ay + (tipY - ay) * f, 4.2, 0, Math.PI * 2);
        X.fill();
      }
      X.fillStyle = '#f2c14e';
      X.beginPath();
      X.arc(tipX, tipY, 5.5, 0, Math.PI * 2);
      X.fill();
      X.restore();
    }

    // 4. Dedicated World Quivers (تیردان‌های تیر)
    for (const q of rc.quivers || []) {
      if (q.collected) continue;
      const qx = q.x - rc.cam;
      if (qx < -70 - this.cullPadX || qx > W + 70 + this.cullPadX) continue;
      const qy = q.y;
      const bob = Math.sin(tick * 0.08 + q.x * 0.02) * 2.5;

      X.save();
      this.glow(qx, qy - 24, 42, 'rgba(127,232,255,0.34)');
      this.Lt.push([qx, qy - 24, 150, 127, 232, 255, 0.72]);

      // Stone pedestal stand
      X.fillStyle = '#4e3c5a';
      X.fillRect(qx - 14, qy - 7, 28, 7);
      X.fillStyle = '#d9a441';
      X.fillRect(qx - 12, qy - 9, 24, 2.5);

      // Ornate tilted leather & gold quiver tube + bristling arrows
      X.save();
      X.translate(qx, qy - 22 + bob);
      X.rotate(-0.18);
      for (const aOff of [-5, -1.5, 2, 5.5]) {
        X.strokeStyle = '#efe6cf';
        X.lineWidth = 1.8;
        X.beginPath();
        X.moveTo(aOff, -4);
        X.lineTo(aOff, -19);
        X.stroke();
        // Fletching feathers
        X.fillStyle = '#7fe8ff';
        X.beginPath();
        X.moveTo(aOff, -19);
        X.lineTo(aOff - 3, -14);
        X.lineTo(aOff + 3, -14);
        X.closePath();
        X.fill();
      }
      // Leather quiver sleeve
      X.fillStyle = '#783c1c';
      X.fillRect(-8, -6, 16, 20);
      X.strokeStyle = '#f2c14e';
      X.lineWidth = 1.8;
      X.strokeRect(-8, -6, 16, 20);
      X.fillStyle = '#f2c14e';
      X.fillRect(-9, -7, 18, 3.5);
      X.fillRect(-9, 4, 18, 3);
      X.restore();

      this.txt(
        this.activeLang === 'en' ? `Quiver +${q.arrows}` : `تیردان (+${q.arrows} تیر)`,
        qx,
        qy - 52 + bob,
        11,
        '#9ceeff'
      );
      X.restore();
    }
  }

  private drawFireTraps(rc: RenderContextState): void {
    const X = this.X;
    const th = LEVELS[rc.lv]?.th ?? 0;
    const nozzleMetal = th === 1 ? '#4d6788' : th === 4 ? '#351c1d' : '#4a3022';
    const nozzleTrim = th === 1 ? '#9ec6ea' : th === 4 ? '#ff7c32' : '#e0aa42';

    for (const fw of rc.wallFlames) {
      const x = fw.x - rc.cam;
      if (x < -190 - this.cullPadX || x > W + 190 + this.cullPadX) continue;
      const ph = (rc.tick + fw.offset) % fw.period;
      const warming = ph > fw.period - 84 && ph <= fw.period - 44;
      const active = ph > fw.period - 44;
      const dir = fw.dir;

      // Sculpted Dragon/Lion-Maw Bronze Nozzle mounted on wall
      X.save();
      // Back wall anchor plate & rivets
      X.fillStyle = '#261822';
      X.fillRect(x - 7, fw.y - 16, 14, 32);
      X.fillStyle = nozzleTrim;
      X.fillRect(x - 5, fw.y - 14, 3, 3);
      X.fillRect(x + 2, fw.y - 14, 3, 3);
      X.fillRect(x - 5, fw.y + 11, 3, 3);
      X.fillRect(x + 2, fw.y + 11, 3, 3);

      // Jaw housing & upper horn crest
      X.fillStyle = nozzleMetal;
      X.beginPath();
      X.moveTo(x - dir * 2, fw.y - 13);
      X.lineTo(x + dir * 13, fw.y - 10);
      X.lineTo(x + dir * 16, fw.y - 3);
      X.lineTo(x + dir * 10, fw.y + 10);
      X.lineTo(x - dir * 2, fw.y + 12);
      X.closePath();
      X.fill();
      X.strokeStyle = nozzleTrim;
      X.lineWidth = 1.6;
      X.stroke();

      // Horned brow ridge
      X.fillStyle = nozzleTrim;
      X.beginPath();
      X.moveTo(x + dir * 2, fw.y - 12);
      X.lineTo(x + dir * 9, fw.y - 18);
      X.lineTo(x + dir * 12, fw.y - 9);
      X.closePath();
      X.fill();

      // Inner furnace throat cavity
      X.fillStyle = active ? '#fff2b0' : warming ? '#ff8b2c' : '#1b0c12';
      X.beginPath();
      X.arc(x + dir * 11, fw.y, 4.8, 0, Math.PI * 2);
      X.fill();
      X.restore();

      if (warming) {
        const heatPulse = 0.5 + 0.5 * Math.sin(rc.tick * 0.45);
        this.glow(x + dir * 16, fw.y, 22 + heatPulse * 8, 'rgba(255,130,38,0.65)');
        X.save();
        for (let si = 0; si < 3; si++) {
          const prog = ((rc.tick * 1.4 + si * 9) % 24) / 24;
          X.fillStyle = `rgba(255,205,96,${(1 - prog) * 0.85})`;
          X.beginPath();
          X.arc(x + dir * (13 + prog * 28), fw.y + Math.sin(rc.tick * 0.25 + si * 2.1) * 5, 1.8, 0, Math.PI * 2);
          X.fill();
        }
        X.restore();
      } else if (active) {
        const reach = fw.range * Math.min(1, (ph - (fw.period - 44)) / 6);
        const midX = x + dir * reach * 0.5;
        this.glow(midX, fw.y, 52, 'rgba(255,105,28,0.38)');
        this.Lt.push([midX, fw.y, 185, 255, 122, 34, 0.96]);

        X.save();
        const jetGrad = X.createLinearGradient(x + dir * 10, fw.y, x + dir * reach, fw.y);
        jetGrad.addColorStop(0, '#ff4d14');
        jetGrad.addColorStop(0.55, '#ff7d20');
        jetGrad.addColorStop(1, 'rgba(255,148,40,0.08)');
        X.fillStyle = jetGrad;

        // Outer volumetric waving flame jet
        const tipWobble = Math.sin(rc.tick * 0.48 + fw.x) * 5;
        const w1 = Math.sin(rc.tick * 0.55) * 3.5;
        const w2 = Math.cos(rc.tick * 0.62) * 3.5;
        X.beginPath();
        X.moveTo(x + dir * 11, fw.y - 8);
        X.quadraticCurveTo(x + dir * reach * 0.38, fw.y - 19 + w1, x + dir * reach * 0.72, fw.y - 14 + w2);
        X.quadraticCurveTo(x + dir * reach * 0.92, fw.y - 6, x + dir * reach, fw.y + tipWobble);
        X.quadraticCurveTo(x + dir * reach * 0.92, fw.y + 6, x + dir * reach * 0.72, fw.y + 14 - w1);
        X.quadraticCurveTo(x + dir * reach * 0.38, fw.y + 19 - w2, x + dir * 11, fw.y + 8);
        X.closePath();
        X.fill();

        // Mid golden cone
        X.fillStyle = 'rgba(255,198,64,0.92)';
        X.beginPath();
        X.moveTo(x + dir * 11, fw.y - 5.5);
        X.quadraticCurveTo(x + dir * reach * 0.45, fw.y - 11 + w2 * 0.5, x + dir * reach * 0.78, fw.y + tipWobble * 0.45);
        X.quadraticCurveTo(x + dir * reach * 0.45, fw.y + 11 - w1 * 0.5, x + dir * 11, fw.y + 5.5);
        X.closePath();
        X.fill();

        // Blinding white-hot nozzle core + shock collar
        X.globalCompositeOperation = 'screen';
        X.fillStyle = 'rgba(255,246,196,0.92)';
        X.beginPath();
        X.moveTo(x + dir * 11, fw.y - 3.2);
        X.lineTo(x + dir * reach * 0.48, fw.y);
        X.lineTo(x + dir * 11, fw.y + 3.2);
        X.closePath();
        X.fill();

        // Fast horizontal ember sparks flying inside stream
        for (let e = 0; e < 5; e++) {
          const sp = ((rc.tick * 4.5 + e * 21) % Math.max(30, reach)) / Math.max(30, reach);
          X.fillStyle = `rgba(255,224,120,${(1 - sp) * 0.9})`;
          X.beginPath();
          X.arc(x + dir * (14 + sp * reach * 0.95), fw.y + Math.sin(rc.tick * 0.4 + e * 2.4) * (9 * sp + 2), 1.7, 0, Math.PI * 2);
          X.fill();
        }
        X.restore();
      }
    }

    for (const fr of rc.flameWheels) {
      const x = fr.x - rc.cam;
      if (x < -fr.r - 55 - this.cullPadX || x > W + fr.r + 55 + this.cullPadX) continue;
      const baseAng = rc.tick * fr.spd;
      const rotDir = fr.spd >= 0 ? 1 : -1;

      X.save();
      // Carved Persian Sun-Gear Central Hub
      X.save();
      X.translate(x, fr.y);
      X.rotate(baseAng);
      X.fillStyle = nozzleMetal;
      for (let ti = 0; ti < 8; ti++) {
        X.save();
        X.rotate((ti * Math.PI) / 4);
        X.fillRect(-3.5, -18, 7, 6);
        X.restore();
      }
      X.fillStyle = '#2d1a38';
      X.beginPath();
      X.arc(0, 0, 14, 0, Math.PI * 2);
      X.fill();
      X.strokeStyle = nozzleTrim;
      X.lineWidth = 2.6;
      X.stroke();
      X.fillStyle = '#ff8a2a';
      X.beginPath();
      X.arc(0, 0, 5.2, 0, Math.PI * 2);
      X.fill();
      X.restore();

      for (let k = 0; k < fr.arms; k++) {
        const ang = baseAng + (k * Math.PI * 2) / fr.arms;
        const ex = x + Math.cos(ang) * fr.r;
        const ey = fr.y + Math.sin(ang) * fr.r;
        const tang = ang + rotDir * Math.PI * 0.5;

        // Forged iron chain-spoke arm with bronze sleeve collars
        this.limb(x, fr.y, ex, ey, 4, '#473026');
        this.limb(x, fr.y, ex, ey, 1.8, nozzleTrim);

        for (const mult of [0.55, 0.96]) {
          const fx = x + Math.cos(ang) * fr.r * mult;
          const fy = fr.y + Math.sin(ang) * fr.r * mult;
          const orbR = mult > 0.8 ? 9.5 : 7.5;
          const tailLen = mult > 0.8 ? 24 : 18;

          this.glow(fx, fy, orbR * 2.3, 'rgba(255,112,28,0.44)');
          this.Lt.push([fx, fy, 100, 255, 118, 36, 0.72]);

          // Iron spiked fire-censer pot
          X.fillStyle = '#2b1920';
          X.beginPath();
          X.arc(fx, fy, orbR * 0.68, 0, Math.PI * 2);
          X.fill();
          X.strokeStyle = nozzleTrim;
          X.lineWidth = 1.4;
          X.stroke();

          // Swept tangential trailing fire plume opposite rotation
          X.save();
          X.translate(fx, fy);
          X.rotate(tang + Math.PI);
          X.fillStyle = 'rgba(255,92,20,0.92)';
          X.beginPath();
          X.moveTo(0, -orbR * 0.85);
          X.quadraticCurveTo(tailLen * 0.6, -orbR * 0.72, tailLen, Math.sin(rc.tick * 0.4 + k) * 3);
          X.quadraticCurveTo(tailLen * 0.6, orbR * 0.72, 0, orbR * 0.85);
          X.arc(0, 0, orbR * 0.85, Math.PI * 0.5, -Math.PI * 0.5, true);
          X.fill();

          X.fillStyle = 'rgba(255,196,64,0.95)';
          X.beginPath();
          X.moveTo(0, -orbR * 0.55);
          X.quadraticCurveTo(tailLen * 0.45, -orbR * 0.4, tailLen * 0.66, 0);
          X.quadraticCurveTo(tailLen * 0.45, orbR * 0.4, 0, orbR * 0.55);
          X.arc(0, 0, orbR * 0.55, Math.PI * 0.5, -Math.PI * 0.5, true);
          X.fill();

          X.fillStyle = '#fff6c2';
          X.beginPath();
          X.arc(0, 0, orbR * 0.36, 0, Math.PI * 2);
          X.fill();
          X.restore();
        }
      }
      X.restore();
    }
  }

  private drawPendulumObstacles(rc: RenderContextState): void {
    const X = this.X;
    const th = LEVELS[rc.lv]?.th ?? 0;
    const pes = LEVELS[rc.lv]?.pe || [];
    const defaultKinds: PendulumKind[] =
      th === 2 ? ['log', 'mace', 'log'] : th === 1 || th === 3 || th === 4 ? ['boulder', 'mace', 'log'] : ['mace', 'boulder', 'log'];

    for (let idx = 0; idx < pes.length; idx++) {
      const p = pes[idx];
      const pose = evalPendulumPose(p, rc.tick);
      const ang = pose.ang;
      const px = pose.ax - rc.cam;
      const py = pose.ay;
      const len = pose.len;
      const tx = pose.tx - rc.cam;
      const ty = pose.ty;
      if (Math.max(px, tx) < -120 - this.cullPadX || Math.min(px, tx) > W + 120 + this.cullPadX) continue;

      const kind: PendulumKind = p[5] ?? defaultKinds[idx % defaultKinds.length];

      // Subtle motion-arc swoosh behind fast swings
      if (pose.vel > 0.018) {
        const prevPose = evalPendulumPose(p, rc.tick - 2);
        const ptx = prevPose.tx - rc.cam;
        const pty = prevPose.ty;
        const alpha = Math.min(0.42, (pose.vel - 0.015) * 9);
        X.save();
        X.strokeStyle = `rgba(255,226,158,${alpha.toFixed(2)})`;
        X.lineWidth = kind === 'log' ? 14 : 18;
        X.lineCap = 'round';
        X.beginPath();
        X.moveTo(ptx, pty);
        X.lineTo(tx, ty);
        X.stroke();
        X.restore();
      }

      // Ornate stone & bronze ceiling bracket
      X.fillStyle = '#3d2a1c';
      X.fillRect(px - 16, py - 14, 32, 14);
      X.fillStyle = '#d9a441';
      X.fillRect(px - 18, py - 5, 36, 4);
      X.beginPath();
      X.arc(px, py + 2, 5, 0, 7);
      X.fill();

      // Articulated heavy iron chain links from bracket to obstacle
      const dx = tx - px;
      const dy = ty - py;
      const chainSteps = Math.max(8, Math.floor(len / 14));
      for (let s = 1; s < chainSteps; s++) {
        const t = s / chainSteps;
        const lx = px + dx * t;
        const ly = py + dy * t;
        X.save();
        X.translate(lx, ly);
        X.rotate(-ang);
        X.strokeStyle = s % 2 === 0 ? '#8c96ad' : '#586074';
        X.lineWidth = 2.4;
        X.beginPath();
        X.ellipse(0, 0, s % 2 === 0 ? 3.2 : 2.2, 6, 0, 0, 7);
        X.stroke();
        X.restore();
      }

      X.save();
      X.translate(tx, ty);
      X.rotate(-ang);

      if (kind === 'mace') {
        // Spiked Persian War Mace (گرز خاردار)
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI * 2) / 8 + rc.tick * 0.015;
          X.save();
          X.rotate(a);
          X.fillStyle = '#dce4f5';
          X.beginPath();
          X.moveTo(-4, -22);
          X.lineTo(0, -35);
          X.lineTo(4, -22);
          X.closePath();
          X.fill();
          X.strokeStyle = '#6a748a';
          X.lineWidth = 1;
          X.stroke();
          X.restore();
        }
        const mg = X.createRadialGradient(-7, -7, 3, 0, 0, 25);
        mg.addColorStop(0, '#ffe394');
        mg.addColorStop(0.35, '#9aa6bf');
        mg.addColorStop(0.75, '#4c5368');
        mg.addColorStop(1, '#232634');
        X.fillStyle = mg;
        X.beginPath();
        X.arc(0, 0, 24, 0, 7);
        X.fill();
        X.strokeStyle = '#f2c14e';
        X.lineWidth = 2.6;
        X.stroke();
        // Crossed brass studs
        X.fillStyle = '#f2c14e';
        X.fillRect(-20, -3, 40, 6);
        X.beginPath();
        X.arc(0, 0, 6, 0, 7);
        X.fill();
      } else if (kind === 'log') {
        // Spiked Iron-Banded Tree Trunk (تنه درخت کوبنده)
        const lw = 62;
        const lh = 28;
        // Protruding iron spikes & snapped wooden knots
        X.fillStyle = '#cfd8ec';
        for (const sx of [-24, -8, 8, 24]) {
          X.beginPath();
          X.moveTo(sx - 4, lh * 0.5);
          X.lineTo(sx, lh * 0.5 + 11);
          X.lineTo(sx + 4, lh * 0.5);
          X.fill();
          X.beginPath();
          X.moveTo(sx - 4, -lh * 0.5);
          X.lineTo(sx, -lh * 0.5 - 11);
          X.lineTo(sx + 4, -lh * 0.5);
          X.fill();
        }
        const lg = X.createLinearGradient(0, -lh * 0.5, 0, lh * 0.5);
        lg.addColorStop(0, '#8d5b34');
        lg.addColorStop(0.45, '#6a4021');
        lg.addColorStop(1, '#361d0e');
        X.fillStyle = lg;
        X.fillRect(-lw * 0.5, -lh * 0.5, lw, lh);
        // Wood grain & bark grooves
        X.strokeStyle = 'rgba(28,12,6,0.55)';
        X.lineWidth = 1.4;
        for (const gy of [-7, 0, 7]) {
          X.beginPath();
          X.moveTo(-lw * 0.45, gy);
          X.lineTo(lw * 0.45, gy + (gy === 0 ? 2 : -1));
          X.stroke();
        }
        // Exposed pale timber ring end-caps
        for (const side of [-1, 1]) {
          X.fillStyle = '#cfa06b';
          X.beginPath();
          X.ellipse(side * (lw * 0.5), 0, 5.5, lh * 0.5, 0, 0, 7);
          X.fill();
          X.strokeStyle = '#73441f';
          X.lineWidth = 1.5;
          X.stroke();
        }
        // Dual riveted iron hoops
        X.fillStyle = '#3f4659';
        X.fillRect(-20, -lh * 0.5 - 1, 7, lh + 2);
        X.fillRect(13, -lh * 0.5 - 1, 7, lh + 2);
        X.fillStyle = '#f2c14e';
        for (const bx of [-16.5, 16.5]) {
          X.fillRect(bx - 1.5, -8, 3, 3);
          X.fillRect(bx - 1.5, 5, 3, 3);
        }
      } else {
        // Chained Carved Stone / Boulder (سنگ زنجیرشده)
        const pts = [
          [-22, -16],
          [-4, -27],
          [18, -21],
          [27, -2],
          [20, 21],
          [-6, 26],
          [-25, 13],
          [-28, -4],
        ];
        const bg = X.createLinearGradient(-24, -24, 24, 24);
        if (th === 1) {
          bg.addColorStop(0, '#bfe6ff');
          bg.addColorStop(0.55, '#6893be');
          bg.addColorStop(1, '#2b4363');
        } else if (th === 4) {
          bg.addColorStop(0, '#855348');
          bg.addColorStop(0.55, '#4b2a26');
          bg.addColorStop(1, '#241010');
        } else {
          bg.addColorStop(0, '#cbb082');
          bg.addColorStop(0.55, '#826a4a');
          bg.addColorStop(1, '#3d2f22');
        }
        X.fillStyle = bg;
        X.beginPath();
        pts.forEach(([bx, by], i) => (i === 0 ? X.moveTo(bx, by) : X.lineTo(bx, by)));
        X.closePath();
        X.fill();
        X.strokeStyle = 'rgba(20,12,26,0.72)';
        X.lineWidth = 2;
        X.stroke();
        // Chiseled fracture & magma/ice vein
        X.strokeStyle = th === 4 ? '#ff7c30' : th === 1 ? '#e2f6ff' : 'rgba(255,232,175,0.42)';
        X.lineWidth = 1.6;
        X.beginPath();
        X.moveTo(-12, -14);
        X.lineTo(-2, 0);
        X.lineTo(14, 9);
        X.stroke();
        // Criss-crossing iron binding chains around stone
        X.strokeStyle = '#6f7992';
        X.lineWidth = 3.2;
        X.beginPath();
        X.moveTo(-22, -15);
        X.lineTo(20, 20);
        X.moveTo(18, -20);
        X.lineTo(-24, 13);
        X.stroke();
        X.fillStyle = '#f2c14e';
        X.beginPath();
        X.arc(0, 0, 4.5, 0, 7);
        X.fill();
      }
      X.restore();
    }
  }

  private drawPlatformingHazards(rc: RenderContextState): void {
    const X = this.X;
    const tick = rc.tick;

    // 1. Crumbling / Collapsing Stone Platforms (سکوهای فروریزنده)
    for (const cr of rc.crumblingPlatforms || []) {
      const sx = cr.x - rc.cam;
      if (sx + cr.w < -120 - this.cullPadX || sx > W + 120 + this.cullPadX) continue;

      if (cr.state === 'fallen') {
        // Ghostly outline shimmer showing where platform will rematerialize
        const prog = Math.max(0, Math.min(1, 1 - cr.timer / Math.max(1, cr.respawn)));
        X.save();
        X.strokeStyle = `rgba(255, 220, 135, ${(0.18 + prog * 0.32).toFixed(2)})`;
        X.lineWidth = 1.5;
        X.setLineDash([6, 6]);
        X.strokeRect(sx, cr.y, cr.w, cr.h);
        X.setLineDash([]);
        X.fillStyle = `rgba(255, 220, 135, ${(0.08 + prog * 0.16).toFixed(2)})`;
        X.fillRect(sx, cr.y, cr.w * prog, 3);
        X.restore();
        continue;
      }

      const shaking = cr.state === 'shaking';
      const jx = shaking ? Math.sin(tick * 2.1) * 3.2 : 0;
      const jy = shaking ? Math.cos(tick * 1.7) * 1.6 : 0;
      const x = sx + jx;
      const y = cr.y + jy;

      // 2.5D extruded underside & right stone bevel
      X.fillStyle = 'rgba(20,10,24,0.6)';
      X.fillRect(x + 5, y + cr.h, cr.w, 5);
      X.fillRect(x + cr.w, y + 3, 6, cr.h + 2);

      // Weathered fractured sandstone body
      const cg = X.createLinearGradient(0, y, 0, y + cr.h);
      cg.addColorStop(0, shaking ? '#e0a968' : '#b78b56');
      cg.addColorStop(1, '#583b26');
      X.fillStyle = cg;
      X.fillRect(x, y, cr.w, cr.h);

      // Top weathered rim
      X.fillStyle = shaking ? '#ff9d52' : '#efd299';
      X.fillRect(x, y, cr.w, 4);

      // Distinct fracture cracks so players immediately recognize crumbling stone
      X.strokeStyle = shaking ? '#ff7034' : '#2f1a10';
      X.lineWidth = shaking ? 2.1 : 1.5;
      const crackStep = Math.max(24, Math.floor(cr.w / 3));
      for (let cx = crackStep * 0.6; cx < cr.w - 10; cx += crackStep) {
        X.beginPath();
        X.moveTo(x + cx, y + 2);
        X.lineTo(x + cx - 5, y + cr.h * 0.55);
        X.lineTo(x + cx + 4, y + cr.h);
        X.stroke();
      }
      if (shaking) {
        this.glow(x + cr.w * 0.5, y + cr.h * 0.5, 28, 'rgba(255,120,40,0.32)');
      }
    }

    // 2. Pop-up Retractable Ground / Deck Blade Traps (تله‌های تیغه‌ای زمینی)
    for (const gb of rc.groundBlades || []) {
      const x = gb.x - rc.cam;
      if (x + gb.w < -80 - this.cullPadX || x > W + 80 + this.cullPadX) continue;
      const gy = gb.y ?? getGroundYAt(rc.S, gb.x + gb.w * 0.5);
      const ph = (tick + gb.offset) % gb.period;
      const warn = ph > gb.period - 74 && ph <= gb.period - 36;
      const active = ph > gb.period - 36;

      // Recessed bronze & iron floor mechanism plate
      X.fillStyle = '#2d222e';
      X.fillRect(x, gy - 5, gb.w, 7);
      X.fillStyle = warn ? '#ff8b3d' : '#c89b4b';
      X.fillRect(x, gy - 5, gb.w, 2);

      const bladeCount = Math.max(2, Math.floor(gb.w / 22));
      const slotW = gb.w / bladeCount;
      if (warn) {
        const vib = (ph % 6 < 3 ? 1 : -1) * 1.5;
        this.glow(x + gb.w * 0.5, gy - 4, 24, 'rgba(255,110,40,0.45)');
        X.fillStyle = '#dce4f6';
        for (let b = 0; b < bladeCount; b++) {
          const bx = x + b * slotW + slotW * 0.5 + vib;
          X.beginPath();
          X.moveTo(bx - 6, gy - 4);
          X.lineTo(bx, gy - 12);
          X.lineTo(bx + 6, gy - 4);
          X.closePath();
          X.fill();
        }
      } else if (active) {
        const popT = Math.min(1, (ph - (gb.period - 36)) / 5);
        const h = 38 * popT;
        for (let b = 0; b < bladeCount; b++) {
          const bx = x + b * slotW + slotW * 0.5;
          const bg = X.createLinearGradient(bx - 8, gy - h, bx + 8, gy);
          bg.addColorStop(0, '#ffffff');
          bg.addColorStop(0.5, '#cbd6ec');
          bg.addColorStop(1, '#68748f');
          X.fillStyle = bg;
          X.beginPath();
          X.moveTo(bx - 8, gy - 4);
          X.lineTo(bx - 5, gy - h * 0.65);
          X.lineTo(bx, gy - h);
          X.lineTo(bx + 5, gy - h * 0.65);
          X.lineTo(bx + 8, gy - 4);
          X.closePath();
          X.fill();
          X.strokeStyle = '#f2c14e';
          X.lineWidth = 1.2;
          X.beginPath();
          X.moveTo(bx, gy - h);
          X.lineTo(bx, gy - 6);
          X.stroke();
        }
      }
    }

    // 3. Wall-Mounted Arrow / Dart Launchers (تیرهای پرتابی از دیوارها)
    for (const wd of rc.wallDarts || []) {
      const x = wd.x - rc.cam;
      if (x < -120 || x > W + 120) continue;
      const ph = (tick + wd.offset) % wd.period;
      const warn = ph > wd.period - 28;
      // Carved Persepolis stone & bronze griffin dart port
      X.fillStyle = '#4e3522';
      X.fillRect(x - 8, wd.y - 12, 16, 24);
      X.fillStyle = '#c89b4b';
      X.fillRect(x + wd.dir * 3 - 4, wd.y - 8, 8, 16);
      X.fillStyle = warn ? '#ffbb48' : '#180c1e';
      X.beginPath();
      X.arc(x + wd.dir * 7, wd.y, 4.2, 0, 7);
      X.fill();
      if (warn) {
        this.glow(x + wd.dir * 10, wd.y, 16 + (ph % 6), 'rgba(255,180,60,0.58)');
      }
    }
  }

  private drawAncientShards(rc: RenderContextState): void {
    const X = this.X;
    for (const sh of rc.worldShards) {
      if (sh.collected) continue;
      const x = sh.x - rc.cam;
      if (x < -80 - this.cullPadX || x > W + 80 + this.cullPadX) continue;
      const lvIdx = sh.levelIndex ?? rc.lv;
      const motif = getShardBiomeMotif(lvIdx);
      const bob = Math.sin(rc.tick * 0.08 + sh.x * 0.01) * 5;
      const y = sh.y + bob;

      this.glow(x, y, 42, motif.glowColor);
      this.Lt.push([x, y, 165, 215, 200, 160, 0.88]);

      X.save();
      X.translate(x, y);
      X.rotate(Math.sin(rc.tick * 0.04 + sh.x * 0.02) * 0.14);

      const kind = lvIdx % 7;
      if (kind === 0) {
        // Persepolis: 12-Petal Carved Limestone & Gold Lotus Rosette
        X.fillStyle = '#d4c39c';
        X.strokeStyle = motif.secondaryColor;
        X.lineWidth = 1.6;
        X.beginPath();
        X.arc(0, 0, 14, 0, Math.PI * 2);
        X.fill();
        X.stroke();
        for (let p = 0; p < 12; p++) {
          const a = (p * Math.PI) / 6;
          X.fillStyle = p % 2 === 0 ? motif.primaryColor : motif.secondaryColor;
          X.beginPath();
          X.ellipse(Math.cos(a) * 8.5, Math.sin(a) * 8.5, 4.4, 2.2, a, 0, Math.PI * 2);
          X.fill();
        }
        X.fillStyle = '#fff3c4';
        X.beginPath();
        X.arc(0, 0, 4.2, 0, Math.PI * 2);
        X.fill();
      } else if (kind === 1) {
        // Hyrcania: Emerald-Bronze Simorgh Plume
        X.rotate(-0.35);
        X.fillStyle = motif.secondaryColor;
        X.beginPath();
        X.moveTo(0, -18);
        X.quadraticCurveTo(11, -4, 4, 15);
        X.lineTo(0, 18);
        X.lineTo(-4, 15);
        X.quadraticCurveTo(-11, -4, 0, -18);
        X.closePath();
        X.fill();
        X.strokeStyle = '#d4a652';
        X.lineWidth = 1.5;
        X.stroke();
        X.strokeStyle = motif.primaryColor;
        X.lineWidth = 2;
        X.beginPath();
        X.moveTo(0, 17);
        X.lineTo(0, -14);
        X.stroke();
        X.fillStyle = '#afffe2';
        X.beginPath();
        X.arc(0, -6, 3.6, 0, Math.PI * 2);
        X.fill();
      } else if (kind === 2) {
        // Shahdad / Lut: Hammered Copper Sun-Wheel Standard
        X.strokeStyle = motif.secondaryColor;
        X.lineWidth = 2.4;
        X.beginPath();
        X.arc(0, 0, 13, 0, Math.PI * 2);
        X.stroke();
        for (let r = 0; r < 8; r++) {
          const a = (r * Math.PI) / 4;
          X.strokeStyle = motif.primaryColor;
          X.lineWidth = 1.8;
          X.beginPath();
          X.moveTo(Math.cos(a) * 5, Math.sin(a) * 5);
          X.lineTo(Math.cos(a) * 16, Math.sin(a) * 16);
          X.stroke();
        }
        X.fillStyle = '#ff6a33';
        X.beginPath();
        X.arc(0, 0, 5.2, 0, Math.PI * 2);
        X.fill();
        X.fillStyle = '#ffe9b8';
        X.beginPath();
        X.arc(-1.2, -1.2, 1.8, 0, Math.PI * 2);
        X.fill();
      } else if (kind === 3) {
        // Alborz: Stepped Turquoise Kiani Crest
        X.fillStyle = '#1b3b54';
        X.strokeStyle = motif.secondaryColor;
        X.lineWidth = 1.8;
        X.beginPath();
        X.moveTo(-12, 12);
        X.lineTo(-12, 0);
        X.lineTo(-7, 0);
        X.lineTo(-7, -8);
        X.lineTo(-3, -8);
        X.lineTo(0, -16);
        X.lineTo(3, -8);
        X.lineTo(7, -8);
        X.lineTo(7, 0);
        X.lineTo(12, 0);
        X.lineTo(12, 12);
        X.closePath();
        X.fill();
        X.stroke();
        X.fillStyle = motif.primaryColor;
        X.beginPath();
        X.moveTo(0, -6);
        X.lineTo(5, 2);
        X.lineTo(0, 9);
        X.lineTo(-5, 2);
        X.closePath();
        X.fill();
      } else if (kind === 4) {
        // Damavand: Obsidian & Gold Ram-Horn Emblem
        X.fillStyle = '#1e1620';
        X.strokeStyle = motif.primaryColor;
        X.lineWidth = 2;
        X.beginPath();
        X.moveTo(0, -14);
        X.lineTo(12, -2);
        X.lineTo(7, 13);
        X.lineTo(-7, 13);
        X.lineTo(-12, -2);
        X.closePath();
        X.fill();
        X.stroke();
        // Twin curved golden horns
        X.strokeStyle = '#ffd27a';
        X.lineWidth = 2.4;
        for (const s of [-1, 1]) {
          X.beginPath();
          X.moveTo(s * 2, -6);
          X.quadraticCurveTo(s * 14, -15, s * 13, 0);
          X.stroke();
        }
        X.fillStyle = '#ff6d30';
        X.beginPath();
        X.arc(0, 3, 4.2, 0, Math.PI * 2);
        X.fill();
      } else if (kind === 5) {
        // Pasargadae / Alamut: Lapis Cuneiform Cylinder Seal
        X.fillStyle = '#1e428f';
        X.fillRect(-8, -13, 16, 26);
        X.strokeStyle = motif.primaryColor;
        X.lineWidth = 2;
        X.strokeRect(-8, -13, 16, 26);
        X.fillStyle = motif.secondaryColor;
        X.fillRect(-10, -16, 20, 4);
        X.fillRect(-10, 12, 20, 4);
        X.strokeStyle = '#9cd2ff';
        X.lineWidth = 1.4;
        for (let r = -6; r <= 6; r += 6) {
          X.beginPath();
          X.moveTo(-4, r);
          X.lineTo(4, r);
          X.stroke();
        }
      } else {
        // Ecbatana: 7-Ringed Chased Median Gold/Silver Solar Disc
        X.fillStyle = '#c8d6eb';
        X.beginPath();
        X.arc(0, 0, 15, 0, Math.PI * 2);
        X.fill();
        X.strokeStyle = motif.primaryColor;
        X.lineWidth = 2.2;
        X.stroke();
        X.strokeStyle = '#335280';
        X.lineWidth = 1.4;
        X.beginPath();
        X.arc(0, 0, 10, 0, Math.PI * 2);
        X.stroke();
        X.strokeStyle = motif.secondaryColor;
        X.lineWidth = 1.6;
        X.beginPath();
        X.arc(0, 0, 5.8, 0, Math.PI * 2);
        X.stroke();
        X.fillStyle = '#fff5ce';
        X.beginPath();
        X.arc(0, 0, 2.8, 0, Math.PI * 2);
        X.fill();
      }
      X.restore();

      if (Math.abs(rc.P.x + 12 - sh.x) < 150) {
        this.txt(`✦ ${sh.name}`, x, y - 28, 12, motif.primaryColor);
      }
    }
  }

  private drawTorches(rc: RenderContextState): void {
    const th = LEVELS[rc.lv]?.th ?? 0;
    const drawnXs: number[] = [];
    for (const tc of rc.torches || []) {
      const x = tc.x - rc.cam;
      if (x < -120 || x > W + 120) continue;
      // Avoid stacking decorative torches close to each other or functional fire shrines/fountains
      let crowded = false;
      for (const a of rc.SV) {
        if (Math.abs(a.x - tc.x) < 220) {
          crowded = true;
          break;
        }
      }
      if (!crowded) {
        for (const w of rc.WF) {
          if (Math.abs(w.x - tc.x) < 220) {
            crowded = true;
            break;
          }
        }
      }
      const axWorld = LEVELS[rc.lv]?.ax ?? -9999;
      if (!crowded && Math.abs(axWorld - tc.x) < 240) crowded = true;
      if (!crowded) {
        for (const px of drawnXs) {
          if (Math.abs(px - tc.x) < 260) {
            crowded = true;
            break;
          }
        }
      }
      if (crowded) continue;
      drawnXs.push(tc.x);

      const flk = 0.85 + 0.15 * Math.sin(rc.tick * 0.28 + tc.x * 0.05) + 0.08 * Math.cos(rc.tick * 0.61 + tc.y);
      this.drawBiomeTorch(x, tc.y, th, flk, tc.x * 0.02, rc.tick, tc.radius ?? 195);
    }
  }

  private drawWorldLightOrbs(rc: RenderContextState): void {
    const X = this.X;
    for (const orb of rc.worldLightOrbs || []) {
      if (orb.collected) continue;
      const x = orb.x - rc.cam;
      if (x < -90 - this.cullPadX || x > W + 90 + this.cullPadX) continue;
      const y = orb.y + Math.sin(rc.tick * 0.08 + orb.bobOffset) * 5;

      this.glow(x, y, 36, 'rgba(255,222,108,0.42)');
      this.Lt.push([x, y, 130, 255, 224, 118, 0.78]);

      X.save();
      X.translate(x, y);
      X.rotate(rc.tick * 0.04);
      X.strokeStyle = 'rgba(255,232,140,0.85)';
      X.lineWidth = 1.6;
      X.beginPath();
      X.arc(0, 0, 12, 0, Math.PI * 2);
      X.stroke();
      X.fillStyle = '#ffe580';
      X.beginPath();
      X.arc(0, 0, 7, 0, Math.PI * 2);
      X.fill();
      X.fillStyle = '#ffffff';
      X.beginPath();
      X.arc(0, 0, 3.2, 0, Math.PI * 2);
      X.fill();
      X.restore();

      if (Math.abs(rc.P.x + 12 - orb.x) < 130) {
        this.txt(this.activeLang === 'en' ? 'Light Orb' : 'گوهر نور', x, y - 22, 11, '#ffe89c');
      }
    }
  }

  private drawSkyLightningHazards(rc: RenderContextState): void {
    const X = this.X;
    for (const lt of rc.lightningHazards || []) {
      const x = lt.x - rc.cam;
      if (x < -120 || x > W + 120) continue;
      const gy = getGroundYAt(rc.S, lt.x);
      const ph = (rc.tick + lt.offset) % lt.period;
      const warnTicks = lt.period - ph;
      const strikeT = lt.strikeT ?? 0;
      const radius = lt.radius ?? lt.width ?? 46;
      if (warnTicks <= 54 && strikeT <= 0) {
        const intensity = 1 - warnTicks / 54;
        X.save();
        X.strokeStyle = `rgba(140,225,255,${(0.35 + intensity * 0.6).toFixed(2)})`;
        X.lineWidth = 2;
        X.setLineDash([6, 5]);
        X.beginPath();
        X.moveTo(x, -260);
        X.lineTo(x, gy);
        X.stroke();
        X.setLineDash([]);
        X.fillStyle = `rgba(140,225,255,${(0.18 + intensity * 0.35).toFixed(2)})`;
        X.beginPath();
        X.ellipse(x, gy - 2, radius * 0.85, 7, 0, 0, Math.PI * 2);
        X.fill();
        X.restore();
      } else if (strikeT > 0) {
        const a = Math.min(1, strikeT / 12);
        X.save();
        this.glow(x, gy - 120, 125, `rgba(155,232,255,${(0.45 * a).toFixed(2)})`);
        this.Lt.push([x, gy - 80, 240, 165, 232, 255, 0.95 * a]);
        X.strokeStyle = `rgba(255,255,255,${a.toFixed(2)})`;
        X.lineWidth = 5 * a + 1.5;
        X.beginPath();
        X.moveTo(x + Math.sin(rc.tick * 1.4) * 14, -280);
        for (let seg = 1; seg <= 6; seg++) {
          const sy = -280 + ((gy + 280) * seg) / 6;
          const jx = seg === 6 ? 0 : Math.sin(rc.tick * 2.1 + seg * 3.7) * 22;
          X.lineTo(x + jx, sy);
        }
        X.stroke();
        X.strokeStyle = `rgba(127,232,255,${(0.8 * a).toFixed(2)})`;
        X.lineWidth = 10 * a;
        X.stroke();
        X.restore();
      }
    }
  }

  private drawSimurghWaves(rc: RenderContextState): void {
    const X = this.X;
    for (const sw of rc.simurghWaves || []) {
      const x = sw.x - rc.cam;
      const y = sw.y;
      const a = Math.max(0, sw.l / sw.maxL);
      X.save();
      X.globalCompositeOperation = 'screen';
      const g = X.createRadialGradient(x, y, Math.max(10, sw.r * 0.52), x, y, sw.r);
      g.addColorStop(0, 'rgba(255,190,65,0)');
      g.addColorStop(0.68, `rgba(255,205,78,${(0.46 * a).toFixed(2)})`);
      g.addColorStop(0.9, `rgba(255,244,175,${(0.85 * a).toFixed(2)})`);
      g.addColorStop(1, 'rgba(255,160,40,0)');
      X.fillStyle = g;
      X.beginPath();
      X.arc(x, y, sw.r, 0, Math.PI * 2);
      X.fill();
      X.strokeStyle = `rgba(255,246,196,${(0.92 * a).toFixed(2)})`;
      X.lineWidth = 4 * a + 1.5;
      X.beginPath();
      X.arc(x, y, sw.r * 0.94, 0, Math.PI * 2);
      X.stroke();
      X.restore();
    }
  }

  private drawAttackGlint(gx: number, gy: number, tick: number, color = '#fff7c2'): void {
    const X = this.X;
    const s = 13 + Math.sin(tick * 0.72) * 3.5;
    X.save();
    this.glow(gx, gy, 24, 'rgba(255,216,102,0.52)');
    X.translate(gx, gy);
    X.rotate(tick * 0.16);
    X.fillStyle = color;
    X.strokeStyle = '#ff9838';
    X.lineWidth = 1.6;
    X.beginPath();
    X.moveTo(0, -s);
    X.lineTo(3.2, -3.2);
    X.lineTo(s, 0);
    X.lineTo(3.2, 3.2);
    X.lineTo(0, s);
    X.lineTo(-3.2, 3.2);
    X.lineTo(-s, 0);
    X.lineTo(-3.2, -3.2);
    X.closePath();
    X.fill();
    X.stroke();
    X.restore();
  }

  private drawSteles(
    lv: number,
    S: number[][],
    cam: number,
    tick: number,
    discovered: Set<string>,
    playerX: number
  ): void {
    const X = this.X;
    for (const st of STONES_OF_LORE) {
      if (st.levelIndex !== lv) continue;
      const x = st.x - cam;
      if (x < -80 - this.cullPadX || x > W + 80 + this.cullPadX) continue;
      const sy = st.floating ? st.y : getGroundYAt(S, st.x);
      const isRead = discovered.has(st.id);
      const near = Math.abs(playerX - st.x) < 130;
      const pulse = 0.65 + 0.35 * Math.sin(tick * 0.08);

      if (st.floating) {
        // Floating illuminated ledge plinth underneath elevated lore steles
        X.fillStyle = '#332946';
        X.fillRect(x - 28, sy, 56, 10);
        X.fillStyle = '#f2c14e';
        X.fillRect(x - 30, sy, 60, 3);
      }

      // Pedestal & Cuneiform Obelisk
      X.fillStyle = '#332946';
      X.fillRect(x - 18, sy - 10, 36, 10);
      X.fillStyle = '#221c33';
      X.beginPath();
      X.moveTo(x - 13, sy - 10);
      X.lineTo(x - 10, sy - 64);
      X.lineTo(x, sy - 76);
      X.lineTo(x + 10, sy - 64);
      X.lineTo(x + 13, sy - 10);
      X.closePath();
      X.fill();

      X.strokeStyle = isRead ? 'rgba(130,220,200,0.65)' : `rgba(246,200,88,${pulse})`;
      X.lineWidth = 2;
      X.stroke();

      // Glowing cuneiform glyphs
      X.fillStyle = isRead ? 'rgba(130,220,200,0.85)' : `rgba(255,224,130,${pulse})`;
      for (let r = 0; r < 4; r++) {
        X.fillRect(x - 6, sy - 54 + r * 9, 12, 2.5);
        X.fillRect(x - 3 + (r % 2) * 5, sy - 56 + r * 9, 2, 5);
      }

      if (!isRead) {
        this.glow(x, sy - 45, 44 * pulse, 'rgba(246,200,88,0.28)');
        this.Lt.push([x, sy - 45, 160, 255, 210, 110, 0.85]);
      } else {
        this.Lt.push([x, sy - 45, 110, 120, 220, 200, 0.45]);
      }

      if (near) {
        const isEn = this.activeLang === 'en';
        const label = isRead
          ? isEn
            ? 'Inscription Read'
            : 'کتیبه خوانده شد'
          : st.questId
            ? isEn
              ? '✦ Ancient Stele (Side Quest)'
              : '✦ کتیبهٔ کهن (مأموریت فرعی)'
            : isEn
              ? '✦ Ancient Stele'
              : '✦ کتیبه‌ی کهن';
        this.txt(label, x, sy - 88 + Math.sin(tick * 0.09) * 3, 14, '#ffe69a');
      }
    }
  }

  private drawAchaemenidShield(
    cx: number,
    cy: number,
    f: number,
    isBlocking: boolean,
    radius: number,
    parTicks = 0
  ): void {
    const X = this.X;
    if (puppetReady()) {
      // the hero sprite already holds the shield while blocking; on the back use the sheet's shield art
      if (!isBlocking) drawHeroShieldSprite(X, cx, cy, f, radius);
      return;
    }
    X.save();
    X.translate(cx, cy);
    X.rotate(isBlocking ? f * 0.08 : -f * 0.18);
    // Perspective foreshortening so the round Achaemenid shield sits naturally on back or braced off-hand
    X.scale(isBlocking ? 0.68 : 0.56, 1);

    if (isBlocking) {
      this.glow(0, 0, radius * 2.1, 'rgba(255,216,110,0.34)');
    }

    // Outer bronze-gold rim
    const outerG = X.createLinearGradient(-radius, -radius, radius, radius);
    outerG.addColorStop(0, '#ffe89e');
    outerG.addColorStop(0.5, '#c98e32');
    outerG.addColorStop(1, '#5e3512');
    X.fillStyle = outerG;
    X.beginPath();
    X.arc(0, 0, radius, 0, 7);
    X.fill();
    X.strokeStyle = 'rgba(18,8,28,0.88)';
    X.lineWidth = 1.3;
    X.stroke();

    // Inner deep royal lapis-lazuli & crimson field
    X.fillStyle = '#1b356e';
    X.beginPath();
    X.arc(0, 0, radius * 0.78, 0, 7);
    X.fill();
    X.strokeStyle = '#9a1d28';
    X.lineWidth = 1.9;
    X.stroke();

    // Brass border rivets along bronze rim
    X.fillStyle = '#fff1b5';
    for (let i = 0; i < 8; i++) {
      const ra = (i * Math.PI) / 4;
      X.beginPath();
      X.arc(Math.cos(ra) * (radius * 0.88), Math.sin(ra) * (radius * 0.88), 0.9, 0, 7);
      X.fill();
    }

    // Embossed 8-ray Persepolis sun-lotus umbo boss
    X.strokeStyle = 'rgba(248,214,116,0.85)';
    X.lineWidth = 1.0;
    for (let i = 0; i < 8; i++) {
      const ra = (i * Math.PI) / 4;
      X.beginPath();
      X.moveTo(Math.cos(ra) * (radius * 0.25), Math.sin(ra) * (radius * 0.25));
      X.lineTo(Math.cos(ra) * (radius * 0.66), Math.sin(ra) * (radius * 0.66));
      X.stroke();
    }

    const bossG = X.createRadialGradient(-1, -1, 0.5, 0, 0, radius * 0.34);
    bossG.addColorStop(0, '#fff7d0');
    bossG.addColorStop(0.6, '#eab64c');
    bossG.addColorStop(1, '#8c5218');
    X.fillStyle = bossG;
    X.beginPath();
    X.arc(0, 0, radius * 0.34, 0, 7);
    X.fill();
    X.strokeStyle = 'rgba(28,12,8,0.75)';
    X.lineWidth = 0.9;
    X.stroke();

    if (isBlocking && parTicks > 0) {
      X.strokeStyle = `rgba(255,244,190,${Math.min(1, parTicks / 12) * 0.9})`;
      X.lineWidth = 1.8;
      X.beginPath();
      X.arc(0, 0, radius * 1.15, -1.2, 1.2);
      X.stroke();
    }

    X.restore();
  }

  /**
   * Draws an articulated two-segment arm (upper sleeve/skin, elbow couter,
   * bronze vambrace, and sculpted gauntlet hand gripping along (gripUx, gripUy)).
   */
  private drawArticulatedHeroArm(
    shX: number,
    shY: number,
    handX: number,
    handY: number,
    gripUx: number,
    gripUy: number,
    f: number,
    bendDir: number,
    hasWeaponGrip: boolean
  ): void {
    const X = this.X;
    const dx = handX - shX;
    const dy = handY - shY;
    const dist = Math.max(4, Math.hypot(dx, dy));
    const upperLen = 9.8;
    const foreLen = 10.6;
    const clampedD = Math.min(upperLen + foreLen - 0.5, Math.max(Math.abs(upperLen - foreLen) + 0.5, dist));
    const cosAng = Math.max(
      -1,
      Math.min(1, (upperLen * upperLen + clampedD * clampedD - foreLen * foreLen) / (2 * upperLen * clampedD))
    );
    const baseAng = Math.atan2(dy, dx);
    const bendOffset = Math.acos(cosAng) * bendDir;
    const elbX = shX + Math.cos(baseAng + bendOffset) * upperLen;
    const elbY = shY + Math.sin(baseAng + bendOffset) * upperLen;

    // Upper arm sleeve cuff & bicep skin
    this.drawTaperedLimb(shX, shY, elbX, elbY, 3.2, 2.5, '#253461');
    this.drawTaperedLimb(
      shX + (elbX - shX) * 0.45,
      shY + (elbY - shY) * 0.45,
      elbX,
      elbY,
      2.6,
      2.3,
      '#cf976b'
    );

    // Sculpted bronze elbow couter
    X.fillStyle = '#cfa045';
    X.beginPath();
    X.arc(elbX, elbY, 2.2, 0, Math.PI * 2);
    X.fill();

    // Forearm + Persian bronze vambrace (بازوبند رزمی)
    this.drawTaperedLimb(elbX, elbY, handX, handY, 2.7, 2.1, '#c89268');
    this.drawTaperedLimb(
      elbX + (handX - elbX) * 0.16,
      elbY + (handY - elbY) * 0.16,
      handX,
      handY,
      2.85,
      2.15,
      '#b68432'
    );
    // Specular gold trim on bracer edge
    X.strokeStyle = '#f5d988';
    X.lineWidth = 0.85;
    X.beginPath();
    X.moveTo(elbX + (handX - elbX) * 0.2, elbY + (handY - elbY) * 0.2);
    X.lineTo(handX, handY);
    X.stroke();

    // Sculpted Hand + Armored Gauntlet Knuckles + Wrapped Gripping Fingers
    const ang = Math.atan2(gripUy, gripUx);
    X.save();
    X.translate(handX, handY);
    X.rotate(ang);

    // Wrist leather cuff
    X.fillStyle = '#4e2715';
    X.fillRect(-3.6, -2.5, 2.6, 5.0);

    // Palm & golden knuckle guard
    X.fillStyle = '#cf976b';
    X.beginPath();
    X.roundRect(-1.5, -2.5, 5.2, 5.0, 1.5);
    X.fill();
    X.fillStyle = '#e8bf5e';
    X.fillRect(-0.5, -2.6, 2.2, 5.2);

    if (hasWeaponGrip) {
      // Four wrapped gripping fingers curling around the weapon handle + locking thumb
      const curlSign = f >= 0 ? 1 : -1;
      X.fillStyle = '#b97e54';
      for (let k = 0; k < 4; k++) {
        const fxOff = -0.8 + k * 1.15;
        X.fillRect(fxOff, curlSign * 0.4, 0.95, curlSign * 2.5);
      }
      X.fillStyle = '#dfb556';
      X.fillRect(1.2, -curlSign * 2.7, 2.1, 1.4);
    } else {
      // Relaxed half-open warrior fingers
      X.fillStyle = '#c48b60';
      X.fillRect(2.6, -2.1, 2.2, 4.2);
    }
    X.restore();
  }

  private drawHero(
    P: PlayerState,
    cam: number,
    tick: number,
    inv: number,
    mood: FacialMood = 'calm',
    weaponTier = 0,
    equippedSwordStyle: SwordStyleId = 'iron',
    maceTier = 0,
    bowTier = 0,
    bowAiming = false,
    bowAimAngle = 0,
    customHero?: CustomHeroProfile | null
  ): void {
    const X = this.X;
    if (inv > 0 && tick % 6 < 3 && P.dash <= 0) return;

    const wCfg = getEffectiveWeaponConfig(weaponTier, equippedSwordStyle);
    const vTier = wCfg.visualTier;
    const maceCfg = getMaceTierByLevel(maceTier);
    const bowCfg = getBowTierByLevel(bowTier);
    const f = P.f;
    const x = P.x + 12 - cam;
    const y = P.y;
    const run = P.g && Math.abs(P.vx) > 0.8;
    const sp2 = tick * 0.42;
    const at = P.at > 0;
    const pg = at ? 1 - P.at / P.al : 0;
    const ln = P.dash > 0 ? f * 10 : run ? f * 3.5 : 0;
    const bob = run ? -Math.abs(Math.sin(sp2)) * 2.4 : Math.sin(tick * 0.06) * 1.4;
    const gz = P.wp === 1;
    const rimCol = P.sg > 0 ? '#fff2b0' : customHero?.accentColor || '#ffd88a';
    const pup = puppetReady() && !customHero;
    const hup = pup ? 9 : 0; // sprite hero is taller: lift weapon/effect anchors accordingly

    if (customHero && customHero.auraColor) {
      this.glow(x, y - 34, 42 + Math.sin(tick * 0.14) * 5, `${customHero.auraColor}44`);
    }

    if (P.sg > 0) {
      this.glow(x, y - 34, 72 + Math.sin(tick * 0.3) * 8, 'rgba(255,200,80,0.36)');
      // Rotating sacred mandala ring under Haman during Divine Surge
      X.save();
      X.translate(x, y - 2);
      X.scale(1, 0.32);
      X.rotate(tick * 0.05);
      X.strokeStyle = 'rgba(255,220,110,0.75)';
      X.lineWidth = 2.5;
      X.beginPath();
      X.arc(0, 0, 34, 0, 7);
      X.stroke();
      for (let r = 0; r < 6; r++) {
        const a = (r * Math.PI) / 3;
        X.beginPath();
        X.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
        X.lineTo(Math.cos(a) * 34, Math.sin(a) * 34);
        X.stroke();
      }
      X.restore();
    }
    this.Lt.push([x, y - 34, P.sg > 0 ? 215 : 135, 255, 225, 160, P.sg > 0 ? 0.72 : 0.36]);

    // Squash & Stretch transform around feet (low crouch during Dash to slip under pendulums, or crouch squash for procedural hero)
    const crouchT = P.crouchT ?? (P.crouch ? 1 : 0);
    const clinging = Boolean(P.clingKind);
    const stretchY = clinging ? 1 : P.dash > 0 ? 0.68 : !pup && crouchT > 0.01 ? 1 - 0.36 * crouchT : !P.g ? Math.max(0.88, Math.min(1.14, 1 - P.vy * 0.012)) : 1;
    const stretchX = clinging ? 1 : P.dash > 0 ? 1.24 : !pup && crouchT > 0.01 ? 1 + 0.18 * crouchT : 2 - stretchY;
    X.save();
    X.translate(x, y);
    X.scale(stretchX, stretchY);
    X.translate(-x, -y);

    let proceduralClingTransform = false;
    if (!pup && clinging) {
      proceduralClingTransform = true;
      X.save();
      if (P.clingKind === 'rope') {
        X.translate(x, y - 52);
        X.rotate(-(P.clingAng ?? 0) * 0.92);
        X.translate(-x - f * 2, -(y - 63));
      } else if (P.clingKind === 'pipe_h') {
        const mvPipe = Math.abs(P.vx) > 0.25;
        const pRot = mvPipe ? -f * (0.05 + Math.sin(tick * 0.28) * 0.14) : Math.sin(tick * 0.055) * 0.03;
        X.translate(x, y - 52);
        X.rotate(pRot);
        X.translate(-x, -(y - 63));
      } else {
        const climbPhase = Math.abs(P.vy) > 0.2 ? Math.sin(tick * 0.42) : 0;
        X.translate(x, y - 34);
        X.rotate(climbPhase * 0.055);
        X.translate(-x - (P.clingKind === 'pipe_v' ? f * 2.5 : 0), -(y - 34) + climbPhase * 2);
      }
    }

    if (P.fl > 0) {
      X.save();
      X.translate(x, y - 26);
      X.rotate(pup ? 0 : P.fd * (1 - P.fl / 24) * 6.283); // sprite hero uses its own acrobatic pose
      X.translate(-x, -(y - 26));
    }

    if (pup) { X.save(); X.beginPath(); X.rect(0, 0, 0, 0); X.clip(); } // puppet hero: hide procedural body parts
    // 1. Articulated Athletic Legs, Tapered Greaves & Pointed Sabaton Boots (~31px leg height for 1:6.2 ratio)
    const hx = x + ln * 0.35;
    const hy = y - 31 + bob;
    for (const s of [-1, 1]) {
      let fx: number;
      let fy: number;
      if (clinging) {
        const climbStep = (P.clingKind === 'ladder' || P.clingKind === 'pipe_v') && Math.abs(P.vy) > 0.2 ? Math.sin(tick * 0.42 + s * 1.6) * 5.5 : 0;
        fx = x + s * 3.5 + f * 2.2;
        fy = y - 7 - (s > 0 ? 4 : 0) + climbStep;
      } else if (P.g) {
        const ph = run ? Math.sin(sp2 + s * 1.6) : 0;
        fx = x + s * 4.2 + ph * f * 12;
        fy = y - (run ? Math.max(0, Math.cos(sp2 + s * 1.6)) * 6.5 : 0);
      } else {
        fx = x + s * 4.5 + (P.vy < 0 ? f * 4 * s : 0);
        fy = y - (P.vy < 0 ? 14 : 5) - (s > 0 ? 4 : 0);
      }
      const kx = (hx + fx) * 0.5 + f * 3.8;
      const ky = (hy + fy) * 0.5;
      const legFill = s < 0 ? '#140e24' : '#211938';
      const shinFill = s < 0 ? '#78562b' : '#b88b44';

      this.drawTaperedLimb(hx + s * 1.8, hy, kx, ky, 4.1, 3.1, legFill);
      this.drawTaperedLimb(kx, ky, fx, fy - 2, 3.2, 2.3, legFill);
      // Tapered bronze-steel greave
      this.drawTaperedLimb(kx + f * 0.6, ky + 1, fx + f * 0.5, fy - 3, 2.1, 1.4, shinFill);
      // Angular knee-cop (no cartoon ball!)
      X.fillStyle = s < 0 ? '#9c7232' : '#d9ad54';
      X.beginPath();
      X.moveTo(kx + f * 3.2, ky);
      X.lineTo(kx - f * 1.2, ky - 2.6);
      X.lineTo(kx - f * 1.6, ky + 2.4);
      X.closePath();
      X.fill();
      // Pointed Persian war-boot
      X.fillStyle = '#2e1614';
      X.beginPath();
      X.moveTo(fx - f * 2, fy + 0.5);
      X.lineTo(fx + f * 6.8, fy + 0.5);
      X.lineTo(fx + f * 3.4, fy - 2.8);
      X.lineTo(fx - f * 2, fy - 2.5);
      X.closePath();
      X.fill();
      X.fillStyle = '#c89a42';
      X.fillRect(fx + f * 2.5, fy - 2.2, 2.2, 1.5);
    }

    // 2. Segmented Crimson-Burgundy War Skirt / Pteruges
    const skirtSw = Math.sin(sp2) * (run ? 3.2 : 0);
    const skG = X.createLinearGradient(hx - 10, 0, hx + 10, 0);
    skG.addColorStop(0, f > 0 ? '#4d0e16' : '#8e1c26');
    skG.addColorStop(0.5, '#6b141e');
    skG.addColorStop(1, f > 0 ? '#8e1c26' : '#4d0e16');
    X.fillStyle = skG;
    X.beginPath();
    X.moveTo(hx - 8.5, y - 34 + bob);
    X.lineTo(hx + 8.5, y - 34 + bob);
    X.lineTo(hx + 11.5 + skirtSw, y - 16 + bob);
    X.lineTo(hx + 1.5, y - 14 + bob);
    X.lineTo(hx - 10.5 - skirtSw, y - 16 + bob);
    X.closePath();
    X.fill();
    // Subtle vertical drapery folds & gold hem
    X.strokeStyle = 'rgba(18,4,10,0.45)';
    X.lineWidth = 1;
    X.beginPath();
    X.moveTo(hx - 3, y - 33 + bob);
    X.lineTo(hx - 4 - skirtSw * 0.4, y - 16 + bob);
    X.moveTo(hx + 3, y - 33 + bob);
    X.lineTo(hx + 4 + skirtSw * 0.4, y - 16 + bob);
    X.stroke();
    X.strokeStyle = '#d9a441';
    X.lineWidth = 1.2;
    X.beginPath();
    X.moveTo(hx - 10 - skirtSw, y - 16.5 + bob);
    X.lineTo(hx + 1.5, y - 14.5 + bob);
    X.lineTo(hx + 11 + skirtSw, y - 16.5 + bob);
    X.stroke();

    if (pup) X.restore();

    // 3. Back Arm & Achaemenid Shield on Back (when not blocking)
    const sx = x + ln * 0.85;
    const sy = y - 49 - hup + bob;
    const isBlocking = P.par > 0;
    const usingTwoHandedMace = gz && at && !bowAiming && P.sh <= 0;
    if (!isBlocking) {
      if (!pup) this.drawAchaemenidShield(x + ln - f * 7.5, y - 43 - hup + bob, f, false, 11.2, 0);
    if (pup) { X.save(); X.beginPath(); X.rect(0, 0, 0, 0); X.clip(); } // puppet hero: hide procedural body parts
      if (!bowAiming && P.sh <= 0 && !usingTwoHandedMace) {
        if (clinging) {
          const climbArm = (P.clingKind === 'ladder' || P.clingKind === 'pipe_v') && Math.abs(P.vy) > 0.2 ? Math.sin(tick * 0.42) * 3.5 : 0;
          const bHandX = sx + f * 2.5;
          const bHandY = sy - 14.5 + climbArm;
          this.drawArticulatedHeroArm(sx - f * 2, sy + 1.0, bHandX, bHandY, 0, -1, f, -f, true);
        } else {
          // Articulated off-hand balance arm swinging opposite to stride / tucked in guard
          const swingCycle = run ? Math.sin(sp2 + Math.PI) : Math.sin(tick * 0.06);
          const bHandX = sx - f * (at ? 8.5 : 4.5) - f * swingCycle * (run ? 5.5 : 1.0);
          const bHandY = sy + 12.5 + Math.abs(swingCycle) * (run ? 1.5 : 0.8);
          this.drawArticulatedHeroArm(
            sx - f * 3.5,
            sy + 1.5,
            bHandX,
            bHandY,
            f,
            0.35,
            f,
            -f,
            false
          );
        }
      }
    if (pup) X.restore();
    }

    if (pup) { X.save(); X.beginPath(); X.rect(0, 0, 0, 0); X.clip(); } // puppet hero: hide procedural body parts
    // 4. V-Tapered Weathered Steel & Bronze Lamellar Cuirass (realistic athletic shoulder-to-waist taper)
    const txTop = x + ln;
    const tyTop = y - 53 - hup + bob;
    const txBot = hx;
    const tyBot = y - 32 + bob;

    const torsoG = X.createLinearGradient(txTop - 10, 0, txTop + 10, 0);
    if (customHero) {
      torsoG.addColorStop(0, customHero.secondaryColor);
      torsoG.addColorStop(0.55, customHero.primaryColor);
      torsoG.addColorStop(1, customHero.secondaryColor);
    } else {
      torsoG.addColorStop(0, f > 0 ? '#141c38' : '#2f457a');
      torsoG.addColorStop(0.55, '#1d2b52');
      torsoG.addColorStop(1, f > 0 ? '#354c82' : '#141c38');
    }
    X.fillStyle = torsoG;
    X.beginPath();
    X.moveTo(txTop - 10.5, tyTop);
    X.lineTo(txTop + 10.5, tyTop);
    X.lineTo(txBot + 7.5, tyBot);
    X.lineTo(txBot - 7.5, tyBot);
    X.closePath();
    X.fill();

    // Sculpted Bronze-Gold Lamellar Chest Cuirass with central bevel
    const plateG = X.createLinearGradient(txTop - 8, tyTop, txTop + 8, tyBot);
    if (customHero) {
      plateG.addColorStop(0, customHero.secondaryColor);
      plateG.addColorStop(0.45, customHero.accentColor);
      plateG.addColorStop(0.8, customHero.primaryColor);
      plateG.addColorStop(1, customHero.secondaryColor);
    } else {
      plateG.addColorStop(0, '#6e4316');
      plateG.addColorStop(0.42, '#e4be66');
      plateG.addColorStop(0.75, '#b68030');
      plateG.addColorStop(1, '#4d2b10');
    }
    X.fillStyle = plateG;
    X.beginPath();
    X.moveTo(txTop - 8.5, tyTop + 1.5);
    X.lineTo(txTop + 8.5, tyTop + 1.5);
    X.lineTo(txBot + 6.5, tyBot - 3);
    X.lineTo(txBot, tyBot + 0.6);
    X.lineTo(txBot - 6.5, tyBot - 3);
    X.closePath();
    X.fill();

    // Central ridge highlight & segmented lamellar ribs
    X.strokeStyle = 'rgba(255,242,190,0.42)';
    X.lineWidth = 1.05;
    X.beginPath();
    X.moveTo(txTop + f * 1.2, tyTop + 2);
    X.lineTo(txBot + f * 1.1, tyBot - 3.5);
    X.stroke();

    X.strokeStyle = 'rgba(58,28,8,0.62)';
    X.lineWidth = 0.95;
    X.beginPath();
    X.moveTo(txTop - 6.8, tyTop + 6.8);
    X.lineTo(txTop + 6.8, tyTop + 6.8);
    X.moveTo(txTop - 6.2, tyTop + 11.4);
    X.lineTo(txTop + 6.2, tyTop + 11.4);
    X.moveTo(txBot - 5.6, tyBot - 6.5);
    X.lineTo(txBot + 5.6, tyBot - 6.5);
    X.stroke();

    // Neck steel gorget collar
    X.fillStyle = '#2d375a';
    X.beginPath();
    X.moveTo(txTop - 6.8, tyTop - 1.5);
    X.lineTo(txTop + 6.8, tyTop - 1.5);
    X.lineTo(txTop + 5.2, tyTop + 3.2);
    X.lineTo(txTop - 5.2, tyTop + 3.2);
    X.closePath();
    X.fill();
    X.strokeStyle = '#e5bd5c';
    X.lineWidth = 0.85;
    X.stroke();

    const emY = (tyTop + tyBot) * 0.5;
    const emX = (txTop + txBot) * 0.5 + f * 1.4;
    X.fillStyle = '#fae7a8';
    X.beginPath();
    X.moveTo(emX, emY - 3.8);
    X.lineTo(emX + 3.0, emY);
    X.lineTo(emX, emY + 3.8);
    X.lineTo(emX - 3.0, emY);
    X.closePath();
    X.fill();

    // Embossed Waist Belt, Crimson War-Sash & Buckle
    X.fillStyle = '#6e1620';
    X.fillRect(txBot - 7.6, tyBot - 3.2, 15.2, 2.4);
    X.fillStyle = '#42220f';
    X.fillRect(txBot - 7.8, tyBot - 1.6, 15.6, 3.8);
    X.fillStyle = '#e5bd5c';
    X.fillRect(txBot + f * 1.8 - 2.6, tyBot - 2.2, 5.2, 4.6);

    // Curved Shamshir Scabbard on hip when Gurz or Bow is equipped
    if (gz || bowAiming || P.sh > 0) {
      X.save();
      X.translate(txBot - f * 5, tyBot - 0.5);
      X.rotate(f * 0.58);
      X.strokeStyle = '#3b1e10';
      X.lineWidth = 3.2;
      X.lineCap = 'round';
      X.beginPath();
      X.moveTo(0, 0);
      X.quadraticCurveTo(-f * 4, 11, -f * 2, 24);
      X.stroke();
      X.fillStyle = '#e5bd5c';
      X.fillRect(-1.8, -1, 3.6, 2.5);
      X.fillRect(-f * 2 - 1.5, 22, 3.0, 2.8);
      X.restore();
    }

    // Sculpted Curved Layered Pauldrons seated tightly on shoulders
    for (const m of [-1, 1]) {
      const spx = txTop + m * 8.6;
      const spy = tyTop + 2.2;
      const pgG = X.createRadialGradient(spx + m * 1.5, spy - 2, 1, spx, spy + 1, 7.5);
      pgG.addColorStop(0, '#f6db88');
      pgG.addColorStop(0.6, '#b48030');
      pgG.addColorStop(1, '#45260e');
      X.fillStyle = pgG;
      X.beginPath();
      X.moveTo(spx - m * 4.2, spy - 3.6);
      X.quadraticCurveTo(spx + m * 5.8, spy - 3.8, spx + m * 6.2, spy + 3.2);
      X.lineTo(spx + m * 3.8, spy + 4.8);
      X.lineTo(spx - m * 3.4, spy + 2.6);
      X.closePath();
      X.fill();
      X.strokeStyle = 'rgba(255,232,160,0.48)';
      X.lineWidth = 0.8;
      X.stroke();
    }

    // Forward-Edge Golden Rim Light on Torso
    X.strokeStyle = rimCol;
    X.lineWidth = 1.25;
    X.beginPath();
    X.moveTo(txTop + f * 9.5, tyTop + 2);
    X.lineTo(txBot + f * 7.2, tyBot - 1);
    X.stroke();

    if (pup) X.restore();
    // Quiver if bow unlocked (the sprite hero carries its own quiver on the back)
    if (P.ab.bow && !pup) {
      X.save();
      X.translate(txTop - f * 9.5, tyTop + 6);
      X.rotate(-f * 0.42);
      X.fillStyle = '#57351b';
      X.fillRect(-3, -11, 6, 21);
      X.fillStyle = bowCfg.trimColor;
      X.fillRect(-3, -11, 6, 2.8);
      X.restore();
      for (let k = 0; k < 3; k++) {
        this.limb(
          txTop - f * 10 + (k - 1) * 2,
          tyTop - 4,
          txTop - f * 12 + (k - 1) * 2.6,
          tyTop - 10,
          1.5,
          bowCfg.arrowColor
        );
      }
    }

    if (pup) { X.save(); X.beginPath(); X.rect(0, 0, 0, 0); X.clip(); } // puppet hero: hide procedural body parts
    // Baldric strap across chest
    if (!isBlocking) {
      X.strokeStyle = 'rgba(58,28,14,0.88)';
      X.lineWidth = 2.0;
      X.beginPath();
      X.moveTo(txTop - f * 5.5, tyTop + 2);
      X.lineTo(txBot + f * 6, tyBot - 2);
      X.stroke();
    }

    // 5. Compact Realistic Helmeted Head (~1:6.3 ratio!), Chainmail Aventail & Narrow Warrior Gaze
    const hdx = x + ln * 1.05;
    const hdy = y - 61.5 + bob;
    const isHurt = inv > 68 || mood === 'wounded';
    const isFierce = at || P.sg > 0 || mood === 'angry' || mood === 'determined';
    const isBlink = !isHurt && !isFierce && tick % 190 > 184;

    // Steel chainmail aventail draping over neck & collar
    X.fillStyle = '#262336';
    X.beginPath();
    X.moveTo(hdx - 5.2, hdy + 1);
    X.lineTo(hdx + 5.2, hdy + 1);
    X.lineTo(hdx + 6.4, hdy + 9);
    X.lineTo(hdx - 6.4, hdy + 9);
    X.closePath();
    X.fill();

    // Sculpted Angular Face & Jawline (compact ~5.4x6.1 instead of cartoon 7.6x8.4!)
    const faceG = X.createRadialGradient(hdx + f * 2, hdy - 1, 1, hdx, hdy, 7);
    if (customHero) {
      faceG.addColorStop(0, customHero.skinColor);
      faceG.addColorStop(0.7, customHero.skinColor);
      faceG.addColorStop(1, '#5d3420');
    } else {
      faceG.addColorStop(0, '#eab98c');
      faceG.addColorStop(0.65, '#c78a5d');
      faceG.addColorStop(1, '#7a482c');
    }
    X.fillStyle = faceG;
    X.beginPath();
    X.moveTo(hdx - f * 5.2, hdy - 4.5);
    X.lineTo(hdx + f * 4.8, hdy - 4.5);
    X.lineTo(hdx + f * 5.6, hdy + 0.5);
    X.lineTo(hdx + f * 3.8, hdy + 5.5);
    X.lineTo(hdx - f * 3.5, hdy + 5.2);
    X.lineTo(hdx - f * 5.2, hdy + 1);
    X.closePath();
    X.fill();

    // Trimmed dark Persian beard along jaw
    if (!customHero || customHero.beardStyle !== 'none') {
      X.fillStyle = customHero ? customHero.hairColor : 'rgba(32,16,14,0.88)';
      X.beginPath();
      X.moveTo(hdx - f * 3, hdy + 2.2);
      X.lineTo(hdx + f * 4.8, hdy + 2.5);
      X.lineTo(hdx + f * 3.5, hdy + (customHero?.beardStyle === 'royal' ? 7.6 : 6.0));
      X.lineTo(hdx - f * 2.6, hdy + (customHero?.beardStyle === 'royal' ? 7.0 : 5.6));
      X.closePath();
      X.fill();
    }

    // Sharp Nose silhouette
    X.strokeStyle = '#733e22';
    X.lineWidth = 1.0;
    X.beginPath();
    X.moveTo(hdx + f * 4.6, hdy - 1.2);
    X.lineTo(hdx + f * 6.2, hdy + 1.0);
    X.lineTo(hdx + f * 4.5, hdy + 1.6);
    X.stroke();

    // Narrow Recessed Warrior Eye under Brow Ridge (no cartoon oval eyeball!)
    const eyeX = hdx + f * 2.8;
    const eyeY = hdy - 0.8;
    if (isBlink) {
      X.strokeStyle = '#180e1c';
      X.lineWidth = 1.2;
      X.beginPath();
      X.moveTo(eyeX - 1.6, eyeY);
      X.lineTo(eyeX + 1.6, eyeY);
      X.stroke();
    } else {
      X.fillStyle = P.sg > 0 || P.par > 0 ? '#ffe484' : isHurt ? '#ff4e4e' : customHero?.eyeColor || '#e8dfd4';
      X.fillRect(eyeX - 1.4, eyeY - 0.55, 2.8, 1.1);
      X.fillStyle = P.sg > 0 || P.par > 0 ? '#fff9d6' : isHurt ? '#ff2a2a' : '#181020';
      X.fillRect(eyeX + f * 0.2 - 0.6, eyeY - 0.55, 1.3, 1.1);
    }

    // Defined brow shadow
    X.strokeStyle = '#201214';
    X.lineWidth = 1.25;
    X.beginPath();
    if (isHurt) {
      X.moveTo(eyeX - f * 2, eyeY - 1.4);
      X.lineTo(eyeX + f * 1.8, eyeY - 2.6);
    } else if (isFierce) {
      X.moveTo(eyeX - f * 2, eyeY - 2.5);
      X.lineTo(eyeX + f * 1.9, eyeY - 1.3);
    } else {
      X.moveTo(eyeX - 1.8, eyeY - 2.0);
      X.lineTo(eyeX + 1.8, eyeY - 2.0);
    }
    X.stroke();

    // Headgear (customHero styles or default Conical Kulah Khud War-Helm)
    if (!customHero || customHero.headgear === 'helmet') {
      const helmG = X.createLinearGradient(hdx - 7, hdy - 12, hdx + 7, hdy);
      if (customHero) {
        helmG.addColorStop(0, customHero.secondaryColor);
        helmG.addColorStop(0.55, customHero.accentColor);
        helmG.addColorStop(1, customHero.primaryColor);
      } else {
        helmG.addColorStop(0, f > 0 ? '#5c3c18' : '#edd07c');
        helmG.addColorStop(0.55, '#c49642');
        helmG.addColorStop(1, f > 0 ? '#edd07c' : '#5c3c18');
      }
      X.fillStyle = helmG;
      X.beginPath();
      X.moveTo(hdx - 6.8, hdy - 1.8);
      X.quadraticCurveTo(hdx - 6.2, hdy - 8.5, hdx, hdy - 12.2);
      X.quadraticCurveTo(hdx + 6.2, hdy - 8.5, hdx + 6.8, hdy - 1.8);
      X.lineTo(hdx + (f > 0 ? -2.5 : 5.5), hdy + 3.2);
      X.lineTo(hdx + (f > 0 ? -6.2 : -2.5), hdy + 3.2);
      X.closePath();
      X.fill();

      // Brow rim + Nasal bar + top finial spike
      X.fillStyle = customHero?.accentColor || '#f5da88';
      X.fillRect(hdx - 6.6, hdy - 2.6, 13.2, 1.8);
      X.fillRect(hdx + f * 4.8, hdy - 2.2, 1.6, 4.4);
      X.beginPath();
      X.moveTo(hdx - 1.4, hdy - 11.4);
      X.lineTo(hdx, hdy - 15.2);
      X.lineTo(hdx + 1.4, hdy - 11.4);
      X.closePath();
      X.fill();
    } else if (customHero.headgear === 'hood') {
      X.fillStyle = customHero.primaryColor;
      X.beginPath();
      X.moveTo(hdx - 7.5, hdy + 3);
      X.quadraticCurveTo(hdx - 8, hdy - 11, hdx + f * 2, hdy - 10.5);
      X.quadraticCurveTo(hdx + 7.5, hdy - 7, hdx + f * 5.2, hdy - 2.5);
      X.lineTo(hdx - f * 5.2, hdy + 2.5);
      X.closePath();
      X.fill();
      X.strokeStyle = customHero.accentColor;
      X.lineWidth = 1.2;
      X.stroke();
    } else if (customHero.headgear === 'crown') {
      X.fillStyle = customHero.hairColor;
      X.fillRect(hdx - 5.5, hdy - 6.5, 11, 4.2);
      X.fillStyle = customHero.accentColor;
      X.beginPath();
      X.moveTo(hdx - 6.2, hdy - 4.2);
      X.lineTo(hdx - 5, hdy - 10.2);
      X.lineTo(hdx - 2, hdy - 6.2);
      X.lineTo(hdx, hdy - 11.8);
      X.lineTo(hdx + 2, hdy - 6.2);
      X.lineTo(hdx + 5, hdy - 10.2);
      X.lineTo(hdx + 6.2, hdy - 4.2);
      X.closePath();
      X.fill();
    } else if (customHero.headgear === 'turban') {
      X.fillStyle = customHero.secondaryColor;
      X.beginPath();
      X.ellipse(hdx, hdy - 6.2, 8.2, 5.2, 0, 0, Math.PI * 2);
      X.fill();
      X.fillStyle = customHero.accentColor;
      X.beginPath();
      X.arc(hdx + f * 4.5, hdy - 7.5, 2, 0, Math.PI * 2);
      X.fill();
    } else if (customHero.headgear === 'mask') {
      X.fillStyle = customHero.secondaryColor;
      X.fillRect(hdx - 5.2, hdy - 5.5, 10.4, 9.8);
      X.fillStyle = customHero.accentColor;
      X.fillRect(hdx - 5.5, hdy - 6.2, 11, 2);
    } else {
      // 'hair'
      X.fillStyle = customHero.hairColor;
      X.beginPath();
      X.ellipse(hdx - f * 1, hdy - 6, 7, 4.8, 0, 0, Math.PI * 2);
      X.fill();
    }

    // Swept Horsehair Plume
    if (!customHero || customHero.hasPlume) {
      const plumeG = X.createLinearGradient(hdx, hdy - 13, hdx - f * 19, hdy - 9);
      plumeG.addColorStop(0, customHero ? customHero.capeColor : '#9e1c24');
      plumeG.addColorStop(1, customHero ? customHero.secondaryColor : '#4a0b10');
      X.fillStyle = plumeG;
      X.beginPath();
      X.moveTo(hdx - f * 1.5, hdy - 10);
      X.quadraticCurveTo(hdx - f * 9, hdy - 19, hdx - f * 20 - f * Math.abs(P.vx) * 0.75, hdy - 12 + Math.sin(tick * 0.25) * 2.2);
      X.quadraticCurveTo(hdx - f * 8, hdy - 10, hdx - f * 3.5, hdy - 5.5);
      X.closePath();
      X.fill();
    }

    if (pup) X.restore();
    if (pup) {
      drawPuppetBody(X, { x, y, f, tick, g: P.g, vx: P.vx, vy: P.vy, dash: P.dash, fl: P.fl, fd: P.fd, wall: P.wall, at, pg, combo: P.combo, par: P.par, gz, quiver: !!P.ab.bow, shield: !isBlocking, bow: !clinging && (bowAiming || P.sh > 0), hurt: inv > 68, winded: mood === 'wounded', kneel: crouchT, noHold: clinging, clingKind: P.clingKind ?? null, clingAng: P.clingAng ?? 0, clingAngVel: P.clingAngVel ?? 0 });
    }

    // 6. Weapon Arm, Articulated Elbow + Gauntlet Hand & Slash Ribbon
    // Decouple shoulder->hand arm angle (armA) from wrist->blade angle (weaponA) for natural warrior posture!
    const R = gz
      ? [
          [-2.1, 0.95],
          [0.78, -1.75],
        ][Math.max(0, Math.min(1, P.combo - 1))]
      : [
          [-1.25, 0.72],
          [0.82, -1.08],
          [-2.05, 1.15],
        ][Math.max(0, Math.min(2, P.combo - 1))];
    const breathPhase = Math.sin(tick * 0.06);
    const armA = clinging
      ? -1.52
      : P.sh > 0
        ? 2.85
        : isBlocking
          ? 0.28
          : at
            ? R[0] + (R[1] - R[0]) * (1 - (1 - pg) * (1 - pg))
            : P.dash > 0
              ? 2.15
              : run && P.g
                ? 1.78 + Math.sin(sp2) * 0.14
                : !P.g
                  ? 0.56
                  : 0.66 + breathPhase * 0.035;

    const weaponA =
      P.sh > 0
        ? 2.9
        : isBlocking
          ? -0.95
          : at
            ? armA + (gz ? 0.12 : 0.2) * (1 - pg)
            : P.dash > 0
              ? 2.72
              : run && P.g
                ? (gz ? 2.18 : 2.52) + Math.sin(sp2) * 0.1
                : !P.g
                  ? gz
                    ? -0.45
                    : -0.25
                  : gz
                    ? -0.46 + breathPhase * 0.03
                    : -0.18 + breathPhase * 0.035;

    const armUx = f * Math.cos(armA);
    const armUy = Math.sin(armA);
    const ux = f * Math.cos(weaponA);
    const uy = Math.sin(weaponA);
    const sa = Math.sin(weaponA);
    const ca = Math.cos(weaponA);
    const shX = txTop + f * 3.5;
    const shY = tyTop + 3.5;
    const reachArm = clinging ? 16.5 : at ? 17.5 : P.dash > 0 ? 15.5 : run && P.g ? 16.0 : 15.2;
    const hnx = shX + armUx * reachArm;
    const hny = shY + armUy * reachArm;

    if (clinging) {
      if (!pup) {
        const climbMain = (P.clingKind === 'ladder' || P.clingKind === 'pipe_v') && Math.abs(P.vy) > 0.2 ? -Math.sin(tick * 0.42) * 3.5 : 0;
        this.drawArticulatedHeroArm(shX, shY, shX + f * 1.5, shY - 17.5 + climbMain, 0, -1, f, f, true);
      }
    } else if (!bowAiming && P.sh <= 0) {
      if (pup) { X.save(); X.beginPath(); X.rect(0, 0, 0, 0); X.clip(); } // sprite hero: weapon is part of the pose art
      // Render weapon hilt/blade first so gripping fingers visually clasp over the hilt!
      if (!gz) {
        const bladeLen = 35 + wCfg.reachBonus * 0.48;
        const tx = hnx + ux * bladeLen;
        const ty = hny + uy * bladeLen;
        // Exact mirror-symmetric perpendicular normal for curved Shamshir geometry across f = +1 and f = -1
        const nx = -f * sa;
        const ny = ca;
        const curveAmp = 4.6;
        const mx = (hnx + tx) * 0.5 + nx * curveAmp;
        const my = (hny + ty) * 0.5 + ny * curveAmp;

        if (at && pg > 0.05 && pg < 0.85) {
          this.swordTrail.push({ x1: hnx + cam, y1: hny, x2: tx + cam, y2: ty, a: 0.9 });
        }

        if (P.sg > 0 || at || vTier.level >= 2) {
          X.globalCompositeOperation = 'lighter';
          X.strokeStyle = P.sg > 0 ? 'rgba(255,210,100,0.65)' : vTier.glowColor;
          X.lineWidth = vTier.level >= 2 ? 7.5 : 5.8;
          X.lineCap = 'round';
          X.beginPath();
          X.moveTo(hnx, hny);
          X.quadraticCurveTo(mx, my, tx, ty);
          X.stroke();
          X.globalCompositeOperation = 'source-over';
        }

        // Tapered curved Shamshir blade silhouette (cutting belly -> sharp tip -> concave spine)
        const baseHalfW = 1.95 + vTier.level * 0.14;
        const spineControlX = mx - nx * baseHalfW * 0.85;
        const spineControlY = my - ny * baseHalfW * 0.85;
        const edgeControlX = mx + nx * (baseHalfW * 1.15);
        const edgeControlY = my + ny * (baseHalfW * 1.15);

        X.fillStyle = vTier.bladeColor;
        X.beginPath();
        X.moveTo(hnx - nx * baseHalfW, hny - ny * baseHalfW);
        X.quadraticCurveTo(spineControlX, spineControlY, tx, ty);
        X.quadraticCurveTo(edgeControlX, edgeControlY, hnx + nx * baseHalfW, hny + ny * baseHalfW);
        X.closePath();
        X.fill();

        // Spine & luminous cutting-edge highlight
        X.strokeStyle = vTier.edgeColor;
        X.lineWidth = 1.2;
        X.beginPath();
        X.moveTo(hnx + nx * baseHalfW * 0.55, hny + ny * baseHalfW * 0.55);
        X.quadraticCurveTo(edgeControlX - nx * 0.35, edgeControlY - ny * 0.35, tx, ty);
        X.stroke();

        // Extended hilt grip + Crossguard + jeweled pommel (hand wraps right onto grip!)
        this.limb(hnx - ux * 5.2, hny - uy * 5.2, hnx + ux * 1.8, hny + uy * 1.8, 3.0, '#4a2614');
        const gHalf = 5.2 + vTier.level * 0.65;
        this.limb(
          hnx + ux * 2.2 - nx * gHalf,
          hny + uy * 2.2 - ny * gHalf,
          hnx + ux * 2.2 + nx * gHalf,
          hny + uy * 2.2 + ny * gHalf,
          3,
          vTier.guardColor
        );
        X.fillStyle = vTier.styleId === 'simorgh' ? '#7fe8ff' : vTier.styleId === 'azargoshnasp' ? '#ff6b35' : '#f2c14e';
        X.beginPath();
        X.arc(hnx - ux * 5.8, hny - uy * 5.8, 2.3, 0, 7);
        X.fill();
        this.glow(tx, ty, 6 + (at ? 8 : 0) + vTier.level * 1.6, vTier.glowColor);
      } else {
        const maceLen = 35 + maceCfg.reachBonus * 0.42;
        const tx = hnx + ux * maceLen;
        const ty = hny + uy * maceLen;
        this.limb(hnx - ux * 8.5, hny - uy * 8.5, tx, ty, 4, maceCfg.level >= 2 ? '#592e1a' : '#7a5a3a');
        const headR = 7.2 + maceCfg.level * 0.55;
        X.fillStyle = P.sg > 0 ? '#ffd27a' : maceCfg.headColor;
        X.beginPath();
        X.arc(tx, ty, headR, 0, 7);
        X.fill();
        X.strokeStyle = maceCfg.trimColor;
        X.lineWidth = 2;
        X.stroke();
        X.fillStyle = P.sg > 0 ? '#fff0b0' : maceCfg.level >= 2 ? '#fff4d8' : maceCfg.trimColor;
        for (let k = 0; k < 6; k++) {
          const an = k * 1.047 + (at ? pg * 3 : 0);
          X.beginPath();
          X.moveTo(tx + Math.cos(an) * (headR - 1.5), ty + Math.sin(an) * (headR - 1.5));
          X.lineTo(
            tx + Math.cos(an + 0.18) * (11.5 + maceCfg.level * 0.85),
            ty + Math.sin(an + 0.18) * (11.5 + maceCfg.level * 0.85)
          );
          X.lineTo(tx + Math.cos(an + 0.4) * (headR - 1.5), ty + Math.sin(an + 0.4) * (headR - 1.5));
          X.fill();
        }
        if (P.sg > 0 || maceCfg.level >= 1) this.glow(tx, ty, 15 + maceCfg.level * 4, maceCfg.glowColor);
      }

      // Two-handed assist arm gripping the Gurz lower haft during heavy slam
      if (usingTwoHandedMace) {
        const assistX = hnx - ux * 5.2;
        const assistY = hny - uy * 5.2;
        this.drawArticulatedHeroArm(sx - f * 2, sy + 1.5, assistX, assistY, ux, uy, f, f, true);
      }

      // Dominant Weapon Arm + Sculpted Hand Gripping Hilt (natural anatomical elbow bend: bendDir = f)
      if (pup) drawPuppetSwordArm(X, hnx, hny);
          else this.drawArticulatedHeroArm(shX, shY, hnx, hny, ux, uy, f, f, true);
      if (pup) X.restore();
    }

    // Tapered weapon trail ribbon
    for (let i = this.swordTrail.length - 1; i >= 0; i--) {
      this.swordTrail[i].a -= 0.12;
      if (this.swordTrail[i].a <= 0) this.swordTrail.splice(i, 1);
    }
    if (this.swordTrail.length > 1) {
      X.save();
      X.globalCompositeOperation = 'lighter';
      for (let i = 1; i < this.swordTrail.length; i++) {
        const p0 = this.swordTrail[i - 1];
        const p1 = this.swordTrail[i];
        X.globalAlpha = Math.max(0, p1.a * 0.65);
        X.fillStyle = P.sg > 0 ? '#ffd764' : vTier.trailColor;
        X.beginPath();
        X.moveTo(p0.x1 - cam, p0.y1);
        X.lineTo(p0.x2 - cam, p0.y2);
        X.lineTo(p1.x2 - cam, p1.y2);
        X.lineTo(p1.x1 - cam, p1.y1);
        X.closePath();
        X.fill();
      }
      X.restore();
    }

    if (at && pg > 0.1 && pg < 0.85) {
      X.globalCompositeOperation = 'lighter';
      X.globalAlpha = Math.max(0, 0.85 * (1 - pg));
      X.strokeStyle = P.sg > 0 ? '#ffe082' : gz ? maceCfg.headColor : vTier.bladeColor;
      X.lineWidth = gz ? 12 : 9;
      X.lineCap = 'round';
      X.beginPath();
      const th = (v: number) => (f > 0 ? v : Math.PI - v);
      const slashReach = (gz ? 43 : 38) + (gz ? maceCfg.reachBonus : wCfg.reachBonus) * 0.42;
      X.arc(shX, shY, slashReach, th(R[0]), th(armA), armA < R[0] !== f < 0);
      X.stroke();
      X.globalAlpha = 1;
      X.globalCompositeOperation = 'source-over';
    }

    // Off-hand (non-sword hand) raised forward holding the Achaemenid Shield while blocking!
    if (isBlocking && !clinging) {
      const offHandX = sx + f * 15.5;
      const offHandY = sy + 8.5;
      if (!pup) this.drawArticulatedHeroArm(sx - f * 1, sy + 2, offHandX, offHandY, f, 0, f, f, true);
      this.drawAchaemenidShield(offHandX + f * 2.5, offHandY - 1, f, true, 12.5, P.par);

      // Subtle Golden Deflection Ripple Arc around shield
      const r = 21 + (17 - P.par) * 1.3;
      X.strokeStyle = `rgba(255,236,160,${(P.par / 17) * 0.72})`;
      X.lineWidth = 2.8;
      X.beginPath();
      X.arc(offHandX + f * 2, offHandY - 1, r, f > 0 ? -1.15 : Math.PI - 1.15, f > 0 ? 1.15 : Math.PI + 1.15);
      X.stroke();
    }

    if (!clinging && (bowAiming || P.sh > 0)) {
      const bowOrg = heroBowOrigin(x - 12, y, f, crouchT);
      const bowShX = pup ? bowOrg.x : x + ln + f * 3.5;
      const bowShY = pup ? bowOrg.y : y - 49 - hup + bob;
      const aimAng = bowAiming ? bowAimAngle : bowAimAngle || (f > 0 ? 0 : Math.PI);
      const bowR = 14;
      const a0 = -1.08;
      const a1 = 1.08;
      const cx = 6;
      const stringRestX = pup ? HERO_BOW_GEOM.tipX : cx + bowR * Math.cos(a1);
      const pullOffset = pup ? (bowAiming ? -HERO_BOW_PULL : 0) : bowAiming ? -7.5 : P.sh > 6 ? -8 : 0;
      const nockX = stringRestX + pullOffset;
      const tipX = cx + bowR + 11;

      X.save();
      X.translate(bowShX, bowShY);
      X.rotate(aimAng);

      if (bowCfg.level >= 1 || bowAiming) {
        this.glow(cx + 8, 0, (bowAiming ? 18 : 13) + bowCfg.level * 4, bowCfg.glowColor);
      }

      if (pup) {
        drawHeroBow(X);
      } else {
        X.strokeStyle = bowCfg.woodColor;
        X.lineWidth = 2.8;
        X.lineCap = 'round';
        X.beginPath();
        X.arc(cx, 0, bowR, a0, a1);
        X.stroke();

        // Decorative gilded/elemental bow tips
        X.fillStyle = bowCfg.trimColor;
        for (const tipAng of [a0, a1]) {
          X.beginPath();
          X.arc(cx + bowR * Math.cos(tipAng), bowR * Math.sin(tipAng), 2.1, 0, 7);
          X.fill();
        }
      }

      // Bowstring drawn back smoothly toward nock
      X.strokeStyle = bowCfg.level >= 3 ? '#c8f8ff' : '#f6f0d0';
      X.lineWidth = 1.1;
      X.beginPath();
      X.moveTo(pup ? HERO_BOW_GEOM.tipX : cx + bowR * Math.cos(a0), pup ? -HERO_BOW_GEOM.tipY : bowR * Math.sin(a0));
      X.lineTo(nockX, 0);
      X.lineTo(pup ? HERO_BOW_GEOM.tipX : cx + bowR * Math.cos(a1), pup ? HERO_BOW_GEOM.tipY : bowR * Math.sin(a1));
      X.stroke();

      // Nocked arrow shaft & broadhead tip
      if (pup) {
        if (bowAiming) drawHeroArrow(X, nockX);
      } else {
        this.limb(nockX, 0, tipX, 0, 1.9, bowCfg.arrowColor);
        X.fillStyle = bowCfg.trimColor;
        X.beginPath();
        X.moveTo(tipX + 5, 0);
        X.lineTo(tipX - 2, -3);
        X.lineTo(tipX - 2, 3);
        X.closePath();
        X.fill();
      }

      // Front Bow Arm gripping bow riser + Back Drawing Arm pinching the nocked string!
      if (pup) {
        drawHeroBowArms(X, HERO_BOW_GEOM.gripX, nockX, aimAng);
      } else {
        this.drawArticulatedHeroArm(0, 0, cx + bowR * 0.94, 0, 1, 0, 1, -1, true);
        this.drawArticulatedHeroArm(-4, 1.5, nockX - 1.5, 0.5, 1, 0, 1, 1, true);
      }

      X.restore();
    }

    if (P.fl > 0) X.restore();
    if (proceduralClingTransform) X.restore();
    X.restore();
  }

  private drawCape(rc: RenderContextState, bob: number): void {
    const ch = rc.customHero;
    if (puppetReady() && !ch) return; // cape is part of the puppet hero art
    if (ch?.capeStyle === 'none') return;
    const X = this.X;
    const P = rc.P;
    const f = P.f;
    const tick = rc.tick;
    const speedMag = Math.min(12, Math.abs(P.vx));
    const airborne = !P.g;
    const airBillow = airborne ? Math.max(-10, Math.min(14, -P.vy * 1.15)) : 0;
    const dashPull = P.dash > 0 ? 11 : 0;
    const crouchDrop = (P.crouchT ?? (P.crouch ? 1 : 0)) * 18;
    const clingDrop = P.clingKind === 'rope' || P.clingKind === 'pipe_h' ? 11 : 0;
    const ax = P.x + 12 - rc.cam - f * 2 + (P.dash > 0 ? f * 6 : 0) + (P.clingKind === 'rope' ? -Math.sin(P.clingAng ?? 0) * 6 : 0);
    const ay = P.y - 51 + bob + (P.dash > 0 ? 8 : 0) + crouchDrop + clingDrop;

    const segCount = 7;
    const cp: Array<[number, number, number]> = [];
    for (let i = 0; i <= segCount; i++) {
      const k = i / segCount;
      const trIdx = Math.min(rc.tr.length - 1, i);
      const trPt = rc.tr[trIdx];
      const trDx = trPt ? trPt.x - rc.cam - ax : 0;
      const trDy = trPt ? trPt.y - (P.y - 46) : 0;
      const trailBlend = Math.min(0.65, speedMag * 0.08 + (airborne ? 0.35 : 0));

      const breezeWave =
        Math.sin(tick * 0.13 - i * 0.72) * (1.8 + k * (2.6 + speedMag * 0.42 + (airborne ? 3.2 : 0)));
      const restBackX = -f * (3 + k * (12 + speedMag * 1.35 + dashPull));
      const px = ax + restBackX * (1 - trailBlend * 0.38) + trDx * trailBlend * 0.62 + breezeWave * 0.52;

      const dropH = (35 - dashPull * 1.15) * k;
      const windLift = -k * (speedMag * 0.78 + dashPull * 1.1) + k * airBillow;
      const clothFlutterY = Math.cos(tick * 0.15 - i * 0.8) * (0.6 + k * 1.8);
      const py = ay + (dropH + windLift) * (1 - trailBlend * 0.25) + trDy * trailBlend * 0.35 + clothFlutterY;

      const halfWidth = (ch?.capeStyle === 'scarf' ? 2.8 : 4.2) + k * (ch?.capeStyle === 'scarf' ? 4.2 : 7.8);
      cp.push([px, py, halfWidth]);
    }

    if (cp.length < 3) return;
    const tail = cp[cp.length - 1];

    X.save();
    // 1. Cape Silhouette (with slightly jagged fur/tattered hem at bottom)
    X.beginPath();
    cp.forEach((p, i) => (i ? X.lineTo(p[0], p[1] - p[2] * 0.42) : X.moveTo(p[0], p[1] - p[2] * 0.42)));
    X.lineTo(tail[0] - f * 2.5, tail[1] + 2);
    for (let i = cp.length - 1; i >= 0; i--) {
      X.lineTo(cp[i][0], cp[i][1] + cp[i][2] * 0.92);
    }
    X.closePath();

    const cg = X.createLinearGradient(cp[0][0], cp[0][1], tail[0], tail[1]);
    if (ch && ch.capeStyle !== 'leopard') {
      cg.addColorStop(0, ch.capeColor);
      cg.addColorStop(0.55, ch.primaryColor);
      cg.addColorStop(1, ch.secondaryColor);
    } else {
      cg.addColorStop(0, ch?.capeColor || '#f0be67');
      cg.addColorStop(0.35, '#d68e36');
      cg.addColorStop(0.75, '#a86220');
      cg.addColorStop(1, '#6e3a12');
    }
    X.fillStyle = cg;
    X.fill();

    // 2. Clipped Leopard Rosette Spots (or clean mantle on royal/tattered/scarf)
    X.save();
    X.clip();
    if (!ch || ch.capeStyle === 'leopard') {
      const spots: Array<[number, number, number, number]> = [
        [0.24, 0.15, 2.3, 1.8],
        [0.36, -0.1, 2.1, 1.7],
        [0.44, 0.45, 2.6, 2.0],
        [0.54, 0.05, 2.4, 2.0],
        [0.64, 0.56, 2.7, 2.1],
        [0.72, -0.08, 2.2, 1.8],
        [0.82, 0.36, 2.8, 2.2],
        [0.88, 0.72, 2.3, 1.9],
        [0.6, 0.28, 2.0, 1.7],
      ];
      for (const [kPos, wFrac, rx, ry] of spots) {
        const idxF = kPos * (cp.length - 1);
        const i0 = Math.floor(idxF);
        const i1 = Math.min(cp.length - 1, i0 + 1);
        const frac = idxF - i0;
        const sx = cp[i0][0] + (cp[i1][0] - cp[i0][0]) * frac;
        const syMid =
          (cp[i0][1] + cp[i0][2] * 0.25) * (1 - frac) + (cp[i1][1] + cp[i1][2] * 0.25) * frac;
        const span = cp[i0][2] * (1 - frac) + cp[i1][2] * frac;
        const sy = syMid + wFrac * span * 0.75;

        // Dark brown outer rosette ring + warm russet core
        X.fillStyle = '#381909';
        X.beginPath();
        X.ellipse(sx, sy, rx, ry, kPos * 0.5, 0, Math.PI * 2);
        X.fill();
        X.fillStyle = '#b46e26';
        X.beginPath();
        X.ellipse(sx, sy, rx * 0.45, ry * 0.45, 0, 0, Math.PI * 2);
        X.fill();
      }
    }

    // Fur cream shoulder mantle across top clasp
    X.fillStyle = ch ? ch.accentColor : '#f5e1b5';
    X.beginPath();
    X.ellipse(ax - f * 2, ay + 2.5, 11.5, 5.2, f * 0.2, 0, Math.PI * 2);
    X.fill();
    X.restore();

    // 3. Outer dark fur outline & golden Persian border hem
    X.strokeStyle = 'rgba(26, 10, 6, 0.75)';
    X.lineWidth = 1.25;
    X.stroke();

    X.strokeStyle = ch?.accentColor || '#f4ca5c';
    X.lineWidth = 1.65;
    X.beginPath();
    cp.forEach((p, i) => (i ? X.lineTo(p[0], p[1] + p[2] * 0.92) : X.moveTo(p[0], p[1] + p[2] * 0.92)));
    X.stroke();

    // Twin golden shoulder clasp brooches holding the leopard pelt
    X.fillStyle = '#ffe180';
    X.beginPath();
    X.arc(ax + f * 1.5, ay + 2, 2.3, 0, Math.PI * 2);
    X.fill();
    X.strokeStyle = '#5c3310';
    X.lineWidth = 0.8;
    X.stroke();
    X.restore();
  }

  private drawEnemyTelegraph(tx: number, ty: number, tick: number, color = '#ff5a3c', scale = 1): void {
    const X = this.X;
    const pulse = 0.55 + 0.45 * Math.sin(tick * 0.42);
    const r = (10 + pulse * 6) * scale;
    X.save();
    this.glow(tx, ty, 24 * scale, `${color}55`);
    X.strokeStyle = color;
    X.globalAlpha *= 0.65 + pulse * 0.35;
    X.lineWidth = 1.8 * scale;
    X.beginPath();
    X.arc(tx, ty, r, 0, Math.PI * 2);
    X.stroke();
    // Sharp steel-flare cross
    X.fillStyle = '#fff5d8';
    X.beginPath();
    X.moveTo(tx, ty - r * 1.45);
    X.lineTo(tx + 2.4 * scale, ty);
    X.lineTo(tx, ty + r * 1.45);
    X.lineTo(tx - 2.4 * scale, ty);
    X.closePath();
    X.fill();
    X.beginPath();
    X.moveTo(tx - r * 1.35, ty);
    X.lineTo(tx, ty + 2 * scale);
    X.lineTo(tx + r * 1.35, ty);
    X.lineTo(tx, ty - 2 * scale);
    X.closePath();
    X.fill();
    X.restore();
  }

  private drawStunnedEmbers(x: number, y: number, tick: number, count = 3, rx = 18): void {
    const X = this.X;
    X.save();
    X.strokeStyle = 'rgba(246, 217, 138, 0.48)';
    X.lineWidth = 1.2;
    X.beginPath();
    X.ellipse(x, y, rx, rx * 0.28, 0, 0, Math.PI * 2);
    X.stroke();
    for (let i = 0; i < count; i++) {
      const a = tick * 0.14 + (i * Math.PI * 2) / count;
      const sx = x + Math.cos(a) * rx;
      const sy = y + Math.sin(a) * rx * 0.28;
      X.fillStyle = i % 2 === 0 ? '#ffe494' : '#d9a441';
      X.beginPath();
      X.moveTo(sx, sy - 4);
      X.lineTo(sx + 3, sy);
      X.lineTo(sx, sy + 4);
      X.lineTo(sx - 3, sy);
      X.closePath();
      X.fill();
    }
    X.restore();
  }

  private drawSoldier(e: EnemyEntity, cam: number, tick: number): void {
    const X = this.X;
    if (e.dead && e.t > 50) return;
    const f = e.d || 1;
    const x = e.x + 14 - cam;
    const leapY = e.leapY || 0;
    const y = e.y + leapY;
    const sg = e.st === 4;
    const w = e.st === 1;
    const s = e.st === 2;
    const bowAim = e.st === 6;
    const vaulting = e.st === 5;
    const fl = e.fl > 0;
    const walkPhase = tick * 0.22 + e.x * 0.05;
    const stride = vaulting ? f * 0.8 : e.st === 0 ? Math.sin(walkPhase) : s ? f * 0.95 : w ? -f * 0.45 : 0;
    const lift = vaulting ? 8 : e.st === 0 ? Math.abs(Math.cos(walkPhase)) * 2.8 : 0;
    const lean = w ? -f * 3 : s ? f * 5 : vaulting ? f * 6 : bowAim ? -f * 2 : 0;

    X.save();
    X.globalAlpha = e.dead ? 1 - e.t / 50 : 1;
    this.shad(x, e.y, Math.max(12, 21 + leapY * 0.16), cam);

    const ironDark = fl ? '#fff' : sg ? '#3c364d' : '#181424';
    const ironMid = fl ? '#fff' : sg ? '#5e5678' : '#322b47';
    const ironHi = fl ? '#fff' : sg ? '#8a80a8' : '#635884';
    const trimGold = fl ? '#fff' : '#c6933c';
    const clothCol = fl ? '#fff' : '#4f1320';

    // Weathered war cloak with layered depth folds
    const clG = X.createLinearGradient(x, y - 54, x - f * 30, y - 4);
    clG.addColorStop(0, clothCol);
    clG.addColorStop(0.6, fl ? '#fff' : '#2a0913');
    clG.addColorStop(1, fl ? '#fff' : '#12040a');
    X.fillStyle = clG;
    X.beginPath();
    X.moveTo(x - f * 6 + lean * 0.4, y - 52);
    X.quadraticCurveTo(x - f * 20, y - 34, x - f * 31 - stride * 4, y - 6);
    X.lineTo(x - f * 21, y - 3);
    X.lineTo(x - f * 15, y - 13);
    X.lineTo(x - f * 8, y - 4);
    X.lineTo(x - f * 2, y - 14);
    X.closePath();
    X.fill();
    X.strokeStyle = 'rgba(198,147,60,0.35)';
    X.lineWidth = 0.9;
    X.stroke();

    // Articulated armored legs with shin greaves & pointed war-boots
    for (const side of [-1, 1]) {
      const legSwing = side * stride * 8;
      const hx = x + side * 4;
      const hy = y - 26;
      const kx = hx + legSwing * 0.55 + f * 3;
      const ky = y - 13 - (side > 0 ? lift * 0.45 : 0);
      const fx = hx + legSwing;
      const fy = y - 2 - (side * stride > 0 ? lift * 0.5 : 0);
      this.drawTaperedLimb(hx, hy, kx, ky, 4.4, 3.3, side < 0 ? ironDark : ironMid);
      this.drawTaperedLimb(kx, ky, fx, fy, 3.5, 2.5, side < 0 ? ironDark : ironMid);
      // Angular knee-cop
      X.fillStyle = trimGold;
      X.beginPath();
      X.moveTo(kx + f * 3.5, ky);
      X.lineTo(kx - 1, ky - 2.5);
      X.lineTo(kx - 1, ky + 2.5);
      X.closePath();
      X.fill();
      // Pointed sabaton boot
      X.fillStyle = ironDark;
      X.beginPath();
      X.moveTo(fx - f * 2, fy + 1.5);
      X.lineTo(fx + f * 6.5, fy + 1.5);
      X.lineTo(fx + f * 3, fy - 2.5);
      X.lineTo(fx - f * 2, fy - 2);
      X.closePath();
      X.fill();
    }

    // Leather & crimson pteruges (segmented battle kilt)
    for (let pt = -2; pt <= 2; pt++) {
      X.fillStyle = pt % 2 === 0 ? clothCol : '#281729';
      X.fillRect(x + pt * 4 - 2, y - 28, 3.6, 11);
      X.strokeStyle = 'rgba(198,147,60,0.45)';
      X.lineWidth = 0.7;
      X.strokeRect(x + pt * 4 - 2, y - 28, 3.6, 11);
    }

    // Sculpted V-tapered lamellar cuirass
    const tg = X.createLinearGradient(x - 12 + lean, 0, x + 12 + lean, 0);
    tg.addColorStop(0, f > 0 ? ironDark : ironHi);
    tg.addColorStop(0.55, ironMid);
    tg.addColorStop(1, f > 0 ? ironHi : ironDark);
    X.fillStyle = tg;
    X.beginPath();
    X.moveTo(x - 12 + lean * 0.6, y - 52);
    X.lineTo(x + 12 + lean * 0.6, y - 52);
    X.lineTo(x + 7.5 + lean * 0.2, y - 27);
    X.lineTo(x - 7.5 + lean * 0.2, y - 27);
    X.closePath();
    X.fill();
    X.strokeStyle = '#0d0914';
    X.lineWidth = 1.2;
    X.stroke();

    // Overlapping curved bronze scale bands + belt buckle
    X.strokeStyle = trimGold;
    X.lineWidth = 1.1;
    for (let r = 0; r < 3; r++) {
      const ry = y - 45 + r * 5.2;
      X.beginPath();
      X.moveTo(x - 9.5 + r + lean * 0.45, ry);
      X.quadraticCurveTo(x + f * 2 + lean * 0.45, ry + 2.2, x + 9.5 - r + lean * 0.45, ry);
      X.stroke();
    }
    X.fillStyle = trimGold;
    X.fillRect(x - 8 + lean * 0.2, y - 29, 16, 3);

    // Layered angular shoulder pauldrons
    for (const m of [-1, 1]) {
      X.fillStyle = fl ? '#fff' : '#40345c';
      X.beginPath();
      X.moveTo(x + m * 7 + lean * 0.6, y - 52);
      X.lineTo(x + m * 15 + lean * 0.6, y - 48);
      X.lineTo(x + m * 12 + lean * 0.6, y - 42);
      X.lineTo(x + m * 6 + lean * 0.6, y - 44);
      X.closePath();
      X.fill();
      X.strokeStyle = trimGold;
      X.lineWidth = 1;
      X.stroke();
    }

    // Angular Persian Kulah-Khud Helmet + mail aventail + sharp visor slit (non-cartoon!)
    const hxHead = x + lean * 0.8;
    // Chainmail neck aventail
    X.fillStyle = fl ? '#fff' : '#252035';
    X.fillRect(hxHead - 6.5, y - 57, 13, 6);

    // Sculpted pointed war-helm
    X.fillStyle = tg;
    X.beginPath();
    X.moveTo(hxHead - 8.5, y - 57);
    X.lineTo(hxHead - 7, y - 66);
    X.lineTo(hxHead + f * 1, y - 74);
    X.lineTo(hxHead + 7.5, y - 66);
    X.lineTo(hxHead + 8.5, y - 57);
    X.closePath();
    X.fill();
    X.strokeStyle = '#0d0914';
    X.lineWidth = 1.2;
    X.stroke();

    // Flowing dark crimson horsehair crest
    X.fillStyle = fl ? '#fff' : '#781926';
    X.beginPath();
    X.moveTo(hxHead - f * 2, y - 71);
    X.quadraticCurveTo(hxHead - f * 15, y - 75, hxHead - f * 19, y - 56);
    X.quadraticCurveTo(hxHead - f * 10, y - 63, hxHead - f * 3, y - 65);
    X.closePath();
    X.fill();

    // Nasal bar + brow plate + narrow menacing visor slit
    X.fillStyle = trimGold;
    X.fillRect(hxHead - 8, y - 63, 16, 2);
    X.fillStyle = ironDark;
    X.fillRect(hxHead + f * 3 - 2.5, y - 61, 5.5, 5);
    const ex = hxHead + f * 4.5;
    X.fillStyle = sg ? '#9098a8' : '#ff3c28';
    X.fillRect(ex - 2.6, y - 60, 5.2, 1.8);
    if (!sg) {
      X.fillStyle = '#fff0b8';
      X.fillRect(ex, y - 59.8, 1.8, 1.4);
    }
    this.glow(ex, y - 59, 14, sg ? 'rgba(120,130,170,0.18)' : 'rgba(255,60,40,0.38)');
    this.Lt.push([hxHead, y - 59, 85, 240, 65, 45, 0.45]);

    // Rear gauntlet arm + Front sword arm + Shamshir curved scimitar
    this.drawTaperedLimb(x - f * 7 + lean * 0.5, y - 47, x - f * 12, y - 31, 3.2, 2.3, ironDark);

    const tip = w ? [x + f * 10, y - 108] : s ? [x + f * 64, y - 40] : [x + f * 32, y - 30];
    const hn = w ? [x + f * 9 + lean * 0.5, y - 68] : s ? [x + f * 29, y - 44] : [x + f * 17, y - 38];
    const elbow = [(x + f * 8 + hn[0]) * 0.5 - f * 3, (y - 47 + hn[1]) * 0.5 + 3];
    this.drawTaperedLimb(x + f * 8 + lean * 0.5, y - 47, elbow[0], elbow[1], 3.7, 2.8, ironMid);
    this.drawTaperedLimb(elbow[0], elbow[1], hn[0], hn[1], 3, 2.4, trimGold);

    const mx2 = (hn[0] + tip[0]) / 2 + f * 8;
    const my2 = (hn[1] + tip[1]) / 2 - 8;
    // Crossguard
    X.strokeStyle = trimGold;
    X.lineWidth = 2.6;
    X.beginPath();
    X.moveTo(hn[0] - 3, hn[1] - 3);
    X.lineTo(hn[0] + 3, hn[1] + 3);
    X.stroke();
    // Steel shamshir blade with specular fuller edge
    X.strokeStyle = w ? '#ff8566' : '#aeb8d8';
    X.lineWidth = 4.2;
    X.lineCap = 'round';
    X.beginPath();
    X.moveTo(hn[0], hn[1]);
    X.quadraticCurveTo(mx2, my2, tip[0], tip[1]);
    X.stroke();
    X.strokeStyle = '#f8fbff';
    X.lineWidth = 1.2;
    X.stroke();

    if (s) {
      X.strokeStyle = 'rgba(255,105,80,0.52)';
      X.lineWidth = 2.8;
      X.beginPath();
      X.arc(x + f * 16, y - 42, 42, f > 0 ? -0.9 : Math.PI - 0.5, f > 0 ? 0.5 : Math.PI + 0.9);
      X.stroke();
    }

    if (e.shieldRaise && e.shieldRaise > 0) {
      // Tactical raised Persian sipar buckler telegraph
      const sx = x + f * 17;
      const sy = y - 40;
      X.save();
      X.fillStyle = '#362b4d';
      X.strokeStyle = '#ffd978';
      X.lineWidth = 2.4;
      X.beginPath();
      X.ellipse(sx, sy, 6, 17, 0, 0, Math.PI * 2);
      X.fill();
      X.stroke();
      X.fillStyle = '#ffeaa8';
      X.beginPath();
      X.arc(sx + f * 2, sy, 2.8, 0, Math.PI * 2);
      X.fill();
      this.glow(sx, sy, 18, 'rgba(130, 225, 255, 0.35)');
      X.restore();
    }
    if (bowAim) {
      // Hybrid Sword+Bow mode: draw recurve horn bow & war arrow aim
      const bx = x + f * 12;
      const by = y - 43;
      this.drawTaperedLimb(x + f * 6, y - 47, bx, by, 3.3, 2.4, ironMid);
      X.strokeStyle = trimGold;
      X.lineWidth = 3;
      X.beginPath();
      const ba0 = f > 0 ? -1.15 : Math.PI - 1.15;
      const ba1 = f > 0 ? 1.15 : Math.PI + 1.15;
      X.arc(bx, by, 17, ba0, ba1);
      X.stroke();
      const bPull = bx - f * 8;
      X.strokeStyle = '#e8f7ff';
      X.lineWidth = 1;
      X.beginPath();
      X.moveTo(bx + Math.cos(ba0) * 17, by + Math.sin(ba0) * 17);
      X.lineTo(bPull, by);
      X.lineTo(bx + Math.cos(ba1) * 17, by + Math.sin(ba1) * 17);
      X.stroke();
      this.limb(bPull, by, bx + f * 24, by, 2.2, '#ff8e5a');
      this.drawEnemyTelegraph(bx + f * 25, by, tick, '#ff9f40', 0.8);
    }
    if (w) {
      this.drawEnemyTelegraph(tip[0], tip[1], tick, '#ff4530', 1);
    }
    if (e.guardianGateId && !e.dead) {
      X.fillStyle = '#ff9842';
      X.beginPath();
      X.moveTo(hxHead, y - 90);
      X.lineTo(hxHead + 5, y - 84);
      X.lineTo(hxHead, y - 78);
      X.lineTo(hxHead - 5, y - 84);
      X.closePath();
      X.fill();
      X.strokeStyle = '#fff2c2';
      X.lineWidth = 1;
      X.stroke();
    }
    if (sg) this.drawStunnedEmbers(hxHead, y - 82, tick, 3, 16);
    X.restore();
  }

  private drawFoeType(e: EnemyEntity, cam: number, tick: number): void {
    const X = this.X;
    if (e.dead && e.t > 50) return;
    const f = e.d || 1;
    const x = e.x + 14 - cam;
    const leapY = e.leapY || 0;
    const y = e.y + leapY;
    const ty = e.ty;
    const fl = e.fl > 0;
    const sg = e.st === 4;
    const t = tick;
    const B = fl ? '#fff' : sg ? '#4e4666' : null;
    X.save();
    X.globalAlpha = e.dead ? 1 - e.t / 50 : 1;
    if (ty !== 'w') this.shad(x, e.y, Math.max(12, (ty === 'b' ? 30 : ty === 'c' ? 28 : ty === 'g' ? 26 : 19) + leapY * 0.16), cam);

    const eyeSlit = (ex: number, y2: number, c: string, r = 9) => {
      X.fillStyle = c;
      X.beginPath();
      X.moveTo(ex - 3.2, y2 - 0.8);
      X.lineTo(ex + 3.2, y2 - 1.6 * f);
      X.lineTo(ex + 2.4, y2 + 1.2);
      X.lineTo(ex - 2.6, y2 + 1.4);
      X.closePath();
      X.fill();
      X.fillStyle = '#fff8dc';
      X.fillRect(ex + f * 0.4 - 0.8, y2 - 0.6, 1.6, 1.2);
      this.glow(ex, y2, r, 'rgba(255,60,40,0.28)');
    };

    if (ty === 'a') {
      // Desert & Mountain Phantom Marksman — Lean sculpted cloak, peaked hood & bronze mask, recurve horn bow
      const walk = e.st === 0 ? Math.sin(t * 0.2 + e.x) * 6 : 0;
      for (const side of [-1, 1]) {
        const kx = x + side * 4 + side * walk * 0.5 + f * 2;
        const fx = x + side * 4 + side * walk;
        this.drawTaperedLimb(x + side * 4, y - 24, kx, y - 12, 3.6, 2.8, B || '#182534');
        this.drawTaperedLimb(kx, y - 12, fx, y - 2, 2.8, 2.2, B || '#121d2a');
        X.fillStyle = B || '#25384d';
        X.beginPath();
        X.moveTo(fx - 2, y);
        X.lineTo(fx + f * 5.5, y);
        X.lineTo(fx + f * 2, y - 3);
        X.closePath();
        X.fill();
      }

      // Leather quiver with fletched arrows
      X.save();
      X.translate(x - f * 9, y - 43);
      X.rotate(f * 0.45);
      X.fillStyle = B || '#4e2f1b';
      X.fillRect(-3, -14, 6, 22);
      X.strokeStyle = '#c6933c';
      X.lineWidth = 1;
      X.strokeRect(-3, -14, 6, 22);
      for (let q = -1; q <= 1; q++) {
        X.strokeStyle = '#e06246';
        X.beginPath();
        X.moveTo(q * 1.8, -14);
        X.lineTo(q * 2.2, -21);
        X.stroke();
      }
      X.restore();

      // Draped desert mantle & angular shoulder cowl
      const cg = X.createLinearGradient(x - 12, y - 62, x + 12, y);
      cg.addColorStop(0, B || '#2e4e68');
      cg.addColorStop(1, B || '#0f1b28');
      X.fillStyle = cg;
      X.beginPath();
      X.moveTo(x - 11, y - 9);
      X.lineTo(x - 13, y - 38);
      X.lineTo(x - 6, y - 57);
      X.lineTo(x + 7, y - 55);
      X.lineTo(x + 11, y - 34);
      X.lineTo(x + 9, y - 11);
      X.lineTo(x + 2, y - 16);
      X.lineTo(x - 4, y - 8);
      X.closePath();
      X.fill();
      X.strokeStyle = '#09121c';
      X.lineWidth = 1.2;
      X.stroke();

      // Sash & leather chest strap
      X.strokeStyle = '#32b8a4';
      X.lineWidth = 2;
      X.beginPath();
      X.moveTo(x - 8, y - 26);
      X.lineTo(x + 8, y - 26);
      X.stroke();
      X.strokeStyle = '#c6933c';
      X.lineWidth = 1.4;
      X.beginPath();
      X.moveTo(x - 7, y - 47);
      X.lineTo(x + 7, y - 31);
      X.stroke();

      // Peaked cowl + angular bronze half-mask
      X.fillStyle = B || '#1c2c3c';
      X.beginPath();
      X.moveTo(x - f * 7, y - 53);
      X.lineTo(x - f * 4, y - 66);
      X.lineTo(x + f * 7, y - 63);
      X.lineTo(x + f * 8, y - 51);
      X.closePath();
      X.fill();
      X.fillStyle = B || '#8e6d3d';
      X.beginPath();
      X.moveTo(x + f * 2, y - 57);
      X.lineTo(x + f * 8, y - 57);
      X.lineTo(x + f * 6, y - 49);
      X.lineTo(x + f * 1, y - 50);
      X.closePath();
      X.fill();
      eyeSlit(x + f * 5, y - 59, '#4ef2c4', 10);

      // Composite Persian Horn Bow
      const dr = e.st === 1;
      const cx = x + f * (dr ? 10 : 13);
      const cy = y - 41;
      this.drawTaperedLimb(x + f * 5, y - 47, cx, cy, 3.1, 2.2, B || '#233b52');
      X.strokeStyle = '#b47a3a';
      X.lineWidth = 3.4;
      X.beginPath();
      const a0 = f > 0 ? -1.18 : Math.PI - 1.18;
      const a1 = f > 0 ? 1.18 : Math.PI + 1.18;
      X.arc(cx, cy, 19, a0, a1);
      X.stroke();
      X.strokeStyle = '#d9f8ff';
      X.lineWidth = 1;
      const pullX = dr ? cx - f * 9 : cx - f * 2;
      X.beginPath();
      X.moveTo(cx + Math.cos(a0) * 19, cy + Math.sin(a0) * 19);
      X.lineTo(pullX, cy);
      X.lineTo(cx + Math.cos(a1) * 19, cy + Math.sin(a1) * 19);
      X.stroke();
      if (dr) {
        this.limb(pullX, cy, cx + f * 26, cy, 2.2, '#ff8e5a');
        this.drawEnemyTelegraph(cx + f * 27, cy, t, '#ff9f40', 0.75);
      }
      if (e.st === 7) {
        // Close-range curved dagger counter slash
        X.strokeStyle = '#ff9852';
        X.lineWidth = 3;
        X.beginPath();
        X.arc(x + f * 12, y - 38, 28, f > 0 ? -0.9 : Math.PI - 0.5, f > 0 ? 0.5 : Math.PI + 0.9);
        X.stroke();
        this.drawEnemyTelegraph(x + f * 24, y - 40, t, '#ff6842', 0.75);
      }
    } else if (ty === 'b') {
      // Heavy Ironclad Div-Brute — Angular V-tapered heavy armor torso (non-round), scarred leather harness, flanged war-mace
      const cb = B || '#231736';
      const cbHi = B || '#4b366e';
      const trim = B || '#c6933c';
      const walk = e.st === 0 ? Math.sin(t * 0.16 + e.x) * 6 : 0;

      for (const side of [-1, 1]) {
        const kx = x + side * 12 + side * walk * 0.5;
        const fx = x + side * 13 + side * walk;
        this.drawTaperedLimb(x + side * 11, y - 34, kx, y - 16, 7.6, 5.8, cb);
        this.drawTaperedLimb(kx, y - 16, fx, y - 2, 6, 4.6, B || '#180e28');
        X.fillStyle = trim;
        X.fillRect(kx - 4, y - 18, 8, 3.5);
      }

      // Heavy iron-trimmed tassets
      X.fillStyle = B || '#581724';
      X.beginPath();
      X.moveTo(x - 16, y - 32);
      X.lineTo(x + 16, y - 32);
      X.lineTo(x + 11, y - 13);
      X.lineTo(x - 11, y - 13);
      X.closePath();
      X.fill();

      // Broad angular muscular/armored torso (sculpted V-frame, NOT oval/circle)
      const bg = X.createLinearGradient(x - 30, y - 88, x + 30, y - 30);
      bg.addColorStop(0, cbHi);
      bg.addColorStop(0.5, cb);
      bg.addColorStop(1, B || '#140b22');
      X.fillStyle = bg;
      X.beginPath();
      X.moveTo(x - 28, y - 82);
      X.lineTo(x - 12, y - 91);
      X.lineTo(x + 12, y - 91);
      X.lineTo(x + 28, y - 82);
      X.lineTo(x + 22, y - 50);
      X.lineTo(x + 16, y - 32);
      X.lineTo(x - 16, y - 32);
      X.lineTo(x - 22, y - 50);
      X.closePath();
      X.fill();
      X.strokeStyle = '#0e0618';
      X.lineWidth = 1.8;
      X.stroke();

      // Crossed iron chains & segmented belt
      X.strokeStyle = trim;
      X.lineWidth = 2.6;
      X.beginPath();
      X.moveTo(x - 23, y - 80);
      X.lineTo(x + 18, y - 36);
      X.moveTo(x + 23, y - 80);
      X.lineTo(x - 18, y - 36);
      X.stroke();
      X.fillStyle = trim;
      X.fillRect(x - 18, y - 36, 36, 6);

      // Angular iron shoulder plates
      for (const s of [-1, 1]) {
        X.fillStyle = B || '#503d72';
        X.beginPath();
        X.moveTo(x + s * 16, y - 88);
        X.lineTo(x + s * 34, y - 84);
        X.lineTo(x + s * 31, y - 70);
        X.lineTo(x + s * 20, y - 72);
        X.closePath();
        X.fill();
        X.strokeStyle = trim;
        X.lineWidth = 1.3;
        X.stroke();
        X.fillStyle = '#c8bca6';
        X.beginPath();
        X.moveTo(x + s * 24, y - 86);
        X.lineTo(x + s * 34, y - 99);
        X.lineTo(x + s * 31, y - 83);
        X.closePath();
        X.fill();
      }

      // Angular horned siege helm & jagged iron jaw-guard
      X.fillStyle = bg;
      X.beginPath();
      X.moveTo(x - 13, y - 88);
      X.lineTo(x - 14, y - 104);
      X.lineTo(x, y - 112);
      X.lineTo(x + 14, y - 104);
      X.lineTo(x + 13, y - 88);
      X.closePath();
      X.fill();
      X.strokeStyle = '#0e0618';
      X.lineWidth = 1.6;
      X.stroke();
      for (const s of [-1, 1]) {
        X.fillStyle = B || '#bfa984';
        X.beginPath();
        X.moveTo(x + s * 10, y - 103);
        X.quadraticCurveTo(x + s * 26, y - 108, x + s * 21, y - 126);
        X.quadraticCurveTo(x + s * 13, y - 112, x + s * 6, y - 108);
        X.closePath();
        X.fill();
      }
      // Iron face grill
      X.fillStyle = '#150d22';
      X.fillRect(x + f * 2 - 6, y - 96, 12, 8);
      eyeSlit(x + f * 6, y - 100, '#ff4530', 14);

      // Flanged Persian Heavy War-Mace
      const hd = e.st === 1 ? [x + f * 14, y - 152] : e.st === 2 ? [x + f * 72, y - 20] : [x + f * 42, y - 42];
      this.drawTaperedLimb(x + f * 18, y - 68, hd[0], hd[1], 5.2, 3.6, '#6e5234');
      const mg = X.createRadialGradient(hd[0] - 4, hd[1] - 4, 2, hd[0], hd[1], 16);
      mg.addColorStop(0, e.st === 1 ? '#fff0a4' : '#ced6ea');
      mg.addColorStop(1, e.st === 1 ? '#cc7214' : '#3b4258');
      X.fillStyle = mg;
      X.beginPath();
      for (let spk = 0; spk < 8; spk++) {
        const ang = (spk * Math.PI) / 4 + 0.2;
        const rr = spk % 2 === 0 ? 18 : 11;
        if (spk === 0) X.moveTo(hd[0] + Math.cos(ang) * rr, hd[1] + Math.sin(ang) * rr);
        else X.lineTo(hd[0] + Math.cos(ang) * rr, hd[1] + Math.sin(ang) * rr);
      }
      X.closePath();
      X.fill();
      X.strokeStyle = '#160b20';
      X.lineWidth = 1.4;
      X.stroke();
      if (e.st === 1) {
        this.drawEnemyTelegraph(hd[0], hd[1], t, '#ffae30', 1.35);
      }
    } else if (ty === 'w') {
      // Spectral Wraith — Hollow hooded shroud, tarnished bronze rib-plates, cold spirit-ember slits, jagged claws
      const wy = y - 34 + Math.sin(t * 0.08 + e.x) * 5;
      this.glow(x, wy, 48, 'rgba(135,90,235,0.3)');
      this.Lt.push([x, wy, 130, 165, 110, 240, 0.68]);

      const wg = X.createLinearGradient(x, wy - 28, x, wy + 38);
      wg.addColorStop(0, B || 'rgba(195,180,228,0.92)');
      wg.addColorStop(0.5, B || 'rgba(92,58,165,0.82)');
      wg.addColorStop(1, 'rgba(35,12,72,0)');
      X.fillStyle = wg;
      X.beginPath();
      X.moveTo(x - 12, wy - 12);
      X.lineTo(x, wy - 27);
      X.lineTo(x + 12, wy - 12);
      X.lineTo(x + 18, wy + 18);
      for (let i = 0; i < 5; i++) {
        X.lineTo(x + 18 - (i + 0.5) * 7.2, wy + (i % 2 ? 16 : 37 + Math.sin(t * 0.22 + i) * 5));
      }
      X.lineTo(x - 18, wy + 18);
      X.closePath();
      X.fill();

      // Tarnished rib-plate bars
      X.strokeStyle = B || '#23113c';
      X.lineWidth = 1.6;
      for (let r = 0; r < 3; r++) {
        X.beginPath();
        X.moveTo(x - 9 + r, wy + 4 + r * 5);
        X.lineTo(x, wy + 7 + r * 5);
        X.lineTo(x + 9 - r, wy + 4 + r * 5);
        X.stroke();
      }
      // Sharp iron crown
      X.fillStyle = B || '#b88635';
      for (let c = -1; c <= 1; c++) {
        X.beginPath();
        X.moveTo(x + c * 6 - 2, wy - 17);
        X.lineTo(x + c * 7, wy - 28 - (c === 0 ? 5 : 0));
        X.lineTo(x + c * 6 + 2, wy - 17);
        X.closePath();
        X.fill();
      }
      const clawReach = e.st === 2 ? f * 24 : f * 14;
      this.drawTaperedLimb(x + f * 8, wy + 2, x + clawReach, wy + (e.st === 2 ? -2 : 8), 2.8, 1.3, B || '#a98fe0');
      eyeSlit(x + f * 3 - 4, wy - 7, '#d88aff', 8);
      eyeSlit(x + f * 3 + 4, wy - 7, '#d88aff', 8);
      if (e.st === 1) this.drawEnemyTelegraph(x + f * 14, wy - 2, t, '#c478ff', 0.9);
    } else if (ty === 'x') {
      // Ember Alchemist Sapper — Iron furnace hood, riveted bronze fire-tank, angular goggles
      const fz = e.st === 1 && t % 6 < 3;
      const hobble = Math.sin(t * 0.35 + e.x) * 4;
      this.drawTaperedLimb(x - 5, y - 16, x - 7 + hobble, y - 1, 3.6, 2.5, B || '#2b1410');
      this.drawTaperedLimb(x + 5, y - 16, x + 7 - hobble, y - 1, 3.6, 2.5, B || '#2b1410');

      const kegX = x - f * 9;
      const kegY = y - 34;
      X.save();
      X.translate(kegX, kegY);
      X.rotate(-f * 0.22);
      X.fillStyle = fz || fl ? '#fff' : B || '#582917';
      X.fillRect(-9, -14, 18, 25);
      X.strokeStyle = '#b98334';
      X.lineWidth = 1.8;
      X.strokeRect(-9, -14, 18, 25);
      X.fillStyle = fz ? '#ff4418' : '#e8822a';
      X.fillRect(-6, -5, 12, 4);
      X.restore();

      // Hunched armored coat (angular polygon, not round oval)
      X.fillStyle = fz || fl ? '#fff' : B || '#472214';
      X.beginPath();
      X.moveTo(x - 11, y - 37);
      X.lineTo(x + f * 9, y - 40);
      X.lineTo(x + f * 13, y - 24);
      X.lineTo(x + 10, y - 14);
      X.lineTo(x - 11, y - 15);
      X.closePath();
      X.fill();
      X.strokeStyle = '#140806';
      X.lineWidth = 1.4;
      X.stroke();

      // Crimson sash & iron furnace helm
      X.fillStyle = '#9c221d';
      X.fillRect(x - 10, y - 21, 20, 4);
      X.fillStyle = '#332c36';
      X.beginPath();
      X.moveTo(x + f * 2 - 7, y - 34);
      X.lineTo(x + f * 5 - 6, y - 47);
      X.lineTo(x + f * 8 + 4, y - 44);
      X.lineTo(x + f * 9 + 3, y - 33);
      X.closePath();
      X.fill();
      eyeSlit(x + f * 8, y - 40, '#ff7a30', 8);

      this.limb(kegX, kegY - 14, kegX - f * 4, kegY - 26, 2.3, '#ffe27a');
      this.glow(kegX - f * 4, kegY - 28, 15 + (e.st === 1 ? 10 : 0), 'rgba(255,140,40,0.82)');
      this.Lt.push([kegX - f * 4, kegY - 28, 125, 255, 145, 50, 0.68]);
    } else if (ty === 'g') {
      // Dire Shadow Hound — Gaunt predator silhouette, angular shoulder/rib musculature, obsidian spine ridge, war collar
      const cr = e.st === 1 ? 7 : 0;
      const lp = e.st === 2 ? -12 : 0;
      const r = Math.sin(t * 0.42 + e.x) * (e.st === 0 ? 8 : 0);
      const cw = B || '#1c1426';
      const furHi = B || '#3d2d52';
      const by = y - 24 + cr + lp;

      X.strokeStyle = cw;
      X.lineWidth = 4;
      X.lineCap = 'round';
      X.beginPath();
      X.moveTo(x - f * 22, by - 3);
      X.quadraticCurveTo(x - f * 35, by - 11 + Math.sin(t * 0.25) * 3, x - f * 40, by);
      X.stroke();

      for (const pair of [
        { ox: -15, off: -r, col: B || '#120b1b' },
        { ox: 14, off: r, col: B || '#120b1b' },
        { ox: -11, off: r, col: cw },
        { ox: 17, off: -r, col: cw },
      ]) {
        const hipX = x + f * pair.ox;
        const hipY = by + 5;
        const kneeX = hipX - f * 4 + pair.off * 0.5;
        const kneeY = y - 10 + cr * 0.4;
        const pawX = hipX + pair.off;
        const pawY = y - 1;
        this.drawTaperedLimb(hipX, hipY, kneeX, kneeY, 4.1, 2.8, pair.col);
        this.drawTaperedLimb(kneeX, kneeY, pawX, pawY, 2.9, 1.9, pair.col);
      }

      // Sculpted lean predator torso (deep chest, tucked waist)
      const lg = X.createLinearGradient(x, by - 14, x, by + 12);
      lg.addColorStop(0, furHi);
      lg.addColorStop(1, cw);
      X.fillStyle = lg;
      X.beginPath();
      X.moveTo(x - f * 22, by - 7);
      X.lineTo(x + f * 6, by - 12);
      X.lineTo(x + f * 20, by - 8);
      X.lineTo(x + f * 17, by + 10);
      X.lineTo(x - f * 2, by + 7);
      X.lineTo(x - f * 20, by + 5);
      X.closePath();
      X.fill();
      X.strokeStyle = '#0c0514';
      X.lineWidth = 1.4;
      X.stroke();

      // Dorsal obsidian spines + spiked iron collar
      X.fillStyle = B || '#604284';
      for (let k = -1; k <= 1; k++) {
        X.beginPath();
        X.moveTo(x + k * 9 - 3, by - 10);
        X.lineTo(x + k * 9 - f * 2, by - 21);
        X.lineTo(x + k * 9 + 3, by - 10);
        X.closePath();
        X.fill();
      }
      X.strokeStyle = '#c6933c';
      X.lineWidth = 2.6;
      X.beginPath();
      X.moveTo(x + f * 15, by - 10);
      X.lineTo(x + f * 19, by + 4);
      X.stroke();

      // Angular lupine skull & snout
      const hx = x + f * 24;
      const hy = by - 8;
      X.fillStyle = lg;
      X.beginPath();
      X.moveTo(hx - f * 9, hy - 8);
      X.lineTo(hx + f * 4, hy - 9);
      X.lineTo(hx + f * 16, hy - 2);
      X.lineTo(hx + f * 15, hy + 4);
      X.lineTo(hx - f * 6, hy + 5);
      X.closePath();
      X.fill();
      X.stroke();
      X.beginPath();
      X.moveTo(hx - f * 4, hy - 8);
      X.lineTo(hx - f * 9, hy - 18);
      X.lineTo(hx + f * 1, hy - 9);
      X.closePath();
      X.fill();
      // Fangs
      X.fillStyle = '#f5ebd8';
      X.beginPath();
      X.moveTo(hx + f * 12, hy + 3);
      X.lineTo(hx + f * 13, hy + 7);
      X.lineTo(hx + f * 14, hy + 3);
      X.fill();
      eyeSlit(hx + f * 5, hy - 4, '#ff9a30', 9);
      if (e.st === 1) this.drawEnemyTelegraph(hx + f * 10, hy - 2, t, '#ff9a30', 0.85);
    } else if (ty === 'c') {
      // Armored Desert Scorpion — Angular overlapping chitin plates, serrated mandibles, curved venom stinger
      const cs = B || '#582315';
      const csHi = B || '#9e4e2d';
      const trim = B || '#d49a3a';
      const tl = e.st === 1 ? 1 : e.st === 2 ? 2 : 0;

      for (let l = 0; l < 4; l++) {
        const lx = x - f * (l * 8 - 10);
        const step = Math.sin(t * 0.35 + l * 1.4) * 3.5;
        this.drawTaperedLimb(lx, y - 12, lx - f * 4, y - 19, 2.7, 1.9, cs);
        this.drawTaperedLimb(lx - f * 4, y - 19, lx + step, y - 1, 2.3, 1.4, cs);
      }

      for (let k = 0; k < 4; k++) {
        const sgG = X.createLinearGradient(0, y - 26, 0, y - 6);
        sgG.addColorStop(0, csHi);
        sgG.addColorStop(1, cs);
        X.fillStyle = sgG;
        const px = x - f * (k * 10 - 8);
        const pw = 11 - k * 0.8;
        const ph = 9 - k * 0.6;
        X.beginPath();
        X.moveTo(px - pw, y - 13);
        X.lineTo(px - pw * 0.6, y - 14 - ph);
        X.lineTo(px + pw * 0.6, y - 14 - ph);
        X.lineTo(px + pw, y - 13);
        X.lineTo(px + pw * 0.5, y - 8);
        X.lineTo(px - pw * 0.5, y - 8);
        X.closePath();
        X.fill();
        X.strokeStyle = trim;
        X.lineWidth = 1;
        X.stroke();
      }

      const pinch = Math.sin(t * 0.25) * 3;
      const clX = x + f * 26;
      const clY = y - 15;
      this.drawTaperedLimb(x + f * 15, y - 16, clX, clY, 3.8, 3, csHi);
      X.fillStyle = trim;
      X.beginPath();
      X.moveTo(clX, clY);
      X.quadraticCurveTo(clX + f * 14, clY - 10 - pinch, clX + f * 17, clY - 3 - pinch);
      X.lineTo(clX + f * 6, clY - 1);
      X.fill();
      X.beginPath();
      X.moveTo(clX, clY);
      X.quadraticCurveTo(clX + f * 14, clY + 10 + pinch, clX + f * 17, clY + 3 + pinch);
      X.lineTo(clX + f * 6, clY + 1);
      X.fill();

      const tp = tl === 2 ? [x + f * 72, y - 30] : tl === 1 ? [x + f * 10, y - 88] : [x + f * 6, y - 62];
      X.strokeStyle = cs;
      X.lineWidth = 7;
      X.lineCap = 'round';
      X.beginPath();
      X.moveTo(x - f * 32, y - 16);
      X.quadraticCurveTo(x - f * 56, y - 62, tp[0], tp[1]);
      X.stroke();
      X.strokeStyle = trim;
      X.lineWidth = 1.4;
      X.stroke();
      this.glow(tp[0], tp[1], 15, 'rgba(255,176,46,0.48)');
      X.fillStyle = '#ffb02e';
      X.beginPath();
      X.moveTo(tp[0], tp[1] - 6);
      X.lineTo(tp[0] + f * 9, tp[1]);
      X.lineTo(tp[0], tp[1] + 5);
      X.lineTo(tp[0] - f * 5, tp[1]);
      X.closePath();
      X.fill();
      eyeSlit(x + f * 20, y - 18, '#ffb02e', 8);
      if (tl === 1) this.drawEnemyTelegraph(tp[0], tp[1], t, '#ffb02e', 1.05);
    } else if (ty === 'k') {
      // Heavy Phalanx Shield Knight — Angular scale armor, Corinthian-Persian bronze crest, kite tower shield, spear
      const ck = B || '#1e1632';
      const ckHi = B || '#493973';
      const gold = B || '#d6a441';
      const stride = e.st === 0 ? Math.sin(t * 0.2 + e.x) * 4 : 0;

      for (const side of [-1, 1]) {
        const fx = x + side * 7 + side * stride;
        this.drawTaperedLimb(x + side * 7, y - 25, fx, y - 2, 5, 3.6, ck);
        X.fillStyle = gold;
        X.fillRect(fx - 3.5, y - 14, 7, 2.8);
      }

      X.fillStyle = B || '#5a1320';
      X.beginPath();
      X.moveTo(x - f * 8, y - 53);
      X.lineTo(x - f * 22, y - 10);
      X.lineTo(x - f * 4, y - 15);
      X.closePath();
      X.fill();

      // Tapered plate torso
      const kg = X.createLinearGradient(x - 13, 0, x + 13, 0);
      kg.addColorStop(0, ck);
      kg.addColorStop(0.5, ckHi);
      kg.addColorStop(1, ck);
      X.fillStyle = kg;
      X.beginPath();
      X.moveTo(x - 13, y - 54);
      X.lineTo(x + 13, y - 54);
      X.lineTo(x + 9, y - 25);
      X.lineTo(x - 9, y - 25);
      X.closePath();
      X.fill();
      X.strokeStyle = gold;
      X.lineWidth = 1.4;
      X.stroke();

      // Angular crested war-helm (non-circle)
      X.fillStyle = B || '#871a26';
      X.beginPath();
      X.moveTo(x - f * 2, y - 73);
      X.quadraticCurveTo(x - f * 18, y - 81, x - f * 20, y - 61);
      X.closePath();
      X.fill();
      X.fillStyle = kg;
      X.beginPath();
      X.moveTo(x - 9, y - 55);
      X.lineTo(x - 8, y - 69);
      X.lineTo(x + f * 2, y - 75);
      X.lineTo(x + 9, y - 68);
      X.lineTo(x + 8, y - 55);
      X.closePath();
      X.fill();
      X.strokeStyle = '#120820';
      X.lineWidth = 1.4;
      X.stroke();
      X.fillStyle = gold;
      X.fillRect(x - 8.5, y - 66, 17, 2.5);
      eyeSlit(x + f * 4, y - 62, '#ff4030', 9);

      const spearExtend = e.st === 2 ? 48 : e.st === 1 ? 16 : 30;
      this.limb(x - f * 10, y - 40, x + f * spearExtend, y - 42, 3, '#b9c4dc');
      X.fillStyle = gold;
      X.beginPath();
      X.moveTo(x + f * (spearExtend + 12), y - 42);
      X.lineTo(x + f * spearExtend, y - 46);
      X.lineTo(x + f * spearExtend, y - 38);
      X.closePath();
      X.fill();

      // Angular Kite Tower Shield
      const shBroken = Boolean(e.shBypass && e.shBypass > 0);
      const bs = e.st === 2 ? f * 35 : e.st === 1 ? f * 11 : f * 22;
      X.save();
      if (shBroken) X.globalAlpha *= 0.32;
      const shG = X.createLinearGradient(x + bs - 12, y - 68, x + bs + 12, y - 12);
      shG.addColorStop(0, sg ? '#8c8ca8' : '#6550a2');
      shG.addColorStop(1, sg ? '#4e4e68' : '#241840');
      X.fillStyle = shG;
      X.beginPath();
      X.moveTo(x + bs - 11, y - 65);
      X.lineTo(x + bs + 11, y - 65);
      X.lineTo(x + bs + 10, y - 28);
      X.lineTo(x + bs, y - 11);
      X.lineTo(x + bs - 10, y - 28);
      X.closePath();
      X.fill();
      X.strokeStyle = shBroken ? '#7fe8ff' : gold;
      X.lineWidth = 2.6;
      X.stroke();
      X.fillStyle = gold;
      X.beginPath();
      X.moveTo(x + bs, y - 46);
      X.lineTo(x + bs + 5, y - 40);
      X.lineTo(x + bs, y - 34);
      X.lineTo(x + bs - 5, y - 40);
      X.closePath();
      X.fill();
      if (e.shieldRaise && e.shieldRaise > 0 && !shBroken) {
        X.strokeStyle = '#9ceeff';
        X.lineWidth = 2;
        X.beginPath();
        X.ellipse(x + bs, y - 40, 14, 28, 0, 0, Math.PI * 2);
        X.stroke();
      }
      X.restore();
      if (e.st === 1) {
        this.drawEnemyTelegraph(x + f * 22, y - 54, t, '#ffd23a', 1.05);
      }
    } else if (ty === 'm') {
      // Abyssal Shadow Sorcerer — Draped ceremonial magus robes, horned miter hood, floating astrolabe & crescent staff
      const cm = B || '#251542';
      const gold = B || '#d6a441';
      const fy = y - 10 + Math.sin(t * 0.08 + e.x) * 5;

      X.strokeStyle = e.st === 1 ? 'rgba(220,140,255,0.85)' : 'rgba(165,90,245,0.38)';
      X.lineWidth = 1.5;
      X.beginPath();
      X.ellipse(x, y - 2, 24, 5.5, 0, 0, 7);
      X.stroke();

      const mg = X.createLinearGradient(x, fy - 66, x, fy);
      mg.addColorStop(0, B || '#462c78');
      mg.addColorStop(1, cm);
      X.fillStyle = mg;
      X.beginPath();
      X.moveTo(x - 16, fy);
      X.lineTo(x - 15, fy - 38);
      X.lineTo(x - 8, fy - 62);
      X.lineTo(x + 8, fy - 62);
      X.lineTo(x + 15, fy - 38);
      X.lineTo(x + 16, fy);
      X.closePath();
      X.fill();
      X.strokeStyle = gold;
      X.lineWidth = 1.3;
      X.stroke();

      X.fillStyle = B || '#6e173d';
      X.fillRect(x - 4.5, fy - 58, 9, 48);
      X.strokeStyle = gold;
      X.strokeRect(x - 4.5, fy - 58, 9, 48);

      // Angular hooded miter & gold crown
      X.fillStyle = cm;
      X.beginPath();
      X.moveTo(x - 9, fy - 60);
      X.lineTo(x - 7, fy - 74);
      X.lineTo(x, fy - 86);
      X.lineTo(x + 7, fy - 74);
      X.lineTo(x + 9, fy - 60);
      X.closePath();
      X.fill();
      X.strokeStyle = gold;
      X.lineWidth = 1.1;
      X.stroke();
      eyeSlit(x + f * 4, fy - 67, '#cf7cff', 9);

      const bx = x - f * 18;
      const by = fy - 44 + Math.cos(t * 0.12) * 3;
      X.fillStyle = '#4e1c3e';
      X.fillRect(bx - 6, by - 5, 12, 9);
      X.fillStyle = '#f5e7c8';
      X.fillRect(bx - 4.5, by - 3.5, 9, 6);

      const sx = x + f * 20;
      const sy = fy - 82;
      this.limb(x + f * 15, fy - 18, sx, sy + 6, 3.6, '#5c3f22');
      X.strokeStyle = gold;
      X.lineWidth = 2.2;
      X.beginPath();
      X.arc(sx, sy, 11, 0.5, Math.PI * 1.85);
      X.stroke();
      this.glow(sx, sy, e.st === 1 ? 36 : 22, 'rgba(195,115,255,0.5)');
      X.fillStyle = e.st === 1 ? '#ffffff' : '#d28aff';
      X.beginPath();
      X.moveTo(sx, sy - 6.5);
      X.lineTo(sx + 5.5, sy);
      X.lineTo(sx, sy + 6.5);
      X.lineTo(sx - 5.5, sy);
      X.closePath();
      X.fill();
      this.Lt.push([sx, sy, 145, 185, 115, 245, 0.78]);
      if (e.st === 1) this.drawEnemyTelegraph(sx, sy, t, '#c070ff', 1.15);
    }
    if (e.guardianGateId && !e.dead) {
      const gyBadge = ty === 'b' ? y - 108 : ty === 'k' ? y - 96 : y - 82;
      X.fillStyle = '#ff9842';
      X.beginPath();
      X.moveTo(x, gyBadge - 6);
      X.lineTo(x + 5, gyBadge);
      X.lineTo(x, gyBadge + 6);
      X.lineTo(x - 5, gyBadge);
      X.closePath();
      X.fill();
      X.strokeStyle = '#fff2c2';
      X.lineWidth = 1;
      X.stroke();
    }
    if (sg) this.drawStunnedEmbers(x, y - 108, t, 3, 18);
    X.restore();
  }

  private drawBoss(e: EnemyEntity, P: PlayerState, cam: number, tick: number): void {
    const X = this.X;
    if (e.dead && e.t > 70) return;
    X.save();
    X.globalAlpha = e.dead ? 1 - e.t / 70 : 1;

    const airY = e.ty2 || 0;
    const x = e.x + 14 - cam;
    const y = e.y + airY;
    this.shad(x, e.y, Math.max(24, 68 + airY * 0.25), cam);

    const f = e.d;
    const wu = e.st === 1;
    const ac = e.st === 2;
    const sg = e.st === 4;
    const m = e.mv || 0;
    const p2 = (e.mhp || 26) > 0 && e.hp < (e.mhp || 26) / 2;
    const cr = (wu || ac) && m === 4 ? 14 : 0;
    const up = wu && (m === 3 || m === 4);
    const sy = y - 160 + cr + Math.sin(tick * 0.08) * 3;
    const fl = e.fl > 0;
    const ln = ac && (m === 2 || m === 3) ? f * 20 : wu && (m === 2 || m === 3) ? -f * 12 : 0;
    const sw = e.st === 0 ? Math.sin(tick * 0.2) * 8 : 0;
    const h1 = up
      ? [x - 62, sy - 92]
      : wu && m === 1
        ? [x + f * 32, sy - 105]
        : ac && m === 1
          ? [x + f * 96, sy + 46]
          : [x + f * 52, sy + 58];
    const h2 = [x - f * (up ? 60 : 46), up ? sy - 90 : sy + 60];

    // Boss art from the character sheets (one sprite per Khan); the procedural bodies below stay as a fallback
    const bsp = e.bt !== undefined && bossSpritesReady(e.bt);
    if (bsp) {
      X.save();
      X.beginPath();
      X.rect(0, 0, 0, 0);
      X.clip();
    }
    if (e.bt === 1) {
      // =========================================================
      // ضحاک ماردوش — Zahhak the Serpent King (Upgraded Design)
      // =========================================================
      const sk = fl ? '#fff' : sg ? '#8a8aa8' : '#7a4d3c';
      const ar = fl ? '#fff' : p2 ? '#f0a630' : '#d29c38';
      this.glow(x, y - 120, p2 ? 210 : 175, p2 ? 'rgba(255,70,25,0.34)' : 'rgba(255,60,40,0.24)');

      // Tattered royal crimson cape with golden hem
      const cpG = X.createLinearGradient(x - f * 30, y - 190, x - f * 96, y - 10);
      cpG.addColorStop(0, fl ? '#fff' : '#a81424');
      cpG.addColorStop(1, fl ? '#fff' : '#2e040c');
      X.fillStyle = cpG;
      X.beginPath();
      X.moveTo(x - f * 30 + ln * 0.5, y - 190 + cr);
      X.quadraticCurveTo(x - f * 108 + Math.sin(tick * 0.08) * 12, y - 110, x - f * 78 + Math.sin(tick * 0.09) * 16, y - 6);
      X.lineTo(x + f * 4, y - 8);
      X.closePath();
      X.fill();

      // Armored obsidian-gold greaves
      for (const s of [-1, 1]) {
        this.drawTaperedLimb(x + s * 18, y - 72 + cr, x + s * (22 + sw * s * 0.15), y - 6, 14, 9, fl ? '#fff' : '#2a1622');
        X.fillStyle = ar;
        X.beginPath();
        X.arc(x + s * 20, y - 42 + cr, 7, 0, 7);
        X.fill();
      }

      // Sculpted V-tapered obsidian-and-gold lamellar cuirass + faulds
      const zg = X.createLinearGradient(x - 44, y - 182, x + 44, y - 70);
      zg.addColorStop(0, fl ? '#fff' : '#3a1a1c');
      zg.addColorStop(0.45, ar);
      zg.addColorStop(1, fl ? '#fff' : '#240b12');
      X.fillStyle = zg;
      X.beginPath();
      X.moveTo(x - 44 + ln * 0.6, y - 178 + cr);
      X.lineTo(x - 16 + ln * 0.6, y - 188 + cr);
      X.lineTo(x + 16 + ln * 0.6, y - 188 + cr);
      X.lineTo(x + 44 + ln * 0.6, y - 178 + cr);
      X.lineTo(x + 34 + ln * 0.55, y - 122 + cr);
      X.lineTo(x + 25 + ln * 0.5, y - 72 + cr);
      X.lineTo(x - 25 + ln * 0.5, y - 72 + cr);
      X.lineTo(x - 34 + ln * 0.55, y - 122 + cr);
      X.closePath();
      X.fill();

      // Segmented lamellar battle-skirt pteruges
      for (let pt = -3; pt <= 3; pt++) {
        X.fillStyle = pt % 2 === 0 ? '#5c1420' : '#260c14';
        X.fillRect(x + pt * 7.5 - 3 + ln * 0.45, y - 74 + cr, 6, 18);
      }

      // Glowing chest magma-scale plates (brighter in Phase 2)
      X.strokeStyle = p2 ? 'rgba(255,110,30,0.85)' : 'rgba(255,210,120,0.48)';
      X.lineWidth = 2;
      for (let row = 0; row < 4; row++) {
        const ry = y - 156 + row * 17 + cr;
        X.beginPath();
        X.moveTo(x - (28 - row * 3) + ln * 0.6, ry);
        X.lineTo(x + ln * 0.6, ry + 7);
        X.lineTo(x + (28 - row * 3) + ln * 0.6, ry);
        X.stroke();
      }

      // Muscular arms + Curved Dragon Scimitar
      this.drawTaperedLimb(x + f * 40 + ln * 0.6, sy, h1[0], h1[1], 12, 8, sk);
      this.drawTaperedLimb(x - f * 40 + ln * 0.6, sy, h2[0], h2[1], 12, 8, sk);

      // Curved Crimson-Gold Scimitar in primary hand
      X.save();
      X.translate(h1[0], h1[1]);
      const bladeRot = ac && m === 1 ? f * 0.9 : ac && m === 2 ? f * 1.45 : wu ? -f * 0.9 : f * 0.35;
      X.rotate(bladeRot);
      const swG = X.createLinearGradient(0, 0, f * 72, -14);
      swG.addColorStop(0, '#ffd46a');
      swG.addColorStop(0.55, p2 ? '#ff4a28' : '#e05a38');
      swG.addColorStop(1, '#fff5d0');
      X.fillStyle = swG;
      X.beginPath();
      X.moveTo(0, -4);
      X.quadraticCurveTo(f * 46, -18, f * 78, -2);
      X.quadraticCurveTo(f * 44, 6, 0, 5);
      X.closePath();
      X.fill();
      X.fillStyle = ar;
      X.fillRect(-5, -10, 10, 20);
      X.restore();

      // Sculpted angular warrior-king head + jagged crown + piercing narrow eyes
      const hx = x + ln + f * 4;
      const hy = y - 208 + cr;
      // Neck & dark iron gorget
      X.fillStyle = '#261016';
      X.fillRect(hx - 10, hy + 10, 20, 14);
      const faceG = X.createLinearGradient(hx - 18, hy - 18, hx + 18, hy + 20);
      faceG.addColorStop(0, sk);
      faceG.addColorStop(1, fl ? '#fff' : '#4a2920');
      X.fillStyle = faceG;
      X.beginPath();
      X.moveTo(hx - 16, hy - 15);
      X.lineTo(hx, hy - 21);
      X.lineTo(hx + 16, hy - 15);
      X.lineTo(hx + 15, hy + 3);
      X.lineTo(hx + 7, hy + 18);
      X.lineTo(hx - 7, hy + 18);
      X.lineTo(hx - 15, hy + 3);
      X.closePath();
      X.fill();
      // Gaunt royal beard & brow shadow
      X.fillStyle = '#18080e';
      X.beginPath();
      X.moveTo(hx - 9, hy + 10);
      X.lineTo(hx, hy + 27);
      X.lineTo(hx + 9, hy + 10);
      X.lineTo(hx + 5, hy + 16);
      X.lineTo(hx - 5, hy + 16);
      X.closePath();
      X.fill();
      X.fillStyle = 'rgba(22,6,12,0.52)';
      X.fillRect(hx - 14, hy - 11, 28, 6);

      // Jagged Gold-Obsidian Crown
      X.fillStyle = ar;
      X.beginPath();
      X.moveTo(hx - 19, hy - 13);
      X.lineTo(hx - 21, hy - 37);
      X.lineTo(hx - 9, hy - 21);
      X.lineTo(hx, hy - 44);
      X.lineTo(hx + 9, hy - 21);
      X.lineTo(hx + 21, hy - 37);
      X.lineTo(hx + 19, hy - 13);
      X.closePath();
      X.fill();
      if (p2) this.glow(hx, hy - 30, 32, 'rgba(255,100,30,0.4)');

      for (const eo of [-6, 6]) {
        X.fillStyle = '#ffbf32';
        X.beginPath();
        X.moveTo(hx + eo + f * 2 - 4, hy - 6);
        X.lineTo(hx + eo + f * 2 + 4, hy - 7.5);
        X.lineTo(hx + eo + f * 2 + 3, hy - 4.5);
        X.lineTo(hx + eo + f * 2 - 3, hy - 4.2);
        X.closePath();
        X.fill();
        X.fillStyle = '#fff9d6';
        X.fillRect(hx + eo + f * 2 - 1, hy - 6.4, 2, 1.5);
      }
      this.Lt.push([hx, hy, 220, 255, 160, 50, 0.72]);

      // Segmented Animated Shoulder Serpents with forked tongues & lunging jaws
      const px = P.x + 12 - cam;
      for (const s of [-1, 1]) {
        const bx = x + s * 48 + ln * 0.6;
        const by = sy - 4;
        const hdx = Math.max(-1, Math.min(1, (px - bx) / 280));
        const lunging = (wu || ac) && (m === 1 || m === 4);
        const str = lunging ? 1 : 0;
        const hxs = bx + s * 32 + hdx * (44 + str * (ac && m === 1 ? 115 : 70));
        const hys = by - 88 + Math.sin(tick * 0.12 + s * 2) * 14 + str * 44;
        const cpx = bx + s * 74;
        const cpy = by - 32 + Math.sin(tick * 0.09 + s) * 12;

        X.strokeStyle = '#15341c';
        X.lineWidth = 18;
        X.lineCap = 'round';
        X.beginPath();
        X.moveTo(bx, by);
        X.quadraticCurveTo(cpx, cpy, hxs, hys);
        X.stroke();
        X.strokeStyle = '#336e3e';
        X.lineWidth = 10;
        X.stroke();

        // Dorsal serpent scales along curve
        X.fillStyle = '#f2c14e';
        for (let t = 0.2; t <= 0.85; t += 0.16) {
          const sxp = (1 - t) * (1 - t) * bx + 2 * (1 - t) * t * cpx + t * t * hxs;
          const syp = (1 - t) * (1 - t) * by + 2 * (1 - t) * t * cpy + t * t * hys;
          X.beginPath();
          X.arc(sxp, syp, 2.4, 0, 7);
          X.fill();
        }

        // Serpent head + open jaw + flicking forked tongue
        X.fillStyle = '#244a2c';
        X.beginPath();
        X.ellipse(hxs, hys, 16, 11, hdx * 0.55, 0, 7);
        X.fill();
        X.strokeStyle = '#102014';
        X.lineWidth = 1.6;
        X.stroke();
        X.fillStyle = '#ff4030';
        X.beginPath();
        X.arc(hxs - 4, hys - 3, 2.6, 0, 7);
        X.arc(hxs + 4, hys - 3, 2.6, 0, 7);
        X.fill();
        // Flicking forked crimson tongue
        if (Math.sin(tick * 0.25 + s * 3) > -0.2) {
          const tx = hxs + hdx * 16;
          const ty = hys + 5;
          X.strokeStyle = '#ff3050';
          X.lineWidth = 1.8;
          X.beginPath();
          X.moveTo(tx, ty);
          X.lineTo(tx + hdx * 11, ty + 2);
          X.lineTo(tx + hdx * 16, ty - 2);
          X.moveTo(tx + hdx * 11, ty + 2);
          X.lineTo(tx + hdx * 16, ty + 6);
          X.stroke();
        }
        // White fangs
        X.fillStyle = '#fff5e0';
        X.beginPath();
        X.moveTo(hxs - 5, hys + 5);
        X.lineTo(hxs - 3, hys + 12);
        X.lineTo(hxs - 1, hys + 5);
        X.moveTo(hxs + 2, hys + 5);
        X.lineTo(hxs + 4, hys + 12);
        X.lineTo(hxs + 6, hys + 5);
        X.fill();
      }
    } else if (e.bt === 2) {
      // =========================================================
      // اهریمن — Ahriman, Satanic Baphomet Horned Goat-Demon Sovereign
      // =========================================================
      const hv = y - 28 + Math.sin(tick * 0.065) * 10;
      const demonSkin = fl ? '#fff' : sg ? '#6e5868' : '#3a1424';
      const demonDark = fl ? '#fff' : '#1b0612';
      const hellTrim = p2 ? '#ff6242' : '#d84c5c';
      const emberCol = p2 ? '#ff9438' : '#ff463a';
      this.glow(x, hv - 126, p2 ? 255 : 215, p2 ? 'rgba(255,54,48,0.42)' : 'rgba(185,38,88,0.34)');

      // Spinning Abyssal Pentagram / Octagram Seal beneath Baphomet hooves
      X.save();
      X.translate(x, hv + 4);
      X.scale(1, 0.34);
      X.rotate(tick * 0.024);
      X.strokeStyle = p2 ? 'rgba(255,90,50,0.75)' : 'rgba(215,65,115,0.62)';
      X.lineWidth = 3.2;
      X.beginPath();
      X.arc(0, 0, 74, 0, Math.PI * 2);
      X.stroke();
      X.beginPath();
      for (let pi = 0; pi < 5; pi++) {
        const a = (pi * 2 * 2 * Math.PI) / 5 - Math.PI / 2;
        const px0 = Math.cos(a) * 68;
        const py0 = Math.sin(a) * 68;
        if (pi === 0) X.moveTo(px0, py0);
        else X.lineTo(px0, py0);
      }
      X.closePath();
      X.stroke();
      X.restore();

      // Dark Solar-Eclipse Corona & Rotating Rune Halo behind Horns
      X.save();
      X.translate(x + ln * 0.5, hv - 196);
      for (let ring = 0; ring < 2; ring++) {
        X.save();
        X.rotate(tick * (ring ? -0.018 : 0.014));
        X.strokeStyle = ring ? 'rgba(255,110,75,0.42)' : 'rgba(195,55,115,0.48)';
        X.lineWidth = ring ? 1.8 : 2.6;
        X.setLineDash([12, 8]);
        X.beginPath();
        X.arc(0, 0, 72 + ring * 20, 0, Math.PI * 2);
        X.stroke();
        X.setLineDash([]);
        X.restore();
      }
      if (p2) {
        X.fillStyle = 'rgba(20,4,16,0.78)';
        X.beginPath();
        X.arc(0, 0, 48, 0, Math.PI * 2);
        X.fill();
        X.strokeStyle = '#ff5a36';
        X.lineWidth = 2.8;
        X.stroke();
      }
      X.restore();

      // Sweeping Membranous Satanic Bat/Dragon Wings
      const wingFlap = Math.sin(tick * 0.075) * 11;
      for (const s of [-1, 1]) {
        X.save();
        const wx0 = x + s * 20 + ln * 0.4;
        const wy0 = hv - 165;
        X.fillStyle = fl ? '#fff' : 'rgba(42,8,24,0.92)';
        X.strokeStyle = hellTrim;
        X.lineWidth = 2.2;
        X.beginPath();
        X.moveTo(wx0, wy0);
        X.quadraticCurveTo(wx0 + s * 68, wy0 - 68 + wingFlap, wx0 + s * 134, wy0 - 44 + wingFlap);
        X.quadraticCurveTo(wx0 + s * 102, wy0 - 4 + wingFlap * 0.6, wx0 + s * 114, wy0 + 36);
        X.quadraticCurveTo(wx0 + s * 74, wy0 + 18, wx0 + s * 68, wy0 + 52);
        X.quadraticCurveTo(wx0 + s * 38, wy0 + 26, wx0, wy0 + 38);
        X.closePath();
        X.fill();
        X.stroke();

        // Wing bone struts
        X.strokeStyle = p2 ? 'rgba(255,100,52,0.68)' : 'rgba(180,55,85,0.55)';
        X.lineWidth = 2;
        X.beginPath();
        X.moveTo(wx0, wy0 + 4);
        X.lineTo(wx0 + s * 108, wy0 - 20 + wingFlap * 0.8);
        X.moveTo(wx0, wy0 + 10);
        X.lineTo(wx0 + s * 74, wy0 + 22);
        X.stroke();
        X.restore();
      }

      // Tattered Crimson-Obsidian Loin Drape behind legs
      X.fillStyle = demonDark;
      X.beginPath();
      X.moveTo(x - 28 + ln * 0.4, hv - 102);
      X.lineTo(x + 28 + ln * 0.4, hv - 102);
      X.lineTo(x + 40 + Math.sin(tick * 0.08) * 6, hv - 24);
      X.lineTo(x + 8, hv - 38);
      X.lineTo(x - 14, hv - 20);
      X.lineTo(x - 38 + Math.sin(tick * 0.08) * 6, hv - 30);
      X.closePath();
      X.fill();

      // Digitigrade Goat Hind-Legs & Cloven Hooves (Baphomet Sabbatic Stance)
      for (const s of [-1, 1]) {
        const hipX = x + s * 20 + ln * 0.5;
        const hipY = hv - 96;
        const kneeX = x + s * 40 + ln * 0.4;
        const kneeY = hv - 62;
        const hockX = x + s * 16 + sw * s * 0.15;
        const hockY = hv - 34;
        const hoofX = x + s * 24 + sw * s * 0.2;
        const hoofY = hv - 8;

        this.drawTaperedLimb(hipX, hipY, kneeX, kneeY, 13, 10, demonSkin);
        this.drawTaperedLimb(kneeX, kneeY, hockX, hockY, 10, 7, demonDark);
        this.drawTaperedLimb(hockX, hockY, hoofX, hoofY, 7, 5, demonSkin);

        // Split Cloven Goat Hoof
        X.fillStyle = '#14060c';
        X.strokeStyle = '#d99a42';
        X.lineWidth = 1.4;
        X.beginPath();
        X.moveTo(hoofX - 7, hoofY + 4);
        X.lineTo(hoofX - 2, hoofY - 4);
        X.lineTo(hoofX, hoofY + 2);
        X.lineTo(hoofX + 2, hoofY - 4);
        X.lineTo(hoofX + 7, hoofY + 4);
        X.closePath();
        X.fill();
        X.stroke();
      }

      // Muscular Dark Charcoal-Crimson Demon Torso + Chest Pentagram Seal
      const torsoG = X.createLinearGradient(x - 42, hv - 188, x + 42, hv - 88);
      torsoG.addColorStop(0, fl ? '#fff' : '#58182c');
      torsoG.addColorStop(0.55, fl ? '#fff' : '#2b0918');
      torsoG.addColorStop(1, fl ? '#fff' : '#14030c');
      X.fillStyle = torsoG;
      X.beginPath();
      X.moveTo(x - 40 + ln * 0.6, hv - 182);
      X.lineTo(x + 40 + ln * 0.6, hv - 182);
      X.quadraticCurveTo(x + 34 + ln * 0.5, hv - 122, x + 22 + ln * 0.5, hv - 92);
      X.lineTo(x - 22 + ln * 0.5, hv - 92);
      X.quadraticCurveTo(x - 34 + ln * 0.5, hv - 122, x - 40 + ln * 0.6, hv - 182);
      X.closePath();
      X.fill();
      X.strokeStyle = hellTrim;
      X.lineWidth = 2;
      X.stroke();

      // Glowing Inverted Astral Star etched onto Demon Chest
      X.save();
      X.translate(x + ln * 0.58, hv - 144);
      X.strokeStyle = p2 ? '#ff9d3b' : '#ff5566';
      X.lineWidth = 1.8;
      X.beginPath();
      for (let pi = 0; pi < 5; pi++) {
        const a = (pi * 2 * 2 * Math.PI) / 5 + Math.PI / 2;
        const px0 = Math.cos(a) * 18;
        const py0 = Math.sin(a) * 18;
        if (pi === 0) X.moveTo(px0, py0);
        else X.lineTo(px0, py0);
      }
      X.closePath();
      X.stroke();
      X.restore();

      // Spiked Obsidian-Bronze Pauldrons
      for (const s of [-1, 1]) {
        const pxS = x + s * 42 + ln * 0.6;
        const pyS = hv - 178;
        X.fillStyle = demonDark;
        X.beginPath();
        X.arc(pxS, pyS, 14, Math.PI, 0);
        X.lineTo(pxS + s * 18, pyS - 18);
        X.closePath();
        X.fill();
        X.strokeStyle = '#d99642';
        X.lineWidth = 1.6;
        X.stroke();
      }

      // Baphomet Dual-Arm Stance: Off-hand Raised/Channeling ("As Above"), Primary Hand Wielding Satanic Hellfire Trident
      const idlePose = !wu && !ac;
      const offHandX = idlePose ? x - f * 56 + ln * 0.5 : h2[0];
      const offHandY = idlePose ? hv - 222 + Math.sin(tick * 0.08) * 6 : h2[1] - 18;
      const mainHandX = idlePose ? x + f * 52 + ln * 0.5 : h1[0];
      const mainHandY = idlePose ? hv - 118 + Math.cos(tick * 0.08) * 5 : h1[1] - 16;

      this.drawTaperedLimb(x - f * 38 + ln * 0.6, hv - 172, offHandX, offHandY, 11, 7, demonSkin);
      this.drawTaperedLimb(x + f * 38 + ln * 0.6, hv - 172, mainHandX, mainHandY, 11, 7, demonSkin);

      // Raised Baphomet Horned Hand + Hellfire Sorcery Orb
      X.save();
      X.fillStyle = '#180610';
      X.beginPath();
      X.arc(offHandX, offHandY, 7, 0, Math.PI * 2);
      X.fill();
      X.strokeStyle = hellTrim;
      X.lineWidth = 2;
      X.beginPath();
      X.moveTo(offHandX - 3, offHandY - 5);
      X.lineTo(offHandX - 5, offHandY - 17);
      X.moveTo(offHandX + 3, offHandY - 5);
      X.lineTo(offHandX + 5, offHandY - 17);
      X.stroke();
      this.glow(offHandX, offHandY - 18, 28, 'rgba(255,82,42,0.52)');
      X.fillStyle = emberCol;
      X.beginPath();
      X.arc(offHandX, offHandY - 18, 6.5 + Math.sin(tick * 0.25) * 1.5, 0, Math.PI * 2);
      X.fill();
      X.restore();

      // Jagged Obsidian-Crimson Hellfire Trident in Primary Clawed Hand
      X.save();
      X.translate(mainHandX, mainHandY);
      const triRot = ac && m === 1 ? f * 1.1 : wu ? -f * 0.75 : f * 0.28;
      X.rotate(triRot);
      X.fillStyle = '#1c0a14';
      X.fillRect(-3.5, -62, 7, 134);
      X.strokeStyle = '#d99842';
      X.lineWidth = 1.4;
      X.strokeRect(-3.5, -62, 7, 134);
      // Trident Fork Head
      X.fillStyle = hellTrim;
      X.beginPath();
      X.moveTo(-18, -62);
      X.lineTo(-14, -92);
      X.lineTo(-8, -68);
      X.lineTo(0, -106);
      X.lineTo(8, -68);
      X.lineTo(14, -92);
      X.lineTo(18, -62);
      X.closePath();
      X.fill();
      X.fillStyle = '#ffcf70';
      X.beginPath();
      X.arc(0, -64, 5, 0, Math.PI * 2);
      X.fill();
      X.restore();

      // Baphomet Goat Head: Tapered Muzzle, Pointed Goat Ears, Goat Beard, Glowing Slit Eyes, Huge Spiraling Ram Horns & Between-Horn Torch
      const hx = x + ln + f * 4;
      const hy = hv - 210;

      // Swept-back pointed goat ears
      for (const s of [-1, 1]) {
        X.fillStyle = demonSkin;
        X.beginPath();
        X.moveTo(hx + s * 14, hy - 6);
        X.lineTo(hx + s * 42, hy - 14);
        X.lineTo(hx + s * 22, hy + 5);
        X.closePath();
        X.fill();
        X.strokeStyle = demonDark;
        X.lineWidth = 1.5;
        X.stroke();
      }

      // Massive Ribbed Spiraling Baphomet Goat Horns
      for (const s of [-1, 1]) {
        X.save();
        X.strokeStyle = '#180610';
        X.lineWidth = 13;
        X.lineCap = 'round';
        X.beginPath();
        X.moveTo(hx + s * 11, hy - 16);
        X.bezierCurveTo(hx + s * 46, hy - 54, hx + s * 64, hy - 18, hx + s * 42, hy + 8);
        X.stroke();

        X.strokeStyle = '#4e1c2e';
        X.lineWidth = 7;
        X.stroke();

        // Gilded horn ridges & curved tips
        X.strokeStyle = '#d98c3e';
        X.lineWidth = 2.2;
        X.setLineDash([4, 6]);
        X.stroke();
        X.setLineDash([]);
        X.restore();
      }

      // Upright Flame Torch blazing right between Ahriman's Goat Horns
      X.fillStyle = '#331420';
      X.fillRect(hx - 6, hy - 34, 12, 14);
      X.fillStyle = '#d99842';
      X.fillRect(hx - 8, hy - 36, 16, 3);
      this.flame(hx, hy - 36, 0.92, tick * 0.04, tick, 4);

      // Sculpted Goat Cranium + Elongated Snout + Beard (painted shading, sharp brow)
      const skullG = X.createLinearGradient(hx - 18, hy - 24, hx + 18, hy + 22);
      skullG.addColorStop(0, demonSkin);
      skullG.addColorStop(1, demonDark);
      X.fillStyle = skullG;
      X.beginPath();
      X.moveTo(hx - 19, hy - 15);
      X.lineTo(hx, hy - 27);
      X.lineTo(hx + 19, hy - 15);
      X.lineTo(hx + 14, hy + 7);
      X.lineTo(hx + 6, hy + 22);
      X.lineTo(hx - 6, hy + 22);
      X.lineTo(hx - 14, hy + 7);
      X.closePath();
      X.fill();
      // Cheekbone & brow ridge shadow
      X.fillStyle = 'rgba(12,2,8,0.56)';
      X.fillRect(hx - 15, hy - 11, 30, 5);

      // Ragged Black Goat Beard (Goatee)
      X.fillStyle = '#12040a';
      X.beginPath();
      X.moveTo(hx - 7, hy + 20);
      X.lineTo(hx, hy + 44 + Math.sin(tick * 0.1) * 2);
      X.lineTo(hx + 7, hy + 20);
      X.closePath();
      X.fill();

      // Glowing Crimson-Gold Slit Goat Eyes + Forehead Pentagram Gem
      this.glow(hx, hy - 6, 62, 'rgba(255,68,54,0.44)');
      for (const s of [-1, 1]) {
        X.fillStyle = '#ff3838';
        X.beginPath();
        X.moveTo(hx + s * 5 + f * 2, hy - 5);
        X.lineTo(hx + s * 14 + f * 2, hy - 8.5);
        X.lineTo(hx + s * 13 + f * 2, hy - 4.5);
        X.lineTo(hx + s * 5 + f * 2, hy - 3.5);
        X.closePath();
        X.fill();
        X.fillStyle = '#ffe878';
        X.fillRect(hx + s * 9 + f * 2 - 2.6, hy - 6.6, 5.2, 1.4);
      }
      X.fillStyle = '#ff9838';
      X.beginPath();
      X.arc(hx, hy - 18, 2.8, 0, Math.PI * 2);
      X.fill();

      // 5 Orbiting Obsidian-Crimson Void Shards circling in 3D perspective
      for (let i = 0; i < 5; i++) {
        const ang = tick * 0.048 + (i * Math.PI * 2) / 5;
        const ox = x + Math.cos(ang) * 82;
        const oy = hv - 135 + Math.sin(ang) * 24;
        const scale = 0.75 + 0.35 * Math.sin(ang);
        X.fillStyle = '#1c0512';
        X.strokeStyle = hellTrim;
        X.lineWidth = 1.6;
        X.beginPath();
        X.moveTo(ox, oy - 14 * scale);
        X.lineTo(ox + 7 * scale, oy);
        X.lineTo(ox, oy + 14 * scale);
        X.lineTo(ox - 7 * scale, oy);
        X.closePath();
        X.fill();
        X.stroke();
      }
      this.Lt.push([hx, hy, 280, 255, 110, 95, 0.9]);
    } else if (e.bt === 3) {
      // =========================================================
      // دیو اکوان — Div-e Akvan, Hyrcanian Demon with Handleless Spiked Iron Ball
      // =========================================================
      const sk = fl ? '#fff' : sg ? '#869682' : '#4f6444';
      const skDark = fl ? '#fff' : sg ? '#586458' : '#2d3b27';
      const iron = fl ? '#fff' : '#3a3f4a';
      const trim = p2 ? '#ff9e42' : '#e89838';
      this.glow(x, y - 122, p2 ? 205 : 170, p2 ? 'rgba(255,135,45,0.34)' : 'rgba(145,210,95,0.22)');

      // Tattered dark-moss Hyrcanian leaf-pelt cape
      const cpG = X.createLinearGradient(x - f * 30, y - 185, x - f * 90, y - 12);
      cpG.addColorStop(0, fl ? '#fff' : '#264428');
      cpG.addColorStop(1, fl ? '#fff' : '#0f1c12');
      X.fillStyle = cpG;
      X.beginPath();
      X.moveTo(x - f * 28 + ln * 0.5, y - 188 + cr);
      X.quadraticCurveTo(x - f * 96 + Math.sin(tick * 0.08) * 10, y - 108, x - f * 68 + Math.sin(tick * 0.09) * 14, y - 10);
      X.lineTo(x + f * 6, y - 10);
      X.closePath();
      X.fill();

      // Heavy Forest-Iron Greaves
      for (const s of [-1, 1]) {
        this.drawTaperedLimb(x + s * 22, y - 72 + cr, x + s * (28 + sw * s * 0.18), y - 6, 16, 11, skDark);
        X.fillStyle = trim;
        X.fillRect(x + s * 22 - 8, y - 42 + cr, 16, 6);
      }

      // Massive Sculpted V-Tapered Bark-Iron Torso (non-balloon!)
      const hg = X.createLinearGradient(x - 48, y - 186 + cr, x + 48, y - 68 + cr);
      hg.addColorStop(0, sk);
      hg.addColorStop(1, skDark);
      X.fillStyle = hg;
      X.beginPath();
      X.moveTo(x - 50 + ln * 0.6, y - 178 + cr);
      X.lineTo(x - 18 + ln * 0.6, y - 190 + cr);
      X.lineTo(x + 18 + ln * 0.6, y - 190 + cr);
      X.lineTo(x + 50 + ln * 0.6, y - 178 + cr);
      X.lineTo(x + 38 + ln * 0.55, y - 122 + cr);
      X.lineTo(x + 28 + ln * 0.5, y - 70 + cr);
      X.lineTo(x - 28 + ln * 0.5, y - 70 + cr);
      X.lineTo(x - 38 + ln * 0.55, y - 122 + cr);
      X.closePath();
      X.fill();

      // Pectoral shadow & Glowing Tribal Amber Runes
      X.strokeStyle = p2 ? 'rgba(255,150,55,0.92)' : 'rgba(232,152,56,0.68)';
      X.lineWidth = 2.4;
      X.beginPath();
      X.moveTo(x - 26 + ln * 0.6, y - 154 + cr);
      X.lineTo(x + ln * 0.6, y - 124 + cr);
      X.lineTo(x + 26 + ln * 0.6, y - 154 + cr);
      X.moveTo(x - 24 + ln * 0.6, y - 78 + cr);
      X.lineTo(x + 24 + ln * 0.6, y - 78 + cr);
      X.stroke();

      // Angular Spiked Iron Shoulder Pauldrons
      for (const s of [-1, 1]) {
        const px0 = x + s * 44 + ln * 0.6;
        const py0 = sy - 8;
        X.fillStyle = iron;
        X.beginPath();
        X.moveTo(px0 - s * 14, py0 - 12);
        X.lineTo(px0 + s * 18, py0 - 4);
        X.lineTo(px0 + s * 14, py0 + 14);
        X.lineTo(px0 - s * 12, py0 + 10);
        X.closePath();
        X.fill();
        X.fillStyle = '#d4d8e2';
        X.beginPath();
        X.moveTo(px0 - 4, py0 - 10);
        X.lineTo(px0 + s * 10, py0 - 30);
        X.lineTo(px0 + 6, py0 - 8);
        X.closePath();
        X.fill();
      }

      // Arms + Heavy Iron Wrist Shackle
      const handX = wu ? x + f * 38 : ac && m === 1 ? x + f * 72 : h1[0];
      const handY = wu ? sy - 84 : ac && m === 1 ? sy + 28 : h1[1];
      this.drawTaperedLimb(x + f * 40 + ln * 0.6, sy, handX, handY, 15, 10, sk);
      this.drawTaperedLimb(x - f * 40 + ln * 0.6, sy, h2[0], h2[1], 14, 10, sk);
      X.fillStyle = iron;
      X.strokeStyle = trim;
      X.lineWidth = 2;
      X.beginPath();
      X.arc(handX, handY, 10, 0, 7);
      X.fill();
      X.stroke();

      // =========================================================
      // Signature Handleless Spiked Iron Ball (گوی خاردار بی‌دسته)
      // Tethered by heavy iron chain links from Haman's gauntlet!
      // =========================================================
      const bx = e.ballX !== undefined ? e.ballX - cam : handX + f * 36;
      const by = e.ballY !== undefined ? e.ballY : handY + 26;
      const ballRot = e.ballAng || tick * 0.12;

      // Chain links between gauntlet (handX, handY) and handleless spiked ball (bx, by)
      const cdx = bx - handX;
      const cdy = by - handY;
      const cDist = Math.hypot(cdx, cdy);
      if (cDist > 12) {
        const steps = Math.max(3, Math.min(14, Math.floor(cDist / 20)));
        X.strokeStyle = '#20242c';
        X.lineWidth = 6.5;
        X.beginPath();
        X.moveTo(handX, handY);
        X.lineTo(bx, by);
        X.stroke();
        for (let ci = 1; ci < steps; ci++) {
          const ct = ci / steps;
          const lx = handX + cdx * ct;
          const ly = handY + cdy * ct;
          X.strokeStyle = ci % 2 ? '#8f98aa' : '#e89838';
          X.lineWidth = 2.4;
          X.beginPath();
          X.ellipse(lx, ly, 6.5, 3.8, Math.atan2(cdy, cdx), 0, 7);
          X.stroke();
        }
      }

      // Glowing amber aura & motion ring when swinging/slamming
      if (wu || ac) {
        this.glow(bx, by, 54, p2 ? 'rgba(255,115,35,0.48)' : 'rgba(255,175,70,0.38)');
      }

      X.save();
      X.translate(bx, by);
      X.rotate(ballRot);
      // 10 gleaming forged-steel spikes around the solid sphere
      const ballR = 23;
      const spikes = 10;
      for (let sp = 0; sp < spikes; sp++) {
        const sa = (sp * Math.PI * 2) / spikes;
        const cosA = Math.cos(sa);
        const sinA = Math.sin(sa);
        const pxA = -sinA;
        const pyA = cosA;
        X.fillStyle = sp % 2 ? '#e2e8f5' : '#b8c4d8';
        X.strokeStyle = '#181c24';
        X.lineWidth = 1.4;
        X.beginPath();
        X.moveTo(cosA * (ballR - 3) + pxA * 5.2, sinA * (ballR - 3) + pyA * 5.2);
        X.lineTo(cosA * (ballR + 15), sinA * (ballR + 15));
        X.lineTo(cosA * (ballR - 3) - pxA * 5.2, sinA * (ballR - 3) - pyA * 5.2);
        X.closePath();
        X.fill();
        X.stroke();
      }
      // Solid heavy dark-iron war-sphere body (no handle!)
      const bg = X.createRadialGradient(-7, -7, 3, 0, 0, ballR);
      bg.addColorStop(0, fl ? '#fff' : '#858fa2');
      bg.addColorStop(0.55, fl ? '#fff' : '#353b48');
      bg.addColorStop(1, fl ? '#fff' : '#14171f');
      X.fillStyle = bg;
      X.beginPath();
      X.arc(0, 0, ballR, 0, 7);
      X.fill();
      X.strokeStyle = trim;
      X.lineWidth = 2.2;
      X.stroke();
      // Glowing molten cracks inside the iron sphere
      X.strokeStyle = wu || ac || p2 ? '#ffae42' : 'rgba(232,152,56,0.55)';
      X.lineWidth = 2;
      X.beginPath();
      X.moveTo(-10, -8);
      X.lineTo(0, 2);
      X.lineTo(12, -5);
      X.moveTo(0, 2);
      X.lineTo(-4, 13);
      X.stroke();
      X.restore();
      this.Lt.push([bx, by, 175, 255, 165, 70, wu || ac ? 0.92 : 0.55]);

      // Angular Demon Cranium + Heavy Brow Ridge + Gnarled Horns + Tusks
      const hx = x + ln + f * 6;
      const hy = y - 198 + cr;
      for (const s of [-1, 1]) {
        X.strokeStyle = '#261e18';
        X.lineWidth = 13;
        X.lineCap = 'round';
        X.beginPath();
        X.moveTo(hx + s * 14, hy - 12);
        X.quadraticCurveTo(hx + s * 52, hy - 22, hx + s * 38, hy - 68);
        X.stroke();
        X.strokeStyle = trim;
        X.lineWidth = 2.2;
        X.beginPath();
        X.moveTo(hx + s * 32, hy - 34);
        X.lineTo(hx + s * 38, hy - 48);
        X.stroke();
      }
      X.fillStyle = hg;
      X.beginPath();
      X.moveTo(hx - 21, hy - 16);
      X.lineTo(hx, hy - 26);
      X.lineTo(hx + 21, hy - 16);
      X.lineTo(hx + 18, hy + 6);
      X.lineTo(hx + 10, hy + 20);
      X.lineTo(hx - 10, hy + 20);
      X.lineTo(hx - 18, hy + 6);
      X.closePath();
      X.fill();
      // Heavy brow ridge shadow
      X.fillStyle = 'rgba(14,22,12,0.58)';
      X.fillRect(hx - 18, hy - 12, 36, 7);

      for (const eo of [-9, 9]) {
        X.fillStyle = sg ? '#9ab' : '#ffae2a';
        X.beginPath();
        X.moveTo(hx + eo - 5, hy - 6);
        X.lineTo(hx + eo + 5, hy - 8);
        X.lineTo(hx + eo + 4, hy - 4.5);
        X.lineTo(hx + eo - 4, hy - 4);
        X.closePath();
        X.fill();
        if (!sg) {
          X.fillStyle = '#fff9d0';
          X.fillRect(hx + eo - 1, hy - 6.8, 2, 1.5);
        }
      }
      X.fillStyle = '#f2e8d2';
      for (const s of [-1, 1]) {
        X.beginPath();
        X.moveTo(hx + s * 10, hy + 16);
        X.lineTo(hx + s * 13, hy + 4);
        X.lineTo(hx + s * 6, hy + 14);
        X.closePath();
        X.fill();
      }
      this.Lt.push([hx, hy, 240, 255, 165, 65, 0.8]);
    } else if (e.bt === 4) {
      // =========================================================
      // عقرب‌شاهِ سراب — Aqrab-Shah, Scorpion King of Lut Desert
      // =========================================================
      const isBurrowing = airY > 14;
      if (isBurrowing) {
        // Swirling desert sand eruption mound at surface during burrow ambush
        const sandR = 46 + Math.sin(tick * 0.35) * 6;
        this.glow(x, e.y - 8, 95, 'rgba(240,195,95,0.34)');
        X.fillStyle = '#d49d48';
        X.beginPath();
        X.ellipse(x, e.y, sandR, 14, 0, Math.PI, Math.PI * 2);
        X.fill();
        X.strokeStyle = '#ffe59c';
        X.lineWidth = 2.2;
        X.stroke();
        X.globalAlpha *= Math.max(0.18, 1 - airY / 105);
      }
      const ch = fl ? '#fff' : sg ? '#9c9278' : '#b87628';
      const chDark = fl ? '#fff' : sg ? '#5a5446' : '#4a2810';
      const gold = p2 ? '#ffd858' : '#e6b84c';
      this.glow(x, y - 115, p2 ? 205 : 165, p2 ? 'rgba(255,190,55,0.34)' : 'rgba(180,235,65,0.22)');

      // Towering Multi-Segment Arched Scorpion Stinger Tail
      const stingerSnap = wu && m === 3 ? -f * 18 : ac && m === 3 ? f * 32 : 0;
      const tailPts: Array<[number, number]> = [
        [x - f * 24, y - 82 + cr],
        [x - f * 72, y - 122 + cr],
        [x - f * 78, y - 186 + cr],
        [x - f * 44, y - 242 + cr + Math.sin(tick * 0.14) * 6],
        [x + f * 6 + stingerSnap, y - 246 + cr + Math.sin(tick * 0.18) * 6],
      ];
      for (let ti = 0; ti < tailPts.length - 1; ti++) {
        this.drawTaperedLimb(
          tailPts[ti][0],
          tailPts[ti][1],
          tailPts[ti + 1][0],
          tailPts[ti + 1][1],
          15 - ti * 2,
          12 - ti * 2,
          ti % 2 === 0 ? chDark : ch
        );
        X.fillStyle = gold;
        X.beginPath();
        X.arc(tailPts[ti + 1][0], tailPts[ti + 1][1], 5, 0, 7);
        X.fill();
      }
      // Glowing toxic-amber stinger barb at tail tip
      const [stx, sty] = tailPts[tailPts.length - 1];
      this.glow(stx + f * 10, sty + 8, 36, 'rgba(168,255,65,0.48)');
      X.fillStyle = '#a8ff48';
      X.beginPath();
      X.moveTo(stx, sty - 7);
      X.quadraticCurveTo(stx + f * 24, sty - 2, stx + f * 22, sty + 18);
      X.quadraticCurveTo(stx + f * 6, sty + 8, stx - f * 4, sty + 5);
      X.closePath();
      X.fill();

      // Armored Chitin Greaves
      for (const s of [-1, 1]) {
        this.drawTaperedLimb(x + s * 20, y - 70 + cr, x + s * (26 + sw * s * 0.16), y - 6, 15, 10, chDark);
      }

      // Angular Segmented Desert Carapace Torso (V-tapered)
      const ag = X.createLinearGradient(x - 44, y - 180 + cr, x + 44, y - 68 + cr);
      ag.addColorStop(0, ch);
      ag.addColorStop(1, chDark);
      X.fillStyle = ag;
      X.beginPath();
      X.moveTo(x - 45 + ln * 0.6, y - 176 + cr);
      X.lineTo(x - 16 + ln * 0.6, y - 186 + cr);
      X.lineTo(x + 16 + ln * 0.6, y - 186 + cr);
      X.lineTo(x + 45 + ln * 0.6, y - 176 + cr);
      X.lineTo(x + 34 + ln * 0.55, y - 120 + cr);
      X.lineTo(x + 24 + ln * 0.5, y - 70 + cr);
      X.lineTo(x - 24 + ln * 0.5, y - 70 + cr);
      X.lineTo(x - 34 + ln * 0.55, y - 120 + cr);
      X.closePath();
      X.fill();

      // Segmented Carapace Chest Ribs
      X.strokeStyle = p2 ? 'rgba(180,255,70,0.85)' : 'rgba(255,215,115,0.55)';
      X.lineWidth = 2;
      for (let row = 0; row < 3; row++) {
        const ry = y - 150 + row * 19 + cr;
        X.beginPath();
        X.moveTo(x - (28 - row * 4) + ln * 0.6, ry);
        X.lineTo(x + ln * 0.6, ry + 8);
        X.lineTo(x + (28 - row * 4) + ln * 0.6, ry);
        X.stroke();
      }

      // Massive Serrated Scorpion Pincer Claws
      this.drawTaperedLimb(x + f * 40 + ln * 0.6, sy, h1[0], h1[1], 14, 10, ch);
      this.drawTaperedLimb(x - f * 40 + ln * 0.6, sy, h2[0], h2[1], 13, 10, ch);
      for (const claw of [h1, h2]) {
        X.save();
        X.translate(claw[0], claw[1]);
        X.rotate(claw === h1 ? f * 0.2 : -f * 0.15);
        X.fillStyle = chDark;
        X.strokeStyle = gold;
        X.lineWidth = 2;
        X.beginPath();
        X.arc(0, 0, 14, 0, Math.PI * 1.45);
        X.lineTo(f * 26, -6);
        X.closePath();
        X.fill();
        X.stroke();
        X.restore();
      }

      // Angular Scorpion-King Mandible Helm & Narrow Venom Eyes
      const hx = x + ln + f * 6;
      const hy = y - 198 + cr;
      X.fillStyle = chDark;
      X.beginPath();
      X.moveTo(hx - 17, hy - 14);
      X.lineTo(hx, hy - 24);
      X.lineTo(hx + 17, hy - 14);
      X.lineTo(hx + 14, hy + 6);
      X.lineTo(hx + 7, hy + 18);
      X.lineTo(hx - 7, hy + 18);
      X.lineTo(hx - 14, hy + 6);
      X.closePath();
      X.fill();
      // Mandible Crown
      X.fillStyle = gold;
      X.beginPath();
      X.moveTo(hx - 18, hy - 14);
      X.lineTo(hx - 24, hy - 36);
      X.lineTo(hx - 9, hy - 20);
      X.lineTo(hx, hy - 42);
      X.lineTo(hx + 9, hy - 20);
      X.lineTo(hx + 24, hy - 36);
      X.lineTo(hx + 18, hy - 14);
      X.closePath();
      X.fill();
      for (const eo of [-7, 7]) {
        X.fillStyle = sg ? '#9ab' : '#a8ff48';
        X.beginPath();
        X.moveTo(hx + eo - 4, hy - 5);
        X.lineTo(hx + eo + 4, hy - 7);
        X.lineTo(hx + eo + 3, hy - 3.5);
        X.lineTo(hx + eo - 3, hy - 3);
        X.closePath();
        X.fill();
      }
      this.Lt.push([hx, hy, 230, 225, 240, 80, 0.78]);
    } else if (e.bt === 5) {
      // =========================================================
      // بهمن‌دیوِ البرز — Bahman-Div, Glacier Giant of Alborz
      // =========================================================
      const sk = fl ? '#fff' : sg ? '#8a98b0' : '#bfd8ee';
      const skDark = fl ? '#fff' : sg ? '#4e586e' : '#3a5678';
      const iceTrim = p2 ? '#ffb870' : '#7fe8ff';
      this.glow(x, y - 122, p2 ? 215 : 185, p2 ? 'rgba(255,140,80,0.28)' : 'rgba(120,225,255,0.32)');

      // Frost-Fur Mountain Pelt Cape
      const cpG = X.createLinearGradient(x - f * 28, y - 190, x - f * 94, y - 8);
      cpG.addColorStop(0, fl ? '#fff' : '#dceeff');
      cpG.addColorStop(1, fl ? '#fff' : '#2d4566');
      X.fillStyle = cpG;
      X.beginPath();
      X.moveTo(x - f * 28 + ln * 0.5, y - 190 + cr);
      X.quadraticCurveTo(x - f * 96 + Math.sin(tick * 0.08) * 10, y - 112, x - f * 72 + Math.sin(tick * 0.09) * 14, y - 8);
      X.lineTo(x + f * 6, y - 8);
      X.closePath();
      X.fill();

      for (const s of [-1, 1]) {
        this.drawTaperedLimb(x + s * 24, y - 74 + cr, x + s * (30 + sw * s * 0.2), y - 6, 17, 11, skDark);
      }
      // Sculpted V-Tapered Glacier-Giant Torso
      const bg = X.createLinearGradient(x - 50, y - 188 + cr, x + 50, y - 68 + cr);
      bg.addColorStop(0, sk);
      bg.addColorStop(1, skDark);
      X.fillStyle = bg;
      X.beginPath();
      X.moveTo(x - 52 + ln * 0.6, y - 180 + cr);
      X.lineTo(x - 18 + ln * 0.6, y - 192 + cr);
      X.lineTo(x + 18 + ln * 0.6, y - 192 + cr);
      X.lineTo(x + 52 + ln * 0.6, y - 180 + cr);
      X.lineTo(x + 38 + ln * 0.55, y - 122 + cr);
      X.lineTo(x + 28 + ln * 0.5, y - 70 + cr);
      X.lineTo(x - 28 + ln * 0.5, y - 70 + cr);
      X.lineTo(x - 38 + ln * 0.55, y - 122 + cr);
      X.closePath();
      X.fill();
      X.strokeStyle = 'rgba(127,232,255,0.45)';
      X.lineWidth = 1.6;
      X.stroke();

      // Glacial Crystal Shoulder Pauldrons
      for (const s of [-1, 1]) {
        const px0 = x + s * 46 + ln * 0.6;
        const py0 = sy - 6;
        X.fillStyle = '#70b8e0';
        X.beginPath();
        X.moveTo(px0 - 16, py0 + 8);
        X.lineTo(px0 + s * 8, py0 - 38);
        X.lineTo(px0 + 18, py0 + 6);
        X.closePath();
        X.fill();
        X.strokeStyle = '#e8fbff';
        X.lineWidth = 1.8;
        X.stroke();
      }

      this.drawTaperedLimb(x + f * 40 + ln * 0.6, sy, h1[0], h1[1], 15, 10, sk);
      this.drawTaperedLimb(x - f * 40 + ln * 0.6, sy, h2[0], h2[1], 15, 10, sk);

      // Massive Glacier Greataxe in Primary Hand
      X.save();
      X.translate(h1[0], h1[1]);
      X.rotate(wu && m === 1 ? -f * 0.95 : ac && m === 1 ? f * 1.05 : f * 0.32);
      X.fillStyle = '#3c4a64';
      X.fillRect(-5, -14, 10, 74);
      const axG = X.createLinearGradient(0, 32, f * 36, 62);
      axG.addColorStop(0, '#bfefff');
      axG.addColorStop(1, '#4ca6d8');
      X.fillStyle = axG;
      X.beginPath();
      X.moveTo(0, 26);
      X.quadraticCurveTo(f * 38, 34, f * 32, 68);
      X.lineTo(0, 58);
      X.closePath();
      X.fill();
      X.strokeStyle = '#ffffff';
      X.lineWidth = 1.8;
      X.stroke();
      X.restore();

      // Angular Horned Glacier-Giant Cranium + Frost Beard
      const hx = x + ln + f * 6;
      const hy = y - 204 + cr;
      for (const s of [-1, 1]) {
        X.strokeStyle = '#7fe8ff';
        X.lineWidth = 13;
        X.lineCap = 'round';
        X.beginPath();
        X.moveTo(hx + s * 16, hy - 14);
        X.quadraticCurveTo(hx + s * 58, hy - 26, hx + s * 42, hy - 78);
        X.stroke();
      }
      X.fillStyle = bg;
      X.beginPath();
      X.moveTo(hx - 21, hy - 16);
      X.lineTo(hx, hy - 28);
      X.lineTo(hx + 21, hy - 16);
      X.lineTo(hx + 17, hy + 8);
      X.lineTo(hx + 8, hy + 22);
      X.lineTo(hx - 8, hy + 22);
      X.lineTo(hx - 17, hy + 8);
      X.closePath();
      X.fill();
      // Jagged frost beard & heavy brow ridge
      X.fillStyle = '#dceeff';
      X.beginPath();
      X.moveTo(hx - 11, hy + 12);
      X.lineTo(hx, hy + 30);
      X.lineTo(hx + 11, hy + 12);
      X.closePath();
      X.fill();
      X.fillStyle = 'rgba(30,52,82,0.58)';
      X.fillRect(hx - 18, hy - 12, 36, 6);
      for (const eo of [-9, 9]) {
        X.fillStyle = sg ? '#9ab' : p2 ? '#ff6a40' : '#7fe8ff';
        X.beginPath();
        X.moveTo(hx + eo - 5, hy - 6);
        X.lineTo(hx + eo + 5, hy - 8);
        X.lineTo(hx + eo + 4, hy - 4.5);
        X.lineTo(hx + eo - 4, hy - 4);
        X.closePath();
        X.fill();
      }
      this.Lt.push([hx, hy, 255, 135, 225, 255, 0.84]);

      if (e.guard && e.guard > 0 && !sg) {
        X.save();
        X.strokeStyle = 'rgba(127,232,255,0.9)';
        X.fillStyle = 'rgba(110,220,255,0.18)';
        X.lineWidth = 3.2;
        X.beginPath();
        X.arc(x, y - 125, 90, 0, 7);
        X.fill();
        X.stroke();
        X.restore();
      }
    } else if (e.bt === 6) {
      // =========================================================
      // سپهبد تاریکِ پاسارگاد — Dark Immortal Marshal of Pasargadae
      // =========================================================
      const ar = fl ? '#fff' : sg ? '#787890' : '#2a2238';
      const gold = fl ? '#fff' : p2 ? '#ffbf48' : '#d9a441';
      this.glow(x, y - 122, p2 ? 205 : 170, p2 ? 'rgba(255,190,65,0.34)' : 'rgba(217,164,65,0.24)');

      // Flowing Midnight-Royal Pasargadae War Cloak
      const cpG = X.createLinearGradient(x - f * 26, y - 188, x - f * 96, y - 10);
      cpG.addColorStop(0, fl ? '#fff' : '#3a1a52');
      cpG.addColorStop(1, fl ? '#fff' : '#120820');
      X.fillStyle = cpG;
      X.beginPath();
      X.moveTo(x - f * 26 + ln * 0.5, y - 188 + cr);
      X.quadraticCurveTo(x - f * 102 + Math.sin(tick * 0.08) * 12, y - 108, x - f * 74 + Math.sin(tick * 0.09) * 14, y - 8);
      X.lineTo(x + f * 6, y - 8);
      X.closePath();
      X.fill();

      for (const s of [-1, 1]) {
        this.drawTaperedLimb(x + s * 19, y - 72 + cr, x + s * (23 + sw * s * 0.16), y - 6, 14, 9, ar);
        X.fillStyle = gold;
        X.fillRect(x + s * 19 - 7, y - 42 + cr, 14, 5);
      }

      // V-Tapered Lamellar Immortal Cuirass
      const cg = X.createLinearGradient(x - 42, y - 184, x + 42, y - 70);
      cg.addColorStop(0, ar);
      cg.addColorStop(0.5, '#46345c');
      cg.addColorStop(1, ar);
      X.fillStyle = cg;
      X.beginPath();
      X.moveTo(x - 42 + ln * 0.6, y - 178 + cr);
      X.lineTo(x - 16 + ln * 0.6, y - 188 + cr);
      X.lineTo(x + 16 + ln * 0.6, y - 188 + cr);
      X.lineTo(x + 42 + ln * 0.6, y - 178 + cr);
      X.lineTo(x + 32 + ln * 0.55, y - 122 + cr);
      X.lineTo(x + 23 + ln * 0.5, y - 70 + cr);
      X.lineTo(x - 23 + ln * 0.5, y - 70 + cr);
      X.lineTo(x - 32 + ln * 0.55, y - 122 + cr);
      X.closePath();
      X.fill();
      X.strokeStyle = gold;
      X.lineWidth = 1.8;
      X.stroke();

      // Golden Faravahar Wing Pectoral
      X.strokeStyle = gold;
      X.lineWidth = 2.4;
      X.beginPath();
      X.moveTo(x - 28 + ln * 0.6, y - 146 + cr);
      X.lineTo(x + ln * 0.6, y - 126 + cr);
      X.lineTo(x + 28 + ln * 0.6, y - 146 + cr);
      X.stroke();

      this.drawTaperedLimb(x + f * 40 + ln * 0.6, sy, h1[0], h1[1], 12, 8, ar);
      this.drawTaperedLimb(x - f * 40 + ln * 0.6, sy, h2[0], h2[1], 12, 8, ar);

      // Long Shadow-Gold Immortal Spear in Primary Hand
      X.save();
      X.translate(h1[0], h1[1]);
      X.rotate(wu && m === 1 ? -f * 0.75 : ac && m === 2 ? f * 1.48 : f * 0.42);
      X.fillStyle = '#40284e';
      X.fillRect(-4, -36, 8, 108);
      X.fillStyle = gold;
      X.beginPath();
      X.moveTo(0, -64);
      X.lineTo(10, -34);
      X.lineTo(-10, -34);
      X.closePath();
      X.fill();
      X.restore();

      // Ornate Gilded Tower Shield on Off-Hand
      X.save();
      X.translate(h2[0], h2[1]);
      X.fillStyle = '#251a36';
      X.strokeStyle = gold;
      X.lineWidth = 3;
      X.beginPath();
      X.ellipse(0, 0, 16, 30, 0, 0, 7);
      X.fill();
      X.stroke();
      X.fillStyle = gold;
      X.beginPath();
      X.arc(0, 0, 6, 0, 7);
      X.fill();
      X.restore();

      // Sculpted Angular Kulah-Khud Immortal War-Helm + Chainmail Aventail
      const hx = x + ln + f * 4;
      const hy = y - 204 + cr;
      X.fillStyle = '#1b1428';
      X.fillRect(hx - 13, hy + 6, 26, 16);
      X.fillStyle = ar;
      X.beginPath();
      X.moveTo(hx - 17, hy + 10);
      X.lineTo(hx - 16, hy - 14);
      X.lineTo(hx + f * 2, hy - 30);
      X.lineTo(hx + 16, hy - 14);
      X.lineTo(hx + 17, hy + 10);
      X.closePath();
      X.fill();
      X.strokeStyle = gold;
      X.lineWidth = 1.8;
      X.stroke();
      // Crest plume
      X.fillStyle = '#b62436';
      X.beginPath();
      X.moveTo(hx - f * 3, hy - 26);
      X.quadraticCurveTo(hx - f * 32, hy - 54, hx - f * 48, hy - 22);
      X.quadraticCurveTo(hx - f * 22, hy - 28, hx + f * 6, hy - 22);
      X.closePath();
      X.fill();
      // Visor slit & nasal guard
      X.fillStyle = '#0d0718';
      X.fillRect(hx - 13, hy - 7, 26, 5);
      X.fillStyle = gold;
      X.fillRect(hx + f * 2 - 2, hy - 14, 4, 19);
      for (const eo of [-6, 6]) {
        X.fillStyle = sg ? '#9ab' : '#ffd24c';
        X.fillRect(hx + eo - 2.4, hy - 5.5, 4.8, 2);
      }
      this.Lt.push([hx, hy, 235, 255, 205, 100, 0.78]);

      if (e.guard && e.guard > 0 && !sg) {
        X.save();
        X.strokeStyle = 'rgba(246,217,138,0.9)';
        X.fillStyle = 'rgba(217,164,65,0.16)';
        X.lineWidth = 3;
        X.beginPath();
        X.arc(x, y - 125, 86, 0, 7);
        X.fill();
        X.stroke();
        X.restore();
      }
    } else {
      // =========================================================
      // دیو سپید — Div-e Sepid (Upgraded Frost Colossus Design)
      // =========================================================
      const col = fl ? '#fff' : sg ? '#9aa0c0' : '#ece8f4';
      const colSh = fl ? '#fff' : sg ? '#5a6080' : '#968db8';
      this.glow(x, y - 115, 175, p2 ? 'rgba(255,70,70,0.26)' : 'rgba(130,210,255,0.24)');

      // Flowing Frost-Silver Back Mane
      X.fillStyle = fl ? '#fff' : '#d2d8ee';
      X.beginPath();
      X.moveTo(x - f * 26 + ln * 0.4, y - 196 + cr);
      X.quadraticCurveTo(x - f * 78, y - 135, x - f * 62 + Math.sin(tick * 0.08) * 10, y - 72);
      X.lineTo(x + f * 8, y - 82);
      X.closePath();
      X.fill();

      for (const s of [-1, 1]) {
        this.drawTaperedLimb(x + s * 24, y - 72 + cr, x + s * (30 + sw * s * 0.2), y - 6, 16, 11, col);
      }
      // Sculpted V-Tapered Frost-Colossus Torso (non-balloon)
      const dg = X.createLinearGradient(x - 50, y - 188 + cr, x + 50, y - 68 + cr);
      dg.addColorStop(0, col);
      dg.addColorStop(1, colSh);
      X.fillStyle = dg;
      X.beginPath();
      X.moveTo(x - 52 + ln * 0.6, y - 180 + cr);
      X.lineTo(x - 18 + ln * 0.6, y - 192 + cr);
      X.lineTo(x + 18 + ln * 0.6, y - 192 + cr);
      X.lineTo(x + 52 + ln * 0.6, y - 180 + cr);
      X.lineTo(x + 38 + ln * 0.55, y - 122 + cr);
      X.lineTo(x + 28 + ln * 0.5, y - 70 + cr);
      X.lineTo(x - 28 + ln * 0.5, y - 70 + cr);
      X.lineTo(x - 38 + ln * 0.55, y - 122 + cr);
      X.closePath();
      X.fill();

      // Glowing Frost-Stone Chest Runes
      X.strokeStyle = p2 ? 'rgba(255,80,70,0.85)' : 'rgba(110,220,255,0.75)';
      X.lineWidth = 2.4;
      X.beginPath();
      X.moveTo(x - 18 + ln * 0.6, y - 150 + cr);
      X.lineTo(x + ln * 0.6, y - 128 + cr);
      X.lineTo(x + 18 + ln * 0.6, y - 150 + cr);
      X.moveTo(x + ln * 0.6, y - 164 + cr);
      X.lineTo(x + ln * 0.6, y - 102 + cr);
      X.stroke();

      // Angular Spiked Ice-Iron Shoulder Pauldrons
      for (const s of [-1, 1]) {
        const px0 = x + s * 42 + ln * 0.6;
        const py0 = sy - 6;
        X.fillStyle = fl ? '#fff' : '#424c70';
        X.beginPath();
        X.moveTo(px0 - s * 14, py0 - 12);
        X.lineTo(px0 + s * 18, py0 - 4);
        X.lineTo(px0 + s * 14, py0 + 14);
        X.lineTo(px0 - s * 12, py0 + 10);
        X.closePath();
        X.fill();
        // Horned Ice Spike on Pauldron
        X.fillStyle = '#d8f4ff';
        X.beginPath();
        X.moveTo(px0 - 5, py0 - 10);
        X.lineTo(px0 + s * 10, py0 - 30);
        X.lineTo(px0 + 7, py0 - 8);
        X.closePath();
        X.fill();
      }

      // Crimson war-sash with gold clasp
      X.fillStyle = '#8c1c28';
      X.fillRect(x - 32 + ln * 0.4, y - 84 + cr, 64, 24);
      X.fillStyle = '#e0b048';
      X.fillRect(x - 10 + ln * 0.4, y - 86 + cr, 20, 12);

      this.drawTaperedLimb(x + f * 38 + ln * 0.6, sy, h1[0], h1[1], 14, 10, col);
      this.drawTaperedLimb(x - f * 38 + ln * 0.6, sy, h2[0], h2[1], 14, 10, col);

      // Massive Spiked Iron-Frost Club in Primary Hand
      X.save();
      X.translate(h1[0], h1[1]);
      X.rotate(wu && m === 1 ? -f * 0.9 : ac && m === 1 ? f * 0.95 : f * 0.35);
      X.fillStyle = '#4e3e60';
      X.fillRect(-5, -8, 10, 54);
      X.fillStyle = '#384664';
      X.beginPath();
      X.ellipse(0, 52, 16, 22, 0, 0, 7);
      X.fill();
      X.strokeStyle = '#9be8ff';
      X.lineWidth = 2;
      X.stroke();
      X.restore();

      // Angular Horned White-Demon Cranium + Heavy Brow + Tusks
      const hx = x + ln + f * 6;
      const hy = y - 204 + cr;
      for (const s of [-1, 1]) {
        X.strokeStyle = '#4e3e6a';
        X.lineWidth = 14;
        X.lineCap = 'round';
        X.beginPath();
        X.moveTo(hx + s * 16, hy - 14);
        X.quadraticCurveTo(hx + s * 58, hy - 24, hx + s * 44, hy - 78);
        X.stroke();
        X.strokeStyle = '#9be8ff';
        X.lineWidth = 2;
        X.beginPath();
        X.moveTo(hx + s * 34, hy - 34);
        X.lineTo(hx + s * 42, hy - 44);
        X.stroke();
      }
      X.fillStyle = dg;
      X.beginPath();
      X.moveTo(hx - 21, hy - 16);
      X.lineTo(hx, hy - 28);
      X.lineTo(hx + 21, hy - 16);
      X.lineTo(hx + 18, hy + 7);
      X.lineTo(hx + 9, hy + 21);
      X.lineTo(hx - 9, hy + 21);
      X.lineTo(hx - 18, hy + 7);
      X.closePath();
      X.fill();
      // Deep brow shadow
      X.fillStyle = 'rgba(28,18,46,0.52)';
      X.fillRect(hx - 18, hy - 12, 36, 7);
      // Narrow glowing demon eyes + tusks
      for (const eo of [-9, 9]) {
        X.fillStyle = sg ? '#9ab' : '#ff3a2a';
        X.beginPath();
        X.moveTo(hx + eo - 5, hy - 6);
        X.lineTo(hx + eo + 5, hy - 8);
        X.lineTo(hx + eo + 4, hy - 4.5);
        X.lineTo(hx + eo - 4, hy - 4);
        X.closePath();
        X.fill();
        if (!sg) {
          X.fillStyle = '#fff5c0';
          X.fillRect(hx + eo - 1, hy - 6.8, 2, 1.5);
        }
      }
      X.fillStyle = '#f8f2e4';
      for (const s of [-1, 1]) {
        X.beginPath();
        X.moveTo(hx + s * 11, hy + 17);
        X.lineTo(hx + s * 14, hy + 5);
        X.lineTo(hx + s * 7, hy + 15);
        X.closePath();
        X.fill();
      }
      this.Lt.push([hx, hy, 250, 255, 80, 60, 0.78]);

      // Frost-Stone Guard Barrier Visual when e.guard > 0
      if (e.guard && e.guard > 0 && !sg) {
        X.save();
        X.strokeStyle = 'rgba(155,232,255,0.85)';
        X.fillStyle = 'rgba(130,220,255,0.16)';
        X.lineWidth = 3;
        X.beginPath();
        X.arc(x, y - 125, 86, 0, 7);
        X.fill();
        X.stroke();
        X.restore();
      }
    }

    if (bsp) {
      X.restore();
      drawBossSprite(X, {
        bt: e.bt ?? 0,
        x,
        y,
        f,
        tick,
        wu,
        ac,
        sg,
        m,
        moving: e.st === 0,
        flash: fl,
        p2,
        dead: !!e.dead,
        deadT: e.t,
      });
    }

    if (e.finalSeal === 1 && !sg && !e.dead) {
      X.save();
      const pulse = 0.72 + Math.sin(tick * 0.16) * 0.22;
      X.strokeStyle = `rgba(255,226,122,${pulse.toFixed(2)})`;
      X.fillStyle = 'rgba(255,200,72,0.1)';
      X.lineWidth = 3.5;
      X.beginPath();
      X.arc(x, y - 125, 98 + Math.sin(tick * 0.12) * 4, 0, 7);
      X.fill();
      X.stroke();
      X.setLineDash([10, 8]);
      X.strokeStyle = 'rgba(255,244,196,0.68)';
      X.lineWidth = 2;
      X.beginPath();
      X.arc(x, y - 125, 108, tick * 0.03, tick * 0.03 + Math.PI * 2);
      X.stroke();
      X.restore();
      this.txt(
        this.activeLang === 'en'
          ? 'Final Seal • Parry with [L / Right-Click]'
          : 'سپر پایانی • با [L / راست‌کلیک] دفع کن',
        x,
        y - 246 + Math.sin(tick * 0.12) * 3,
        13,
        '#ffe27a'
      );
    }

    if (e.parryGlint && e.parryGlint > 0 && !sg && !e.dead) {
      const gx = x + f * 36;
      const gy = y - 156;
      const s = 22 + Math.sin(tick * 0.68) * 7;
      X.save();
      // Expanding parry timing ring cue
      const ringR = 32 + ((tick * 2.2) % 24);
      const ringAlpha = Math.max(0.18, 0.85 - ((ringR - 32) / 24) * 0.65);
      X.strokeStyle = `rgba(255,222,110,${ringAlpha.toFixed(2)})`;
      X.lineWidth = 2.6;
      X.beginPath();
      X.arc(gx, gy, ringR, 0, Math.PI * 2);
      X.stroke();
      X.translate(gx, gy);
      X.rotate(tick * 0.14);
      X.fillStyle = '#fff9cc';
      X.strokeStyle = '#ff9838';
      X.lineWidth = 2.2;
      X.beginPath();
      X.moveTo(0, -s);
      X.lineTo(5, -5);
      X.lineTo(s, 0);
      X.lineTo(5, 5);
      X.lineTo(0, s);
      X.lineTo(-5, 5);
      X.lineTo(-s, 0);
      X.lineTo(-5, -5);
      X.closePath();
      X.fill();
      X.stroke();
      X.restore();
      this.txt(
        this.activeLang === 'en' ? 'Parry [K / Right-Click]' : 'دفع [K / راست‌کلیک]',
        gx,
        gy - 38,
        12,
        '#ffe88a'
      );
    }

    if (wu) {
      if (!(e.parryGlint && e.parryGlint > 0)) {
        this.drawAttackGlint(x + f * 36, y - 156, tick);
      }
      X.strokeStyle =
        e.bt === 2
          ? `rgba(190,90,255,${0.42 + 0.4 * Math.sin(tick * 0.5)})`
          : e.bt === 0 || e.bt === 5
            ? `rgba(120,225,255,${0.42 + 0.4 * Math.sin(tick * 0.5)})`
            : e.bt === 3 || e.bt === 4 || e.bt === 6
              ? `rgba(255,180,65,${0.48 + 0.4 * Math.sin(tick * 0.5)})`
              : `rgba(255,70,40,${0.42 + 0.4 * Math.sin(tick * 0.5)})`;
      X.lineWidth = 5;
      X.beginPath();
      X.arc(x, y - 130, 102, 0, 7);
      X.stroke();
    }
    if (p2 && !e.dead) {
      const p2Hue =
        e.bt === 2
          ? 'rgba(195,88,255,0.34)'
          : e.bt === 5
            ? 'rgba(120,225,255,0.34)'
            : e.bt === 3 || e.bt === 4 || e.bt === 6
              ? 'rgba(255,165,60,0.36)'
              : 'rgba(255,80,40,0.34)';
      this.glow(x, y - 140, 146 + Math.sin(tick * 0.25) * 16, p2Hue);
      X.save();
      X.strokeStyle = p2Hue;
      X.lineWidth = 2.2;
      X.setLineDash([12, 8]);
      X.beginPath();
      X.arc(x, y - 130, 114 + Math.sin(tick * 0.2) * 5, tick * 0.04, tick * 0.04 + Math.PI * 2);
      X.stroke();
      X.restore();
    }
    if ((wu || ac) && !sg && !e.dead) {
      const mhy = e.bt === 2 ? y - 216 : e.bt === 3 || e.bt === 4 || e.bt === 6 ? y - 186 + cr : y - 190 + cr;
      X.fillStyle = '#20060a';
      X.beginPath();
      X.ellipse(x + ln + f * 6, mhy, 11, 7 + Math.sin(tick * 0.4) * 2, 0, 0, 7);
      X.fill();
    }
    if ((sg || (e.critWindow ?? 0) > 0) && !e.dead) {
      X.save();
      const pulse = 0.55 + 0.45 * Math.sin(tick * 0.28);
      X.strokeStyle = `rgba(255,224,102,${(0.45 + pulse * 0.45).toFixed(2)})`;
      X.fillStyle = 'rgba(255,190,64,0.08)';
      X.lineWidth = 3;
      X.setLineDash([8, 6]);
      X.beginPath();
      X.arc(x, y - 125, 92 + pulse * 8, -tick * 0.04, -tick * 0.04 + Math.PI * 2);
      X.fill();
      X.stroke();
      X.restore();
      this.drawStunnedEmbers(x, y - 282, tick, 4, 28);
      this.txt(
        this.activeLang === 'en' ? '⚡ Critical Strike Window!' : '⚡ فرصت ضربهٔ بحرانی!',
        x,
        y - 256 + Math.sin(tick * 0.18) * 3,
        13,
        '#ffe885'
      );
    }
    void BP;
    X.restore();
  }

  private drawNpcsAndRelics(rc: RenderContextState): void {
    const X = this.X;
    const tick = rc.tick;

    // Quest Relics in the world
    for (const rel of rc.relics) {
      const x = rel.x - rc.cam;
      if (x < -120 || x > W + 120) continue;
      const gy = getGroundYAt(rc.S, rel.x);
      const bob = Math.sin(tick * 0.08) * 5;
      const col = rel.completed ? '#7fe8ff' : '#ffd27a';

      // Rotating Persian ritual circle on ground
      X.save();
      X.translate(x, gy - 3);
      X.scale(1, 0.28);
      X.rotate(tick * 0.025);
      X.strokeStyle = rel.completed ? 'rgba(127,232,255,0.55)' : 'rgba(255,210,122,0.85)';
      X.lineWidth = 3;
      X.beginPath();
      X.arc(0, 0, 38, 0, 7);
      X.stroke();
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        X.strokeRect(Math.cos(a) * 18 - 5, Math.sin(a) * 18 - 5, 10, 10);
      }
      X.restore();

      // Pillar & floating artifact
      X.fillStyle = '#5c4968';
      X.fillRect(x - 16, gy - 26, 32, 26);
      X.fillStyle = '#d9a441';
      X.fillRect(x - 20, gy - 30, 40, 5);

      if (!rel.completed) {
        const qId = rel.questId;
        this.glow(x, gy - 54 + bob, 64, 'rgba(255,210,100,0.38)');
        this.Lt.push([x, gy - 54, 210, 255, 200, 90, 1]);
        X.save();
        X.translate(x, gy - 54 + bob);
        if (qId === 'quest-farnbagh') {
          // Bronze Farnbagh Fire Bowl & Eternal Sacred Flame
          X.fillStyle = '#b47c2b';
          X.beginPath();
          X.moveTo(-13, 6);
          X.lineTo(13, 6);
          X.lineTo(8, 15);
          X.lineTo(-8, 15);
          X.closePath();
          X.fill();
          X.strokeStyle = '#ffd27a';
          X.lineWidth = 1.5;
          X.stroke();
          X.fillStyle = '#ff7326';
          X.beginPath();
          X.moveTo(-8, 6);
          X.quadraticCurveTo(-10, -8, 0, -19);
          X.quadraticCurveTo(10, -8, 8, 6);
          X.closePath();
          X.fill();
          X.fillStyle = '#ffe99a';
          X.beginPath();
          X.moveTo(-4, 6);
          X.quadraticCurveTo(0, -10, 4, 6);
          X.fill();
        } else if (qId === 'quest-derafsh') {
          // Derafsh Kaviani Jeweled Banner
          X.strokeStyle = '#f2c45a';
          X.lineWidth = 2.6;
          X.beginPath();
          X.moveTo(0, 18);
          X.lineTo(0, -19);
          X.stroke();
          X.fillStyle = '#9a1e32';
          X.fillRect(-12, -13, 24, 16);
          X.strokeStyle = '#ffe27a';
          X.lineWidth = 1.5;
          X.strokeRect(-12, -13, 24, 16);
          X.fillStyle = '#7fe8ff';
          X.beginPath();
          X.arc(0, -5, 3.2, 0, Math.PI * 2);
          X.fill();
        } else if (qId === 'quest-simorgh-mirror') {
          // Celestial Astrolabe Star Mirror
          X.strokeStyle = '#ffd27a';
          X.lineWidth = 2.4;
          X.beginPath();
          X.arc(0, 0, 14, 0, Math.PI * 2);
          X.stroke();
          X.strokeStyle = '#6fe2ff';
          X.lineWidth = 1.5;
          X.beginPath();
          X.arc(0, 0, 9, tick * 0.04, tick * 0.04 + Math.PI * 1.4);
          X.stroke();
          X.fillStyle = '#d4f6ff';
          X.beginPath();
          X.arc(0, 0, 5, 0, Math.PI * 2);
          X.fill();
        } else {
          // Kaveh's Forged Anvil & Shattered Chains
          X.fillStyle = '#485064';
          X.beginPath();
          X.moveTo(-14, -4);
          X.lineTo(15, -4);
          X.lineTo(10, 4);
          X.lineTo(7, 13);
          X.lineTo(-9, 13);
          X.lineTo(-8, 3);
          X.closePath();
          X.fill();
          X.strokeStyle = '#ffb85c';
          X.lineWidth = 1.6;
          X.stroke();
          X.fillStyle = '#ffd27a';
          X.fillRect(-4, -15, 8, 6);
          X.strokeStyle = '#98632d';
          X.lineWidth = 2.2;
          X.beginPath();
          X.moveTo(0, -9);
          X.lineTo(0, -2);
          X.stroke();
        }
        X.restore();
      } else {
        this.glow(x, gy - 52, 46, 'rgba(120,230,255,0.28)');
        this.Lt.push([x, gy - 52, 160, 120, 230, 255, 0.8]);
      }

      const isNear = rc.nearbyId === `relic:${rel.questId}`;
      const isEn = this.activeLang === 'en';
      this.txt(
        rel.completed
          ? isEn
            ? `✦ ${rel.title} (Completed)`
            : `✦ ${rel.title} (انجام شد)`
          : isNear
            ? isEn
              ? `[E] Interact: ${rel.title}`
              : `[E] تعامل با ${rel.title}`
            : `❖ ${rel.title}`,
        x,
        gy - 96 + bob * 0.5,
        isNear ? 15 : 13,
        col
      );
    }

    // Companion NPCs in the world (adult ~65px proportions, sculpted angular faces, draped Persian robes & zero cartoon outlines)
    for (const npc of rc.npcs) {
      const x = npc.x - rc.cam;
      if (x < -120 - this.cullPadX || x > W + 120 + this.cullPadX) continue;
      const prof = getLocalizedCharacter(CHARACTERS[npc.characterId], this.activeLang);
      const f = rc.P.x + 12 < npc.x ? -1 : 1;
      const y = getGroundYAt(rc.S, npc.x);
      this.shad(x, y, 17, rc.cam);
      const isNear = rc.nearbyId === `npc:${npc.id}`;
      const badge = !npc.talked ? ' !' : '';
      this.drawCompanionNpc(
        npc.characterId,
        x,
        y,
        f,
        npc.mood,
        tick,
        isNear
          ? this.activeLang === 'en'
            ? `[E] Speak with ${prof.name}`
            : `[E] گفتگو با ${prof.name}`
          : `${prof.name}${badge}`,
        isNear ? '#ffe27a' : prof.accentColor,
        isNear ? 15 : 13
      );
    }
  }

  private drawCompanionNpc(
    characterId: CharacterId,
    x: number,
    y: number,
    f: -1 | 1,
    mood: FacialMood,
    tick: number,
    label?: string,
    labelColor?: string,
    labelSize = 13
  ): void {
    const X = this.X;
    const prof = CHARACTERS[characterId] || CHARACTERS.mobed;
    const breath = Math.sin(tick * 0.06 + x * 0.01) * 1.4;
    const gesture = Math.sin(tick * 0.08 + x * 0.02) * 3;

    this.glow(x, y - 44, 52, `${prof.accentColor}2e`);
    this.Lt.push([x, y - 44, 185, 255, 220, 150, 0.78]);

    // Boots peeking under full-length robe
    for (const sm of [-1, 1]) {
      X.fillStyle = '#201119';
      X.beginPath();
      X.moveTo(x + sm * 5 - 3, y);
      X.lineTo(x + sm * 5 + f * 5, y);
      X.lineTo(x + sm * 5 + f * 2, y - 4);
      X.lineTo(x + sm * 5 - 2, y - 4);
      X.closePath();
      X.fill();
    }

    // Layered Adult Persian Robe & Draped Shoulder Mantle
    const robeG = X.createLinearGradient(x - 14, y - 52, x + 14, y - 3);
    robeG.addColorStop(0, prof.cloakColor);
    robeG.addColorStop(0.6, prof.cloakColor);
    robeG.addColorStop(1, '#10071c');
    X.fillStyle = robeG;
    X.beginPath();
    X.moveTo(x - 10.5, y - 52 + breath);
    X.lineTo(x + 10.5, y - 52 + breath);
    X.lineTo(x + 15.5, y - 3);
    X.lineTo(x - 15.5, y - 3);
    X.closePath();
    X.fill();

    // Subtle vertical cloth fold shadows
    X.strokeStyle = 'rgba(10,4,16,0.34)';
    X.lineWidth = 1;
    X.beginPath();
    X.moveTo(x - 4, y - 32 + breath);
    X.lineTo(x - 7, y - 4);
    X.moveTo(x + 4, y - 32 + breath);
    X.lineTo(x + 7, y - 4);
    X.stroke();

    // Ceremonial stole / sash & metallic shoulder plates
    X.fillStyle = prof.accentColor;
    X.fillRect(x - 8.5, y - 34 + breath, 17, 3);
    X.fillRect(x - 2.4, y - 51 + breath, 4.8, 44);
    for (const sm of [-1, 1]) {
      X.beginPath();
      X.moveTo(x + sm * 5, y - 53 + breath);
      X.lineTo(x + sm * 12.5, y - 50 + breath);
      X.lineTo(x + sm * 10.5, y - 45 + breath);
      X.lineTo(x + sm * 4.5, y - 47 + breath);
      X.closePath();
      X.fill();
    }

    // Subtle rim highlight on leading robe edge
    X.strokeStyle = 'rgba(255,232,172,0.45)';
    X.lineWidth = 1.1;
    X.beginPath();
    X.moveTo(x + f * 10.5, y - 51 + breath);
    X.lineTo(x + f * 15, y - 4);
    X.stroke();

    // Neck + Realistic Adult Angular Head
    const hy = y - 61 + breath;
    X.fillStyle = '#8b573b';
    X.fillRect(x - 2.4, hy + 5, 4.8, 5);

    if (characterId === 'gordafarid' || characterId === 'mehrnaz') {
      X.fillStyle = prof.hairColor;
      X.beginPath();
      X.moveTo(x - f * 1, hy - 6);
      X.quadraticCurveTo(x - f * 9, hy + 2, x - f * 7.5, hy + 15);
      X.lineTo(x - f * 1, hy + 11);
      X.closePath();
      X.fill();
    }

    const skinG = X.createLinearGradient(x - 5, hy - 6, x + 5, hy + 6);
    skinG.addColorStop(0, prof.skinColor);
    skinG.addColorStop(1, '#8c563a');
    X.fillStyle = skinG;
    X.beginPath();
    X.moveTo(x - 4.8, hy - 5.2);
    X.lineTo(x, hy - 6.8);
    X.lineTo(x + 4.8, hy - 5.2);
    X.lineTo(x + f * 5.6, hy - 0.5);
    X.lineTo(x + f * 3.8, hy + 5.2);
    X.lineTo(x - f * 1.8, hy + 5.8);
    X.lineTo(x - f * 4.8, hy + 2.5);
    X.closePath();
    X.fill();

    if (characterId === 'mobed') {
      X.fillStyle = '#e5dccb';
      X.beginPath();
      X.moveTo(x - 3.6, hy + 2);
      X.lineTo(x + f * 1.4, hy + 12.5);
      X.lineTo(x + 4, hy + 2);
      X.closePath();
      X.fill();
    } else if (characterId === 'qaren') {
      X.fillStyle = '#261712';
      X.beginPath();
      X.moveTo(x - 4, hy + 1.5);
      X.lineTo(x + f * 1.6, hy + 9.2);
      X.lineTo(x + 4.4, hy + 1.5);
      X.closePath();
      X.fill();
    }

    const blink = tick % 200 > 194;
    const eyeX = x + f * 2.4;
    X.fillStyle = 'rgba(38,16,12,0.42)';
    X.fillRect(eyeX - 2, hy - 2.6, 4, 1.5);
    if (blink) {
      X.strokeStyle = '#201020';
      X.lineWidth = 1.1;
      X.beginPath();
      X.moveTo(eyeX - 1.5, hy - 0.8);
      X.lineTo(eyeX + 1.5, hy - 0.8);
      X.stroke();
    } else {
      X.fillStyle = '#e8dfd2';
      X.fillRect(eyeX - 1.5, hy - 1.3, 3, 1.1);
      X.fillStyle = '#1b1024';
      X.fillRect(eyeX + f * 0.2 - 0.6, hy - 1.3, 1.2, 1.1);
    }
    X.strokeStyle = prof.hairColor;
    X.lineWidth = 1.1;
    X.beginPath();
    if (mood === 'worried' || mood === 'wounded') {
      X.moveTo(eyeX - f * 1.8, hy - 2.3);
      X.lineTo(eyeX + f * 1.8, hy - 3.5);
    } else if (mood === 'angry' || mood === 'determined') {
      X.moveTo(eyeX - f * 1.8, hy - 3.5);
      X.lineTo(eyeX + f * 1.8, hy - 2.1);
    } else {
      X.moveTo(eyeX - 1.7, hy - 2.8);
      X.lineTo(eyeX + 1.7, hy - 2.8);
    }
    X.stroke();

    if (characterId === 'mobed') {
      X.fillStyle = '#efe7d0';
      X.beginPath();
      X.moveTo(x - 7.5, hy - 3.8);
      X.lineTo(x - 5.5, hy - 9.5);
      X.lineTo(x + 5.5, hy - 9.5);
      X.lineTo(x + 7.5, hy - 3.8);
      X.closePath();
      X.fill();
      X.fillStyle = '#d9a441';
      X.fillRect(x - 7, hy - 4.8, 14, 1.4);
      this.drawTaperedLimb(x + f * 7.5, y - 47 + breath, x + f * 13, y - 36 + gesture * 0.3, 2.8, 2.1, prof.skinColor);
      this.limb(x + f * 13, y - 4, x + f * 14, y - 62 + gesture * 0.4, 2.9, '#b8862a');
      this.flame(x + f * 14, y - 64 + gesture * 0.4, 0.72, 3, tick);
    } else if (characterId === 'gordafarid') {
      X.fillStyle = '#389cc4';
      X.fillRect(x - 5.5, hy - 5, 11, 2.8);
      X.fillStyle = '#f6d98a';
      X.beginPath();
      X.moveTo(x, hy - 9);
      X.lineTo(x + 2.5, hy - 5);
      X.lineTo(x - 2.5, hy - 5);
      X.closePath();
      X.fill();
      this.drawTaperedLimb(x + f * 7.5, y - 47 + breath, x + f * 13, y - 35, 2.7, 2.0, prof.skinColor);
      this.limb(x + f * 13, y - 2, x + f * 15, y - 78, 3.1, '#d9aa55');
      X.fillStyle = '#a8222a';
      X.beginPath();
      X.moveTo(x + f * 15, y - 74);
      X.lineTo(x + f * 31, y - 68 + gesture);
      X.lineTo(x + f * 15, y - 60);
      X.closePath();
      X.fill();
    } else if (characterId === 'mehrnaz') {
      X.fillStyle = '#8b82e6';
      X.fillRect(x - 5.4, hy - 5.2, 10.8, 2.2);
      this.drawTaperedLimb(x + f * 7.5, y - 47 + breath, x + f * 13, y - 38 + gesture * 0.4, 2.6, 1.9, prof.skinColor);
      X.strokeStyle = '#ffe9a8';
      X.lineWidth = 1.6;
      X.beginPath();
      X.arc(x + f * 15, y - 41 + gesture * 0.6, 7.2, 0, 7);
      X.stroke();
      X.beginPath();
      X.arc(x + f * 15, y - 41 + gesture * 0.6, 3.8, 0, 7);
      X.stroke();
    } else if (characterId === 'qaren') {
      X.fillStyle = '#4c445c';
      X.beginPath();
      X.moveTo(x - 6, hy - 3.6);
      X.lineTo(x - 5, hy - 8.5);
      X.lineTo(x + 5, hy - 8.5);
      X.lineTo(x + 6, hy - 3.6);
      X.closePath();
      X.fill();
      X.fillStyle = '#e05858';
      X.fillRect(x + f * 1.5, hy - 6, 2.2, 2.2);
      this.drawTaperedLimb(x + f * 8, y - 47 + breath, x + f * 14, y - 34 + gesture * 0.4, 3.2, 2.4, prof.skinColor);
      this.limb(x + f * 12, y - 16, x + f * 16, y - 51 + gesture * 0.5, 3.5, '#6a4a2a');
      X.fillStyle = '#cfd5e6';
      X.beginPath();
      X.moveTo(x + f * 10, y - 58 + gesture * 0.5);
      X.lineTo(x + f * 24, y - 54 + gesture * 0.5);
      X.lineTo(x + f * 22, y - 47 + gesture * 0.5);
      X.lineTo(x + f * 10, y - 49 + gesture * 0.5);
      X.closePath();
      X.fill();
    }

    if (label) {
      this.txt(label, x, y - 88 + breath, labelSize, labelColor || prof.accentColor);
    }
  }

  private drawStoryVfx(rc: RenderContextState): void {
    const X = this.X;

    // Heavenly Light Beams for important story moments & discoveries
    for (const b of rc.storyBeams) {
      const bx = b.x - rc.cam;
      if (bx < -120 || bx > W + 120) continue;
      const alpha = Math.min(1, b.l / (b.m * 0.3)) * (b.l / b.m);
      X.save();
      X.globalCompositeOperation = 'lighter';
      X.globalAlpha = alpha * 0.65;
      const g = X.createLinearGradient(bx - b.w, 0, bx + b.w, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, b.col);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      X.fillStyle = g;
      X.fillRect(bx - b.w, 0, b.w * 2, GY + 10);
      X.restore();
      if (b.label) {
        X.save();
        X.globalAlpha = Math.min(1, b.l / 25);
        this.txt(b.label, bx, 120 - (1 - b.l / b.m) * 28, 18, '#fff3c4');
        X.restore();
      }
    }

    // Expanding Shockwaves on combat / magic / discoveries
    for (const sw of rc.shockwaves) {
      const sx = sw.x - rc.cam;
      const alpha = Math.max(0, sw.l / sw.m);
      X.save();
      X.globalCompositeOperation = 'lighter';
      X.globalAlpha = alpha;
      X.strokeStyle = sw.col;
      X.lineWidth = Math.max(1, sw.lineW * alpha);
      X.beginPath();
      X.arc(sx, sw.y, sw.r, 0, 7);
      X.stroke();
      X.restore();
    }

    // Time-rewind azure vignette & Divine Surge warm golden tint
    if (rc.rewinding) {
      X.save();
      X.fillStyle = 'rgba(70,140,255,0.16)';
      X.fillRect(0, 0, W, H);
      X.strokeStyle = 'rgba(160,215,255,0.45)';
      X.lineWidth = 4;
      X.strokeRect(4, 4, W - 8, H - 8);
      X.restore();
    } else if (rc.P.sg > 0) {
      X.save();
      X.globalCompositeOperation = 'lighter';
      X.fillStyle = 'rgba(255,190,70,0.06)';
      X.fillRect(0, 0, W, H);
      X.restore();
    }
  }

  private drawSimorgh(x: number, y: number, tick: number): void {
    this.glow(x, y, 130, 'rgba(255,215,120,0.22)');
    this.drawMythicSimorghCrest(x, y, 0.96, tick);
  }

  private lightPass(lv: number, tick: number, Q: GameSettings): void {
    if (!Q.light || this.LC.width <= 0 || this.LC.height <= 0) return;
    const X = this.X;
    const LX = this.LX;
    const LC = this.LC;
    const s = LC.width / this.viewW;
    const tm = this.getTheme(lv);
    const maxLights = this.isCoarseViewport || Q.q === 'low' ? 16 : 26;

    LX.setTransform(1, 0, 0, 1, 0, 0);
    LX.globalAlpha = 1;
    LX.globalCompositeOperation = 'source-over';
    LX.clearRect(0, 0, LC.width, LC.height);
    LX.fillStyle = tm.amb;
    LX.fillRect(0, 0, LC.width, LC.height);
    LX.globalCompositeOperation = 'destination-out';

    let drawn = 0;
    for (let i = 0; i < this.Lt.length && drawn < maxLights; i++) {
      const l = this.Lt[i];
      const baseR = l[2];
      if (l[0] + baseR < -80 || l[0] - baseR > this.viewW + 80) continue;
      const fire = l[3] > 240 && l[4] < 190;
      const fl = fire ? 0.92 + 0.08 * Math.sin(tick * 0.35 + l[0] * 0.05) + 0.04 * Math.sin(tick * 0.9 + l[1]) : 1;
      const r = baseR * s * fl;
      const x = l[0] * s;
      const y = l[1] * s;
      LX.globalAlpha = Math.min(1, l[6]);
      LX.drawImage(this.lightMaskCanvas, x - r, y - r, r * 2, r * 2);
      drawn++;
    }
    LX.globalAlpha = 1;
    LX.globalCompositeOperation = 'source-over';

    X.save();
    X.imageSmoothingEnabled = true;
    X.imageSmoothingQuality = this.isCoarseViewport ? 'low' : 'high';
    X.drawImage(LC, 0, 0, this.viewW, this.viewH);
    X.globalCompositeOperation = 'screen';

    let screenDrawn = 0;
    for (let i = 0; i < this.Lt.length && screenDrawn < maxLights; i++) {
      const l = this.Lt[i];
      const baseR = l[2];
      if (l[0] + baseR < -80 || l[0] - baseR > this.viewW + 80) continue;
      const fire = l[3] > 240 && l[4] < 190;
      const fl = fire ? 0.92 + 0.08 * Math.sin(tick * 0.35 + l[0] * 0.05) : 1;
      const r = baseR * fl;
      const key = `${l[3]},${l[4]},${l[5]}`;
      const glowSpr = this.getGlowSprite(key);
      const a = 0.12 * Math.min(1, l[6]);
      X.globalAlpha = a;
      X.drawImage(glowSpr, l[0] - r, l[1] - r, r * 2, r * 2);

      // Subtle warm elliptical bounce pool on the stone floor when point light is near ground
      if (l[2] < 360 && l[1] > GY - 135 && l[1] < GY + 20) {
        const distFactor = Math.max(0, 1 - Math.abs(GY - l[1]) / 140);
        const rx = Math.min(120, r * 0.52);
        const ry = 12 + distFactor * 8;
        X.globalAlpha = 0.12 * distFactor * Math.min(1, l[6]);
        X.drawImage(glowSpr, l[0] - rx, GY + 2 - ry, rx * 2, ry * 2);
      }
      screenDrawn++;
    }
    X.restore();
  }

  private bloom(Q: GameSettings): void {
    const postOn = Q.postProcess !== 0;
    const bloomAmt = Math.max(0, Math.min(1.5, Q.bloomIntensity ?? (Q.bloom ? 0.85 : 0)));
    if (!postOn || !Q.bloom || bloomAmt <= 0.01 || this.canvas.width <= 0 || this.canvas.height <= 0) return;
    const BX = this.BX;
    const BC = this.BC;
    const BDX = this.BDX;
    const BD = this.BD;
    const lightweightBloom = this.isCoarseViewport || Q.q === 'low' || Q.q === 'med';

    BX.setTransform(1, 0, 0, 1, 0, 0);
    BX.globalAlpha = 1;
    BX.globalCompositeOperation = 'source-over';
    BX.clearRect(0, 0, 240, 135);
    BX.imageSmoothingEnabled = true;

    if (lightweightBloom) {
      BX.drawImage(this.canvas, 0, 0, 120, 68);
      BX.globalCompositeOperation = 'multiply';
      BX.drawImage(BC, 0, 0, 120, 68, 0, 0, 120, 68);
      BX.globalCompositeOperation = 'source-over';
      this.X.save();
      this.X.imageSmoothingEnabled = true;
      this.X.imageSmoothingQuality = 'medium';
      this.X.globalCompositeOperation = 'screen';
      this.X.globalAlpha = Math.min(0.32, 0.13 * bloomAmt);
      this.X.drawImage(BC, 0, 0, 120, 68, 0, 0, this.viewW, this.viewH);
      this.X.restore();
      return;
    }

    if (this.BLR) {
      BX.filter = 'brightness(0.56) contrast(3.2)';
    }
    BX.drawImage(this.canvas, 0, 0, 240, 135);
    if (this.BLR) {
      BX.filter = 'none';
    } else {
      BX.globalCompositeOperation = 'multiply';
      BX.drawImage(BC, 0, 0);
      BX.drawImage(BC, 0, 0);
      BX.globalCompositeOperation = 'source-over';
    }

    let src: HTMLCanvasElement = BC;
    if (this.BLR) {
      BDX.setTransform(1, 0, 0, 1, 0, 0);
      BDX.clearRect(0, 0, 240, 135);
      BDX.filter = 'blur(3.5px)';
      BDX.drawImage(BC, 0, 0);
      BDX.filter = 'none';
      src = BD;
    }
    this.X.save();
    this.X.imageSmoothingEnabled = true;
    this.X.imageSmoothingQuality = 'high';
    this.X.globalCompositeOperation = 'screen';
    this.X.globalAlpha = Math.min(0.38, (this.BLR ? 0.19 : 0.12) * bloomAmt);
    this.X.drawImage(src, 0, 0, this.viewW, this.viewH);
    this.X.restore();
  }

  public render(rc: RenderContextState): void {
    this.activeLang = rc.Q?.lang ?? getLanguage();
    if (rc.phase === 'intro') {
      this.renderIntro(rc);
      return;
    }
    if (this.viewW <= 0 || this.viewH <= 0 || this.canvas.width <= 0 || this.canvas.height <= 0) {
      return;
    }

    const X = this.X;
    this.resetMainContext(true);
    try {
      const tm = this.getTheme(rc.lv);
      const k = rc.alive / Math.max(1, rc.total);
      this.Lt.length = 0;

      const zoom = rc.zoom ?? 1;
      const camY = rc.camY ?? 0;
      const anchorX =
        rc.phase === 'play'
          ? Math.max(200, Math.min(W - 200, W * 0.5 + (rc.P.x + 12 - rc.cam - W * 0.5) * 0.6))
          : W / 2;
      const heroScreenY = rc.phase === 'play' ? rc.P.y - 50 - camY : H / 2;
      const anchorY = rc.phase === 'play' ? Math.max(120, Math.min(H - 90, heroScreenY)) : H / 2;

      // Safety backdrop fill so directional shake, zoom, or wide fullscreen never exposes blank edges
      X.fillStyle = tm.sky[0];
      X.fillRect(0, 0, this.viewW, this.viewH);

    X.save();
    X.translate(this.padX, this.padY);
    const shakeAmt = Math.min(13.5, rc.shk) * rc.Q.shake;
    if (shakeAmt > 0.12) {
      const norm = Math.min(1, shakeAmt / 13.5);
      const trauma = norm * norm;
      const phase = rc.shkPhase ?? rc.tick * 0.72;
      const oscX = Math.sin(phase * 1.85) * 0.72 + Math.cos(phase * 3.15) * 0.28;
      const oscY = Math.cos(phase * 2.1) * 0.72 + Math.sin(phase * 3.45) * 0.28;
      const shx = (rc.shkX ?? 0) * 0.42 * rc.Q.shake + oscX * trauma * 10.0;
      const shy = (rc.shkY ?? 0) * 0.42 * rc.Q.shake + oscY * trauma * 8.0;
      X.translate(shx, shy);
      if (trauma > 0.55) {
        const microTilt = Math.sin(phase * 1.4) * 0.0022 * trauma * rc.Q.shake;
        X.translate(W * 0.5, H * 0.5);
        X.rotate(microTilt);
        X.translate(-W * 0.5, -H * 0.5);
      }
    }
    if (zoom !== 1) {
      X.translate(anchorX, anchorY);
      X.scale(zoom, zoom);
      X.translate(-anchorX, -anchorY);
    }

    const sx = 700 - rc.cam * 0.02;
    const bgTick = rc.renderTick ?? rc.tick;
    // Multi-layer parallax scrolling & stitched tiled panoramic backdrop per Khan
    this.drawPanoramaBackground(rc.lv, rc.cam, camY, sx, bgTick, rc.parallaxState, zoom);

    // World layer (full 2D vertical + horizontal camera translation)
    const ltWorldStart = this.Lt.length;
    X.save();
    X.translate(0, -camY);

    // Boss arena atmospheric aura when boss fight is active
    const activeBoss = rc.E.find((e) => e.big && e.act && !e.dead);
    if (activeBoss) {
      const bCol =
        activeBoss.bt === 0 || activeBoss.bt === 5
          ? 'rgba(130,220,255,0.12)'
          : activeBoss.bt === 1
            ? 'rgba(255,75,30,0.14)'
            : activeBoss.bt === 3
              ? 'rgba(85,155,65,0.14)'
              : activeBoss.bt === 4 || activeBoss.bt === 6
                ? 'rgba(230,175,70,0.14)'
                : 'rgba(165,75,255,0.16)';
      X.fillStyle = bCol;
      X.fillRect(-520, -640, W + 1040, GY + 640);
    }

    const groundSpans = this.computeGroundSpans(rc.S);
    const chasms = this.drawChasmsAndGroundFoundations(rc.lv, groundSpans, rc.cam, bgTick);

    this.flameAnchorXs = [];
    for (const a of rc.SV) this.flameAnchorXs.push(a.x);
    for (const w of rc.WF) this.flameAnchorXs.push(w.x);
    if (LEVELS[rc.lv]?.ax) this.flameAnchorXs.push(LEVELS[rc.lv].ax);
    for (const tc of rc.torches || []) this.tryClaimFlameAnchor(tc.x, 240);

    this.drawWeatherLayer(rc, 'bg', sx);
    this.drawPersepolisDepthStructures(rc.lv, rc.S, rc.cam, bgTick);
    this.levelArt.renderMidgroundArt(X, rc.cam, bgTick, this.cullPadX);
    this.drawSolids(rc.lv, rc.S, rc.cam, rc.tick, false);
    this.drawPitLipHighlights(rc.lv, chasms, rc.cam, bgTick);
    this.drawPlatformingHazards(rc);
    this.drawReactiveProps(rc);
    this.drawBreakableWalls(rc);

    // Royal Persian carpets (draped dynamically across stepped floors & stairs)
    for (const c of LEVELS[rc.lv]?.cp || []) {
      const startX = c[0];
      const endX = c[1];
      if (startX - rc.cam > W + this.cullPadX || endX - rc.cam < -this.cullPadX) continue;
      for (let cx = startX; cx < endX; cx += 24) {
        const segW = Math.min(24, endX - cx);
        const cy = getGroundYAt(rc.S, cx + segW * 0.5);
        const sx2 = cx - rc.cam;
        X.fillStyle = '#8f1d2a';
        X.fillRect(sx2, cy - 5, segW, 5);
        X.fillStyle = '#f2c14e';
        X.fillRect(sx2, cy - 5, segW, 1.5);
        X.fillRect(sx2, cy - 1.5, segW, 1.5);
      }
    }

    // Spikes
    X.fillStyle = '#dfe6f5';
    for (const [a, sw] of rc.spikes) {
      const sy = getGroundYAt(rc.S, a + sw * 0.5);
      for (let i = 0; i < sw; i += 14) {
        const x = a - rc.cam + i;
        X.beginPath();
        X.moveTo(x, sy);
        X.lineTo(x + 7, sy - 18);
        X.lineTo(x + 14, sy);
        X.fill();
      }
    }

    // Exit sacred 2.5D angled archway back layer (hero walks between back & front piers!)
    this.drawExitPortalGate(rc, 'back');

    // Dash silhouette afterimages
    rc.gh.forEach((g) => {
      const gx = g.x + 12 - rc.cam;
      const gy = g.y;
      X.save();
      X.globalCompositeOperation = 'lighter';
      X.globalAlpha = Math.max(0, g.a * 0.75);
      const gg = X.createLinearGradient(gx, gy - 64, gx, gy);
      gg.addColorStop(0, '#ffe89c');
      gg.addColorStop(0.5, '#6eb5ff');
      gg.addColorStop(1, 'rgba(80,140,255,0)');
      X.fillStyle = gg;
      X.beginPath();
      X.ellipse(gx, gy - 34, 11, 22, 0.14 * rc.P.f, 0, 7);
      X.fill();
      X.beginPath();
      X.arc(gx + rc.P.f * 4, gy - 58, 7.5, 0, 7);
      X.fill();
      X.restore();
    });

    this.mist(0.16, tm, rc.cam, rc.tick, rc.Q);

    // Hanging Pendulum Obstacles (Spiked Mace / Spiked Tree Trunk / Chained Boulder)
    this.drawPendulumObstacles(rc);

    // Floor fire jets (recessed stone dragon-grate pit + glowing coal telegraph + multi-layer fire pillar)
    const realmTh = LEVELS[rc.lv]?.th ?? 0;
    for (const j of LEVELS[rc.lv]?.fj || []) {
      const ph = (rc.tick + j[2]) % j[1];
      const x = j[0] - rc.cam;
      if (x < -80 - this.cullPadX || x > W + 80 + this.cullPadX) continue;
      const jy = getGroundYAt(rc.S, j[0]);
      const warming = ph > j[1] - 90 && ph <= j[1] - 40;
      const active = ph > j[1] - 40;

      // Recessed carved stone & iron grate pit
      X.save();
      X.fillStyle = 'rgba(18,8,10,0.55)';
      X.fillRect(x - 24, jy - 2, 48, 3);
      X.fillStyle = realmTh === 1 ? '#4b6482' : realmTh === 4 ? '#341c1d' : '#5e432c';
      X.fillRect(x - 21, jy - 8, 42, 8);
      X.fillStyle = active ? '#ffbe4a' : warming ? '#e85a1c' : '#241214';
      X.fillRect(x - 15, jy - 6, 30, 5);
      // Forged iron grate teeth
      X.fillStyle = realmTh === 1 ? '#8fb6db' : '#d6a040';
      for (let gx = -12; gx <= 12; gx += 6) {
        X.fillRect(x + gx - 1.2, jy - 10, 2.4, 9);
      }
      X.restore();

      if (warming) {
        const pulse = 0.5 + 0.5 * Math.sin(rc.tick * 0.45);
        this.glow(x, jy - 10, 18 + pulse * 8, 'rgba(255,120,34,0.55)');
        X.save();
        for (let si = 0; si < 4; si++) {
          const prog = ((rc.tick * 1.1 + si * 9) % 28) / 28;
          X.fillStyle = `rgba(255,204,88,${(1 - prog) * 0.85})`;
          X.beginPath();
          X.arc(x + Math.sin(rc.tick * 0.2 + si * 2) * 10, jy - 10 - prog * 28, 1.7, 0, Math.PI * 2);
          X.fill();
        }
        X.restore();
      } else if (active) {
        const h = 136 * Math.min(1, (ph - (j[1] - 40)) / 6);
        const w1 = Math.sin(rc.tick * 0.52 + j[0]) * 4.5;
        const w2 = Math.cos(rc.tick * 0.44 + j[0]) * 4;
        this.glow(x, jy - h * 0.5, 68, 'rgba(255,112,28,0.28)');
        this.Lt.push([x, jy - h * 0.5, 200, 255, 125, 34, 1]);

        X.save();
        const pillarGrad = X.createLinearGradient(x, jy - 8, x, jy - h);
        pillarGrad.addColorStop(0, '#ff4814');
        pillarGrad.addColorStop(0.55, '#ff7d1e');
        pillarGrad.addColorStop(1, 'rgba(255,152,44,0.12)');
        X.fillStyle = pillarGrad;
        X.beginPath();
        X.moveTo(x - 16, jy - 7);
        X.quadraticCurveTo(x - 24 + w1, jy - h * 0.48, x + w2, jy - h);
        X.quadraticCurveTo(x + 24 - w1, jy - h * 0.48, x + 16, jy - 7);
        X.closePath();
        X.fill();

        X.fillStyle = 'rgba(255,204,68,0.92)';
        X.beginPath();
        X.moveTo(x - 10, jy - 7);
        X.quadraticCurveTo(x - 13 + w2 * 0.6, jy - h * 0.42, x + w1 * 0.5, jy - h * 0.78);
        X.quadraticCurveTo(x + 13 - w2 * 0.6, jy - h * 0.42, x + 10, jy - 7);
        X.closePath();
        X.fill();

        X.globalCompositeOperation = 'screen';
        X.fillStyle = 'rgba(255,248,200,0.92)';
        X.beginPath();
        X.moveTo(x - 5, jy - 7);
        X.quadraticCurveTo(x - 6, jy - h * 0.25, x, jy - h * 0.46);
        X.quadraticCurveTo(x + 6, jy - h * 0.25, x + 5, jy - 7);
        X.closePath();
        X.fill();

        for (let k = 0; k < 6; k++) {
          const sp = ((rc.tick * 3.8 + k * 21) % Math.max(40, h + 20)) / Math.max(40, h + 20);
          X.fillStyle = `rgba(255,222,118,${(1 - sp) * 0.88})`;
          X.beginPath();
          X.arc(x + Math.sin(rc.tick * 0.25 + k * 1.9) * (12 * sp + 3), jy - 10 - sp * (h + 18), 1.8, 0, Math.PI * 2);
          X.fill();
        }
        X.restore();
      }
    }

    // Steles (Lore stones)
    this.drawSteles(rc.lv, rc.S, rc.cam, rc.tick, rc.discoveredSteles, rc.P.x);

    // Chests, Savepoints, Water of Life, Abilities, Crystal Doors
    for (const c of rc.CH) {
      const x = c.x - rc.cam;
      if (x < -40 - this.cullPadX || x > W + 40 + this.cullPadX) continue;
      const cy = typeof c.y === 'number' ? c.y : getGroundYAt(rc.S, c.x);
      X.fillStyle = '#7a4a24';
      X.fillRect(x - 17, cy - 22, 34, 22);
      X.fillStyle = c.o ? '#2a1a10' : '#9a6030';
      X.fillRect(x - 17, cy - (c.o ? 32 : 30), 34, c.o ? 6 : 10);
      X.fillStyle = '#f2c14e';
      X.fillRect(x - 17, cy - 12, 34, 3);
      if (!c.o) this.glow(x, cy - 18, 34 + Math.sin(rc.tick * 0.1) * 5, 'rgba(255,220,120,0.25)');
    }

    // Secret Floor Entrances & Golden Secret Chests
    for (const sc of rc.secretChests || []) {
      const ex = sc.entranceX - rc.cam;
      if (!sc.opened && ex >= -130 - this.cullPadX && ex <= W + 130 + this.cullPadX) {
        const ey = sc.entranceY;
        const pulse = 0.55 + 0.45 * Math.sin(rc.tick * 0.11);
        const prox = rc.secretProximity ?? 0;
        X.save();
        this.glow(ex, ey - 18, 52 + prox * 42, `rgba(232,195,120,${0.16 + prox * 0.34 * pulse})`);
        this.Lt.push([ex, ey - 20, 160 + prox * 105, 255, 215, 120, 0.55 + prox * 0.75]);
        // Swirling ancient sandstone dust motes drifting off the secret entrance
        const dustCount = prox > 0.1 ? 8 + Math.round(prox * 10) : 4;
        for (let d = 0; d < dustCount; d++) {
          const drift = (rc.tick * (0.45 + (d % 3) * 0.18) + d * 29) % 72;
          const swirlX = ex + Math.sin(rc.tick * 0.04 + d * 1.3) * (24 + prox * 34);
          const swirlY = ey - 6 - drift * (0.65 + prox * 0.55);
          const rad = 1.6 + (d % 3) * 0.9 + prox * 1.4;
          const alpha = Math.max(0.08, (1 - drift / 72) * (0.28 + prox * 0.48));
          X.fillStyle = d % 4 === 0 ? `rgba(255,228,140,${alpha.toFixed(2)})` : `rgba(224,190,128,${alpha.toFixed(2)})`;
          X.beginPath();
          X.arc(swirlX, swirlY, rad, 0, Math.PI * 2);
          X.fill();
        }
        // Mystic glowing hairline cracks & directional whisper mark
        X.strokeStyle = `rgba(255,225,130,${0.32 + prox * 0.62 * pulse})`;
        X.lineWidth = 2.2;
        X.beginPath();
        X.moveTo(ex - 18, ey - 2);
        X.lineTo(ex - 7, ey - 13);
        X.lineTo(ex + 5, ey - 6);
        X.lineTo(ex + 18, ey - 16);
        X.stroke();
        // Vertical arrow clue pointing toward hidden vault/crypt
        const dirY = sc.kind === 'high_vault' ? -1 : 1;
        const arrowY = ey - 32 + dirY * Math.sin(rc.tick * 0.12) * 4;
        X.strokeStyle = `rgba(127,232,255,${0.25 + prox * 0.68 * pulse})`;
        X.lineWidth = 1.9;
        X.beginPath();
        X.moveTo(ex - 6, arrowY - dirY * 5);
        X.lineTo(ex, arrowY + dirY * 4);
        X.lineTo(ex + 6, arrowY - dirY * 5);
        X.stroke();
        X.restore();
      }

      const cx = sc.chestX - rc.cam;
      if (cx < -90 - this.cullPadX || cx > W + 90 + this.cullPadX) continue;
      const cy = sc.chestY;
      const anim = sc.openAnim || 0;
      X.save();

      // Rising golden light shaft during chest opening celebration
      if (sc.opened) {
        const beamAlpha = anim < 1 ? 0.55 * Math.sin(anim * Math.PI * 0.85) + 0.15 : 0.16;
        const grad = X.createLinearGradient(cx, cy - 160, cx, cy);
        grad.addColorStop(0, 'rgba(255,236,150,0)');
        grad.addColorStop(0.6, `rgba(255,216,100,${beamAlpha})`);
        grad.addColorStop(1, `rgba(127,232,255,${beamAlpha * 0.85})`);
        X.fillStyle = grad;
        X.fillRect(cx - 24, cy - 160, 48, 148);
      }

      this.glow(
        cx,
        cy - 22,
        sc.opened ? 64 : 46 + Math.sin(rc.tick * 0.09) * 8,
        sc.opened ? 'rgba(255,228,125,0.34)' : 'rgba(255,205,70,0.42)'
      );
      this.Lt.push([cx, cy - 26, 200, 255, 212, 96, sc.opened ? 1.1 : 0.95]);

      // Golden Chest Base (ornate Achaemenid gold chest)
      X.fillStyle = '#5c3410';
      X.fillRect(cx - 22, cy - 24, 44, 24);
      const bodyGrad = X.createLinearGradient(cx - 22, cy - 24, cx + 22, cy);
      bodyGrad.addColorStop(0, '#c88c22');
      bodyGrad.addColorStop(0.5, '#ffe074');
      bodyGrad.addColorStop(1, '#a96e14');
      X.fillStyle = bodyGrad;
      X.fillRect(cx - 22, cy - 24, 44, 24);
      X.strokeStyle = '#4e2b0a';
      X.lineWidth = 2;
      X.strokeRect(cx - 22, cy - 24, 44, 24);
      // Decorative vertical straps & lock plate
      X.fillStyle = '#fff3b8';
      X.fillRect(cx - 14, cy - 24, 4, 24);
      X.fillRect(cx + 10, cy - 24, 4, 24);
      X.fillStyle = '#47e5ff';
      X.fillRect(cx - 4, cy - 15, 8, 8);

      // Animated hinged lid rotating backward as anim progresses 0 -> 1
      X.save();
      X.translate(cx - 22, cy - 24);
      X.rotate(-anim * 1.15);
      const lidGrad = X.createLinearGradient(0, -13, 44, 0);
      lidGrad.addColorStop(0, '#ffd866');
      lidGrad.addColorStop(0.5, '#fff0a8');
      lidGrad.addColorStop(1, '#b87c18');
      X.fillStyle = lidGrad;
      X.fillRect(0, -12, 44, 12);
      X.strokeStyle = '#54300c';
      X.lineWidth = 2;
      X.strokeRect(0, -12, 44, 12);
      X.restore();

      if (!sc.opened) {
        this.txt(
          this.activeLang === 'en' ? 'Golden Treasury' : 'گنجینه طلایی',
          cx,
          cy - 46 + Math.sin(rc.tick * 0.09) * 3,
          12,
          '#ffe896'
        );
      }
      X.restore();
    }

    for (const a of rc.SV) {
      const x = a.x - rc.cam;
      if (x < -60 - this.cullPadX || x > W + 60 + this.cullPadX) continue;
      const svY = getGroundYAt(rc.S, a.x);
      this.drawBiomeBrazier(x, svY, realmTh, 'save', Boolean(a.on), rc.tick, a.x * 0.01);
    }

    for (const w of rc.WF) {
      const x = w.x - rc.cam;
      if (x < -120 - this.cullPadX || x > W + 120 + this.cullPadX) continue;
      const wy = typeof w.y === 'number' ? w.y : getGroundYAt(rc.S, w.x);
      const active = !w.u;
      const tick = rc.tick;

      X.save();
      // Prince-of-Persia style stepped marble & turquoise mosaic basin
      const basinGrad = X.createLinearGradient(x - 52, wy - 18, x + 52, wy);
      basinGrad.addColorStop(0, '#5a4e6b');
      basinGrad.addColorStop(0.5, '#cbbca0');
      basinGrad.addColorStop(1, '#4c405c');
      X.fillStyle = basinGrad;
      X.fillRect(x - 50, wy - 10, 100, 10);
      X.strokeStyle = '#d9a441';
      X.lineWidth = 1.4;
      X.strokeRect(x - 50, wy - 10, 100, 10);

      // Upper octagonal basin rim with turquoise inlaid tiles
      X.fillStyle = '#328296';
      X.fillRect(x - 42, wy - 20, 84, 10);
      X.fillStyle = '#e5d4b3';
      for (let ti = -36; ti <= 28; ti += 14) {
        X.fillRect(x + ti, wy - 18, 8, 5);
      }
      X.strokeStyle = '#d9a441';
      X.lineWidth = 1.5;
      X.strokeRect(x - 42, wy - 20, 84, 10);

      // Shimmering pool surface inside basin
      X.fillStyle = active ? 'rgba(90, 232, 255, 0.88)' : 'rgba(65, 110, 128, 0.35)';
      X.beginPath();
      X.ellipse(x, wy - 20, 38, 6.5, 0, 0, Math.PI * 2);
      X.fill();
      if (active) {
        const rip = Math.sin(tick * 0.14) * 4;
        X.strokeStyle = 'rgba(230, 252, 255, 0.78)';
        X.lineWidth = 1.2;
        X.beginPath();
        X.ellipse(x, wy - 20, 20 + rip * 0.6, 3.4, 0, 0, Math.PI * 2);
        X.stroke();
      }

      // Fluted central stone fountain pedestal & lotus crown spout
      const colGrad = X.createLinearGradient(x - 8, wy - 76, x + 8, wy - 18);
      colGrad.addColorStop(0, '#ead9b8');
      colGrad.addColorStop(0.5, '#b6a080');
      colGrad.addColorStop(1, '#6c5a4a');
      X.fillStyle = colGrad;
      X.fillRect(x - 7, wy - 68, 14, 50);
      X.strokeStyle = '#2e2036';
      X.lineWidth = 1.2;
      X.strokeRect(x - 7, wy - 68, 14, 50);

      // Lotus spout bowl & finial
      X.fillStyle = '#d9a441';
      X.beginPath();
      X.moveTo(x - 19, wy - 74);
      X.lineTo(x + 19, wy - 74);
      X.lineTo(x + 11, wy - 64);
      X.lineTo(x - 11, wy - 64);
      X.closePath();
      X.fill();
      X.strokeStyle = '#fff0b8';
      X.lineWidth = 1.2;
      X.stroke();

      // Finial lotus orb
      X.fillStyle = active ? '#88f4ff' : '#6f7b8a';
      X.beginPath();
      X.arc(x, wy - 81, 6.5, 0, Math.PI * 2);
      X.fill();

      // Dual animated parabolic water jets pouring from lotus bowl into the pool
      if (active) {
        const shimmer = 0.65 + 0.3 * Math.sin(tick * 0.22);
        for (const side of [-1, 1]) {
          X.strokeStyle = `rgba(145, 245, 255, ${shimmer.toFixed(2)})`;
          X.lineWidth = 2.6;
          X.beginPath();
          X.moveTo(x + side * 14, wy - 70);
          X.quadraticCurveTo(x + side * 26, wy - 56, x + side * 24, wy - 20);
          X.stroke();

          X.strokeStyle = 'rgba(255, 255, 255, 0.8)';
          X.lineWidth = 1.1;
          X.beginPath();
          X.moveTo(x + side * 14, wy - 70);
          X.quadraticCurveTo(x + side * 24, wy - 54, x + side * 23, wy - 21);
          X.stroke();
        }
        this.glow(x, wy - 52, 86, 'rgba(95, 232, 255, 0.34)');
        this.Lt.push([x, wy - 54, 220, 110, 235, 255, 0.96]);
        this.txt(
          this.activeLang === 'en' ? 'Fountain of Life' : 'چشمهٔ آب حیات',
          x,
          wy - 106 + Math.sin(tick * 0.08) * 3,
          15,
          'rgba(180, 248, 255, 0.96)'
        );
      }
      X.restore();
    }

    for (const a of rc.AB) {
      const x = a.x - rc.cam;
      const y = a.y + Math.sin(rc.tick * 0.08) * 6;
      this.glow(x, y, 50, 'rgba(255,210,110,0.35)');
      this.Lt.push([x, y, 200, 255, 210, 110, 1]);
      X.fillStyle = '#fff3c4';
      X.beginPath();
      X.arc(x, y, 13, 0, 7);
      X.fill();
      X.strokeStyle = '#f2c14e';
      X.lineWidth = 3;
      X.beginPath();
      X.arc(x, y, 19 + Math.sin(rc.tick * 0.1) * 2, 0, 7);
      X.stroke();
      this.txt(ABILITY_CODES[a.k], x, y + 5, 14, '#7a4a10');
    }

    for (const d of rc.DR) {
      const gx = d.s[0] + d.s[2] * 0.5 - rc.cam;
      const gy = d.s[1] + d.s[3] * 0.5;
      const tx = d.tx - rc.cam;
      if (!d.o) {
        // Arcane runic tether connecting bow crystal target to stone gate
        X.save();
        X.strokeStyle = 'rgba(130, 220, 255, 0.34)';
        X.lineWidth = 1.6;
        X.setLineDash([6, 6]);
        X.lineDashOffset = -rc.tick * 0.45;
        X.beginPath();
        X.moveTo(tx, d.ty);
        X.lineTo(gx, gy);
        X.stroke();
        X.restore();

        // Carved stone portal trim & glowing rune lock on the gate slab
        const sx0 = d.s[0] - rc.cam;
        const sy0 = d.s[1];
        X.save();
        X.strokeStyle = '#6ec8ff';
        X.lineWidth = 2;
        X.strokeRect(sx0 + 2, sy0 + 2, d.s[2] - 4, d.s[3] - 4);
        this.glow(gx, gy, 24, 'rgba(110, 210, 255, 0.28)');
        X.strokeStyle = '#bfe8ff';
        X.lineWidth = 1.8;
        X.beginPath();
        X.arc(gx, gy, 11, 0, Math.PI * 2);
        X.stroke();
        X.beginPath();
        X.moveTo(gx, gy - 15);
        X.lineTo(gx, gy + 15);
        X.moveTo(gx - 9, gy);
        X.lineTo(gx + 9, gy);
        X.stroke();
        X.restore();

        // Bow-sensitive crystal target prism
        this.glow(tx, d.ty, 48, 'rgba(120,210,255,0.46)');
        this.Lt.push([tx, d.ty, 168, 125, 215, 255, 0.92]);
        X.save();
        X.translate(tx, d.ty);
        X.strokeStyle = 'rgba(165, 232, 255, 0.65)';
        X.lineWidth = 1.5;
        X.beginPath();
        X.arc(0, 0, 19 + Math.sin(rc.tick * 0.08) * 1.5, rc.tick * 0.03, rc.tick * 0.03 + 4.8);
        X.stroke();
        X.fillStyle = '#bfe8ff';
        X.beginPath();
        X.moveTo(0, -18);
        X.lineTo(11, 0);
        X.lineTo(0, 18);
        X.lineTo(-11, 0);
        X.closePath();
        X.fill();
        X.fillStyle = '#ffffff';
        X.beginPath();
        X.moveTo(0, -10);
        X.lineTo(5, 0);
        X.lineTo(0, 10);
        X.lineTo(-5, 0);
        X.closePath();
        X.fill();
        X.restore();
        this.txt(
          this.activeLang === 'en' ? 'Weak Point · Arrow' : 'نقطه حساس · تیر',
          tx,
          d.ty - 32 + Math.sin(rc.tick * 0.1) * 3,
          13,
          '#bfe8ff'
        );
      } else {
        // Subtle open stone archway frame marker after gate shatters
        const sx0 = d.s[0] - rc.cam;
        X.save();
        X.strokeStyle = 'rgba(242, 193, 78, 0.25)';
        X.lineWidth = 2;
        X.strokeRect(sx0, d.s[1], d.s[2], 12);
        X.restore();
      }
    }

    // Collapsible bridge columns, traversal structures (ladders, pipes, ropes, quivers), and 2.5D gate back layers
    this.drawCollapsibleColumns(rc);
    this.drawTraversalStructures(rc);
    this.drawPuzzleGate(rc, 'back');
    this.drawCombatGates(rc, 'back');
    this.drawFireTraps(rc);
    this.drawTorches(rc);
    this.drawAncientShards(rc);
    this.drawWorldLightOrbs(rc);

    // NPCs & Side Quest Relics
    this.drawNpcsAndRelics(rc);

    // Ground Reflection (skipped on coarse/mobile viewports unless Ultra is forced)
    if (rc.Q.refl && (!this.isCoarseViewport || rc.Q.q === 'ultra')) {
      const n = this.Lt.length;
      const heroFloorY = getGroundYAt(rc.S, rc.P.x + 12);
      X.save();
      X.beginPath();
      for (const q of rc.S) if (q.length === 4 && q[3] >= 80 && q[2] > 200) X.rect(q[0] - rc.cam, q[1] + 1, q[2], 64);
      X.clip();
      X.save();
      X.translate(0, 2 * heroFloorY);
      X.scale(1, -1);
      rc.E.forEach((e) => (e.big ? this.drawBoss(e, rc.P, rc.cam, rc.tick) : e.ty ? this.drawFoeType(e, rc.cam, rc.tick) : this.drawSoldier(e, rc.cam, rc.tick)));
      this.drawHero(
        rc.P,
        rc.cam,
        rc.tick,
        rc.inv,
        rc.heroMood,
        rc.weaponTier,
        rc.equippedSwordStyle,
        rc.maceTier ?? 0,
        rc.bowTier ?? 0,
        Boolean(rc.bowAiming),
        rc.bowAimAngle ?? 0,
        rc.customHero
      );
      X.restore();
      X.globalAlpha = 0.8;
      this.drawSolids(rc.lv, rc.S, rc.cam, rc.tick, true);
      X.restore();
      this.Lt.length = n;
    }

    // Entities
    rc.E.forEach((e) => (e.big ? this.drawBoss(e, rc.P, rc.cam, rc.tick) : e.ty ? this.drawFoeType(e, rc.cam, rc.tick) : this.drawSoldier(e, rc.cam, rc.tick)));
    const ptTicks = rc.passThroughTicks ?? 0;
    const ptKind = rc.passThroughKind ?? 'down';
    this.drawHeroDynamicBlobShadow(rc);
    const heroRun = rc.P.g && Math.abs(rc.P.vx) > 0.8;
    const heroBob = heroRun ? -Math.abs(Math.sin(rc.tick * 0.42)) * 2.4 : Math.sin(rc.tick * 0.06) * 1.4;
    if (ptTicks > 0) {
      const phaseRatio = Math.max(0, Math.min(1, ptTicks / 18));
      const pulse = Math.sin(phaseRatio * Math.PI);
      const heroCx = rc.P.x + rc.P.w * 0.5 - rc.cam;
      const heroCy = rc.P.y - rc.P.h * 0.5;
      const auraCol =
        ptKind === 'down'
          ? `rgba(128, 236, 255, ${(0.3 * pulse).toFixed(3)})`
          : `rgba(255, 224, 140, ${(0.24 * pulse).toFixed(3)})`;
      this.glow(heroCx, heroCy, 34 + pulse * 14, auraCol);
      X.save();
      for (let wi = 0; wi < 3; wi++) {
        const wx = heroCx + (wi - 1) * 9;
        const wy = heroCy - 18 + ((rc.tick * (ptKind === 'down' ? -2 : 2) + wi * 13) % 24);
        X.strokeStyle =
          ptKind === 'down'
            ? `rgba(155, 244, 255, ${(0.48 * pulse).toFixed(3)})`
            : `rgba(255, 230, 155, ${(0.38 * pulse).toFixed(3)})`;
        X.lineWidth = 1.5;
        X.beginPath();
        X.moveTo(wx, wy);
        X.lineTo(wx, wy + (ptKind === 'down' ? -14 : 14));
        X.stroke();
      }
      X.globalAlpha = Math.max(0.42, 1 - 0.52 * pulse);
      this.drawCape(rc, heroBob);
      this.drawHero(
        rc.P,
        rc.cam,
        rc.tick,
        rc.inv,
        rc.heroMood,
        rc.weaponTier,
        rc.equippedSwordStyle,
        rc.maceTier ?? 0,
        rc.bowTier ?? 0,
        Boolean(rc.bowAiming),
        rc.bowAimAngle ?? 0,
        rc.customHero
      );
      X.restore();
    } else {
      this.drawCape(rc, heroBob);
      this.drawHero(
        rc.P,
        rc.cam,
        rc.tick,
        rc.inv,
        rc.heroMood,
        rc.weaponTier,
        rc.equippedSwordStyle,
        rc.maceTier ?? 0,
        rc.bowTier ?? 0,
        Boolean(rc.bowAiming),
        rc.bowAimAngle ?? 0,
        rc.customHero
      );
    }
    this.drawStoryVfx(rc);
    // 2.5D Angled Archway Front Piers & Lintels so hero visually walks through the gates!
    this.drawPuzzleGate(rc, 'front');
    this.drawCombatGates(rc, 'front');
    this.drawExitPortalGate(rc, 'front');

    const usePuppetBow = puppetReady() && !rc.customHero;
    if (rc.bowAiming && rc.phase === 'play') {
      const ang = rc.bowAimAngle ?? 0;
      const spd = rc.bowSpeed ?? 15;
      const rcCrouchT = rc.P.crouchT ?? (rc.P.crouch ? 1 : 0);
      const aimOrg = usePuppetBow ? heroBowOrigin(rc.P.x, rc.P.y, rc.P.f, rcCrouchT) : { x: rc.P.x + 12 + rc.P.f * 4, y: rc.P.y - 43 + rcCrouchT * 15 };
      const aimDist = usePuppetBow ? HERO_ARROW_TIP_DIST : 18;
      let ax = aimOrg.x + Math.cos(ang) * aimDist;
      let ay = aimOrg.y + Math.sin(ang) * aimDist;
      const vx = Math.cos(ang) * spd;
      let vy = Math.sin(ang) * spd;
      let crystalLock = false;

      // Predict ballistic path & highlight target lock
      const pts: Array<{ x: number; y: number }> = [];
      for (let step = 0; step < 24; step++) {
        ax += vx;
        ay += vy;
        vy += 0.12;
        pts.push({ x: ax, y: ay });
        if (rc.DR.some((d) => !d.o && Math.hypot(ax - d.tx, ay - d.ty) < 30)) {
          crystalLock = true;
          break;
        }
        const hitWall = rc.S.some(
          (s) => !(s.length > 4 || (s[3] <= 40 && s[2] >= 48 && s[1] > -180)) && ax >= s[0] && ax <= s[0] + s[2] && ay >= s[1] && ay <= s[1] + s[3]
        );
        if (hitWall) break;
      }

      X.save();
      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i];
        const a = Math.max(0.12, 0.86 - i * 0.032);
        X.fillStyle = crystalLock ? `rgba(127, 232, 255, ${a})` : `rgba(255, 228, 130, ${a})`;
        X.beginPath();
        X.arc(pt.x - rc.cam, pt.y, i % 2 === 0 ? 2.5 : 1.7, 0, Math.PI * 2);
        X.fill();
      }

      const rx = (rc.bowAimWorldX ?? ax) - rc.cam;
      const ry = rc.bowAimWorldY ?? ay;
      const retCol = crystalLock ? '#7fe8ff' : '#ffe27a';
      this.glow(rx, ry, 20, crystalLock ? 'rgba(127,232,255,0.4)' : 'rgba(255,220,120,0.32)');
      X.strokeStyle = retCol;
      X.lineWidth = 1.8;
      X.beginPath();
      X.arc(rx, ry, 13, 0, Math.PI * 2);
      X.stroke();
      X.beginPath();
      X.moveTo(rx - 18, ry);
      X.lineTo(rx - 8, ry);
      X.moveTo(rx + 8, ry);
      X.lineTo(rx + 18, ry);
      X.moveTo(rx, ry - 18);
      X.lineTo(rx, ry - 8);
      X.moveTo(rx, ry + 8);
      X.lineTo(rx, ry + 18);
      X.stroke();
      X.fillStyle = retCol;
      X.beginPath();
      X.arc(rx, ry, 2.4, 0, Math.PI * 2);
      X.fill();
      X.restore();
    }

    // Projectiles & VFX
    const bowProjCfg = getBowTierByLevel(rc.bowTier ?? 0);
    for (const a of rc.AR) {
      const aCol = rc.P.sg > 0 ? '#ffd27a' : bowProjCfg.arrowColor;
      if (usePuppetBow) drawHeroArrowProjectile(X, a.x - rc.cam, a.y, Math.atan2(a.vy, a.vx));
      else this.limb(a.x - rc.cam, a.y, a.x - rc.cam - a.vx * 1.15, a.y - a.vy * 1.15, 2.5, aCol);
      if (bowProjCfg.level >= 2 || rc.P.sg > 0) {
        this.glow(a.x - rc.cam, a.y, 10, bowProjCfg.glowColor);
      }
    }
    for (const a of rc.EA) {
      const ax = a.x - rc.cam;
      if (a.kind === 'void_orb' || a.hm) {
        const col = a.reflected ? '#ffe27a' : '#d28aff';
        this.glow(ax, a.y, a.reflected ? 26 : 22, a.reflected ? 'rgba(255,226,120,0.6)' : 'rgba(170,90,255,0.52)');
        X.fillStyle = col;
        X.beginPath();
        X.arc(ax, a.y, a.reflected ? 7 : 6, 0, 7);
        X.fill();
        X.fillStyle = '#ffffff';
        X.beginPath();
        X.arc(ax, a.y, 2.5, 0, 7);
        X.fill();
      } else if (a.kind === 'venom') {
        this.glow(ax, a.y, 18, 'rgba(255,110,30,0.48)');
        X.fillStyle = '#ff6a28';
        X.beginPath();
        X.arc(ax, a.y, 6, 0, 7);
        X.fill();
        X.fillStyle = '#a8ff48';
        X.beginPath();
        X.arc(ax, a.y, 2.8, 0, 7);
        X.fill();
      } else if (a.kind === 'wall_dart') {
        const dir = Math.sign(a.vx) || 1;
        this.limb(ax, a.y, ax - dir * 24, a.y, 2.8, '#e8c26d');
        X.fillStyle = '#eef4ff';
        X.beginPath();
        X.moveTo(ax + dir * 5, a.y);
        X.lineTo(ax - dir * 5, a.y - 4);
        X.lineTo(ax - dir * 5, a.y + 4);
        X.closePath();
        X.fill();
        this.glow(ax, a.y, 10, 'rgba(255,190,85,0.45)');
      } else if (a.kind === 'seismic') {
        const dir = Math.sign(a.vx) || 1;
        this.glow(ax, a.y - 6, 24, 'rgba(255,140,45,0.52)');
        X.fillStyle = '#ff7b2a';
        X.beginPath();
        X.moveTo(ax - dir * 18, a.y + 12);
        X.lineTo(ax - dir * 6, a.y - 12);
        X.lineTo(ax + dir * 10, a.y - 16);
        X.lineTo(ax + dir * 14, a.y + 12);
        X.closePath();
        X.fill();
        X.strokeStyle = '#ffe8a3';
        X.lineWidth = 2;
        X.stroke();
      } else {
        this.limb(ax, a.y, ax - a.vx * 1.6, a.y, 3, '#ff6a4a');
        this.glow(ax, a.y, 8, 'rgba(255,90,60,0.4)');
      }
    }
    for (const o of rc.Orb) {
      this.glow(o.x - rc.cam, o.y, 12, 'rgba(190,120,255,0.5)');
      X.fillStyle = '#f0d0ff';
      X.beginPath();
      X.arc(o.x - rc.cam, o.y, 3, 0, 7);
      X.fill();
    }
    for (const f of rc.Fx) {
      X.globalAlpha = Math.min(1, f.l / 20);
      this.txt(f.s, f.x - rc.cam, f.y, 17, f.col || '#ffe27a');
    }
    X.globalAlpha = 1;

    for (const r of rc.Rk) {
      const x = r.x - rc.cam;
      const rgY = getGroundYAt(rc.S, r.x);
      if (r.kind === 'eruption') {
        if (r.t <= 48) {
          const pulse = 0.25 + (r.t / 48) * 0.65;
          this.glow(x, rgY - 6, 36, `rgba(255,100,30,${pulse * 0.5})`);
          X.fillStyle = `rgba(255,90,25,${pulse})`;
          X.beginPath();
          X.ellipse(x, rgY, 28, 7, 0, 0, 7);
          X.fill();
        } else {
          const h = 152 * Math.min(1, (r.t - 48) / 6);
          this.glow(x, rgY - h * 0.5, 68, 'rgba(255,110,30,0.34)');
          X.fillStyle = '#ff6a22';
          X.beginPath();
          X.moveTo(x - 19, rgY);
          X.quadraticCurveTo(x - 24, rgY - h * 0.6, x, rgY - h);
          X.quadraticCurveTo(x + 24, rgY - h * 0.6, x + 19, rgY);
          X.fill();
          X.fillStyle = '#ffe27a';
          X.beginPath();
          X.moveTo(x - 9, rgY);
          X.quadraticCurveTo(x - 10, rgY - h * 0.5, x, rgY - h * 0.85);
          X.quadraticCurveTo(x + 10, rgY - h * 0.5, x + 9, rgY);
          X.fill();
        }
      } else if (r.kind === 'void_rift') {
        if (r.t <= 46) {
          const al = 0.25 + (r.t / 46) * 0.65;
          X.strokeStyle = `rgba(205,115,255,${al})`;
          X.lineWidth = 3;
          X.setLineDash([8, 6]);
          X.beginPath();
          X.moveTo(x, 0);
          X.lineTo(x, rgY);
          X.stroke();
          X.setLineDash([]);
          X.fillStyle = `rgba(205,115,255,${al})`;
          X.beginPath();
          X.ellipse(x, rgY, 22, 6, 0, 0, 7);
          X.fill();
        } else {
          this.glow(x, rgY * 0.5, 80, 'rgba(180,80,255,0.35)');
          const vg = X.createLinearGradient(x - 22, 0, x + 22, 0);
          vg.addColorStop(0, 'rgba(130,50,230,0)');
          vg.addColorStop(0.5, 'rgba(235,190,255,0.95)');
          vg.addColorStop(1, 'rgba(130,50,230,0)');
          X.fillStyle = vg;
          X.fillRect(x - 22, 0, 44, rgY);
        }
      } else if (r.t <= 45) {
        X.fillStyle = r.kind === 'ice' ? `rgba(120,220,255,${0.2 + r.t / 100})` : `rgba(255,60,40,${0.15 + r.t / 120})`;
        X.beginPath();
        X.ellipse(x, rgY, 30, 6, 0, 0, 7);
        X.fill();
      } else if (r.kind === 'ice') {
        X.fillStyle = '#8ad4f5';
        X.beginPath();
        X.moveTo(x, r.y + 24);
        X.lineTo(x - 18, r.y - 12);
        X.lineTo(x + 4, r.y - 24);
        X.lineTo(x + 19, r.y - 8);
        X.closePath();
        X.fill();
        X.strokeStyle = '#e8faff';
        X.lineWidth = 2;
        X.stroke();
      } else {
        X.fillStyle = '#8a7a6a';
        X.beginPath();
        X.arc(x, r.y, 22, 0, 7);
        X.fill();
        X.fillStyle = '#b9a58a';
        X.beginPath();
        X.arc(x - 6, r.y - 6, 8, 0, 7);
        X.fill();
      }
    }
    for (const w of rc.WV) {
      const x = w.x - rc.cam;
      const wgY = getGroundYAt(rc.S, w.x);
      const gCol =
        w.kind === 'frost'
          ? 'rgba(130,225,255,0.42)'
          : w.kind === 'fire'
            ? 'rgba(255,110,40,0.42)'
            : w.kind === 'void'
              ? 'rgba(190,100,255,0.42)'
              : 'rgba(255,200,90,0.35)';
      const fCol =
        w.kind === 'frost' ? '#c8f4ff' : w.kind === 'fire' ? '#ff9642' : w.kind === 'void' ? '#d896ff' : '#ffe9a8';
      this.glow(x, wgY - 14, 32, gCol);
      X.fillStyle = fCol;
      X.beginPath();
      X.moveTo(x - 11, wgY);
      X.lineTo(x, wgY - 38);
      X.lineTo(x + 11, wgY);
      X.fill();
    }

    this.drawSkyLightningHazards(rc);
    this.drawSimurghWaves(rc);
    this.drawTrialEventWorld(rc);
    this.drawBossVictoryWorld(rc);
    this.drawWeatherLayer(rc, 'mid', sx);
    this.drawDebris(rc);

    // Batched viewport-culled particles (source-over pass, then lighter pass)
    if (rc.Pt.length > 0) {
      const cullMinX = -48 - this.cullPadX;
      const cullMaxX = W + 48 + this.cullPadX;
      let hasAdditive = false;
      X.globalCompositeOperation = 'source-over';
      for (let i = 0; i < rc.Pt.length; i++) {
        const p = rc.Pt[i];
        if (p.a) {
          hasAdditive = true;
          continue;
        }
        const sx = p.x - rc.cam;
        if (sx < cullMinX || sx > cullMaxX || p.y < -80 || p.y > H + 80) continue;
        const ratio = Math.max(0, p.l / Math.max(1, p.m));
        X.globalAlpha = ratio;
        X.fillStyle = p.c;
        X.beginPath();
        X.arc(sx, p.y, (p.sz || 2) + ratio * 2, 0, 6.28318);
        X.fill();
      }
      if (hasAdditive) {
        X.globalCompositeOperation = 'lighter';
        for (let i = 0; i < rc.Pt.length; i++) {
          const p = rc.Pt[i];
          if (!p.a) continue;
          const sx = p.x - rc.cam;
          if (sx < cullMinX || sx > cullMaxX || p.y < -80 || p.y > H + 80) continue;
          const ratio = Math.max(0, p.l / Math.max(1, p.m));
          X.globalAlpha = ratio;
          X.fillStyle = p.c;
          X.beginPath();
          X.arc(sx, p.y, (p.sz || 2) + ratio * 2, 0, 6.28318);
          X.fill();
        }
        X.globalCompositeOperation = 'source-over';
      }
      X.globalAlpha = 1;
    }

    // Foreground atmospheric weather layer (snow crystals, sunlit dust motes, leaves, embers)
    this.drawWeatherLayer(rc, 'fg', sx);

    if (rc.debugHitboxes) {
      this.drawDebugHitboxOverlay(rc);
    }

    X.restore(); // End world vertical camY translation
    for (let li = ltWorldStart; li < this.Lt.length; li++) this.Lt[li][1] -= camY;

    this.levelArt.renderForegroundFraming(
      X,
      rc.cam,
      camY,
      bgTick,
      rc.phase === 'play' ? rc.P.x + 12 - rc.cam : undefined,
      rc.phase === 'play' ? rc.P.y - 32 - camY : undefined
    );

    // Layered 2.5D out-of-focus peripheral parallax foreground (camera-scaled & chasm-aware)
    this.parallax.renderForeground({
      ctx: X,
      lv: rc.lv,
      cam: rc.cam,
      camY,
      tick: bgTick,
      zoom,
      heroScreenX: rc.phase === 'play' ? rc.P.x + 12 - rc.cam : undefined,
      heroScreenY: rc.phase === 'play' ? rc.P.y - 32 - camY : undefined,
      solids: rc.S,
    });

    X.restore(); // End zoom / shake / padX transform

    for (const l of this.Lt) {
      if (zoom !== 1) {
        l[0] = anchorX + (l[0] - anchorX) * zoom;
        l[1] = anchorY + (l[1] - anchorY) * zoom;
        l[2] *= zoom;
      }
      l[0] += this.padX;
      l[1] += this.padY;
    }

    this.lightPass(rc.lv, rc.tick, rc.Q);
    this.bloom(rc.Q);

    const vw = this.viewW;
    const vh = this.viewH;
    const postOn = rc.Q.postProcess !== 0;
    const allowHeavyMobilePost = !this.isCoarseViewport || rc.Q.q === 'ultra';
    const chromAmt = postOn && allowHeavyMobilePost ? Math.max(0, Math.min(1, rc.Q.chromaticIntensity ?? 0.35)) : 0;
    const grainAmt = postOn && allowHeavyMobilePost && rc.Q.grain ? Math.max(0, Math.min(1, rc.Q.grainIntensity ?? 0.5)) : 0;

    // Fast 60fps peripheral lens Chromatic Aberration pass (keeps central view sharp, zero getImageData overhead)
    if (chromAmt > 0.02 && this.canvas.width > 0 && this.canvas.height > 0) {
      this.BX.setTransform(1, 0, 0, 1, 0, 0);
      this.BX.globalCompositeOperation = 'source-over';
      this.BX.globalAlpha = 1;
      this.BX.clearRect(0, 0, 240, 135);
      this.BX.drawImage(this.canvas, 0, 0, 240, 135);

      const shiftPx = 1.6 + chromAmt * 5.2;
      X.save();
      X.beginPath();
      X.rect(0, 0, vw, vh);
      X.rect(vw * 0.14, vh * 0.14, vw * 0.72, vh * 0.72);
      X.clip('evenodd');
      X.imageSmoothingEnabled = true;
      X.globalCompositeOperation = 'screen';
      X.globalAlpha = 0.065 * chromAmt;
      X.drawImage(this.BC, -shiftPx, 0, vw, vh);
      X.drawImage(this.BC, shiftPx, 0, vw, vh);
      const lgC = X.createLinearGradient(0, 0, vw, 0);
      lgC.addColorStop(0, `rgba(255, 58, 92, ${(0.12 * chromAmt).toFixed(3)})`);
      lgC.addColorStop(0.16, 'rgba(0,0,0,0)');
      lgC.addColorStop(0.84, 'rgba(0,0,0,0)');
      lgC.addColorStop(1, `rgba(72, 224, 255, ${(0.12 * chromAmt).toFixed(3)})`);
      X.fillStyle = lgC;
      X.globalAlpha = 1;
      X.fillRect(0, 0, vw, vh);
      X.restore();
    }

    if ((postOn && allowHeavyMobilePost && rc.Q.grade) || grainAmt > 0.01) {
      X.save();
      if (postOn && allowHeavyMobilePost && rc.Q.grade) {
        X.globalCompositeOperation = 'soft-light';
        const gg = X.createLinearGradient(0, 0, 0, vh);
        gg.addColorStop(0, tm.g[0]);
        gg.addColorStop(0.6, tm.g[1]);
        gg.addColorStop(1, tm.g[2]);
        X.fillStyle = gg;
        X.fillRect(0, 0, vw, vh);
      }
      if (grainAmt > 0.01) {
        X.globalCompositeOperation = 'overlay';
        X.globalAlpha = 0.065 * grainAmt;
        X.fillStyle = this.pat(this.TX.grain, (Math.random() * 128) | 0);
        X.fillRect(0, 0, vw, vh);
      }
      X.restore();
    }

    X.fillStyle = `rgba(25,8,45,${0.045 * k})`;
    X.fillRect(0, 0, vw, vh);
    if (rc.Q.vig && postOn) {
      X.fillStyle = this.vg;
      X.fillRect(0, 0, vw, vh);
    }
    if (rc.shk >= 10.5 && rc.Q.shake > 0) {
      const impA = Math.min(0.14, (rc.shk - 10) * 0.025);
      const ig = X.createRadialGradient(vw * 0.5, vh * 0.5, vh * 0.3, vw * 0.5, vh * 0.5, vw * 0.68);
      ig.addColorStop(0, 'rgba(255,140,60,0)');
      ig.addColorStop(1, `rgba(210,60,24,${impA})`);
      X.fillStyle = ig;
      X.fillRect(0, 0, vw, vh);
    }

    this.drawTrialEventScreenOverlay(rc);
    this.drawBossVictoryScreen(rc);
    this.drawCanvasHUD(rc);
    if (rc.debugHitboxes) {
      this.drawDebugScreenReadout(rc);
    }
    } finally {
      this.resetMainContext(false);
    }
  }

  private drawDebugHitboxOverlay(rc: RenderContextState): void {
    const X = this.X;
    const cam = rc.cam;
    const p = rc.P;
    const pLeft = p.x;
    const pTop = p.y - p.h;
    const coreX = p.x + 2;
    const coreY = p.y - p.h + 2;
    const coreW = Math.max(2, p.w - 4);
    const coreH = Math.max(2, p.h - 4);

    const overlaps = (ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number) =>
      ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

    X.save();
    X.lineWidth = 1.5;
    X.font = 'bold 10px monospace';
    X.textAlign = 'left';
    X.textBaseline = 'top';

    // 1. Static & Moving Platforms/Walls (S)
    for (let i = 0; i < rc.S.length; i++) {
      const s = rc.S[i];
      const sx = s[0] - cam;
      if (sx + s[2] < -120 || sx > W + 120) continue;
      const isMoving = s.length > 4;
      const isOneWay = isMoving || (s[3] <= 40 && s[2] >= 48 && s[1] > -180);
      const hitCore = !isOneWay && overlaps(coreX, coreY, coreW, coreH, s[0], s[1], s[2], s[3]);
      const hitOuter = overlaps(pLeft, pTop, p.w, p.h, s[0], s[1], s[2], s[3]);

      if (isMoving) {
        // Draw oscillation travel envelope in dashed lime
        const bx = s[4] - s[6] - cam;
        const by = s[5] - s[7];
        const bw = s[2] + s[6] * 2;
        const bh = s[3] + s[7] * 2;
        X.save();
        X.setLineDash([4, 4]);
        X.strokeStyle = 'rgba(77, 255, 136, 0.45)';
        X.strokeRect(bx, by, bw, bh);
        X.restore();
      }

      X.fillStyle = hitCore
        ? 'rgba(255, 45, 76, 0.34)'
        : isMoving
          ? 'rgba(77, 255, 136, 0.14)'
          : isOneWay
            ? 'rgba(120, 235, 255, 0.08)'
            : hitOuter
              ? 'rgba(255, 195, 70, 0.22)'
              : 'rgba(80, 200, 255, 0.08)';
      X.fillRect(sx, s[1], s[2], s[3]);
      X.save();
      if (isOneWay) X.setLineDash([4, 3]);
      X.strokeStyle = hitCore
        ? '#ff2d4c'
        : isMoving
          ? '#4dff88'
          : isOneWay
            ? 'rgba(130, 240, 255, 0.72)'
            : hitOuter
              ? '#ffd24d'
              : 'rgba(95, 210, 255, 0.58)';
      X.strokeRect(sx, s[1], s[2], s[3]);
      X.restore();
      if (isOneWay) {
        // Solid landing surface indicator along top edge
        X.fillStyle = isMoving ? '#4dff88' : '#7ef0ff';
        X.fillRect(sx, s[1], s[2], 2.5);
      }
      if (isMoving || hitCore || isOneWay) {
        X.fillStyle = hitCore ? '#ff8fa0' : isMoving ? '#7cffac' : '#9ceeff';
        X.fillText(
          hitCore ? `BLOCK S${i}` : isMoving ? `MOV ${Math.round(s[0])},${Math.round(s[1])}` : `1-WAY`,
          sx + 3,
          s[1] + 4
        );
      }
    }

    // 2. Crumbling Platforms
    for (const cr of rc.crumblingPlatforms || []) {
      const cx = cr.x - cam;
      if (cx + cr.w < -60 || cx > W + 60) continue;
      X.save();
      if (cr.state === 'fallen') X.setLineDash([4, 4]);
      X.strokeStyle = cr.state === 'fallen' ? 'rgba(255, 170, 50, 0.35)' : '#ffaa33';
      X.fillStyle = cr.state === 'fallen' ? 'rgba(255, 170, 50, 0.04)' : 'rgba(255, 170, 50, 0.14)';
      X.fillRect(cx, cr.y, cr.w, cr.h);
      X.strokeRect(cx, cr.y, cr.w, cr.h);
      X.fillStyle = '#ffd080';
      X.fillText(`CR(${cr.state})`, cx + 2, cr.y + 2);
      X.restore();
    }

    // 3. Collapsible Columns, Crystal Doors & Puzzle Gate
    for (const cc of rc.collapsibleColumns) {
      if (cc.collapsed) continue;
      const cx = cc.x - cam;
      if (cx + cc.w < -40 || cx > W + 40) continue;
      X.strokeStyle = '#e86eff';
      X.strokeRect(cx, cc.y, cc.w, cc.h);
      X.fillStyle = '#f5b0ff';
      X.fillText('COL', cx + 2, cc.y + 4);
    }
    for (const dr of rc.DR) {
      if (dr.o) continue;
      const dx = dr.s[0] - cam;
      if (dx + dr.s[2] < -40 || dx > W + 40) continue;
      X.strokeStyle = '#6ce8ff';
      X.fillStyle = 'rgba(108, 232, 255, 0.14)';
      X.fillRect(dx, dr.s[1], dr.s[2], dr.s[3]);
      X.strokeRect(dx, dr.s[1], dr.s[2], dr.s[3]);
      X.beginPath();
      X.arc(dr.tx - cam, dr.ty, 22, 0, Math.PI * 2);
      X.stroke();
    }
    if (rc.puzzleGate && !rc.puzzleGate.solved) {
      const gx = rc.puzzleGate.x + 34 - cam;
      X.strokeStyle = '#ffe27a';
      X.strokeRect(gx, -360, 28, GY + 500);
    }

    // 4. Moving Hazards: Pendulums, Ground Blades, Flame Wheels, Wall Flames, Projectiles
    for (const pe of LEVELS[rc.lv]?.pe || []) {
      const pose = evalPendulumPose(pe, rc.tick);
      const px = pose.tx - cam;
      if (px < -100 || px > W + 100) continue;
      X.strokeStyle = 'rgba(255, 90, 54, 0.7)';
      X.beginPath();
      X.moveTo(pose.ax - cam, pose.ay);
      X.lineTo(px, pose.ty);
      X.stroke();
      X.strokeStyle = '#ff5a36';
      X.beginPath();
      X.arc(px, pose.ty, 28, 0, Math.PI * 2);
      X.stroke();
      X.beginPath();
      X.arc(px, pose.ty, 20, 0, Math.PI * 2);
      X.stroke();
    }
    for (const gb of rc.groundBlades || []) {
      const ph = (rc.tick + gb.offset) % gb.period;
      const up = ph > gb.period - 36 ? 1 : 0;
      const bx = gb.x - cam;
      if (bx + gb.w < -40 || bx > W + 40) continue;
      const gy = gb.y ?? getGroundYAt(rc.S, gb.x + gb.w * 0.5);
      X.strokeStyle = up ? '#ff4444' : 'rgba(255, 140, 60, 0.45)';
      X.strokeRect(bx, gy - (up ? 40 : 10), gb.w, up ? 42 : 10);
    }
    for (const fw of rc.flameWheels || []) {
      const cx = fw.x - cam;
      if (cx < -100 || cx > W + 100) continue;
      X.strokeStyle = '#ff6d3a';
      X.beginPath();
      X.arc(cx, fw.y, fw.r, 0, Math.PI * 2);
      X.stroke();
    }
    for (const a of rc.AR) {
      X.strokeStyle = '#9eff8a';
      X.strokeRect(a.x - cam - 5, a.y - 5, 10, 10);
    }
    for (const ea of rc.EA) {
      X.strokeStyle = '#ff5268';
      X.strokeRect(ea.x - cam - 6, ea.y - 6, 12, 12);
    }

    // 5. Enemies & Bosses
    for (const e of rc.E) {
      if (e.dead) continue;
      const ew = e.big ? 62 : 28;
      const eh = e.big ? 98 : 68;
      const ex = e.x - cam;
      if (ex + ew < -60 || ex > W + 60) continue;
      X.strokeStyle = e.big ? '#ff4d94' : '#ffcf56';
      X.fillStyle = e.big ? 'rgba(255, 77, 148, 0.12)' : 'rgba(255, 207, 86, 0.1)';
      X.fillRect(ex, e.y - eh, ew, eh);
      X.strokeRect(ex, e.y - eh, ew, eh);
    }

    // 6. Player Character Hitbox + Core Anti-Embed Box + Ground/Wall Sensors
    const embedded = rc.debugInfo?.embedded ?? false;
    const px = p.x - cam;
    X.fillStyle = embedded ? 'rgba(255, 46, 76, 0.35)' : 'rgba(0, 255, 170, 0.16)';
    X.fillRect(px, pTop, p.w, p.h);
    X.strokeStyle = embedded ? '#ff2e4c' : '#00ffaa';
    X.strokeRect(px, pTop, p.w, p.h);

    // Core inset AABB used by internal wall embed check
    X.save();
    X.setLineDash([3, 3]);
    X.strokeStyle = '#ffe96b';
    X.strokeRect(coreX - cam, coreY, coreW, coreH);
    X.restore();

    // Foot ground probe & left/right wall probes
    X.strokeStyle = p.g ? '#4dff88' : '#7aa2b8';
    X.strokeRect(px + 2, p.y, p.w - 4, 2);
    X.strokeStyle = p.wall === -1 ? '#ff8a3d' : 'rgba(180,200,220,0.4)';
    X.strokeRect(px - 2, pTop + 6, 2, p.h - 12);
    X.strokeStyle = p.wall === 1 ? '#ff8a3d' : 'rgba(180,200,220,0.4)';
    X.strokeRect(px + p.w, pTop + 6, 2, p.h - 12);

    // 7. Last Valid Position (LVP) & Last Safe Position Markers + Snap Vector
    if (rc.debugInfo) {
      const lvp = rc.debugInfo.prevValidPos;
      if (lvp.lv === rc.lv) {
        const lx = lvp.x - cam;
        X.save();
        X.setLineDash([2, 2]);
        X.strokeStyle = '#00e5ff';
        X.strokeRect(lx, lvp.y - p.h, p.w, p.h);
        X.fillStyle = '#00e5ff';
        X.fillText('LVP', lx, lvp.y - p.h - 12);
        X.restore();
      }
      const sp = rc.debugInfo.lastSafePos;
      if (sp.lv === rc.lv) {
        const sx = sp.x - cam;
        X.strokeStyle = '#ffd24d';
        X.beginPath();
        X.moveTo(sx + p.w * 0.5 - 6, sp.y);
        X.lineTo(sx + p.w * 0.5 + 6, sp.y);
        X.moveTo(sx + p.w * 0.5, sp.y - 6);
        X.lineTo(sx + p.w * 0.5, sp.y + 6);
        X.stroke();
      }
      if (rc.tick - rc.debugInfo.lastSnapTick < 120 && rc.debugInfo.lastSnapFrom && rc.debugInfo.lastSnapTo) {
        const f = rc.debugInfo.lastSnapFrom;
        const t = rc.debugInfo.lastSnapTo;
        X.strokeStyle = '#ff4dff';
        X.lineWidth = 2;
        X.beginPath();
        X.moveTo(f.x + p.w * 0.5 - cam, f.y - p.h * 0.5);
        X.lineTo(t.x + p.w * 0.5 - cam, t.y - p.h * 0.5);
        X.stroke();
      }
    }
    X.restore();
  }

  private drawDebugScreenReadout(rc: RenderContextState): void {
    const X = this.X;
    const p = rc.P;
    const d = rc.debugInfo;
    X.save();
    X.fillStyle = 'rgba(8, 12, 20, 0.82)';
    X.strokeStyle = d?.embedded ? '#ff3b5c' : '#00ffaa';
    X.lineWidth = 1.2;
    X.fillRect(14, 92, 286, 86);
    X.strokeRect(14, 92, 286, 86);
    X.font = 'bold 11px monospace';
    X.textAlign = 'left';
    X.textBaseline = 'top';
    X.fillStyle = '#00ffaa';
    X.fillText('[F3 / `] HITBOX DEBUG OVERLAY', 22, 99);
    X.fillStyle = '#e2f1ff';
    X.fillText(
      `P: (${p.x.toFixed(1)}, ${p.y.toFixed(1)})  V: (${p.vx.toFixed(2)}, ${p.vy.toFixed(2)})`,
      22,
      115
    );
    X.fillText(
      `g=${p.g ? 1 : 0} wall=${p.wall} cy=${p.cy} dash=${p.dash} stuck=${d?.stuckFrames ?? 0}`,
      22,
      131
    );
    X.fillStyle = d?.embedded ? '#ff6b84' : '#7fe8ff';
    X.fillText(
      `LVP=(${d?.prevValidPos.x.toFixed(0) ?? '-'},${d?.prevValidPos.y.toFixed(0) ?? '-'}) snaps=${d?.snapCount ?? 0} ${d?.lastSnapReason ? '[' + d.lastSnapReason + ']' : ''}`,
      22,
      147
    );
    X.restore();
  }

  private drawBossVictoryWorld(rc: RenderContextState): void {
    const bv = rc.bossVictory;
    if (!bv?.active) return;

    const X = this.X;
    const el = bv.elapsed;
    const dur = Math.max(1, bv.duration);
    const u = Math.min(1, el / dur);
    const animTick = rc.renderTick ?? rc.tick;

    const fadeIn = Math.min(1, el / 10);
    const fadeOut = u > 0.72 ? Math.max(0, 1 - (u - 0.72) / 0.28) : 1;
    const envelope = fadeIn * fadeOut;
    if (envelope <= 0.01) return;

    const bx = bv.x - rc.cam;
    const by = bv.y - 105;

    // Signature accent blended with sacred Persepolis gold
    const accentRgb =
      bv.bossType === 1
        ? '255,155,80'
        : bv.bossType === 2
          ? '224,164,255'
          : bv.bossType === 4 || bv.bossType === 6
            ? '246,217,138'
            : '156,238,255';
    const accentHex =
      bv.bossType === 1
        ? '#ff9b50'
        : bv.bossType === 2
          ? '#e0a4ff'
          : bv.bossType === 4 || bv.bossType === 6
            ? '#f6d98a'
            : '#9ceeff';

    const pulse = 0.92 + 0.14 * Math.sin(animTick * 0.18);
    this.Lt.push([bx, by, 380 * pulse, 255, 225, 130, 0.85 * envelope]);

    X.save();
    X.globalCompositeOperation = 'lighter';

    // 1. Towering ascending Ancient Farr Light Pillar
    const pillarW = (110 + Math.sin(animTick * 0.14) * 18) * (0.7 + 0.35 * fadeIn);
    const pg = X.createLinearGradient(bx - pillarW, 0, bx + pillarW, 0);
    pg.addColorStop(0, 'rgba(255,210,90,0)');
    pg.addColorStop(0.28, `rgba(${accentRgb},${0.22 * envelope})`);
    pg.addColorStop(0.5, `rgba(255,244,195,${0.58 * envelope})`);
    pg.addColorStop(0.72, `rgba(${accentRgb},${0.22 * envelope})`);
    pg.addColorStop(1, 'rgba(255,210,90,0)');
    X.fillStyle = pg;
    X.fillRect(bx - pillarW, -280, pillarW * 2, getGroundYAt(rc.S, bv.x) + 300);

    // 2. Radial Golden Core Bloom
    const coreR = 230 * (0.85 + 0.25 * Math.sin(u * Math.PI));
    const cg = X.createRadialGradient(bx, by, 8, bx, by, coreR);
    cg.addColorStop(0, `rgba(255,252,225,${0.85 * envelope})`);
    cg.addColorStop(0.32, `rgba(255,215,105,${0.48 * envelope})`);
    cg.addColorStop(0.68, `rgba(${accentRgb},${0.18 * envelope})`);
    cg.addColorStop(1, 'rgba(255,200,80,0)');
    X.fillStyle = cg;
    X.beginPath();
    X.arc(bx, by, coreR, 0, Math.PI * 2);
    X.fill();

    // 3. Twelve Volumetric Rotating Ancient Sunbeams
    X.save();
    X.translate(bx, by);
    X.rotate(animTick * 0.011);
    for (let i = 0; i < 12; i++) {
      const ang = (i * Math.PI * 2) / 12;
      const spread = 0.055 + (i % 2) * 0.025;
      const rayLen = (320 + (i % 3) * 85) * (0.75 + 0.25 * Math.sin(animTick * 0.08 + i));
      const rg = X.createRadialGradient(0, 0, 14, 0, 0, rayLen);
      rg.addColorStop(0, `rgba(255,246,205,${0.44 * envelope})`);
      rg.addColorStop(0.55, i % 3 === 0 ? `rgba(${accentRgb},${0.18 * envelope})` : `rgba(255,208,95,${0.2 * envelope})`);
      rg.addColorStop(1, 'rgba(255,208,95,0)');
      X.fillStyle = rg;
      X.beginPath();
      X.moveTo(0, 0);
      X.lineTo(Math.cos(ang - spread) * rayLen, Math.sin(ang - spread) * rayLen);
      X.lineTo(Math.cos(ang + spread) * rayLen, Math.sin(ang + spread) * rayLen);
      X.closePath();
      X.fill();
    }
    X.restore();

    // 4. Counter-Rotating Sacred Achaemenid Rings & Faravahar-Inspired Winged Aura
    X.save();
    X.translate(bx, by);

    // Outer dashed ring
    X.save();
    X.rotate(animTick * 0.018);
    X.strokeStyle = `rgba(255,226,122,${0.72 * envelope})`;
    X.lineWidth = 2.6;
    X.setLineDash([16, 12]);
    X.beginPath();
    X.arc(0, 0, 118 + Math.sin(animTick * 0.09) * 5, 0, Math.PI * 2);
    X.stroke();
    X.setLineDash([]);
    X.restore();

    // Inner counter-rotating ring with sacred accent
    X.save();
    X.rotate(-animTick * 0.026);
    X.strokeStyle = accentHex;
    X.globalAlpha = 0.68 * envelope;
    X.lineWidth = 2;
    X.setLineDash([10, 10]);
    X.beginPath();
    X.arc(0, 0, 82, 0, Math.PI * 2);
    X.stroke();
    X.setLineDash([]);

    // 8-pointed Persepolis lotus/sun star inside ring
    X.strokeStyle = `rgba(255,245,200,${0.75 * envelope})`;
    X.lineWidth = 1.8;
    for (let s = 0; s < 8; s++) {
      const sa = (s * Math.PI) / 4;
      const rIn = s % 2 === 0 ? 32 : 24;
      const rOut = s % 2 === 0 ? 64 : 48;
      X.beginPath();
      X.moveTo(Math.cos(sa) * rIn, Math.sin(sa) * rIn);
      X.lineTo(Math.cos(sa) * rOut, Math.sin(sa) * rOut);
      X.stroke();
    }
    X.restore();

    // Stylized glowing Faravahar-inspired solar wings flanking the core
    const wingSpan = 148 + Math.sin(animTick * 0.1) * 8;
    X.strokeStyle = `rgba(255,232,150,${0.65 * envelope})`;
    X.lineWidth = 2.4;
    for (const dir of [-1, 1]) {
      for (let tier = 0; tier < 3; tier++) {
        const yOff = (tier - 1) * 11;
        const len = wingSpan - tier * 24;
        X.beginPath();
        X.moveTo(dir * 26, yOff);
        X.quadraticCurveTo(dir * (len * 0.55), yOff - 16 + tier * 5, dir * len, yOff - 22 + tier * 10);
        X.stroke();
      }
    }

    // 5. Wide Anamorphic Horizontal Lens Flare
    const flareW = 420 * (0.75 + 0.25 * fadeIn);
    const fg = X.createLinearGradient(-flareW, 0, flareW, 0);
    fg.addColorStop(0, 'rgba(255,235,170,0)');
    fg.addColorStop(0.35, `rgba(${accentRgb},${0.32 * envelope})`);
    fg.addColorStop(0.5, `rgba(255,252,230,${0.92 * envelope})`);
    fg.addColorStop(0.65, `rgba(${accentRgb},${0.32 * envelope})`);
    fg.addColorStop(1, 'rgba(255,235,170,0)');
    X.fillStyle = fg;
    X.fillRect(-flareW, -4, flareW * 2, 8);
    X.restore();

    X.restore();
  }

  private drawBossVictoryScreen(rc: RenderContextState): void {
    const bv = rc.bossVictory;
    if (!bv?.active || rc.phase !== 'play') return;

    const X = this.X;
    const el = bv.elapsed;
    const dur = Math.max(1, bv.duration);
    const u = Math.min(1, el / dur);

    const fadeIn = Math.min(1, el / 12);
    const fadeOut = u > 0.78 ? Math.max(0, 1 - (u - 0.78) / 0.22) : 1;
    const envelope = fadeIn * fadeOut;

    X.save();

    // 1. Initial crisp golden-white impact flash
    if (el < 15) {
      const flashA = (1 - el / 15) * 0.56;
      X.fillStyle = `rgba(255,248,215,${flashA})`;
      X.fillRect(0, 0, W, H);
    }

    // 2. Warm ancient radiance perimeter glow
    if (envelope > 0.01) {
      X.save();
      X.globalCompositeOperation = 'lighter';
      const ag = X.createRadialGradient(W / 2, H * 0.48, H * 0.28, W / 2, H * 0.48, W * 0.68);
      ag.addColorStop(0, 'rgba(255,220,120,0)');
      ag.addColorStop(0.7, `rgba(255,205,95,${0.08 * envelope})`);
      ag.addColorStop(1, `rgba(255,180,65,${0.22 * envelope})`);
      X.fillStyle = ag;
      X.fillRect(0, 0, W, H);
      X.restore();
    }

    // 3. Cinematic letterbox bars framing the slow-motion triumph
    const barH = 26 * envelope;
    if (barH > 0.5) {
      X.fillStyle = 'rgba(6,2,14,0.92)';
      X.fillRect(0, 0, W, barH);
      X.fillRect(0, H - barH, W, barH);
      X.fillStyle = `rgba(246,196,83,${0.48 * envelope})`;
      X.fillRect(0, barH - 1, W, 1);
      X.fillRect(0, H - barH, W, 1);
    }

    // 4. Triumphant Persian Calligraphy Banner
    if (el >= 10 && el <= dur - 10) {
      const textFadeIn = Math.min(1, (el - 10) / 14);
      const textFadeOut = el > dur - 30 ? Math.max(0, (dur - 10 - el) / 20) : 1;
      const ta = textFadeIn * textFadeOut;

      const isEn = this.activeLang === 'en';
      const bossLabel = getLocalizedBossDialogue(bv.bossType, this.activeLang).name || bv.bossName;
      const title =
        bv.bossType === 2
          ? isEn
            ? '✦ Fall of Ahriman — Triumph of Light over Darkness'
            : '✦ سقوط اهریمن — پیروزی نور بر ظلمت'
          : isEn
            ? `✦ Epic Victory Over ${bossLabel}`
            : `✦ پیروزی حماسی بر ${bossLabel}`;
      const sub = isEn
        ? 'Divine Farr shone across the battlefield'
        : 'فرّ ایزدی بر میدان نبرد تابید';

      X.save();
      X.globalAlpha = ta;
      X.textAlign = 'center';

      // Subtle golden glow backdrop behind title
      const tg = X.createLinearGradient(W / 2 - 260, 0, W / 2 + 260, 0);
      tg.addColorStop(0, 'rgba(255,215,110,0)');
      tg.addColorStop(0.5, 'rgba(255,225,130,0.16)');
      tg.addColorStop(1, 'rgba(255,215,110,0)');
      X.fillStyle = tg;
      X.fillRect(W / 2 - 260, 74, 520, 68);

      if (!this.isCoarseViewport) {
        X.shadowColor = 'rgba(255,175,45,0.85)';
        X.shadowBlur = 18;
      }
      this.txt(title, W / 2, 106, 26, '#fff3c4');

      if (!this.isCoarseViewport) {
        X.shadowColor = 'rgba(0,0,0,0.9)';
        X.shadowBlur = 8;
      }
      this.txt(sub, W / 2, 134, 15, '#ffd77a');
      X.restore();
    }

    X.restore();
  }

  private drawTrialEventWorld(rc: RenderContextState): void {
    const ev = rc.trialEvent;
    if (!ev || ev.phase === 'idle') return;
    const X = this.X;
    const isWarn = ev.phase === 'warn';
    const pulse = 0.55 + 0.45 * Math.sin(rc.tick * 0.22);

    // Icy ground glaze in Alborz Blizzard
    if (ev.kind === 'alborz_blizzard' && ev.phase === 'active') {
      X.save();
      X.fillStyle = 'rgba(180,235,255,0.28)';
      X.fillRect(-380, GY - 3, W + 760, 5);
      X.restore();
    }

    for (const z of ev.zones) {
      const sx = z.x - rc.cam;
      if (sx < -380 || sx > W + 380) continue;
      const gy = z.y;

      if (z.kind === 'rubble' || z.kind === 'icicle') {
        const isIce = z.kind === 'icicle';
        if (isWarn || (z.t >= -12 && (z.curY ?? -60) < gy)) {
          // Ground danger zone telegraph
          X.save();
          X.fillStyle = isIce ? `rgba(130,225,255,${0.18 + pulse * 0.22})` : `rgba(255,140,55,${0.2 + pulse * 0.24})`;
          X.beginPath();
          X.ellipse(sx, gy, z.r, 8, 0, 0, Math.PI * 2);
          X.fill();
          X.strokeStyle = isIce ? `rgba(205,245,255,${0.55 + pulse * 0.4})` : `rgba(255,195,90,${0.6 + pulse * 0.35})`;
          X.lineWidth = 2;
          X.stroke();
          X.restore();
        }
        if (!isWarn && (z.curY ?? -60) < gy && z.t >= 0) {
          const cy = z.curY ?? -60;
          X.save();
          if (isIce) {
            X.fillStyle = '#9fe3ff';
            X.beginPath();
            X.moveTo(sx, cy + 28);
            X.lineTo(sx - 14, cy - 26);
            X.lineTo(sx + 14, cy - 26);
            X.closePath();
            X.fill();
            X.strokeStyle = '#ffffff';
            X.lineWidth = 2;
            X.stroke();
          } else {
            // Persepolis carved stone masonry block
            X.translate(sx, cy);
            X.rotate(Math.sin(z.t * 0.12 + z.x) * 0.12);
            X.fillStyle = '#c49d6b';
            X.fillRect(-20, -20, 40, 40);
            X.fillStyle = '#e7c692';
            X.fillRect(-20, -20, 40, 7);
            X.strokeStyle = '#6f4e2a';
            X.lineWidth = 2;
            X.strokeRect(-20, -20, 40, 40);
          }
          X.restore();
        }
      } else if (z.kind === 'vine') {
        const activeBarbs = !isWarn && z.t % 64 < 38;
        X.save();
        X.fillStyle = isWarn
          ? `rgba(100,225,130,${0.18 + pulse * 0.25})`
          : activeBarbs
            ? 'rgba(55,175,90,0.45)'
            : 'rgba(55,135,80,0.22)';
        X.beginPath();
        X.ellipse(sx, gy, z.r, 7, 0, 0, Math.PI * 2);
        X.fill();

        if (activeBarbs) {
          const hScale = Math.min(1, (z.t % 64) / 8);
          for (let b = -2; b <= 2; b++) {
            const bx = sx + b * 11;
            const bh = (38 + ((b * 17) & 15)) * hScale;
            X.strokeStyle = '#388e52';
            X.lineWidth = 4;
            X.beginPath();
            X.moveTo(bx, gy);
            X.quadraticCurveTo(bx + b * 5, gy - bh * 0.55, bx - b * 3, gy - bh);
            X.stroke();
            X.fillStyle = '#b4ff9e';
            X.beginPath();
            X.arc(bx - b * 3, gy - bh, 2.5, 0, Math.PI * 2);
            X.fill();
          }
        }
        X.restore();
      } else if (z.kind === 'magma') {
        const erupting = !isWarn && z.t >= 1 && z.t <= 88;
        X.save();
        X.fillStyle = isWarn ? `rgba(255,95,30,${0.22 + pulse * 0.3})` : 'rgba(255,105,30,0.55)';
        X.beginPath();
        X.ellipse(sx, gy, z.r, 7, 0, 0, Math.PI * 2);
        X.fill();
        if (erupting) {
          const h = 115 * Math.min(1, z.t / 7) * (z.t > 78 ? (88 - z.t) / 10 : 1);
          this.glow(sx, gy - h * 0.5, 58, 'rgba(255,115,35,0.34)');
          X.fillStyle = '#ff6a22';
          X.beginPath();
          X.moveTo(sx - 18, gy);
          X.quadraticCurveTo(sx - 22, gy - h * 0.55, sx, gy - h);
          X.quadraticCurveTo(sx + 22, gy - h * 0.55, sx + 18, gy);
          X.fill();
          X.fillStyle = '#ffe580';
          X.beginPath();
          X.moveTo(sx - 8, gy);
          X.quadraticCurveTo(sx - 9, gy - h * 0.45, sx, gy - h * 0.82);
          X.quadraticCurveTo(sx + 9, gy - h * 0.45, sx + 8, gy);
          X.fill();
        }
        X.restore();
      } else if (z.kind === 'farr_beam') {
        X.save();
        if (isWarn) {
          X.strokeStyle = `rgba(255,228,125,${0.4 + pulse * 0.45})`;
          X.lineWidth = 2.5;
          X.beginPath();
          X.ellipse(sx, gy, z.r, 9, 0, 0, Math.PI * 2);
          X.stroke();
        } else {
          X.globalCompositeOperation = 'lighter';
          const bg = X.createLinearGradient(sx - z.r, 0, sx + z.r, 0);
          bg.addColorStop(0, 'rgba(255,225,120,0)');
          bg.addColorStop(0.5, `rgba(255,232,145,${0.26 + pulse * 0.08})`);
          bg.addColorStop(1, 'rgba(255,225,120,0)');
          X.fillStyle = bg;
          X.fillRect(sx - z.r, -260, z.r * 2, gy + 260);
          X.fillStyle = `rgba(255,238,165,${0.32 + pulse * 0.14})`;
          X.beginPath();
          X.ellipse(sx, gy, z.r * 0.85, 8, 0, 0, Math.PI * 2);
          X.fill();
        }
        X.restore();
      } else if (z.kind === 'void_burst') {
        if (z.t > 48) continue;
        X.save();
        if (isWarn || z.t < 38) {
          const prog = isWarn ? 0.35 : Math.min(1, Math.max(0.35, z.t / 38));
          X.strokeStyle = `rgba(210,125,255,${0.4 + pulse * 0.45})`;
          X.lineWidth = 2.5;
          X.beginPath();
          X.arc(sx, z.y, z.r * prog, 0, Math.PI * 2);
          X.stroke();
          X.fillStyle = `rgba(175,85,255,${0.18 + prog * 0.25})`;
          X.beginPath();
          X.arc(sx, z.y, 12 + prog * 10, 0, Math.PI * 2);
          X.fill();
        } else {
          this.glow(sx, z.y, z.r * 1.4, 'rgba(205,115,255,0.65)');
          X.strokeStyle = '#f2d4ff';
          X.lineWidth = 4;
          X.beginPath();
          X.arc(sx, z.y, z.r * (0.7 + (z.t - 38) * 0.08), 0, Math.PI * 2);
          X.stroke();
        }
        X.restore();
      }
    }
  }

  private drawTrialEventScreenOverlay(rc: RenderContextState): void {
    const ev = rc.trialEvent;
    if (!ev || ev.phase === 'idle' || rc.phase !== 'play') return;
    const X = this.X;
    const vw = this.viewW;
    const vh = this.viewH;
    const alphaMult = ev.phase === 'warn' ? 0.35 : 1;

    X.save();
    if (ev.kind === 'hyrcanian_mist_vines') {
      // Dense Hyrcanian fog edges while preserving a clear warm circle around Arsham
      const px = Math.max(80, Math.min(vw - 80, rc.P.x + 12 - rc.cam + this.padX));
      const py = Math.max(80, Math.min(vh - 80, rc.P.y - 30 - (rc.camY ?? 0) + this.padY));
      const fg = X.createRadialGradient(px, py, 110, px, py, Math.max(460, vw * 0.52));
      fg.addColorStop(0, 'rgba(175,220,195,0)');
      fg.addColorStop(1, `rgba(140,195,165,${0.46 * alphaMult})`);
      X.fillStyle = fg;
      X.fillRect(0, 0, vw, vh);
    } else if (ev.kind === 'lut_sandstorm') {
      X.fillStyle = `rgba(235,165,78,${0.18 * alphaMult})`;
      X.fillRect(0, 0, vw, vh);
      X.strokeStyle = `rgba(255,225,155,${0.26 * alphaMult})`;
      X.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const y = 70 + i * (vh * 0.1);
        const offset = ((rc.tick * 14 * ev.windDir + i * 190) % (vw + 300) + vw + 300) % (vw + 300) - 150;
        X.beginPath();
        X.moveTo(offset, y);
        X.lineTo(offset + 120 * ev.windDir, y + 6);
        X.stroke();
      }
    } else if (ev.kind === 'alborz_blizzard') {
      const ig = X.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.25, vw / 2, vh / 2, Math.max(vw, vh) * 0.72);
      ig.addColorStop(0, 'rgba(195,235,255,0)');
      ig.addColorStop(1, `rgba(180,228,255,${0.32 * alphaMult})`);
      X.fillStyle = ig;
      X.fillRect(0, 0, vw, vh);
    } else if (ev.kind === 'damavand_eruption') {
      const mg = X.createLinearGradient(0, vh * 0.45, 0, vh);
      mg.addColorStop(0, 'rgba(255,80,20,0)');
      mg.addColorStop(1, `rgba(255,75,20,${0.22 * alphaMult})`);
      X.fillStyle = mg;
      X.fillRect(0, vh * 0.45, vw, vh * 0.55);
    } else if (ev.kind === 'ecbatana_eclipse') {
      X.fillStyle = `rgba(75,25,130,${0.18 * alphaMult})`;
      X.fillRect(0, 0, vw, vh);
    }
    X.restore();
  }

  private drawWeatherLayer(rc: RenderContextState, layer: 'bg' | 'mid' | 'fg', sunX: number): void {
    const list = rc.weatherParticles;
    if (!list || !list.length) return;
    const X = this.X;
    const tick = rc.tick;
    const checkSunShaft = rc.weatherBiome === 'persepolis_dust' || rc.weatherBiome === 'pasargadae_mist';
    const windSign = rc.weatherWind >= 0 ? 1 : -1;
    const intensity = rc.weatherIntensity ?? 0.55;
    const lightning = rc.weatherLightning ?? 0;
    const activeCount = Math.min(
      list.length,
      Math.max(12, Math.round(list.length * (0.44 + 0.56 * intensity)))
    );

    X.save();

    // Subtle dynamic storm lightning illumination flash
    if (layer === 'fg' && lightning > 0.02) {
      X.fillStyle =
        rc.weatherBiome === 'eclipse_spores'
          ? `rgba(210, 175, 255, ${lightning * 0.42})`
          : rc.weatherBiome === 'volcanic_ash'
            ? `rgba(255, 165, 110, ${lightning * 0.36})`
            : `rgba(215, 238, 255, ${lightning * 0.38})`;
      X.fillRect(-380, -320, W + 760, GY + 420);
    }

    // Dynamic atmospheric haze & storm mist veils across biomes
    if (layer === 'fg' && rc.Q.fog && (rc.weatherGust > 0.16 || intensity > 0.55)) {
      const veilScale = 0.75 + intensity * 0.65;
      if (rc.weatherBiome === 'mountain_snow') {
        const driftAlpha = (0.08 + rc.weatherGust * 0.12) * veilScale;
        const dg = X.createLinearGradient(0, GY - 120, 0, GY + 24);
        dg.addColorStop(0, 'rgba(225,242,255,0)');
        dg.addColorStop(1, `rgba(225,242,255,${Math.min(0.28, driftAlpha)})`);
        X.fillStyle = dg;
        X.fillRect(-380, GY - 120, W + 760, 144);
      } else if (rc.weatherBiome === 'desert_sand') {
        const sandAlpha = (0.08 + rc.weatherGust * 0.13) * veilScale;
        const sg = X.createLinearGradient(0, GY - 110, 0, GY + 22);
        sg.addColorStop(0, 'rgba(246,196,120,0)');
        sg.addColorStop(1, `rgba(246,196,120,${Math.min(0.3, sandAlpha)})`);
        X.fillStyle = sg;
        X.fillRect(-380, GY - 110, W + 760, 132);
      } else if (rc.weatherBiome === 'persepolis_dust' || rc.weatherBiome === 'pasargadae_mist') {
        const hazeAlpha = (0.06 + rc.weatherGust * 0.08) * veilScale;
        const hg = X.createLinearGradient(0, GY - 120, 0, GY + 18);
        hg.addColorStop(0, 'rgba(255,222,155,0)');
        hg.addColorStop(1, `rgba(255,222,155,${Math.min(0.2, hazeAlpha)})`);
        X.fillStyle = hg;
        X.fillRect(-380, GY - 120, W + 760, 138);
      } else if (rc.weatherBiome === 'hyrcanian_forest') {
        const fogAlpha = (0.07 + rc.weatherGust * 0.1) * veilScale;
        const fg = X.createLinearGradient(0, GY - 120, 0, GY + 22);
        fg.addColorStop(0, 'rgba(185,235,195,0)');
        fg.addColorStop(1, `rgba(185,235,195,${Math.min(0.24, fogAlpha)})`);
        X.fillStyle = fg;
        X.fillRect(-380, GY - 120, W + 760, 142);
      } else if (rc.weatherBiome === 'volcanic_ash') {
        const ashAlpha = (0.07 + rc.weatherGust * 0.1) * veilScale;
        const vg = X.createLinearGradient(0, GY - 105, 0, GY + 20);
        vg.addColorStop(0, 'rgba(255,130,65,0)');
        vg.addColorStop(1, `rgba(255,130,65,${Math.min(0.24, ashAlpha)})`);
        X.fillStyle = vg;
        X.fillRect(-380, GY - 105, W + 760, 125);
      } else if (rc.weatherBiome === 'eclipse_spores') {
        const spAlpha = (0.07 + rc.weatherGust * 0.11) * veilScale;
        const eg = X.createLinearGradient(0, GY - 115, 0, GY + 22);
        eg.addColorStop(0, 'rgba(175,95,255,0)');
        eg.addColorStop(1, `rgba(175,95,255,${Math.min(0.26, spAlpha)})`);
        X.fillStyle = eg;
        X.fillRect(-380, GY - 115, W + 760, 137);
      }
    }

    for (let i = 0; i < activeCount; i++) {
      const p = list[i];
      if (p.layer !== layer) continue;

      const sx = p.x - rc.cam * p.depth;
      if (sx < -360 || sx > W + 360) continue;

      let alpha = p.alpha;
      if (p.kind === 'rain') {
        // Rain appears progressively as storm gathers & surges
        const rainVis = Math.max(0, Math.min(1, (intensity - 0.42) * 1.9));
        if (rainVis <= 0.02) continue;
        alpha *= rainVis;
      }
      let size = p.size;

      // Persepolis & Pasargadae dust motes brighten visibly as they float inside sun shafts
      let inShaftBoost = 0;
      if (checkSunShaft && p.y > 260 && p.y < GY + 10) {
        const yFrac = Math.max(0, Math.min(1, (p.y - 275) / (GY - 275)));
        for (let b = 0; b < 5; b++) {
          const sway = Math.sin(tick * 0.008 + b) * 18;
          const topX = sunX - 24 + b * 10;
          const botX = sunX - 352 + b * 195 + sway;
          const beamX = topX + (botX - topX) * yFrac;
          const halfW = 14 + yFrac * 36;
          if (Math.abs(sx - beamX) < halfW) {
            inShaftBoost = 1 - Math.abs(sx - beamX) / halfW;
            break;
          }
        }
      }

      if (p.additive) {
        const twinkle = 0.72 + 0.28 * Math.sin(tick * 0.075 + p.phase);
        alpha = Math.min(0.95, alpha * twinkle + inShaftBoost * 0.38);
        size += inShaftBoost * 0.7;
        X.globalCompositeOperation = 'lighter';
      } else {
        X.globalCompositeOperation = 'source-over';
      }

      X.globalAlpha = alpha;

      switch (p.kind) {
        case 'snow': {
          X.fillStyle = p.color;
          X.beginPath();
          X.arc(sx, p.y, size, 0, Math.PI * 2);
          X.fill();
          if (layer === 'fg' && size >= 2.6) {
            X.globalAlpha = alpha * 0.28;
            X.beginPath();
            X.arc(sx, p.y, size * 2.1, 0, Math.PI * 2);
            X.fill();
          }
          break;
        }

        case 'rain': {
          const driftX = rc.weatherWind * 2.2;
          X.strokeStyle = p.color;
          X.lineWidth = layer === 'fg' ? 1.35 : 0.95;
          X.lineCap = 'round';
          X.beginPath();
          X.moveTo(sx, p.y);
          X.lineTo(sx - driftX, p.y - size * (0.95 + intensity * 0.45));
          X.stroke();
          if (p.y >= GY - 14 && p.y <= GY + 14) {
            X.globalAlpha = alpha * 0.55;
            X.beginPath();
            X.ellipse(sx, GY + 2, 3.2, 1.1, 0, 0, Math.PI * 2);
            X.stroke();
          }
          break;
        }

        case 'crystal': {
          X.save();
          X.translate(sx, p.y);
          X.rotate(p.angle);
          X.strokeStyle = p.color;
          X.lineWidth = 1.25;
          X.lineCap = 'round';
          for (let a = 0; a < 3; a++) {
            const ang = (a * Math.PI) / 3;
            const cx = Math.cos(ang) * size;
            const cy = Math.sin(ang) * size;
            X.beginPath();
            X.moveTo(-cx, -cy);
            X.lineTo(cx, cy);
            X.stroke();
          }
          X.fillStyle = '#ffffff';
          X.beginPath();
          X.arc(0, 0, size * 0.28, 0, Math.PI * 2);
          X.fill();
          X.restore();
          break;
        }

        case 'leaf': {
          const flutter = 0.48 + 0.52 * Math.cos(tick * 0.09 + p.phase);
          X.save();
          X.translate(sx, p.y);
          X.rotate(p.angle);
          X.scale(1, flutter);
          X.fillStyle = p.color;
          X.beginPath();
          X.ellipse(0, 0, size * 1.45, size * 0.65, 0, 0, Math.PI * 2);
          X.fill();
          X.strokeStyle = 'rgba(40,24,10,0.35)';
          X.lineWidth = 0.8;
          X.beginPath();
          X.moveTo(-size * 1.1, 0);
          X.lineTo(size * 1.1, 0);
          X.stroke();
          X.restore();
          break;
        }

        case 'ash': {
          X.save();
          X.translate(sx, p.y);
          X.rotate(p.angle);
          X.fillStyle = p.color;
          X.beginPath();
          X.moveTo(0, -size);
          X.lineTo(size * 0.85, 0);
          X.lineTo(0, size * 0.9);
          X.lineTo(-size * 0.7, 0.2);
          X.closePath();
          X.fill();
          X.restore();
          break;
        }

        case 'sand': {
          X.strokeStyle = p.color;
          X.lineWidth = size;
          X.lineCap = 'round';
          const stretch = Math.max(1.5, Math.abs(rc.weatherWind) * 1.8);
          X.beginPath();
          X.moveTo(sx, p.y);
          X.lineTo(sx + stretch * windSign, p.y + 0.3);
          X.stroke();
          break;
        }

        case 'streak': {
          X.strokeStyle = p.color;
          X.lineWidth = layer === 'fg' ? 1.5 : 1.1;
          X.lineCap = 'round';
          const len = size * (0.75 + rc.weatherGust * 0.65);
          const slope = rc.weatherBiome === 'mountain_snow' ? 0.26 : 0.06;
          X.beginPath();
          X.moveTo(sx, p.y);
          X.lineTo(sx + len * windSign, p.y - len * slope);
          X.stroke();
          break;
        }

        case 'feather': {
          const flutter = 0.52 + 0.48 * Math.sin(tick * 0.08 + p.phase);
          X.save();
          X.translate(sx, p.y);
          X.rotate(p.angle);
          X.scale(1, flutter);
          X.fillStyle = p.color;
          X.beginPath();
          X.moveTo(-size * 2.2, 0);
          X.quadraticCurveTo(0, -size * 0.9, size * 2.2, 0);
          X.quadraticCurveTo(0, size * 0.7, -size * 2.2, 0);
          X.fill();
          X.strokeStyle = 'rgba(255,244,185,0.65)';
          X.lineWidth = 0.9;
          X.beginPath();
          X.moveTo(-size * 2.0, 0);
          X.lineTo(size * 2.0, 0);
          X.stroke();
          X.restore();
          break;
        }

        case 'mote':
        case 'pollen':
        case 'ember':
        case 'spore':
        default: {
          X.fillStyle = p.color;
          X.beginPath();
          X.arc(sx, p.y, size, 0, Math.PI * 2);
          X.fill();
          if (size >= 1.7 || inShaftBoost > 0.25) {
            X.globalAlpha = alpha * (0.24 + inShaftBoost * 0.22);
            X.beginPath();
            X.arc(sx, p.y, size * 2.35, 0, Math.PI * 2);
            X.fill();
          }
          break;
        }
      }
    }

    X.restore();
  }

  private drawHeartIcon(
    cx: number,
    cy: number,
    size: number,
    filled: boolean,
    lowHpPulse = false,
    tick = 0
  ): void {
    const X = this.X;
    const pulse = filled && lowHpPulse ? 1 + 0.1 * Math.sin(tick * 0.24) : 1;
    const s = size * pulse;
    X.save();
    X.translate(cx, cy);

    X.beginPath();
    X.moveTo(0, s * 0.88);
    X.bezierCurveTo(-s * 1.18, s * 0.18, -s * 1.15, -s * 0.88, -s * 0.48, -s * 0.88);
    X.bezierCurveTo(-s * 0.14, -s * 0.88, 0, -s * 0.56, 0, -s * 0.42);
    X.bezierCurveTo(0, -s * 0.56, s * 0.14, -s * 0.88, s * 0.48, -s * 0.88);
    X.bezierCurveTo(s * 1.15, -s * 0.88, s * 1.18, s * 0.18, 0, s * 0.88);
    X.closePath();

    if (filled) {
      const grad = X.createLinearGradient(0, -s * 0.9, 0, s * 0.9);
      grad.addColorStop(0, lowHpPulse ? '#ff8b94' : '#ff687c');
      grad.addColorStop(0.55, '#d61c39');
      grad.addColorStop(1, '#7c0c1f');
      X.fillStyle = grad;
      X.fill();

      X.strokeStyle = lowHpPulse ? '#ffe594' : '#f4cf6a';
      X.lineWidth = 1.45;
      X.stroke();

      // Gloss highlight on left lobe
      X.fillStyle = 'rgba(255, 236, 240, 0.58)';
      X.beginPath();
      X.ellipse(-s * 0.38, -s * 0.4, s * 0.18, s * 0.11, -0.5, 0, Math.PI * 2);
      X.fill();
    } else {
      X.fillStyle = 'rgba(18, 12, 30, 0.62)';
      X.fill();
      X.strokeStyle = 'rgba(217, 164, 65, 0.38)';
      X.lineWidth = 1.25;
      X.stroke();
    }
    X.restore();
  }

  private drawCanvasHUD(rc: RenderContextState): void {
    const X = this.X;
    const vw = this.viewW;
    const vh = this.viewH;
    const compact = Boolean(rc.isCompactHud);
    const hudScale = compact ? 0.78 : 1;
    const hpOpacity = Math.max(0.25, Math.min(1, rc.Q.hudHealthOpacity ?? 1));
    const hpPos = rc.Q.hudHealthPos ?? 'top-left';
    const bowOpacity = Math.max(0.25, Math.min(1, rc.Q.hudBowOpacity ?? 1));
    const bowPos = rc.Q.hudBowPos ?? 'top-left';

    // Unified Carved Frame for Health (Hearts) + Farr-e Izadi + Farr-e Simurgh (+ Dash & XP)
    const frameW = 176;
    const frameH = 180;
    const scaledFrameW = Math.round(frameW * hudScale);
    const scaledFrameH = Math.round(frameH * hudScale);
    const edgePad = compact ? 10 : 14;
    const topInset = Math.max(0, Math.round(rc.hudTopInset ?? 0));
    const topEdge = edgePad + topInset;

    const hx = hpPos === 'top-right' || hpPos === 'bottom-right' ? vw - edgePad - scaledFrameW : edgePad;
    const hy = hpPos === 'bottom-left' || hpPos === 'bottom-right' ? vh - edgePad - scaledFrameH : topEdge;

    X.save();
    X.globalAlpha = hpOpacity;
    X.translate(hx, hy);
    X.scale(hudScale, hudScale);

    // Unified obsidian & gold frame backdrop
    const frameGrad = X.createLinearGradient(0, 0, 0, frameH);
    frameGrad.addColorStop(0, 'rgba(18, 11, 34, 0.86)');
    frameGrad.addColorStop(1, 'rgba(10, 6, 22, 0.88)');
    X.fillStyle = frameGrad;
    X.fillRect(0, 0, frameW, frameH);

    // Outer & inner carved Achaemenid gold borders
    X.strokeStyle = 'rgba(217, 164, 65, 0.86)';
    X.lineWidth = 1.7;
    X.strokeRect(0, 0, frameW, frameH);
    X.strokeStyle = 'rgba(255, 226, 122, 0.22)';
    X.lineWidth = 1;
    X.strokeRect(3, 3, frameW - 6, frameH - 6);

    // Corner gold accents
    X.strokeStyle = '#ffe27a';
    X.lineWidth = 1.8;
    const arm = 8;
    X.beginPath();
    X.moveTo(0, arm);
    X.lineTo(0, 0);
    X.lineTo(arm, 0);
    X.moveTo(frameW - arm, 0);
    X.lineTo(frameW, 0);
    X.lineTo(frameW, arm);
    X.moveTo(0, frameH - arm);
    X.lineTo(0, frameH);
    X.lineTo(arm, frameH);
    X.moveTo(frameW - arm, frameH);
    X.lineTo(frameW, frameH);
    X.lineTo(frameW, frameH - arm);
    X.stroke();

    const innerX = 12;
    const barW = 152;

    // 1a. Health Hearts
    const maxHp = Math.max(5, rc.maxHp ?? 5);
    const heartStep = maxHp > 7 ? Math.floor(134 / (maxHp - 1)) : maxHp > 6 ? 21 : 26;
    const heartSize = maxHp > 6 ? 7.4 : 8.8;
    const lowHp = rc.P.hp <= 2;
    const heartsTotalW = (maxHp - 1) * heartStep;
    const heartStartX = frameW * 0.5 - heartsTotalW * 0.5;
    for (let i = 0; i < maxHp; i++) {
      this.drawHeartIcon(heartStartX + i * heartStep, 19, heartSize, i < rc.P.hp, lowHp, rc.tick);
    }

    // Subtle divider below Hearts
    X.strokeStyle = 'rgba(217, 164, 65, 0.26)';
    X.lineWidth = 1;
    X.beginPath();
    X.moveTo(innerX, 33);
    X.lineTo(innerX + barW, 33);
    X.stroke();

    const isEn = this.activeLang === 'en';
    const numLocale = isEn ? 'en-US' : 'fa-IR';

    // 1b. Farr-e Izadi Bar
    this.txt(isEn ? 'Divine Farr (R)' : 'فرّ ایزدی (R)', innerX, 47, 12, '#fff3c4', 'left');
    X.fillStyle = 'rgba(0,0,0,0.52)';
    X.fillRect(innerX, 53, barW, 9);
    X.fillStyle = '#4f8bff';
    X.fillRect(innerX, 53, (barW * Math.max(0, Math.min(100, rc.farr))) / 100, 9);
    X.strokeStyle = 'rgba(242, 193, 78, 0.9)';
    X.lineWidth = 1.4;
    X.strokeRect(innerX, 53, barW, 9);

    // 1c. Farr-e Simurgh Bar
    const surgeLabel =
      rc.P.sg > 0
        ? isEn
          ? 'Simurgh Surge Active'
          : 'فرّ سیمرغ فعال'
        : isEn
          ? `Simurgh Surge (Q/C)${rc.P.en >= 100 ? ' · Ready!' : ''}`
          : `فرّ سیمرغ (Q/C)${rc.P.en >= 100 ? ' · آماده!' : ''}`;
    this.txt(surgeLabel, innerX, 77, 12, rc.P.en >= 100 || rc.P.sg > 0 ? '#ffe57f' : '#fff3c4', 'left');
    X.fillStyle = 'rgba(0,0,0,0.52)';
    X.fillRect(innerX, 83, barW, 9);
    X.fillStyle = rc.P.sg > 0 ? '#ffd23a' : rc.P.en >= 100 ? '#ffe57f' : '#b86bff';
    const surgeFill =
      rc.P.sg > 0
        ? barW * Math.min(1, rc.P.sg / 350)
        : (barW * Math.max(0, Math.min(100, rc.P.en))) / 100;
    X.fillRect(innerX, 83, surgeFill, 9);
    X.strokeStyle = 'rgba(242, 193, 78, 0.9)';
    X.lineWidth = 1.4;
    X.strokeRect(innerX, 83, barW, 9);

    // Subtle divider above Dash & XP
    X.strokeStyle = 'rgba(217, 164, 65, 0.22)';
    X.lineWidth = 1;
    X.beginPath();
    X.moveTo(innerX, 102);
    X.lineTo(innerX + barW, 102);
    X.stroke();

    // 1d. Dash Readiness
    const dashUnlocked = Boolean(rc.P.ab.dash);
    const dashReadyRatio = dashUnlocked
      ? typeof rc.dashCooldownRatio === 'number'
        ? Math.max(0, Math.min(1, 1 - rc.dashCooldownRatio))
        : Math.max(0, Math.min(1, 1 - (rc.P.dcd || 0) / 32))
      : 0;
    const dashText = !dashUnlocked
      ? isEn
        ? 'Dash (Shift/L) Locked'
        : 'دَش (Shift/L) قفل'
      : dashReadyRatio >= 0.99
        ? isEn
          ? `Dash Ready${rc.P.ad > 0 ? ' · Air' : ''}`
          : `دَش آماده${rc.P.ad > 0 ? ' · پروازی' : ''}`
        : isEn
          ? 'Dash Charging...'
          : 'دَش شارژ...';
    this.txt(dashText, innerX, 117, 11, dashReadyRatio >= 0.99 ? '#9ceeff' : '#b8c4d8', 'left');
    X.fillStyle = 'rgba(0,0,0,0.52)';
    X.fillRect(innerX, 122, barW, 6.5);
    X.fillStyle = !dashUnlocked ? '#4b455e' : dashReadyRatio >= 0.99 ? '#7fe8ff' : '#4c86b5';
    X.fillRect(innerX, 122, barW * dashReadyRatio, 6.5);
    X.strokeStyle = 'rgba(127,232,255,0.7)';
    X.lineWidth = 1.2;
    X.strokeRect(innerX, 122, barW, 6.5);

    // 1e. Hero Level & XP
    const heroLv = Math.max(1, rc.heroLevel ?? 1);
    const xp = Math.max(0, rc.xp ?? 0);
    const xpNext = rc.xpToNext ?? 0;
    const xpRatio = heroLv >= MAX_HERO_LEVEL || xpNext <= 0 ? 1 : Math.max(0, Math.min(1, xp / xpNext));
    const xpLabel =
      heroLv >= MAX_HERO_LEVEL
        ? isEn
          ? `Lv ${heroLv} (Max)`
          : `سطح ${heroLv} (اوج)`
        : isEn
          ? `Lv ${heroLv} · XP ${xp}/${xpNext}`
          : `سطح ${heroLv} · تجربه ${xp}/${xpNext}`;
    this.txt(xpLabel, innerX, 145, 11, '#bdf6ea', 'left');
    X.fillStyle = 'rgba(0,0,0,0.52)';
    X.fillRect(innerX, 150, barW, 6.5);
    X.fillStyle = heroLv >= MAX_HERO_LEVEL ? '#ffe27a' : '#4be0c8';
    X.fillRect(innerX, 150, barW * xpRatio, 6.5);
    X.strokeStyle = 'rgba(242,193,78,0.75)';
    X.lineWidth = 1.2;
    X.strokeRect(innerX, 150, barW, 6.5);

    X.restore();

    // 2. Top Enemies / Mode Stats & Abilities Strip (flips to top-left automatically if Health occupies top-right)
    const infoOnLeft = hpPos === 'top-right';
    const infoScale = compact ? 0.84 : 1;
    const infoEdgeX = infoOnLeft ? edgePad : vw - edgePad;
    const infoEdgeY = topEdge - 4;
    const infoAlign: CanvasTextAlign = infoOnLeft ? 'left' : 'right';

    X.save();
    X.translate(infoEdgeX, infoEdgeY);
    X.scale(infoScale, infoScale);

    if (rc.gameMode === 'arena' && rc.arena) {
      this.txt(
        isEn
          ? `Wave ${rc.arena.wave} · Foes: ${rc.alive}`
          : `موج ${rc.arena.wave} · دشمنان: ${rc.alive}`,
        0,
        22,
        19,
        '#fff3c4',
        infoAlign
      );
      this.txt(
        isEn
          ? `Score: ${rc.arena.score.toLocaleString(numLocale)}`
          : `امتیاز: ${rc.arena.score.toLocaleString(numLocale)}`,
        0,
        82,
        15,
        '#ffd57e',
        infoAlign
      );
      this.txt(`${rc.arena.biomeName}`, 0, 102, 12, '#9ceeff', infoAlign);
    } else if (rc.gameMode === 'timeattack' && rc.timeAttack) {
      const ta = rc.timeAttack;
      const mustTotal = rc.E.filter((e) => e.must && !e.dead).length;
      this.txt(
        mustTotal > 0
          ? isEn
            ? `Required Guardians: ${mustTotal}`
            : `نگهبانان الزامی: ${mustTotal}`
          : isEn
            ? 'Exit Gate Open!'
            : 'دروازه پایان باز است!',
        0,
        22,
        17,
        mustTotal > 0 ? '#ffd57e' : '#7fe8a8',
        infoAlign
      );
      this.txt(isEn ? `Shadows: ${rc.alive}` : `سایه‌ها: ${rc.alive}`, 0, 82, 14, '#e7d7b4', infoAlign);
    } else {
      this.txt(isEn ? `Shadows: ${rc.alive}` : `سایه‌ها: ${rc.alive}`, 0, 22, 19, '#fff3c4', infoAlign);
      this.txt(
        isEn
          ? `Score: ${(rc.score ?? 0).toLocaleString(numLocale)}`
          : `امتیاز: ${(rc.score ?? 0).toLocaleString(numLocale)}`,
        0,
        78,
        14,
        '#ffd57e',
        infoAlign
      );
    }

    (['dash', 'wj', 'dj', 'bow', 'gz'] as const).forEach((k, i) => {
      const boxX = infoOnLeft ? i * 35 : -32 - i * 35;
      X.fillStyle = rc.P.ab[k] ? '#f2c14e' : 'rgba(14,9,28,0.65)';
      X.fillRect(boxX, 34, 30, 21);
      X.strokeStyle = rc.P.ab[k] ? '#ffe27a' : 'rgba(217,164,65,0.28)';
      X.lineWidth = 1;
      X.strokeRect(boxX, 34, 30, 21);
      this.txt(ABILITY_CODES[k], boxX + 15, 49, 12, rc.P.ab[k] ? '#2a1a40' : '#8a7a9a');
    });
    X.restore();

    if (rc.gameMode === 'arena' && rc.arena && rc.arena.waveState === 'intermission' && rc.phase === 'play') {
      const bw = Math.min(380, Math.max(230, vw - 290));
      const arenaBannerY = 16 + topInset;
      X.save();
      X.fillStyle = 'rgba(18,12,34,0.82)';
      X.fillRect(vw / 2 - bw / 2, arenaBannerY, bw, 44);
      X.strokeStyle = '#f6c453';
      X.lineWidth = 1.6;
      X.strokeRect(vw / 2 - bw / 2, arenaBannerY, bw, 44);
      this.txt(
        isEn
          ? `Wave ${rc.arena.wave + 1} starting in ${Math.max(1, rc.arena.waveCooldownSec)}s...`
          : `آماده موج ${rc.arena.wave + 1} در ${Math.max(1, rc.arena.waveCooldownSec)} ثانیه...`,
        vw / 2,
        arenaBannerY + 28,
        compact ? 13 : 15,
        '#ffe27a'
      );
      X.restore();
    } else if (rc.gameMode === 'timeattack' && rc.timeAttack && rc.phase === 'play') {
      const ta = rc.timeAttack;
      const ms = Math.max(0, ta.elapsedMs);
      const mins = Math.floor(ms / 60000);
      const secs = Math.floor((ms % 60000) / 1000);
      const cs = Math.floor((ms % 1000) / 10);
      const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
      const bestStr =
        ta.bestMs !== null
          ? `${String(Math.floor(ta.bestMs / 60000)).padStart(2, '0')}:${String(Math.floor((ta.bestMs % 60000) / 1000)).padStart(2, '0')}.${String(Math.floor((ta.bestMs % 1000) / 10)).padStart(2, '0')}`
          : isEn
            ? 'Unset'
            : 'ثبت‌نشده';
      const tw = Math.min(280, Math.max(200, vw - 310));
      const taY = 12 + topInset;
      X.save();
      X.fillStyle = 'rgba(12,18,36,0.82)';
      X.fillRect(vw / 2 - tw / 2, taY, tw, 54);
      X.strokeStyle = '#7fe8ff';
      X.lineWidth = 1.8;
      X.strokeRect(vw / 2 - tw / 2, taY, tw, 54);
      this.txt(
        isEn ? `Time Attack · ${ta.levelName}` : `سرعت‌دو · ${ta.levelName}`,
        vw / 2,
        taY + 14,
        compact ? 11 : 12,
        '#9ceeff'
      );
      this.txt(timeStr, vw / 2, taY + 34, compact ? 18 : 22, '#ffffff');
      this.txt(
        isEn ? `Best: ${bestStr}   |   Falls: ${ta.deaths}` : `بهترین: ${bestStr}   |   خطا: ${ta.deaths}`,
        vw / 2,
        taY + 48,
        compact ? 10 : 11,
        '#f6d98a'
      );
      X.restore();
    }

    // 3. Standalone Bow & Arrow HUD Card (independent corner & opacity)
    const bowScale = compact ? 0.82 : 1;
    const bowCardW = 142;
    const bowCardH = 34;
    const scaledBowW = Math.round(bowCardW * bowScale);
    const scaledBowH = Math.round(bowCardH * bowScale);
    const topStripBottom = Math.round((rc.gameMode === 'arena' ? 118 : 96) * infoScale) + topEdge;
    const bx = bowPos === 'top-right' || bowPos === 'bottom-right' ? vw - edgePad - scaledBowW : edgePad;
    let by = topEdge;
    if (bowPos === 'top-left') {
      by = hpPos === 'top-left' ? hy + scaledFrameH + 8 : infoOnLeft ? topStripBottom : topEdge;
    } else if (bowPos === 'top-right') {
      by = hpPos === 'top-right' ? hy + scaledFrameH + 8 : !infoOnLeft ? topStripBottom : topEdge;
    } else if (bowPos === 'bottom-left') {
      by = hpPos === 'bottom-left' ? hy - scaledBowH - 8 : vh - edgePad - scaledBowH;
    } else {
      by = hpPos === 'bottom-right' ? hy - scaledBowH - 8 : vh - edgePad - scaledBowH;
    }

    const bowReady = Boolean(rc.P.ab.bow);
    const bowActive = Boolean(rc.bowAiming);
    X.save();
    X.globalAlpha = bowOpacity;
    X.translate(bx, by);
    X.scale(bowScale, bowScale);
    X.fillStyle = bowActive ? 'rgba(20, 36, 56, 0.85)' : 'rgba(14, 10, 28, 0.78)';
    X.fillRect(0, 0, bowCardW, bowCardH);
    X.strokeStyle = bowActive
      ? '#7fe8ff'
      : bowReady
        ? 'rgba(242, 193, 78, 0.85)'
        : 'rgba(160, 140, 180, 0.38)';
    X.lineWidth = bowActive ? 2 : 1.5;
    X.strokeRect(0, 0, bowCardW, bowCardH);

    // Mini bow & arrow emblem inside card
    const iconCx = 20;
    const iconCy = bowCardH * 0.5;
    X.strokeStyle = bowReady ? '#f2c14e' : '#8a7a9a';
    X.lineWidth = 2;
    X.beginPath();
    X.arc(iconCx - 3, iconCy, 10, -1.05, 1.05);
    X.stroke();
    X.strokeStyle = bowReady ? '#bfe8ff' : '#6c627a';
    X.lineWidth = 1.4;
    X.beginPath();
    X.moveTo(iconCx - 2, iconCy);
    X.lineTo(iconCx + 12, iconCy);
    X.stroke();

    const maxArrows = rc.maxArrows ?? 5;
    const bowLabel = !bowReady
      ? isEn
        ? 'Bow Locked'
        : 'کمان قفل'
      : bowActive
        ? isEn
          ? `Aiming... (${rc.P.ar}/${maxArrows})`
          : `نشانه... (${rc.P.ar}/${maxArrows})`
        : isEn
          ? `Arrows: ${rc.P.ar}/${maxArrows} (I)`
          : `تیر: ${rc.P.ar}/${maxArrows} (I)`;
    this.txt(
      bowLabel,
      bowCardW - 10,
      22,
      13,
      bowActive ? '#9ceeff' : bowReady ? '#fff3c4' : '#9c8ca8',
      'right'
    );
    X.restore();

    // Boss HP bar with signature palette & phase indicator
    const B = rc.E.find((e) => e.big && e.act && !e.dead);
    if (B && B.mhp) {
      const bRatio = Math.max(0, B.hp / B.mhp);
      const bCol =
        B.bt === 1
          ? '#e24638'
          : B.bt === 2
            ? '#b86bff'
            : B.bt === 3
              ? '#e89838'
              : B.bt === 4
                ? '#e6b84c'
                : B.bt === 5
                  ? '#7fe8ff'
                  : B.bt === 6
                    ? '#d9a441'
                    : '#9be8ff';
      const isCounterOpen = B.st === 4 || (B.critWindow ?? 0) > 0;
      const bSubtitle = isEn
        ? isCounterOpen
          ? '⚡ Boss Staggered! Chain attacks [J / Left-Click] for a Critical Counter!'
          : B.finalSeal === 1
            ? B.bt === 2
              ? '✦ Final Seal Active! Reflect Void Orbs with [K / Right-Click] to break the seal!'
              : '✦ Final Seal Active! Parry the heavy blow with [K / Right-Click] for the final strike!'
            : B.bt === 0
              ? 'Frost & Stone Colossus • Parry glinting attacks with [K / Right-Click] for a Critical'
              : B.bt === 1
                ? 'Serpent Tyrant • Parry leaping strikes with [K / Right-Click] to counter'
                : B.bt === 3
                  ? 'Hyrcanian Colossus • Time your Parry [K / Right-Click] as the mace lands'
                  : B.bt === 4
                    ? 'Desert Scorpion King • Parry sand rushes with [K / Right-Click] to shatter guard'
                    : B.bt === 5
                      ? 'Alborz Glacier Giant • Parry frosted axe swings with [K / Right-Click] for a Critical'
                      : B.bt === 6
                        ? 'Dark Immortal Marshal • Parry spear thrusts with [K / Right-Click] to counter'
                        : 'Sovereign of Void • Reflect purple orbs back with [K / Right-Click]'
        : isCounterOpen
          ? '⚡ باس گیج شد! اکنون با ضربهٔ پیاپی [J / کلیک چپ] ضربهٔ بحرانی ضدحمله وارد کن!'
          : B.finalSeal === 1
            ? B.bt === 2
              ? '✦ سپر پایانی فعال است! گوی یا موج را با [K / راست‌کلیک] دفع کن تا راه ضربهٔ نهایی باز شود!'
              : '✦ سپر پایانی فعال است! حملهٔ سنگین باس را با [K / راست‌کلیک] دفع (Parry) کن تا ضربهٔ نهایی گشوده شود!'
            : B.bt === 0
              ? 'غول یخ و سنگ • هنگام برق زدن حمله با [K / راست‌کلیک] دفع کن تا ضربه بحرانی آزاد شود'
              : B.bt === 1
                ? 'اژدهاپادشاه • ضربه‌های جهشی را با [K / راست‌کلیک] دفع کن و ضدحملهٔ بحرانی بزن'
                : B.bt === 3
                  ? 'دیو گرزافکن بیشه • در لحظهٔ فرود گرز با [K / راست‌کلیک] دفع کن و ضدحمله بزن'
                  : B.bt === 4
                    ? 'عقرب‌شاهِ سراب • یورش شن را با [K / راست‌کلیک] دفع کن تا گاردش بشکند'
                    : B.bt === 5
                      ? 'بهمن‌دیوِ البرز • حملهٔ تبر یخین را به موقع با [K / راست‌کلیک] دفع کن تا ضربهٔ بحرانی بزنی'
                      : B.bt === 6
                        ? 'سپهبد تاریک • ضربات نیزه و سپر را با [K / راست‌کلیک] دفع کن و ضدحملهٔ بحرانی بزن'
                        : 'فرمانروای ظلمت • گوی‌های بنفش را با دفاع [K / کلیک راست] بازتاب بده';
      const bossBarW = compact ? Math.min(340, Math.max(200, vw * 0.44)) : Math.min(440, vw - 120);
      const bossBarY = vh - (compact ? 36 : 46);
      X.fillStyle = 'rgba(0,0,0,0.68)';
      X.fillRect(vw / 2 - bossBarW / 2, bossBarY, bossBarW, compact ? 13 : 16);
      X.fillStyle = isCounterOpen || B.finalSeal === 1 ? '#ffe27a' : bCol;
      X.fillRect(vw / 2 - bossBarW / 2, bossBarY, bossBarW * bRatio, compact ? 13 : 16);
      X.strokeStyle = '#f2c14e';
      X.lineWidth = 2;
      X.strokeRect(vw / 2 - bossBarW / 2, bossBarY, bossBarW, compact ? 13 : 16);
      const bossName = getLocalizedBossDialogue(B.bt || 0, this.activeLang).name;
      const phaseTag = isEn
        ? bRatio < 0.5
          ? 'Phase II · Peak Fury'
          : 'Phase I'
        : bRatio < 0.5
          ? 'فاز ۲ · خشم اوج'
          : 'فاز ۱';
      const stateSuffix = isCounterOpen
        ? isEn
          ? ' · Critical Window!'
          : ' · فرصت ضربهٔ بحرانی!'
        : B.finalSeal === 1
          ? isEn
            ? ' · Final Seal'
            : ' · سپر پایانی'
          : '';
      this.txt(`${bossName} — ${phaseTag}${stateSuffix}`, vw / 2, bossBarY - 9, compact ? 14 : 18, '#fff3c4');
      if (!compact) {
        this.txt(bSubtitle, vw / 2, vh - 15, 12, isCounterOpen || B.finalSeal === 1 ? '#ffe27a' : '#e2cfab');
      }
    }

    if (rc.bnT > 0) {
      X.save();
      X.globalAlpha = Math.min(1, rc.bnT / 30);
      if (!this.isCoarseViewport) {
        X.shadowColor = '#000';
        X.shadowBlur = 14;
      }
      this.txt(rc.bnS, vw / 2, vh * 0.46, compact ? 21 : 26, '#ffe27a');
      X.restore();
    }

    if (rc.ban > 0 && rc.phase === 'play') {
      const l = LEVELS[rc.lv];
      const lvName = getLocalizedLevelName(rc.lv, l.name, this.activeLang);
      const lvSub = getLocalizedLevelSub(rc.lv, l.sub, this.activeLang);
      X.save();
      X.globalAlpha = Math.min(1, rc.ban / 40);
      if (!this.isCoarseViewport) {
        X.shadowColor = '#000';
        X.shadowBlur = 12;
      }
      this.txt(
        rc.gameMode === 'arena' && rc.arena
          ? isEn
            ? `Battle Arena · Wave ${rc.arena.wave}`
            : `عرصه مبارزه · موج ${rc.arena.wave}`
          : rc.gameMode === 'timeattack'
            ? isEn
              ? `Time Attack · ${lvName}`
              : `سرعت‌دو · ${lvName}`
            : lvName,
        vw / 2,
        vh * 0.31,
        compact ? 32 : 42,
        rc.gameMode === 'timeattack' ? '#9ceeff' : '#f6d98a'
      );
      this.txt(rc.gameMode === 'arena' ? lvName : lvSub, vw / 2, vh * 0.38, compact ? 16 : 20, '#fff3c4');
      X.restore();
    } else if (
      rc.phase === 'play' &&
      rc.gameMode === 'campaign' &&
      rc.trialEvent &&
      rc.trialEvent.phase !== 'idle' &&
      !rc.bossVictory?.active
    ) {
      const ev = rc.trialEvent;
      const isWarn = ev.phase === 'warn';
      const accent =
        ev.kind === 'pasargadae_farr'
          ? '#ffe484'
          : ev.kind === 'alborz_blizzard'
            ? '#a9e9ff'
            : ev.kind === 'hyrcanian_mist_vines'
              ? '#9effb0'
              : ev.kind === 'ecbatana_eclipse'
                ? '#e0a4ff'
                : '#ffbe6b';
      const evW = Math.min(520, Math.max(260, vw - (compact ? 310 : 380)));
      const evY = 14 + topInset;
      X.save();
      X.fillStyle = isWarn ? 'rgba(42,14,22,0.82)' : 'rgba(18,12,34,0.72)';
      X.fillRect(vw / 2 - evW / 2, evY, evW, 42);
      X.strokeStyle = isWarn ? '#ff8b5a' : accent;
      X.lineWidth = 1.6;
      X.strokeRect(vw / 2 - evW / 2, evY, evW, 42);
      this.txt(
        isWarn ? (isEn ? `⚠ Warning: ${ev.title}` : `⚠ هشدار: ${ev.title}`) : `✦ ${ev.title}`,
        vw / 2,
        evY + 16,
        compact ? 11.5 : 13,
        isWarn ? '#ffd28c' : accent
      );
      this.txt(ev.hint, vw / 2, evY + 33, compact ? 10 : 11, '#f5ebd6');
      X.restore();
    }

    if (rc.phase === 'play' && (rc.secretProximity ?? 0) > 0.08) {
      const prox = rc.secretProximity ?? 0;
      const pulse = 0.55 + 0.45 * Math.sin(rc.tick * 0.14);
      X.save();
      const edgeGrad = X.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.28, vw / 2, vh / 2, Math.max(vw, vh) * 0.65);
      edgeGrad.addColorStop(0, 'rgba(232,195,120,0)');
      edgeGrad.addColorStop(1, `rgba(225,180,95,${(prox * 0.28 * pulse).toFixed(3)})`);
      X.fillStyle = edgeGrad;
      X.fillRect(0, 0, vw, vh);
      // Ambient drifting dust motes across the camera lens when approaching secret floor
      const lensMotes = Math.min(18, Math.round(prox * 18));
      for (let m = 0; m < lensMotes; m++) {
        const mx = ((m * 173 + rc.tick * (0.7 + (m % 3) * 0.25)) % (vw + 40)) - 20;
        const my = ((m * 97 + Math.sin(rc.tick * 0.03 + m) * 28 + rc.tick * 0.25) % vh);
        X.fillStyle = m % 3 === 0 ? `rgba(255,232,155,${(0.24 * prox).toFixed(2)})` : `rgba(224,195,136,${(0.22 * prox).toFixed(2)})`;
        X.beginPath();
        X.arc(mx, my, 1.5 + (m % 3) * 0.7, 0, Math.PI * 2);
        X.fill();
      }
      X.restore();
    }

    if (rc.gameMode !== 'arena' && !rc.okToExit && rc.P.x > (LEVELS[rc.lv]?.ex || 9999) - 220) {
      this.txt(
        isEn ? 'Defeat the realm guardian first' : 'نخست نگهبان پایانی مرحله را شکست بده',
        vw / 2,
        120 + Math.round(topInset * 0.5),
        compact ? 18 : 22,
        '#fff3c4'
      );
    }

    if (rc.phase === 'start' || rc.phase === 'over' || rc.phase === 'win') {
      X.fillStyle = rc.phase === 'start' ? 'rgba(12,6,26,0.42)' : 'rgba(16,8,34,0.8)';
      X.fillRect(0, 0, vw, vh);
      if (
        rc.phase === 'start' ||
        (rc.phase === 'over' && rc.gameMode === 'arena') ||
        (rc.phase === 'win' && rc.gameMode !== 'arena')
      ) {
        return;
      }
      const earned = getLocalizedEnding(
        rc.endingId ? ENDINGS[rc.endingId] : ENDINGS.united_dawn,
        this.activeLang
      );
      const messages: Record<'start' | 'over' | 'win', [string, string, string]> = {
        start: isEn
          ? [
              'Shadows of Persia',
              'Last Guardian of Light',
              'Ride through the Seven Trials of Persia with mythic companions and fate-shaping choices',
            ]
          : [
              'سایه‌های پارس',
              'آخرین نگهبان نور',
              'با نریشن فارسی، همراهان اسطوره‌ای و انتخاب‌های سرنوشت‌ساز در هفت سرزمین ایران بتاز',
            ],
        over: isEn
          ? [
              'Shadow Prevailed',
              'Darkness claimed this battle',
              'Watch a brief 20-second message to continue or begin anew',
            ]
          : [
              'سایه پیروز شد',
              'تاریکی بر این نبرد چیره گشت',
              'برای ادامه یا نبرد دوباره، پس از آگهی ۲۰ ثانیه‌ای بازگرد',
            ],
        win: [earned.title, earned.subtitle, earned.epilogue],
      };
      const t = messages[rc.phase];
      if (t) {
        const cy = vh * 0.5;
        X.save();
        if (!this.isCoarseViewport) {
          X.shadowColor = rc.phase === 'win' ? earned.color : '#f6c453';
          X.shadowBlur = 24;
        }
        this.txt(t[0], vw / 2, cy - 75, rc.phase === 'win' ? (compact ? 32 : 42) : compact ? 44 : 62, rc.phase === 'win' ? earned.color : '#f6c453');
        X.restore();
        this.txt(t[1], vw / 2, cy - 18, compact ? 18 : 24, '#fff3c4');
        this.txt(t[2], vw / 2, cy + 32, compact ? 13 : 17, '#e7d7b4');
        this.txt(
          rc.phase === 'over'
            ? isEn
              ? 'Click below or press any key to view the message and restart'
              : 'برای مشاهده آگهی و شروع دوباره دکمهٔ زیر یا کلیدی را بزن'
            : isEn
              ? 'Click anywhere or press any key to begin'
              : 'برای شروع روی تصویر بزن یا کلیدی فشار بده',
          vw / 2,
          cy + 106,
          compact ? 15 : 19,
          '#f6c453'
        );
      }
    }
  }

  private renderIntro(rc: RenderContextState): void {
    if (this.viewW <= 0 || this.viewH <= 0 || this.canvas.width <= 0 || this.canvas.height <= 0) {
      return;
    }
    const X = this.X;
    this.resetMainContext(true);
    try {
    const isEn = this.activeLang === 'en';
    const beats = getLocalizedIntroBeats(this.activeLang);
    // Use engine's voice-synced introTimeSec when available so visuals never outrun narration!
    const rawT = rc.introTimeSec ?? Math.max(0, (rc.tick - rc.introT) / 60);
    const cl = (v: number, a: number, b: number) => Math.max(0, Math.min(1, (v - a) / Math.max(0.001, b - a)));

    // Derive act boundaries directly from beats so visuals and voice/subtitles stay 1:1 locked
    const b0 = beats[0];
    const b1 = beats[1];
    const b2 = beats[2];
    const b3 = beats[3];
    const b4 = beats[4];
    const b5 = beats[5];

    const tAct2 = b1.start - 0.1;
    const tAct3 = b2.start - 0.1;
    const tAct4 = b3.start - 0.1;
    const tAct5 = b4.start - 0.1;
    const tAct6 = b5.start - 0.1;
    const tSword = b4.start + (b4.end - b4.start) * 0.42;
    const tTitle = b5.start + (b5.end - b5.start) * 0.42;

    this.Lt.length = 0;

    if (rawT >= b2.start) rc.onIntroCue?.('intro_eclipse_boom');
    if (rawT >= b2.start + 2.8) rc.onIntroCue?.('intro_thunder');
    if (rawT >= tSword) rc.onIntroCue?.('intro_sword_draw');
    if (rawT >= tTitle) rc.onIntroCue?.('intro_title_gong');

    const vw = this.viewW;
    const vh = this.viewH;
    X.fillStyle = '#070310';
    X.fillRect(0, 0, vw, vh);

    // Smooth camera drift & subtle dolly zoom per narrative act
    const dollyZoom =
      rawT < tAct3
        ? 1 + cl(rawT, 0, tAct3) * 0.042
        : rawT < tAct5
          ? 1.042 + cl(rawT, tAct3, tAct5) * 0.036
          : 1.078 - cl(rawT, tAct5, b5.end + 0.5) * 0.05;

    X.save();
    X.translate(vw * 0.5, vh * 0.5);
    X.scale(dollyZoom, dollyZoom);
    X.translate(-vw * 0.5 + this.padX, -vh * 0.5 + this.padY);

    if (
      (rawT > b2.start && rawT < b2.start + 1.1) ||
      (rawT > b2.start + 2.8 && rawT < b2.start + 4.1) ||
      (rawT > b3.start + 0.3 && rawT < b3.start + 1.5) ||
      (rawT > tSword && rawT < tSword + 0.9)
    ) {
      X.translate((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5);
    }

    const floorY = GY + 6;
    const skyCx = W * 0.5;
    const xFull0 = -this.padX - 90;
    const fullW = W + (this.padX + 90) * 2;
    const yFull0 = -this.padY - 90;
    const fullH = H + (this.padY + 90) * 2;

    // Helper: Multi-layered atmospheric mountain silhouettes with aerial haze & ridge rim
    const drawMountainLayer = (
      peaks: Array<[number, number]>,
      fillTop: string,
      fillBot: string,
      rimCol: string | null,
      shiftX = 0
    ) => {
      const mg = X.createLinearGradient(0, 150, 0, floorY + 20);
      mg.addColorStop(0, fillTop);
      mg.addColorStop(1, fillBot);
      X.fillStyle = mg;
      X.beginPath();
      X.moveTo(xFull0, floorY + 24);
      for (const [px, py] of peaks) {
        X.lineTo(px + shiftX, py);
      }
      X.lineTo(xFull0 + fullW, floorY + 24);
      X.closePath();
      X.fill();
      if (rimCol) {
        X.strokeStyle = rimCol;
        X.lineWidth = 1.6;
        X.beginPath();
        for (let i = 0; i < peaks.length; i++) {
          const [px, py] = peaks[i];
          if (i === 0) X.moveTo(px + shiftX, py);
          else X.lineTo(px + shiftX, py);
        }
        X.stroke();
      }
    };

    // Helper: Volumetric multi-puff clouds with warm or ominous rim lighting
    const drawCloudBank = (baseY: number, panX: number, topCol: string, rimCol: string, count = 9) => {
      for (let i = 0; i < count; i++) {
        const cx0 = (((i * 195 - panX) % (W + 360)) + W + 360) % (W + 360) - 180;
        const cy0 = baseY + Math.sin(i * 2.1) * 14;
        const cg = X.createLinearGradient(cx0, cy0 - 28, cx0, cy0 + 26);
        cg.addColorStop(0, rimCol);
        cg.addColorStop(0.55, topCol);
        cg.addColorStop(1, 'rgba(20,10,28,0)');
        X.fillStyle = cg;
        for (const [ox, oy, rx, ry] of [
          [0, 0, 96, 24],
          [-48, 6, 62, 18],
          [52, 7, 66, 18],
          [-14, -10, 56, 17],
        ]) {
          X.beginPath();
          X.ellipse(cx0 + ox, cy0 + oy, rx, ry, 0, 0, Math.PI * 2);
          X.fill();
        }
      }
    };

    // Helper: Carved Persepolis Crenellated Parapet & Rosette Frieze along terrace horizon
    const drawApadanaParapet = (yTop: number, bodyCol: string, trimCol: string, rosetteCol: string) => {
      X.fillStyle = bodyCol;
      X.fillRect(xFull0, yTop - 16, fullW, 16);
      // Crenellated stepped battlements
      const startBat = Math.floor(xFull0 / 44) * 44 + 12;
      for (let bx = startBat; bx < xFull0 + fullW; bx += 44) {
        X.fillRect(bx, yTop - 25, 22, 9);
        X.fillRect(bx + 5, yTop - 30, 12, 5);
      }
      X.fillStyle = trimCol;
      X.fillRect(xFull0, yTop - 17, fullW, 2);
      // Carved 12-petal Persepolis stone rosettes
      const startRos = Math.floor(xFull0 / 88) * 88 + 34;
      for (let rx = startRos; rx < xFull0 + fullW; rx += 88) {
        X.strokeStyle = rosetteCol;
        X.lineWidth = 1.2;
        X.beginPath();
        X.arc(rx, yTop - 8, 5, 0, Math.PI * 2);
        X.stroke();
        X.fillStyle = rosetteCol;
        X.beginPath();
        X.arc(rx, yTop - 8, 1.8, 0, Math.PI * 2);
        X.fill();
      }
    };

    // Helper: Draw bespoke fluted Persepolis marble column with carved lotus base & twin-bull capital
    const drawMarbleColumn = (
      cx: number,
      baseY: number,
      colH: number,
      colW: number,
      mode: 'gold' | 'eclipse' | 'ruin',
      brokenSeed = 0
    ) => {
      const x0 = cx - colW * 0.5;
      const topY = baseY - colH;
      const cg = X.createLinearGradient(x0, 0, x0 + colW, 0);
      if (mode === 'gold') {
        cg.addColorStop(0, '#8d7560');
        cg.addColorStop(0.28, '#fbf2e0');
        cg.addColorStop(0.65, '#dcc6a4');
        cg.addColorStop(1, '#5d4a3a');
      } else if (mode === 'eclipse') {
        cg.addColorStop(0, '#23142a');
        cg.addColorStop(0.36, '#583f62');
        cg.addColorStop(1, '#14081a');
      } else {
        cg.addColorStop(0, '#222032');
        cg.addColorStop(0.38, '#5a5772');
        cg.addColorStop(1, '#14121e');
      }
      X.fillStyle = cg;

      if (mode === 'ruin' && brokenSeed > 0) {
        const jag = 12 + (brokenSeed % 3) * 9;
        X.beginPath();
        X.moveTo(x0, baseY - 18);
        X.lineTo(x0, topY + jag);
        X.lineTo(cx - colW * 0.2, topY);
        X.lineTo(cx + colW * 0.14, topY + jag * 1.15);
        X.lineTo(x0 + colW, topY + jag * 0.45);
        X.lineTo(x0 + colW, baseY - 18);
        X.closePath();
        X.fill();
      } else {
        X.fillRect(x0, topY, colW, colH - 18);
      }

      // Fluting grooves + specular edge highlights
      X.strokeStyle = mode === 'gold' ? 'rgba(95,70,48,0.3)' : 'rgba(8,4,14,0.48)';
      X.lineWidth = 1.2;
      for (let fx = x0 + 5; fx < x0 + colW - 3; fx += 5.5) {
        X.beginPath();
        X.moveTo(fx, topY + 14);
        X.lineTo(fx, baseY - 22);
        X.stroke();
      }

      // Carved Bell-Shaped Persian Lotus Column Base + Plinth
      X.fillStyle = mode === 'gold' ? '#c8b08a' : '#2f2940';
      X.beginPath();
      X.moveTo(x0 - 4, baseY - 22);
      X.lineTo(x0 + colW + 4, baseY - 22);
      X.lineTo(x0 + colW + 10, baseY - 8);
      X.lineTo(x0 - 10, baseY - 8);
      X.closePath();
      X.fill();
      X.fillStyle = mode === 'gold' ? '#e6d3b2' : '#403756';
      X.fillRect(x0 - 11, baseY - 8, colW + 22, 8);

      // Twin-Bull Persepolis Capital (on intact columns)
      if (mode !== 'ruin' || brokenSeed === 0) {
        X.fillStyle = mode === 'gold' ? '#1f4288' : '#26203d';
        X.fillRect(x0 - 5, topY - 8, colW + 10, 8);
        X.fillStyle = mode === 'gold' ? '#f2dfc0' : '#493f5e';
        X.fillRect(x0 - 12, topY - 20, colW + 24, 12);
        for (const side of [-1, 1]) {
          X.fillStyle = mode === 'gold' ? '#e5cfa9' : '#3a314c';
          X.beginPath();
          X.moveTo(cx + side * (colW * 0.3), topY - 20);
          X.lineTo(cx + side * (colW * 0.88), topY - 25);
          X.lineTo(cx + side * (colW * 0.82), topY - 16);
          X.lineTo(cx + side * (colW * 0.25), topY - 14);
          X.closePath();
          X.fill();
          X.strokeStyle = mode === 'gold' ? '#d9a441' : 'rgba(200,180,220,0.34)';
          X.lineWidth = 1.5;
          X.beginPath();
          X.moveTo(cx + side * (colW * 0.68), topY - 24);
          X.quadraticCurveTo(cx + side * (colW * 0.88), topY - 30, cx + side * (colW * 0.82), topY - 36);
          X.stroke();
        }
      }
    };

    // Helper: Forged-Iron Linked Chain between any two points (replaces dashed line!)
    const drawForgedChain = (x1: number, y1: number, cx: number, cy: number, x2: number, y2: number, glowing = false) => {
      const steps = 16;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const it = 1 - t;
        const px = it * it * x1 + 2 * it * t * cx + t * t * x2;
        const py = it * it * y1 + 2 * it * t * cy + t * t * y2;
        const dx = 2 * it * (cx - x1) + 2 * t * (x2 - cx);
        const dy = 2 * it * (cy - y1) + 2 * t * (y2 - cy);
        const ang = Math.atan2(dy, dx);
        X.save();
        X.translate(px, py);
        X.rotate(ang);
        X.strokeStyle = glowing ? (i % 2 ? '#ff7d38' : '#2a1216') : i % 2 ? '#4d465a' : '#211c2c';
        X.lineWidth = 2.6;
        X.beginPath();
        X.ellipse(0, 0, 6.2, i % 2 ? 3.2 : 1.9, 0, 0, Math.PI * 2);
        X.stroke();
        if (glowing && i % 2 === 1) {
          X.strokeStyle = 'rgba(255,212,118,0.65)';
          X.lineWidth = 1;
          X.stroke();
        }
        X.restore();
      }
    };

    // Helper: Draw Monumental Derafsh Kaviani Royal Standard
    const drawDerafshKaviani = (bx: number, baseY: number, height: number, swayAmp: number, faded = false) => {
      const sway = Math.sin(rc.tick * 0.068) * swayAmp;
      const topY = baseY - height;
      X.fillStyle = faded ? '#6d5738' : '#e0aa42';
      X.fillRect(bx - 3, topY, 6, height);
      X.beginPath();
      X.moveTo(bx, topY - 20);
      X.lineTo(bx + 7, topY);
      X.lineTo(bx - 7, topY);
      X.closePath();
      X.fill();
      X.fillRect(bx - 38, topY + 12, 76, 5);

      const bg = X.createLinearGradient(bx - 40, topY + 18, bx + 40, topY + 195);
      bg.addColorStop(0, faded ? '#441220' : '#a8142b');
      bg.addColorStop(0.55, faded ? '#280a16' : '#6e0d24');
      bg.addColorStop(1, faded ? '#1a0610' : '#400818');
      X.fillStyle = bg;
      X.beginPath();
      X.moveTo(bx - 36, topY + 18);
      X.lineTo(bx + 36, topY + 18);
      X.quadraticCurveTo(bx + 36 + sway * 0.6, topY + 105, bx + 32 + sway, topY + 178);
      X.lineTo(bx + sway, topY + 152);
      X.lineTo(bx - 32 + sway, topY + 178);
      X.quadraticCurveTo(bx - 36 + sway * 0.6, topY + 105, bx - 36, topY + 18);
      X.closePath();
      X.fill();
      X.strokeStyle = faded ? '#886832' : '#f6c453';
      X.lineWidth = 2.2;
      X.stroke();

      const emY = topY + 86;
      X.fillStyle = faded ? '#9c7838' : '#ffe494';
      X.beginPath();
      X.moveTo(bx + sway * 0.35, emY - 22);
      X.lineTo(bx + 18 + sway * 0.35, emY);
      X.lineTo(bx + sway * 0.35, emY + 22);
      X.lineTo(bx - 18 + sway * 0.35, emY);
      X.closePath();
      X.fill();
      X.fillStyle = faded ? '#583040' : '#26d6c8';
      X.beginPath();
      X.arc(bx + sway * 0.35, emY, 6, 0, Math.PI * 2);
      X.fill();

      if (!faded) {
        const ribbonCols = ['#ff5a52', '#ffe074', '#ffffff'];
        for (let r = 0; r < 3; r++) {
          X.strokeStyle = ribbonCols[r];
          X.lineWidth = 3;
          X.beginPath();
          const rx = bx + (r - 1) * 18 + sway;
          X.moveTo(rx, topY + 172);
          X.quadraticCurveTo(rx + sway * 0.7, topY + 206, rx + sway * 1.45, topY + 236);
          X.stroke();
        }
      }
    };

    const drawCinematicHero = (
      hx: number,
      hy: number,
      facing: -1 | 1,
      scale: number,
      pose: Partial<PlayerState>,
      mood: FacialMood,
      vxWind = 3.2
    ) => {
      const heroP: PlayerState = {
        ...rc.P,
        x: hx - 12,
        y: hy,
        f: facing,
        g: true,
        vx: 0,
        vy: 0,
        dash: 0,
        fl: 0,
        sh: 0,
        par: 0,
        wp: 0,
        ...pose,
      };
      const heroTr = [];
      for (let i = 0; i < 12; i++) {
        heroTr.push({
          x: hx - facing * i * 5.2,
          y: hy - 46 + Math.sin(rc.tick * 0.22 + i * 0.55) * 3.5 + i * 0.35,
        });
      }
      X.save();
      X.translate(hx, hy);
      X.scale(scale, scale);
      X.translate(-hx, -hy);
      this.drawCape(
        {
          ...rc,
          cam: 0,
          tr: heroTr,
          P: { ...heroP, vx: vxWind },
        },
        0
      );
      this.drawHero(
        heroP,
        0,
        rc.tick,
        0,
        mood,
        rc.weaponTier,
        rc.equippedSwordStyle,
        rc.maceTier ?? 0,
        rc.bowTier ?? 0
      );
      X.restore();
    };

    // =========================================================================
    // ACT 1 & ACT 2 (0s .. tAct3): UPGRADED PERSEPOLIS PANORAMA -> DERAFSH & SIMORGH
    // =========================================================================
    if (rawT < tAct3 + 0.8) {
      const fade = rawT >= tAct3 ? 1 - cl(rawT, tAct3, tAct3 + 0.8) : 1;
      X.save();
      X.globalAlpha = fade;

      // Full upgraded Persepolis (lv=0) multi-layered parallax panorama (Zagros twilight, fluted Apadana columns, cypresses & banners)
      this.drawPanoramaBackground(0, rawT * 24, -14, skyCx, rc.tick, undefined, 1);

      // Subtle warm golden sunset veil preserving clear sky luminance while matching Act 1 prose
      const warmTint = X.createLinearGradient(0, yFull0, 0, floorY);
      warmTint.addColorStop(0, 'rgba(34,20,66,0.22)');
      warmTint.addColorStop(0.65, 'rgba(202,102,68,0.16)');
      warmTint.addColorStop(1, 'rgba(255,216,136,0.18)');
      X.fillStyle = warmTint;
      X.fillRect(xFull0, yFull0, fullW, floorY - yFull0);

      // Golden Faravahar Solar Aura & Volumetric Sunbeams
      X.save();
      X.globalCompositeOperation = 'lighter';
      X.globalAlpha = fade * 0.34;
      const sunHalo = X.createRadialGradient(skyCx, 102, 12, skyCx, 102, 230);
      sunHalo.addColorStop(0, 'rgba(255,242,188,0.75)');
      sunHalo.addColorStop(0.5, 'rgba(255,190,100,0.24)');
      sunHalo.addColorStop(1, 'rgba(255,160,80,0)');
      X.fillStyle = sunHalo;
      X.beginPath();
      X.arc(skyCx, 102, 230, 0, Math.PI * 2);
      X.fill();
      for (let r = 0; r < 9; r++) {
        const ang = -0.62 + r * 0.155 + Math.sin(rc.tick * 0.012 + r) * 0.02;
        X.fillStyle = r % 2 ? 'rgba(255,222,140,0.32)' : 'rgba(255,240,185,0.2)';
        X.beginPath();
        X.moveTo(skyCx, 98);
        X.lineTo(skyCx + Math.sin(ang - 0.06) * 760, 580);
        X.lineTo(skyCx + Math.sin(ang + 0.06) * 760, 580);
        X.closePath();
        X.fill();
      }
      // Winged Faravahar emblem
      X.strokeStyle = 'rgba(255,236,168,0.78)';
      X.lineWidth = 2.2;
      X.beginPath();
      X.arc(skyCx, 102, 34, 0, Math.PI * 2);
      X.stroke();
      for (const side of [-1, 1]) {
        for (let w = 0; w < 3; w++) {
          X.beginPath();
          X.moveTo(skyCx + side * 34, 98 + w * 4);
          X.quadraticCurveTo(skyCx + side * (88 - w * 8), 86 + w * 6, skyCx + side * (132 - w * 14), 94 + w * 8);
          X.stroke();
        }
      }
      X.restore();

      // Carved Apadana Terrace Parapet & Grounded Carved Persian Iwan Portals
      drawApadanaParapet(floorY, '#6e5848', '#d9a441', 'rgba(255,222,150,0.45)');
      const colShift = (rawT * 8) % 180;
      const archShift = (rawT * 10) % 420;
      this.drawCarvedIwanArchWithPalette(215 - archShift * 0.25, floorY, 128, 178, 0, '#442b23', '#85603c', '#c7a069', true, 0);
      this.drawCarvedIwanArchWithPalette(745 - archShift * 0.25, floorY, 128, 178, 0, '#442b23', '#85603c', '#c7a069', true, 2);

      // Foreground Apadana Marble Colonnade (drifting gently)
      const colPositions = [110, 315, 645, 850].map((bx) => bx - colShift * 0.22);
      for (const cx of colPositions) {
        drawMarbleColumn(cx, floorY, 315, 34, 'gold');
      }

      // Polished Mirror-Like Persepolis Marble Terrace Floor
      const flG = X.createLinearGradient(0, floorY, 0, yFull0 + fullH);
      flG.addColorStop(0, '#c8ae88');
      flG.addColorStop(0.28, '#87694d');
      flG.addColorStop(1, '#311d24');
      X.fillStyle = flG;
      X.fillRect(xFull0, floorY, fullW, yFull0 + fullH - floorY);

      X.save();
      X.beginPath();
      X.rect(xFull0, floorY, fullW, yFull0 + fullH - floorY);
      X.clip();
      X.globalAlpha = fade * 0.22;
      for (const cx of colPositions) {
        const rg = X.createLinearGradient(0, floorY, 0, yFull0 + fullH);
        rg.addColorStop(0, '#faecd4');
        rg.addColorStop(1, 'rgba(250,236,212,0)');
        X.fillStyle = rg;
        X.fillRect(cx - 14, floorY + 2, 28, 95);
      }
      if (rawT >= tAct2) {
        const dg = X.createLinearGradient(0, floorY, 0, yFull0 + fullH);
        dg.addColorStop(0, '#c82038');
        dg.addColorStop(1, 'rgba(180,24,48,0)');
        X.fillStyle = dg;
        X.fillRect(skyCx - 20, floorY + 2, 40, 100);
      }
      X.strokeStyle = 'rgba(255,234,195,0.18)';
      X.lineWidth = 1;
      for (let tx = xFull0 - 60; tx < xFull0 + fullW + 60; tx += 95) {
        X.beginPath();
        X.moveTo(tx, floorY + 4);
        X.lineTo(tx + (tx - skyCx) * 0.48, yFull0 + fullH);
        X.stroke();
      }
      X.restore();

      X.fillStyle = '#f2c14e';
      X.fillRect(xFull0, floorY, fullW, 5);

      if (rawT < tAct2) {
        // ACT 1 Focus ("آتشِ جاودانِ فرّ ایزدی"): Eternal Fire Shrine + Mobed & Young Haman Standing Watch
        const shrineX = skyCx + (0.5 - cl(rawT, 0, tAct2)) * 22;
        this.drawBiomeBrazier(shrineX, floorY, 0, 'exit', true, rc.tick, 1.4);
        this.drawBiomeBrazier(shrineX - 240, floorY, 0, 'save', true, rc.tick, 2.7);
        this.drawBiomeBrazier(shrineX + 240, floorY, 0, 'save', true, rc.tick, 4.1);

        // Mobed tending the eternal shrine & Haman standing sentinel with his leopard cape
        this.drawCompanionNpc('mobed', shrineX - 118, floorY, 1, 'joyful', rc.tick);
        drawCinematicHero(shrineX + 114, floorY, -1, 1.12, { sg: 0 }, 'calm', 2.2);
      } else {
        // ACT 2 Focus ("درفشِ کاویانی در نسیمِ صلح" + Simorgh): Derafsh + Braziers + Gordafarid, Haman & Full Mythic Simorgh
        const act2P = cl(rawT, tAct2, b1.end);
        drawDerafshKaviani(skyCx, floorY, 295, 11.5, false);
        this.drawBiomeBrazier(skyCx - 185, floorY, 0, 'save', true, rc.tick, 1.1);
        this.drawBiomeBrazier(skyCx + 185, floorY, 0, 'save', true, rc.tick, 2.9);

        this.drawCompanionNpc('gordafarid', skyCx - 112, floorY, 1, 'joyful', rc.tick);
        drawCinematicHero(skyCx + 110, floorY, -1, 1.12, { sg: 0 }, 'calm', 3.4);

        // Full upgraded Mythic Simorgh soaring gracefully across Persepolis sky
        const simX = 110 + act2P * 760;
        const simY = 145 - Math.sin(act2P * Math.PI) * 38;
        X.save();
        X.translate(simX, simY);
        X.scale(0.84, 0.84);
        this.drawSimorgh(0, 0, rc.tick);
        X.restore();
      }
      X.restore();
    }

    // =========================================================================
    // ACT 3 (tAct3 .. tAct4): BLOODY ECLIPSE, FROZEN BRAZIERS & MOUNT QAF STORM (ALBORZ PARALLAX)
    // =========================================================================
    if (rawT >= tAct3 && rawT < tAct4 + 0.6) {
      const enterA = cl(rawT, tAct3, tAct3 + 0.7);
      const exitA = rawT >= tAct4 ? 1 - cl(rawT, tAct4, tAct4 + 0.6) : 1;
      const act3P = cl(rawT, tAct3, b2.end);
      X.save();
      X.globalAlpha = enterA * exitA;

      // Real Alborz blizzard parallax (lv=1) darkened under bloody eclipse crimson tint
      this.drawPanoramaBackground(1, rawT * 28, -8, skyCx, rc.tick, undefined, 1);

      const ecSky = X.createLinearGradient(0, yFull0, 0, yFull0 + fullH);
      ecSky.addColorStop(0, 'rgba(16,3,22,0.74)');
      ecSky.addColorStop(0.48, 'rgba(64,10,36,0.58)');
      ecSky.addColorStop(1, 'rgba(18,8,30,0.68)');
      X.fillStyle = ecSky;
      X.fillRect(xFull0, yFull0, fullW, fullH);

      drawCloudBank(210, rawT * 36, 'rgba(65,16,38,0.48)', 'rgba(255,88,78,0.22)', 7);

      // Colossal Shadow Silhouette of Ahriman's Horns & Wings looming behind Mount Qaf
      const loomA = cl(act3P, 0.32, 0.85) * 0.56;
      if (loomA > 0.02) {
        X.save();
        X.globalAlpha = loomA * enterA * exitA;
        X.fillStyle = '#07020c';
        X.strokeStyle = 'rgba(255,68,68,0.42)';
        X.lineWidth = 2;
        X.beginPath();
        X.moveTo(skyCx - 310, 290);
        X.quadraticCurveTo(skyCx - 170, 88, skyCx - 64, 155);
        X.quadraticCurveTo(skyCx - 105, 58, skyCx - 35, 36);
        X.lineTo(skyCx - 12, 82);
        X.lineTo(skyCx, 40);
        X.lineTo(skyCx + 12, 82);
        X.lineTo(skyCx + 35, 36);
        X.quadraticCurveTo(skyCx + 105, 58, skyCx + 64, 155);
        X.quadraticCurveTo(skyCx + 170, 88, skyCx + 310, 290);
        X.lineTo(skyCx + 240, 340);
        X.lineTo(skyCx - 240, 340);
        X.closePath();
        X.fill();
        X.stroke();
        X.restore();
      }

      // Bloody Solar Eclipse tearing the heavens
      this.glow(skyCx, 126, 240, 'rgba(225,28,54,0.52)');
      const ringEx = ((rawT - tAct3) % 2.4) / 2.4;
      X.strokeStyle = `rgba(255,75,70,${(1 - ringEx) * 0.56})`;
      X.lineWidth = 2.6;
      X.beginPath();
      X.arc(skyCx, 126, 48 + ringEx * 175, 0, Math.PI * 2);
      X.stroke();

      X.strokeStyle = 'rgba(255,82,66,0.75)';
      X.lineWidth = 3;
      X.beginPath();
      X.moveTo(skyCx - 250, 38);
      X.lineTo(skyCx - 95, 96);
      X.lineTo(skyCx, 126);
      X.lineTo(skyCx + 95, 154);
      X.lineTo(skyCx + 260, 206);
      X.stroke();

      X.fillStyle = '#07020c';
      X.beginPath();
      X.arc(skyCx, 126, 46, 0, Math.PI * 2);
      X.fill();
      X.strokeStyle = '#ff3844';
      X.lineWidth = 4;
      X.stroke();

      // Eclipsed Persepolis Terrace, Carved Frozen Iwan & Ice-Rimmed Braziers
      drawApadanaParapet(floorY, '#21142d', '#5d86a8', 'rgba(130,205,255,0.26)');
      this.drawCarvedIwanArchWithPalette(skyCx, floorY, 146, 176, 1, '#202b46', '#3d587c', '#9ec5ea', false, 1);
      for (const bx of [175, 785]) {
        drawMarbleColumn(bx, floorY, 290, 34, 'eclipse');
      }
      const ecFlG = X.createLinearGradient(0, floorY, 0, yFull0 + fullH);
      ecFlG.addColorStop(0, '#271734');
      ecFlG.addColorStop(1, '#0f0718');
      X.fillStyle = ecFlG;
      X.fillRect(xFull0, floorY, fullW, yFull0 + fullH - floorY);
      X.fillStyle = '#70a8cc';
      X.fillRect(xFull0, floorY, fullW, 4);

      const fireOut = Math.max(0, 1 - cl(rawT, tAct3, tAct3 + 1.5));
      const frostGrow = cl(rawT, tAct3 + 0.8, tAct3 + 2.8);
      for (const fx of [285, skyCx, 675]) {
        this.drawBiomeBrazier(fx, floorY, 1, fx === skyCx ? 'exit' : 'save', fireOut > 0.08, rc.tick, fx * 0.01);
        if (frostGrow > 0.04) {
          const topY = fx === skyCx ? floorY - 58 : floorY - 38;
          X.save();
          X.globalAlpha = frostGrow * enterA * exitA * 0.92;
          this.glow(fx, topY - 18, 52, 'rgba(120,220,255,0.34)');
          X.fillStyle = '#a8ecff';
          X.strokeStyle = '#eefbff';
          X.lineWidth = 1.4;
          for (const sp of [-12, 0, 12]) {
            X.beginPath();
            X.moveTo(fx + sp - 6, topY);
            X.lineTo(fx + sp, topY - (sp === 0 ? 40 : 28) * frostGrow);
            X.lineTo(fx + sp + 6, topY);
            X.closePath();
            X.fill();
            X.stroke();
          }
          X.restore();
        }
      }

      // Howling storm wind streaks & cracking Mount Qaf lightning
      X.strokeStyle = 'rgba(185,224,255,0.34)';
      X.lineWidth = 1.6;
      for (let w = 0; w < 22; w++) {
        const wy = 48 + ((w * 43) % 360);
        const wx0 = (((w * 119 - rc.tick * 15) % (W + 260)) + W + 260) % (W + 260) - 130;
        X.beginPath();
        X.moveTo(wx0, wy);
        X.lineTo(wx0 - 110, wy + 22);
        X.stroke();
      }
      const fl = Math.sin(rawT * 7.6) + Math.sin(rawT * 13.8);
      if (fl > 1.52) {
        X.fillStyle = 'rgba(225,235,255,0.32)';
        X.fillRect(xFull0, yFull0, fullW, fullH);
        X.strokeStyle = '#f2f7ff';
        X.lineWidth = 3.2;
        X.beginPath();
        let lx = 240 + ((rawT * 997) % 520);
        let ly = 0;
        X.moveTo(lx, ly);
        for (let k = 0; k < 7; k++) {
          lx += (Math.random() - 0.5) * 58;
          ly += 58;
          X.lineTo(lx, ly);
        }
        X.stroke();
      }
      X.restore();
    }

    // =========================================================================
    // ACT 4 (tAct4 .. tAct5): DAMAVAND VOLCANIC PARALLAX, CHAINS, DIV-E SEPID, ZAHHAK & AHRIMAN
    // =========================================================================
    if (rawT >= tAct4 && rawT < tAct5 + 0.6) {
      const enterA = cl(rawT, tAct4, tAct4 + 0.65);
      const exitA = rawT >= tAct5 ? 1 - cl(rawT, tAct5, tAct5 + 0.6) : 1;
      const riseA = cl(rawT, tAct4, tAct4 + 1.6);

      X.save();
      X.globalAlpha = enterA * exitA;

      // Full upgraded Damavand Volcanic Caldera (lv=4) parallax background
      this.drawPanoramaBackground(4, rawT * 22, -10, skyCx, rc.tick, undefined, 1);

      const hellTint = X.createLinearGradient(0, yFull0, 0, yFull0 + fullH);
      hellTint.addColorStop(0, 'rgba(14,4,18,0.46)');
      hellTint.addColorStop(0.55, 'rgba(48,8,24,0.38)');
      hellTint.addColorStop(1, 'rgba(72,14,20,0.48)');
      X.fillStyle = hellTint;
      X.fillRect(xFull0, yFull0, fullW, fullH);

      this.glow(skyCx, floorY - 30, 320, 'rgba(255,75,28,0.28)');

      // Volcanic Ash Terrace & Glowing Magma Fissures
      const ashFl = X.createLinearGradient(0, floorY, 0, yFull0 + fullH);
      ashFl.addColorStop(0, '#1e0814');
      ashFl.addColorStop(1, '#0b0208');
      X.fillStyle = ashFl;
      X.fillRect(xFull0, floorY, fullW, yFull0 + fullH - floorY);
      X.strokeStyle = 'rgba(255,102,34,0.82)';
      X.lineWidth = 2.4;
      for (let m = 0; m < 6; m++) {
        const mx = 85 + m * 170;
        X.beginPath();
        X.moveTo(mx, floorY + 2);
        X.lineTo(mx + 22, floorY + 26);
        X.lineTo(mx - 12, floorY + 52);
        X.stroke();
      }
      X.fillStyle = '#ff6a28';
      X.fillRect(xFull0, floorY, fullW, 4);

      if (riseA > 0.05) {
        X.save();
        X.globalAlpha = enterA * exitA * riseA;
        for (let cIdx = 0; cIdx < 5; cIdx++) {
          const cx0 = 110 + cIdx * 185;
          const cy1 = 118 + (cIdx % 2) * 68;
          drawForgedChain(cx0 - 36, floorY + 12, cx0, (floorY + cy1) * 0.5, cx0 + (cIdx < 3 ? 58 : -58), cy1, true);
        }
        X.restore();
      }

      // Upgraded Demon Vanguard Legion rising cleanly inside W=960 stage
      const vanguardTypes: Array<{ ty?: EnemyType; dx: number; dy?: number; d: -1 | 1 }> = [
        { ty: 'b', dx: 115, d: 1 },
        { ty: 'k', dx: 205, d: 1 },
        { ty: 'a', dx: 745, d: -1 },
        { ty: 'm', dx: 835, d: -1 },
      ];
      for (let i = 0; i < vanguardTypes.length; i++) {
        const spec = vanguardTypes[i];
        const ent: EnemyEntity = {
          x: spec.dx,
          y: floorY + (spec.dy ?? 0),
          a: 0,
          b: 0,
          d: spec.d,
          st: (rc.tick + i * 25) % 140 < 24 ? 1 : 0,
          t: 0,
          fl: 0,
          dead: 0,
          hp: 4,
          hit: 0,
          kb: 0,
          cw: 0,
          ty: spec.ty,
        };
        X.save();
        X.translate(0, (1 - cl(rawT, tAct4 + 0.15 + i * 0.12, tAct4 + 1.4 + i * 0.12)) * 130);
        if (spec.ty) this.drawFoeType(ent, 0, rc.tick);
        else this.drawSoldier(ent, 0, rc.tick);
        X.restore();
      }

      const makeBoss = (bx: number, by: number, bt: 0 | 1 | 2, d: -1 | 1): EnemyEntity => ({
        x: bx,
        y: by,
        a: 0,
        b: 0,
        d,
        st: Math.sin(rc.tick * 0.04 + bt * 2) > 0.68 ? 1 : 0,
        mv: 1,
        fl: 0,
        bt,
        dead: 0,
        big: 1,
        act: 1,
        t: 0,
        hp: 26,
        mhp: 26,
        hit: 0,
        kb: 0,
        cw: 0,
      });

      const pDiv = cl(rawT, tAct4 + 0.2, tAct4 + 1.8);
      X.save();
      X.translate(0, (1 - pDiv) * 240);
      this.drawBoss(makeBoss(310, floorY, 0, 1), rc.P, 0, rc.tick);
      X.restore();

      const pZahhak = cl(rawT, tAct4 + 0.5, tAct4 + 2.1);
      X.save();
      X.translate(0, (1 - pZahhak) * 240);
      this.drawBoss(makeBoss(650, floorY, 1, -1), rc.P, 0, rc.tick);
      X.restore();

      // Center Abyssal Throne Dais + Ahriman
      X.fillStyle = '#250918';
      X.fillRect(skyCx - 98, floorY - 32, 196, 32);
      X.fillStyle = '#ff4848';
      X.fillRect(skyCx - 104, floorY - 35, 208, 4);
      const pAhriman = cl(rawT, tAct4 + 0.35, tAct4 + 2.0);
      X.save();
      X.translate(0, -(1 - pAhriman) * 200);
      this.drawBoss(makeBoss(skyCx, floorY - 72, 2, -1), rc.P, 0, rc.tick);
      X.restore();

      // Captive Jeweled Persian Kiani Crown bound in forged iron chains
      const crownReveal = cl(rawT, b3.start + 3.2, b3.start + 4.4);
      if (crownReveal > 0.02) {
        const crownX = skyCx - 122;
        const crownY = 122 + Math.sin(rc.tick * 0.07) * 4;
        X.save();
        X.globalAlpha = crownReveal * enterA * exitA;
        drawForgedChain(crownX - 42, crownY - 22, crownX, crownY + 2, crownX + 42, crownY + 20, false);
        drawForgedChain(crownX + 42, crownY - 22, crownX, crownY + 2, crownX - 42, crownY + 20, false);
        X.translate(crownX, crownY);
        this.glow(0, 0, 56, 'rgba(255,155,60,0.36)');
        X.fillStyle = '#d99e36';
        X.strokeStyle = '#ffe082';
        X.lineWidth = 2;
        X.beginPath();
        X.moveTo(-30, 14);
        X.lineTo(-26, -16);
        X.lineTo(-12, -4);
        X.lineTo(0, -24);
        X.lineTo(12, -4);
        X.lineTo(26, -16);
        X.lineTo(30, 14);
        X.closePath();
        X.fill();
        X.stroke();
        X.fillStyle = '#ff384c';
        X.beginPath();
        X.arc(0, -4, 4.5, 0, Math.PI * 2);
        X.fill();
        X.fillStyle = '#2cd6cb';
        X.beginPath();
        X.arc(-15, 2, 3.2, 0, Math.PI * 2);
        X.arc(15, 2, 3.2, 0, Math.PI * 2);
        X.fill();
        X.restore();
      }

      if (rawT > tAct4 + 1.6 && rawT < tAct5 - 0.3) {
        const lblA = Math.min(cl(rawT, tAct4 + 1.6, tAct4 + 2.3), 1 - cl(rawT, tAct5 - 1.0, tAct5 - 0.3));
        this.txt(isEn ? 'Div-e Sepid' : 'دیو سپید', 310, 198, 15, `rgba(180,235,255,${lblA})`);
        this.txt(isEn ? 'Ahriman' : 'اهریمن', skyCx, 94, 18, `rgba(255,132,148,${lblA})`);
        this.txt(isEn ? 'Zahhak' : 'ضحاک ماردوش', 650, 198, 15, `rgba(255,190,120,${lblA})`);
      }
      X.restore();
    }

    // =========================================================================
    // ACT 5 & ACT 6 (tAct5+): MOONLIT HALL OF 100 COLUMNS (LV=5 PARALLAX) -> UPGRADED HAMAN & 7 KHANS OATH
    // =========================================================================
    if (rawT >= tAct5) {
      const enterA = cl(rawT, tAct5, tAct5 + 0.65);
      X.save();
      X.globalAlpha = enterA;

      // Moonlit Pasargadae/Citadel parallax (lv=5) behind the ruined Hall of 100 Columns
      this.drawPanoramaBackground(5, rawT * 10, -8, skyCx, rc.tick, undefined, 1);

      const ruinTint = X.createLinearGradient(0, yFull0, 0, floorY);
      ruinTint.addColorStop(0, 'rgba(7,6,18,0.46)');
      ruinTint.addColorStop(1, 'rgba(22,16,38,0.34)');
      X.fillStyle = ruinTint;
      X.fillRect(xFull0, yFull0, fullW, floorY - yFull0);

      // Shattered Hall of 100 Columns & Carved Ruined Iwans
      this.drawCarvedIwanArchWithPalette(185, floorY, 118, 152, 5, '#1d192b', '#38344b', '#6d6787', false, 1);
      this.drawCarvedIwanArchWithPalette(785, floorY, 118, 152, 5, '#1d192b', '#38344b', '#6d6787', false, 3);
      const ruinCols = [
        { x: 96, h: 255, s: 1 },
        { x: 265, h: 175, s: 2 },
        { x: 475, h: 315, s: 0 },
        { x: 695, h: 205, s: 3 },
        { x: 875, h: 280, s: 1 },
      ];
      for (const c of ruinCols) {
        drawMarbleColumn(c.x, floorY, c.h, 32, 'ruin', c.s);
      }

      // Fallen broken column drum on flagstones
      X.fillStyle = '#38344b';
      X.fillRect(585, floorY - 22, 62, 22);
      X.fillStyle = '#252136';
      X.fillRect(805, floorY - 16, 44, 16);

      // Cracked damp stone floor
      const ruinFl = X.createLinearGradient(0, floorY, 0, yFull0 + fullH);
      ruinFl.addColorStop(0, '#1e192d');
      ruinFl.addColorStop(1, '#0b0814');
      X.fillStyle = ruinFl;
      X.fillRect(xFull0, floorY, fullW, yFull0 + fullH - floorY);
      X.fillStyle = '#5a5070';
      X.fillRect(xFull0, floorY, fullW, 4);

      const brazierLit = rawT >= tSword;
      this.drawBiomeBrazier(525, floorY, 0, 'save', brazierLit, rc.tick, 3.2);

      // Upgraded Heroic Haman in close-up spotlight (scale 1.24x, leopard cloak + articulated arm + upgraded blazing sword)
      const hxScreen = 368;
      const hyScreen = floorY - 52;
      const sw = rawT > tSword && rawT < tSword + 1.25;

      // Diagonal Farr Moonlight Beam illuminating Haman
      X.save();
      X.globalCompositeOperation = 'lighter';
      const beamAlpha = rawT < tAct6 ? 0.2 : 0.28;
      const beamGrad = X.createLinearGradient(hxScreen + 120, 0, hxScreen - 20, floorY + 20);
      beamGrad.addColorStop(0, `rgba(255,228,155,${beamAlpha})`);
      beamGrad.addColorStop(1, 'rgba(255,190,90,0.03)');
      X.fillStyle = beamGrad;
      X.beginPath();
      X.moveTo(hxScreen + 55, 0);
      X.lineTo(hxScreen + 145, 0);
      X.lineTo(hxScreen + 78, floorY + 30);
      X.lineTo(hxScreen - 92, floorY + 30);
      X.closePath();
      X.fill();
      X.restore();

      if (rawT >= tSword) {
        this.glow(hxScreen, hyScreen, 95 + Math.sin(rc.tick * 0.12) * 10, 'rgba(255,204,92,0.52)');
        const waveP = cl(rawT, tSword, tSword + 2.1);
        if (waveP > 0 && waveP < 1) {
          X.save();
          X.strokeStyle = `rgba(255,216,112,${(1 - waveP) * 0.82})`;
          X.lineWidth = 3.5;
          X.beginPath();
          X.arc(hxScreen, hyScreen, 30 + waveP * 320, 0, Math.PI * 2);
          X.stroke();
          X.restore();
        }
      }

      // ACT 6 (tAct6 .. tTitle + 1s): 7 Khans of Fire & Blizzard igniting in a glowing arc behind Haman
      if (rawT >= tAct6 && rawT < tTitle + 1.4) {
        const khanA = cl(rawT, tAct6, tAct6 + 1.1) * (1 - cl(rawT, tTitle, tTitle + 1.4));
        X.save();
        X.globalAlpha = khanA * 0.94;
        const khanColors = ['#f6c453', '#7fe8ff', '#8ae688', '#ffb057', '#ff6438', '#ffe4a8', '#c88cff'];
        for (let k = 0; k < 7; k++) {
          const ang = -Math.PI * 0.86 + (k / 6) * Math.PI * 0.72;
          const kx = hxScreen + 138 + Math.cos(ang) * 195;
          const ky = 228 + Math.sin(ang) * 116;
          const col = khanColors[k];
          this.glow(kx, ky, 34, k === 1 ? 'rgba(120,225,255,0.45)' : 'rgba(255,165,65,0.45)');
          X.strokeStyle = col;
          X.lineWidth = 1.6;
          X.beginPath();
          X.arc(kx, ky, 16, 0, Math.PI * 2);
          X.stroke();
          X.fillStyle = col;
          X.beginPath();
          X.moveTo(kx, ky - 10);
          X.lineTo(kx + 8, ky);
          X.lineTo(kx, ky + 10);
          X.lineTo(kx - 8, ky);
          X.closePath();
          X.fill();
        }
        X.restore();
      }

      drawCinematicHero(
        hxScreen,
        floorY,
        1,
        1.24,
        {
          sg: rawT >= tSword ? 999 : 0,
          combo: 3,
          al: 40,
          at: sw ? Math.max(1, 40 - (rawT - tSword) * 34) : 0,
        },
        'determined',
        3.8
      );
      if (sw && !rc.introF) {
        rc.onIntroFlash(hxScreen + 48, floorY - 50);
      }
      X.restore();
    }

    // Ambient embers / frost / ash matched to active narration act
    X.save();
    for (let i = 0; i < 28; i++) {
      const px = xFull0 + (((i * 79 + rc.tick * (0.45 + (i % 3) * 0.2)) % fullW + fullW) % fullW);
      const py = yFull0 + (((i * 53 - rc.tick * (0.65 + (i % 4) * 0.18)) % fullH + fullH) % fullH);
      if (rawT >= tAct3 && rawT < tAct4) {
        X.fillStyle = i % 2 === 0 ? 'rgba(155,230,255,0.56)' : 'rgba(255,95,85,0.46)';
      } else if (rawT >= tAct4 && rawT < tAct5) {
        X.fillStyle = 'rgba(255,105,58,0.58)';
      } else if (rawT >= tAct5 && rawT < tAct6) {
        X.fillStyle = i % 3 === 0 ? 'rgba(255,212,120,0.46)' : 'rgba(180,175,195,0.34)';
      } else {
        X.fillStyle = 'rgba(255,222,135,0.58)';
      }
      X.beginPath();
      X.arc(px, py, 1.4 + (i % 2) * 0.9, 0, Math.PI * 2);
      X.fill();
    }
    X.restore();

    if (rc.Pt.length > 0) {
      X.globalCompositeOperation = 'source-over';
      for (let i = 0; i < rc.Pt.length; i++) {
        const p = rc.Pt[i];
        if (p.a) continue;
        const ratio = Math.max(0, p.l / Math.max(1, p.m));
        X.globalAlpha = ratio;
        X.fillStyle = p.c;
        X.beginPath();
        X.arc(p.x, p.y, 2 + ratio * 2, 0, 6.28318);
        X.fill();
      }
      X.globalCompositeOperation = 'lighter';
      for (let i = 0; i < rc.Pt.length; i++) {
        const p = rc.Pt[i];
        if (!p.a) continue;
        const ratio = Math.max(0, p.l / Math.max(1, p.m));
        X.globalAlpha = ratio;
        X.fillStyle = p.c;
        X.beginPath();
        X.arc(p.x, p.y, 2 + ratio * 2, 0, 6.28318);
        X.fill();
      }
      X.globalCompositeOperation = 'source-over';
      X.globalAlpha = 1;
    }
    X.restore();

    for (const l of this.Lt) {
      l[0] += this.padX;
      l[1] += this.padY;
    }

    this.lightPass(0, rc.tick, rc.Q);
    this.bloom(rc.Q);
    if (rc.Q.vig) {
      X.fillStyle = this.vg;
      X.fillRect(0, 0, vw, vh);
    }

    // ACT 6 CLIMAX (tTitle+): Baphomet Shadow vs Golden Simorgh Crest -> Ornate Royal Title Reveal
    if (rawT >= tTitle) {
      const a = cl(rawT, tTitle, tTitle + 1.3);
      X.fillStyle = `rgba(10,4,22,${0.74 * a})`;
      X.fillRect(0, 0, vw, vh);

      // Subtle dark horned Baphomet shadow framing behind the Golden Simorgh Crest
      X.save();
      X.globalAlpha = a * 0.36;
      X.fillStyle = '#180514';
      X.strokeStyle = 'rgba(255,68,78,0.45)';
      X.lineWidth = 2;
      const cx0 = vw / 2;
      const cy0 = vh * 0.28;
      X.beginPath();
      X.moveTo(cx0 - 155, cy0 + 48);
      X.quadraticCurveTo(cx0 - 115, cy0 - 65, cx0 - 42, cy0 - 22);
      X.quadraticCurveTo(cx0 - 82, cy0 - 95, cx0 - 24, cy0 - 112);
      X.lineTo(cx0, cy0 - 68);
      X.lineTo(cx0 + 24, cy0 - 112);
      X.quadraticCurveTo(cx0 + 82, cy0 - 95, cx0 + 42, cy0 - 22);
      X.quadraticCurveTo(cx0 + 115, cy0 - 65, cx0 + 155, cy0 + 48);
      X.closePath();
      X.fill();
      X.stroke();
      X.restore();

      X.save();
      X.globalAlpha = a;
      this.glow(vw / 2, vh * 0.28, 220, 'rgba(255,200,100,0.32)');
      this.drawMythicSimorghCrest(vw / 2, vh * 0.28, 1.0, rc.tick);
      X.restore();

      // Persian geometric filigree divider framing the title
      X.save();
      X.globalAlpha = cl(rawT, tTitle + 0.35, tTitle + 1.7) * 0.72;
      X.strokeStyle = '#f6c453';
      X.lineWidth = 1.6;
      const lineW = rc.isCompactHud ? 150 : 230;
      X.beginPath();
      X.moveTo(vw / 2 - lineW, vh * 0.635);
      X.lineTo(vw / 2 - 26, vh * 0.635);
      X.moveTo(vw / 2 + 26, vh * 0.635);
      X.lineTo(vw / 2 + lineW, vh * 0.635);
      X.stroke();
      X.fillStyle = '#ffe494';
      X.beginPath();
      X.moveTo(vw / 2, vh * 0.635 - 6);
      X.lineTo(vw / 2 + 8, vh * 0.635);
      X.lineTo(vw / 2, vh * 0.635 + 6);
      X.lineTo(vw / 2 - 8, vh * 0.635);
      X.closePath();
      X.fill();
      X.restore();

      X.save();
      X.globalAlpha = cl(rawT, tTitle + 0.4, tTitle + 1.8);
      const sweep = ((rawT - tTitle) * 0.48) % 1.4;
      const g = X.createLinearGradient(vw * (0.2 + sweep * 0.4), vh * 0.44, vw * (0.5 + sweep * 0.4), vh * 0.62);
      g.addColorStop(0, '#c88d28');
      g.addColorStop(0.45, '#fff6d4');
      g.addColorStop(0.65, '#f6c453');
      g.addColorStop(1, '#b87a1c');
      X.fillStyle = g;
      X.font = `800 ${rc.isCompactHud ? (isEn ? 48 : 62) : isEn ? 68 : 90}px ${
        isEn ? 'Cinzel, system-ui, sans-serif' : 'Vazirmatn, Tahoma, sans-serif'
      }`;
      X.textAlign = 'center';
      X.shadowColor = '#ff9a2e';
      X.shadowBlur = 36;
      X.fillText(isEn ? 'Shadows of Persia' : 'سایه‌های پارس', vw / 2, vh * 0.59);
      X.restore();
      this.txt(
        isEn
          ? 'The Battle of Light Begins · Last Guardian of Light'
          : 'نبردِ روشنایی آغاز می‌شود · آخرین نگهبان نور',
        vw / 2,
        vh * 0.695,
        rc.isCompactHud ? 19 : 25,
        `rgba(255,243,196,${cl(rawT, tTitle + 1.0, tTitle + 2.4)})`
      );
    }

    const bh = 68 * (1 - cl(rawT, tTitle, tTitle + 2.0) * 0.45);
    X.fillStyle = '#000';
    X.fillRect(0, 0, vw, bh);
    X.fillRect(0, vh - bh - 12, vw, bh + 12);

    // Act Chapter Header aligned 1:1 with the 6 spoken narration beats
    const actTitle = isEn
      ? rawT < tAct2
        ? 'Act I · Marble Splendor of Persepolis'
        : rawT < tAct3
          ? 'Act II · Derafsh Kaviani & Sanctuary of Light'
          : rawT < tAct4
            ? 'Act III · Crimson Eclipse & Storm of Mount Qaf'
            : rawT < tAct5
              ? 'Act IV · Rise of Ahriman & Captive Crown'
              : rawT < tAct6
                ? 'Act V · Last Guardian of the Hundred-Column Hall'
                : 'Act VI · Oath of the Seven Trials'
      : rawT < tAct2
        ? 'پردهٔ نخست · شکوهِ مرمرین پارسه'
        : rawT < tAct3
          ? 'پردهٔ دوم · درفشِ کاویانی و حریمِ نور'
          : rawT < tAct4
            ? 'پردهٔ سوم · کسوفِ خونین و طوفانِ قاف'
            : rawT < tAct5
              ? 'پردهٔ چهارم · خیزشِ اهریمن و تاجِ اسیر'
              : rawT < tAct6
                ? 'پردهٔ پنجم · واپسین نگهبانِ تالار صدستون'
                : 'پردهٔ ششم · سوگندِ هفت‌خوان';
    if (rawT > 0.4) {
      X.save();
      X.globalAlpha = 0.88;
      this.txt(actTitle, 24, 34, rc.isCompactHud ? 12 : 14, '#f6c453', 'left');
      X.restore();
    }

    const subState = rc.introSubtitleState;
    for (const s of beats) {
      if (rawT >= s.start && rawT <= s.end) {
        rc.onIntroBeat(s.text, s.speaker, String(s.start));
      }
    }

    const dip = [tAct2, tAct3, tAct4, tAct5, tAct6].reduce((m, b) => Math.max(m, 1 - Math.abs(rawT - b) * 2.2), 0);
    X.fillStyle = `rgba(0,0,0,${Math.max(1 - cl(rawT, 0, 1.1), dip * 0.56)})`;
    X.fillRect(0, 0, vw, vh);
    if (rawT > 1.2) {
      this.txt(
        isEn ? 'Press any key to skip' : 'برای رد کردن: کلیدی بزن',
        vw - 20,
        34,
        13,
        'rgba(255,243,196,0.68)',
        'right'
      );
    }
    if (rawT > b5.end + 0.2 && !(subState?.isSpeaking && subState?.text) && Math.sin(rc.tick * 0.1) > 0) {
      this.txt(
        isEn ? 'Click anywhere or press any key to enter battle' : 'برای شروع نبرد روی تصویر بزن یا کلیدی فشار بده',
        vw / 2,
        vh - 82,
        18,
        '#f6c453'
      );
    }
    } finally {
      this.resetMainContext(false);
    }
  }

  public renderEndingCinemaScene(
    t: number,
    tick: number,
    endingId: EndingId,
    endingColor: string,
    gear?: {
      weaponTier?: number;
      maceTier?: number;
      bowTier?: number;
      equippedSwordStyle?: SwordStyleId;
    },
    lang?: Language
  ): void {
    if (this.viewW <= 0 || this.viewH <= 0 || this.canvas.width <= 0 || this.canvas.height <= 0) {
      return;
    }
    const X = this.X;
    this.resetMainContext(true);
    try {
    this.activeLang = lang ?? getLanguage();
    const isEn = this.activeLang === 'en';
    const cl = (v: number, a: number, b: number) => Math.max(0, Math.min(1, (v - a) / Math.max(0.0001, b - a)));
    const weaponTier = gear?.weaponTier ?? 0;
    const maceTier = gear?.maceTier ?? 0;
    const bowTier = gear?.bowTier ?? 0;
    const equippedSwordStyle = gear?.equippedSwordStyle ?? 'iron';

    this.Lt.length = 0;
    X.save();
    X.fillStyle = '#06020e';
    X.fillRect(0, 0, this.viewW, this.viewH);

    // Tectonic camera shake during Scene 4 rift awakening (t = 23.1..29.5)
    if (t > 23.1 && t < 29.5) {
      const shakeMag = (1 - cl(t, 24.5, 29.5)) * 7.5 + (t > 25.2 && t < 26.5 ? 5 : 0);
      X.translate((Math.random() - 0.5) * shakeMag, (Math.random() - 0.5) * shakeMag);
    }

    const baseHero: PlayerState = {
      x: W * 0.5 - 12,
      y: 368,
      w: 24,
      h: 48,
      vx: 0,
      vy: 0,
      hp: 10,
      f: 1,
      g: true,
      cy: 0,
      jb: 0,
      dj: 0,
      ad: 0,
      dash: 0,
      dcd: 0,
      at: 0,
      al: 26,
      combo: 0,
      chain: 0,
      par: 0,
      pcd: 0,
      wall: 0,
      lock: 0,
      fl: 0,
      fd: 1,
      sh: 0,
      bcd: 0,
      ar: 6,
      en: 100,
      sg: 0,
      ab: { dash: 1, wj: 1, dj: 1, bow: 1, gz: 1 },
      wp: 0,
    };

    const dummyRc: RenderContextState = {
      phase: 'play',
      lv: 6,
      tick,
      cam: 0,
      shk: 0,
      alive: 0,
      total: 1,
      inv: 0,
      farr: 100,
      ban: 0,
      bnT: 0,
      bnS: '',
      introT: 0,
      introF: 0,
      comboCount: 0,
      comboTimer: 0,
      heroMood: 'determined',
      rewinding: false,
      nearbyId: null,
      endingId,
      weaponTier,
      maceTier,
      bowTier,
      equippedSwordStyle,
      P: baseHero,
      E: [],
      npcs: [],
      relics: [],
      worldShards: [],
      breakableWalls: [],
      collapsibleColumns: [],
      puzzleGate: null,
      wallFlames: [],
      flameWheels: [],
      reactiveProps: [],
      weatherParticles: [],
      weatherBiome: 'eclipse_spores',
      weatherWind: 0,
      weatherGust: 0,
      trialEvent: { kind: 'ecbatana_eclipse', phase: 'idle', timer: 0, duration: 0, windDir: 1, title: '', hint: '', zones: [] },
      shockwaves: [],
      storyBeams: [],
      S: [],
      spikes: [],
      tr: [],
      gh: [],
      Pt: [],
      Rk: [],
      WV: [],
      AR: [],
      EA: [],
      Orb: [],
      CH: [],
      Fx: [],
      AB: [],
      DR: [],
      WF: [],
      SV: [],
      discoveredSteles: new Set(),
      okToExit: false,
      Q: {
        q: 'high',
        res: '1080',
        refl: 1,
        light: 1,
        bloom: 1,
        grade: 1,
        grain: 0,
        vig: 1,
        fog: 1,
        shake: 1,
        parts: 'high',
        intro: 1,
        music: 1,
        sfx: 1,
        narr: 1,
        narrMode: 'offline',
        lang: this.activeLang,
        once: 1,
        fps: 0,
      },
      onIntroBeat: () => {},
      onIntroFlash: () => {},
    };

    const drawUpgradedHero = (
      hx: number,
      hy: number,
      facing: -1 | 1,
      scale: number,
      pose: Partial<PlayerState>,
      mood: FacialMood,
      vxWind = 3.2
    ) => {
      const heroP: PlayerState = { ...baseHero, x: hx - 12, y: hy, f: facing, ...pose };
      const tr = [];
      for (let i = 0; i < 12; i++) {
        tr.push({
          x: hx - facing * i * 5.2,
          y: hy - 46 + Math.sin(tick * 0.22 + i * 0.55) * 3.5 + i * 0.35,
        });
      }
      X.save();
      X.translate(hx, hy);
      X.scale(scale, scale);
      X.translate(-hx, -hy);
      this.drawCape({ ...dummyRc, cam: 0, tr, P: { ...heroP, vx: vxWind } }, 0);
      this.drawHero(heroP, 0, tick, 0, mood, weaponTier, equippedSwordStyle, maceTier, bowTier);
      X.restore();
    };

    const drawDerafshBanner = (bx: number, baseY: number, height: number, swayAmp: number) => {
      const sway = Math.sin(tick * 0.07) * swayAmp;
      const topY = baseY - height;
      X.fillStyle = '#e0aa42';
      X.fillRect(bx - 3, topY, 6, height);
      X.beginPath();
      X.moveTo(bx, topY - 18);
      X.lineTo(bx + 7, topY);
      X.lineTo(bx - 7, topY);
      X.closePath();
      X.fill();
      X.fillRect(bx - 34, topY + 12, 68, 5);
      const bg = X.createLinearGradient(bx - 36, topY + 18, bx + 36, topY + 185);
      bg.addColorStop(0, '#a8142b');
      bg.addColorStop(0.55, '#6e0d24');
      bg.addColorStop(1, '#400818');
      X.fillStyle = bg;
      X.beginPath();
      X.moveTo(bx - 32, topY + 18);
      X.lineTo(bx + 32, topY + 18);
      X.quadraticCurveTo(bx + 32 + sway * 0.6, topY + 95, bx + 28 + sway, topY + 162);
      X.lineTo(bx + sway, topY + 138);
      X.lineTo(bx - 28 + sway, topY + 162);
      X.quadraticCurveTo(bx - 32 + sway * 0.6, topY + 95, bx - 32, topY + 18);
      X.closePath();
      X.fill();
      X.strokeStyle = '#f6c453';
      X.lineWidth = 2;
      X.stroke();
      const emY = topY + 78;
      X.fillStyle = '#ffe494';
      X.beginPath();
      X.moveTo(bx + sway * 0.35, emY - 18);
      X.lineTo(bx + 15 + sway * 0.35, emY);
      X.lineTo(bx + sway * 0.35, emY + 18);
      X.lineTo(bx - 15 + sway * 0.35, emY);
      X.closePath();
      X.fill();
      X.fillStyle = '#26d6c8';
      X.beginPath();
      X.arc(bx + sway * 0.35, emY, 5.2, 0, Math.PI * 2);
      X.fill();
    };

    let activeLightLv = 6;

    // =========================================================================
    // SCENE 1 (0..7.8s): ECBATANA PARALLAX, SHATTERING ECLIPSE & FALL OF AHRIMAN
    // =========================================================================
    if (t < 7.8) {
      activeLightLv = 6;
      const alpha = Math.min(cl(t, 0, 0.9), 1 - cl(t, 7.0, 7.8));
      X.save();
      X.globalAlpha = alpha;

      // Full upgraded Ecbatana 7-Citadel parallax (lv=6)
      this.drawPanoramaBackground(6, t * 24, -12, W * 0.5, tick, undefined, 1);

      // Grounded Ecbatana rampart + carved iwan arches framing the shattering eclipse
      const rampartY = 342;
      this.drawCarvedIwanArchWithPalette(175, rampartY, 118, 138, 6, '#291a42', '#553a7a', '#8e6ab8', true, 0);
      this.drawCarvedIwanArchWithPalette(W - 175, rampartY, 118, 138, 6, '#291a42', '#553a7a', '#8e6ab8', true, 2);

      // Shattering Eclipse Sphere & Dissolving Ahriman Crown in Ecbatana Sky
      const shatter = cl(t, 1.2, 5.0);
      const sx = W / 2;
      const sy = 158;
      if (shatter < 0.96) {
        X.save();
        X.globalAlpha = (1 - shatter) * alpha;
        const glow = X.createRadialGradient(sx, sy, 12, sx, sy, 138);
        glow.addColorStop(0, 'rgba(216,140,255,0.68)');
        glow.addColorStop(1, 'rgba(216,140,255,0)');
        X.fillStyle = glow;
        X.beginPath();
        X.arc(sx, sy, 138, 0, Math.PI * 2);
        X.fill();
        X.fillStyle = '#070210';
        X.beginPath();
        X.arc(sx, sy, 46, 0, Math.PI * 2);
        X.fill();
        X.strokeStyle = '#ff6286';
        X.lineWidth = 3;
        X.stroke();
        X.restore();
      }

      // Ahriman boss crumbling behind the center bastion as eclipse breaks
      if (shatter < 0.85) {
        X.save();
        X.globalAlpha = (1 - shatter * 1.1) * alpha * 0.72;
        X.translate(0, shatter * 48);
        this.drawBoss(
          {
            x: sx,
            y: rampartY + 12,
            a: 0,
            b: 0,
            d: -1,
            st: 4,
            mv: 1,
            fl: shatter > 0.3 && shatter < 0.5 ? 1 : 0,
            bt: 2,
            dead: 1,
            t: shatter * 70,
            big: 1,
            act: 1,
            hp: 0,
            mhp: 26,
            hit: 0,
            kb: 0,
            cw: 0,
          },
          baseHero,
          0,
          tick
        );
        X.restore();
      }

      // 7 prismatic shards exploding outward as eclipse breaks
      const prismColors = ['#ffffff', '#94a3b8', '#ef4444', '#38bdf8', '#f97316', '#cbd5e1', '#f6c453'];
      if (t > 1.1) {
        for (let i = 0; i < 7; i++) {
          const ang = -Math.PI * 0.9 + (i / 6) * Math.PI * 0.8 + (i % 2) * 0.15;
          const dist = shatter * (165 + i * 28);
          const px = sx + Math.cos(ang) * dist;
          const py = sy + Math.sin(ang) * dist * 0.72;
          X.save();
          X.translate(px, py);
          X.rotate(ang + tick * 0.03);
          X.fillStyle = prismColors[i];
          X.globalAlpha = (1 - shatter * 0.72) * alpha;
          X.beginPath();
          X.moveTo(0, -14);
          X.lineTo(8, 0);
          X.lineTo(0, 14);
          X.lineTo(-8, 0);
          X.closePath();
          X.fill();
          X.restore();
        }
      }

      // Stepped Ecbatana seven-colored bastion floor
      const flG = X.createLinearGradient(0, rampartY, 0, H);
      flG.addColorStop(0, '#3e295c');
      flG.addColorStop(0.35, '#25153c');
      flG.addColorStop(1, '#0d0618');
      X.fillStyle = flG;
      X.fillRect(0, rampartY, W, H - rampartY);
      X.fillStyle = '#f6c453';
      X.fillRect(0, rampartY, W, 4);

      this.drawBiomeBrazier(sx - 118, rampartY, 6, 'save', true, tick, 1.3);
      this.drawBiomeBrazier(sx + 118, rampartY, 6, 'save', true, tick, 2.7);

      // Upgraded Hero Haman standing triumphant on center bastion
      drawUpgradedHero(
        sx,
        rampartY,
        1,
        1.18,
        { sg: 999, combo: 3, al: 26, at: t > 1.4 && t < 2.6 ? 12 : 0 },
        'determined',
        3.5
      );
      X.restore();
    }

    // =========================================================================
    // SCENE 2 (7.2..15.8s): ENDING-SPECIFIC EPILOGUE TABLEAU WITH REAL CHARACTERS
    // =========================================================================
    if (t >= 7.2 && t < 15.8) {
      const alpha = Math.min(cl(t, 7.2, 8.2), 1 - cl(t, 14.9, 15.8));
      const floorY = 374;
      X.save();
      X.globalAlpha = alpha;
      const zoom = 1 + cl(t, 7.2, 15.8) * 0.04;
      X.translate(W / 2, H / 2);
      X.scale(zoom, zoom);
      X.translate(-W / 2, -H / 2);

      if (endingId === 'eternal_stars') {
        activeLightLv = 6;
        this.drawPanoramaBackground(6, (t - 7.2) * 14, -10, W * 0.5, tick, undefined, 1);
        this.glow(W / 2, 220, 260, 'rgba(162,155,254,0.34)');

        // Celestial Astrolabe Rings in Starry Ecbatana Sky
        X.save();
        X.translate(W / 2, 185);
        for (let r = 0; r < 3; r++) {
          X.save();
          X.rotate(tick * (r % 2 === 0 ? 0.008 : -0.011));
          X.strokeStyle = `rgba(195,180,255,${0.54 - r * 0.1})`;
          X.lineWidth = 2;
          X.setLineDash(r === 1 ? [14, 8] : []);
          X.beginPath();
          X.arc(0, 0, 82 + r * 42, 0, Math.PI * 2);
          X.stroke();
          X.restore();
        }
        X.restore();

        // Upgraded Mythic Simorgh soaring above Mehrnaz & Haman
        const simX = 210 + (t - 7.2) * 72;
        const simY = 148 - Math.sin((t - 7.2) * 0.45) * 18;
        X.save();
        X.translate(simX, simY);
        X.scale(0.86, 0.86);
        this.drawSimorgh(0, 0, tick);
        X.restore();

        this.drawCarvedIwanArchWithPalette(W / 2, floorY, 165, 175, 6, '#231942', '#4a3a7a', '#a29bfe', true, 2);
        X.fillStyle = '#170f2e';
        X.fillRect(0, floorY, W, H - floorY);
        X.fillStyle = '#a29bfe';
        X.fillRect(0, floorY, W, 4);

        this.drawCompanionNpc('mehrnaz', W / 2 + 78, floorY, -1, 'mystic', tick);
        drawUpgradedHero(W / 2 - 48, floorY, 1, 1.15, { sg: 999 }, 'calm', 2.4);
      } else if (endingId === 'shadow_crown') {
        activeLightLv = 4;
        this.drawPanoramaBackground(4, (t - 7.2) * 12, -10, W * 0.5, tick, undefined, 1);
        const shadowVeil = X.createLinearGradient(0, 0, 0, H);
        shadowVeil.addColorStop(0, 'rgba(13,4,29,0.55)');
        shadowVeil.addColorStop(1, 'rgba(34,10,56,0.65)');
        X.fillStyle = shadowVeil;
        X.fillRect(0, 0, W, H);

        // Orbiting Shadow Seal Chains & Floating Eclipse Crown over Haman
        X.save();
        X.translate(W / 2, 232);
        for (let c = 0; c < 2; c++) {
          X.save();
          X.rotate(tick * (c === 0 ? 0.012 : -0.009));
          X.strokeStyle = c === 0 ? 'rgba(192,132,252,0.64)' : 'rgba(255,107,156,0.46)';
          X.lineWidth = 2.4;
          X.setLineDash([10, 6]);
          X.beginPath();
          X.arc(0, 0, 108 + c * 38, 0, Math.PI * 2);
          X.stroke();
          X.restore();
        }
        const crownFloat = Math.sin(tick * 0.09) * 4;
        X.translate(0, 26 + crownFloat);
        X.fillStyle = '#090312';
        X.strokeStyle = '#c084fc';
        X.lineWidth = 2.2;
        X.beginPath();
        X.moveTo(-26, 0);
        X.lineTo(-22, -20);
        X.lineTo(-10, -8);
        X.lineTo(0, -28);
        X.lineTo(10, -8);
        X.lineTo(22, -20);
        X.lineTo(26, 0);
        X.closePath();
        X.fill();
        X.stroke();
        X.restore();

        X.fillStyle = '#150826';
        X.fillRect(0, floorY, W, H - floorY);
        X.fillStyle = '#c084fc';
        X.fillRect(0, floorY, W, 4);
        drawUpgradedHero(W / 2, floorY, 1, 1.18, { sg: 0 }, 'mystic', 4.4);
      } else if (endingId === 'lone_guardian') {
        activeLightLv = 5;
        this.drawPanoramaBackground(5, (t - 7.2) * 10, -6, W * 0.5, tick, undefined, 1);
        const duskTint = X.createLinearGradient(0, 0, 0, H);
        duskTint.addColorStop(0, 'rgba(30,11,26,0.45)');
        duskTint.addColorStop(1, 'rgba(65,24,32,0.45)');
        X.fillStyle = duskTint;
        X.fillRect(0, 0, W, H);

        this.drawCarvedIwanArchWithPalette(W / 2 - 140, floorY, 120, 150, 5, '#2b1822', '#522e36', '#8c5358', false, 1);
        this.drawCarvedIwanArchWithPalette(W / 2 + 155, floorY, 120, 150, 5, '#2b1822', '#522e36', '#8c5358', false, 3);

        for (let eIdx = 0; eIdx < 24; eIdx++) {
          const ex = (eIdx * 91 + tick * 1.4) % W;
          const ey = 365 - ((eIdx * 47 + tick * 1.2) % 240);
          X.fillStyle = eIdx % 2 === 0 ? 'rgba(255,159,106,0.68)' : 'rgba(255,94,94,0.58)';
          X.beginPath();
          X.arc(ex, ey, 2, 0, Math.PI * 2);
          X.fill();
        }
        // Broken lonely banner planted beside Haman
        X.strokeStyle = '#7c2d2d';
        X.lineWidth = 4;
        X.beginPath();
        X.moveTo(W / 2 + 78, floorY);
        X.lineTo(W / 2 + 64, 240);
        X.stroke();

        X.fillStyle = '#1b0f1b';
        X.fillRect(0, floorY, W, H - floorY);
        X.fillStyle = '#ff9f6a';
        X.fillRect(0, floorY, W, 4);
        drawUpgradedHero(W / 2, floorY, 1, 1.16, { sg: 0 }, 'wounded', 3.0);
      } else {
        // UNITED DAWN: Upgraded Persepolis / Ecbatana Dawn + Derafsh Kaviani + ALL 4 Companions + Lit Fire Braziers!
        activeLightLv = 0;
        this.drawPanoramaBackground(0, (t - 7.2) * 16, -12, W * 0.5, tick, undefined, 1);
        this.glow(W / 2, 230, 290, 'rgba(255,212,120,0.34)');

        this.drawCarvedIwanArchWithPalette(W / 2, floorY, 168, 178, 0, '#442b23', '#85603c', '#c7a069', true, 0);
        drawDerafshBanner(W / 2, floorY, 224, 9.5);

        X.fillStyle = '#25152c';
        X.fillRect(0, floorY, W, H - floorY);
        X.fillStyle = '#f6d98a';
        X.fillRect(0, floorY, W, 4);

        this.drawBiomeBrazier(W / 2 - 210, floorY, 0, 'exit', true, tick, 1.2);
        this.drawBiomeBrazier(W / 2 + 210, floorY, 0, 'exit', true, tick, 3.1);

        // Real upgraded Companion NPCs flanking Haman
        this.drawCompanionNpc('mobed', W / 2 - 142, floorY, 1, 'joyful', tick);
        this.drawCompanionNpc('gordafarid', W / 2 - 78, floorY, 1, 'joyful', tick);
        drawUpgradedHero(W / 2 - 16, floorY, 1, 1.16, { sg: 999 }, 'joyful', 3.6);
        this.drawCompanionNpc('qaren', W / 2 + 78, floorY, -1, 'joyful', tick);
        this.drawCompanionNpc('mehrnaz', W / 2 + 142, floorY, -1, 'joyful', tick);
      }
      X.restore();
    }

    // =========================================================================
    // SCENE 3 (15.2..23.3s): GOLDEN DAWN SWEEP ACROSS PERSEPOLIS, HYRCANIA & ALBORZ + SIMORGH
    // =========================================================================
    if (t >= 15.2 && t < 23.3) {
      const alpha = Math.min(cl(t, 15.2, 16.2), 1 - cl(t, 22.4, 23.3));
      const pan = (t - 15.2) * 34;
      const dawnProg = cl(t, 15.2, 23.0);
      // Sweep seamlessly from Persepolis (0) -> Hyrcanian Forest (2) -> Alborz (1) matching narration!
      const sweepLv = dawnProg < 0.34 ? 0 : dawnProg < 0.67 ? 2 : 1;
      activeLightLv = sweepLv;

      X.save();
      X.globalAlpha = alpha;
      this.drawPanoramaBackground(sweepLv, pan, -10, W * 0.52, tick, undefined, 1);

      // Golden dawn volumetric sun sheen bridging the 3 realms
      const sunY = 230 - dawnProg * 42;
      this.glow(W * 0.52, sunY, 240, 'rgba(255,214,116,0.36)');

      X.save();
      X.translate(150 + (t - 15.2) * 84, 152 - Math.sin(t * 0.8) * 18);
      X.scale(0.86, 0.86);
      this.drawSimorgh(0, 0, tick);
      X.restore();

      X.fillStyle = sweepLv === 2 ? '#0e1d16' : sweepLv === 1 ? '#111b33' : '#1b0f22';
      X.fillRect(0, 405, W, H - 405);
      X.fillStyle = sweepLv === 1 ? '#bfefff' : '#f6c453';
      X.fillRect(0, 405, W, 3);
      X.restore();
    }

    // =========================================================================
    // SCENE 4 & 5 (22.6..43.0s): MOUNT QAF RIFT TEARS OPEN & UPGRADED HAMAN IGNITES
    // =========================================================================
    if (t >= 22.6) {
      activeLightLv = 4;
      const enterAlpha = cl(t, 22.6, 23.6);
      const riftGrow = cl(t, 24.4, 28.5);
      const cliffStage = cl(t, 31.8, 33.4);

      X.save();
      X.globalAlpha = enterAlpha;

      // Full upgraded Damavand / Mount Qaf (lv=4) parallax backdrop darkened by cosmic storm
      this.drawPanoramaBackground(4, (t - 22.6) * 20, -14, W * 0.62, tick, undefined, 1);
      const stormMix = cl(t, 23.0, 26.5);
      const skyVeil = X.createLinearGradient(0, 0, 0, H);
      skyVeil.addColorStop(0, stormMix > 0.5 ? 'rgba(8,3,18,0.72)' : 'rgba(27,22,54,0.42)');
      skyVeil.addColorStop(0.6, stormMix > 0.5 ? 'rgba(38,8,34,0.58)' : 'rgba(88,37,56,0.38)');
      skyVeil.addColorStop(1, 'rgba(18,6,24,0.68)');
      X.fillStyle = skyVeil;
      X.fillRect(0, 0, W, H);

      // Jagged Cosmic Rift Opening Above Mount Qaf
      if (riftGrow > 0.02) {
        const rx = W * 0.64;
        const ry = 185;
        const riftW = (18 + Math.sin(tick * 0.16) * 3) * riftGrow;
        const riftH = 165 * riftGrow;

        const aura = X.createRadialGradient(rx, ry, 8, rx, ry, 235 * riftGrow);
        aura.addColorStop(0, 'rgba(255,66,112,0.58)');
        aura.addColorStop(0.45, 'rgba(130,55,255,0.28)');
        aura.addColorStop(1, 'rgba(0,0,0,0)');
        X.fillStyle = aura;
        X.beginPath();
        X.arc(rx, ry, 235 * riftGrow, 0, Math.PI * 2);
        X.fill();

        X.save();
        X.translate(rx, ry);
        X.rotate(-tick * 0.024);
        X.strokeStyle = `rgba(127,232,255,${0.48 * riftGrow})`;
        X.lineWidth = 2;
        X.setLineDash([12, 8]);
        X.beginPath();
        X.arc(0, 0, 108 * riftGrow, 0, Math.PI * 2);
        X.stroke();
        X.setLineDash([]);
        X.restore();

        X.fillStyle = '#05010a';
        X.strokeStyle = '#ff5a82';
        X.lineWidth = 3;
        X.beginPath();
        X.moveTo(rx, ry - riftH);
        X.quadraticCurveTo(rx + riftW * 2.2, ry - riftH * 0.25, rx + riftW, ry + riftH * 0.3);
        X.lineTo(rx, ry + riftH);
        X.quadraticCurveTo(rx - riftW * 2.2, ry + riftH * 0.25, rx - riftW, ry - riftH * 0.3);
        X.closePath();
        X.fill();
        X.stroke();

        const eyesAlpha = cl(t, 27.0, 29.2);
        if (eyesAlpha > 0.02) {
          X.save();
          X.globalAlpha = eyesAlpha * enterAlpha;
          X.fillStyle = '#ff4268';
          X.shadowColor = '#ff2a55';
          X.shadowBlur = 18;
          for (const side of [-1, 1]) {
            X.beginPath();
            X.moveTo(rx + side * 16 - 9, ry - 18);
            X.lineTo(rx + side * 16 + 9, ry - 12);
            X.lineTo(rx + side * 16, ry - 6);
            X.closePath();
            X.fill();
          }
          X.restore();
        }

        if (t > 25.0 && Math.sin(tick * 0.42) > 0.82) {
          X.strokeStyle = 'rgba(180,235,255,0.85)';
          X.lineWidth = 2.4;
          X.beginPath();
          let lx = rx + (Math.random() - 0.5) * 40;
          let ly = ry;
          X.moveTo(lx, ly);
          for (let k = 0; k < 5; k++) {
            lx += (Math.random() - 0.5) * 65;
            ly += 42;
            X.lineTo(lx, ly);
          }
          X.stroke();
        }
      }

      // Foreground Jagged Basalt Cliff & Upgraded Hero Haman Ignition (Scene 5)
      X.fillStyle = '#090412';
      X.beginPath();
      X.moveTo(0, 390);
      X.lineTo(295, 375);
      X.lineTo(355, 425);
      X.lineTo(440, H);
      X.lineTo(0, H);
      X.closePath();
      X.fill();
      X.strokeStyle = 'rgba(255,112,56,0.45)';
      X.lineWidth = 2;
      X.stroke();

      if (cliffStage > 0.02) {
        const hx = 148 + cliffStage * 82;
        this.glow(hx + 16, 336, 90 * cliffStage, 'rgba(255,204,92,0.42)');
        drawUpgradedHero(
          hx,
          382,
          1,
          1.22,
          {
            sg: cliffStage > 0.35 ? 999 : 0,
            combo: 3,
            al: 26,
            at: cliffStage > 0.3 && cliffStage < 0.75 ? 10 : 0,
          },
          'determined',
          6.5
        );
      }

      for (let i = 0; i < 30; i++) {
        const px = ((i * 83 + tick * 2.1) % (W + 40)) - 20;
        const py = (((i * 59 - tick * 1.6) % H) + H) % H;
        X.fillStyle = i % 3 === 0 ? 'rgba(127,232,255,0.55)' : 'rgba(255,155,72,0.58)';
        X.beginPath();
        X.arc(px, py, 1.5 + (i % 2), 0, Math.PI * 2);
        X.fill();
      }

      if (t >= 34.2) {
        const ta = cl(t, 34.2, 36.4);
        X.save();
        X.globalAlpha = ta;
        X.textAlign = 'center';
        X.shadowColor = '#000';
        X.shadowBlur = 18;
        X.fillStyle = '#fff3c4';
        X.font = isEn ? '700 24px Cinzel, system-ui, sans-serif' : '700 26px Vazirmatn, Tahoma, sans-serif';
        X.fillText(isEn ? 'This is not the end of the legend…' : 'این پایانِ افسانه نیست…', W * 0.52, 112);

        const pulseScale = 1 + Math.sin(tick * 0.08) * 0.015;
        X.translate(W * 0.52, 174);
        X.scale(pulseScale, pulseScale);
        const tg = X.createLinearGradient(0, -28, 0, 22);
        tg.addColorStop(0, '#fff7d6');
        tg.addColorStop(0.5, endingColor || '#f6c453');
        tg.addColorStop(1, '#ff6b52');
        X.fillStyle = tg;
        X.shadowColor = '#ff5278';
        X.shadowBlur = 28;
        X.font = isEn ? '900 34px Cinzel, system-ui, sans-serif' : '900 44px Vazirmatn, Tahoma, sans-serif';
        X.fillText(isEn ? 'The Battle Has Only Begun!' : 'بازی تازه شروع شده است!', 0, 0);
        X.restore();
      }

      X.restore();
    }

    this.lightPass(activeLightLv, tick, dummyRc.Q);
    this.bloom(dummyRc.Q);

    // Widescreen 2.39:1 Letterbox Cinema Bars
    X.fillStyle = '#000';
    X.fillRect(0, 0, W, 36);
    X.fillRect(0, H - 36, W, 36);
    X.restore();
    } finally {
      this.resetMainContext(false);
    }
  }

  public destroy(): void {
    this.Lt.length = 0;
    this.flameAnchorXs.length = 0;
    this.colorGlowCache.clear();
    this.parallax.dispose();
    this.levelArt.dispose();
    this.TX = {};
    this.lightMaskCanvas.width = 0;
    this.lightMaskCanvas.height = 0;
    this.LC.width = 0;
    this.LC.height = 0;
    this.BC.width = 0;
    this.BC.height = 0;
    this.BD.width = 0;
    this.BD.height = 0;
  }
}
